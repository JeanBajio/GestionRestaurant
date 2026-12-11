const API_URL = (process.env.E2E_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "")
const API_ORIGIN = API_URL.replace(/\/api$/, "")
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@varyco.mg"
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "admin1234"

async function fetchWithTimeout(url: string, init: RequestInit = {}) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(8_000) })
}

/**
 * Vérifie que le backend et le compte administrateur de démonstration sont
 * disponibles avant de lancer les tests. Sans cela, Playwright échouerait avec
 * des timeouts peu lisibles.
 */
export default async function globalSetup() {
  try {
    const health = await fetchWithTimeout(`${API_ORIGIN}/health`)
    if (!health.ok) throw new Error(`HTTP ${health.status}`)
  } catch (error) {
    throw new Error(
      `Le backend n'est pas joignable sur ${API_ORIGIN}.\n` +
        `Démarrez MySQL/XAMPP puis le serveur (npm run dev:server) avant les tests E2E.\n` +
        `Détail : ${error instanceof Error ? error.message : String(error)}`,
    )
  }

  try {
    const response = await fetchWithTimeout(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ADMIN_EMAIL, mot_de_passe: ADMIN_PASSWORD }),
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} — ${await response.text()}`)
    }
  } catch (error) {
    throw new Error(
      `Connexion administrateur impossible (${ADMIN_EMAIL}).\n` +
        `Vérifiez que database/seed.sql a bien été importé.\n` +
        `Détail : ${error instanceof Error ? error.message : String(error)}`,
    )
  }
}
