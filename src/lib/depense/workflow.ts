// ============================================================
// FICHIER  : src/lib/depense/workflow.ts
// RÔLE     : Moteur de workflow de la chaîne de la dépense.
//            Implémente les transitions du diagramme d'états
//            « Cycle de vie complet d'une dépense publique » et
//            les activités du diagramme d'activité inter-acteurs.
//
//   Chaque transition :
//     - vérifie l'état de départ (garde),
//     - produit un NOUVEL état (immutabilité),
//     - trace un événement dans l'historique du dossier.
//
// 🔌 BRANCHEMENT API : chaque fonction correspond à un futur
//    endpoint (ex. publierBesoin → POST /depenses/{id}/publier).
// ============================================================

import type {
  ActeurDepense, DossierDepense, StatutDossier, LigneBudgetaire, Fournisseur,
  LigneBesoin, LigneSoumission, TypeActe, ActeJuridique, PieceJustificative,
} from '@/types/depense';
import {
  calculerMontants, determinerForme, FORMES_ACTE, montantLignesBesoin,
  montantSoumissionHT, analyserSoumissions, verifierEligibilite, TAUX_TVA,
} from './regles';
import { montantEnLettresFCFA } from './format';
import { MATIERES } from '@/data/referentielDepense';

export interface DepenseState {
  version:              number;
  dossiers:             DossierDepense[];
  lignes:               LigneBudgetaire[];
  fournisseurs:         Fournisseur[];
  currentFournisseurId: string;
  compteurs:            Record<string, number>;
}

// ── Horloge (surchargée lors de la génération du jeu de démo) ──
let clock: () => Date = () => new Date();
export function setClock(fn: (() => Date) | null) { clock = fn ?? (() => new Date()); }
const now = () => clock().toISOString();

// ── Helpers internes ────────────────────────────────────────
function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

function nextNumero(s: DepenseState, prefix: string): [DepenseState, string] {
  const n = (s.compteurs[prefix] ?? 0) + 1;
  const year = clock().getFullYear();
  return [{ ...s, compteurs: { ...s.compteurs, [prefix]: n } }, `${prefix}-${year}-${String(n).padStart(4, '0')}`];
}

function getDossier(s: DepenseState, id: string): DossierDepense {
  const d = s.dossiers.find(x => x.id === id);
  if (!d) throw new Error('Dossier introuvable.');
  return d;
}

function exigerStatut(d: DossierDepense, ...statuts: StatutDossier[]) {
  if (!statuts.includes(d.statut)) {
    throw new Error(`Action impossible : le dossier est à l'état « ${d.statut} ».`);
  }
}

function majDossier(
  s: DepenseState, id: string,
  fn: (d: DossierDepense) => DossierDepense,
  evt: { acteur: ActeurDepense; action: string; detail?: string },
): DepenseState {
  return {
    ...s,
    dossiers: s.dossiers.map(d => {
      if (d.id !== id) return d;
      const nd = fn(d);
      const date = now();
      return {
        ...nd,
        updatedAt: date,
        historique: [...nd.historique, { date, acteur: evt.acteur, action: evt.action, detail: evt.detail, statut: nd.statut }],
      };
    }),
  };
}

function majLigne(s: DepenseState, id: string, fn: (l: LigneBudgetaire) => LigneBudgetaire): DepenseState {
  return { ...s, lignes: s.lignes.map(l => (l.id === id ? fn(l) : l)) };
}

export function soumissionRetenue(d: DossierDepense) {
  return d.soumissions.find(x => x.id === d.soumissionRetenueId);
}

// ════════════════════════════════════════════════════════════
// ORDONNATEUR — Expression du besoin
// ════════════════════════════════════════════════════════════

export interface BesoinInput {
  objet:                 string;
  description:           string;
  structureEmettrice:    string;
  ligneBudgetaireId:     string;
  dateClotureSoumission: string;
  estLocation:           boolean;
  lignes:                Omit<LigneBesoin, 'id' | 'numeroOrdre'>[];
}

function validerBesoinInput(s: DepenseState, input: BesoinInput) {
  if (!input.objet.trim()) throw new Error('L\'objet du besoin est obligatoire.');
  if (!s.lignes.find(l => l.id === input.ligneBudgetaireId)) throw new Error('Sélectionnez une imputation budgétaire.');
  if (input.lignes.length === 0) throw new Error('Ajoutez au moins une ligne de besoin.');
  input.lignes.forEach((l, i) => {
    if (!l.matiereCode) throw new Error(`Ligne ${i + 1} : choisissez une matière.`);
    if (!(l.quantiteDemandee > 0)) throw new Error(`Ligne ${i + 1} : quantité invalide.`);
    if (!(l.prixUnitaireEstime > 0)) throw new Error(`Ligne ${i + 1} : prix unitaire estimé invalide.`);
  });
}

