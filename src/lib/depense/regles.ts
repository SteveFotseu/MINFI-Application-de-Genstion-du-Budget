// ============================================================
// FICHIER  : src/lib/depense/regles.ts
// RÔLE     : Règles métier du module Dépense.
//   - Paramètres fiscaux (TVA, AIR)
//   - ActeJuridiqueFactory : détermination de la forme de
//     l'acte (FormeActeStrategie) selon le montant / l'objet
//   - Analyse IA (scoring) des soumissions
//
// ⚠️  Les seuils et taux ci-dessous sont des valeurs de
//     paramétrage à faire confirmer par la DGB. Ils sont
//     regroupés ici pour être modifiés en un seul endroit.
// ============================================================

import type {
  AnalyseIA, DossierDepense, Matiere, Soumission, TypeActe, Fournisseur,
} from '@/types/depense';

// ── Paramètres fiscaux ──────────────────────────────────────
export const TAUX_TVA = 0.1925;   // TVA 19,25 % (17,5 % + CAC)
export const TAUX_AIR = 0.022;    // Acompte sur l'impôt sur le revenu (retenue à la source)

// ── Seuils des formes d'acte (FCFA TTC) ────────────────────
export const SEUIL_LETTRE_COMMANDE = 5_000_000;
export const SEUIL_MARCHE          = 30_000_000;

export interface FormeActeStrategie {
  type:          TypeActe;
  codeForme:     string;
  designation:   string;
  seuilPlafond:  number | null;
  circuitVisa:   string;
  piecesExigibles: string[];
  couleur:       string;
}

export const FORMES_ACTE: Record<TypeActe, FormeActeStrategie> = {
  BON_COMMANDE: {
    type: 'BON_COMMANDE', codeForme: 'BCA', couleur: '#007A3D',
    designation: 'Bon de Commande Administratif',
    seuilPlafond: SEUIL_LETTRE_COMMANDE,
    circuitVisa: 'Visa préalable du Contrôleur Financier',
    piecesExigibles: ['Pro forma / devis', 'Attestation de non redevance', 'Plan de localisation', 'RIB du titulaire'],
  },
  LETTRE_COMMANDE: {
    type: 'LETTRE_COMMANDE', codeForme: 'LC', couleur: '#1D4ED8',
    designation: 'Lettre-Commande',
    seuilPlafond: SEUIL_MARCHE,
    circuitVisa: 'Visa CF + enregistrement fiscal',
    piecesExigibles: ['Offre technique et financière', 'Caution de soumission', 'Attestation de non redevance', 'Attestation CNPS', 'RIB du titulaire'],
  },
  MARCHE: {
    type: 'MARCHE', codeForme: 'MP', couleur: '#7C3AED',
    designation: 'Marché Public',
    seuilPlafond: null,
    circuitVisa: 'Commission des marchés + visa CF + enregistrement',
    piecesExigibles: ['Dossier d\'appel d\'offres', 'PV de la commission', 'Caution bancaire de bonne exécution', 'Attestation de non redevance', 'Attestation CNPS', 'RIB du titulaire'],
  },
  CONVENTION_BAIL: {
    type: 'CONVENTION_BAIL', codeForme: 'BAIL', couleur: '#B45309',
    designation: 'Convention de Bail',
    seuilPlafond: null,
    circuitVisa: 'Autorisation de bail + visa CF',
    piecesExigibles: ['Titre foncier / certificat de propriété', 'Autorisation de prise à bail', 'Procès-verbal de la commission de bail', 'RIB du bailleur'],
  },
};

/** ActeJuridiqueFactory.determinerForme(eb, m) */
export function determinerForme(d: Pick<DossierDepense, 'estLocation'>, montantTTC: number): TypeActe {
  if (d.estLocation) return 'CONVENTION_BAIL';
  if (montantTTC < SEUIL_LETTRE_COMMANDE) return 'BON_COMMANDE';
  if (montantTTC < SEUIL_MARCHE) return 'LETTRE_COMMANDE';
  return 'MARCHE';
}

/** FormeActeStrategie.verifierEligibilite(b, m) */
export function verifierEligibilite(type: TypeActe, montantTTC: number, estLocation: boolean): { ok: boolean; message?: string } {
  if (type === 'CONVENTION_BAIL') {
    return estLocation ? { ok: true } : { ok: false, message: 'La convention de bail est réservée aux besoins de location.' };
  }
  if (type === 'BON_COMMANDE' && montantTTC >= SEUIL_LETTRE_COMMANDE) {
    return { ok: false, message: `Un BCA est limité à moins de ${SEUIL_LETTRE_COMMANDE.toLocaleString('fr-FR')} FCFA TTC.` };
  }
  if (type === 'LETTRE_COMMANDE' && montantTTC >= SEUIL_MARCHE) {
    return { ok: false, message: `Une lettre-commande est limitée à moins de ${SEUIL_MARCHE.toLocaleString('fr-FR')} FCFA TTC.` };
  }
  return { ok: true };
}

export function calculerMontants(montantHT: number) {
  const tva = Math.round(montantHT * TAUX_TVA);
  const ttc = montantHT + tva;
  const air = Math.round(montantHT * TAUX_AIR);
  return { montantHT, tva, ttc, air, net: ttc - air };
}

