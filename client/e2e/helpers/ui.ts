import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test"

export async function preparePage(page: Page) {
  await page.route("https://accounts.google.com/**", (route) => route.abort())
}

/** Connexion via le formulaire réel (e-mail + mot de passe). */
export async function loginAs(page: Page, email: string, password: string) {
  await page.goto("/connexion")
  await page.getByLabel("Adresse e-mail", { exact: true }).fill(email)
  await page.getByLabel("Mot de passe", { exact: true }).fill(password)
  await page.getByRole("button", { name: /Se connecter/ }).click()
}

/** Déconnexion via le menu latéral + confirmation. */
export async function logout(page: Page) {
  await page.getByRole("button", { name: "Se déconnecter" }).click()
  const dialog = page.getByRole("dialog", { name: "Se déconnecter" })
  await expect(dialog).toBeVisible()
  await dialog.getByRole("button", { name: "Se déconnecter" }).click()
  await expect(page).toHaveURL(/\/connexion/)
}

export type Actor = {
  context: BrowserContext
  page: Page
  pageErrors: string[]
  close: () => Promise<void>
}

/**
 * Crée un navigateur isolé (sessionStorage séparé) pour tester plusieurs rôles
 * en parallèle (serveur / cuisine / caisse).
 */
export async function createActor(browser: Browser): Promise<Actor> {
  const context = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    locale: "fr-FR",
    timezoneId: "Indian/Antananarivo",
  })
  const page = await context.newPage()
  const pageErrors: string[] = []
  page.on("pageerror", (error) => pageErrors.push(error.stack || error.message))
  await preparePage(page)

  return {
    context,
    page,
    pageErrors,
    async close() {
      await context.close()
      expect(pageErrors, "Des erreurs JavaScript non gérées ont été détectées").toEqual([])
    },
  }
}

/** Attend que la connexion Socket.IO soit établie (pas d'API publique côté client). */
export async function waitForRealtime(page: Page) {
  await page.waitForTimeout(1_500)
}
