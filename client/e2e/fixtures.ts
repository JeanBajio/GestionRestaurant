import { test as base, expect } from "@playwright/test"

/**
 * Fixture commune à tous les tests :
 * - bloque le script Google GSI (inutile et lent dans les tests) ;
 * - fait échouer le test si une exception JavaScript non gérée survient ;
 * - fait échouer le test si une API métier répond en 5xx.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const pageErrors: string[] = []
    const serverErrors: string[] = []

    page.on("pageerror", (error) => {
      pageErrors.push(error.stack || error.message)
    })

    page.on("response", (response) => {
      const url = response.url()
      if (url.includes("/api/") && response.status() >= 500) {
        serverErrors.push(`${response.status()} ${response.request().method()} ${url}`)
      }
    })

    await page.route("https://accounts.google.com/**", (route) => route.abort())

    await use(page)

    expect(pageErrors, "Des erreurs JavaScript non gérées ont été détectées").toEqual([])
    expect(serverErrors, "Des réponses API 5xx ont été détectées").toEqual([])
  },
})

export { expect }
