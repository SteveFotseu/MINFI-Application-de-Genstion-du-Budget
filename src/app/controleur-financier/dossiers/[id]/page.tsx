'use client';

// ============================================================
// FICHIER  : src/app/controleur-financier/dossiers/[id]/page.tsx
// ROUTE    : /controleur-financier/dossiers/:id
// RÔLE     : Dossier vu par le Contrôleur Financier : quitus,
//            réservation, visa / rejet de l'acte, visa de
//            l'ordonnancement, transmission au Trésor.
// ============================================================

import { DossierPage } from '@/components/depense/pages';

export default function CFDossierPage() {
  return <DossierPage acteur="CONTROLEUR_FINANCIER" back={{ href: '/controleur-financier/ordonnancements', label: 'Retour aux ordonnancements' }} />;
}
