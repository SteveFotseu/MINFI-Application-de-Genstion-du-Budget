'use client';

// ============================================================
// FICHIER  : src/lib/gbe/chapitres.ts
// RÔLE     : « code - libellé » du chapitre d'une ligne de
//            crédit. Le back-end n'y renvoie que le libellé : le
//            code est retrouvé dans le référentiel des sections.
// ============================================================

import { useEffect, useState } from 'react';
import { ref } from './referentiel';

interface AvecChapitre { sectionId?: string; chapitreId: string; chapitreLibelle?: string | null }

export function useLibelleChapitre(credits: AvecChapitre | AvecChapitre[] | null | undefined): (c: AvecChapitre) => string {
  const [codes, setCodes] = useState<Record<string, string>>({});
  const liste = !credits ? [] : Array.isArray(credits) ? credits : [credits];
  const sections = [...new Set(liste.map(c => c.sectionId).filter(Boolean))].sort().join(',');

  useEffect(() => {
    if (!sections) return;
    let vivant = true;
    sections.split(',').forEach(id => ref.chapitresSection(id)
      .then(cs => { if (vivant) setCodes(cur => ({ ...cur, ...Object.fromEntries(cs.map(c => [c.id, c.codeComplet || c.codeChap])) })); })
      .catch(() => { /* le libellé seul reste affiché */ }));
    return () => { vivant = false; };
  }, [sections]);

  return c => [codes[c.chapitreId], c.chapitreLibelle].filter(Boolean).join(' - ') || '—';
}
