'use client';

// ============================================================
// FICHIER  : src/app/controleur-financier/actes/page.tsx
// ROUTE    : /controleur-financier/actes
// RÔLE     : File des actes juridiques soumis au contrôle du CF
//            (UC06) — par défaut ceux « au contrôle ».
// API      : GET /api/v1/actes?statut=SOUMIS_CONTROLE
// ============================================================

import React, { useState } from 'react';
import AppShell from '@/components/gbe/AppShell';
import ActesListe from '@/components/gbe/ActesListe';
import { useSession } from '@/lib/gbe/session';
import { APP_ROUTES } from '@/constants/auth';
import { Icon } from '@/components/depense/icons';

export default function CfActesPage() {
  const session = useSession('CONTROLEUR_FINANCIER');
  const [count, setCount] = useState<number | undefined>();
  return (
    <AppShell espace="CONTROLEUR_FINANCIER" session={session} active="actes" count={count}
      title="Actes à viser"
      subtitle="Contrôle préalable : quitus de classement, réservation des crédits et visa">
      <ActesListe enabled={!!session} statutInitial="SOUMIS_CONTROLE" titre="Actes juridiques du périmètre"
        lienDetail={APP_ROUTES.CF_ACTE_DETAIL} onCount={setCount}
        vide={{ titre: 'Aucun acte en attente de contrôle', texte: 'Les actes soumis par les ordonnateurs de votre périmètre apparaîtront ici.' }}
        kpis={c => [
          { label: 'À contrôler',          value: c.SOUMIS_CONTROLE ?? '—',     color: '#D97706', icon: <Icon.Clock size={20} />, description: 'Décision attendue' },
          { label: 'Visés (à signer)',     value: c.VISE_CF ?? '—',             color: '#007A3D', icon: <Icon.Check size={20} />, description: 'Crédits réservés' },
          { label: 'Notifiés',             value: c.NOTIFIE_PRESTATAIRE ?? '—', color: '#0D2B55', icon: <Icon.Send size={20} />,  description: 'Engagements constitués' },
          { label: 'Annulés',              value: c.ANNULE ?? '—',              color: '#CE1126', icon: <Icon.X size={20} />,     description: 'AE libérées' },
        ]} />
    </AppShell>
  );
}
