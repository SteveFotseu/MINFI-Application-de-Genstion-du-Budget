'use client';

// ============================================================
// FICHIER  : src/app/besoins-ouverts/page.tsx
// ROUTE    : /besoins-ouverts   (public, sans compte)
// RÔLE     : Portail des besoins publiés et ouverts aux
//            soumissions (UC02).
// API      : GET /api/v1/public/besoins
// ============================================================

import React from 'react';
import PublicShell from '@/components/gbe/PublicShell';
import BesoinsOuvertsListe from '@/components/gbe/BesoinsOuvertsListe';
import { APP_ROUTES } from '@/constants/auth';

export default function PortailBesoinsPage() {
  return (
    <PublicShell title="Besoins ouverts aux soumissions"
      subtitle="Consultez les besoins publiés par les administrations de l'État. Pour déposer une offre, connectez-vous à votre espace fournisseur.">
      <BesoinsOuvertsListe lienDetail={APP_ROUTES.PUBLIC_BESOIN} cta="Consulter le besoin" />
    </PublicShell>
  );
}
