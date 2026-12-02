'use client';

// ============================================================
// FICHIER  : src/app/admin/arborescence/page.tsx
// ROUTE    : /admin/arborescence
// RÔLE     : Arborescence budgétaire d'un programme pour un
//            exercice : Actions → Activités → Tâches (création,
//            modification, suppression). Les expressions de
//            besoin se rattachent à une TÂCHE.
//
// API : GET  /referentiel/exercices · /referentiel/sections
//            /referentiel/sections/{id}/programmes
//       GET  /admin/actions/programme/{p}/exercice/{e}
//       GET  /referentiel/actions/{id}/activites
//       GET  /referentiel/activites/{id}/taches
//       GET  /admin/programmes/{id}
//       POST/PUT/DELETE /admin/programmes · /admin/actions · /admin/activites · /admin/taches
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import ArboModal, { type NiveauArbo, type ElementArbo } from '@/components/gbe/ArboModal';
import { REFERENTIEL_ENDPOINTS, ADMIN_ARBO_ENDPOINTS, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { viderCacheReferentiel, exerciceParDefaut } from '@/lib/gbe/referentiel';
import { C, Card, Btn, Field, Select, Alert, Loading, useToast, IconBtn } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, useConfirm } from '@/components/gbe/widgets';
import { libelleExercice, codeActionCourt } from '@/lib/creditHelpers';
import type { Exercice, Programme, Section, Tache, Action, Activite } from '@/types/gbe';

interface Edition { niveau: NiveauArbo; item: ElementArbo | null }
const QUOI: Record<NiveauArbo, { titre: string; regle: string }> = {
  programme: { titre: 'le programme', regle: 'Impossible s\'il a des actions, activités, tâches, crédits, besoins ou mandats.' },
  action:    { titre: 'l\'action',    regle: 'Impossible si elle a des activités.' },
  activite:  { titre: 'l\'activité',  regle: 'Impossible si elle a des tâches.' },
  tache:     { titre: 'la tâche',     regle: '' },
};

