import { expect, test } from "./fixtures"
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  RestaurantApi,
  type CreatedUser,
  type RawItem,
} from "./helpers/restaurant-api"
import { createActor, loginAs, waitForRealtime } from "./helpers/ui"

let api: RestaurantApi
let adminToken: string
let table: { id: number; number: number }
let serveur: CreatedUser
let cuisinier: CreatedUser
let caissier: CreatedUser
let menuItem: RawItem

test.beforeAll(async () => {
  api = await RestaurantApi.create()
  adminToken = await api.adminToken()
  table = await api.ensureE2ETable()
  await api.cleanupActiveOrdersOnTable(table.id)

  serveur = await api.createActivatedUser("serveur", "Cycle Serveur")
  cuisinier = await api.createActivatedUser("cuisinier", "Cycle Cuisine")
  caissier = await api.createActivatedUser("caissier", "Cycle Caisse")

  const menu = await api.listMenu()
  menuItem = menu.find((item) => item.nom === "Salade César") ?? menu[0]
  if (!menuItem) throw new Error("Le menu de démonstration est vide : importez database/seed.sql")

  // Le test de disponibilité plus bas bascule l'article : on garantit un état
  // de départ connu pour que le parcours salle puisse commander.
  await api.setItemAvailability(menuItem.id, true)
})

test.afterAll(async () => {
  await api.cleanupActiveOrdersOnTable(table.id).catch(() => undefined)
  for (const user of [serveur, cuisinier, caissier]) {
    if (user) await api.deleteUser(user.id).catch(() => undefined)
  }
  await api.dispose()
})

