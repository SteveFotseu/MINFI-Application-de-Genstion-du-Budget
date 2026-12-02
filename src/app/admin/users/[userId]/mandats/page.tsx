'use client';

// ============================================================
// FICHIER  : src/app/admin/users/[userId]/mandats/page.tsx
// ROUTE    : /admin/users/{userId}/mandats
// RÔLE     : Gestion des mandats d'un utilisateur : section,
//            programme facultatif, rôle (permissions initialisées
//            depuis le rôle), période et décision.
//
// API : GET    /admin/users/{userId}
//       GET    /admin/utilisateurs/{userId}/mandats
//       POST   /admin/utilisateurs/{userId}/mandats
//       PATCH  /admin/utilisateurs/{userId}/mandats/{mandatId}
//       PATCH  …/{mandatId}/activer | …/{mandatId}/desactiver
//       DELETE /admin/utilisateurs/{userId}/mandats/{mandatId}
//       GET    /admin/users/roles · /referentiel/sections · /sections/{id}/programmes
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { APP_ROUTES, ADMIN_ENDPOINTS, ADMIN_DEPENSE_ENDPOINTS, REFERENTIEL_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, Btn, Field, TextInput, Select, Alert, Loading, EmptyState, Pill, Modal, useToast, IconBtn } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, useConfirm } from '@/components/gbe/widgets';
import { dateCourte } from '@/lib/depense/format';
import type { MandatSummary, RoleSysteme, Section, Programme } from '@/types/gbe';

interface UserLite { id: string; firstName: string; lastName: string; email: string; role: string }

