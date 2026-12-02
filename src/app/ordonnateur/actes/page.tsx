'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/actes/page.tsx
// ROUTE    : /ordonnateur/actes
// RÔLE     : Actes juridiques du périmètre (UC04 / UC05).
// API      : GET /api/v1/actes?statut=&page=&size=&sort=
// ============================================================

import React from 'react';
import AppShell from '@/components/gbe/AppShell';
import ActesListe from '@/components/gbe/ActesListe';
import { useSession } from '@/lib/gbe/session';
import { APP_ROUTES } from '@/constants/auth';
import { Icon } from '@/components/depense/icons';
import { Btn } from '@/components/depense/ui';

export default function OrdonnateurActesPage() {
  const session = useSession('ORDONNATEUR');
  return (
    <AppShell espace="ORDONNATEUR" session={session} active="actes"
      title="Actes juridiques"
      subtitle="Projets d'actes, soumission au contrôle du CF, signature et notification au fournisseur"
      notifHref={APP_ROUTES.ORD_NOTIFICATIONS}
      actions={<Btn variant="ghost" icon={<Icon.Clipboard size={15} />} href={APP_ROUTES.ORD_BESOINS}>Besoins attribués</Btn>}>
      <ActesListe enabled={!!session} titre="Mes actes juridiques" lienDetail={APP_ROUTES.ORD_ACTE_DETAIL}
        vide={{ titre: 'Aucun acte juridique', texte: 'Un acte se prépare depuis un besoin attribué (onglet « Expressions de besoin »).' }}
        kpis={c => [
          { label: 'Projets à soumettre', value: c.PROJET ?? '—',              color: '#8E9BAA', icon: <Icon.Edit size={20} />,  description: 'À compléter et envoyer au CF' },
          { label: 'Au contrôle du CF',   value: c.SOUMIS_CONTROLE ?? '—',     color: '#D97706', icon: <Icon.Clock size={20} />, description: 'En attente de visa' },
          { label: 'Visés — à signer',    value: c.VISE_CF ?? '—',             color: '#007A3D', icon: <Icon.Pen size={20} />,   description: 'Signature et notification' },
          { label: 'Notifiés',            value: c.NOTIFIE_PRESTATAIRE ?? '—', color: '#0D2B55', icon: <Icon.Send size={20} />,  description: 'Engagements constitués' },
        ]} />
    </AppShell>
  );
}
