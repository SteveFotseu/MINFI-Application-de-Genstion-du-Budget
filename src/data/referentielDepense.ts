// ============================================================
// FICHIER  : src/data/referentielDepense.ts
// RÔLE     : Référentiels FICTIFS du module Dépense :
//            natures économiques, matières (avec classement),
//            lignes budgétaires (imputations + AE/CP),
//            fournisseurs (+ coordonnées bancaires),
//            acteurs de démonstration.
//
// ⚠️  Données temporaires — à remplacer par les routes API
//     /api/referentiel/... dès que le back-end est en ligne.
// ============================================================

import type { NatureEconomique, Matiere, LigneBudgetaire, Fournisseur } from '@/types/depense';

export const NATURES_ECONOMIQUES: NatureEconomique[] = [
  { code: '6111', sigle: 'FOURN-BUR',  libelle: 'Fournitures de bureau' },
  { code: '6112', sigle: 'CONSO-INF',  libelle: 'Consommables informatiques' },
  { code: '6121', sigle: 'CARBU',      libelle: 'Carburants et lubrifiants' },
  { code: '6131', sigle: 'ENT-VEH',    libelle: 'Entretien et réparation des véhicules' },
  { code: '6141', sigle: 'ENT-BAT',    libelle: 'Entretien des bâtiments' },
  { code: '6221', sigle: 'LOYERS',     libelle: 'Loyers et charges locatives' },
  { code: '6241', sigle: 'RESTAU',     libelle: 'Frais de réception et restauration' },
  { code: '2241', sigle: 'MAT-INF',    libelle: 'Matériel informatique' },
  { code: '2242', sigle: 'MOBILIER',   libelle: 'Mobilier de bureau' },
  { code: '2251', sigle: 'MAT-ROUL',   libelle: 'Matériel roulant' },
];

export const MATIERES: Matiere[] = [
  // Fournitures de bureau
  { code: 'FB-001', designation: 'Rame de papier A4 80g',          unite: 'rame',    natureCode: '6111', prixReference: 3_500 },
  { code: 'FB-002', designation: 'Stylo à bille (boîte de 50)',    unite: 'boîte',   natureCode: '6111', prixReference: 6_000 },
  { code: 'FB-003', designation: 'Classeur à levier dos 8 cm',     unite: 'pièce',   natureCode: '6111', prixReference: 2_500 },
  { code: 'FB-004', designation: 'Agrafeuse de bureau',            unite: 'pièce',   natureCode: '6111', prixReference: 7_500 },
  // Consommables informatiques
  { code: 'CI-001', designation: 'Cartouche toner HP 85A',         unite: 'pièce',   natureCode: '6112', prixReference: 45_000 },
  { code: 'CI-002', designation: 'Clé USB 64 Go',                  unite: 'pièce',   natureCode: '6112', prixReference: 8_000 },
  // Carburant
  { code: 'CA-001', designation: 'Bon carburant Super (litre)',    unite: 'litre',   natureCode: '6121', prixReference: 840 },
  { code: 'CA-002', designation: 'Bon carburant Gasoil (litre)',   unite: 'litre',   natureCode: '6121', prixReference: 828 },
  // Entretien véhicules
  { code: 'EV-001', designation: 'Vidange complète véhicule léger', unite: 'forfait', natureCode: '6131', prixReference: 65_000 },
  { code: 'EV-002', designation: 'Jeu de 4 pneus 4x4',             unite: 'jeu',     natureCode: '6131', prixReference: 520_000 },
  // Entretien bâtiments
  { code: 'EB-001', designation: 'Peinture murale (seau 20 L)',    unite: 'seau',    natureCode: '6141', prixReference: 38_000 },
  { code: 'EB-002', designation: 'Climatiseur split 1,5 CV — maintenance', unite: 'forfait', natureCode: '6141', prixReference: 35_000 },
  // Loyers
  { code: 'LO-001', designation: 'Loyer mensuel bureau (m²)',      unite: 'm²/mois', natureCode: '6221', prixReference: 6_500 },
  // Restauration
  { code: 'RE-001', designation: 'Pause-café séminaire',           unite: 'personne', natureCode: '6241', prixReference: 5_000 },
  // Matériel informatique
  { code: 'MI-001', designation: 'Ordinateur portable Core i7 16 Go', unite: 'pièce', natureCode: '2241', prixReference: 750_000 },
  { code: 'MI-002', designation: 'Imprimante laser réseau A4',     unite: 'pièce',   natureCode: '2241', prixReference: 420_000 },
  { code: 'MI-003', designation: 'Onduleur 1500 VA',               unite: 'pièce',   natureCode: '2241', prixReference: 160_000 },
  // Mobilier
  { code: 'MO-001', designation: 'Bureau ministre 180 cm',         unite: 'pièce',   natureCode: '2242', prixReference: 450_000 },
  { code: 'MO-002', designation: 'Fauteuil de direction',          unite: 'pièce',   natureCode: '2242', prixReference: 180_000 },
  { code: 'MO-003', designation: 'Armoire métallique 2 portes',    unite: 'pièce',   natureCode: '2242', prixReference: 145_000 },
  // Matériel roulant
  { code: 'MR-001', designation: 'Véhicule pick-up 4x4 double cabine', unite: 'pièce', natureCode: '2251', prixReference: 28_500_000 },
];

