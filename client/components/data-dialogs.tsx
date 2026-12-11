"use client"

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"
import { ImagePlus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { api, type Category, type Item, type Table } from "@/lib/api"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="dialog-field">
      <span className="dialog-label">{label}</span>
      {children}
      {hint ? <span className="dialog-hint">{hint}</span> : null}
    </label>
  )
}

function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p className="dialog-error" role="alert">
      {message}
    </p>
  )
}

// ---------------------------------------------------------------------------
// Article (création / modification)
// ---------------------------------------------------------------------------
type ItemDialogProps = {
  open: boolean
  mode: "create" | "edit"
  item?: Item
  categories: Category[]
  defaultCategoryId?: number
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function ItemDialog({ open, mode, item, categories, defaultCategoryId, onOpenChange, onSaved }: ItemDialogProps) {
  const [nom, setNom] = useState("")
  const [prix, setPrix] = useState("")
  const [categorieId, setCategorieId] = useState(1)
  const [description, setDescription] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const photoInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      if (photoPreview?.startsWith("blob:")) URL.revokeObjectURL(photoPreview)
    }
  }, [photoPreview])

  useEffect(() => {
    if (!open) return
    setNom(item?.name ?? "")
    setPrix(item ? String(item.price) : "")
    setCategorieId(item?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? 1)
    setDescription(item?.description ?? "")
    setBusy(false)
    setError(null)
    setPhoto(null)
    setPhotoPreview(item?.image ?? null)
    setPhotoError(null)
    setDragging(false)
    // `categories` n'est pas une dépendance volontaire : on ne veut pas
    // réinitialiser la saisie quand la liste se rafraîchit en arrière-plan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id, defaultCategoryId])

  const choosePhoto = (file: File | null) => {
    if (!file) return
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Format non autorisé. Utilisez JPG, PNG ou WEBP.")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoError("La photo doit faire moins de 2 Mo.")
      return
    }
    setPhotoError(null)
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const removeSelectedPhoto = () => {
    setPhoto(null)
    setPhotoPreview(item?.image ?? null)
    setPhotoError(null)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = nom.trim()
    const price = Number(prix)

    if (!name) {
      setError("Le nom de l’article est obligatoire.")
      return
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError("Indiquez un prix positif, en Ariary.")
      return
    }

    setBusy(true)
    setError(null)
    try {
      let itemId: number | undefined = item?.id
      if (mode === "create") {
        const created = await api.menu.create({
          nom: name,
          categorie_id: categorieId,
          prix: price,
          description: description.trim(),
          disponible: true,
          image: "item-placeholder.svg",
        })
        itemId = created.id
        toast.success("Article ajouté")
      } else if (item) {
        await api.menu.update(item.id, {
          nom: name,
          categorie_id: categorieId,
          prix: price,
          description: description.trim(),
        })
        toast.success("Article mis à jour")
      }

      if (photo && itemId) {
        try {
          await api.menu.uploadImage(itemId, photo)
        } catch {
          toast.error("Article enregistré, mais l’envoi de la photo a échoué.")
        }
      }

      onSaved()
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enregistrement impossible")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next) }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Nouvel article" : "Modifier l’article"}</DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Ajoutez un plat avec sa photo, son prix et sa catégorie."
              : "Mettez à jour le nom, le prix, la catégorie, la description ou la photo du plat."}
          </DialogDescription>
        </DialogHeader>
        <form className="dialog-form" onSubmit={submit}>
          <div className="dialog-field">
            <span className="dialog-label">Photo de l’article</span>
            <div
              className={`photo-dropzone ${dragging ? "dragging" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault()
                setDragging(false)
                choosePhoto(event.dataTransfer.files?.[0] ?? null)
              }}
            >
              {photoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoPreview} alt="Aperçu de la photo de l’article" className="photo-preview" />
              ) : (
                <span className="photo-placeholder"><ImagePlus /><span>Aucune photo</span></span>
              )}
              <div className="photo-actions">
                <button type="button" className="outline-btn" onClick={() => photoInputRef.current?.click()}>
                  {photoPreview ? "Changer la photo" : "Choisir une photo"}
                </button>
                {photo ? (
                  <button type="button" className="text-action danger photo-remove" onClick={removeSelectedPhoto}>
                    <Trash2 /> Retirer
                  </button>
                ) : (
                  <span className="dialog-hint">Glissez-déposez une image ou parcourez vos fichiers.</span>
                )}
              </div>
            </div>
            <span className="dialog-hint">JPG, PNG ou WEBP · 2 Mo maximum.</span>
            {photoError ? <span className="dialog-error-inline">{photoError}</span> : null}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(event) => {
                choosePhoto(event.target.files?.[0] ?? null)
                event.target.value = ""
              }}
            />
          </div>
          <Field label="Nom de l’article">
            <input
              value={nom}
              onChange={(event) => setNom(event.target.value)}
              placeholder="Ex. Poulet rôti"
              autoFocus
              required
            />
          </Field>
          <div className="dialog-grid-2">
            <Field label="Prix (Ariary)">
              <input
                type="number"
                min={0}
                step={100}
                inputMode="numeric"
                value={prix}
                onChange={(event) => setPrix(event.target.value)}
                placeholder="Ex. 9500"
                required
              />
            </Field>
            <Field label="Catégorie">
              <select value={categorieId} onChange={(event) => setCategorieId(Number(event.target.value))}>
                {categories.map((entry) => (
                  <option key={entry.id} value={entry.id}>{entry.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Description" hint="Facultatif — affichée sous le nom du plat.">
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ex. Servi avec du riz et des légumes."
              rows={3}
            />
          </Field>
          <ErrorMessage message={error} />
          <DialogFooter>
            <DialogClose className="outline-btn" disabled={busy}>Annuler</DialogClose>
            <button type="submit" className="primary-btn" disabled={busy}>
              {busy ? "Enregistrement…" : mode === "create" ? "Créer l’article" : "Enregistrer"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Catégorie
// ---------------------------------------------------------------------------
export function CategoryDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [nom, setNom] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setNom("")
    setBusy(false)
    setError(null)
  }, [open])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = nom.trim()
    if (!name) {
      setError("Le nom de la catégorie est obligatoire.")
      return
    }

    setBusy(true)
    setError(null)
    try {
      await api.categories.create({ nom: name })
      toast.success("Catégorie ajoutée")
      onSaved()
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ajout impossible")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next) }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Nouvelle catégorie</DialogTitle>
          <DialogDescription>Regroupez des articles sous un même intitulé dans la carte.</DialogDescription>
        </DialogHeader>
        <form className="dialog-form" onSubmit={submit}>
          <Field label="Nom de la catégorie">
            <input
              value={nom}
              onChange={(event) => setNom(event.target.value)}
              placeholder="Ex. Grillades"
              autoFocus
              required
            />
          </Field>
          <ErrorMessage message={error} />
          <DialogFooter>
            <DialogClose className="outline-btn" disabled={busy}>Annuler</DialogClose>
            <button type="submit" className="primary-btn" disabled={busy}>
              {busy ? "Création…" : "Créer la catégorie"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Table (création / modification)
// ---------------------------------------------------------------------------
export function TableDialog({
  open,
  table,
  defaultNumero,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  table?: Table
  defaultNumero: number
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [numero, setNumero] = useState("")
  const [capacite, setCapacite] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setNumero(String(table?.number ?? defaultNumero))
    setCapacite(String(table?.seats ?? 4))
    setBusy(false)
    setError(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, table?.id])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextNumero = Number(numero)
    const nextCapacite = Number(capacite)

    if (!Number.isInteger(nextNumero) || nextNumero < 1) {
      setError("Le numéro de table doit être un entier positif.")
      return
    }
    if (!Number.isInteger(nextCapacite) || nextCapacite < 1) {
      setError("Le nombre de places doit être un entier positif.")
      return
    }

    setBusy(true)
    setError(null)
    try {
      if (table) {
        await api.tables.update(table.id, { numero: nextNumero, capacite: nextCapacite })
        toast.success("Table mise à jour")
      } else {
        await api.tables.create({ numero: nextNumero, capacite: nextCapacite, etat: "libre" })
        toast.success("Table ajoutée")
      }
      onSaved()
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Enregistrement impossible")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next) }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{table ? "Modifier la table" : "Ajouter une table"}</DialogTitle>
          <DialogDescription>
            {table ? "Ajustez le numéro ou le nombre de places de la table." : "La table sera créée libre, prête à accueillir des clients."}
          </DialogDescription>
        </DialogHeader>
        <form className="dialog-form" onSubmit={submit}>
          <div className="dialog-grid-2">
            <Field label="Numéro">
              <input
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={numero}
                onChange={(event) => setNumero(event.target.value)}
                autoFocus
                required
              />
            </Field>
            <Field label="Places">
              <input
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={capacite}
                onChange={(event) => setCapacite(event.target.value)}
                required
              />
            </Field>
          </div>
          <ErrorMessage message={error} />
          <DialogFooter>
            <DialogClose className="outline-btn" disabled={busy}>Annuler</DialogClose>
            <button type="submit" className="primary-btn" disabled={busy}>
              {busy ? "Enregistrement…" : table ? "Enregistrer" : "Créer la table"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Motif obligatoire (annulation de commande ou de paiement)
// ---------------------------------------------------------------------------
export function ReasonDialog({
  open,
  title,
  description,
  label,
  placeholder,
  confirmLabel,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  title: string
  description?: string
  label: string
  placeholder?: string
  confirmLabel: string
  onOpenChange: (open: boolean) => void
  onConfirm: (reason: string) => Promise<void> | void
}) {
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setReason("")
    setBusy(false)
    setError(null)
  }, [open])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = reason.trim()
    if (!value) {
      setError("Le motif est obligatoire.")
      return
    }

    setBusy(true)
    setError(null)
    try {
      await onConfirm(value)
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action impossible")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next) }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form className="dialog-form" onSubmit={submit}>
          <Field label={label} hint="Ce motif sera conservé dans le journal d’audit.">
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={placeholder}
              rows={3}
              autoFocus
              required
            />
          </Field>
          <ErrorMessage message={error} />
          <DialogFooter>
            <DialogClose className="outline-btn" disabled={busy}>Annuler</DialogClose>
            <button type="submit" className="primary-btn btn-danger" disabled={busy}>
              {busy ? "Enregistrement…" : confirmLabel}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Confirmation d'une action destructive
// ---------------------------------------------------------------------------
export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<void> | void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setBusy(false)
    setError(null)
  }, [open])

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action impossible")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) onOpenChange(next) }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <ErrorMessage message={error} />
        <DialogFooter>
          <DialogClose className="outline-btn" disabled={busy}>Annuler</DialogClose>
          <button type="button" className="primary-btn btn-danger" onClick={() => void confirm()} disabled={busy}>
            {busy ? "Suppression…" : confirmLabel}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
