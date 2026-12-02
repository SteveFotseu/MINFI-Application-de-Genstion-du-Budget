// ============================================================
// FICHIER  : src/types/gbe.ts
// RÔLE     : Types des objets échangés avec le back-end GBE
//            (module Dépense, espace fournisseur, notifications,
//            référentiel). Calqués sur l'OpenAPI v1.0.
// ============================================================

export interface Page<T> {
  content:       T[];
  page:          number;
  size:          number;
  totalElements: number;
  totalPages:    number;
}

// ── Référentiel ─────────────────────────────────────────────
export interface Exercice { id: string; annee: number; codeExercice: number; libelleFr: string; libelleEn?: string; actif: boolean }
export interface Section { id: string; codeSection: string; sigle?: string; libelleFr: string; libelleEn?: string }
export interface Chapitre { id: string; codeComplet: string; codeChap: string; libelleFr: string; libelleEn?: string; sectionId: string }
export interface Programme { id: string; code: string; libelleFr: string; libelleEn?: string; sectionId: string; sectionLibelle?: string }
export interface Tache {
  id: string; code: string; sigle?: string; libelle: string;
  activiteId: string; activiteCode?: string; actionId: string; programmeId: string; sectionId: string; exerciceId: string;
}
export interface NatureEconomique {
  id: string; code: string; codeTitre?: string; codeArticle?: string; codeParagraphe?: string; codeRubrique?: string;
  libelleFr: string; libelleEn?: string;
}
/** Procédure (type) de dépense : 001 Bon de commande, 002 Lettre commande, 004 Marché… */
export interface ProcedureDepense {
  id: string; code: string; libelleFr: string; libelleEn?: string;
  typeActe?: TypeActe | null; actif: boolean; choisissablePourBesoin: boolean;
}
export interface ClasseFonctionnelle { id: string; code: string; libelleFr: string; libelleEn?: string; codeExercice?: string; exerciceId: string }
export interface Matiere { id: string; reference: string; libelle: string }
export type CodeTaxe = 'TVA' | 'IR';
export interface Taxe { code: CodeTaxe; libelle: string; taux: number }

// ── Crédits ─────────────────────────────────────────────────
export type StatutCredit = 'CANTONNE' | 'DISPONIBLE' | 'SUSPENDU' | 'ANNULE';
export interface CreditBudgetaire {
  id: string; codeImputation: string; exerciceId: string; exerciceAnnee?: number;
  sectionId: string; sectionLibelle?: string; sectionCode?: string;
  programmeId: string; programmeLibelle?: string; programmeCode?: string;
  actionId: string; actionLibelle?: string;
  chapitreId: string; chapitreLibelle?: string;
  natureEconomiqueId: string; natureEconomiqueCode?: string; natureEconomiqueLibelle?: string;
  montantAE: number; montantAEConsomme: number; montantAEDisponible: number;
  montantCP: number; montantCPConsomme: number; montantCPDisponible: number;
  statut: StatutCredit;
}

// ── Expressions de besoin ───────────────────────────────────
export type StatutBesoin = 'BROUILLON' | 'PUBLIEE' | 'EN_EVALUATION' | 'ATTRIBUEE' | 'ANNULEE' | 'INFRUCTUEUSE';

export interface LigneBesoin {
  id: string; numeroOrdre: number; matiereId: string; matiereReference: string; matiereLibelle: string;
  quantiteDemandee: number; specifications?: string;
}

export interface ExpressionBesoin {
  id: string; reference: string; objet: string; statut: StatutBesoin;
  dateExpression?: string; dateClotureSoumission?: string; datePublication?: string;
  dateClotureEffective?: string; dateDecision?: string; motifAnnulation?: string;
  tacheId: string; tacheCode?: string; tacheLibelle?: string;
  programmeId?: string; sectionId?: string; exerciceId?: string;
  chapitreId: string; chapitreCode?: string;
  beneficiaireId?: string; beneficiaireCode?: string; beneficiaireLibelle?: string;
  natureEconomiqueId: string; natureEconomiqueCode?: string; natureEconomiqueLibelle?: string;
  procedureId?: string; procedureCode?: string; procedureLibelle?: string;
  lignes: LigneBesoin[];
}

export interface ExpressionBesoinRequest {
  objet: string;
  dateClotureSoumission?: string;
  tacheId: string;
  chapitreId: string;
  beneficiaireId?: string;
  natureEconomiqueId: string;
  procedureId?: string;
  lignes: { matiereId: string; quantiteDemandee: number; specifications?: string }[];
}

export interface BesoinOuvert {
  id: string; reference: string; objet: string;
  datePublication?: string; dateClotureSoumission?: string;
  sectionLibelle?: string; structureEmettrice?: string; beneficiaire?: string;
  natureEconomiqueCode?: string; natureEconomiqueLibelle?: string;
  lignes: LigneBesoin[];
}

// ── Soumissions ─────────────────────────────────────────────
export type StatutSoumission = 'DEPOSEE' | 'RECEVABLE' | 'EN_EXAMEN' | 'RETENUE' | 'NON_RETENUE' | 'REJETEE';

export interface LigneSoumission {
  numeroOrdre: number; ligneBesoinId: string; matiereReference?: string; matiereLibelle?: string;
  quantiteDemandee: number; prixUnitairePropose: number; montantTotalLigneHT: number; remarquesTechniques?: string;
}