export default function ArborescencePage() {
  const session = useSession('ADMIN');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();

  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [exerciceId, setExerciceId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [programmeId, setProgrammeId] = useState('');
  const [actionId, setActionId] = useState('');
  const [activiteId, setActiviteId] = useState('');
  const [edition, setEdition] = useState<Edition | null>(null);
  const [refErr, setRefErr] = useState('');
  const [progVersion, setProgVersion] = useState(0);

  useEffect(() => {
    if (!session) return;
    api.get<Exercice[]>(REFERENTIEL_ENDPOINTS.EXERCICES).then(ex => { setExercices(ex); setExerciceId(exerciceParDefaut(ex)?.id ?? ''); }).catch(e => setRefErr(errMsg(e)));
    api.get<Section[]>(REFERENTIEL_ENDPOINTS.SECTIONS).then(setSections).catch(e => setRefErr(errMsg(e)));
  }, [session]);
  useEffect(() => {
    if (!sectionId) return;
    api.get<Programme[]>(REFERENTIEL_ENDPOINTS.PROGRAMMES_BY_SECTION(sectionId)).then(setProgrammes).catch(e => { setProgrammes([]); setRefErr(errMsg(e)); });
  }, [sectionId, progVersion]);

  const actLoader = useCallback(() => api.get<Action[]>(ADMIN_ARBO_ENDPOINTS.ACTIONS_PROGRAMME_EXERCICE(programmeId, exerciceId)), [programmeId, exerciceId]);
  const actions = useApi(session && programmeId && exerciceId ? actLoader : null, [session, programmeId, exerciceId, actLoader]);
  const activLoader = useCallback(() => api.get<Activite[]>(ADMIN_ARBO_ENDPOINTS.ACTIVITES_ACTION(actionId)), [actionId]);
  const activites = useApi(session && actionId ? activLoader : null, [session, actionId, activLoader]);
  const tachesLoader = useCallback(() => api.get<Tache[]>(ADMIN_ARBO_ENDPOINTS.TACHES_ACTIVITE(activiteId)), [activiteId]);
  const taches = useApi(session && activiteId ? tachesLoader : null, [session, activiteId, tachesLoader]);

  const apresModif = (niveau: NiveauArbo, msg: string) => {
    viderCacheReferentiel();
    show(msg);
    if (niveau === 'programme') setProgVersion(v => v + 1);
    if (niveau === 'action') actions.reload();
    if (niveau === 'activite') activites.reload();
    if (niveau === 'tache') taches.reload();
  };

  const supprimer = (niveau: NiveauArbo, id: string, libelle: string) => ask({
    title: `Supprimer ${QUOI[niveau].titre} ?`,
    texte: <>« {libelle} » : suppression définitive. {QUOI[niveau].regle}</>,
    confirm: 'Supprimer', variant: 'danger',
    onConfirm: async () => {
      const url = niveau === 'programme' ? ADMIN_DEPENSE_ENDPOINTS.PROGRAMME(id) : niveau === 'action' ? ADMIN_ARBO_ENDPOINTS.ACTION(id) : niveau === 'activite' ? ADMIN_ARBO_ENDPOINTS.ACTIVITE(id) : ADMIN_ARBO_ENDPOINTS.TACHE(id);
      await api.delete(url);
      if (niveau === 'programme') { setProgrammeId(''); setActionId(''); setActiviteId(''); }
      if (niveau === 'action' && id === actionId) { setActionId(''); setActiviteId(''); }
      if (niveau === 'activite' && id === activiteId) setActiviteId('');
      apresModif(niveau, 'Élément supprimé.');
    },
  });

  // Relit le programme en base avant de le modifier (GET /admin/programmes/{id})
  const modifierProgramme = async () => {
    try { setEdition({ niveau: 'programme', item: await api.get<Programme>(ADMIN_DEPENSE_ENDPOINTS.PROGRAMME(programmeId)) }); }
    catch (e) { show(errMsg(e), 'error'); }
  };

  const action = actions.data?.find(a => a.id === actionId);
  const activite = activites.data?.find(a => a.id === activiteId);

  return (
    <AdminShell session={session} active="arborescence" title="Arborescence budgétaire"
      subtitle="Programme › Action › Activité › Tâche — les besoins sont rattachés à une tâche">
      {/* Sélection du programme */}
      <Card padding={18} style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <Field label="Exercice">
            <Select value={exerciceId} onChange={e => { setExerciceId(e.target.value); setActionId(''); setActiviteId(''); }}>
              {exercices.map(ex => <option key={ex.id} value={ex.id}>{libelleExercice(ex)}{!ex.actif ? ' (clôturé)' : ''}</option>)}
            </Select>
          </Field>
          <Field label="Section">
            <Select value={sectionId} onChange={e => { setSectionId(e.target.value); setProgrammeId(''); setActionId(''); setActiviteId(''); }}>
              <option value="">— Choisir une section —</option>
              {sections.map(s => <option key={s.id} value={s.id}>{s.codeSection} - {s.libelleFr}</option>)}
            </Select>
          </Field>
          <Field label="Programme">
            <Select value={programmeId} onChange={e => { setProgrammeId(e.target.value); setActionId(''); setActiviteId(''); }} disabled={!sectionId}>
              <option value="">— Choisir un programme —</option>
              {(sectionId ? programmes : []).map(p => <option key={p.id} value={p.id}>{p.code} - {p.libelleFr}</option>)}
            </Select>
          </Field>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          <Btn small variant="success" icon={<Icon.Plus size={13} />} disabled={!sectionId} title={sectionId ? undefined : 'Choisissez d\'abord une section'} onClick={() => setEdition({ niveau: 'programme', item: null })}>Ajouter un programme</Btn>
          <Btn small variant="outline" icon={<Icon.Edit size={13} />} disabled={!programmeId} onClick={modifierProgramme}>Modifier le programme</Btn>
          <Btn small variant="ghost" icon={<Icon.Trash size={13} />} disabled={!programmeId} onClick={() => supprimer('programme', programmeId, programmes.find(p => p.id === programmeId)?.libelleFr ?? '')}>Supprimer le programme</Btn>
        </div>
      </Card>
      {refErr && <div style={{ marginBottom: 20 }}><Alert type="error" title="Référentiel indisponible">{refErr}</Alert></div>}

      {!programmeId ? (
        <Alert type="info">Choisissez une section et un programme pour afficher et gérer ses actions, activités et tâches.</Alert>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16, alignItems: 'start' }} className="dossier-grid">
          <Colonne titre="Actions" couleur={C.navy} etat={actions} vide="Aucune action pour ce programme et cet exercice."
            items={(actions.data ?? []).map(a => ({ id: a.id, code: codeActionCourt(a.codeAction), libelle: a.libelleFr }))}
            selection={actionId} onSelect={id => { setActionId(id); setActiviteId(''); }}
            onAdd={() => setEdition({ niveau: 'action', item: null })}
            onEdit={id => setEdition({ niveau: 'action', item: actions.data!.find(a => a.id === id)! })}
            onDelete={(id, l) => supprimer('action', id, l)} />
          <Colonne titre="Activités" couleur={C.amber} etat={activites} vide="Aucune activité pour cette action."
            attente={!actionId ? 'Sélectionnez une action.' : undefined} sousTitre={action ? `${codeActionCourt(action.codeAction)} - ${action.libelleFr}` : undefined}
            items={(activites.data ?? []).map(a => ({ id: a.id, code: a.code, libelle: a.libelle, sigle: a.sigle }))}
            selection={activiteId} onSelect={setActiviteId}
            onAdd={actionId ? () => setEdition({ niveau: 'activite', item: null }) : undefined}
            onEdit={id => setEdition({ niveau: 'activite', item: activites.data!.find(a => a.id === id)! })}
            onDelete={(id, l) => supprimer('activite', id, l)} />
          <Colonne titre="Tâches" couleur={C.green} etat={taches} vide="Aucune tâche pour cette activité."
            attente={!activiteId ? 'Sélectionnez une activité.' : undefined} sousTitre={activite ? `${activite.code} - ${activite.libelle}` : undefined}
            items={(taches.data ?? []).map(t => ({ id: t.id, code: t.code, libelle: t.libelle, sigle: t.sigle }))}
            onAdd={activiteId ? () => setEdition({ niveau: 'tache', item: null }) : undefined}
            onEdit={id => setEdition({ niveau: 'tache', item: taches.data!.find(t => t.id === id)! })}
            onDelete={(id, l) => supprimer('tache', id, l)} />
        </div>
      )}

      {edition && (
        <ArboModal niveau={edition.niveau} item={edition.item} ctx={{ exerciceId, sectionId, programmeId, actionId, activiteId }}
          onClose={() => setEdition(null)}
          onSaved={(msg, el) => { const n = edition.niveau; setEdition(null); apresModif(n, msg); if (n === 'programme' && el && !edition.item) { setProgrammeId(el.id); setActionId(''); setActiviteId(''); } }} />
      )}
      {confirmNode}
      {toast}
    </AdminShell>
  );
}

