'use client';

// ============================================================
// FICHIER  : src/app/admin/types-depense/page.tsx
// ROUTE    : /admin/types-depense
// RÔLE     : Types (procédures) de dépense : 001 Bon de commande,
//            002 Lettre commande, 004 Marché… CRUD complet.
// API      : GET /referentiel/procedures-depense[/{id}]
//            POST/PUT/DELETE /admin/procedures-depense
// ============================================================

import React, { useCallback, useState } from 'react';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { REFERENTIEL_ENDPOINTS, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { viderCacheReferentiel } from '@/lib/gbe/referentiel';
import { TYPE_ACTE } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, Btn, Field, TextInput, Select, Alert, th, td, Loading, EmptyState, IconBtn, Modal, Pill, useToast } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, SearchBox, useConfirm } from '@/components/gbe/widgets';
import type { ProcedureDepense, TypeActe } from '@/types/gbe';

export default function TypesDepensePage() {
  const session = useSession('ADMIN');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();
  const [q, setQ] = useState('');
  const [edition, setEdition] = useState<ProcedureDepense | 'new' | null>(null);

  const loader = useCallback(() => api.get<ProcedureDepense[]>(REFERENTIEL_ENDPOINTS.PROCEDURES()), []);
  const { data, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  const s = q.trim().toLowerCase();
  const rows = (data ?? []).filter(p => !s || p.code.includes(s) || p.libelleFr.toLowerCase().includes(s));

  // Relecture en base avant modification
  const modifier = async (id: string) => {
    try { setEdition(await api.get<ProcedureDepense>(REFERENTIEL_ENDPOINTS.PROCEDURE(id))); }
    catch (e) { show(errMsg(e), 'error'); }
  };
  const supprimer = (p: ProcedureDepense) => ask({
    title: 'Supprimer ce type de dépense ?', confirm: 'Supprimer', variant: 'danger',
    texte: <>« {p.code} - {p.libelleFr} » sera supprimé. S&apos;il est déjà utilisé par un besoin, désactivez-le plutôt.</>,
    onConfirm: async () => { await api.delete(ADMIN_DEPENSE_ENDPOINTS.PROCEDURE(p.id)); viderCacheReferentiel(); show('Type de dépense supprimé.'); reload(); },
  });

  return (
    <AdminShell session={session} active="types-depense" title="Types de dépense" subtitle="Procédures de dépense proposées lors de l'expression d'un besoin">
      <Card>
        <CardHeader title="Types de dépense" accent="#7C3AED" subtitle={data ? `${data.length} type(s)` : undefined}
          right={<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <SearchBox value={q} onChange={setQ} placeholder="Code ou libellé…" width={220} />
            <Btn variant="success" icon={<Icon.Plus size={14} />} onClick={() => setEdition('new')}>Ajouter</Btn>
          </div>} />
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState title={s ? 'Aucun type trouvé' : 'Aucun type de dépense'} text={s ? undefined : 'Ajoutez les procédures : bon de commande, lettre commande, marché…'} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Code', 'Libellé', 'Forme de l\'acte', 'État', 'Choisissable sur un besoin', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(p => (
                  <tr key={p.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                    <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, width: 80 }}>{p.code}</td>
                    <td style={td}><p style={{ fontWeight: 600, color: C.navy }}>{p.libelleFr}</p>{p.libelleEn && <p style={{ fontSize: '.72rem', color: C.muted }}>{p.libelleEn}</p>}</td>
                    <td style={{ ...td, fontSize: '.8rem' }}>{p.typeActe ? TYPE_ACTE[p.typeActe]?.label ?? p.typeActe : <span style={{ color: C.muted }}>Sans acte</span>}</td>
                    <td style={td}><Pill color={p.actif ? C.green : C.muted}>{p.actif ? 'Actif' : 'Inactif'}</Pill></td>
                    <td style={td}><Pill color={p.choisissablePourBesoin ? C.blue : C.muted}>{p.choisissablePourBesoin ? 'Oui' : 'Non'}</Pill></td>
                    <td style={{ ...td, width: 90 }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <IconBtn title="Modifier" onClick={() => modifier(p.id)}><Icon.Edit size={13} /></IconBtn>
                        <IconBtn title="Supprimer" color={C.red} onClick={() => supprimer(p)}><Icon.Trash size={13} /></IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edition && <ProcedureModal p={edition === 'new' ? null : edition} onClose={() => setEdition(null)}
        onSaved={msg => { setEdition(null); viderCacheReferentiel(); show(msg); reload(); }} />}
      {confirmNode}
      {toast}
    </AdminShell>
  );
}

function ProcedureModal({ p, onClose, onSaved }: { p: ProcedureDepense | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [code, setCode] = useState(p?.code ?? '');
  const [fr, setFr] = useState(p?.libelleFr ?? '');
  const [en, setEn] = useState(p?.libelleEn ?? '');
  const [typeActe, setTypeActe] = useState<TypeActe | ''>(p?.typeActe ?? '');
  const [actif, setActif] = useState(p?.actif ?? true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function save() {
    if (!/^\d{3}$/.test(code.trim())) { setErr('Le code compte exactement 3 chiffres (ex. : 002).'); return; }
    if (!fr.trim()) { setErr('Le libellé français est obligatoire.'); return; }
    setBusy(true); setErr('');
    try {
      const body = { code: code.trim(), libelleFr: fr.trim(), libelleEn: en.trim() || undefined, typeActe: typeActe || undefined, actif };
      if (p) await api.put(ADMIN_DEPENSE_ENDPOINTS.PROCEDURE(p.id), body);
      else await api.post(ADMIN_DEPENSE_ENDPOINTS.PROCEDURES, body);
      onSaved(p ? 'Type de dépense modifié.' : 'Type de dépense créé.');
    } catch (e) { setErr(errMsg(e)); setBusy(false); }
  }
  return (
    <Modal title={p ? 'Modifier le type de dépense' : 'Nouveau type de dépense'} onClose={onClose} width={560} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Field label="Code" required hint="3 chiffres, unique"><TextInput value={code} onChange={e => setCode(e.target.value)} maxLength={3} style={{ fontFamily: 'monospace' }} placeholder="002" /></Field>
          <Field label="État"><Select value={actif ? '1' : '0'} onChange={e => setActif(e.target.value === '1')}><option value="1">Actif</option><option value="0">Inactif</option></Select></Field>
        </div>
        <Field label="Libellé (français)" required><TextInput value={fr} onChange={e => setFr(e.target.value)} placeholder="Ex. : LETTRE COMMANDE" /></Field>
        <Field label="Libellé (anglais)" hint="Facultatif"><TextInput value={en} onChange={e => setEn(e.target.value)} /></Field>
        <Field label="Forme de l'acte produite" hint="Sans acte, le type n'est pas choisissable sur un besoin.">
          <Select value={typeActe} onChange={e => setTypeActe(e.target.value as TypeActe | '')}>
            <option value="">— Sans acte —</option>
            {(Object.keys(TYPE_ACTE) as TypeActe[]).map(t => <option key={t} value={t}>{TYPE_ACTE[t].label}</option>)}
          </Select>
        </Field>
        {p && <Alert type="info">Si ce type est déjà utilisé par un besoin, seuls ses libellés et son état peuvent changer.</Alert>}
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
