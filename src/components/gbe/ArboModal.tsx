'use client';

// ============================================================
// FICHIER  : src/components/gbe/ArboModal.tsx
// RÔLE     : Création / modification d'un élément de
//            l'arborescence budgétaire (programme, action,
//            activité, tâche). Partagée par l'administration
//            (/admin/arborescence) et par l'ordonnateur lors de
//            l'expression d'un besoin.
// API      : POST/PUT /admin/programmes · /admin/actions
//            /admin/activites · /admin/taches
// ============================================================

import React, { useState } from 'react';
import { api, ApiError, errMsg } from '@/lib/api';
import { ADMIN_ARBO_ENDPOINTS, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { Btn, Field, TextInput, Alert, Modal } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import type { Action, Activite, Programme, Tache } from '@/types/gbe';

export type NiveauArbo = 'programme' | 'action' | 'activite' | 'tache';
export type ElementArbo = Programme | Action | Activite | Tache;

interface Props {
  niveau: NiveauArbo;
  item?: ElementArbo | null;
  ctx: { exerciceId: string; sectionId: string; programmeId: string; actionId: string; activiteId: string };
  /** Rattachement affiché en tête (ex. « Action : 1 - … ») */
  parent?: string;
  /** Vrai si le compte n'a pas la permission exigée par le back-end */
  sansPermission?: boolean;
  onClose: () => void;
  onSaved: (msg: string, element: ElementArbo | null) => void;
}

const NOMS: Record<NiveauArbo, { nom: string; e: string }> = {
  programme: { nom: 'programme', e: '' }, action: { nom: 'action', e: 'e' },
  activite: { nom: 'activité', e: 'e' }, tache: { nom: 'tâche', e: 'e' },
};
const REFUS = 'Le back-end a refusé : la création dans l\'arborescence y est réservée à la permission MANAGE_USERS (administrateur). Pour l\'autoriser à l\'ordonnateur, cette règle doit être changée côté serveur.';

export default function ArboModal({ niveau, item = null, ctx, parent, sansPermission, onClose, onSaved }: Props) {
  // « fr » : programme et action ont des libellés français / anglais
  const bilingue = niveau === 'programme' || niveau === 'action';
  const p = item as Programme | null;
  const a = item as Action | null;
  const x = item as (Activite | Tache) | null;
  const [code, setCode] = useState((niveau === 'action' ? a?.codeAction : x?.code) ?? '');
  const [libelle, setLibelle] = useState((bilingue ? p?.libelleFr : x?.libelle) ?? '');
  const [libelleEn, setLibelleEn] = useState(p?.libelleEn ?? '');
  const [numero, setNumero] = useState('');
  const [sigle, setSigle] = useState(x?.sigle ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const { nom, e: accord } = NOMS[niveau];
  const Nom = nom[0].toUpperCase() + nom.slice(1);

  async function save() {
    const c = code.trim(), l = libelle.trim();
    if (!c || !l) { setErr('Le code et le libellé sont obligatoires.'); return; }
    if (niveau === 'programme' && c !== p?.code && !/^\d{3}$/.test(c)) { setErr('Le code d\'un programme compte exactement 3 chiffres.'); return; }
    setBusy(true); setErr('');
    const en = libelleEn.trim() || undefined, sg = sigle.trim() || undefined;
    const [url, body] = ((): [string, object] => {
      switch (niveau) {
        case 'programme': return [item ? ADMIN_DEPENSE_ENDPOINTS.PROGRAMME(item.id) : ADMIN_DEPENSE_ENDPOINTS.PROGRAMMES,
          { code: c, libelleFr: l, libelleEn: en, sectionId: p?.sectionId ?? ctx.sectionId }];
        case 'action': return [item ? ADMIN_ARBO_ENDPOINTS.ACTION(item.id) : ADMIN_ARBO_ENDPOINTS.ACTIONS,
          { codeAction: c, libelleFr: l, libelleEn: en, numero: numero.trim() || undefined, programmeId: ctx.programmeId, sectionId: ctx.sectionId, exerciceId: ctx.exerciceId }];
        case 'activite': return [item ? ADMIN_ARBO_ENDPOINTS.ACTIVITE(item.id) : ADMIN_ARBO_ENDPOINTS.ACTIVITES,
          { code: c, sigle: sg, libelle: l, actionId: (item as Activite | null)?.actionId ?? ctx.actionId }];
        default: return [item ? ADMIN_ARBO_ENDPOINTS.TACHE(item.id) : ADMIN_ARBO_ENDPOINTS.TACHES,
          { code: c, sigle: sg, libelle: l, activiteId: (item as Tache | null)?.activiteId ?? ctx.activiteId }];
      }
    })();
    try {
      const r = item ? await api.put<ElementArbo>(url, body) : await api.post<ElementArbo>(url, body);
      onSaved(`${Nom} ${item ? 'modifié' : 'créé'}${accord}.`, r ?? null);
    } catch (ex) {
      setErr(ex instanceof ApiError && ex.status === 403 ? REFUS : errMsg(ex));
      setBusy(false);
    }
  }

  return (
    <Modal title={`${item ? 'Modifier' : accord ? 'Nouvelle' : 'Nouveau'} ${nom}`} onClose={() => { if (!busy) onClose(); }} width={560} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {parent && <Alert type="info">{parent}</Alert>}
        {sansPermission && <Alert type="warning" title="Permission manquante">Votre mandat ne porte pas la permission MANAGE_USERS exigée aujourd&apos;hui par le back-end : la création risque d&apos;être refusée.</Alert>}
        <div style={{ display: 'grid', gridTemplateColumns: niveau === 'programme' ? '1fr' : '1fr 1fr', gap: 14 }}>
          <Field label="Code" required hint={niveau === 'programme' ? '3 chiffres, unique dans l\'exercice.' : niveau === 'action' ? undefined : `Unique dans ${niveau === 'activite' ? 'l\'action' : 'l\'activité'}`}>
            <TextInput value={code} onChange={ev => setCode(ev.target.value)} maxLength={50} style={{ fontFamily: 'monospace' }} autoFocus />
          </Field>
          {niveau === 'action' && <Field label="Numéro" hint={item ? 'Non renvoyé par le back-end : ressaisissez-le s\'il existe.' : 'Facultatif'}><TextInput value={numero} onChange={ev => setNumero(ev.target.value)} /></Field>}
          {!bilingue && <Field label="Sigle" hint="Facultatif"><TextInput value={sigle} onChange={ev => setSigle(ev.target.value)} maxLength={50} /></Field>}
        </div>
        <Field label={bilingue ? 'Libellé (français)' : 'Libellé'} required><TextInput value={libelle} onChange={ev => setLibelle(ev.target.value)} /></Field>
        {bilingue && <Field label="Libellé (anglais)" hint="Facultatif"><TextInput value={libelleEn} onChange={ev => setLibelleEn(ev.target.value)} /></Field>}
        {item && niveau === 'programme' && <Alert type="info">Si le programme est déjà utilisé, seuls ses libellés peuvent changer.</Alert>}
        {item && !bilingue && <Alert type="info">Le rattachement (action, programme, section, exercice) est recopié automatiquement par le serveur.</Alert>}
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
