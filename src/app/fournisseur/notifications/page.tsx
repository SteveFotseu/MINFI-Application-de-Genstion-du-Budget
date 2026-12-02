'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/notifications/page.tsx
// ROUTE    : /fournisseur/notifications
// RÔLE     : Notifications du fournisseur (acte notifié / annulé).
// ============================================================

import React from 'react';
import AppShell from '@/components/gbe/AppShell';
import NotificationsVue from '@/components/gbe/NotificationsVue';
import { useSession } from '@/lib/gbe/session';
import { APP_ROUTES } from '@/constants/auth';
import { useToast } from '@/components/depense/ui';

export default function FournisseurNotificationsPage() {
  const session = useSession('FOURNISSEUR');
  const { show, node } = useToast();
  return (
    <AppShell espace="FOURNISSEUR" session={session} active="notifications"
      title="Notifications" subtitle="Bons de commande notifiés ou annulés">
      <NotificationsVue enabled={!!session} lienActe={APP_ROUTES.FRS_ACTE_DETAIL} notify={show} />
      {node}
    </AppShell>
  );
}
