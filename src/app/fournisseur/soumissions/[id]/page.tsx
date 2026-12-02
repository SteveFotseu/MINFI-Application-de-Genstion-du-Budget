'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/soumissions/[id]/page.tsx
// ROUTE    : /fournisseur/soumissions/{id}
// RÔLE     : Détail d'une offre (lignes, récépissé, statut)
//            et modification tant que la date limite n'est
//            pas atteinte (PUT /soumissions/{id}).
// ============================================================

import React, { useCallback, useState } from 'react';
import { useParams } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import OffreForm, { RecepisseModal } from '@/components/gbe/OffreForm';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { STATUT_SOUMISSION } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, InfoGrid, Alert, Btn, Loading } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { StatusPill, useApi, LoadError, LignesPrixTable, MontantsRecap, RibText, Echeance } from '@/components/gbe/widgets';
import { dateHeure } from '@/lib/depense/format';
import type { Soumission } from '@/types/gbe';
import { estEchu } from '@/lib/gbe/temps';

export default function MaSoumissionPage() {
  const { id } = useParams<{ id: string }>();
  const session = useSession('FOURNISSEUR');
  const [edition, setEdition] = useState(false);
  const [recu, setRecu] = useState<Soumission | null>(null);

  const loader = useCallback(() => api.get<Soumission>(DEPENSE_ENDPOINTS.SOUMISSION(id)), [id]);
  const { data: s, loading, error, reload, setData } = useApi(session ? loader : null, [session, loader]);

  const ouvert = !!s?.dateClotureSoumission && !estEchu(s.dateClotureSoumission);
  const modifiable = !!s && ouvert && s.statut === 'DEPOSEE';

  return (
    <AppShell espace="FOURNISSEUR" session={session} active="soumissions"
      title={s ? `Offre ${s.numero}` : 'Mon offre'}
      subtitle={s ? `${s.besoinReference} — ${s.besoinObjet}` : undefined}
      back={{ href: APP_ROUTES.FRS_SOUMISSIONS, label: 'Retour à mes soumissions' }}
      notifHref={APP_ROUTES.FRS_NOTIFICATIONS}
      actions={s && <StatusPill s={STATUT_SOUMISSION[s.statut]} />}>

      {loading && !s ? <Loading /> : error ? <Card><LoadError message={error} onRetry={reload} /></Card> : s && (
        edition ? (
          <OffreForm besoinId={s.besoinId} existante={s}
            lignes={(s.lignes ?? []).map(l => ({ ligneBesoinId: l.ligneBesoinId, numeroOrdre: l.numeroOrdre, matiereLibelle: l.matiereLibelle, matiereReference: l.matiereReference, quantite: l.quantiteDemandee }))}
            onCancel={() => setEdition(false)}
            onSaved={r => { setData(r); setEdition(false); setRecu(r); }} />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 20, alignItems: 'start' }} className="dossier-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
              {s.statut === 'RETENUE' && <Alert type="success" title="Félicitations, votre offre a été retenue">Le bon de commande vous sera notifié après le visa du Contrôleur financier et la signature de l&apos;ordonnateur. Il apparaîtra dans « Mes bons de commande ».</Alert>}
              {s.statut === 'NON_RETENUE' && <Alert type="warning" title="Offre non retenue">L&apos;administration a attribué ce besoin à une autre offre. Merci pour votre participation.</Alert>}
              <Card>
                <CardHeader title="Détail de l'offre" accent="#0E7490" />
                <div style={{ padding: 24 }}>
                  <InfoGrid items={[
                    { label: 'Déposée le', value: dateHeure(s.dateSoumission) },
                    { label: 'Dernière modification', value: dateHeure(s.dateDerniereModification) },
                    { label: 'Date limite du besoin', value: ouvert ? <Echeance iso={s.dateClotureSoumission} /> : dateHeure(s.dateClotureSoumission) },
                    { label: 'Délai proposé', value: `${s.delaiProposeJours} jours` },
                    { label: 'RIB de paiement', value: <RibText rib={s.rib} /> },
                    ...(s.dateDecision ? [{ label: 'Décision le', value: dateHeure(s.dateDecision) }] : []),
                  ]} />
                </div>
                <LignesPrixTable lignes={s.lignes ?? []} totalHT={s.montantProposeHT} />
              </Card>
            </div>

            <div style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Card>
                <CardHeader title="Montants" accent={C.navy} />
                <div style={{ padding: 18 }}>
                  <MontantsRecap ht={s.montantProposeHT} tauxTva={s.tauxTva} tva={s.montantTva} ttc={s.montantProposeTTC} tauxIr={s.tauxIr} ir={s.montantIr} net={s.montantNetAPayer} />
                </div>
              </Card>
              <Card>
                <CardHeader title="Actions" accent={C.amber} />
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {modifiable
                    ? <Btn full variant="primary" icon={<Icon.Edit />} onClick={() => setEdition(true)}>Modifier mon offre</Btn>
                    : <p style={{ fontSize: '.78rem', color: C.muted }}>{ouvert ? 'Offre en cours d\'examen.' : 'La date limite est passée : l\'offre ne peut plus être modifiée.'}</p>}
                  <Btn full variant="ghost" icon={<Icon.File />} onClick={() => setRecu(s)}>Afficher le récépissé</Btn>
                </div>
              </Card>
            </div>
          </div>
        )
      )}
      {recu && <RecepisseModal s={recu} onClose={() => setRecu(null)} />}
    </AppShell>
  );
}
