// ============================================================
// FICHIER  : src/lib/gbe/referentiel.ts
// RÔLE     : Lecture du référentiel (exercices, programmes,
//            tâches, chapitres, natures, matières, taxes) avec
//            un cache mémoire par session de navigation : les
//            listes ne sont chargées qu'une fois.
// ============================================================

import { api } from '@/lib/api';
import { REFERENTIEL_ENDPOINTS, DEPENSE_ENDPOINTS } from '@/constants/auth';
import type {
  Exercice, Programme, Tache, Chapitre, NatureEconomique, Matiere, Taxe, CreditBudgetaire,
  Action, Activite, ProcedureDepense, ClasseFonctionnelle,
} from '@/types/gbe';

const cache = new Map<string, Promise<unknown>>();

function cached<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    const p = api.get<T>(url).catch(e => { cache.delete(url); throw e; });
    cache.set(url, p);
  }
  return cache.get(url) as Promise<T>;
}

export function viderCacheReferentiel() { cache.clear(); }

export const ref = {
  exercices:          () => cached<Exercice[]>(REFERENTIEL_ENDPOINTS.EXERCICES),
  programmesSection:  (sectionId: string) => cached<Programme[]>(REFERENTIEL_ENDPOINTS.PROGRAMMES_BY_SECTION(sectionId)),
  chapitresSection:   (sectionId: string) => cached<Chapitre[]>(REFERENTIEL_ENDPOINTS.CHAPITRES_BY_SECTION(sectionId)),
  tachesProgramme:    (programmeId: string, exerciceId?: string) => cached<Tache[]>(REFERENTIEL_ENDPOINTS.TACHES_BY_PROGRAMME(programmeId, exerciceId)),
  tache:              (tacheId: string) => cached<Tache>(REFERENTIEL_ENDPOINTS.TACHE(tacheId)),
  naturesExercice:    (exerciceId: string) => cached<NatureEconomique[]>(REFERENTIEL_ENDPOINTS.NATURES_BY_EXERCICE(exerciceId)),
  matieres:           () => cached<Matiere[]>(REFERENTIEL_ENDPOINTS.MATIERES),
  taxes:              () => cached<Taxe[]>(REFERENTIEL_ENDPOINTS.TAXES),
  actionsProgramme:   (programmeId: string, exerciceId: string) => cached<Action[]>(REFERENTIEL_ENDPOINTS.ACTIONS_BY_PROGRAMME_EXERCICE(programmeId, exerciceId)),
  activitesProgramme: (programmeId: string, exerciceId?: string) => cached<Activite[]>(REFERENTIEL_ENDPOINTS.ACTIVITES_BY_PROGRAMME(programmeId, exerciceId)),
  procedures:         () => cached<ProcedureDepense[]>(REFERENTIEL_ENDPOINTS.PROCEDURES()),
  classesExercice:    (exerciceId: string) => cached<ClasseFonctionnelle[]>(REFERENTIEL_ENDPOINTS.CLASSES_BY_EXERCICE(exerciceId)),
  /** Pas de cache : les montants disponibles évoluent */
  creditsProgramme:   (programmeId: string) => api.get<CreditBudgetaire[]>(DEPENSE_ENDPOINTS.CREDITS_PROGRAMME(programmeId)),
};

/** Exercice actif par défaut (sinon le plus récent) */
export function exerciceParDefaut(list: Exercice[]): Exercice | undefined {
  return list.find(e => e.actif) ?? [...list].sort((a, b) => b.annee - a.annee)[0];
}

/** Taux d'une taxe en %, ou null si le back-end ne l'a pas fourni (aucune valeur inventée) */
export function taux(taxes: Taxe[] | null | undefined, code: 'TVA' | 'IR'): number | null {
  const t = taxes?.find(x => x.code === code)?.taux;
  return typeof t === 'number' ? t : null;
}
