import { expect, test } from "./fixtures"
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  RestaurantApi,
  TEST_PASSWORD,
  type CreatedUser,
} from "./helpers/restaurant-api"
import { loginAs, logout } from "./helpers/ui"

let api: RestaurantApi
let user: CreatedUser

test.beforeAll(async () => {
  api = await RestaurantApi.create()
  user = await api.createActivatedUser("serveur", "Auth E2E")
})

test.afterAll(async () => {
  if (user) {
    await api.deleteUser(user.id).catch(() => undefined)
  }
  await api.dispose()
})

test.describe("Authentification", () => {
  test("la page de connexion valide les champs avant l'envoi", async ({ page }) => {
    await page.goto("/connexion")

    await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible()
    await expect(page.getByText("ESPACE ÉQUIPE")).toBeVisible()

    const email = page.getByLabel("Adresse e-mail", { exact: true })
    const password = page.getByLabel("Mot de passe", { exact: true })
    const submit = page.getByRole("button", { name: /Se connecter/ })

    await expect(submit).toBeDisabled()

    await email.fill("pas-un-email")
    await email.blur()
    await expect(page.getByText("Adresse e-mail invalide.")).toBeVisible()
    await expect(submit).toBeDisabled()

    await email.fill(user.email)
    await password.fill("mot-de-passe-trop-court")
    await expect(submit).toBeEnabled()
  })

  test("un identifiant erroné affiche une erreur et ne crée pas de session", async ({ page }) => {
    await page.goto("/connexion")
    await page.getByLabel("Adresse e-mail", { exact: true }).fill(user.email)
    await page.getByLabel("Mot de passe", { exact: true }).fill("MauvaisMotDePasse!42")
    await page.getByRole("button", { name: /Se connecter/ }).click()

    await expect(page).toHaveURL(/\/connexion/)
    await expect(page.getByText("Identifiants invalides").first()).toBeVisible()
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem("auth_token")))
      .toBeNull()
  })

  test("connexion administrateur, tableau de bord et persistance de session", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)

    await expect(page).toHaveURL(/\/tableau-de-bord/)
    await expect(page.getByRole("heading", { name: /Bonjour/ })).toBeVisible()
    await expect(page.getByText("Commandes aujourd’hui", { exact: true })).toBeVisible()
    await expect(page.getByText("Recette du jour", { exact: true })).toBeVisible()
    await expect(page.getByText("Tables occupées")).toBeVisible()
    await expect(page.getByText("En attente")).toBeVisible()

    // La navigation de l'admin doit exposer les écrans de gestion.
    for (const label of ["Historique", "Recettes", "Carte & plats du jour", "Tables", "Personnel", "Journal"]) {
      await expect(page.getByRole("link", { name: label, exact: true })).toBeVisible()
    }

    await page.reload()
    await expect(page).toHaveURL(/\/tableau-de-bord/)
    await expect(page.getByRole("heading", { name: /Bonjour/ })).toBeVisible()
  })

  test("les routes protégées redirigent un visiteur vers la connexion", async ({ page }) => {
    await page.goto("/admin/personnel")
    await expect(page).toHaveURL(/\/connexion/)

    await page.goto("/recu/1")
    await expect(page).toHaveURL(/\/connexion/)
  })

  test("la déconnexion demande une confirmation", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await expect(page).toHaveURL(/\/tableau-de-bord/)

    await page.getByRole("button", { name: "Se déconnecter" }).click()
    const dialog = page.getByRole("dialog", { name: "Se déconnecter" })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText(/Vous allez quitter votre espace/)).toBeVisible()

    await dialog.getByRole("button", { name: "Annuler" }).click()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/\/tableau-de-bord/)

    await page.getByRole("button", { name: "Se déconnecter" }).click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole("button", { name: "Se déconnecter" }).click()

    await expect(page).toHaveURL(/\/connexion/)
    await expect
      .poll(() => page.evaluate(() => sessionStorage.getItem("auth_token")))
      .toBeNull()
  })

  test("le nom dans la barre latérale ouvre la page de profil", async ({ page }) => {
    await loginAs(page, user.email, user.password)
    await expect(page).toHaveURL(/\/salle/)

    await page.locator(".user-chip").click()
    await expect(page).toHaveURL(/\/profil/)
    await expect(page.getByRole("heading", { name: "Mon profil" })).toBeVisible()
    await expect(page.getByText(user.name, { exact: true }).first()).toBeVisible()
    await expect(page.getByText(user.email, { exact: true }).first()).toBeVisible()

    // Le raccourci de sécurité mène au formulaire de changement de mot de passe.
    await page.getByRole("link", { name: /Changer mon mot de passe/i }).click()
    await expect(page).toHaveURL(/\/reinitialiser/)
  })

  test("modification du mot de passe depuis l'espace personnel", async ({ page }) => {
    const newPassword = "NouveauPass123!"

    await loginAs(page, user.email, user.password)
    await expect(page).toHaveURL(/\/salle/)

    await page.goto("/reinitialiser")
    await expect(page.getByRole("heading", { name: "Changer mon mot de passe" })).toBeVisible()

    // Ancien mot de passe incorrect : l'action doit être refusée.
    await page.locator("#old-password").fill("AncienMotDePasseFaux!1")
    await page.locator("#new-password").fill(newPassword)
    await page.getByRole("button", { name: "Mettre à jour" }).click()
    await expect(page.getByText(/ancien mot de passe est incorrect/i).first()).toBeVisible()

    // Bon mot de passe : la mise à jour réussit et l'application revient en arrière.
    await page.locator("#old-password").fill(user.password)
    await page.getByRole("button", { name: "Mettre à jour" }).click()
    await expect(page).toHaveURL(/\/salle/)

    await logout(page)

    await loginAs(page, user.email, newPassword)
    await expect(page).toHaveURL(/\/salle/)

    // On remet le mot de passe initial pour ne pas perturber les autres runs.
    await api.resetUserPassword(user.id, TEST_PASSWORD)
  })
})
