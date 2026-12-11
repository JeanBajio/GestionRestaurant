"use client"
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { api, ApiError, authEvents, authStorage, type Role, type User } from "@/lib/api"
import { homeForUser, resolveNextPath } from "@/lib/authorization"
import { queryKeys, useSessionQuery } from "@/lib/queries"

export type AuthStatus = "loading" | "authenticated" | "anonymous"

type SignOutOptions = {
  /** Naviguer vers /connexion après nettoyage (défaut : true). */
  redirect?: boolean
  /** Ne pas afficher « Vous êtes déconnecté » (déconnexion subie). */
  silent?: boolean
}

type AuthValue = {
  user: User | null
  token: string | null
  role: Role | null
  status: AuthStatus
  loading: boolean
  sessionExpired: boolean
  signIn: (email: string, password: string, next?: string | null) => Promise<void>
  signInWithGoogle: (credential: string, next?: string | null) => Promise<void>
  signOut: (options?: SignOutOptions) => void
  has: (...roles: Role[]) => boolean
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

const VALID_ROLES: Role[] = ["admin", "serveur", "cuisinier", "caissier"]

function readStoredUser(): User | null {
  if (typeof window === "undefined") return null
  const raw = authStorage.getUserRaw()
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as User | null
    if (!parsed?.id || !parsed?.role || !VALID_ROLES.includes(parsed.role)) {
      authStorage.clear()
      return null
    }
    return parsed
  } catch {
    authStorage.clear()
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()

  // Le token et l'utilisateur sont lus de façon synchrone (sessionStorage) pour
  // éviter un état « non connecté » transitoire. La session reste néanmoins
  // « en cours de validation » tant que /auth/me n'a pas répondu.
  const initialState = useRef<{ token: string | null; user: User | null; status: AuthStatus } | null>(null)
  if (!initialState.current) {
    const storedToken = authStorage.getToken()
    initialState.current = {
      token: storedToken,
      user: storedToken ? readStoredUser() : null,
      status: storedToken ? "loading" : "anonymous",
    }
  }

  const [token, setToken] = useState<string | null>(initialState.current.token)
  const [user, setUser] = useState<User | null>(initialState.current.user)
  const [status, setStatus] = useState<AuthStatus>(initialState.current.status)
  const [sessionExpired, setSessionExpired] = useState(false)
  const lastSessionError = useRef<string | null>(null)

  const session = useSessionQuery(token)
  const sessionUser = session.data?.user ?? null

  const routeNext = useMemo(() => new URLSearchParams(location.search).get("next"), [location.search])

  /**
   * Compense une session perdue : purge le stockage, l'état React et TOUT le
   * cache React Query (données liées à l'utilisateur précédent), puis redirige
   * vers la connexion en conservant la destination initiale.
   */
  const expireSession = useCallback((message?: string) => {
    const detail = String(message || "").trim()
    authStorage.clear()
    setUser(null)
    setToken(null)
    setStatus("anonymous")
    setSessionExpired(true)
    lastSessionError.current = null

    void queryClient.cancelQueries()
    queryClient.clear()

    toast.error(detail && !/token|session|invalide|expir/i.test(detail)
      ? detail
      : "Votre session a expiré, reconnectez-vous.")

    // La redirection est laissée à la garde de route (une seule décision par
    // rendu). Elle utilise `sessionExpired` pour ajouter `reason=session` et
    // éviter toute double navigation qui imbriquerait les paramètres `next`.
  }, [queryClient])

  // La session serveur est la source de vérité : on réhydrate l'utilisateur
  // (rôle, statut, e-mail) à chaque /auth/me réussi.
  useEffect(() => {
    if (!token || !sessionUser) return
    setUser(sessionUser)
    setStatus("authenticated")
    setSessionExpired(false)
    lastSessionError.current = null
    authStorage.set(token, sessionUser)
  }, [sessionUser, token])

  // Échec de validation de session : compensation complète.
  useEffect(() => {
    if (!token || !session.isError) return

    const error = session.error
    const statusCode = error instanceof ApiError ? error.status : 0
    const message = error instanceof Error ? error.message : "Session invalide"
    const key = `${token}:${statusCode}:${message}`
    if (lastSessionError.current === key) return
    lastSessionError.current = key

    if (statusCode === 401 || statusCode === 403) {
      expireSession(message)
      return
    }

    // Panne réseau / 5xx : on ne déconnecte pas brutalement un utilisateur qui
    // possède déjà une session locale, mais on ne prétend pas non plus qu'elle
    // est validée s'il n'y a aucun utilisateur en cache.
    setStatus(user ? "authenticated" : "anonymous")
    toast.error("Vérification de session impossible. Le serveur est injoignable.")
  }, [expireSession, session.error, session.isError, token, user])

  // Toute requête API qui reçoit un 401 (hors /auth/me) déclenche la même
  // compensation, y compris les mutations et les requêtes de fond.
  useEffect(() => authEvents.onUnauthorized(({ message }) => {
    expireSession(message)
  }), [expireSession])

  const openSession = useCallback((next: { token: string; user: User }, requestedNext?: string | null) => {
    // Purge du cache précédent avant d'hydrater la nouvelle identité.
    void queryClient.cancelQueries()
    queryClient.clear()

    authStorage.set(next.token, next.user)
    setUser(next.user)
    setToken(next.token)
    setStatus("authenticated")
    setSessionExpired(false)
    lastSessionError.current = null

    // Cache de session immédiat : évite un écran de chargement après connexion.
    queryClient.setQueryData(queryKeys.session(next.token), { user: next.user })

    navigate(resolveNextPath(requestedNext ?? routeNext, next.user), { replace: true })
  }, [navigate, queryClient, routeNext])

  const handleLoginError = useCallback((error: unknown) => {
    const message = error instanceof Error ? error.message : "Une erreur est survenue"

    // Rollback : aucune session partielle ne doit subsister après un échec.
    authStorage.clear()
    setUser(null)
    setToken(null)
    setStatus("anonymous")
    lastSessionError.current = null
    void queryClient.cancelQueries()
    queryClient.clear()

    toast.error(message || "Identifiants invalides")
    if (typeof window !== "undefined" && window.location.pathname !== "/connexion") {
      navigate("/connexion", { replace: true })
    }
  }, [navigate, queryClient])

  const signIn = useCallback(async (email: string, password: string, next?: string | null) => {
    const enteredEmail = String(email || "").trim()
    const enteredPassword = String(password || "")

    if (!enteredEmail || !enteredPassword) {
      toast.error("Saisissez votre adresse e-mail et votre mot de passe.")
      return
    }

    try {
      openSession(await api.auth.login(enteredEmail, enteredPassword), next)
    } catch (error) {
      handleLoginError(error)
    }
  }, [handleLoginError, openSession])

  const signInWithGoogle = useCallback(async (credential: string, next?: string | null) => {
    try {
      openSession(await api.auth.googleLogin(credential), next)
    } catch (error) {
      handleLoginError(error)
    }
  }, [handleLoginError, openSession])

  const signOut = useCallback((options: SignOutOptions = {}) => {
    const { redirect = true, silent = false } = options

    authStorage.clear()
    setUser(null)
    setToken(null)
    setStatus("anonymous")
    setSessionExpired(false)
    lastSessionError.current = null

    void queryClient.cancelQueries()
    queryClient.clear()

    if (redirect) navigate("/connexion", { replace: true })
    if (!silent) toast.success("Vous êtes déconnecté.")
  }, [navigate, queryClient])

  const refreshSession = useCallback(async () => {
    if (!token) return
    await queryClient.invalidateQueries({ queryKey: queryKeys.session(token) })
  }, [queryClient, token])

  const value = useMemo<AuthValue>(() => ({
    user,
    token,
    role: user?.role ?? null,
    status,
    loading: status === "loading",
    sessionExpired,
    signIn,
    signInWithGoogle,
    signOut,
    has(...roles) {
      return Boolean(user && roles.includes(user.role))
    },
    refreshSession,
  }), [refreshSession, sessionExpired, signIn, signInWithGoogle, signOut, status, token, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error("useAuth doit être utilisé dans AuthProvider")
  return value
}

/** Destination d'accueil exposée pour les composants de navigation. */
export { homeForUser }
