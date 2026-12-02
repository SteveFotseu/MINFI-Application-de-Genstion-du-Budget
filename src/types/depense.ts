// ============================================================
// FICHIER  : src/types/depense.ts
// RÔLE     : Types du module « Chaîne de la dépense publique »
//            (Expression de besoin → Paiement), conformes au
//            modèle de domaine UML (diagramme_GBE_MINFI) :
//            ExpressionBesoin, LigneBesoin, Matiere,
//            NatureEconomique, Soumission, LigneSoumission,
//            AnalyseIA, ActeJuridique (+ FormeActeStrategie),
//            Visa, ReservationCredit, LigneBudgetaire,
//            DemandePaiement, Facture, PieceJustificative,
//            Liquidation, Ordonnancement, PriseEnCharge.
//
// ⚠️  Les données sont fictives (localStorage) tant que le
//     back-end n'expose pas les routes correspondantes.
// ============================================================

/** États du diagramme d'états « Cycle de vie complet d'une dépense » */
export type StatutDossier =
  | 'BROUILLON'
  | 'PUBLIEE'
  | 'EN_EVALUATION'
  | 'ATTRIBUEE'
  | 'CONTROLE_PREALABLE_CF'
  | 'VISE_CF'
  | 'SIGNE_ENGAGE'
  | 'EN_COURS_LIVRAISON'
  | 'RECEPTIONNE_MATIERE'
  | 'FACTURE_LIQUIDEE'
  | 'ORDONNANCE_TRANSMIS_TRESOR'
  | 'PAYE_SOLDE'
  | 'SANS_SUITE_ANNULE';

/** Formes d'acte (FormeActeStrategie) */
export type TypeActe = 'BON_COMMANDE' | 'LETTRE_COMMANDE' | 'MARCHE' | 'CONVENTION_BAIL';

export type StatutActe = 'PROJET' | 'EN_ANALYSE_IA' | 'SOUMIS_VISA' | 'VISE' | 'SIGNE' | 'REJETE';
export type StatutSoumission = 'DEPOSEE' | 'EVALUEE' | 'RETENUE' | 'NON_RETENUE';
export type StatutVisa = 'ACCORDE' | 'REFUSE';
export type TypeVisa = 'ENGAGEMENT' | 'ORDONNANCEMENT';
export type StatutFacture = 'ENREGISTREE' | 'VALIDEE' | 'REJETEE' | 'LIQUIDEE';
export type StatutOrdonnancement = 'PROJET' | 'SIGNE' | 'VISE' | 'TRANSMIS' | 'PRIS_EN_CHARGE' | 'REJETE';

/** Acteurs du système (diagramme de cas d'utilisation) */
export type ActeurDepense =
  | 'ORDONNATEUR'
  | 'FOURNISSEUR'
  | 'COMPTABLE_MATIERE'
  | 'CONTROLEUR_FINANCIER'
  | 'COMPTABLE_PUBLIC';

// ── Référentiels ────────────────────────────────────────────

export interface NatureEconomique {
  code:    string;
  sigle:   string;
  libelle: string;
}

export interface Matiere {
  code:        string;
  designation: string;
  unite:       string;
  /** Nature économique de classement (quitus CF) */
  natureCode:  string;
  /** Prix de référence indicatif (mercuriale), FCFA */
  prixReference: number;
}

/** Ligne budgétaire = imputation (Section › Programme › Action › Activité › Tâche › Nature) */
export interface LigneBudgetaire {
  id:           string;
  code:         string;
  libelle:      string;
  exercice:     number;
  section:      { code: string; libelle: string };
  chapitre:     { code: string; libelle: string };
  programme:    { code: string; libelle: string };
  action:       { code: string; libelle: string };
  activite:     { code: string; libelle: string };
  tache:        { code: string; libelle: string };
  natureCode:   string;
  montantAE:    number;
  montantCP:    number;
  aeDisponible: number;
  cpDisponible: number;
}

export interface CoordonneeBancaire {
  id:            string;
  banque:        string;
  codeBanque:    string;
  codeGuichet:   string;
  numeroCompte:  string;
  cleRib:        string;
  iban:          string;
  estActif:      boolean;
}

export interface Fournisseur {
  id:            string;
  raisonSociale: string;
  niu:           string;
  rccm:          string;
  adresse:       string;
  telephone:     string;
  email:         string;
  coordonnees:   CoordonneeBancaire[];
}

// ── Expression de besoin ───────────────────────────────────

export interface LigneBesoin {
  id:                 string;
  numeroOrdre:        number;
  matiereCode:        string;
  quantiteDemandee:   number;
  prixUnitaireEstime: number;
  specifications:     string;
}

export interface LigneSoumission {
  ligneBesoinId:        string;
  prixUnitairePropose:  number;
  delaiLivraisonLigne:  number;
  remarquesTechniques:  string;
}

export interface AnalyseIA {
  dateAnalyse:       string;
  scoreConformite:   number;   // 0..100
  scorePrix:         number;   // 0..100
  scoreDelai:        number;   // 0..100
  scoreGlobal:       number;   // 0..100
  compatibiliteMatiereNature: boolean;
  avis:              'FAVORABLE' | 'RESERVE' | 'DEFAVORABLE';
  recommandation:    string;
  alertes:           string[];
}

