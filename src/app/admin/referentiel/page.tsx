'use client';

// ============================================================
// FICHIER  : src/app/admin/referentiel/page.tsx
// ROUTE    : /admin/referentiel
// RÔLE     : Catalogue des matières (CRUD) et taux de taxes
//            (TVA, IR) appliqués par le serveur aux offres.
// API      : GET /referentiel/matieres · POST/PUT/DELETE /admin/matieres
//            GET /referentiel/taxes · PUT /admin/taxes/{code}
// ============================================================

import React, { useCallback, useState } from 'react';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { REFERENTIEL_ENDPOINTS, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { viderCacheReferentiel } from '@/lib/gbe/referentiel';
import { C, Card, CardHeader, Btn, Field, TextInput, Alert, th, td, Loading, EmptyState, IconBtn, Modal, useToast } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, SearchBox, useConfirm } from '@/components/gbe/widgets';
import { nombre } from '@/lib/depense/format';
import type { Matiere, Taxe } from '@/types/gbe';

export default function AdminReferentielPage() {
  const session = useSession('ADMIN');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();
  const [q, setQ] = useState('');
  const [edition, setEdition] = useState<Matiere | 'new' | null>(null);

  const matLoader = useCallback(() => api.get<Matiere[]>(REFERENTIEL_ENDPOINTS.MATIERES), []);
  const { data: matieres, loading, error, reload } = useApi(session ? matLoader : null, [session, matLoader]);
  const taxLoader = useCallback(() => api.get<Taxe[]>(REFERENTIEL_ENDPOINTS.TAXES), []);
  const { data: taxes, reload: reloadTaxes } = useApi(session ? taxLoader : null, [session, taxLoader]);

  const s = q.trim().toLowerCase();
  const rows = (matieres ?? []).filter(m => !s || m.libelle.toLowerCase().includes(s) || m.reference.toLowerCase().includes(s))
    .sort((a, b) => a.reference.localeCompare(b.reference));

  const supprimer = (m: Matiere) => ask({
    title: 'Supprimer cette matière ?', texte: <>« {m.libelle} » ({m.reference}) sera retirée du catalogue.</>, confirm: 'Supprimer', variant: 'danger',
    onConfirm: async () => { await api.delete(ADMIN_DEPENSE_ENDPOINTS.MATIERE(m.id)); viderCacheReferentiel(); show('Matière supprimée.'); reload(); },
  });

  return (
    <AdminShell session={session} active="referentiel" title="Matières & taxes" subtitle="Référentiel utilisé par les expressions de besoin et les offres">
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: 20, alignItems: 'start' }} className="dossier-grid">
        <Card>
          <CardHeader title="Catalogue des matières" accent="#7C3AED" subtitle={matieres ? `${matieres.length} matière(s)` : 'Chargement…'}
            right={<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <SearchBox value={q} onChange={setQ} placeholder="Référence ou libellé…" width={220} />
              <Btn variant="success" icon={<Icon.Plus size={14} />} onClick={() => setEdition('new')}>Ajouter</Btn>
            </div>} />
          {loading && !matieres ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : rows.length === 0 ? (
            <EmptyState title={s ? 'Aucune matière trouvée' : 'Catalogue vide'} text={s ? undefined : 'Ajoutez les biens et services que les ordonnateurs pourront demander.'} />
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['Référence', 'Libellé', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map(m => (
                    <tr key={m.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                      <td style={{ ...td, fontFamily: 'monospace', width: 180 }}>{m.reference}</td>
                      <td style={{ ...td, fontWeight: 600, color: C.navy }}>{m.libelle}</td>
                      <td style={{ ...td, width: 90 }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <IconBtn title="Modifier" onClick={() => setEdition(m)}><Icon.Edit size={13} /></IconBtn>
                          <IconBtn title="Supprimer" color={C.red} onClick={() => supprimer(m)}><Icon.Trash size={13} /></IconBtn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <CardHeader title="Taux des taxes" accent={C.amber} subtitle="Appliqués aux offres déposées ou modifiées ensuite" />
            <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {!taxes ? <Loading /> : taxes.length === 0 ? <p style={{ fontSize: '.8rem', color: C.muted }}>Aucune taxe paramétrée.</p>
                : taxes.map(t => <TaxeEditor key={t.code} taxe={t} onSaved={() => { viderCacheReferentiel(); reloadTaxes(); show(`Taux ${t.code} mis à jour.`); }} />)}
              <Alert type="info">TVA : ajoutée au HT pour obtenir le TTC. IR : retenu à la source, déduit du net à payer. Les montants déjà enregistrés ne changent pas.</Alert>
            </div>
          </Card>
        </div>
      </div>

      {edition && <MatiereModal m={edition === 'new' ? null : edition} onClose={() => setEdition(null)}
        onSaved={msg => { setEdition(null); viderCacheReferentiel(); show(msg); reload(); }} />}
      {confirmNode}
      {toast}
    </AdminShell>
  );
}

function TaxeEditor({ taxe, onSaved }: { taxe: Taxe; onSaved: () => void }) {
  const [v, setV] = useState(String(taxe.taux));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const change = Number(v) !== taxe.taux;
  async function save() {
    const n = Number(v);
    if (!(n >= 0 && n < 100)) { setErr('Taux entre 0 et 100 (exclu).'); return; }
    setBusy(true); setErr('');
    try { await api.put(ADMIN_DEPENSE_ENDPOINTS.TAXE(taxe.code), { taux: n }); onSaved(); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }
  return (
    <div>
      <Field label={`${taxe.code} - ${taxe.libelle}`} hint={`Taux actuel : ${nombre(taxe.taux)} %`} error={err}>
        <div style={{ display: 'flex', gap: 8 }}>
          <TextInput type="number" min={0} max={99.99} step="0.01" value={v} onChange={e => setV(e.target.value)} />
          <Btn small variant="success" disabled={!change || busy} onClick={save}>OK</Btn>
        </div>
      </Field>
    </div>
  );
}

function MatiereModal({ m, onClose, onSaved }: { m: Matiere | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [reference, setReference] = useState(m?.reference ?? '');
  const [libelle, setLibelle] = useState(m?.libelle ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function save() {
    if (!reference.trim() || !libelle.trim()) { setErr('Référence et libellé sont obligatoires.'); return; }
    setBusy(true); setErr('');
    try {
      const body = { reference: reference.trim(), libelle: libelle.trim() };
      if (m) await api.put(ADMIN_DEPENSE_ENDPOINTS.MATIERE(m.id), body);
      else await api.post(ADMIN_DEPENSE_ENDPOINTS.MATIERES, body);
      onSaved(m ? 'Matière modifiée.' : 'Matière ajoutée au catalogue.');
    } catch (e) { setErr(errMsg(e)); setBusy(false); }
  }
  return (
    <Modal title={m ? 'Modifier la matière' : 'Nouvelle matière'} onClose={onClose} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Référence" required hint="Unique dans le catalogue (ex. : FB-001)"><TextInput value={reference} onChange={e => setReference(e.target.value)} maxLength={100} style={{ fontFamily: 'monospace' }} /></Field>
        <Field label="Libellé" required><TextInput value={libelle} onChange={e => setLibelle(e.target.value)} placeholder="Ex. : Rame de papier A4 80 g" /></Field>
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