export function creerBesoin(s0: DepenseState, input: BesoinInput): [DepenseState, string] {
  validerBesoinInput(s0, input);
  const [s, reference] = nextNumero(s0, 'EB');
  const ligne = s.lignes.find(l => l.id === input.ligneBudgetaireId)!;
  const date = now();
  const id = uid('dos');
  const lignes: LigneBesoin[] = input.lignes.map((l, i) => ({ ...l, id: uid('lb'), numeroOrdre: i + 1 }));
  const d: DossierDepense = {
    id, reference,
    objet: input.objet.trim(),
    description: input.description.trim(),
    structureEmettrice: input.structureEmettrice,
    exercice: ligne.exercice,
    ligneBudgetaireId: ligne.id,
    natureCode: ligne.natureCode,
    dateExpression: date,
    dateClotureSoumission: input.dateClotureSoumission,
    lignes,
    montantEstime: montantLignesBesoin({ lignes }),
    estLocation: input.estLocation,
    statut: 'BROUILLON',
    soumissions: [],
    pvs: [],
    historique: [{ date, acteur: 'ORDONNATEUR', action: 'Expression de besoin créée', statut: 'BROUILLON' }],
    createdAt: date,
    updatedAt: date,
  };
  return [{ ...s, dossiers: [d, ...s.dossiers] }, id];
}

export function modifierBesoin(s: DepenseState, id: string, input: BesoinInput): DepenseState {
  exigerStatut(getDossier(s, id), 'BROUILLON');
  validerBesoinInput(s, input);
  const ligne = s.lignes.find(l => l.id === input.ligneBudgetaireId)!;
  return majDossier(s, id, d => {
    const lignes: LigneBesoin[] = input.lignes.map((l, i) => ({ ...l, id: uid('lb'), numeroOrdre: i + 1 }));
    return {
      ...d,
      objet: input.objet.trim(), description: input.description.trim(),
      structureEmettrice: input.structureEmettrice,
      ligneBudgetaireId: ligne.id, natureCode: ligne.natureCode, exercice: ligne.exercice,
      dateClotureSoumission: input.dateClotureSoumission, estLocation: input.estLocation,
      lignes, montantEstime: montantLignesBesoin({ lignes }),
      verificationCM: undefined,
    };
  }, { acteur: 'ORDONNATEUR', action: 'Expression de besoin modifiée' });
}

export function supprimerBesoin(s: DepenseState, id: string): DepenseState {
  exigerStatut(getDossier(s, id), 'BROUILLON');
  return { ...s, dossiers: s.dossiers.filter(d => d.id !== id) };
}

/** publier() [besoin validé] : BROUILLON → PUBLIEE */
export function publierBesoin(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'BROUILLON');
  if (d.lignes.length === 0) throw new Error('Le besoin ne contient aucune ligne.');
  if (d.verificationCM && !d.verificationCM.conforme) {
    throw new Error('Le comptable matières a émis un avis non conforme : corrigez le besoin avant publication.');
  }
  return majDossier(s, id, x => ({ ...x, statut: 'PUBLIEE' }), {
    acteur: 'ORDONNATEUR', action: 'Besoin publié sur le portail', detail: 'Consultation ouverte aux prestataires',
  });
}

/** cloturerSoumissions() [dateCloture] : PUBLIEE → EN_EVALUATION */
export function cloturerSoumissions(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'PUBLIEE');
  return majDossier(s, id, x => ({ ...x, statut: 'EN_EVALUATION' }), {
    acteur: 'ORDONNATEUR', action: 'Soumissions clôturées',
    detail: `${d.soumissions.length} offre(s) reçue(s)`,
  });
}

/** Analyse IA (scoring) des offres reçues */
export function lancerAnalyseIA(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'EN_EVALUATION');
  if (d.soumissions.length === 0) throw new Error('Aucune offre à analyser.');
  const analysed = analyserSoumissions(d, MATIERES, s.fournisseurs, now());
  return majDossier(s, id, x => ({ ...x, soumissions: analysed }), {
    acteur: 'ORDONNATEUR', action: 'Analyse IA des offres effectuée',
    detail: `${analysed.length} offre(s) notée(s)`,
  });
}

/** ActeJuridiqueFactory.creerActe(eb, s) */
function construireActe(s0: DepenseState, d: DossierDepense, soumissionId: string, forme?: TypeActe): [DepenseState, ActeJuridique] {
  const sm = d.soumissions.find(x => x.id === soumissionId)!;
  const m = calculerMontants(sm.montantProposeHT);
  const type = forme ?? determinerForme(d, m.ttc);
  const [s, numero] = nextNumero(s0, FORMES_ACTE[type].codeForme);
  const details: Record<string, string> = {};
  if (type === 'BON_COMMANDE') {
    details['Code-barres'] = `BCA${numero.replace(/\D/g, '')}${Math.floor(Math.random() * 90 + 10)}`;
    details['QR code de sécurité'] = Math.random().toString(36).slice(2, 12).toUpperCase();
    details['Délai de livraison max'] = '3 mois';
  } else if (type === 'LETTRE_COMMANDE') {
    details['N° d\'enregistrement'] = `ENR/${clock().getFullYear()}/${Math.floor(Math.random() * 9000 + 1000)}`;
    details['Durée d\'exécution'] = `${Math.max(1, Math.ceil(sm.delaiProposeJours / 30))} mois`;
  } else if (type === 'MARCHE') {
    details['N° appel d\'offres'] = `AONO/${clock().getFullYear()}/MINFI/${Math.floor(Math.random() * 90 + 10)}`;
    details['N° de lot'] = '01';
    details['Retenue de garantie'] = '5 %';
    details['Pénalité de retard'] = '1/2000 par jour';
  } else {
    details['Date début bail'] = new Date(clock()).toLocaleDateString('fr-FR');
    details['Durée'] = '12 mois renouvelables';
  }
  return [s, {
    numero, type,
    objet: d.objet,
    montantTotalHT: m.montantHT, tva: m.tva, montantTTC: m.ttc,
    retenueAIR: m.air, montantNetAPayer: m.net,
    montantEnLettres: montantEnLettresFCFA(m.ttc),
    delaiExecution: sm.delaiProposeJours,
    dateCreation: now(),
    statut: 'PROJET',
    details,
    piecesExigibles: FORMES_ACTE[type].piecesExigibles,
  }];
}

