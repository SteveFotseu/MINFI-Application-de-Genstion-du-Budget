'use client';

// ============================================================
// FICHIER  : src/app/comptable-public/dashboard/page.tsx
// ROUTE    : /comptable-public/dashboard
// RÔLE     : Tableau de bord du Comptable Public (Trésor).
//            N'affecte pas l'ancien /comptable/dashboard.
// ============================================================

import { ActeurDashboard } from '@/components/depense/pages';
import { Icon } from '@/components/depense/icons';
import { fcfa } from '@/lib/depense/format';

export default function ComptablePublicDashboardPage() {
  return (
    <ActeurDashboard
      acteur="COMPTABLE_PUBLIC"
      kpis={s => {
        const ds = s.dossiers;
        const attente = ds.filter(d => d.statut === 'ORDONNANCE_TRANSMIS_TRESOR');
        const payes = ds.filter(d => d.statut === 'PAYE_SOLDE');
        return [
          { label: 'Mandats reçus', value: attente.filter(d => !d.priseEnCharge).length, color: '#D97706', icon: <Icon.Inbox size={20} />, description: 'À prendre en charge' },
          { label: 'À payer', value: attente.filter(d => d.priseEnCharge).length, color: '#0F766E', icon: <Icon.Clock size={20} />, description: 'Pris en charge, virement à exécuter' },
          { label: 'Paiements effectués', value: payes.length, color: '#007A3D', icon: <Icon.Check size={20} />, description: 'Virements exécutés' },
          { label: 'Montant décaissé', value: fcfa(payes.reduce((t, d) => t + (d.paiement?.montant ?? 0), 0)), color: '#0D2B55', icon: <Icon.Bank size={20} />, description: 'Total des virements' },
        ];
      }}
      liens={[
        { label: 'Mandats à traiter', description: 'Prendre en charge les mandats et exécuter les virements.', href: '/comptable-public/mandats', icon: <Icon.Inbox size={20} />, color: '#0F766E' },
        { label: 'Paiements effectués', description: 'Historique des virements bancaires exécutés.', href: '/comptable-public/paiements', icon: <Icon.Check size={20} />, color: '#007A3D' },
      ]}
    />
  );
}