const SECTION  = { code: '10',  libelle: 'Ministère des Finances (MINFI)' };
const CHAPITRE = { code: '34',  libelle: 'Direction Générale du Budget' };
const PROG_232 = { code: '232', libelle: 'Gestion budgétaire et financière' };
const PROG_234 = { code: '234', libelle: 'Trésorerie et comptabilité publique' };
const PROG_235 = { code: '235', libelle: 'Gouvernance et appui institutionnel' };

export const LIGNES_BUDGETAIRES_INITIALES: LigneBudgetaire[] = [
  {
    id: 'lb-01', code: '10-34-232-01-01-01-6111', libelle: 'Fournitures de bureau — DGB', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_232,
    action:   { code: '01', libelle: 'Élaboration et exécution du budget' },
    activite: { code: '01', libelle: 'Préparation du budget de l\'État' },
    tache:    { code: '01', libelle: 'Fonctionnement courant des services' },
    natureCode: '6111', montantAE: 25_000_000, montantCP: 25_000_000, aeDisponible: 25_000_000, cpDisponible: 25_000_000,
  },
  {
    id: 'lb-02', code: '10-34-232-01-02-01-6112', libelle: 'Consommables informatiques — DGB', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_232,
    action:   { code: '01', libelle: 'Élaboration et exécution du budget' },
    activite: { code: '02', libelle: 'Suivi de l\'exécution budgétaire' },
    tache:    { code: '01', libelle: 'Maintenance du système d\'information' },
    natureCode: '6112', montantAE: 18_000_000, montantCP: 18_000_000, aeDisponible: 18_000_000, cpDisponible: 18_000_000,
  },
  {
    id: 'lb-03', code: '10-34-232-02-01-02-6121', libelle: 'Carburants et lubrifiants', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_232,
    action:   { code: '02', libelle: 'Contrôle et suivi de l\'exécution' },
    activite: { code: '01', libelle: 'Missions de contrôle' },
    tache:    { code: '02', libelle: 'Logistique des missions' },
    natureCode: '6121', montantAE: 40_000_000, montantCP: 40_000_000, aeDisponible: 40_000_000, cpDisponible: 40_000_000,
  },
  {
    id: 'lb-04', code: '10-34-232-02-01-03-6131', libelle: 'Entretien du parc automobile', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_232,
    action:   { code: '02', libelle: 'Contrôle et suivi de l\'exécution' },
    activite: { code: '01', libelle: 'Missions de contrôle' },
    tache:    { code: '03', libelle: 'Entretien des véhicules administratifs' },
    natureCode: '6131', montantAE: 30_000_000, montantCP: 30_000_000, aeDisponible: 30_000_000, cpDisponible: 30_000_000,
  },
  {
    id: 'lb-05', code: '10-34-234-01-01-01-2241', libelle: 'Équipement informatique', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_234,
    action:   { code: '01', libelle: 'Gestion de la trésorerie' },
    activite: { code: '01', libelle: 'Modernisation des outils' },
    tache:    { code: '01', libelle: 'Acquisition de matériel informatique' },
    natureCode: '2241', montantAE: 120_000_000, montantCP: 80_000_000, aeDisponible: 120_000_000, cpDisponible: 80_000_000,
  },
  {
    id: 'lb-06', code: '10-34-235-01-01-01-2242', libelle: 'Mobilier de bureau', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_235,
    action:   { code: '01', libelle: 'Amélioration du cadre de travail' },
    activite: { code: '01', libelle: 'Aménagement des bureaux' },
    tache:    { code: '01', libelle: 'Équipement en mobilier' },
    natureCode: '2242', montantAE: 35_000_000, montantCP: 35_000_000, aeDisponible: 35_000_000, cpDisponible: 35_000_000,
  },
  {
    id: 'lb-07', code: '10-34-235-01-02-01-6221', libelle: 'Loyers des services déconcentrés', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_235,
    action:   { code: '01', libelle: 'Amélioration du cadre de travail' },
    activite: { code: '02', libelle: 'Hébergement des services' },
    tache:    { code: '01', libelle: 'Location de locaux' },
    natureCode: '6221', montantAE: 60_000_000, montantCP: 60_000_000, aeDisponible: 60_000_000, cpDisponible: 60_000_000,
  },
  {
    id: 'lb-08', code: '10-34-235-02-01-01-6141', libelle: 'Entretien des bâtiments', exercice: 2026,
    section: SECTION, chapitre: CHAPITRE, programme: PROG_235,
    action:   { code: '02', libelle: 'Maintenance du patrimoine' },
    activite: { code: '01', libelle: 'Entretien courant' },
    tache:    { code: '01', libelle: 'Peinture et climatisation' },
    natureCode: '6141', montantAE: 15_000_000, montantCP: 15_000_000, aeDisponible: 15_000_000, cpDisponible: 15_000_000,
  },
];

