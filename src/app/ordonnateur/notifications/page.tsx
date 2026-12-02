'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/notifications/page.tsx
// ROUTE    : /ordonnateur/notifications
// RÔLE     : Notifications de l'ordonnateur (décisions du CF).
// ============================================================

import React from 'react';
import AppShell from '@/components/gbe/AppShell';
import NotificationsVue from '@/components/gbe/NotificationsVue';
import { useSession } from '@/lib/gbe/session';
import { APP_ROUTES } from '@/constants/auth';
import { useToast } from '@/components/depense/ui';

export default function OrdonnateurNotificationsPage() {
  const session = useSession('ORDONNATEUR');
  const { show, node } = useToast();
  return (
    <AppShell espace="ORDONNATEUR" session={session} active="notifications"
      title="Notifications" subtitle="Décisions du Contrôleur financier sur vos actes">
      <NotificationsVue enabled={!!session} lienActe={APP_ROUTES.ORD_ACTE_DETAIL} notify={show} />
      {node}
    </AppShell>
  );
}
