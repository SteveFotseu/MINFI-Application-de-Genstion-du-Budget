'use client';

// ============================================================
// FICHIER  : src/app/besoins-ouverts/[id]/page.tsx
// ROUTE    : /besoins-ouverts/{id}   (public, sans compte)
// RÔLE     : Détail d'un besoin ouvert (lignes, échéance).
// API      : GET /api/v1/public/besoins/{id}
// ============================================================

import React, { useCallback } from 'react';
import { useParams } from 'next/navigation';
import PublicShell from '@/components/gbe/PublicShell';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, InfoGrid, Btn, Loading, Alert } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, LignesBesoinTable, Echeance } from '@/components/gbe/widgets';
import { dateHeure } from '@/lib/depense/format';
import type { BesoinOuvert } from '@/types/gbe';

export default function PortailBesoinDetailPage() {
  const { id } = useParams<{ id: string }>();
  const loader = useCallback(() => api.get<BesoinOuvert>(DEPENSE_ENDPOINTS.PUBLIC_BESOIN(id), { publique: true }), [id]);
  const { data: b, loading, error, reload } = useApi(loader, [loader]);

  return (
    <PublicShell title={b ? b.objet : 'Besoin ouvert'} subtitle={b ? `${b.reference} · ${b.structureEmettrice ?? b.sectionLibelle ?? ''}` : undefined}
      back={{ href: APP_ROUTES.PUBLIC_BESOINS, label: 'Tous les besoins ouverts' }}>
      {loading && !b ? <Card><Loading /></Card> : error ? (
        <Card><LoadError message={error.includes('introuvable') ? 'Ce besoin n\'est plus ouvert : clôturé, annulé ou date limite dépassée.' : error} onRetry={reload} /></Card>
      ) : b && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 20, alignItems: 'start' }} className="dossier-grid">
          <Card>
            <CardHeader title="Description du besoin" accent={C.blue} />
            <div style={{ padding: 24 }}>
              <InfoGrid items={[
                { label: 'Référence', value: b.reference, mono: true },
                { label: 'Structure émettrice', value: b.structureEmettrice ?? '—' },
                { label: 'Au profit de', value: b.beneficiaire ?? b.structureEmettrice ?? '—' },
                { label: 'Nature économique', value: b.natureEconomiqueCode ? `${b.natureEconomiqueCode} - ${b.natureEconomiqueLibelle}` : '—' },
                { label: 'Publié le', value: dateHeure(b.datePublication) },
              ]} />
            </div>
            <LignesBesoinTable lignes={b.lignes} />
          </Card>
          <div style={{ position: 'sticky', top: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card padding={20}>
              <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600 }}>Date limite des soumissions</p>
              <p style={{ marginTop: 8, fontSize: '.88rem', color: C.navy, fontWeight: 600 }}><Echeance iso={b.dateClotureSoumission} /></p>
              <div style={{ height: 1, background: C.border, margin: '16px 0' }} />
              <p style={{ fontSize: '.84rem', color: C.sub, lineHeight: 1.55, marginBottom: 14 }}>Vous êtes fournisseur référencé ? Connectez-vous pour chiffrer ce besoin et déposer votre offre.</p>
              <Btn full variant="success" icon={<Icon.Send />} href={`${APP_ROUTES.LOGIN}`}>Se connecter pour soumissionner</Btn>
            </Card>
            <Alert type="info">Pas encore référencé ? Rapprochez-vous de l&apos;administration du MINFI pour la création de votre compte fournisseur.</Alert>
          </div>
        </div>
      )}
    </PublicShell>
  );
}
