"use client"
import { useForm } from "react-hook-form"
import { useLocation } from "react-router-dom"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { GoogleAuthButton } from "@/components/google-auth-button"
import { useAuth } from "@/lib/auth-context"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Indiquez votre adresse e-mail.")
    .regex(emailPattern, "Adresse e-mail invalide."),
  password: z.string().min(1, "Saisissez votre mot de passe."),
})

type LoginValues = z.infer<typeof loginSchema>

type LoginFormProps = {
  onGoToRegister: () => void
  onForgotPassword: () => void
}

export function LoginForm({ onGoToRegister, onForgotPassword }: LoginFormProps) {
  const { signIn, signInWithGoogle } = useAuth()
  const params = new URLSearchParams(useLocation().search)
  const reason = params.get("reason")
  const next = params.get("next")
  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isSubmitting, touchedFields, dirtyFields },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
    defaultValues: { email: "", password: "" },
  })

  const showError = (field: keyof LoginValues) =>
    Boolean(errors[field]) && Boolean(touchedFields[field] || dirtyFields[field])

  const onSubmit = handleSubmit(async (values) => {
    await signIn(values.email, values.password, next)
  })

  return (
    <>
      <div className="login-card-top">
        <span className="eyebrow">ESPACE ÉQUIPE</span>
        <h2>Connexion</h2>
        <p>Connectez-vous avec votre adresse e-mail.</p>
      </div>

      {reason === "session" && (
        <p className="login-notice" role="status">Votre session a expiré. Reconnectez-vous pour continuer.</p>
      )}
      {reason === "disabled" && (
        <p className="login-notice login-notice-error" role="alert">Votre compte a été désactivé. Contactez un administrateur.</p>
      )}

      <form id="login-form" onSubmit={onSubmit} noValidate>
        <label>
          Adresse e-mail
          <input
            {...register("email")}
            type="email"
            placeholder="ex. miora@varyco.mg"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
          />
        </label>
        {showError("email") && <small className="field-error">{errors.email?.message}</small>}

        <label>
          Mot de passe
          <input
            {...register("password")}
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
          />
        </label>
        {showError("password") && <small className="field-error">{errors.password?.message}</small>}
      </form>

      <div className="forgot" onClick={onForgotPassword}>Mot de passe oublié ?</div>
      <div className="google-separator"><span>ou</span></div>
      <GoogleAuthButton
        mode="login"
        disabled={isSubmitting}
        onCredential={(credential) => void signInWithGoogle(credential, next)}
        onError={(message) => toast.error(message)}
      />

      <button
        type="submit"
        form="login-form"
        className="primary-btn full"
        disabled={!isValid || isSubmitting}
      >
        {isSubmitting ? "Connexion…" : <>Se connecter <span>→</span></>}
      </button>

      <div className="signup-note">
        Pas encore de compte ? <button type="button" onClick={onGoToRegister}>Créer un compte</button>
      </div>
    </>
  )
}