export function montantLignesBesoin(d: Pick<DossierDepense, 'lignes'>): number {
  return d.lignes.reduce((s, l) => s + l.quantiteDemandee * l.prixUnitaireEstime, 0);
}

export function montantSoumissionHT(d: Pick<DossierDepense, 'lignes'>, s: Pick<Soumission, 'lignes'>): number {
  return d.lignes.reduce((sum, l) => {
    const ls = s.lignes.find(x => x.ligneBesoinId === l.id);
    return sum + (ls ? ls.prixUnitairePropose * l.quantiteDemandee : 0);
  }, 0);
}

// ── Analyse IA ──────────────────────────────────────────────
/**
 * Scoring déterministe (simulation du moteur IA) :
 *  - conformité : complétude de l'offre, prix vs mercuriale, RIB, NIU
 *  - prix       : rapport au moins-disant
 *  - délai      : rapport au délai le plus court
 *  - compatibilité matière / nature économique de l'imputation
 */
export function analyserSoumissions(
  d: DossierDepense,
  matieres: Matiere[],
  fournisseurs: Fournisseur[],
  date: string,
): Soumission[] {
  const soumissions = d.soumissions;
  if (soumissions.length === 0) return soumissions;

  const minPrix  = Math.min(...soumissions.map(s => s.montantProposeHT || Infinity));
  const minDelai = Math.min(...soumissions.map(s => s.delaiProposeJours || Infinity));

  const compat = d.lignes.every(l => matieres.find(m => m.code === l.matiereCode)?.natureCode === d.natureCode);

  const analysed = soumissions.map(s => {
    const alertes: string[] = [];
    let conformite = 100;

    d.lignes.forEach(l => {
      const m  = matieres.find(x => x.code === l.matiereCode);
      const ls = s.lignes.find(x => x.ligneBesoinId === l.id);
      if (!ls || ls.prixUnitairePropose <= 0) {
        conformite -= 25;
        alertes.push(`Ligne ${l.numeroOrdre} non chiffrée`);
        return;
      }
      const ref = m?.prixReference ?? l.prixUnitaireEstime;
      if (ref > 0 && ls.prixUnitairePropose > ref * 1.4) {
        conformite -= 15;
        alertes.push(`Ligne ${l.numeroOrdre} : prix unitaire > 140 % de la mercuriale`);
      }
      if (ref > 0 && ls.prixUnitairePropose < ref * 0.5) {
        conformite -= 10;
        alertes.push(`Ligne ${l.numeroOrdre} : offre anormalement basse`);
      }
    });

    const f = fournisseurs.find(x => x.id === s.fournisseurId);
    const rib = f?.coordonnees.find(c => c.id === s.coordonneeBancaireId);
    if (!rib || !rib.estActif) { conformite -= 20; alertes.push('Coordonnées bancaires absentes ou inactives'); }
    if (!f?.niu) { conformite -= 20; alertes.push('NIU du soumissionnaire manquant'); }
    if (!compat) alertes.push('Incompatibilité matière / nature économique de l\'imputation');
    if (s.montantProposeTTC > d.montantEstime * 1.25 * (1 + TAUX_TVA)) {
      alertes.push('Offre supérieure de plus de 25 % à l\'estimation');
    }

    conformite = Math.max(0, Math.min(100, conformite));
    const scorePrix  = s.montantProposeHT > 0 ? Math.round(100 * minPrix / s.montantProposeHT) : 0;
    const scoreDelai = s.delaiProposeJours > 0 ? Math.round(100 * minDelai / s.delaiProposeJours) : 0;
    let global = Math.round(conformite * 0.4 + scorePrix * 0.4 + scoreDelai * 0.2);
    if (!compat) global = Math.max(0, global - 10);

    const avis: AnalyseIA['avis'] = global >= 75 ? 'FAVORABLE' : global >= 50 ? 'RESERVE' : 'DEFAVORABLE';

    const analyse: AnalyseIA = {
      dateAnalyse: date,
      scoreConformite: conformite,
      scorePrix,
      scoreDelai,
      scoreGlobal: global,
      compatibiliteMatiereNature: compat,
      avis,
      recommandation: '',
      alertes,
    };
    return { ...s, statut: 'EVALUEE' as const, analyse };
  });

  // Classement & recommandation
  const classement = [...analysed].sort((a, b) => (b.analyse!.scoreGlobal) - (a.analyse!.scoreGlobal));
  return analysed.map(s => {
    const rang = classement.findIndex(x => x.id === s.id) + 1;
    const a = s.analyse!;
    let reco: string;
    if (rang === 1 && a.avis !== 'DEFAVORABLE') reco = `Rang 1/${analysed.length} — offre économiquement la plus avantageuse, attribution recommandée.`;
    else if (a.avis === 'DEFAVORABLE') reco = `Rang ${rang}/${analysed.length} — offre non recommandée (score insuffisant).`;
    else reco = `Rang ${rang}/${analysed.length} — offre recevable mais moins avantageuse.`;
    return { ...s, analyse: { ...a, recommandation: reco } };
  });
}