/** retenirSoumission(offre) [attributaire] : EN_EVALUATION → ATTRIBUEE (+ projet d'acte) */
export function retenirSoumission(s0: DepenseState, id: string, soumissionId: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'EN_EVALUATION');
  const sm = d.soumissions.find(x => x.id === soumissionId);
  if (!sm) throw new Error('Offre introuvable.');
  const [s, acte] = construireActe(s0, d, soumissionId);
  const f = s.fournisseurs.find(x => x.id === sm.fournisseurId);
  return majDossier(s, id, x => ({
    ...x,
    statut: 'ATTRIBUEE',
    soumissionRetenueId: soumissionId,
    soumissions: x.soumissions.map(o => ({ ...o, statut: o.id === soumissionId ? 'RETENUE' : 'NON_RETENUE' })),
    acte,
  }), {
    acteur: 'ORDONNATEUR', action: 'Soumission retenue — projet d\'acte généré',
    detail: `${f?.raisonSociale ?? ''} · ${FORMES_ACTE[acte.type].designation} ${acte.numero}`,
  });
}

/** infructueux() [aucune offre] : → SANS_SUITE_ANNULE */
export function declarerSansSuite(s: DepenseState, id: string, motif: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'PUBLIEE', 'EN_EVALUATION', 'BROUILLON');
  if (!motif.trim()) throw new Error('Indiquez le motif.');
  return majDossier(s, id, x => ({
    ...x, statut: 'SANS_SUITE_ANNULE', motifSansSuite: motif.trim(),
    soumissions: x.soumissions.map(o => ({ ...o, statut: 'NON_RETENUE' })),
  }), { acteur: 'ORDONNATEUR', action: 'Déclaré sans suite / infructueux', detail: motif.trim() });
}

/** ActeJuridique.changerForme(f) */
export function changerFormeActe(s0: DepenseState, id: string, type: TypeActe): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'ATTRIBUEE');
  if (!d.acte || !d.soumissionRetenueId) throw new Error('Aucun projet d\'acte.');
  const elig = verifierEligibilite(type, d.acte.montantTTC, d.estLocation);
  if (!elig.ok) throw new Error(elig.message);
  const [s, acte] = construireActe(s0, d, d.soumissionRetenueId, type);
  return majDossier(s, id, x => ({ ...x, acte }), {
    acteur: 'ORDONNATEUR', action: 'Forme de l\'acte modifiée', detail: FORMES_ACTE[type].designation,
  });
}

/** transmettreAuCF() : ATTRIBUEE → CONTROLE_PREALABLE_CF */
export function transmettreActeAuCF(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'ATTRIBUEE');
  if (!d.acte) throw new Error('Aucun projet d\'acte à transmettre.');
  return majDossier(s, id, x => ({
    ...x, statut: 'CONTROLE_PREALABLE_CF', motifRejetCF: undefined,
    quitus: undefined, visaEngagement: undefined,
    acte: { ...x.acte!, statut: 'SOUMIS_VISA', dateTransmissionCF: now() },
  }), { acteur: 'ORDONNATEUR', action: 'Projet d\'acte transmis au Contrôleur Financier' });
}

/** ordonnateur.signer() [génération BCA officiel] : VISE_CF → SIGNE_ENGAGE */
export function signerActe(s: DepenseState, id: string, electronique: boolean): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'VISE_CF');
  return majDossier(s, id, x => ({
    ...x, statut: 'SIGNE_ENGAGE',
    acte: { ...x.acte!, statut: 'SIGNE', dateSignature: now(), signatureElectronique: electronique },
    reservation: x.reservation ? { ...x.reservation, statut: 'BLOQUEE' } : x.reservation,
  }), {
    acteur: 'ORDONNATEUR', action: 'Acte juridique signé — engagement consommé (AE)',
    detail: electronique ? 'Signature électronique' : 'Signature manuscrite',
  });
}

/** notifierFournisseur() [début exécution] : SIGNE_ENGAGE → EN_COURS_LIVRAISON */
export function notifierFournisseur(s: DepenseState, id: string): DepenseState {
  exigerStatut(getDossier(s, id), 'SIGNE_ENGAGE');
  return majDossier(s, id, x => ({
    ...x, statut: 'EN_COURS_LIVRAISON',
    acte: { ...x.acte!, dateNotification: now() },
    livraison: {},
  }), { acteur: 'ORDONNATEUR', action: 'Acte notifié au fournisseur', detail: 'Notification valant ordre de service' });
}

// ════════════════════════════════════════════════════════════
// FOURNISSEUR
// ════════════════════════════════════════════════════════════

export interface SoumissionInput {
  fournisseurId:        string;
  lignes:               LigneSoumission[];
  delaiProposeJours:    number;
  coordonneeBancaireId: string;
  observations:         string;
}

