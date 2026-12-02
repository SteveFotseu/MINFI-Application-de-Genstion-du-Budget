'use client';

// ============================================================
// FICHIER  : src/components/gbe/NotificationsVue.tsx
// RÔLE     : Boîte de notifications de l'utilisateur connecté
//            (acte notifié / annulé, décision du CF).
// API      : GET   /notifications?nonLues=&page=
//            PATCH /notifications/{id}/lue
//            PATCH /notifications/lues
// ============================================================

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { NOTIFICATION_ENDPOINTS } from '@/constants/auth';
import { TYPE_NOTIFICATION } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, Btn, EmptyState, Loading } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, Pagination, FilterChips } from './widgets';
import { dateHeure } from '@/lib/depense/format';
import type { Notification, Page } from '@/types/gbe';

export default function NotificationsVue({ enabled, lienActe, notify }: {
  enabled: boolean;
  /** Lien vers l'acte concerné (objetType = ACTE) */
  lienActe: (id: string) => string;
  notify: (m: string, t?: 'success' | 'error') => void;
}) {
  const router = useRouter();
  const [filtre, setFiltre] = useState<'' | 'NON_LUES'>('');
  const [page, setPage] = useState(0);

  const loader = useCallback(
    () => api.get<Page<Notification>>(NOTIFICATION_ENDPOINTS.LISTE({ nonLues: filtre === 'NON_LUES' ? true : undefined, page, size: 15 })),
    [filtre, page],
  );
  const { data, loading, error, reload, setData } = useApi(enabled ? loader : null, [enabled, loader]);

  const marquer = async (n: Notification) => {
    if (n.lue) return;
    try {
      await api.patch(NOTIFICATION_ENDPOINTS.MARQUER_LUE(n.id));
      setData(d => d ? { ...d, content: d.content.map(x => x.id === n.id ? { ...x, lue: true, dateLecture: new Date().toISOString() } : x) } : d);
    } catch { /* sans gravité */ }
  };

  const toutLire = async () => {
    try { await api.patch(NOTIFICATION_ENDPOINTS.TOUTES_LUES); notify('Toutes les notifications sont marquées comme lues.'); reload(); }
    catch (e) { notify(e instanceof Error ? e.message : 'Erreur.', 'error'); }
  };

  const ouvrir = async (n: Notification) => {
    await marquer(n);
    if (n.objetId && (!n.objetType || n.objetType.toUpperCase().includes('ACTE'))) router.push(lienActe(n.objetId));
  };

  const nonLues = data?.content.filter(n => !n.lue).length ?? 0;

  return (
    <Card>
      <CardHeader title="Mes notifications" accent={C.red}
        subtitle="Décisions du Contrôleur financier, actes notifiés ou annulés"
        right={<Btn small variant="outline" icon={<Icon.Check size={13} />} onClick={toutLire} disabled={!data || data.content.length === 0}>Tout marquer comme lu</Btn>} />
      <div style={{ padding: '14px 24px', borderBottom: `1px solid ${C.border}` }}>
        <FilterChips<'NON_LUES'> value={filtre} onChange={k => { setFiltre(k); setPage(0); }}
          options={[{ key: '', label: 'Toutes' }, { key: 'NON_LUES', label: 'Non lues', color: C.red }]} />
      </div>
      {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : !data || data.content.length === 0 ? (
        <EmptyState title={filtre ? 'Aucune notification non lue' : 'Aucune notification'} text="Vous serez averti ici des événements qui concernent vos dossiers." />
      ) : (
        <>
          <div>
            {data.content.map(n => {
              const t = TYPE_NOTIFICATION[n.type] ?? { label: n.type, color: C.navy };
              return (
                <div key={n.id} onClick={() => ouvrir(n)}
                  style={{ display: 'flex', gap: 14, padding: '16px 24px', borderBottom: '1px solid #F0F2F5', cursor: 'pointer', background: n.lue ? '#fff' : '#F8FAFF', transition: 'background .15s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#F3F6FB'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = n.lue ? '#fff' : '#F8FAFF'; }}>
                  <span style={{ width: 38, height: 38, borderRadius: 10, background: `${t.color}15`, color: t.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {n.type === 'ACTE_ANNULE' ? <Icon.X size={18} /> : n.type === 'DECISION_CF' ? <Icon.Stamp size={18} /> : <Icon.File size={18} />}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <p style={{ fontWeight: n.lue ? 600 : 700, color: C.navy, fontSize: '.88rem' }}>{n.titre}</p>
                      <span style={{ fontSize: '.66rem', fontWeight: 700, color: t.color, background: `${t.color}12`, border: `1px solid ${t.color}30`, padding: '1px 7px', borderRadius: 999 }}>{t.label}</span>
                      {!n.lue && <span style={{ width: 8, height: 8, borderRadius: '50%', background: C.red }} title="Non lue" />}
                    </div>
                    <p style={{ fontSize: '.82rem', color: C.sub, marginTop: 3, lineHeight: 1.5 }}>{n.message}</p>
                    <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 4 }}>{dateHeure(n.dateCreation)}{n.lue && n.dateLecture ? ` · lue le ${dateHeure(n.dateLecture)}` : ''}</p>
                  </div>
                  {n.objetId && <span style={{ color: C.muted, alignSelf: 'center' }}><Icon.Arrow size={16} /></span>}
                </div>
              );
            })}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} onChange={setPage} />
          {nonLues > 0 && <p style={{ padding: '10px 24px', fontSize: '.72rem', color: C.muted }}>{nonLues} non lue(s) sur cette page — cliquez sur une notification pour l&apos;ouvrir.</p>}
        </>
      )}
    </Card>
  );
}
