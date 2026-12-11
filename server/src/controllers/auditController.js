const db = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const ACTION_LABELS = {
  register: 'Inscription',
  login: 'Connexion',
  login_failed: 'Échec de connexion',
  login_failed_block: 'Compte bloqué',
  password_change: 'Mot de passe modifié',
  user_validate: 'Compte validé',
  user_update: 'Compte modifié',
  user_deactivate: 'Compte désactivé',
  user_delete: 'Compte supprimé',
  user_delete_self: 'Compte supprimé',
  email_otp_send: 'Code de vérification envoyé',
  email_otp_send_failed: "Échec d'envoi du code",
  email_otp_failed: 'Code de vérification incorrect',
  email_verify: 'Adresse e-mail vérifiée',
  order_create: 'Commande créée',
  order_status_update: 'Statut commande',
  order_cancel: 'Commande annulée',
  order_item_add: 'Article ajouté',
  payment_create: 'Paiement encaissé',
  payment_cancel: 'Paiement annulé',
  table_create: 'Table créée',
  table_update: 'Table modifiée',
  table_delete: 'Table supprimée',
  item_create: 'Article créé',
  item_update: 'Article modifié',
  item_delete: 'Article supprimé',
};

const FIELD_LABELS = {
  payment_id: 'Paiement',
  order_id: 'Commande',
  table_id: 'Table',
  total: 'Total',
  amount: 'Montant',
  mode: 'Mode',
  status: 'Statut',
  login: 'Identifiant',
  userId: 'Utilisateur',
  role_demande: 'Rôle demandé',
  statut_compte: 'Statut du compte',
  success: 'Succès',
  tentatives_echec: 'Échecs',
  bloque_jusqua: 'Bloqué jusqu’à',
  changed: 'Modifié',
  motif: 'Motif',
  cible: 'Cible',
  id: 'ID',
  numero: 'Numéro',
  capacite: 'Capacité',
  item_id: 'Article',
  quantite: 'Quantité',
  nom: 'Nom',
  role: 'Rôle',
};

const VALUE_LABELS = {
  envoyee: 'Envoyée',
  recue: 'Reçue',
  en_preparation: 'En préparation',
  pret: 'Prête',
  servie: 'Servie',
  payee: 'Payée',
  annulee: 'Annulée',
  actif: 'Actif',
  inactif: 'Inactif',
  en_attente: 'En attente',
  especes: 'Espèces',
  mobile_money: 'Mobile money',
  mobile: 'Mobile money',
  carte: 'Carte',
  true: 'Oui',
  false: 'Non',
};

const formatValue = (value) => {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non';
  if (typeof value === 'object') {
    try { return JSON.stringify(value); } catch { return String(value); }
  }
  const key = String(value);
  return VALUE_LABELS[key] ?? key;
};

const formatDetail = (raw) => {
  if (raw === null || raw === undefined || raw === '') return '';

  let value = raw;
  // Le détail est stocké en JSON (TEXT) : on le parse (parfois deux fois).
  for (let i = 0; i < 2 && typeof value === 'string'; i += 1) {
    try { value = JSON.parse(value); } catch { return value; }
  }

  if (!value || typeof value !== 'object') return String(value);

  return Object.entries(value)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `${FIELD_LABELS[k] || k} : ${formatValue(v)}`)
    .join(' · ');
};

const auditController = {
  list: asyncHandler(async (req, res) => {
    const [rows] = await db.execute(
      'SELECT a.id, a.action, a.cible, a.detail, a.cree_le, u.nom AS user FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.cree_le DESC LIMIT 300'
    );

    const payload = rows.map((row) => ({
      id: row.id,
      date: row.cree_le,
      user: row.user || 'Système',
      action: ACTION_LABELS[row.action] || row.action,
      detail: formatDetail(row.detail),
    }));

    res.json(payload);
  }),
};

module.exports = auditController;