export interface Soumission {
  id: string; numero: string; statut: StatutSoumission;
  dateDecision?: string; dateSoumission?: string; dateDerniereModification?: string; empreinte?: string;
  fournisseurId: string; fournisseurRaisonSociale?: string; fournisseurNiu?: string;
  besoinId: string; besoinReference?: string; besoinObjet?: string; dateClotureSoumission?: string;
  coordonneeBancaireId?: string; rib?: string; delaiProposeJours: number;
  montantProposeHT: number; tauxTva?: number; montantTva?: number; montantProposeTTC: number;
  tauxIr?: number; montantIr?: number; montantNetAPayer?: number;
  lignes?: LigneSoumission[];
}

export interface SoumissionRequest {
  besoinId: string;
  coordonneeBancaireId: string;
  delaiProposeJours: number;
  lignes: { ligneBesoinId: string; prixUnitairePropose: number; remarquesTechniques?: string }[];
}

// ── Actes juridiques ────────────────────────────────────────
export type TypeActe = 'BON_DE_COMMANDE' | 'LETTRE_COMMANDE' | 'MARCHE_PUBLIC' | 'CONVENTION_BAIL';
export type StatutActe = 'PROJET' | 'SOUMIS_CONTROLE' | 'VISE_CF' | 'SIGNE_ORDONNATEUR' | 'NOTIFIE_PRESTATAIRE' | 'REJETE' | 'ANNULE';

export interface ActeJuridique {
  id: string; numero: string; type: TypeActe; statut: StatutActe; objet: string;
  dateEmission?: string; delaiLivraisonMois?: number; referenceDevis?: string;
  dateSoumissionControle?: string; signataireId?: string; signataireNom?: string;
  dateSignature?: string; dateNotification?: string; motifAnnulation?: string; dateAnnulation?: string;
  montantTotalHT: number; tauxTva?: number; montantTva?: number; tauxIr?: number; montantIr?: number;
  montantTTC: number; montantNetAPayer?: number; montantEnLettres?: string;
  besoinId: string; besoinReference?: string; soumissionId?: string; soumissionNumero?: string;
  structureEmettriceCode?: string; structureEmettriceLibelle?: string;
  beneficiaireCode?: string; beneficiaireLibelle?: string;
  exerciceCode?: string; sectionCode?: string;
  programmeNumero?: string; programmeLibelle?: string; actionNumero?: string; actionLibelle?: string;
  activiteCode?: string; activiteLibelle?: string; tacheCode?: string; tacheLibelle?: string;
  natureEconomiqueCode?: string; natureEconomiqueLibelle?: string;
  creditBudgetaireId?: string; reservationNumero?: string; montantReserve?: number; reservationStatut?: string;
  fournisseurId?: string; fournisseurNiu?: string; fournisseurRaisonSociale?: string;
  fournisseurAdresse?: string; fournisseurTelephone?: string; rib?: string;
  lignes?: LigneSoumission[];
}

export interface CreationActeRequest { besoinId: string; type?: TypeActe; delaiLivraisonMois?: number; referenceDevis?: string }
export interface ModificationActeRequest { objet: string; delaiLivraisonMois: number; referenceDevis?: string }

// ── Visas du CF ─────────────────────────────────────────────
export type DecisionVisa = 'FAVORABLE' | 'DEFAVORABLE_REJET' | 'SUSPENDU_RESERVES';
export interface Visa {
  id: string; numero: string; typeVisa: 'ENGAGEMENT_JURIDIQUE' | 'ORDONNANCEMENT_PAIEMENT';
  decision: DecisionVisa; dateReception?: string; dateVisa?: string; observations?: string;
  referenceQuitus?: string; controleur?: string; acteId: string; acteNumero?: string; acteStatut?: StatutActe;
}

// ── Fournisseurs ────────────────────────────────────────────
export interface Rib { id: string; rib: string }
export interface Fournisseur {
  id: string; raisonSociale: string; niu: string; rccm?: string; adresse?: string; telephone?: string;
  userId?: string; nomRepresentant?: string; prenomRepresentant?: string; email?: string;
  telephoneRepresentant?: string; actif?: boolean; ribs: Rib[];
}

// ── Mandats (administration) ────────────────────────────────
export interface MandatSummary {
  mandatId: string; roleSysteme: string; sectionId: string; sectionLibelle?: string;
  programmeId?: string | null; programmeLibelle?: string | null;
  dateDebut?: string; dateFin?: string | null; numeroDecision?: string | null;
  actif: boolean; valide?: boolean;
}
export interface RoleSysteme { code: string; libelle: string; defaultPermissions: string[] }
export interface Action { id: string; codeAction: string; libelleFr: string; libelleEn?: string; programmeId: string; programmeLibelle?: string }
export interface Activite { id: string; code: string; sigle?: string; libelle: string; actionId: string; actionCode?: string; programmeId?: string; sectionId?: string; exerciceId?: string }

// ── Notifications ───────────────────────────────────────────
export type TypeNotification = 'ACTE_NOTIFIE' | 'ACTE_ANNULE' | 'DECISION_CF';
export interface Notification {
  id: string; type: TypeNotification; titre: string; message: string;
  objetType?: string; objetId?: string; dateCreation: string; dateLecture?: string; lue: boolean;
}
