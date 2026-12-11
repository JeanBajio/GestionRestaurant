import type { Role, User } from "@/lib/api"

/**
 * Politique d'accès côté front.
 *
 * Cette table est la source de vérité unique pour :
 * - les routes publiques (accessibles sans session) ;
 * - les routes réservées aux visiteurs (un utilisateur connecté y est renvoyé
 *   vers son espace) ;
 * - les rôles autorisés par route.
 *
 * Elle doit rester alignée avec les middlewares `auth` + `roles` du serveur.
 */

/** Routes accessibles sans session. */
export const PUBLIC_ROUTES = new Set(["/", "/connexion", "/inscription"])

/** Routes où un utilisateur déjà connecté n'a rien à faire. */
export const GUEST_ONLY_ROUTES = new Set(["/", "/connexion", "/inscription"])

/** Routes qui exigent une session, sans restriction de rôle. */
export const AUTH_ONLY_ROUTES = new Set(["/en-attente", "/reinitialiser", "/profil"])

type RouteRule = { prefix: string; roles: Role[] }

const ROUTE_ROLES: RouteRule[] = [
  { prefix: "/tableau-de-bord", roles: ["admin"] },
  { prefix: "/salle", roles: ["serveur"] },
  { prefix: "/cuisine", roles: ["cuisinier"] },
  { prefix: "/caisse", roles: ["caissier"] },
  { prefix: "/historique", roles: ["admin", "caissier"] },
  { prefix: "/recettes", roles: ["admin", "caissier"] },
  { prefix: "/admin/carte", roles: ["admin"] },
  { prefix: "/admin/tables", roles: ["admin"] },
  { prefix: "/admin/personnel", roles: ["admin"] },
  { prefix: "/admin/journal", roles: ["admin"] },
  { prefix: "/recu", roles: ["admin", "caissier"] },
]

const roleHomes: Record<Role, string> = {
  admin: "/tableau-de-bord",
  serveur: "/salle",
  cuisinier: "/cuisine",
  caissier: "/caisse",
}

const isPrefixMatch = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`)

/** Rôles autorisés pour une route, ou null si la route n'impose pas de rôle. */
export function rolesForRoute(pathname: string): Role[] | null {
  const match = ROUTE_ROLES.find((entry) => isPrefixMatch(pathname, entry.prefix))
  return match?.roles ?? null
}

export function isPublicRoute(pathname: string) {
  return PUBLIC_ROUTES.has(pathname)
}

export function isGuestOnlyRoute(pathname: string) {
  return GUEST_ONLY_ROUTES.has(pathname)
}

export function isAuthOnlyRoute(pathname: string) {
  return AUTH_ONLY_ROUTES.has(pathname)
}

/** Une route connue de l'application (publique, protégée ou sans restriction de rôle). */
export function isKnownRoute(pathname: string) {
  if (!pathname || !pathname.startsWith("/")) return false
  if (PUBLIC_ROUTES.has(pathname) || AUTH_ONLY_ROUTES.has(pathname)) return true
  return ROUTE_ROLES.some((entry) => isPrefixMatch(pathname, entry.prefix))
}

export function homeForRole(role?: Role | null) {
  return role ? roleHomes[role] : "/connexion"
}

/** Destination d'accueil en tenant compte du statut du compte. */
export function homeForUser(user?: Pick<User, "role" | "status"> | null) {
  if (!user) return "/connexion"
  if (user.status === "en_attente") return "/en-attente"
  if (user.status !== "actif") return "/connexion"
  return homeForRole(user.role)
}

export function canAccessRoute(user: User | null, pathname: string) {
  if (!isKnownRoute(pathname)) return false
  if (PUBLIC_ROUTES.has(pathname)) return true
  if (!user) return false

  // Un compte en attente ne peut voir que l'écran d'attente.
  if (pathname === "/en-attente") return user.status === "en_attente"
  if (user.status !== "actif") return false

  const roles = rolesForRoute(pathname)
  return !roles || roles.includes(user.role)
}

/**
 * Sécurise le paramètre `?next=` : uniquement un chemin interne connu et
 * autorisé pour l'utilisateur. Empêche les redirections ouvertes.
 */
export function resolveNextPath(rawNext: string | null | undefined, user: User): string {
  const fallback = homeForUser(user)
  if (!rawNext) return fallback

  let candidate = String(rawNext).trim()
  if (!candidate) return fallback

  // URL absolue : on n'accepte que la même origine.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
    if (typeof window === "undefined") return fallback
    try {
      const url = new URL(candidate)
      if (url.origin !== window.location.origin) return fallback
      candidate = `${url.pathname}${url.search}`
    } catch {
      return fallback
    }
  }

  // Refuse les chemins protocol-relative (`//evil.example`).
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback

  const [pathname, search = ""] = candidate.split("?", 2)
  if (!isKnownRoute(pathname)) return fallback
  if (!canAccessRoute(user, pathname)) return fallback

  return search ? `${pathname}?${search}` : pathname
}

/** Chemin courant + query string, utilisable comme destination de retour. */
export function currentPath() {
  if (typeof window === "undefined") return "/"
  return `${window.location.pathname}${window.location.search}`
}
