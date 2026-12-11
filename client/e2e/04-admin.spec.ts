import { expect, test } from "./fixtures"
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  RestaurantApi,
  TEST_PASSWORD,
  uniqueEmail,
  uniqueName,
  type RawTable,
} from "./helpers/restaurant-api"
import { loginAs } from "./helpers/ui"

let api: RestaurantApi
let pendingEmail: string
let pendingName: string
let pendingUserId: number | undefined

test.beforeAll(async () => {
  api = await RestaurantApi.create()
  pendingEmail = uniqueEmail("validation")
  pendingName = uniqueName("Membre E2E")
  const user = await api.register({
    name: pendingName,
    email: pendingEmail,
    password: TEST_PASSWORD,
    role: "caissier",
  })
  pendingUserId = Number(user.id)
})

test.afterAll(async () => {
  if (pendingUserId) {
    await api.deleteUser(pendingUserId).catch(() => undefined)
  }
  await api.dispose()
})

test.describe("Espace administrateur", () => {
  test("tableau de bord : indicateurs, recherche et filtres", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await expect(page).toHaveURL(/\/tableau-de-bord/)
    await expect(page.getByRole("heading", { name: /Bonjour/ })).toBeVisible()

    for (const metric of ["Commandes aujourd’hui", "Recette du jour", "Tables occupées", "En attente"]) {
      await expect(page.getByText(metric, { exact: true })).toBeVisible()
    }
    await expect(page.getByText("Commandes récentes")).toBeVisible()
    await expect(page.getByText("Accès rapides")).toBeVisible()

    // Le tableau des commandes récentes est triable et paginé.
    const table = page.locator(".data-table").first()
    await expect(table).toBeVisible()
    await expect(page.getByRole("columnheader", { name: "Commande" })).toBeVisible()
    await page.getByLabel("Nombre de lignes par page").selectOption("10")
    await expect(table.locator("tbody tr")).toHaveCount(10)

    await page.getByRole("link", { name: "Tout voir →" }).click()
    await expect(page).toHaveURL(/\/historique/)
  })

  test("personnel : validation, réinitialisation, désactivation/activation et suppression", async ({
    page,
  }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto("/admin/personnel")
    await expect(page.getByRole("heading", { name: "Personnel" })).toBeVisible()

    const search = page.getByRole("searchbox", { name: /Rechercher un membre/ })
    await search.fill(pendingEmail)
    const row = page.locator("tbody tr").filter({ hasText: pendingEmail })
    await expect(row).toBeVisible()
    await expect(row.getByText("En attente")).toBeVisible()

    // Validation avec attribution du rôle.
    await row.getByLabel(`Rôle de ${pendingName}`).selectOption("caissier")
    await row.getByRole("button", { name: "Valider" }).click()
    await expect(page.getByText("Compte validé").first()).toBeVisible()
    await expect(row.getByText("Actif")).toBeVisible()
    await expect(row.getByText("Caissier", { exact: true })).toBeVisible()

    // Réinitialisation du mot de passe : validation puis succès.
    await row.getByRole("button", { name: "Réinit. mot de passe" }).click()
    const resetDialog = page.getByRole("dialog", { name: "Réinitialiser le mot de passe" })
    await expect(resetDialog).toBeVisible()

    await resetDialog.getByLabel("Nouveau mot de passe").fill("court")
    await resetDialog.getByLabel("Confirmer le mot de passe").fill("court")
    await resetDialog.getByRole("button", { name: "Réinitialiser" }).click()

    // Un mot de passe trop court est refusé : la boîte reste ouverte et
    // l'ancien mot de passe continue de fonctionner. On n'assert pas le toast
    // (transitoire) pour éviter un test instable sous charge.
    await expect(resetDialog).toBeVisible()
    const stillOriginalPassword = await api.login(pendingEmail, TEST_PASSWORD)
    expect(stillOriginalPassword.token).toBeTruthy()

    await resetDialog.getByLabel("Nouveau mot de passe").fill("ResetPass123!")
    await resetDialog.getByLabel("Confirmer le mot de passe").fill("ResetPass123!")
    await resetDialog.getByRole("button", { name: "Réinitialiser" }).click()
    await expect(page.getByText("Mot de passe réinitialisé").first()).toBeVisible()
    await expect(resetDialog).toBeHidden()

    const loginWithNewPassword = await api.login(pendingEmail, "ResetPass123!")
    expect(loginWithNewPassword.token).toBeTruthy()

    // Désactivation : le compte ne doit plus pouvoir se connecter.
    await row.getByRole("button", { name: "Désactiver" }).click()
    await expect(page.getByText("Statut mis à jour").first()).toBeVisible()
    await expect(row.getByText("Inactif")).toBeVisible()

    const disabledLogin = await api
      .login(pendingEmail, "ResetPass123!")
      .then(() => "connexion acceptée")
      .catch((error: unknown) => String(error))
    expect(disabledLogin).toMatch(/désactivé/i)

    // Réactivation.
    await row.getByRole("button", { name: "Activer" }).click()
    await expect(row.getByText("Actif")).toBeVisible()
    const enabledLogin = await api.login(pendingEmail, "ResetPass123!")
    expect(enabledLogin.token).toBeTruthy()

    // Suppression (confirmation native).
    page.once("dialog", (dialog) => dialog.accept())
    await row.getByRole("button", { name: "Supprimer" }).click()
    await expect(page.getByText("Compte supprimé").first()).toBeVisible()
    await expect(row).toBeHidden()
    expect(await api.findUserByEmail(pendingEmail)).toBeUndefined()
    pendingUserId = undefined
  })

  test("tables : ajout, modification de la capacité et suppression", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto("/admin/tables")
    await expect(page.getByRole("heading", { name: "Tables" })).toBeVisible()

    const before = await api.listTables()
    let newTable: RawTable | undefined

    try {
      await page.getByRole("button", { name: /Ajouter une table/ }).click()
      await expect(page.getByText("Table ajoutée").first()).toBeVisible()

      await expect
        .poll(async () => {
          const tables = await api.listTables()
          newTable = tables.find(
            (table) => !before.some((existing) => Number(existing.id) === Number(table.id)),
          )
          return Boolean(newTable)
        })
        .toBe(true)

      const search = page.getByRole("searchbox", { name: /Rechercher une table/ })
      await search.fill(String(newTable!.numero))
      const row = page.locator("tbody tr").filter({ hasText: `Table ${newTable!.numero}` })
      await expect(row).toBeVisible()
      await expect(row).toContainText("4 couverts")

      page.once("dialog", (dialog) => dialog.accept("6"))
      await row.getByRole("button", { name: "Modifier" }).click()
      await expect(page.getByText("Table mise à jour").first()).toBeVisible()
      await expect(row).toContainText("6 couverts")

      page.once("dialog", (dialog) => dialog.accept())
      await row.getByRole("button", { name: "Supprimer" }).click()
      await expect(page.getByText("Table supprimée").first()).toBeVisible()
      await expect(row).toBeHidden()

      const remaining = await api.listTables()
      expect(remaining.some((table) => Number(table.id) === Number(newTable!.id))).toBe(false)
      newTable = undefined
    } finally {
      if (newTable) {
        await api.deleteTable(newTable.id).catch(() => undefined)
      }
    }
  })

  test("journal d'audit : consultation, recherche et filtre", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto("/admin/journal")
    await expect(page.getByRole("heading", { name: "Journal d’audit" })).toBeVisible()
    await expect(page.getByText("Dernières activités")).toBeVisible()

    const search = page.getByRole("searchbox", { name: /Rechercher une action/ })
    await search.fill("Connexion")
    await expect(page.locator("tbody tr").filter({ hasText: "Connexion" }).first()).toBeVisible()

    await search.fill("zzz-aucune-entree-e2e-zzz")
    await expect(page.getByText("Aucune entrée dans le journal.")).toBeVisible()
    await page.getByRole("button", { name: "Réinitialiser" }).click()

    const actionFilter = page.getByLabel(/Filtrer par type d.action/i)
    await expect(actionFilter).toBeVisible()
  })

  test("historique : onglets, filtres et export CSV", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto("/historique")
    await expect(page.getByRole("heading", { name: "Historique" })).toBeVisible()

    // Onglet Commandes (par défaut).
    await expect(page.getByRole("button", { name: "Commandes" })).toHaveClass(/selected/)
    await expect(page.getByRole("button", { name: "Filtrer à partir du" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Filtrer jusqu’au" })).toBeVisible()
    await expect(page.getByLabel("Filtrer par table")).toBeVisible()
    await page.getByLabel("Filtrer par statut").first().selectOption("payee")
    await expect(page.locator(".data-table")).toBeVisible()

    // Raccourci de période : « Aujourd’hui » doit rester sélectionnable.
    await page.getByRole("button", { name: "Aujourd’hui" }).click()
    await expect(page.getByRole("button", { name: "Aujourd’hui" })).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator(".data-table")).toBeVisible()

    // Onglet Paiements.
    await page.getByRole("button", { name: "Paiements" }).click()
    await expect(page.getByRole("button", { name: "Paiements" })).toHaveClass(/selected/)
    await expect(page.getByRole("columnheader", { name: "Reçu" })).toBeVisible()
    await expect(page.getByRole("columnheader", { name: "Montant" })).toBeVisible()
    await page.getByLabel("Filtrer par statut").first().selectOption("valide")

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Exporter/ }).click(),
    ])
    expect(download.suggestedFilename()).toBe("historique-paiements.csv")
    await expect(page.getByText("Export CSV prêt").first()).toBeVisible()
  })

  test("recettes : indicateurs, période et export CSV", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await page.goto("/recettes")
    await expect(page.getByRole("heading", { name: "Recettes", exact: true })).toBeVisible()

    for (const metric of ["Aujourd’hui", "Ce mois", "Paiements", "Ticket moyen"]) {
      await expect(page.getByText(metric, { exact: true })).toBeVisible()
    }
    await expect(page.getByText("Évolution des recettes")).toBeVisible()
    await expect(page.getByText("Détail des paiements")).toBeVisible()

    await expect(page.locator(".chart")).toBeVisible()

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Exporter CSV/ }).click(),
    ])
    expect(download.suggestedFilename()).toBe("recettes.csv")
  })
})