export const FOURNISSEURS_INITIAUX: Fournisseur[] = [
  {
    id: 'f-01', raisonSociale: 'ETS BUREAUTIQUE DU CENTRE SARL', niu: 'M042100012345A', rccm: 'RC/YAO/2015/B/1234',
    adresse: 'Avenue Kennedy, Yaoundé', telephone: '+237 677 12 34 56', email: 'contact@bureautique-centre.cm',
    coordonnees: [
      { id: 'rib-01', banque: 'Afriland First Bank', codeBanque: '10005', codeGuichet: '00001', numeroCompte: '01234567801', cleRib: '42', iban: 'CM21 10005 00001 01234567801 42', estActif: true },
    ],
  },
  {
    id: 'f-02', raisonSociale: 'CAMTECH SOLUTIONS SA', niu: 'M051800098765B', rccm: 'RC/DLA/2018/B/5678',
    adresse: 'Rue Joss, Bonanjo, Douala', telephone: '+237 699 87 65 43', email: 'commercial@camtech.cm',
    coordonnees: [
      { id: 'rib-02', banque: 'Société Générale Cameroun', codeBanque: '10003', codeGuichet: '00100', numeroCompte: '05012345678', cleRib: '17', iban: 'CM21 10003 00100 05012345678 17', estActif: true },
      { id: 'rib-03', banque: 'Ecobank Cameroun',          codeBanque: '10029', codeGuichet: '00002', numeroCompte: '00987654321', cleRib: '08', iban: 'CM21 10029 00002 00987654321 08', estActif: false },
    ],
  },
  {
    id: 'f-03', raisonSociale: 'GARAGE MODERNE DU MFOUNDI', niu: 'P011900054321C', rccm: 'RC/YAO/2019/A/0912',
    adresse: 'Mvog-Mbi, Yaoundé', telephone: '+237 655 44 33 22', email: 'garage.mfoundi@gmail.com',
    coordonnees: [
      { id: 'rib-04', banque: 'UBA Cameroun', codeBanque: '10033', codeGuichet: '05201', numeroCompte: '11122233344', cleRib: '63', iban: 'CM21 10033 05201 11122233344 63', estActif: true },
    ],
  },
  {
    id: 'f-04', raisonSociale: 'TRADEX DISTRIBUTION', niu: 'M069900011122D', rccm: 'RC/DLA/1999/B/0101',
    adresse: 'Boulevard de la Liberté, Douala', telephone: '+237 233 42 00 00', email: 'b2b@tradex.cm',
    coordonnees: [
      { id: 'rib-05', banque: 'BICEC', codeBanque: '10001', codeGuichet: '06800', numeroCompte: '33344455566', cleRib: '91', iban: 'CM21 10001 06800 33344455566 91', estActif: true },
    ],
  },
  {
    id: 'f-05', raisonSociale: 'MOBILIA AFRIQUE SARL', niu: 'M031700077788E', rccm: 'RC/YAO/2017/B/3333',
    adresse: 'Zone industrielle Mvan, Yaoundé', telephone: '+237 681 22 11 00', email: 'ventes@mobilia-afrique.cm',
    coordonnees: [
      { id: 'rib-06', banque: 'CCA Bank', codeBanque: '10039', codeGuichet: '10000', numeroCompte: '44455566677', cleRib: '25', iban: 'CM21 10039 10000 44455566677 25', estActif: true },
    ],
  },
  {
    id: 'f-06', raisonSociale: 'SCI LES COLLINES', niu: 'M022000033344F', rccm: 'RC/BFS/2020/B/0077',
    adresse: 'Quartier Tamdja, Bafoussam', telephone: '+237 670 00 11 22', email: 'sci.collines@yahoo.fr',
    coordonnees: [
      { id: 'rib-07', banque: 'Afriland First Bank', codeBanque: '10005', codeGuichet: '00021', numeroCompte: '77788899900', cleRib: '54', iban: 'CM21 10005 00021 77788899900 54', estActif: true },
    ],
  },
];

