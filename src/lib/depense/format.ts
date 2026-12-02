// ============================================================
// FICHIER  : src/lib/depense/format.ts
// RÔLE     : Helpers de formatage du module Dépense :
//            montants FCFA, dates, montant en lettres (FR).
// ============================================================

export function fcfa(n: number | undefined | null): string {
  if (n === undefined || n === null || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(n)) + ' FCFA';
}

export function nombre(n: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(n);
}

export function dateCourte(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function dateHeure(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function joursRestants(iso: string): number {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / 86_400_000);
}

// ── Montant en lettres ──────────────────────────────────────
const UNITES = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
  'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize',
  'dix-sept', 'dix-huit', 'dix-neuf',
];
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

function moinsDeCent(n: number): string {
  if (n < 20) return UNITES[n];
  if (n < 70) {
    const d = Math.floor(n / 10), u = n % 10;
    if (u === 0) return DIZAINES[d];
    if (u === 1) return `${DIZAINES[d]} et un`;
    return `${DIZAINES[d]}-${UNITES[u]}`;
  }
  if (n < 80) {
    const r = n - 60;
    if (r === 11) return 'soixante et onze';
    return `soixante-${UNITES[r]}`;
  }
  // 80..99
  const r = n - 80;
  if (r === 0) return 'quatre-vingts';
  return `quatre-vingt-${UNITES[r]}`;
}

function moinsDeMille(n: number): string {
  const c = Math.floor(n / 100), r = n % 100;
  let s = '';
  if (c === 1) s = 'cent';
  else if (c > 1) s = `${UNITES[c]} cent${r === 0 ? 's' : ''}`;
  if (r > 0) s = s ? `${s} ${moinsDeCent(r)}` : moinsDeCent(r);
  return s;
}

export function enLettres(montant: number): string {
  let n = Math.round(Math.abs(montant));
  if (n === 0) return 'zéro';
  const parts: string[] = [];
  const milliards = Math.floor(n / 1e9); n %= 1e9;
  const millions  = Math.floor(n / 1e6); n %= 1e6;
  const milliers  = Math.floor(n / 1e3); n %= 1e3;

  if (milliards) parts.push(`${moinsDeMille(milliards)} milliard${milliards > 1 ? 's' : ''}`);
  if (millions)  parts.push(`${moinsDeMille(millions)} million${millions > 1 ? 's' : ''}`);
  if (milliers) {
    // « mille » est invariable ; « cent » et « vingt » ne prennent pas de s devant mille
    const m = milliers === 1 ? 'mille' : `${moinsDeMille(milliers).replace(/cents$/, 'cent').replace(/vingts$/, 'vingt')} mille`;
    parts.push(m);
  }
  if (n) parts.push(moinsDeMille(n));
  return parts.join(' ');
}

export function montantEnLettresFCFA(montant: number): string {
  const s = enLettres(montant);
  return `${s.charAt(0).toUpperCase()}${s.slice(1)} francs CFA`;
}
