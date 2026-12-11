"use client"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { api } from "@/lib/api"
import { GoogleAuthButton } from "@/components/google-auth-button"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const registrationSchema = z
  .object({
    name: z.string().trim().min(2, "Indiquez votre nom complet."),
    email: z
      .string()
      .trim()
      .min(1, "Indiquez votre adresse e-mail.")
      .regex(emailPattern, "Adresse e-mail invalide."),
    password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
    confirmPassword: z.string().min(1, "Confirmez votre mot de passe."),
    role: z.enum(["serveur", "caissier", "cuisinier"]),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les mots de passe ne correspondent pas.",
  })

type RegistrationValues = z.infer<typeof registrationSchema>

const roleOptions = [
  { id: "serveur", label: "Serveur" },
  { id: "caissier", label: "Caissier" },
  { id: "cuisinier", label: "Cuisinier" },
] as const

type RegistrationFormProps = {
  onSubmitted: () => void
  onGoToLogin: () => void
}

export function RegistrationForm({ onSubmitted, onGoToLogin }: RegistrationFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isValid, isSubmitting, touchedFields, dirtyFields },
  } = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "serveur",
    },
  })

  const selectedRole = watch("role")
  const showError = (field: keyof RegistrationValues) =>
    Boolean(errors[field]) && Boolean(touchedFields[field] || dirtyFields[field])

  const onSubmit = handleSubmit(async (values) => {
    try {
      await api.auth.register(values.name, values.email, values.password, values.role)
      toast.success("Votre demande a bien été envoyée.")
      onSubmitted()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Impossible de créer le compte")
    }
  })

  const submitGoogle = (credential: string) => {
    void api.auth.googleRegister(credential, selectedRole)
      .then(() => {
        toast.success("Votre demande a bien été envoyée.")
        onSubmitted()
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : "Impossible de créer le compte")
      })
  }

  return (
    <section className="panel login-card">
      <div className="login-card-top">
        <span className="eyebrow">ESPACE ÉQUIPE</span>
        <h2>Créer un compte</h2>
        <p>Remplissez vos informations pour demander l’accès. Votre e-mail servira d’identifiant.</p>
      </div>

      <form id="registration-form" onSubmit={onSubmit} noValidate>
        <label>
          Nom complet
          <input
            {...register("name")}
            aria-invalid={errors.name ? true : undefined}
            placeholder="ex. Andry Rakoto"
            autoComplete="name"
          />
        </label>
        {showError("name") && <small className="field-error">{errors.name?.message}</small>}

        <label>
          Adresse e-mail
          <input
            {...register("email")}
            type="email"
            aria-invalid={errors.email ? true : undefined}
            placeholder="ex. andry@varyco.mg"
            autoComplete="email"
          />
        </label>
        {showError("email") && <small className="field-error">{errors.email?.message}</small>}

        <label>
          Mot de passe
          <input
            {...register("password")}
            type="password"
            aria-invalid={errors.password ? true : undefined}
            placeholder="8 caractères minimum"
            autoComplete="new-password"
          />
        </label>
        {showError("password") && <small className="field-error">{errors.password?.message}</small>}

        <label>
          Confirmer le mot de passe
          <input
            {...register("confirmPassword")}
            type="password"
            aria-invalid={errors.confirmPassword ? true : undefined}
            placeholder="Confirmez votre mot de passe"
            autoComplete="new-password"
          />
        </label>
        {showError("confirmPassword") && <small className="field-error">{errors.confirmPassword?.message}</small>}

        <div className="role-choice-block">
          <span className="eyebrow">VOTRE POSTE</span>
          <div className="role-choice-row">
            {roleOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`role-choice-btn ${selectedRole === option.id ? "selected" : ""}`}
                data-role={option.id}
                onClick={() => setValue("role", option.id, { shouldValidate: true, shouldDirty: true })}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </form>

      <div className="google-separator"><span>ou</span></div>
      <GoogleAuthButton
        mode="register"
        disabled={isSubmitting}
        onCredential={submitGoogle}
        onError={(message) => toast.error(message)}
      />

      <button
        type="submit"
        form="registration-form"
        className="primary-btn full"
        disabled={!isValid || isSubmitting}
      >
        {isSubmitting ? "Création…" : <>Créer mon compte <span>→</span></>}
      </button>

      <div className="signup-note">
        Déjà un compte ? <button type="button" onClick={onGoToLogin}>Se connecter</button>
      </div>
    </section>
  )
}