/** soumissionner(e) — dépôt (ou mise à jour) d'une offre */
export function deposerSoumission(s0: DepenseState, id: string, input: SoumissionInput): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'PUBLIEE');
  if (!input.coordonneeBancaireId) throw new Error('Sélectionnez un RIB pour le paiement.');
  if (!(input.delaiProposeJours > 0)) throw new Error('Indiquez un délai de livraison.');
  d.lignes.forEach(l => {
    const ls = input.lignes.find(x => x.ligneBesoinId === l.id);
    if (!ls || !(ls.prixUnitairePropose > 0)) throw new Error(`Ligne ${l.numeroOrdre} : prix unitaire obligatoire.`);
  });
  const ht = montantSoumissionHT(d, input);
  const existante = d.soumissions.find(x => x.fournisseurId === input.fournisseurId);
  let s = s0;
  let numero = existante?.numero;
  if (!numero) [s, numero] = nextNumero(s0, 'SOUM');
  const f = s.fournisseurs.find(x => x.id === input.fournisseurId);
  const soum = {
    id: existante?.id ?? uid('soum'),
    numero,
    fournisseurId: input.fournisseurId,
    dateSoumission: now(),
    lignes: input.lignes,
    montantProposeHT: ht,
    montantProposeTTC: Math.round(ht * (1 + TAUX_TVA)),
    delaiProposeJours: input.delaiProposeJours,
    coordonneeBancaireId: input.coordonneeBancaireId,
    observations: input.observations,
    statut: 'DEPOSEE' as const,
  };
  return majDossier(s, id, x => ({
    ...x,
    soumissions: existante ? x.soumissions.map(o => (o.id === existante.id ? soum : o)) : [...x.soumissions, soum],
  }), {
    acteur: 'FOURNISSEUR',
    action: existante ? 'Offre mise à jour' : 'Offre déposée',
    detail: f?.raisonSociale,
  });
}

export function retirerSoumission(s: DepenseState, id: string, fournisseurId: string): DepenseState {
  exigerStatut(getDossier(s, id), 'PUBLIEE');
  const f = s.fournisseurs.find(x => x.id === fournisseurId);
  return majDossier(s, id, x => ({ ...x, soumissions: x.soumissions.filter(o => o.fournisseurId !== fournisseurId) }), {
    acteur: 'FOURNISSEUR', action: 'Offre retirée', detail: f?.raisonSociale,
  });
}

/** Réceptionner la notification (accusé de réception) */
export function accuserReception(s: DepenseState, id: string): DepenseState {
  exigerStatut(getDossier(s, id), 'EN_COURS_LIVRAISON');
  return majDossier(s, id, x => ({ ...x, livraison: { ...x.livraison, dateAccuseReception: now() } }), {
    acteur: 'FOURNISSEUR', action: 'Notification réceptionnée', detail: 'Lancement approvisionnement & commande',
  });
}

/** Effectuer la livraison physique */
export function declarerLivraison(s: DepenseState, id: string, bordereau: string, observations: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'EN_COURS_LIVRAISON');
  if (!d.livraison?.dateAccuseReception) throw new Error('Accusez d\'abord réception de la notification.');
  if (!bordereau.trim()) throw new Error('Indiquez le numéro du bordereau de livraison.');
  return majDossier(s, id, x => ({
    ...x, livraison: { ...x.livraison, dateLivraison: now(), bordereau: bordereau.trim(), observations },
  }), { acteur: 'FOURNISSEUR', action: 'Livraison effectuée au magasin', detail: `Bordereau ${bordereau.trim()}` });
}

/** Introduire demande de paiement (facture + PV + PJ) */
export function introduireDemandePaiement(
  s0: DepenseState, id: string,
  input: { numeroFacture: string; pieces: Omit<PieceJustificative, 'numero' | 'dateEmission'>[] },
): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'RECEPTIONNE_MATIERE');
  if (d.demandePaiement && d.demandePaiement.statut === 'SOUMISE') throw new Error('Une demande de paiement est déjà en cours.');
  if (!input.numeroFacture.trim()) throw new Error('Indiquez le numéro de la facture.');
  const acte = d.acte!;
  const [s, numero] = nextNumero(s0, 'DP');
  const date = now();
  const pv = d.pvs.find(p => p.type === 'RECEPTION');
  const pieces: PieceJustificative[] = [
    { numero: input.numeroFacture.trim(), type: 'FACTURE', libelle: 'Facture définitive', dateEmission: date, fichier: `facture_${input.numeroFacture.trim()}.pdf` },
    ...(pv ? [{ numero: pv.numero, type: 'PV_RECEPTION' as const, libelle: 'PV de réception', dateEmission: pv.date, fichier: `${pv.numero}.pdf` }] : []),
    ...input.pieces.map((p, i) => ({ ...p, numero: `PJ-${i + 1}`, dateEmission: date })),
  ];
  return majDossier(s, id, x => ({
    ...x,
    demandePaiement: {
      numero, dateDemande: date, montant: acte.montantTTC, pieces, statut: 'SOUMISE',
      facture: {
        numero: input.numeroFacture.trim(), dateEmission: date,
        montantHT: acte.montantTotalHT, tva: acte.tva, montantTTC: acte.montantTTC, statut: 'ENREGISTREE',
      },
    },
  }), { acteur: 'FOURNISSEUR', action: 'Demande de paiement introduite', detail: `Facture ${input.numeroFacture.trim()}` });
}

