'use client';

// ============================================================
// FICHIER  : src/app/comptable-matiere/dashboard/page.tsx
// ROUTE    : /comptable-matiere/dashboard
// RÔLE     : Tableau de bord du Comptable matières : constat
//            des livraisons et PV de réception (démonstration).
// ============================================================

import { ActeurDashboard } from '@/components/depense/pages';
import { Icon } from '@/components/depense/icons';

export default function ComptableMatiereDashboardPage() {
  return (
    <ActeurDashboard
      acteur="COMPTABLE_MATIERE"
      kpis={s => [
        { label: 'Livraisons à constater', value: s.dossiers.filter(d => d.statut === 'EN_COURS_LIVRAISON' && d.livraison?.dateLivraison).length, color: '#D97706', icon: <Icon.Package size={20} />, description: 'PV de réception à dresser' },
        { label: 'Livraisons attendues', value: s.dossiers.filter(d => d.statut === 'EN_COURS_LIVRAISON' && !d.livraison?.dateLivraison).length, color: '#1D4ED8', icon: <Icon.Truck size={20} />, description: 'Commandes notifiées' },
        { label: 'PV de réception', value: s.dossiers.reduce((t, d) => t + d.pvs.filter(p => p.type === 'RECEPTION').length, 0), color: '#007A3D', icon: <Icon.Check size={20} />, description: 'Service fait constaté' },
        { label: 'PV de non-conformité', value: s.dossiers.reduce((t, d) => t + d.pvs.filter(p => p.type === 'NON_CONFORMITE').length, 0), color: '#CE1126', icon: <Icon.X size={20} />, description: 'Reprises demandées' },
      ]}
      liens={[
        { label: 'Prendre en charge les livraisons', description: 'Constater les produits livrés et établir le procès-verbal de réception.', href: '/comptable-matiere/receptions', icon: <Icon.Package size={20} />, color: '#D97706' },
        { label: 'Catalogue des matières', description: 'Consulter le référentiel officiel des matières (biens et services).', href: '/comptable-matiere/matieres', icon: <Icon.List size={20} />, color: '#0D2B55' },
      ]}
    />
  );
}
