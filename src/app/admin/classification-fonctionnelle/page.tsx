'use client';

// ============================================================
// FICHIER  : src/app/admin/classification-fonctionnelle/page.tsx
// ROUTE    : /admin/classification-fonctionnelle
// RÔLE     : Classification fonctionnelle par exercice (CRUD).
// API      : GET /referentiel/classes-fonctionnelles[/{id}]
//            GET /referentiel/exercice/{id}/classes-fonctionnelles
//            POST/PUT/DELETE /admin/classes-fonctionnelles
// ============================================================

import React, { useCallback, useState } from 'react';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { REFERENTIEL_ENDPOINTS, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { ref, exerciceParDefaut, viderCacheReferentiel } from '@/lib/gbe/referentiel';
import { libelleExercice } from '@/lib/creditHelpers';
import { C, Card, CardHeader, Btn, Field, TextInput, Select, Alert, th, td, Loading, EmptyState, IconBtn, Modal, useToast } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, SearchBox, useConfirm } from '@/components/gbe/widgets';
import type { ClasseFonctionnelle, Exercice } from '@/types/gbe';

export default function ClassificationFonctionnellePage() {
  const session = useSession('ADMIN');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();
  const [q, setQ] = useState('');
  const [exerciceId, setExerciceId] = useState('');
  const [edition, setEdition] = useState<ClasseFonctionnelle | 'new' | null>(null);

  const exLoader = useCallback(() => ref.exercices(), []);
  const { data: exercices, error: exErr, reload: reloadEx } = useApi(session ? exLoader : null, [session, exLoader]);
  const loader = useCallback(() => api.get<ClasseFonctionnelle[]>(exerciceId ? REFERENTIEL_ENDPOINTS.CLASSES_BY_EXERCICE(exerciceId) : REFERENTIEL_ENDPOINTS.CLASSES), [exerciceId]);
  const { data, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  const s = q.trim().toLowerCase();
  const rows = (data ?? []).filter(c => !s || c.code.toLowerCase().includes(s) || c.libelleFr.toLowerCase().includes(s));

  const modifier = async (id: string) => {
    try { setEdition(await api.get<ClasseFonctionnelle>(REFERENTIEL_ENDPOINTS.CLASSE(id))); }
    catch (e) { show(errMsg(e), 'error'); }
  };
  const supprimer = (c: ClasseFonctionnelle) => ask({
    title: 'Supprimer cette classe ?', confirm: 'Supprimer', variant: 'danger',
    texte: <>« {c.code} - {c.libelleFr} » sera retirée de la classification fonctionnelle.</>,
    onConfirm: async () => { await api.delete(ADMIN_DEPENSE_ENDPOINTS.CLASSE(c.id)); viderCacheReferentiel(); show('Classe supprimée.'); reload(); },
  });

  return (
    <AdminShell session={session} active="classes" title="Classification fonctionnelle" subtitle="Classes fonctionnelles de la dépense, par exercice">
      {exErr && <Card style={{ marginBottom: 20 }}><LoadError message={exErr} onRetry={reloadEx} /></Card>}
      <Card>
        <CardHeader title="Classes fonctionnelles" accent="#0E7490" subtitle={data ? `${data.length} classe(s)` : undefined}
          right={<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <Select value={exerciceId} onChange={e => setExerciceId(e.target.value)} style={{ width: 190 }} aria-label="Exercice">
              <option value="">Tous les exercices</option>
              {(exercices ?? []).map(ex => <option key={ex.id} value={ex.id}>{libelleExercice(ex)}{!ex.actif ? ' (clôturé)' : ''}</option>)}
            </Select>
            <SearchBox value={q} onChange={setQ} placeholder="Code ou libellé…" width={220} />
            <Btn variant="success" icon={<Icon.Plus size={14} />} disabled={!exercices?.length} onClick={() => setEdition('new')}>Ajouter</Btn>
          </div>} />
        {loading && !data ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
          <EmptyState title={s ? 'Aucune classe trouvée' : 'Aucune classe fonctionnelle'} text={s ? undefined : 'Le back-end ne renvoie aucune classe pour cette sélection.'} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['Code', 'Libellé', 'Exercice', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(c => (
                  <tr key={c.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                    <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, width: 120 }}>{c.code}</td>
                    <td style={td}><p style={{ fontWeight: 600, color: C.navy }}>{c.libelleFr}</p>{c.libelleEn && <p style={{ fontSize: '.72rem', color: C.muted }}>{c.libelleEn}</p>}</td>
                    <td style={{ ...td, fontSize: '.8rem' }}>{libelleExercice(exercices?.find(x => x.id === c.exerciceId) ?? { codeExercice: c.codeExercice })}</td>
                    <td style={{ ...td, width: 90 }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <IconBtn title="Modifier" onClick={() => modifier(c.id)}><Icon.Edit size={13} /></IconBtn>
                        <IconBtn title="Supprimer" color={C.red} onClick={() => supprimer(c)}><Icon.Trash size={13} /></IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {edition && exercices && <ClasseModal c={edition === 'new' ? null : edition} exercices={exercices} exerciceId={exerciceId} onClose={() => setEdition(null)}
        onSaved={msg => { setEdition(null); viderCacheReferentiel(); show(msg); reload(); }} />}
      {confirmNode}
      {toast}
    </AdminShell>
  );
}

function ClasseModal({ c, exercices, exerciceId, onClose, onSaved }: { c: ClasseFonctionnelle | null; exercices: Exercice[]; exerciceId: string; onClose: () => void; onSaved: (msg: string) => void }) {
  const [code, setCode] = useState(c?.code ?? '');
  const [fr, setFr] = useState(c?.libelleFr ?? '');
  const [en, setEn] = useState(c?.libelleEn ?? '');
  const [ex, setEx] = useState(c?.exerciceId ?? (exerciceId || exerciceParDefaut(exercices)?.id || ''));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function save() {
    if (!code.trim() || !fr.trim() || !ex) { setErr('Le code, le libellé français et l\'exercice sont obligatoires.'); return; }
    setBusy(true); setErr('');
    try {
      const body = { code: code.trim(), libelleFr: fr.trim(), libelleEn: en.trim() || undefined, exerciceId: ex };
      if (c) await api.put(ADMIN_DEPENSE_ENDPOINTS.CLASSE(c.id), body);
      else await api.post(ADMIN_DEPENSE_ENDPOINTS.CLASSES, body);
      onSaved(c ? 'Classe modifiée.' : 'Classe créée.');
    } catch (e) { setErr(errMsg(e)); setBusy(false); }
  }
  return (
    <Modal title={c ? 'Modifier la classe' : 'Nouvelle classe fonctionnelle'} onClose={onClose} width={560} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Field label="Code" required hint="Unique dans l'exercice"><TextInput value={code} onChange={e => setCode(e.target.value)} maxLength={10} style={{ fontFamily: 'monospace' }} placeholder="0112" /></Field>
          <Field label="Exercice" required><Select value={ex} onChange={e => setEx(e.target.value)}>{exercices.map(x => <option key={x.id} value={x.id}>{libelleExercice(x)}</option>)}</Select></Field>
        </div>
        <Field label="Libellé (français)" required><TextInput value={fr} onChange={e => setFr(e.target.value)} /></Field>
        <Field label="Libellé (anglais)" hint="Facultatif"><TextInput value={en} onChange={e => setEn(e.target.value)} /></Field>
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