/** Constater le règlement reçu */
export function constaterReglement(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'PAYE_SOLDE');
  return majDossier(s, id, x => ({ ...x, paiement: { ...x.paiement!, dateConstatFournisseur: now() } }), {
    acteur: 'FOURNISSEUR', action: 'Règlement constaté par le fournisseur', detail: 'Solde effectif de la créance',
  });
}

// ════════════════════════════════════════════════════════════
// COMPTABLE MATIÈRES
// ════════════════════════════════════════════════════════════

/** verifierBesoin(b) + classerMatieres() */
export function verifierBesoin(s: DepenseState, id: string, conforme: boolean, observations: string): DepenseState {
  exigerStatut(getDossier(s, id), 'BROUILLON', 'PUBLIEE');
  return majDossier(s, id, x => ({ ...x, verificationCM: { date: now(), conforme, observations } }), {
    acteur: 'COMPTABLE_MATIERE',
    action: conforme ? 'Besoin vérifié — matières classées' : 'Besoin vérifié — non conforme',
    detail: observations || undefined,
  });
}

/** constaterLivraison(PV) [comptable matière] : EN_COURS_LIVRAISON → RECEPTIONNE_MATIERE */
export function constaterLivraison(
  s0: DepenseState, id: string,
  input: { lignes: { ligneBesoinId: string; quantiteRecue: number; conforme: boolean }[]; observations: string },
): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'EN_COURS_LIVRAISON');
  if (!d.livraison?.dateLivraison) throw new Error('Aucune livraison déclarée par le fournisseur.');
  const conforme = input.lignes.every(l => {
    const lb = d.lignes.find(x => x.id === l.ligneBesoinId);
    return l.conforme && lb && l.quantiteRecue >= lb.quantiteDemandee;
  });
  const [s, numero] = nextNumero(s0, conforme ? 'PVR' : 'PVNC');
  const pv = { numero, type: conforme ? 'RECEPTION' as const : 'NON_CONFORMITE' as const, date: now(), conforme, observations: input.observations, lignes: input.lignes };
  if (conforme) {
    return majDossier(s, id, x => ({ ...x, statut: 'RECEPTIONNE_MATIERE', pvs: [...x.pvs, pv] }), {
      acteur: 'COMPTABLE_MATIERE', action: 'PV de réception dressé — service fait',
      detail: `${numero} · Ordonnateur informé`,
    });
  }
  if (!input.observations.trim()) throw new Error('Précisez les réserves dans les observations.');
  return majDossier(s, id, x => ({
    ...x, pvs: [...x.pvs, pv],
    livraison: { dateAccuseReception: x.livraison?.dateAccuseReception },
  }), { acteur: 'COMPTABLE_MATIERE', action: 'PV de non-conformité — reprise demandée', detail: input.observations });
}

// ════════════════════════════════════════════════════════════
// CONTRÔLEUR FINANCIER — Visa préalable & contrôle budgétaire
// ════════════════════════════════════════════════════════════

/** donnerQuitusClassement() */
export function donnerQuitus(s0: DepenseState, id: string, conforme: boolean, observations: string): DepenseState {
  exigerStatut(getDossier(s0, id), 'CONTROLE_PREALABLE_CF');
  const [s, reference] = nextNumero(s0, 'QUITUS');
  return majDossier(s, id, x => ({ ...x, quitus: { date: now(), conforme, reference, observations } }), {
    acteur: 'CONTROLEUR_FINANCIER',
    action: conforme ? 'Quitus de classement matière / nature accordé' : 'Classement matière / nature non conforme',
    detail: observations || undefined,
  });
}

/** reserverCredits(a) — blocage des AE sur la ligne */
export function reserverCredits(s0: DepenseState, id: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'CONTROLE_PREALABLE_CF');
  if (!d.quitus?.conforme) throw new Error('Le quitus de classement doit être accordé avant la réservation.');
  if (d.reservation && d.reservation.statut !== 'ANNULEE') throw new Error('Les crédits sont déjà réservés.');
  const ligne = s0.lignes.find(l => l.id === d.ligneBudgetaireId)!;
  const montant = d.acte!.montantTTC;
  if (ligne.aeDisponible < montant) {
    throw new Error(`AE disponibles insuffisantes (${ligne.aeDisponible.toLocaleString('fr-FR')} FCFA).`);
  }
  const [s1, numero] = nextNumero(s0, 'RES');
  const s = majLigne(s1, ligne.id, l => ({ ...l, aeDisponible: l.aeDisponible - montant }));
  return majDossier(s, id, x => ({
    ...x, reservation: { numero, montant, dateReservation: now(), statut: 'RESERVEE' },
  }), { acteur: 'CONTROLEUR_FINANCIER', action: 'Crédits réservés (AE)', detail: `${numero} · ${montant.toLocaleString('fr-FR')} FCFA` });
}

/** viserActe(a) — viser(ACCORDE) [quitus & crédits OK] : → VISE_CF */
export function viserActe(s0: DepenseState, id: string, observations: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'CONTROLE_PREALABLE_CF');
  if (!d.quitus?.conforme) throw new Error('Quitus de classement requis.');
  if (!d.reservation || d.reservation.statut === 'ANNULEE') throw new Error('Réservez d\'abord les crédits.');
  const [s, numero] = nextNumero(s0, 'VISA');
  return majDossier(s, id, x => ({
    ...x, statut: 'VISE_CF',
    acte: { ...x.acte!, statut: 'VISE' },
    visaEngagement: {
      numero, typeVisa: 'ENGAGEMENT', dateReception: x.acte!.dateTransmissionCF ?? now(), dateVisa: now(),
      decision: 'ACCORDE', observations, referenceQuitus: x.quitus!.reference,
    },
  }), { acteur: 'CONTROLEUR_FINANCIER', action: 'Visa favorable accordé', detail: numero });
}

