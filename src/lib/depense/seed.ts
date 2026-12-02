// ============================================================
// FICHIER  : src/lib/depense/seed.ts
// RÔLE     : Génère le jeu de données de DÉMONSTRATION.
//            Les dossiers sont construits en rejouant les
//            vraies transitions du workflow (avec une horloge
//            antidatée) : chaque dossier est donc cohérent et
//            se trouve à une étape différente de la chaîne.
// ============================================================

import {
  LIGNES_BUDGETAIRES_INITIALES, FOURNISSEURS_INITIAUX, STRUCTURES,
} from '@/data/referentielDepense';
import * as W from './workflow';
import type { DepenseState } from './workflow';

export const STATE_VERSION = 1;

function at(daysAgo: number, hour = 9, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function isoInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(17, 0, 0, 0);
  return d.toISOString();
}

export function genererEtatDemo(): DepenseState {
  let s: DepenseState = {
    version: STATE_VERSION,
    dossiers: [],
    lignes: structuredClone(LIGNES_BUDGETAIRES_INITIALES),
    fournisseurs: structuredClone(FOURNISSEURS_INITIAUX),
    currentFournisseurId: 'f-01',
    compteurs: {},
  };

  let minute = 0;
  const step = (daysAgo: number, fn: () => void) => {
    minute = (minute + 7) % 60;
    W.setClock(() => at(daysAgo, 9 + (minute % 8), minute));
    fn();
  };

  const creer = (daysAgo: number, input: W.BesoinInput): string => {
    let id = '';
    step(daysAgo, () => { [s, id] = W.creerBesoin(s, input); });
    return id;
  };

  const offre = (daysAgo: number, id: string, fournisseurId: string, ribId: string, facteur: number | number[], delai: number, obs = '') => {
    step(daysAgo, () => {
      const d = s.dossiers.find(x => x.id === id)!;
      s = W.deposerSoumission(s, id, {
        fournisseurId,
        coordonneeBancaireId: ribId,
        delaiProposeJours: delai,
        observations: obs,
        lignes: d.lignes.map((l, i) => ({
          ligneBesoinId: l.id,
          prixUnitairePropose: Math.round(l.prixUnitaireEstime * (Array.isArray(facteur) ? facteur[i] ?? 1 : facteur)),
          delaiLivraisonLigne: delai,
          remarquesTechniques: 'Conforme aux spécifications',
        })),
      });
    });
  };

  const meilleure = (id: string) => {
    const d = s.dossiers.find(x => x.id === id)!;
    return [...d.soumissions].sort((a, b) => (b.analyse?.scoreGlobal ?? 0) - (a.analyse?.scoreGlobal ?? 0))[0].id;
  };

  /** Fait avancer un dossier jusqu'à l'étape souhaitée */
  const avancer = (id: string, depuis: string, jusqua: string, d0: number) => {
    const etapes: [string, () => void][] = [
      ['verifie',    () => { s = W.verifierBesoin(s, id, true, 'Matières conformes à la nomenclature.'); }],
      ['publie',     () => { s = W.publierBesoin(s, id); }],
      ['cloture',    () => { s = W.cloturerSoumissions(s, id); }],
      ['analyse',    () => { s = W.lancerAnalyseIA(s, id); }],
      ['attribue',   () => { s = W.retenirSoumission(s, id, meilleure(id)); }],
      ['transmis',   () => { s = W.transmettreActeAuCF(s, id); }],
      ['quitus',     () => { s = W.donnerQuitus(s, id, true, 'Classement matière / nature économique conforme.'); }],
      ['reserve',    () => { s = W.reserverCredits(s, id); }],
      ['vise',       () => { s = W.viserActe(s, id, 'Dossier régulier.'); }],
      ['signe',      () => { s = W.signerActe(s, id, true); }],
      ['notifie',    () => { s = W.notifierFournisseur(s, id); }],
      ['accuse',     () => { s = W.accuserReception(s, id); }],
      ['livre',      () => { s = W.declarerLivraison(s, id, `BL-${Math.floor(Math.random() * 9000 + 1000)}`, 'Livraison complète.'); }],
      ['receptionne',() => {
        const d = s.dossiers.find(x => x.id === id)!;
        s = W.constaterLivraison(s, id, { observations: 'Livraison conforme en qualité et en quantité.', lignes: d.lignes.map(l => ({ ligneBesoinId: l.id, quantiteRecue: l.quantiteDemandee, conforme: true })) });
      }],
      ['demande',    () => {
        const d = s.dossiers.find(x => x.id === id)!;
        s = W.introduireDemandePaiement(s, id, {
          numeroFacture: `FACT-${d.reference.slice(-4)}`,
          pieces: [{ type: 'ATTESTATION', libelle: 'Attestation de non redevance', fichier: 'attestation_non_redevance.pdf' }],
        });
      }],
      ['liquide',    () => { s = W.liquiderDepense(s, id, 'Pièces vérifiées, service fait constaté.'); }],
      ['ordo',       () => { s = W.genererOrdonnancement(s, id); }],
      ['ordo_signe', () => { s = W.signerOrdonnancement(s, id); }],
      ['ordo_cf',    () => { s = W.transmettreOrdonnancementCF(s, id); }],
      ['ordo_vise',  () => { s = W.viserOrdonnancement(s, id, 'Liquidation et retenues fiscales vérifiées.'); }],
      ['tresor',     () => { s = W.transmettreAuTresor(s, id); }],
      ['pec',        () => { s = W.prendreEnCharge(s, id, 'Contrôle de régularité comptable satisfaisant.'); }],
      ['paye',       () => { s = W.executerPaiement(s, id); }],
      ['constate',   () => { s = W.constaterReglement(s, id); }],
    ];
    let jour = d0;
    let actif = false;
    for (const [nom, fn] of etapes) {
      if (nom === depuis) actif = true;
      if (!actif) continue;
      step(Math.max(0, jour), fn);
      jour -= 1;
      if (nom === jusqua) break;
    }
  };

  // ── 1. BROUILLON (non encore vérifié par le comptable matières) ──
  creer(1, {
    objet: 'Fournitures de bureau — 1er trimestre',
    description: 'Approvisionnement trimestriel des services de la DGB en fournitures de bureau.',
    structureEmettrice: STRUCTURES[0], ligneBudgetaireId: 'lb-01',
    dateClotureSoumission: isoInDays(15), estLocation: false,
    lignes: [
      { matiereCode: 'FB-001', quantiteDemandee: 400, prixUnitaireEstime: 3_500, specifications: 'Blancheur ≥ 95 %' },
      { matiereCode: 'FB-002', quantiteDemandee: 30,  prixUnitaireEstime: 6_000, specifications: 'Encre bleue' },
      { matiereCode: 'FB-003', quantiteDemandee: 150, prixUnitaireEstime: 2_500, specifications: '' },
    ],
  });

  // ── 2. PUBLIEE — consultation ouverte (2 offres déjà reçues) ──
  const d2 = creer(6, {
    objet: 'Consommables informatiques pour la DSI',
    description: 'Toners et supports de stockage pour les imprimantes réseau.',
    structureEmettrice: STRUCTURES[2], ligneBudgetaireId: 'lb-02',
    dateClotureSoumission: isoInDays(7), estLocation: false,
    lignes: [
      { matiereCode: 'CI-001', quantiteDemandee: 40, prixUnitaireEstime: 45_000, specifications: 'Cartouches d\'origine HP' },
      { matiereCode: 'CI-002', quantiteDemandee: 60, prixUnitaireEstime: 8_000,  specifications: 'USB 3.0 minimum' },
    ],
  });
  avancer(d2, 'verifie', 'publie', 5);
  offre(3, d2, 'f-02', 'rib-02', 0.97, 10);
  offre(2, d2, 'f-04', 'rib-05', 1.08, 7);

  // ── 3. EN_EVALUATION — 3 offres, analyse IA à lancer ──
  const d3 = creer(14, {
    objet: 'Acquisition d\'ordinateurs portables',
    description: 'Renouvellement du parc informatique des cadres de la Direction de la Préparation du Budget.',
    structureEmettrice: STRUCTURES[3], ligneBudgetaireId: 'lb-05',
    dateClotureSoumission: isoInDays(-1), estLocation: false,
    lignes: [
      { matiereCode: 'MI-001', quantiteDemandee: 12, prixUnitaireEstime: 750_000, specifications: 'Core i7, 16 Go RAM, SSD 512 Go, Windows 11 Pro' },
      { matiereCode: 'MI-003', quantiteDemandee: 12, prixUnitaireEstime: 160_000, specifications: 'Autonomie ≥ 15 min' },
    ],
  });
  avancer(d3, 'verifie', 'publie', 13);
  offre(10, d3, 'f-02', 'rib-02', [0.95, 1.0], 21, 'Garantie constructeur 2 ans');
  offre(9,  d3, 'f-01', 'rib-01', [1.05, 0.9], 30);
  offre(8,  d3, 'f-04', 'rib-05', [1.48, 1.2], 14, 'Livraison express');
  avancer(d3, 'cloture', 'cloture', 2);

  // ── 4. ATTRIBUEE — projet de lettre-commande à transmettre au CF ──
  const d4 = creer(20, {
    objet: 'Entretien et pneumatiques du parc automobile',
    description: 'Révision des véhicules de mission et remplacement des pneumatiques.',
    structureEmettrice: STRUCTURES[1], ligneBudgetaireId: 'lb-04',
    dateClotureSoumission: isoInDays(-10), estLocation: false,
    lignes: [
      { matiereCode: 'EV-001', quantiteDemandee: 20, prixUnitaireEstime: 65_000,  specifications: 'Huile 5W40 synthétique' },
      { matiereCode: 'EV-002', quantiteDemandee: 8,  prixUnitaireEstime: 520_000, specifications: 'Pneus tout-terrain 265/70 R16' },
    ],
  });
  avancer(d4, 'verifie', 'publie', 19);
  offre(16, d4, 'f-03', 'rib-04', 0.98, 15);
  offre(15, d4, 'f-04', 'rib-05', 1.1, 20);
  avancer(d4, 'cloture', 'attribue', 12);

  // ── 5. CONTROLE_PREALABLE_CF — BCA carburant au CF ──
  const d5 = creer(18, {
    objet: 'Bons de carburant — missions de contrôle',
    description: 'Dotation en carburant des véhicules affectés aux missions de contrôle budgétaire.',
    structureEmettrice: STRUCTURES[4], ligneBudgetaireId: 'lb-03',
    dateClotureSoumission: isoInDays(-8), estLocation: false,
    lignes: [
      { matiereCode: 'CA-001', quantiteDemandee: 2_500, prixUnitaireEstime: 840, specifications: 'Bons valeur 10 000 FCFA' },
      { matiereCode: 'CA-002', quantiteDemandee: 1_500, prixUnitaireEstime: 828, specifications: '' },
    ],
  });
  avancer(d5, 'verifie', 'publie', 17);
  offre(14, d5, 'f-04', 'rib-05', 1.0, 3);
  avancer(d5, 'cloture', 'transmis', 10);

  // ── 6. VISE_CF — mobilier, en attente de signature ordonnateur ──
  const d6 = creer(25, {
    objet: 'Mobilier de bureau — Cabinet du DGB',
    description: 'Équipement des nouveaux bureaux du cabinet.',
    structureEmettrice: STRUCTURES[0], ligneBudgetaireId: 'lb-06',
    dateClotureSoumission: isoInDays(-15), estLocation: false,
    lignes: [
      { matiereCode: 'MO-001', quantiteDemandee: 3, prixUnitaireEstime: 450_000, specifications: 'Bois massif, finition acajou' },
      { matiereCode: 'MO-002', quantiteDemandee: 3, prixUnitaireEstime: 180_000, specifications: 'Cuir, accoudoirs réglables' },
      { matiereCode: 'MO-003', quantiteDemandee: 4, prixUnitaireEstime: 145_000, specifications: '' },
    ],
  });
  avancer(d6, 'verifie', 'publie', 24);
  offre(20, d6, 'f-05', 'rib-06', 0.96, 30);
  offre(19, d6, 'f-01', 'rib-01', 1.12, 45);
  avancer(d6, 'cloture', 'vise', 16);

  // ── 7. EN_COURS_LIVRAISON — livraison faite, PV attendu (comptable matières) ──
  const d7 = creer(35, {
    objet: 'Peinture et maintenance climatisation — bâtiment B',
    description: 'Travaux d\'entretien courant du bâtiment administratif B.',
    structureEmettrice: STRUCTURES[1], ligneBudgetaireId: 'lb-08',
    dateClotureSoumission: isoInDays(-25), estLocation: false,
    lignes: [
      { matiereCode: 'EB-001', quantiteDemandee: 40, prixUnitaireEstime: 38_000, specifications: 'Peinture acrylique lessivable, blanc cassé' },
      { matiereCode: 'EB-002', quantiteDemandee: 24, prixUnitaireEstime: 35_000, specifications: 'Nettoyage filtres + recharge gaz' },
    ],
  });
  avancer(d7, 'verifie', 'publie', 34);
  offre(30, d7, 'f-01', 'rib-01', 0.95, 20);
  avancer(d7, 'cloture', 'livre', 26);

  // ── 8. RECEPTIONNE_MATIERE + demande de paiement — à liquider ──
  const d8 = creer(45, {
    objet: 'Imprimantes réseau pour la DPB',
    description: 'Acquisition d\'imprimantes laser réseau pour les bureaux d\'études.',
    structureEmettrice: STRUCTURES[3], ligneBudgetaireId: 'lb-05',
    dateClotureSoumission: isoInDays(-35), estLocation: false,
    lignes: [
      { matiereCode: 'MI-002', quantiteDemandee: 6, prixUnitaireEstime: 420_000, specifications: 'Recto-verso, 40 ppm, réseau Ethernet' },
    ],
  });
  avancer(d8, 'verifie', 'publie', 44);
  offre(40, d8, 'f-02', 'rib-02', 0.93, 15);
  offre(39, d8, 'f-04', 'rib-05', 1.02, 10);
  avancer(d8, 'cloture', 'demande', 36);

  // ── 9. FACTURE_LIQUIDEE — ordonnancement transmis, visa CF attendu ──
  const d9 = creer(60, {
    objet: 'Documentation — séminaire de préparation budgétaire',
    description: 'Papier et petit matériel pour le séminaire de cadrage budgétaire 2027.',
    structureEmettrice: STRUCTURES[3], ligneBudgetaireId: 'lb-01',
    dateClotureSoumission: isoInDays(-50), estLocation: false,
    lignes: [
      { matiereCode: 'FB-001', quantiteDemandee: 200, prixUnitaireEstime: 3_500, specifications: 'Documents du séminaire' },
      { matiereCode: 'FB-004', quantiteDemandee: 20,  prixUnitaireEstime: 7_500, specifications: '' },
    ],
  });
  avancer(d9, 'verifie', 'publie', 59);
  offre(55, d9, 'f-01', 'rib-01', 1.0, 7);
  avancer(d9, 'cloture', 'ordo_cf', 50);

  // ── 10. ORDONNANCE_TRANSMIS_TRESOR — chez le Comptable Public ──
  const d10 = creer(75, {
    objet: 'Clés USB et toners — Direction du Contrôle Budgétaire',
    description: 'Consommables pour la campagne de contrôle.',
    structureEmettrice: STRUCTURES[4], ligneBudgetaireId: 'lb-02',
    dateClotureSoumission: isoInDays(-65), estLocation: false,
    lignes: [
      { matiereCode: 'CI-001', quantiteDemandee: 20, prixUnitaireEstime: 45_000, specifications: '' },
      { matiereCode: 'CI-002', quantiteDemandee: 50, prixUnitaireEstime: 8_000,  specifications: '' },
    ],
  });
  avancer(d10, 'verifie', 'publie', 74);
  offre(70, d10, 'f-02', 'rib-02', 0.99, 10);
  avancer(d10, 'cloture', 'tresor', 66);

  // ── 11. PAYE_SOLDE — dossier soldé ──
  const d11 = creer(110, {
    objet: 'Location de bureaux — Délégation régionale de l\'Ouest',
    description: 'Prise à bail de locaux pour la délégation régionale du budget à Bafoussam.',
    structureEmettrice: STRUCTURES[1], ligneBudgetaireId: 'lb-07',
    dateClotureSoumission: isoInDays(-100), estLocation: true,
    lignes: [
      { matiereCode: 'LO-001', quantiteDemandee: 250, prixUnitaireEstime: 6_500, specifications: '250 m², 8 bureaux, parking' },
    ],
  });
  avancer(d11, 'verifie', 'publie', 109);
  offre(105, d11, 'f-06', 'rib-07', 1.0, 15);
  avancer(d11, 'cloture', 'paye', 100);

  // ── 12. SANS_SUITE_ANNULE — infructueux ──
  const d12 = creer(40, {
    objet: 'Acquisition d\'un véhicule pick-up 4x4',
    description: 'Véhicule de liaison pour les missions de terrain.',
    structureEmettrice: STRUCTURES[1], ligneBudgetaireId: 'lb-04',
    dateClotureSoumission: isoInDays(-30), estLocation: false,
    lignes: [
      { matiereCode: 'EV-002', quantiteDemandee: 1, prixUnitaireEstime: 520_000, specifications: 'Imputation à revoir' },
    ],
  });
  avancer(d12, 'verifie', 'publie', 39);
  step(29, () => { s = W.cloturerSoumissions(s, d12); });
  step(28, () => { s = W.declarerSansSuite(s, d12, 'Aucune offre reçue à la date de clôture.'); });

  W.setClock(null);
  return s;
}
