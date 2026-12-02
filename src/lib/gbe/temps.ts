// ============================================================
// FICHIER  : src/lib/gbe/temps.ts
// RÔLE     : Helpers de date « maintenant » (échéances, dates
//            limites) regroupés hors des composants.
// ============================================================

/** Horodatage courant (ms) */
export const maintenant = (): number => Date.now();

/** Vrai si la date ISO est passée */
export function estEchu(iso?: string | null): boolean {
  return !!iso && new Date(iso).getTime() <= maintenant();
}

/** Millisecondes restantes avant la date ISO (négatif si passée) */
export function msRestantes(iso: string): number {
  return new Date(iso).getTime() - maintenant();
}
