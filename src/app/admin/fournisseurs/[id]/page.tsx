'use client';

// ============================================================
// FICHIER  : src/app/admin/fournisseurs/[id]/page.tsx
// ROUTE    : /admin/fournisseurs/{id}
// RÔLE     : Fiche fournisseur : modification de l'entreprise,
//            ajout / retrait de RIB.
// API      : GET/PUT /admin/fournisseurs/{id}
//            POST    /admin/fournisseurs/{id}/ribs
//            PUT/DELETE /admin/fournisseurs/{id}/ribs/{ribId}
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { APP_ROUTES, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, Btn, Field, TextInput, Alert, InfoGrid, Loading, Pill, useToast, IconBtn } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import RibModal from '@/components/gbe/RibModal';
import { useApi, LoadError, useConfirm, formatRib, ribValide } from '@/components/gbe/widgets';
import type { Fournisseur, Rib } from '@/types/gbe';

export default function AdminFournisseurDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const session = useSession('ADMIN');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();

  const loader = useCallback(() => api.get<Fournisseur>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEUR(id)), [id]);
  const { data: f, loading, error, reload, setData } = useApi(session ? loader : null, [session, loader]);

  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ raisonSociale: '', niu: '', rccm: '', adresse: '', telephone: '' });
  const [rib, setRib] = useState('');
  const [ribEdite, setRibEdite] = useState<Rib | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (search.get('ok') === 'cree') { show('Fournisseur et compte créés. Communiquez le mot de passe provisoire au représentant.'); router.replace(APP_ROUTES.ADMIN_FOURNISSEUR_DETAIL(id)); }
  }, [search, show, router, id]);

  const ouvrirEdition = () => {
    if (!f) return;
    setForm({ raisonSociale: f.raisonSociale, niu: f.niu, rccm: f.rccm ?? '', adresse: f.adresse ?? '', telephone: f.telephone ?? '' });
    setErr(''); setEdit(true);
  };

  async function enregistrer() {
    if (!form.raisonSociale.trim() || !form.niu.trim() || !form.telephone.trim()) { setErr('Raison sociale, NIU et téléphone sont obligatoires.'); return; }
    setBusy(true); setErr('');
    try { setData(await api.put<Fournisseur>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEUR(id), form)); setEdit(false); show('Fiche mise à jour.'); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }

  async function rechargerRibs() {
    try {
      const ribs = await api.get<Rib[]>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEUR_RIBS(id));
      setData(cur => (cur ? { ...cur, ribs } : cur));
    } catch (e) { show(errMsg(e), 'error'); }
  }

  async function ajouterRib() {
    if (!ribValide(rib)) { show('RIB invalide : 23 caractères attendus.', 'error'); return; }
    setBusy(true);
    try { setData(await api.post<Fournisseur>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEUR_RIBS(id), { rib: rib.trim() })); setRib(''); show('RIB ajouté.'); }
    catch (e) { show(errMsg(e), 'error'); } finally { setBusy(false); }
  }

  const retirerRib = (ribId: string, valeur: string) => ask({
    title: 'Retirer ce RIB ?', texte: <>Le RIB <code>{formatRib(valeur)}</code> ne pourra plus être choisi pour de nouvelles offres. Un RIB déjà utilisé par une soumission ne peut pas être retiré.</>,
    confirm: 'Retirer', variant: 'danger',
    onConfirm: async () => { setData(await api.delete<Fournisseur>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEUR_RIB(id, ribId))); show('RIB retiré.'); },
  });

  return (
    <AdminShell session={session} active="fournisseurs" title={f?.raisonSociale ?? 'Fournisseur'} subtitle={f ? `NIU ${f.niu}` : undefined}
      back={{ href: APP_ROUTES.ADMIN_FOURNISSEURS, label: 'Retour aux fournisseurs' }}
      actions={f && !edit && <Btn variant="outline" icon={<Icon.Edit size={15} />} onClick={ouvrirEdition}>Modifier</Btn>}>
      {loading && !f ? <Loading /> : error ? <Card><LoadError message={error} onRetry={reload} /></Card> : f && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 20, alignItems: 'start' }} className="dossier-grid">
          <Card>
            <CardHeader title="Entreprise" accent="#0E7490" right={<Pill color={f.actif === false ? C.red : C.green}>{f.actif === false ? 'Inactif' : 'Actif'}</Pill>} />
            <div style={{ padding: 24 }}>
              {edit ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {(['raisonSociale', 'niu', 'rccm', 'telephone', 'adresse'] as const).map(k => (
                    <Field key={k} label={{ raisonSociale: 'Raison sociale', niu: 'NIU', rccm: 'RCCM', telephone: 'Téléphone', adresse: 'Adresse' }[k]} required={k === 'raisonSociale' || k === 'niu' || k === 'telephone'}>
                      <TextInput value={form[k]} onChange={e => setForm(x => ({ ...x, [k]: e.target.value }))} />
                    </Field>
                  ))}
                  {err && <Alert type="error">{err}</Alert>}
                  <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <Btn variant="ghost" onClick={() => setEdit(false)} disabled={busy}>Annuler</Btn>
                    <Btn variant="success" icon={<Icon.Check />} onClick={enregistrer} disabled={busy}>Enregistrer</Btn>
                  </div>
                </div>
              ) : (
                <InfoGrid cols={2} items={[
                  { label: 'Raison sociale', value: <strong>{f.raisonSociale}</strong> },
                  { label: 'NIU', value: f.niu, mono: true },
                  { label: 'RCCM', value: f.rccm || '—', mono: true },
                  { label: 'Téléphone', value: f.telephone || '—' },
                  { label: 'Adresse', value: f.adresse || '—' },
                ]} />
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Représentant (compte de connexion)" accent={C.navy} />
            <div style={{ padding: 24 }}>
              <InfoGrid cols={2} items={[
                { label: 'Nom', value: `${f.prenomRepresentant ?? ''} ${f.nomRepresentant ?? ''}`.trim() || '—' },
                { label: 'E-mail', value: f.email || '—' },
                { label: 'Téléphone', value: f.telephoneRepresentant || '—' },
              ]} />
            </div>
          </Card>

          <Card style={{ gridColumn: '1 / -1' }}>
            <CardHeader title={`Coordonnées bancaires (${f.ribs.length})`} accent={C.green} subtitle="Le fournisseur choisit l'un de ces RIB pour chaque offre" />
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {f.ribs.length === 0 && <Alert type="warning">Aucun RIB : ce fournisseur ne peut pas soumissionner.</Alert>}
              {f.ribs.map(r => (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, border: `1px solid ${C.border}`, background: C.light }}>
                  <Icon.Bank size={16} />
                  <code style={{ flex: 1, fontSize: '.92rem', letterSpacing: '.04em' }}>{formatRib(r.rib)}</code>
                  <IconBtn title="Modifier ce RIB" onClick={() => setRibEdite(r)}><Icon.Edit size={14} /></IconBtn>
                  <IconBtn title="Retirer ce RIB" color={C.red} onClick={() => retirerRib(r.id, r.rib)}><Icon.Trash size={14} /></IconBtn>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginTop: 8, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <Field label="Ajouter un RIB" hint={rib && ribValide(rib) ? `✔ ${formatRib(rib)}` : '23 caractères : banque (5) · guichet (5) · compte (11) · clé (2).'}>
                    <TextInput value={rib} onChange={e => setRib(e.target.value)} placeholder="10005 00001 01234567890 12" style={{ fontFamily: 'monospace' }} />
                  </Field>
                </div>
                <Btn variant="success" icon={<Icon.Plus size={15} />} onClick={ajouterRib} disabled={busy || !rib.trim()}>Ajouter</Btn>
              </div>
            </div>
          </Card>
        </div>
      )}
      {ribEdite && <RibModal rib={ribEdite} onClose={() => setRibEdite(null)}
        lire={() => api.get<Rib>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEUR_RIB(id, ribEdite.id))}
        enregistrer={v => api.put(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEUR_RIB(id, ribEdite.id), { rib: v })}
        onSaved={() => { setRibEdite(null); show('RIB modifié.'); rechargerRibs(); }} />}
      {confirmNode}
      {toast}
    </AdminShell>
  );
}
