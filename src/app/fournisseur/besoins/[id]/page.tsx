'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/besoins/[id]/page.tsx
// ROUTE    : /fournisseur/besoins/{id}
// RÔLE     : Détail d'un besoin ouvert + dépôt de l'offre (UC03).
// API      : GET /public/besoins/{id} · GET /soumissions
//            POST /soumissions
// ============================================================

import React, { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import OffreForm, { RecepisseModal } from '@/components/gbe/OffreForm';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, InfoGrid, Alert, Btn, Loading } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, LignesBesoinTable, Echeance } from '@/components/gbe/widgets';
import { dateHeure } from '@/lib/depense/format';
import type { BesoinOuvert, Page, Soumission } from '@/types/gbe';

export default function FournisseurBesoinDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const session = useSession('FOURNISSEUR');
  const [saisie, setSaisie] = useState(false);
  const [recu, setRecu] = useState<Soumission | null>(null);

  const loader = useCallback(() => api.get<BesoinOuvert>(DEPENSE_ENDPOINTS.PUBLIC_BESOIN(id), { publique: true }), [id]);
  const { data: b, loading, error, reload } = useApi(session ? loader : null, [session, loader]);
  const offresLoader = useCallback(() => api.get<Page<Soumission>>(DEPENSE_ENDPOINTS.SOUMISSIONS({ size: 200 })), []);
  const { data: mes } = useApi(session ? offresLoader : null, [session, offresLoader]);
  const monOffre = useMemo(() => mes?.content.find(s => s.besoinId === id), [mes, id]);

  const lignes = useMemo(() => (b?.lignes ?? []).map(l => ({
    ligneBesoinId: l.id, numeroOrdre: l.numeroOrdre, matiereLibelle: l.matiereLibelle, matiereReference: l.matiereReference,
    quantite: l.quantiteDemandee, specifications: l.specifications,
  })).sort((x, y) => x.numeroOrdre - y.numeroOrdre), [b]);

  return (
    <AppShell espace="FOURNISSEUR" session={session} active="besoins"
      title={b ? b.objet : 'Besoin ouvert'}
      subtitle={b ? `${b.reference} · ${b.structureEmettrice ?? b.sectionLibelle ?? ''}` : undefined}
      back={{ href: APP_ROUTES.FRS_BESOINS, label: 'Retour aux besoins ouverts' }}
      notifHref={APP_ROUTES.FRS_NOTIFICATIONS}>

      {loading && !b ? <Loading /> : error ? (
        <Card><LoadError message={error.includes('introuvable') ? 'Ce besoin n\'est plus ouvert : il a été clôturé, annulé ou sa date limite est passée.' : error} onRetry={reload} /></Card>
      ) : b && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Card>
            <CardHeader title="Le besoin" accent={C.blue} right={<span style={{ fontSize: '.8rem' }}>Limite : <Echeance iso={b.dateClotureSoumission} /></span>} />
            <div style={{ padding: 24 }}>
              <InfoGrid items={[
                { label: 'Référence', value: b.reference, mono: true },
                { label: 'Structure émettrice', value: b.structureEmettrice ?? '—' },
                { label: 'Au profit de', value: b.beneficiaire ?? b.structureEmettrice ?? '—' },
                { label: 'Section', value: b.sectionLibelle ?? '—' },
                { label: 'Nature économique', value: b.natureEconomiqueCode ? `${b.natureEconomiqueCode} - ${b.natureEconomiqueLibelle}` : '—' },
                { label: 'Publié le', value: dateHeure(b.datePublication) },
              ]} />
            </div>
            <LignesBesoinTable lignes={b.lignes} />
          </Card>

          {monOffre ? (
            <Card padding={20}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <span style={{ width: 42, height: 42, borderRadius: 10, background: '#ECFEFF', color: '#0E7490', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon.Check size={20} /></span>
                  <div>
                    <p style={{ fontWeight: 700, color: C.navy }}>Vous avez déjà déposé l&apos;offre {monOffre.numero}</p>
                    <p style={{ fontSize: '.78rem', color: C.muted }}>Une seule offre par besoin : vous pouvez la modifier jusqu&apos;à la date limite.</p>
                  </div>
                </div>
                <Btn variant="primary" icon={<Icon.Eye />} href={APP_ROUTES.FRS_SOUMISSION(monOffre.id)}>Voir / modifier mon offre</Btn>
              </div>
            </Card>
          ) : !saisie ? (
            <Card padding={24}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', justifyContent: 'space-between' }}>
                <div>
                  <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: C.navy, fontSize: '1.05rem' }}>Intéressé par ce besoin ?</p>
                  <p style={{ fontSize: '.82rem', color: C.sub, marginTop: 4 }}>Chiffrez chaque ligne, indiquez votre délai et votre RIB. Vous recevrez un récépissé horodaté.</p>
                </div>
                <Btn variant="success" icon={<Icon.Send />} onClick={() => setSaisie(true)}>Préparer mon offre</Btn>
              </div>
            </Card>
          ) : (
            <OffreForm besoinId={b.id} lignes={lignes} onCancel={() => setSaisie(false)} onSaved={s => setRecu(s)} />
          )}
          <Alert type="info">Les prix sont saisis <strong>hors taxes</strong>. La TVA et la retenue IR sont calculées automatiquement selon les taux en vigueur.</Alert>
        </div>
      )}
      {recu && <RecepisseModal s={recu} onClose={() => router.push(APP_ROUTES.FRS_SOUMISSION(recu.id))} />}
    </AppShell>
  );
}
