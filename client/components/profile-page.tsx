"use client"

import { AtSign, CalendarDays, ChevronRight, KeyRound, Mail, ShieldCheck, UserRound, UserX } from "lucide-react"
import type { User } from "@/lib/api"
import { Link } from "@/lib/nav"

const ROLE_LABELS: Record<User["role"], string> = {
  admin: "Administrateur",
  serveur: "Serveur",
  cuisinier: "Cuisine",
  caissier: "Caissier",
}

const STATUS_META: Record<User["status"], { label: string; color: string }> = {
  actif: { label: "Compte actif", color: "green" },
  en_attente: { label: "En attente de validation", color: "amber" },
  inactif: { label: "Compte désactivé", color: "slate" },
}

function formatMemberSince(createdAt?: number | null) {
  if (!createdAt) return null
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(date)
}

/**
 * Profil de la personne connectée : informations du compte et raccourcis de
 * sécurité. Affiché dans la coque du tableau de bord pour tous les rôles.
 */
export function ProfilePage({ user, onDeleteAccount }: { user: User; onDeleteAccount: () => void }) {
  const status = STATUS_META[user.status]
  const memberSince = formatMemberSince(user.createdAt)
  const initial = user.name.trim().slice(0, 1).toUpperCase() || "?"

  return (
    <div className="profile-page">
      <section className="panel profile-hero">
        <div className="profile-avatar" aria-hidden>{initial}</div>
        <div className="profile-hero-text">
          <span className="eyebrow">MEMBRE DE L’ÉQUIPE</span>
          <h2>{user.name}</h2>
          <p>{ROLE_LABELS[user.role]} · Vary&amp;Co</p>
          <div className="profile-badges">
            <span className={`status status-${status.color}`}><i />{status.label}</span>
          </div>
        </div>
      </section>

      <div className="profile-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Informations personnelles</h3>
              <p>Coordonnées rattachées à votre compte.</p>
            </div>
          </div>
          <dl className="profile-facts">
            <div>
              <dt><UserRound /> Nom complet</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt><Mail /> Adresse e-mail</dt>
              <dd>{user.email || "Non renseignée"}</dd>
            </div>
            <div>
              <dt><AtSign /> Identifiant</dt>
              <dd>{user.login || "—"}</dd>
            </div>
            <div>
              <dt><ShieldCheck /> Rôle</dt>
              <dd>{ROLE_LABELS[user.role]}</dd>
            </div>
            {memberSince ? (
              <div>
                <dt><CalendarDays /> Membre depuis</dt>
                <dd>{memberSince}</dd>
              </div>
            ) : null}
          </dl>
          <p className="profile-note">
            Pour modifier votre nom, votre adresse e-mail ou votre rôle, contactez un administrateur.
          </p>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Sécurité &amp; session</h3>
              <p>Protégez l’accès à votre espace.</p>
            </div>
          </div>
          <div className="profile-actions">
            <Link className="profile-action" href="/reinitialiser">
              <span className="profile-action-icon"><KeyRound /></span>
              <span>
                <b>Changer mon mot de passe</b>
                <small>Mettez à jour le mot de passe de connexion.</small>
              </span>
              <ChevronRight />
            </Link>
            <button className="profile-action profile-action-danger" type="button" onClick={onDeleteAccount}>
              <span className="profile-action-icon danger"><UserX /></span>
              <span>
                <b>Supprimer le compte</b>
                <small>Cette action est définitive et irréversible.</small>
              </span>
              <ChevronRight />
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