/** rejeter(motif) [correction demandée] : CONTROLE_PREALABLE_CF → ATTRIBUEE */
export function rejeterActe(s0: DepenseState, id: string, motif: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'CONTROLE_PREALABLE_CF');
  if (!motif.trim()) throw new Error('Le motif du rejet est obligatoire.');
  let s = s0;
  if (d.reservation && d.reservation.statut !== 'ANNULEE') {
    s = majLigne(s, d.ligneBudgetaireId, l => ({ ...l, aeDisponible: l.aeDisponible + d.reservation!.montant }));
  }
  const [s2, numero] = nextNumero(s, 'VISA');
  return majDossier(s2, id, x => ({
    ...x, statut: 'ATTRIBUEE', motifRejetCF: motif.trim(),
    acte: { ...x.acte!, statut: 'REJETE' },
    reservation: x.reservation ? { ...x.reservation, statut: 'ANNULEE' } : undefined,
    visaEngagement: {
      numero, typeVisa: 'ENGAGEMENT', dateReception: x.acte!.dateTransmissionCF ?? now(), dateVisa: now(),
      decision: 'REFUSE', observations: motif.trim(),
    },
  }), { acteur: 'CONTROLEUR_FINANCIER', action: 'Visa refusé — correction demandée', detail: motif.trim() });
}

// ════════════════════════════════════════════════════════════
// ORDONNATEUR — Liquidation & ordonnancement
// ════════════════════════════════════════════════════════════

/** liquider(d) — deposerFacture() [liquidation service fait] : → FACTURE_LIQUIDEE */
export function liquiderDepense(s0: DepenseState, id: string, observations: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'RECEPTIONNE_MATIERE');
  if (!d.demandePaiement || d.demandePaiement.statut !== 'SOUMISE') throw new Error('Aucune demande de paiement à liquider.');
  const [s, numero] = nextNumero(s0, 'LIQ');
  const acte = d.acte!;
  return majDossier(s, id, x => ({
    ...x, statut: 'FACTURE_LIQUIDEE',
    demandePaiement: { ...x.demandePaiement!, statut: 'LIQUIDEE', facture: { ...x.demandePaiement!.facture, statut: 'LIQUIDEE' } },
    liquidation: {
      numero, dateLiquidation: now(), montantLiquide: acte.montantTTC,
      retenues: acte.retenueAIR, netALiquider: acte.montantNetAPayer, observations,
    },
  }), { acteur: 'ORDONNATEUR', action: 'Dépense liquidée — service fait constaté', detail: numero });
}

export function rejeterDemandePaiement(s: DepenseState, id: string, motif: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'RECEPTIONNE_MATIERE');
  if (!motif.trim()) throw new Error('Le motif est obligatoire.');
  return majDossier(s, id, x => ({
    ...x, demandePaiement: { ...x.demandePaiement!, statut: 'REJETEE', facture: { ...x.demandePaiement!.facture, statut: 'REJETEE' } },
  }), { acteur: 'ORDONNATEUR', action: 'Demande de paiement rejetée', detail: motif.trim() });
}

/** genererProjetOrdonnancement() */
export function genererOrdonnancement(s0: DepenseState, id: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'FACTURE_LIQUIDEE');
  if (d.ordonnancement && d.ordonnancement.statut !== 'REJETE') throw new Error('Un ordonnancement existe déjà.');
  const [s, numero] = nextNumero(s0, 'ORD');
  return majDossier(s, id, x => ({
    ...x,
    ordonnancement: { numero, dateOrdonnancement: now(), montant: x.liquidation!.netALiquider, statut: 'PROJET' },
    visaOrdonnancement: undefined,
  }), { acteur: 'ORDONNATEUR', action: 'Projet d\'ordonnancement généré', detail: numero });
}

/** signerOrdonnancement() — émission formelle du mandat */
export function signerOrdonnancement(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'FACTURE_LIQUIDEE');
  if (d.ordonnancement?.statut !== 'PROJET') throw new Error('Aucun projet d\'ordonnancement à signer.');
  return majDossier(s, id, x => ({ ...x, ordonnancement: { ...x.ordonnancement!, statut: 'SIGNE', dateSignature: now() } }), {
    acteur: 'ORDONNATEUR', action: 'Ordonnancement signé — mandat émis',
  });
}

export function transmettreOrdonnancementCF(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'FACTURE_LIQUIDEE');
  if (d.ordonnancement?.statut !== 'SIGNE') throw new Error('Signez d\'abord l\'ordonnancement.');
  if (d.ordonnancement.dateTransmissionCF) throw new Error('Déjà transmis au CF.');
  return majDossier(s, id, x => ({ ...x, ordonnancement: { ...x.ordonnancement!, dateTransmissionCF: now() } }), {
    acteur: 'ORDONNATEUR', action: 'Dossier d\'ordonnancement transmis au CF', detail: 'Pour visa d\'ordonnancement',
  });
}

// ════════════════════════════════════════════════════════════
// CONTRÔLEUR FINANCIER — Visa d'ordonnancement
// ════════════════════════════════════════════════════════════

