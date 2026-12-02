'use client';

// ============================================================
// FICHIER  : src/components/gbe/OffresComparatif.tsx
// RÔLE     : Offres déposées sur un besoin (vue ordonnateur).
//            GET /besoins/{id}/soumissions        (liste)
//            GET /besoins/{id}/soumissions/{sid}  (détail)
//            PATCH /besoins/{id}/attribuer        (retenir)
//
//   Aide à la décision : classement par montant TTC, repères
//   « moins-disant » et « plus rapide », écart au moins-disant.
//   La décision reste celle de l'ordonnateur / de la commission.
// ============================================================

import React, { useCallback, useState } from 'react';
import { C, Card, CardHeader, Btn, Modal, InfoGrid, Alert, th, td, Pill, Loading } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { api } from '@/lib/api';
import { DEPENSE_ENDPOINTS } from '@/constants/auth';
import { STATUT_SOUMISSION } from '@/lib/gbe/statuts';
import { fcfa, dateHeure } from '@/lib/depense/format';
import { StatusPill, useApi, LoadError, LignesPrixTable, MontantsRecap, RibText, rowHover, useConfirm } from './widgets';
import type { ExpressionBesoin, Page, Soumission } from '@/types/gbe';

interface Props {
  besoin:      ExpressionBesoin;
  /** Autorise le bouton « Retenir » (besoin EN_EVALUATION + permission) */
  peutRetenir: boolean;
  onAttribue:  () => void;
  notify:      (m: string, t?: 'success' | 'error') => void;
}