function Colonne({ titre, couleur, etat, items, selection, onSelect, onAdd, onEdit, onDelete, vide, attente, sousTitre }: {
  titre: string; couleur: string; etat: { loading: boolean; error: string; data: unknown };
  items: { id: string; code: string; libelle: string; sigle?: string }[];
  selection?: string; onSelect?: (id: string) => void; onAdd?: () => void;
  onEdit: (id: string) => void; onDelete: (id: string, libelle: string) => void;
  vide: string; attente?: string; sousTitre?: string;
}) {
  return (
    <Card>
      <div style={{ padding: '14px 16px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '.95rem', fontWeight: 700, color: C.navy, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 4, height: 16, background: couleur, borderRadius: 2 }} />{titre}{!attente && etat.data ? ` (${items.length})` : ''}
          </h2>
          {sousTitre && <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sousTitre}</p>}
        </div>
        {onAdd && <Btn small variant="success" icon={<Icon.Plus size={13} />} onClick={onAdd}>Ajouter</Btn>}
      </div>
      {attente ? <p style={{ padding: 20, fontSize: '.8rem', color: C.muted }}>{attente}</p>
        : etat.loading && !etat.data ? <Loading />
        : etat.error ? <div style={{ padding: 14 }}><Alert type="error">{etat.error}</Alert></div>
        : items.length === 0 ? <p style={{ padding: 20, fontSize: '.8rem', color: C.muted }}>{vide}</p>
        : (
          <div style={{ maxHeight: 520, overflowY: 'auto' }}>
            {items.map(it => {
              const on = it.id === selection;
              return (
                <div key={it.id} onClick={() => onSelect?.(it.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 16px', borderBottom: '1px solid #F0F2F5', cursor: onSelect ? 'pointer' : 'default', background: on ? `${couleur}10` : '#fff', borderLeft: `3px solid ${on ? couleur : 'transparent'}` }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <code style={{ fontSize: '.72rem', color: couleur, fontWeight: 700 }}>{it.code}</code>{it.sigle && <span style={{ fontSize: '.7rem', color: C.muted }}> · {it.sigle}</span>}
                    <p style={{ fontSize: '.82rem', color: C.text, fontWeight: on ? 600 : 500, lineHeight: 1.35 }}>{it.libelle}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
                    <IconBtn title="Modifier" onClick={() => onEdit(it.id)}><Icon.Edit size={12} /></IconBtn>
                    <IconBtn title="Supprimer" color={C.red} onClick={() => onDelete(it.id, it.libelle)}><Icon.Trash size={12} /></IconBtn>
                  </div>
                  {onSelect && <span style={{ color: on ? couleur : '#C5CDD6' }}><Icon.Arrow size={14} /></span>}
                </div>
              );
            })}
          </div>
        )}
    </Card>
  );
}