export function viserOrdonnancement(s0: DepenseState, id: string, observations: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'FACTURE_LIQUIDEE');
  if (d.ordonnancement?.statut !== 'SIGNE' || !d.ordonnancement.dateTransmissionCF) throw new Error('Aucun ordonnancement transmis.');
  const [s, numero] = nextNumero(s0, 'VISA');
  return majDossier(s, id, x => ({
    ...x,
    ordonnancement: { ...x.ordonnancement!, statut: 'VISE' },
    visaOrdonnancement: {
      numero, typeVisa: 'ORDONNANCEMENT', dateReception: x.ordonnancement!.dateTransmissionCF!, dateVisa: now(),
      decision: 'ACCORDE', observations,
    },
  }), { acteur: 'CONTROLEUR_FINANCIER', action: 'Ordonnancement visé', detail: 'Contrôle liquidation & retenues fiscales (AIR) OK' });
}

export function rejeterOrdonnancement(s0: DepenseState, id: string, motif: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'FACTURE_LIQUIDEE');
  if (!motif.trim()) throw new Error('Le motif du rejet est obligatoire.');
  const [s, numero] = nextNumero(s0, 'VISA');
  return majDossier(s, id, x => ({
    ...x,
    ordonnancement: { ...x.ordonnancement!, statut: 'REJETE', motifRejet: motif.trim() },
    visaOrdonnancement: {
      numero, typeVisa: 'ORDONNANCEMENT', dateReception: x.ordonnancement!.dateTransmissionCF ?? now(), dateVisa: now(),
      decision: 'REFUSE', observations: motif.trim(),
    },
  }), { acteur: 'CONTROLEUR_FINANCIER', action: 'Ordonnancement rejeté', detail: motif.trim() });
}

/** signerOrdonnancement() [visa CF Trésor] : FACTURE_LIQUIDEE → ORDONNANCE_TRANSMIS_TRESOR */
export function transmettreAuTresor(s: DepenseState, id: string): DepenseState {
  const d = getDossier(s, id);
  exigerStatut(d, 'FACTURE_LIQUIDEE');
  if (d.ordonnancement?.statut !== 'VISE') throw new Error('L\'ordonnancement doit être visé.');
  return majDossier(s, id, x => ({
    ...x, statut: 'ORDONNANCE_TRANSMIS_TRESOR',
    ordonnancement: { ...x.ordonnancement!, statut: 'TRANSMIS', dateTransmissionTresor: now() },
  }), { acteur: 'CONTROLEUR_FINANCIER', action: 'Dossier transmis au Trésor', detail: 'Transmission au Comptable Public' });
}

// ════════════════════════════════════════════════════════════
// COMPTABLE PUBLIC
// ════════════════════════════════════════════════════════════

/** prendreEnCharge(o) — contrôle de régularité comptable */
export function prendreEnCharge(s0: DepenseState, id: string, observations: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'ORDONNANCE_TRANSMIS_TRESOR');
  if (d.priseEnCharge) throw new Error('Mandat déjà pris en charge.');
  const [s, numero] = nextNumero(s0, 'PEC');
  return majDossier(s, id, x => ({
    ...x,
    ordonnancement: { ...x.ordonnancement!, statut: 'PRIS_EN_CHARGE' },
    priseEnCharge: { numero, datePriseEnCharge: now(), observations },
  }), { acteur: 'COMPTABLE_PUBLIC', action: 'Mandat pris en charge', detail: numero });
}

/** comptablePublic.payer() [virement bancaire] : → PAYE_SOLDE */
export function executerPaiement(s0: DepenseState, id: string): DepenseState {
  const d = getDossier(s0, id);
  exigerStatut(d, 'ORDONNANCE_TRANSMIS_TRESOR');
  if (!d.priseEnCharge) throw new Error('Prenez d\'abord le mandat en charge.');
  const sm = soumissionRetenue(d)!;
  const f = s0.fournisseurs.find(x => x.id === sm.fournisseurId)!;
  const rib = f.coordonnees.find(c => c.id === sm.coordonneeBancaireId) ?? f.coordonnees[0];
  const [s1, reference] = nextNumero(s0, 'VIR');
  const s = majLigne(s1, d.ligneBudgetaireId, l => ({ ...l, cpDisponible: l.cpDisponible - d.acte!.montantTTC }));
  return majDossier(s, id, x => ({
    ...x, statut: 'PAYE_SOLDE',
    paiement: { reference, datePaiement: now(), montant: x.ordonnancement!.montant, iban: rib.iban, banque: rib.banque },
  }), { acteur: 'COMPTABLE_PUBLIC', action: 'Virement bancaire exécuté', detail: `${reference} · ${rib.banque}` });
}

// ════════════════════════════════════════════════════════════
// FOURNISSEUR — Profil (CoordonneeBancaire)
// ════════════════════════════════════════════════════════════