test.describe("Cycle de vie complet d'une commande", () => {
  test("serveur → cuisine (temps réel) → service → encaissement → reçu", async ({ browser }) => {
    const serveurActor = await createActor(browser)
    const cuisineActor = await createActor(browser)
    const caisseActor = await createActor(browser)
    let paymentId: number | undefined

    try {
      // ---------------------------------------------------------------- Cuisine
      await loginAs(cuisineActor.page, cuisinier.email, cuisinier.password)
      await expect(cuisineActor.page).toHaveURL(/\/cuisine/)
      await expect(cuisineActor.page.getByRole("heading", { name: /Bonjour/ })).toBeVisible()
      await waitForRealtime(cuisineActor.page)

      // ---------------------------------------------------------------- Serveur
      await loginAs(serveurActor.page, serveur.email, serveur.password)
      await expect(serveurActor.page).toHaveURL(/\/salle/)
      await expect(serveurActor.page.getByRole("heading", { name: /Bonjour/ })).toBeVisible()
      await waitForRealtime(serveurActor.page)

      const salle = serveurActor.page
      const tableTile = salle.locator(".table-tile").filter({ hasText: `Table ${table.number}` })
      await expect(tableTile).toBeVisible()
      await tableTile.click()

      await salle.locator(".category-tabs button").filter({ hasText: "Entrées" }).click()
      const menuCard = salle.locator(".menu-item").filter({ hasText: menuItem.nom }).first()
      await expect(menuCard).toBeVisible()
      await menuCard.getByRole("button", { name: `Ajouter ${menuItem.nom}` }).click()

      const basket = salle.locator(".basket")
      await expect(basket).toContainText(menuItem.nom)
      await salle.getByLabel(`Note pour ${menuItem.nom}`).fill("Sans croûtons")
      await salle.getByRole("button", { name: /Envoyer en cuisine/ }).click()

      await expect(salle.getByText("Commande envoyée en cuisine").first()).toBeVisible()
      await expect(salle.getByText("Votre commande est vide")).toBeVisible()

      // L'ordre doit être présent côté API (avec ses lignes figées).
      let orderId = 0
      await expect
        .poll(async () => {
          const orders = await api.listOrders(adminToken)
          const latest = orders
            .filter((order) => Number(order.table_id) === table.id && order.statut === "envoyee")
            .sort((a, b) => Number(b.id) - Number(a.id))[0]
          orderId = latest ? Number(latest.id) : 0
          return orderId
        })
        .toBeGreaterThan(0)

      // ------------------------------------------------- Cuisine (temps réel)
      const cuisine = cuisineActor.page
      await expect(cuisine.getByText("Nouvelle commande reçue en cuisine").first()).toBeVisible()

      // La carte cuisine est identifiée par le numéro de commande : le libellé
      // de table qu'elle affiche est couvert par un test de bug dédié plus bas.
      const kitchenCard = () =>
        cuisine.locator(".kitchen-card").filter({ hasText: `Commande #${orderId}` })

      await expect(kitchenCard()).toBeVisible()
      await kitchenCard().getByRole("button", { name: "Accuser réception" }).click()
      await expect(cuisine.getByText(new RegExp(`Commande #${orderId} : reçue`)).first()).toBeVisible()

      const column = (label: string) =>
        cuisine
          .locator(".kitchen-column")
          .filter({ has: cuisine.locator(".column-title", { hasText: label }) })

      await expect(column("Reçue").filter({ hasText: `Commande #${orderId}` })).toBeVisible()
      await column("Reçue")
        .filter({ hasText: `Commande #${orderId}` })
        .getByRole("button", { name: "En préparation" })
        .click()
      await expect(column("En préparation").filter({ hasText: `Commande #${orderId}` })).toBeVisible()

      await column("En préparation")
        .filter({ hasText: `Commande #${orderId}` })
        .getByRole("button", { name: "Marquer prête" })
        .click()
      await expect(column("Prête").filter({ hasText: `Commande #${orderId}` })).toBeVisible()
      await expect(cuisine.getByText(new RegExp(`Commande #${orderId} : prête`)).first()).toBeVisible()

      // ------------------------------------------ Serveur (temps réel + service)
      await expect(
        salle.getByText(new RegExp(`Commande #${orderId} prête à être servie`)).first(),
      ).toBeVisible()

      const readyCard = salle.locator(".ready-card").filter({ hasText: `Commande #${orderId}` })
      await expect(readyCard).toBeVisible()
      await readyCard.getByRole("button", { name: "Servie" }).click()
      await expect(salle.getByText(new RegExp(`Commande #${orderId} : servie`)).first()).toBeVisible()

      await expect
        .poll(async () => (await api.listOrders(adminToken)).find((order) => Number(order.id) === orderId)?.statut)
        .toBe("servie")

      // ---------------------------------------------------------------- Caisse
      const caisse = caisseActor.page
      await loginAs(caisse, caissier.email, caissier.password)
      await expect(caisse).toHaveURL(/\/caisse/)
      await expect(caisse.getByRole("heading", { name: "La caisse" })).toBeVisible()

      const cashTable = caisse.locator(".cash-table").filter({ hasText: `Table ${table.number}` })
      await expect(cashTable).toBeVisible()
      await cashTable.click()

      const bill = caisse.locator(".bill-panel")
      await expect(bill.getByText(menuItem.nom).first()).toBeVisible()
      await expect(bill.getByText("Sans croûtons")).toBeVisible()

      await bill.getByLabel("Remise").selectOption("5")
      await bill.getByLabel("Taxe (Ar)").fill("0")
      await bill.getByLabel("Mode de paiement").selectOption({ label: "Espèces" })
      await expect(bill.getByText("Total à payer")).toBeVisible()

      await bill.getByRole("button", { name: /Encaisser et éditer le reçu/ }).click()
      await expect(caisse).toHaveURL(/\/recu\/\d+/)

      const receipt = caisse.locator(".receipt-paper")
      await expect(receipt.getByText("REÇU DE PAIEMENT", { exact: true })).toBeVisible()
      await expect(receipt.getByText("TOTAL PAYÉ", { exact: true })).toBeVisible()
      await expect(
        receipt.locator(".receipt-meta").filter({ hasText: "N° de reçu" }).locator("b"),
      ).not.toHaveText("?")
      await expect(caisse.locator(".receipt-meta").filter({ hasText: "Table" }).first()).toContainText("Table")
      await expect(caisse.locator(".receipt-meta").filter({ hasText: "Mode de paiement" })).toContainText(
        "Espèces",
      )

      // Vérifications côté API : commande payée + paiement valide.
      await expect
        .poll(async () => (await api.listOrders(adminToken)).find((order) => Number(order.id) === orderId)?.statut)
        .toBe("payee")

      const payments = await api.listHistoryPayments(adminToken)
      const payment = payments
        .filter((entry) => Number(entry.table_id) === table.id && entry.statut === "valide")
        .sort((a, b) => Number(b.id) - Number(a.id))[0]
      expect(payment, "Un paiement valide doit être enregistré").toBeTruthy()
      expect(payment?.mode).toBe("especes")
      paymentId = payment?.id
    } finally {
      await Promise.allSettled([serveurActor.close(), cuisineActor.close(), caisseActor.close()])
      if (paymentId) {
        await api.cancelPayment(paymentId).catch(() => undefined)
      }
    }
  })

  test("BUG CONNU : la cuisine affiche l'identifiant interne au lieu du numéro de table", async ({ browser }) => {
    const serveurLogin = await api.login(serveur.email, serveur.password)
    const order = await api.createOrder(serveurLogin.token, {
      tableId: table.id,
      serveurId: serveur.id,
      itemId: menuItem.id,
      quantity: 1,
    })

    const cuisineActor = await createActor(browser)
    try {
      const page = cuisineActor.page
      await loginAs(page, cuisinier.email, cuisinier.password)
      await expect(page).toHaveURL(/\/cuisine/)

      const card = page.locator(".kitchen-card").filter({ hasText: `Commande #${order.id}` })
      await expect(card).toBeVisible()

      // L'identifiant en base de la table 900 est différent de son numéro.
      test.fail(
        true,
        `BUG : la cuisine affiche « Table ${table.id} » (identifiant interne) au lieu de « Table ${table.number} ».`,
      )
      await expect(card).toContainText(`Table ${table.number}`)
    } finally {
      await cuisineActor.close()
      await api.cancelOrder(adminToken, order.id).catch(() => undefined)
    }
  })

  test("BUG CONNU : la taxe manuelle est ignorée par le backend", async ({ browser }) => {
    // Préparation d'une commande directement via l'API pour aller à l'essentiel.
    const serveurLogin = await api.login(serveur.email, serveur.password)
    const order = await api.createOrder(serveurLogin.token, {
      tableId: table.id,
      serveurId: serveur.id,
      itemId: menuItem.id,
      quantity: 2,
    })
    for (const status of ["recue", "en_preparation", "pret", "servie"]) {
      await api.updateOrderStatus(adminToken, order.id, status)
    }

    const caisseActor = await createActor(browser)
    let paymentId: number | undefined
    try {
      const caisse = caisseActor.page
      await loginAs(caisse, caissier.email, caissier.password)
      await expect(caisse).toHaveURL(/\/caisse/)

      const cashTable = caisse.locator(".cash-table").filter({ hasText: `Table ${table.number}` })
      await cashTable.click()
      const bill = caisse.locator(".bill-panel")
      await expect(bill.getByText(menuItem.nom).first()).toBeVisible()

      // L'utilisateur saisit une taxe de 1 000 Ar.
      await bill.getByLabel("Taxe (Ar)").fill("1000")
      await bill.getByRole("button", { name: /Encaisser et éditer le reçu/ }).click()
      await expect(caisse).toHaveURL(/\/recu\/\d+/)

      // Les articles doivent être présents sur le reçu (le lien paiement →
      // commande est désormais exposé par l'API).
      await expect(
        caisse.locator(".receipt-item-name").filter({ hasText: menuItem.nom }),
      ).toBeVisible()

      // À partir d'ici on documente deux défauts identifiés : le test est
      // marqué « expected failure » pour ne pas casser la CI.
      test.fail(
        true,
        "BUG 1 : le backend ignore la taxe envoyée et applique systématiquement 18 % (paymentService.js). BUG 2 : le nom du serveur vaut « — » pour un caissier, car la liste des utilisateurs est réservée à l'admin.",
      )

      const serveurRow = caisse.locator(".receipt-meta").filter({ hasText: "Serveur" })
      await expect.soft(serveurRow.locator("b")).toHaveText(serveur.name)

      const taxRow = caisse.locator(".receipt-total-row").filter({ hasText: "TVA / Taxe" })
      await expect.soft(taxRow.locator("b")).toHaveText(/1\s*000\s*Ar/)

      const payments = await api.listHistoryPayments(adminToken)
      paymentId = payments
        .filter((entry) => Number(entry.table_id) === table.id && entry.statut === "valide")
        .sort((a, b) => Number(b.id) - Number(a.id))[0]?.id
    } finally {
      await caisseActor.close()
      if (paymentId) {
        await api.cancelPayment(paymentId).catch(() => undefined)
      }
    }
  })

  test("BUG CONNU : le reçu affiche l'identifiant interne au lieu du numéro de table", async ({ browser }) => {
    const serveurLogin = await api.login(serveur.email, serveur.password)
    const order = await api.createOrder(serveurLogin.token, {
      tableId: table.id,
      serveurId: serveur.id,
      itemId: menuItem.id,
      quantity: 1,
    })
    for (const status of ["recue", "en_preparation", "pret", "servie"]) {
      await api.updateOrderStatus(adminToken, order.id, status)
    }
    const payment = await api.createPayment({ tableId: table.id })

    const admin = await createActor(browser)
    try {
      const page = admin.page
      await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
      await page.goto(`/recu/${payment.id}`)

      const tableRow = page.locator(".receipt-meta").filter({ hasText: "Table" })
      await expect(tableRow).toBeVisible()

      test.fail(
        true,
        `BUG : le reçu affiche « Table ${table.id} » (identifiant interne) au lieu de « Table ${table.number} ».`,
      )
      await expect(tableRow.locator("b")).toHaveText(`Table ${table.number}`)
    } finally {
      await api.cancelPayment(payment.id).catch(() => undefined)
      await admin.close()
    }
  })

  test("BUG CONNU : la carte annonce l'inverse de la disponibilité réelle", async ({ browser }) => {
    const admin = await createActor(browser)
    const initialMenu = await api.listMenu()
    const initialAvailable = Boolean(
      initialMenu.find((item) => Number(item.id) === Number(menuItem.id))?.disponible,
    )
    try {
      const page = admin.page
      await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
      await expect(page).toHaveURL(/\/tableau-de-bord/)
      await page.goto("/admin/carte")
      await expect(page.getByRole("heading", { name: "Carte & plats du jour" })).toBeVisible()

      await page.locator(".category-manage").filter({ hasText: "Entrées" }).click()
      const itemRow = page.locator(".manage-item").filter({ hasText: menuItem.nom })
      await expect(itemRow).toBeVisible()

      const toggle = itemRow.locator(".availability")
      await expect(toggle).toHaveText(initialAvailable ? "Disponible" : "Épuisé")

      await toggle.click()
      await expect(toggle).toHaveText(initialAvailable ? "Épuisé" : "Disponible")

      // L'utilisateur doit voir un message cohérent avec le nouvel état.
      // On cible le texte exact du toast de succès : le toast d'erreur
      // « Article épuisé : … » diffusé par le WebSocket ne doit pas fausser
      // l'assertion.
      test.fail(true, "BUG : le toast de disponibilité est inversé (il décrit l'état précédent).")
      await expect(
        page.getByText(initialAvailable ? "Article épuisé" : "Article disponible", { exact: true }),
      ).toBeVisible()
    } finally {
      // Remise en état initial même si l'assertion ci-dessus échoue.
      await api.setItemAvailability(menuItem.id, initialAvailable).catch(() => undefined)
      await admin.close()
    }
  })

  test("signaler un article épuisé sans sélection est refusé", async ({ browser }) => {
    const cuisineActor = await createActor(browser)
    try {
      const page = cuisineActor.page
      await loginAs(page, cuisinier.email, cuisinier.password)
      await expect(page).toHaveURL(/\/cuisine/)
      const panel = page.locator(".exhausted-panel")
      await expect(panel).toBeVisible()

      // Aucun article sélectionné (le select reste sur "Choisir un article…").
      await panel.getByRole("button", { name: "Signaler épuisé" }).click()

      await expect(page.getByText("Choisissez un article à signaler").first()).toBeVisible()
      await expect(page.getByText(/signalé épuisé/)).toHaveCount(0)
    } finally {
      await cuisineActor.close()
    }
  })
})