export default function OffresComparatif({ besoin, peutRetenir, onAttribue, notify }: Props) {
  const loader = useCallback(
    () => api.get<Page<Soumission>>(DEPENSE_ENDPOINTS.BESOIN_OFFRES(besoin.id, { size: 100, sort: 'montantProposeTTC,asc' })),
    [besoin.id],
  );
  const { data, loading, error, reload } = useApi(loader, [loader]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const { ask, node: confirmNode } = useConfirm();

  const offres = data?.content ?? [];
  const minTTC = offres.length ? Math.min(...offres.map(o => o.montantProposeTTC)) : 0;
  const minDelai = offres.length ? Math.min(...offres.map(o => o.delaiProposeJours)) : 0;
  const tri = [...offres].sort((a, b) => a.montantProposeTTC - b.montantProposeTTC);

  const retenir = (o: Soumission) => ask({
    title: 'Retenir cette offre ?',
    texte: (
      <>
        <p>Vous allez attribuer le besoin <strong>{besoin.reference}</strong> à <strong>{o.fournisseurRaisonSociale}</strong> pour <strong>{fcfa(o.montantProposeTTC)} TTC</strong>.</p>
        <p style={{ marginTop: 8 }}>L&apos;attribution est globale et définitive : les autres offres passeront « non retenues » et leurs fournisseurs en seront informés.</p>
      </>
    ),
    confirm: 'Retenir cette offre',
    variant: 'success',
    onConfirm: async () => {
      await api.patch(DEPENSE_ENDPOINTS.BESOIN_ATTRIBUER(besoin.id), { soumissionId: o.id });
      setDetailId(null);
      notify(`Besoin attribué à ${o.fournisseurRaisonSociale}. Vous pouvez maintenant préparer l'acte juridique.`);
      onAttribue();
      reload();
    },
  });

  return (
    <Card>
      <CardHeader
        title={`Offres reçues${data ? ` (${data.totalElements})` : ''}`}
        accent="#7C3AED"
        subtitle={besoin.statut === 'PUBLIEE'
          ? 'Consultation en cours : d\'autres offres peuvent encore arriver jusqu\'à la date limite.'
          : 'Classement indicatif par montant TTC croissant — la décision vous appartient.'}
        right={<Btn small variant="ghost" icon={<Icon.Refresh size={14} />} onClick={reload}>Actualiser</Btn>}
      />
      {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : offres.length === 0 ? (
        <div style={{ padding: '40px 20px', textAlign: 'center', color: C.muted }}>
          <div style={{ color: '#D1D8E0', display: 'flex', justifyContent: 'center', marginBottom: 10 }}><Icon.Inbox size={36} /></div>
          <p style={{ fontWeight: 600, color: C.sub, fontSize: '.9rem' }}>Aucune offre pour le moment</p>
          <p style={{ fontSize: '.8rem', marginTop: 4 }}>Les offres déposées par les fournisseurs apparaîtront ici.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['Rang', 'Fournisseur', 'Montant HT', 'Montant TTC', 'Écart', 'Délai', 'Statut', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {tri.map((o, i) => {
                const ecart = minTTC > 0 ? ((o.montantProposeTTC - minTTC) / minTTC) * 100 : 0;
                const retenue = o.statut === 'RETENUE';
                return (
                  <tr key={o.id} {...rowHover} onClick={() => setDetailId(o.id)}
                    style={{ borderTop: '1px solid #F0F2F5', cursor: 'pointer', background: retenue ? '#F0FDF4' : undefined }}>
                    <td style={{ ...td, width: 56 }}>
                      <span style={{ width: 28, height: 28, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '.78rem', background: i === 0 ? C.green : '#F0F2F5', color: i === 0 ? '#fff' : C.sub }}>{i + 1}</span>
                    </td>
                    <td style={{ ...td, minWidth: 240 }}>
                      <p style={{ fontWeight: 700, color: C.navy }}>{o.fournisseurRaisonSociale}</p>
                      <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 2 }}>{o.numero} · NIU {o.fournisseurNiu} · {dateHeure(o.dateSoumission)}</p>
                      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                        {o.montantProposeTTC === minTTC && <Pill color={C.green}>Moins-disant</Pill>}
                        {o.delaiProposeJours === minDelai && <Pill color={C.blue}>Délai le plus court</Pill>}
                      </div>
                    </td>
                    <td style={{ ...td, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>{fcfa(o.montantProposeHT)}</td>
                    <td style={{ ...td, fontFamily: 'monospace', whiteSpace: 'nowrap', fontWeight: 700, color: C.navy }}>{fcfa(o.montantProposeTTC)}</td>
                    <td style={{ ...td, whiteSpace: 'nowrap', fontSize: '.8rem', color: ecart === 0 ? C.green : ecart > 25 ? C.red : C.amber, fontWeight: 600 }}>
                      {ecart === 0 ? 'référence' : `+${ecart.toFixed(1)} %`}
                    </td>
                    <td style={{ ...td, whiteSpace: 'nowrap' }}>{o.delaiProposeJours} j</td>
                    <td style={td}><StatusPill s={STATUT_SOUMISSION[o.statut]} small /></td>
                    <td style={{ ...td, whiteSpace: 'nowrap' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <Btn small variant="outline" icon={<Icon.Eye size={13} />} onClick={() => setDetailId(o.id)}>Détail</Btn>
                        {peutRetenir && <Btn small variant="success" icon={<Icon.Check size={13} />} onClick={() => retenir(o)}>Retenir</Btn>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {detailId && <OffreDetailModal besoinId={besoin.id} soumissionId={detailId} onClose={() => setDetailId(null)}
        onRetenir={peutRetenir ? retenir : undefined} />}
      {confirmNode}
    </Card>
  );
}

function OffreDetailModal({ besoinId, soumissionId, onClose, onRetenir }: {
  besoinId: string; soumissionId: string; onClose: () => void; onRetenir?: (o: Soumission) => void;
}) {
  const loader = useCallback(() => api.get<Soumission>(DEPENSE_ENDPOINTS.BESOIN_OFFRE(besoinId, soumissionId)), [besoinId, soumissionId]);
  const { data: o, loading, error } = useApi(loader, [loader]);

  return (
    <Modal title={o ? `Offre ${o.numero}` : 'Détail de l\'offre'} onClose={onClose} width={900} footer={<>
      <Btn variant="ghost" onClick={onClose}>Fermer</Btn>
      {o && onRetenir && <Btn variant="success" icon={<Icon.Check />} onClick={() => onRetenir(o)}>Retenir cette offre</Btn>}
    </>}>
      {loading ? <Loading /> : error ? <Alert type="error">{error}</Alert> : o && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem', color: C.navy }}>{o.fournisseurRaisonSociale}</p>
              <p style={{ fontSize: '.76rem', color: C.muted }}>NIU {o.fournisseurNiu}</p>
            </div>
            <StatusPill s={STATUT_SOUMISSION[o.statut]} />
          </div>
          <InfoGrid items={[
            { label: 'Déposée le', value: dateHeure(o.dateSoumission) },
            { label: 'Dernière modification', value: dateHeure(o.dateDerniereModification) },
            { label: 'Délai proposé', value: `${o.delaiProposeJours} jours` },
            { label: 'RIB de paiement', value: <RibText rib={o.rib} /> },
          ]} />
          <div style={{ border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
            <LignesPrixTable lignes={o.lignes ?? []} totalHT={o.montantProposeHT} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
            <MontantsRecap ht={o.montantProposeHT} tauxTva={o.tauxTva} tva={o.montantTva} ttc={o.montantProposeTTC} tauxIr={o.tauxIr} ir={o.montantIr} net={o.montantNetAPayer} />
            {o.empreinte && (
              <div style={{ padding: 14, borderRadius: 10, background: C.light, border: `1px solid ${C.border}` }}>
                <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}><Icon.Lock size={12} /> Récépissé — empreinte SHA-256</p>
                <p style={{ fontFamily: 'monospace', fontSize: '.7rem', color: C.sub, wordBreak: 'break-all', lineHeight: 1.5 }}>{o.empreinte}</p>
                <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 6 }}>Garantit que l&apos;offre n&apos;a pas été altérée depuis son dépôt.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