export interface Soumission {
  id:                 string;
  numero:             string;
  fournisseurId:      string;
  dateSoumission:     string;
  lignes:             LigneSoumission[];
  montantProposeHT:   number;
  montantProposeTTC:  number;
  delaiProposeJours:  number;
  coordonneeBancaireId: string;
  observations:       string;
  statut:             StatutSoumission;
  analyse?:           AnalyseIA;
}

// ── Engagement juridique ───────────────────────────────────

export interface Visa {
  numero:         string;
  typeVisa:       TypeVisa;
  dateReception:  string;
  dateVisa:       string;
  decision:       StatutVisa;
  observations:   string;
  referenceQuitus?: string;
}

export interface ReservationCredit {
  numero:          string;
  montant:         number;
  dateReservation: string;
  statut:          'RESERVEE' | 'BLOQUEE' | 'ANNULEE';
}

export interface ActeJuridique {
  numero:               string;
  type:                 TypeActe;
  objet:                string;
  montantTotalHT:       number;
  tva:                  number;
  montantTTC:           number;
  retenueAIR:           number;
  montantNetAPayer:     number;
  montantEnLettres:     string;
  delaiExecution:       number;   // jours
  dateCreation:         string;
  dateTransmissionCF?:  string;
  dateSignature?:       string;
  signatureElectronique?: boolean;
  dateNotification?:    string;
  statut:               StatutActe;
  /** Spécifique à la forme (codeBarres BCA, n° enregistrement LC, n° AO marché, dates bail…) */
  details:              Record<string, string>;
  piecesExigibles:      string[];
}

/** Quitus CF sur le classement matière / nature économique */
export interface QuitusClassement {
  date:          string;
  conforme:      boolean;
  reference:     string;
  observations:  string;
}

// ── Exécution & réception ──────────────────────────────────

export interface Livraison {
  dateAccuseReception?: string;
  dateLivraison?:       string;
  bordereau?:           string;
  observations?:        string;
}

export interface ProcesVerbal {
  numero:        string;
  type:          'RECEPTION' | 'NON_CONFORMITE';
  date:          string;
  conforme:      boolean;
  observations:  string;
  lignes:        { ligneBesoinId: string; quantiteRecue: number; conforme: boolean }[];
}

// ── Paiement ───────────────────────────────────────────────

export interface PieceJustificative {
  numero:       string;
  type:         'FACTURE' | 'PV_RECEPTION' | 'ATTESTATION' | 'DECOMPTE' | 'AUTRE';
  libelle:      string;
  dateEmission: string;
  fichier:      string;
}

export interface Facture {
  numero:      string;
  dateEmission: string;
  montantHT:   number;
  tva:         number;
  montantTTC:  number;
  statut:      StatutFacture;
}

export interface DemandePaiement {
  numero:      string;
  dateDemande: string;
  montant:     number;
  facture:     Facture;
  pieces:      PieceJustificative[];
  statut:      'SOUMISE' | 'LIQUIDEE' | 'REJETEE';
}

export interface Liquidation {
  numero:          string;
  dateLiquidation: string;
  montantLiquide:  number;
  retenues:        number;
  netALiquider:    number;
  observations:    string;
}

export interface Ordonnancement {
  numero:             string;
  dateOrdonnancement: string;
  montant:            number;
  dateSignature?:     string;
  dateTransmissionCF?: string;
  dateTransmissionTresor?: string;
  statut:             StatutOrdonnancement;
  motifRejet?:        string;
}

export interface PriseEnCharge {
  numero:            string;
  datePriseEnCharge: string;
  observations:      string;
}

export interface Paiement {
  reference:     string;
  datePaiement:  string;
  montant:       number;
  iban:          string;
  banque:        string;
  dateConstatFournisseur?: string;
}

// ── Historique ─────────────────────────────────────────────

export interface EvenementDossier {
  date:    string;
  acteur:  ActeurDepense;
  action:  string;
  detail?: string;
  statut:  StatutDossier;
}

/**
 * Dossier de dépense = une ExpressionBesoin et tout ce qu'elle
 * engendre jusqu'au paiement (soumissions, acte, visa, PV,
 * facture, liquidation, ordonnancement, paiement).
 */
export interface DossierDepense {
  id:                     string;
  reference:              string;
  objet:                  string;
  description:            string;
  structureEmettrice:     string;
  exercice:               number;
  ligneBudgetaireId:      string;
  natureCode:             string;
  dateExpression:         string;
  dateClotureSoumission:  string;
  lignes:                 LigneBesoin[];
  montantEstime:          number;
  estLocation:            boolean;

  statut:                 StatutDossier;
  verificationCM?:        { date: string; observations: string; conforme: boolean };

  soumissions:            Soumission[];
  soumissionRetenueId?:   string;
  motifSansSuite?:        string;

  acte?:                  ActeJuridique;
  quitus?:                QuitusClassement;
  reservation?:           ReservationCredit;
  visaEngagement?:        Visa;
  motifRejetCF?:          string;

  livraison?:             Livraison;
  pvs:                    ProcesVerbal[];

  demandePaiement?:       DemandePaiement;
  liquidation?:           Liquidation;
  ordonnancement?:        Ordonnancement;
  visaOrdonnancement?:    Visa;
  priseEnCharge?:         PriseEnCharge;
  paiement?:              Paiement;

  historique:             EvenementDossier[];
  createdAt:              string;
  updatedAt:              string;
}
