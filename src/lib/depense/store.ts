'use client';

// ============================================================
// FICHIER  : src/lib/depense/store.ts
// RÔLE     : Persistance (localStorage) + hook React du module
//            Dépense. Toutes les pages des 5 acteurs partagent
//            ce même état : une action faite dans l'espace
//            Ordonnateur apparaît immédiatement dans l'espace
//            Fournisseur, CF, etc. (y compris dans un autre
//            onglet du navigateur).
//
// 🔌 BRANCHEMENT API : remplacer load()/save() et les appels
//    à `run(W.xxx, ...)` par des fetch vers le back-end.
// ============================================================

import { useCallback, useSyncExternalStore } from 'react';
import type { DepenseState } from './workflow';
import { genererEtatDemo, STATE_VERSION } from './seed';

const LS_KEY = 'gbe_depenses_demo';
const EVENT  = 'gbe-depenses-change';

/** Instantané en mémoire (même référence tant que rien ne change) */
let cache: DepenseState | null = null;

function getSnapshot(): DepenseState {
  if (!cache) cache = load();
  return cache;
}

function getServerSnapshot(): DepenseState | null {
  return null;
}

function subscribe(onChange: () => void) {
  const onLocal = () => onChange();
  // Modification faite dans un autre onglet → on relit le stockage
  const onStorage = (e: StorageEvent) => { if (e.key === LS_KEY) { cache = null; onChange(); } };
  window.addEventListener(EVENT, onLocal);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, onLocal);
    window.removeEventListener('storage', onStorage);
  };
}

function load(): DepenseState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DepenseState;
      if (parsed.version === STATE_VERSION) return parsed;
    }
  } catch { /* données corrompues → régénération */ }
  const s = genererEtatDemo();
  save(s, false);
  return s;
}

function save(s: DepenseState, notify = true) {
  cache = s;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(s));
  } catch { /* stockage indisponible : l'état reste en mémoire */ }
  if (notify) window.dispatchEvent(new Event(EVENT));
}

export function reinitialiserDemo() {
  save(genererEtatDemo());
}

export function useDepenses() {
  // null côté serveur / au premier rendu (hydratation), puis l'état réel
  const state = useSyncExternalStore<DepenseState | null>(subscribe, getSnapshot, getServerSnapshot);

  /**
   * Applique une transition du workflow et persiste le résultat.
   * Lève l'erreur métier (message lisible) si la garde échoue.
   */
  const run = useCallback(<A extends unknown[]>(fn: (s: DepenseState, ...args: A) => DepenseState, ...args: A) => {
    const next = fn(getSnapshot(), ...args);
    save(next);
    return next;
  }, []);

  /** Variante pour les transitions qui renvoient [état, valeur] */
  const runWith = useCallback(<A extends unknown[], R>(fn: (s: DepenseState, ...args: A) => [DepenseState, R], ...args: A): R => {
    const [next, value] = fn(getSnapshot(), ...args);
    save(next);
    return value;
  }, []);

  return { state, run, runWith };
}