/** Personas de démonstration (affichées dans la sidebar) */
export const ACTEURS_DEMO = {
  ORDONNATEUR:          { nom: 'Jean-Paul MBARGA',  fonction: 'Ordonnateur — Directeur des Affaires Générales', structure: 'DGB / MINFI' },
  COMPTABLE_MATIERE:    { nom: 'Aïcha BELLO',       fonction: 'Comptable Matières', structure: 'DGB / MINFI' },
  CONTROLEUR_FINANCIER: { nom: 'Emmanuel NKOULOU',  fonction: 'Contrôleur Financier Spécialisé', structure: 'CF MINFI' },
  COMPTABLE_PUBLIC:     { nom: 'Marie-Claire ATEBA', fonction: 'Trésorier-Payeur Général', structure: 'TPG de Yaoundé' },
} as const;

export const STRUCTURES = [
  'Direction Générale du Budget (DGB)',
  'Direction des Affaires Générales (DAG)',
  'Division des Systèmes d\'Information (DSI)',
  'Direction de la Préparation du Budget (DPB)',
  'Direction du Contrôle Budgétaire (DCB)',
];

export function getMatiere(code: string): Matiere | undefined {
  return MATIERES.find(m => m.code === code);
}
export function getNature(code: string): NatureEconomique | undefined {
  return NATURES_ECONOMIQUES.find(n => n.code === code);
}
