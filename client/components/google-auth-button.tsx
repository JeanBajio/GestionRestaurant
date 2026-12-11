import { useEffect, useRef, useState } from "react"

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: Record<string, unknown>) => void
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
        }
      }
    }
  }
}

const CLIENT_ID = String((import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || "").trim()

let googleScriptPromise: Promise<void> | null = null

const loadGoogleScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google n'est pas disponible dans cet environnement."))
  }

  if (window.google?.accounts?.id) return Promise.resolve()
  if (googleScriptPromise) return googleScriptPromise

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]')

    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true })
      existing.addEventListener("error", () => reject(new Error("Impossible de charger le service Google.")), { once: true })
      return
    }

    const script = document.createElement("script")
    script.src = "https://accounts.google.com/gsi/client"
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error("Impossible de charger le service Google."))
    document.head.appendChild(script)
  })

  return googleScriptPromise
}

type GoogleAuthButtonProps = {
  mode: "login" | "register"
  onCredential: (credential: string) => void
  onError?: (message: string) => void
  disabled?: boolean
}

export function GoogleAuthButton({ mode, onCredential, onError, disabled = false }: GoogleAuthButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const credentialRef = useRef(onCredential)
  const errorRef = useRef(onError)
  const [unavailable, setUnavailable] = useState(!CLIENT_ID)

  useEffect(() => {
    credentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    errorRef.current = onError
  }, [onError])

  useEffect(() => {
    if (!CLIENT_ID || disabled) return
    let cancelled = false

    loadGoogleScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id || !containerRef.current) return

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          auto_select: false,
          cancel_on_tap_outside: true,
          ux_mode: "popup",
          callback: (response: { credential?: string }) => {
            if (response?.credential) {
              credentialRef.current(response.credential)
            } else {
              errorRef.current?.("Connexion Google annulée.")
            }
          },
        })

        const container = containerRef.current
        const width = Math.min(360, Math.max(220, Math.floor(container.clientWidth || 300)))
        container.innerHTML = ""

        window.google.accounts.id.renderButton(container, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: mode === "register" ? "signup_with" : "continue_with",
          shape: "pill",
          logo_alignment: "left",
          width,
          locale: "fr",
        })
      })
      .catch((error: unknown) => {
        setUnavailable(true)
        errorRef.current?.(error instanceof Error ? error.message : "Impossible de charger le service Google.")
      })

    return () => {
      cancelled = true
    }
  }, [disabled, mode])

  if (unavailable) {
    return (
      <div className="google-auth-unavailable" role="status">
        Connexion Google indisponible pour le moment.
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="google-auth"
      aria-label={mode === "register" ? "S’inscrire avec Google" : "Continuer avec Google"}
    />
  )
}