export default function MandatsUtilisateurPage() {
  const { userId } = useParams<{ userId: string }>();
  const session = useSession('ADMIN');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();
  const [form, setForm] = useState<MandatSummary | 'new' | null>(null);

  const userLoader = useCallback(() => api.get<UserLite>(ADMIN_ENDPOINTS.USER_BY_ID(userId)), [userId]);
  const { data: user } = useApi(session ? userLoader : null, [session, userLoader]);
  const loader = useCallback(() => api.get<MandatSummary[]>(ADMIN_DEPENSE_ENDPOINTS.MANDATS(userId)), [userId]);
  const { data: mandats, loading, error, reload } = useApi(session ? loader : null, [session, loader]);
  const rolesLoader = useCallback(() => api.get<RoleSysteme[]>(ADMIN_ENDPOINTS.ROLES), []);
  const { data: roles } = useApi(session ? rolesLoader : null, [session, rolesLoader]);

  const basculer = (m: MandatSummary) => ask({
    title: m.actif ? 'Désactiver ce mandat ?' : 'Activer ce mandat ?',
    texte: m.actif ? 'L\'utilisateur perdra immédiatement les droits liés à ce mandat (à sa prochaine connexion).' : 'L\'utilisateur retrouvera les droits liés à ce mandat.',
    confirm: m.actif ? 'Désactiver' : 'Activer', variant: m.actif ? 'warning' : 'success',
    onConfirm: async () => {
      await api.patch(m.actif ? ADMIN_DEPENSE_ENDPOINTS.MANDAT_DESACTIVER(userId, m.mandatId) : ADMIN_DEPENSE_ENDPOINTS.MANDAT_ACTIVER(userId, m.mandatId));
      show(m.actif ? 'Mandat désactivé.' : 'Mandat activé.'); reload();
    },
  });
  const supprimer = (m: MandatSummary) => ask({
    title: 'Supprimer ce mandat ?', texte: <>Mandat <strong>{m.roleSysteme.replace(/_/g, ' ')}</strong> sur {m.sectionLibelle}{m.programmeLibelle ? ` — ${m.programmeLibelle}` : ''}. Cette action est irréversible.</>,
    confirm: 'Supprimer', variant: 'danger',
    onConfirm: async () => { await api.delete(ADMIN_DEPENSE_ENDPOINTS.MANDAT(userId, m.mandatId)); show('Mandat supprimé.'); reload(); },
  });

  const fournisseur = user?.role === 'FOURNISSEUR';

  return (
    <AdminShell session={session} active="users"
      title={user ? `Mandats de ${user.firstName} ${user.lastName}` : 'Mandats'}
      subtitle={user ? `${user.email} · rôle ${user.role.replace(/_/g, ' ')}` : undefined}
      back={{ href: APP_ROUTES.ADMIN_USER_DETAIL(userId), label: 'Retour à la fiche utilisateur' }}
      actions={!fournisseur && <Btn variant="success" icon={<Icon.Plus size={15} />} onClick={() => setForm('new')}>Attribuer un mandat</Btn>}>

      <div style={{ maxWidth: 1000, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Alert type="info" title="À quoi sert un mandat ?">
          Il rattache l&apos;utilisateur à une <strong>section</strong> (et éventuellement un <strong>programme</strong>) avec un <strong>rôle</strong>. Les permissions (exprimer un besoin, viser, signer…) sont initialisées depuis le rôle. Un mandat <strong>MINISTRE</strong> sans programme couvre toute la section ; les autres mandats couvrent leur seul programme.
        </Alert>
        {fournisseur && <Alert type="warning">Un fournisseur ne peut pas recevoir de mandat.</Alert>}

        <Card>
          <CardHeader title="Mandats" accent="#C9A227" subtitle={mandats ? `${mandats.length} mandat(s) · ${mandats.filter(m => m.actif).length} actif(s)` : 'Chargement…'} />
          {loading && !mandats ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : !mandats || mandats.length === 0 ? (
            <EmptyState title="Aucun mandat" text="Sans mandat actif, l'utilisateur ne peut agir sur aucun périmètre budgétaire."
              action={!fournisseur ? <Btn variant="success" icon={<Icon.Plus size={14} />} onClick={() => setForm('new')}>Attribuer un mandat</Btn> : undefined} />
          ) : (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {mandats.map(m => {
                const perms = roles?.find(r => r.code === m.roleSysteme)?.defaultPermissions ?? [];
                return (
                  <div key={m.mandatId} style={{ border: `1px solid ${C.border}`, borderLeft: `4px solid ${m.actif ? C.green : '#C5CDD6'}`, borderRadius: 12, padding: 16, background: m.actif ? '#fff' : '#FAFBFC' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Pill color={C.navy}>{m.roleSysteme.replace(/_/g, ' ')}</Pill>
                          <Pill color={m.actif ? C.green : C.muted}>{m.actif ? 'Actif' : 'Inactif'}</Pill>
                          {m.valide === false && <Pill color={C.red}>Hors période de validité</Pill>}
                        </div>
                        <p style={{ fontWeight: 700, color: C.navy, marginTop: 8 }}>{m.sectionLibelle}</p>
                        <p style={{ fontSize: '.8rem', color: C.sub }}>{m.programmeLibelle ?? 'Toute la section'}</p>
                        <p style={{ fontSize: '.74rem', color: C.muted, marginTop: 4 }}>
                          Du {dateCourte(m.dateDebut)} {m.dateFin ? `au ${dateCourte(m.dateFin)}` : '(sans date de fin)'}{m.numeroDecision ? ` · Décision ${m.numeroDecision}` : ''}
                        </p>
                        {perms.length > 0 && <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 6, lineHeight: 1.5 }}>Permissions du rôle : {perms.join(' · ')}</p>}
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <IconBtn title="Modifier" onClick={() => setForm(m)}><Icon.Edit size={13} /></IconBtn>
                        <IconBtn title={m.actif ? 'Désactiver' : 'Activer'} color={m.actif ? C.amber : C.green} onClick={() => basculer(m)}>{m.actif ? <Icon.Lock size={13} /> : <Icon.Check size={13} />}</IconBtn>
                        <IconBtn title="Supprimer" color={C.red} onClick={() => supprimer(m)}><Icon.Trash size={13} /></IconBtn>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {form && <MandatModal userId={userId} mandat={form === 'new' ? null : form} roles={roles ?? []}
        onClose={() => setForm(null)} onSaved={msg => { setForm(null); show(msg); reload(); }} />}
      {confirmNode}
      {toast}
    </AdminShell>
  );
}

function MandatModal({ userId, mandat, roles, onClose, onSaved }: {
  userId: string; mandat: MandatSummary | null; roles: RoleSysteme[]; onClose: () => void; onSaved: (m: string) => void;
}) {
  const [sections, setSections] = useState<Section[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [sectionId, setSectionId] = useState(mandat?.sectionId ?? '');
  const [programmeId, setProgrammeId] = useState(mandat?.programmeId ?? '');
  const [role, setRole] = useState(mandat?.roleSysteme ?? '');
  const [debut, setDebut] = useState(mandat?.dateDebut?.slice(0, 10) ?? new Date().toISOString().slice(0, 10));
  const [fin, setFin] = useState(mandat?.dateFin?.slice(0, 10) ?? '');
  const [decision, setDecision] = useState(mandat?.numeroDecision ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { if (!mandat) api.get<Section[]>(REFERENTIEL_ENDPOINTS.SECTIONS).then(setSections).catch(e => setErr(errMsg(e))); }, [mandat]);
  useEffect(() => {
    if (mandat || !sectionId) return;
    api.get<Programme[]>(REFERENTIEL_ENDPOINTS.PROGRAMMES_BY_SECTION(sectionId)).then(setProgrammes).catch(() => setProgrammes([]));
  }, [sectionId, mandat]);

  const rolesInternes = roles.filter(r => r.code !== 'FOURNISSEUR');
  const perms = roles.find(r => r.code === role)?.defaultPermissions ?? [];

  async function save() {
    if (!role) { setErr('Choisissez un rôle.'); return; }
    if (!mandat && !sectionId) { setErr('Choisissez une section.'); return; }
    if (fin && debut && fin < debut) { setErr('La date de fin doit suivre la date de début.'); return; }
    setBusy(true); setErr('');
    try {
      if (mandat) {
        await api.patch(ADMIN_DEPENSE_ENDPOINTS.MANDAT(userId, mandat.mandatId), { roleSysteme: role, dateDebut: debut || undefined, dateFin: fin || undefined, numeroDecision: decision.trim() || undefined });
        onSaved('Mandat modifié.');
      } else {
        await api.post(ADMIN_DEPENSE_ENDPOINTS.MANDATS(userId), { sectionId, programmeId: programmeId || undefined, roleSysteme: role, dateDebut: debut || undefined, dateFin: fin || undefined, numeroDecision: decision.trim() || undefined });
        onSaved('Mandat attribué : les permissions du rôle sont appliquées.');
      }
    } catch (e) { setErr(errMsg(e)); setBusy(false); }
  }

  return (
    <Modal title={mandat ? 'Modifier le mandat' : 'Attribuer un mandat'} onClose={onClose} width={620} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {mandat ? (
          <Alert type="info">Périmètre : <strong>{mandat.sectionLibelle}</strong>{mandat.programmeLibelle ? ` — ${mandat.programmeLibelle}` : ' (toute la section)'}. Pour changer de périmètre, supprimez ce mandat et attribuez-en un nouveau.</Alert>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Section" required>
              <Select value={sectionId} onChange={e => { setSectionId(e.target.value); setProgrammeId(''); }}>
                <option value="">— Choisir —</option>
                {sections.map(s => <option key={s.id} value={s.id}>{s.codeSection} · {s.libelleFr}</option>)}
              </Select>
            </Field>
            <Field label="Programme" hint={role === 'MINISTRE' ? 'Vide = toute la section' : 'Recommandé : le mandat couvre ce seul programme'}>
              <Select value={programmeId} onChange={e => setProgrammeId(e.target.value)} disabled={!sectionId}>
                <option value="">— Toute la section —</option>
                {programmes.map(p => <option key={p.id} value={p.id}>{p.code} · {p.libelleFr}</option>)}
              </Select>
            </Field>
          </div>
        )}
        <Field label="Rôle" required>
          <Select value={role} onChange={e => setRole(e.target.value)}>
            <option value="">— Choisir un rôle —</option>
            {rolesInternes.map(r => <option key={r.code} value={r.code}>{r.libelle || r.code}</option>)}
          </Select>
        </Field>
        {perms.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{perms.map(p => <Pill key={p} color={C.amber}>{p}</Pill>)}</div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <Field label="Date de début"><TextInput type="date" value={debut} onChange={e => setDebut(e.target.value)} /></Field>
          <Field label="Date de fin" hint="Facultative"><TextInput type="date" value={fin} onChange={e => setFin(e.target.value)} /></Field>
        </div>
        <Field label="N° de la décision / arrêté" hint="Ex. : ARRETE-2026-001-MINFI"><TextInput value={decision} onChange={e => setDecision(e.target.value)} /></Field>
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
