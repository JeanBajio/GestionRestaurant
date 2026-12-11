import { expect, test } from "./fixtures"
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  RestaurantApi,
  TEST_PASSWORD,
  uniqueEmail,
  uniqueName,
} from "./helpers/restaurant-api"
import { createActor, loginAs } from "./helpers/ui"

let api: RestaurantApi
let createdUserId: number | undefined

test.beforeAll(async () => {
  api = await RestaurantApi.create()
})

test.afterAll(async () => {
  if (createdUserId) {
    await api.deleteUser(createdUserId).catch(() => undefined)
  }
  await api.dispose()
})

test.describe("Inscription et validation des comptes", () => {
  test("le formulaire d'inscription valide les champs et le poste choisi", async ({ page }) => {
    await page.goto("/inscription")
    await expect(page.getByRole("heading", { name: "Créer un compte" })).toBeVisible()

    const submit = page.getByRole("button", { name: /Créer mon compte/ })
    await expect(submit).toBeDisabled()

    await page.getByLabel("Nom complet").fill("A")
    await page.getByLabel("Nom complet").blur()
    await expect(page.getByText("Indiquez votre nom complet.")).toBeVisible()

    await page.getByLabel("Adresse e-mail", { exact: true }).fill("pas-un-email")
    await page.getByLabel("Adresse e-mail", { exact: true }).blur()
    await expect(page.getByText("Adresse e-mail invalide.")).toBeVisible()

    await page.getByLabel("Mot de passe", { exact: true }).fill("court")
    await expect(page.getByText("Le mot de passe doit contenir au moins 8 caractères.")).toBeVisible()

    await page.getByLabel("Confirmer le mot de passe").fill("different")
    await page.getByLabel("Confirmer le mot de passe").blur()
    await expect(page.getByText("Les mots de passe ne correspondent pas.")).toBeVisible()
    await expect(submit).toBeDisabled()

    // Le choix du poste est bien pris en compte.
    const caissier = page.getByRole("button", { name: "Caissier", exact: true })
    await caissier.click()
    await expect(caissier).toHaveClass(/selected/)
  })

  test("inscription, blocage tant que le compte est en attente, validation admin puis connexion", async ({
    page,
    browser,
  }) => {
    const email = uniqueEmail("inscription")
    const name = uniqueName("Inscription E2E")

    await page.goto("/inscription")
    await page.getByLabel("Nom complet").fill(name)
    await page.getByLabel("Adresse e-mail", { exact: true }).fill(email)
    await page.getByLabel("Mot de passe", { exact: true }).fill(TEST_PASSWORD)
    await page.getByLabel("Confirmer le mot de passe").fill(TEST_PASSWORD)
    await page.getByRole("button", { name: "Serveur", exact: true }).click()

    const submit = page.getByRole("button", { name: /Créer mon compte/ })
    await expect(submit).toBeEnabled()
    await submit.click()

    await expect(page.getByRole("heading", { name: "Demande envoyée" })).toBeVisible()
    await expect(page.getByText("Votre compte sera actif dès que l’administrateur l’aura validé.")).toBeVisible()

    const pendingUser = await api.findUserByEmail(email)
    expect(pendingUser, "Le compte doit être créé côté API").toBeTruthy()
    createdUserId = Number(pendingUser?.id)

    await page.getByRole("button", { name: "Retour à la connexion" }).click()
    await expect(page).toHaveURL(/\/connexion/)

    // Tant que l'admin n'a pas validé, la connexion est refusée.
    await loginAs(page, email, TEST_PASSWORD)
    await expect(page).toHaveURL(/\/en-attente/)
    await expect(page.getByRole("heading", { name: "Un petit instant…" })).toBeVisible()
    await expect(page.getByText("COMPTE EN ATTENTE")).toBeVisible()

    // Déconnexion pour revenir à un état neutre.
    await page.getByRole("button", { name: "Se déconnecter" }).click()
    await expect(page).toHaveURL(/\/connexion/)

    // Validation par l'administrateur depuis l'écran Personnel.
    const admin = await createActor(browser)
    try {
      await loginAs(admin.page, ADMIN_EMAIL, ADMIN_PASSWORD)
      await expect(admin.page).toHaveURL(/\/tableau-de-bord/)
      await admin.page.goto("/admin/personnel")
      await expect(admin.page.getByRole("heading", { name: "Personnel" })).toBeVisible()

      const search = admin.page.getByRole("searchbox", { name: /Rechercher un membre/ })
      await search.fill(email)

      const row = admin.page.locator("tbody tr").filter({ hasText: email })
      await expect(row).toBeVisible()
      await expect(row.getByText("En attente")).toBeVisible()

      await row.getByLabel(`Rôle de ${name}`).selectOption("serveur")
      await row.getByRole("button", { name: "Valider" }).click()

      await expect(admin.page.getByText("Compte validé").first()).toBeVisible()
      await expect(row.getByText("Actif")).toBeVisible()

      const validated = await api.findUserByEmail(email)
      expect(validated).toMatchObject({ role: "serveur", statut_compte: "actif" })
    } finally {
      await admin.close()
    }

    // Le compte validé peut maintenant se connecter et arrive sur son espace.
    await loginAs(page, email, TEST_PASSWORD)
    await expect(page).toHaveURL(/\/salle/)
    await expect(page.getByRole("heading", { name: new RegExp(`Bonjour ${name.split(" ")[0]}`) })).toBeVisible()
  })
})
