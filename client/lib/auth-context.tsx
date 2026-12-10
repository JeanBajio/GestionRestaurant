"use client"
import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { api, authStorage, type Role, type User } from "@/lib/api"

type AuthValue = {
  user: User | null
  token: string | null
  role: Role | null
  loading: boolean
  signIn: (login: string) => Promise<void>
  signOut: () => void
  has: (...roles: Role[]) => boolean
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const navigate = useNavigate()

  useEffect(() => {
    const storedToken = authStorage.getToken()
    const storedUser = authStorage.getUserRaw()

    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser) as User | null
        if (parsedUser?.id) {
          setUser(parsedUser)
        }
      } catch {
        authStorage.clear()
      }
    }

    if (!storedToken) {
      setUser(null)
      setToken(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setToken(storedToken)

    api.auth.me()
      .then(({ user: currentUser }) => {
        setUser(currentUser)
        setToken(storedToken)
        // Source de vérité = serveur : si le rôle/statut a changé, on l'applique.
        authStorage.set(storedToken, currentUser)
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : ""
        if (message.includes("Session expirée") || message.includes("Token") || message.includes("401")) {
          setUser(null)
          setToken(null)
          authStorage.clear()
          if (typeof window !== "undefined" && !["/", "/connexion", "/inscription", "/en-attente", "/reinitialiser"].includes(window.location.pathname)) {
            navigate("/connexion")
          }
          return
        }

        toast.error("Serveur injoignable")
      })
      .finally(() => setLoading(false))
  }, [navigate])

  const value = useMemo<AuthValue>(() => ({
    user,
    token,
    role: user?.role || null,
    loading,
    async signIn(login: string) {
      const loginInput = document.getElementById("login") as HTMLInputElement | null
      const passwordInput = document.getElementById("password") as HTMLInputElement | null
      const enteredLogin = (loginInput?.value || login || "").trim()
      const password = (passwordInput?.value || "").trim()

      if (!enteredLogin || !password) {
        toast.error("Saisissez votre identifiant et votre mot de passe.")
        return
      }

      try {
        const session = await api.auth.login(enteredLogin, password)
        setUser(session.user)
        setToken(session.token)
        authStorage.set(session.token, session.user)

        const next = session.user.status === "en_attente"
          ? "/en-attente"
          : session.user.role === "admin"
            ? "/tableau-de-bord"
            : session.user.role === "serveur"
              ? "/salle"
              : session.user.role === "cuisinier"
                ? "/cuisine"
                : "/caisse"

        navigate(next)
      } catch (error) {
        const message = error instanceof Error ? error.message : "Une erreur est survenue"
        setUser(null)
        setToken(null)
        authStorage.clear()

        if (message.toLowerCase().includes("en attente") || message.toLowerCase().includes("validation")) {
          navigate("/en-attente")
          toast.error(message)
          return
        }

        if (message.toLowerCase().includes("inactif") || message.toLowerCase().includes("désactivé") || message.toLowerCase().includes("compte désactivé") || message.toLowerCase().includes("compte non actif")) {
          toast.error("Compte désactivé")
        } else {
          toast.error(message || "Identifiants invalides")
        }

        navigate("/connexion")
      }
    },
    signOut() {
      setUser(null)
      setToken(null)
      authStorage.clear()
      toast.success("Vous êtes déconnecté.")
      if (typeof window !== "undefined") {
        window.location.assign("/connexion")
      } else {
        navigate("/connexion")
      }
    },
    has(...roles) {
      return !!user && roles.includes(user.role)
    },
  }), [loading, navigate, token, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error("useAuth doit être utilisé dans AuthProvider")
  return value
}
