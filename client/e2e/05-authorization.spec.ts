import { expect, test } from "./fixtures"
import { RestaurantApi, type CreatedUser } from "./helpers/restaurant-api"
import { loginAs } from "./helpers/ui"

let api: RestaurantApi
let serveur: CreatedUser
let cuisinier: CreatedUser
let caissier: CreatedUser

test.beforeAll(async () => {
  api = await RestaurantApi.create()
  serveur = await api.createActivatedUser("serveur", "Droits Serveur")
  cuisinier = await api.createActivatedUser("cuisinier", "Droits Cuisine")
  caissier = await api.createActivatedUser("caissier", "Droits Caisse")
})

test.afterAll(async () => {
  for (const user of [serveur, cuisinier, caissier]) {
    if (user) await api.deleteUser(user.id).catch(() => undefined)
  }
  await api.dispose()
})

test.describe("Contrôle d'accès par rôle", () => {
  test("un serveur ne peut accéder qu'à la salle", async ({ page }) => {
    await loginAs(page, serveur.email, serveur.password)
    await expect(page).toHaveURL(/\/salle/)

    for (const forbidden of ["/admin/personnel", "/admin/tables", "/historique", "/recettes", "/caisse", "/cuisine"]) {
      await page.goto(forbidden)
      await expect(page).toHaveURL(/\/salle/)
    }
  })

  test("un cuisinier ne peut accéder qu'à la cuisine", async ({ page }) => {
    await loginAs(page, cuisinier.email, cuisinier.password)
    await expect(page).toHaveURL(/\/cuisine/)

    for (const forbidden of ["/salle", "/caisse", "/historique", "/recettes", "/admin/carte"]) {
      await page.goto(forbidden)
      await expect(page).toHaveURL(/\/cuisine/)
    }
  })

  test("un caissier accède à la caisse, l'historique et les recettes, pas à l'administration", async ({
    page,
  }) => {
    await loginAs(page, caissier.email, caissier.password)
    await expect(page).toHaveURL(/\/caisse/)

    for (const forbidden of ["/admin/tables", "/admin/personnel", "/admin/journal", "/admin/carte", "/salle", "/cuisine"]) {
      await page.goto(forbidden)
      await expect(page).toHaveURL(/\/caisse/)
    }

    await page.goto("/historique")
    await expect(page).toHaveURL(/\/historique/)
    await page.goto("/recettes")
    await expect(page).toHaveURL(/\/recettes/)
  })
})
