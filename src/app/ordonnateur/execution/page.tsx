'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/execution/page.tsx
// ROUTE    : /ordonnateur/execution
// RÔLE     : Exécution de la dépense côté Ordonnateur : suivi
//            des livraisons, liquidation et ordonnancement
//            (MODE DÉMONSTRATION — pas encore d'API).
// ============================================================

import { ActeurDashboard } from '@/components/depense/pages';
import { STATUTS_EXECUTION } from '@/components/depense/config';
import { Icon } from '@/components/depense/icons';
import { fcfa } from '@/lib/depense/format';
import { APP_ROUTES } from '@/constants/auth';

export default function OrdonnateurExecutionPage() {
  return (
    <ActeurDashboard
      acteur="ORDONNATEUR"
      kpis={s => {
        const ds = s.dossiers.filter(d => STATUTS_EXECUTION.includes(d.statut));
        const paye = ds.filter(d => d.statut === 'PAYE_SOLDE').reduce((t, d) => t + (d.paiement?.montant ?? 0), 0);
        return [
          { label: 'En cours de livraison', value: ds.filter(d => d.statut === 'EN_COURS_LIVRAISON').length, color: '#1D4ED8', icon: <Icon.Truck size={20} />, description: 'Bons de commande notifiés' },
          { label: 'À liquider',            value: ds.filter(d => d.statut === 'RECEPTIONNE_MATIERE').length, color: '#D97706', icon: <Icon.Wallet size={20} />, description: 'Service fait constaté' },
          { label: 'Au Trésor',             value: ds.filter(d => d.statut === 'ORDONNANCE_TRANSMIS_TRESOR').length, color: '#0F766E', icon: <Icon.Bank size={20} />, description: 'Mandats en paiement' },
          { label: 'Montant payé',          value: fcfa(paye), color: '#007A3D', icon: <Icon.Check size={20} />, description: 'Virements exécutés' },
        ];
      }}
      liens={[
        { label: 'Liquidation & ordonnancement', description: 'Liquider les factures reçues et émettre les ordonnancements.', href: '/ordonnateur/liquidations', icon: <Icon.Wallet size={20} />, color: '#D97706' },
        { label: 'Actes juridiques', description: 'Revenir aux bons de commande (circuit réel : visa, signature, notification).', href: APP_ROUTES.ORD_ACTES, icon: <Icon.File size={20} />, color: '#0D2B55' },
        { label: 'Accueil de la démonstration', description: 'Vue d\'ensemble des dossiers d\'exécution et réinitialisation des données fictives.', href: '/depenses', icon: <Icon.Grid size={20} />, color: '#7C3AED' },
      ]}
    />
  );
}