export function ajouterRIB(s: DepenseState, fournisseurId: string, rib: Omit<Fournisseur['coordonnees'][number], 'id' | 'iban' | 'estActif'>): DepenseState {
  if (!/^\d{5}$/.test(rib.codeBanque)) throw new Error('Code banque : 5 chiffres.');
  if (!/^\d{5}$/.test(rib.codeGuichet)) throw new Error('Code guichet : 5 chiffres.');
  if (!/^\d{11}$/.test(rib.numeroCompte)) throw new Error('Numéro de compte : 11 chiffres.');
  if (!/^\d{2}$/.test(rib.cleRib)) throw new Error('Clé RIB : 2 chiffres.');
  if (!rib.banque.trim()) throw new Error('Nom de la banque obligatoire.');
  const iban = `CM21 ${rib.codeBanque} ${rib.codeGuichet} ${rib.numeroCompte} ${rib.cleRib}`;
  return {
    ...s,
    fournisseurs: s.fournisseurs.map(f => f.id !== fournisseurId ? f : {
      ...f, coordonnees: [...f.coordonnees, { ...rib, banque: rib.banque.trim(), id: uid('rib'), iban, estActif: true }],
    }),
  };
}

export function basculerRIB(s: DepenseState, fournisseurId: string, ribId: string): DepenseState {
  return {
    ...s,
    fournisseurs: s.fournisseurs.map(f => f.id !== fournisseurId ? f : {
      ...f, coordonnees: f.coordonnees.map(c => c.id === ribId ? { ...c, estActif: !c.estActif } : c),
    }),
  };
}

// ════════════════════════════════════════════════════════════
// QUI DOIT AGIR ? (« à traiter » par acteur)
// ════════════════════════════════════════════════════════════

export interface ActionAttendue { acteur: ActeurDepense; libelle: string }

export function actionAttendue(d: DossierDepense): ActionAttendue | null {
  switch (d.statut) {
    case 'BROUILLON':
      return d.verificationCM
        ? { acteur: 'ORDONNATEUR', libelle: d.verificationCM.conforme ? 'Publier l\'expression de besoin' : 'Corriger le besoin (avis CM non conforme)' }
        : { acteur: 'COMPTABLE_MATIERE', libelle: 'Vérifier le besoin et classer les matières' };
    case 'PUBLIEE':             return { acteur: 'FOURNISSEUR', libelle: 'Soumissionner / clôture des offres' };
    case 'EN_EVALUATION':
      return d.soumissions.some(x => x.analyse)
        ? { acteur: 'ORDONNATEUR', libelle: 'Retenir une offre ou déclarer infructueux' }
        : { acteur: 'ORDONNATEUR', libelle: 'Lancer l\'analyse IA des offres' };
    case 'ATTRIBUEE':
      return { acteur: 'ORDONNATEUR', libelle: d.motifRejetCF ? 'Corriger et retransmettre l\'acte au CF' : 'Transmettre le projet d\'acte au CF' };
    case 'CONTROLE_PREALABLE_CF':
      if (!d.quitus) return { acteur: 'CONTROLEUR_FINANCIER', libelle: 'Donner le quitus de classement' };
      if (!d.reservation || d.reservation.statut === 'ANNULEE') return { acteur: 'CONTROLEUR_FINANCIER', libelle: 'Réserver les crédits' };
      return { acteur: 'CONTROLEUR_FINANCIER', libelle: 'Viser l\'acte juridique' };
    case 'VISE_CF':             return { acteur: 'ORDONNATEUR', libelle: 'Signer l\'acte juridique' };
    case 'SIGNE_ENGAGE':        return { acteur: 'ORDONNATEUR', libelle: 'Notifier l\'acte au fournisseur' };
    case 'EN_COURS_LIVRAISON':
      if (!d.livraison?.dateAccuseReception) return { acteur: 'FOURNISSEUR', libelle: 'Réceptionner la notification' };
      if (!d.livraison.dateLivraison) return { acteur: 'FOURNISSEUR', libelle: 'Effectuer la livraison' };
      return { acteur: 'COMPTABLE_MATIERE', libelle: 'Constater la livraison (PV)' };
    case 'RECEPTIONNE_MATIERE':
      if (!d.demandePaiement || d.demandePaiement.statut === 'REJETEE') return { acteur: 'FOURNISSEUR', libelle: 'Introduire la demande de paiement' };
      return { acteur: 'ORDONNATEUR', libelle: 'Liquider la dépense' };
    case 'FACTURE_LIQUIDEE':
      if (!d.ordonnancement || d.ordonnancement.statut === 'REJETE') return { acteur: 'ORDONNATEUR', libelle: 'Générer le projet d\'ordonnancement' };
      if (d.ordonnancement.statut === 'PROJET') return { acteur: 'ORDONNATEUR', libelle: 'Signer l\'ordonnancement' };
      if (d.ordonnancement.statut === 'SIGNE' && !d.ordonnancement.dateTransmissionCF) return { acteur: 'ORDONNATEUR', libelle: 'Transmettre l\'ordonnancement au CF' };
      if (d.ordonnancement.statut === 'SIGNE') return { acteur: 'CONTROLEUR_FINANCIER', libelle: 'Viser l\'ordonnancement' };
      return { acteur: 'CONTROLEUR_FINANCIER', libelle: 'Transmettre le dossier au Trésor' };
    case 'ORDONNANCE_TRANSMIS_TRESOR':
      return d.priseEnCharge
        ? { acteur: 'COMPTABLE_PUBLIC', libelle: 'Exécuter le virement bancaire' }
        : { acteur: 'COMPTABLE_PUBLIC', libelle: 'Prendre en charge le mandat' };
    case 'PAYE_SOLDE':
      return d.paiement?.dateConstatFournisseur ? null : { acteur: 'FOURNISSEUR', libelle: 'Constater le règlement reçu' };
    default:
      return null;
  }
}
