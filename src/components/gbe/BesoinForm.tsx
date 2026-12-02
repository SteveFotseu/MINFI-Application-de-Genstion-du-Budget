'use client';

// ============================================================
// FICHIER  : src/components/gbe/BesoinForm.tsx
// RÔLE     : Formulaire de création / modification d'une
//            expression de besoin (UC01) — branché sur l'API.
//
//   POST /besoins  ou  PUT /besoins/{id}
//   { objet, dateClotureSoumission, tacheId, chapitreId,
//     beneficiaireId?, natureEconomiqueId, procedureId?,
//     lignes: [{ matiereId, quantiteDemandee, specifications }] }
//
//   Le besoin s'inscrit dans une TÂCHE (exercice, section et
//   programme en sont déduits). Aucun prix n'est saisi : ce
//   sont les fournisseurs qui chiffrent.
// ============================================================

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import SearchableSelect, { type SelectOption } from '@/components/ui/SearchableSelect';
import { C, Card, CardHeader, Btn, Field, TextInput, Select, th, td, Alert, IconBtn, Spinner } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { api, errMsg } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { ref, exerciceParDefaut, viderCacheReferentiel } from '@/lib/gbe/referentiel';
import { mandatsActifs, type Session } from '@/lib/gbe/session';
import { fcfa } from '@/lib/depense/format';
import { libelleExercice, codeActionCourt } from '@/lib/creditHelpers';
import { TYPE_ACTE } from '@/lib/gbe/statuts';
import ArboModal, { type ElementArbo, type NiveauArbo } from '@/components/gbe/ArboModal';
import { BadgeFactice } from '@/components/gbe/Factice';
import type {
  ExpressionBesoin, ExpressionBesoinRequest, Exercice, Programme, Tache, Chapitre,
  NatureEconomique, Matiere, CreditBudgetaire, Action, Activite, ProcedureDepense, ClasseFonctionnelle,
} from '@/types/gbe';

interface LigneForm { matiereId: string; quantite: string; specifications: string }

const pad = (n: number) => String(n).padStart(2, '0');
function toLocalInput(iso?: string): string {
  const d = iso ? new Date(iso) : (() => { const x = new Date(); x.setDate(x.getDate() + 14); x.setHours(12, 0, 0, 0); return x; })();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function BesoinForm({ session, existant }: { session: Session; existant?: ExpressionBesoin }) {
  const router = useRouter();
  const mandats = useMemo(
    () => mandatsActifs(session.ctx).filter(m => (m.roleSysteme ?? '').startsWith('ORDONNATEUR') || m.roleSysteme === 'MINISTRE'),
    [session],
  );
  const mandatsUtiles = mandats.length > 0 ? mandats : mandatsActifs(session.ctx);

  // ── État du formulaire ──
  const [objet, setObjet] = useState(existant?.objet ?? '');
  const [cloture, setCloture] = useState(toLocalInput(existant?.dateClotureSoumission));
  const [mandatId, setMandatId] = useState('');
  const [exerciceId, setExerciceId] = useState(existant?.exerciceId ?? '');
  const [programmeId, setProgrammeId] = useState(existant?.programmeId ?? '');
  const [actionSel, setActionSel] = useState('');
  const [activiteSel, setActiviteSel] = useState('');
  const [tacheId, setTacheId] = useState(existant?.tacheId ?? '');
  const [chapitreId, setChapitreId] = useState(existant?.chapitreId ?? '');
  const [beneficiaireId, setBeneficiaireId] = useState(existant?.beneficiaireId && existant.beneficiaireId !== existant.chapitreId ? existant.beneficiaireId : '');
  const [natureId, setNatureId] = useState(existant?.natureEconomiqueId ?? '');
  const [procedureId, setProcedureId] = useState(existant?.procedureId ?? '');
  const [classeId, setClasseId] = useState(''); // information seulement : le back-end ne l'enregistre pas
  const [lignes, setLignes] = useState<LigneForm[]>(
    existant?.lignes.length
      ? [...existant.lignes].sort((a, b) => a.numeroOrdre - b.numeroOrdre).map(l => ({ matiereId: l.matiereId, quantite: String(l.quantiteDemandee), specifications: l.specifications ?? '' }))
      : [{ matiereId: '', quantite: '', specifications: '' }],
  );

  // ── Référentiel ──
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [actions, setActions] = useState<Action[]>([]);
  const [activites, setActivites] = useState<Activite[]>([]);
  const [taches, setTaches] = useState<Tache[]>([]);
  const [procedures, setProcedures] = useState<ProcedureDepense[]>([]);
  const [classes, setClasses] = useState<ClasseFonctionnelle[] | null>(null);
  const [classeErr, setClasseErr] = useState('');
  const [arboVersion, setArboVersion] = useState(0);
  const [ajout, setAjout] = useState<Exclude<NiveauArbo, 'programme'> | null>(null);
  const [ajoutMsg, setAjoutMsg] = useState('');
  const [chapitres, setChapitres] = useState<Chapitre[]>([]);
  const [natures, setNatures] = useState<NatureEconomique[]>([]);
  const [matieres, setMatieres] = useState<Matiere[]>([]);
  const [credits, setCredits] = useState<CreditBudgetaire[] | null>(null);
  const [loadingRef, setLoadingRef] = useState(true);
  const [refErr, setRefErr] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiErr, setApiErr] = useState('');
  const [saving, setSaving] = useState<'' | 'brouillon' | 'publier'>('');

  const mandat = mandatsUtiles.find(m => m.mandatId === mandatId);

  // Mandat initial : celui qui couvre le besoin existant, sinon le premier
  useEffect(() => {
    if (mandatId || mandatsUtiles.length === 0) return;
    const m = existant
      ? mandatsUtiles.find(x => x.sectionId === existant.sectionId && (!x.programmeId || x.programmeId === existant.programmeId)) ?? mandatsUtiles[0]
      : mandatsUtiles[0];
    setMandatId(m.mandatId);
  }, [mandatsUtiles, existant, mandatId]);

  // Exercices + matières (une fois)
  useEffect(() => {
    let alive = true;
    Promise.all([ref.exercices(), ref.matieres()])
      .then(([ex, mat]) => {
        if (!alive) return;
        setExercices(ex);
        setMatieres(mat);
        setExerciceId(cur => cur || exerciceParDefaut(ex)?.id || '');
      })
      .catch(e => alive && setRefErr(errMsg(e)))
      .finally(() => alive && setLoadingRef(false));
    return () => { alive = false; };
  }, []);

  // Types de dépense (procédures)
  useEffect(() => {
    let alive = true;
    ref.procedures().then(p => alive && setProcedures(p)).catch(e => alive && setRefErr(errMsg(e)));
    return () => { alive = false; };
  }, []);

  // Programmes du mandat (programme imposé, ou tous ceux de la section)
  useEffect(() => {
    if (!mandat) return;
    let alive = true;
    ref.programmesSection(mandat.sectionId)
      .then(list => {
        if (!alive) return;
        const visibles = mandat.programmeId ? list.filter(p => p.id === mandat.programmeId) : list;
        // Mandat restreint dont le programme n'est pas renvoyé par la liste : on le reconstitue
        const finale = visibles.length === 0 && mandat.programmeId
          ? [{ id: mandat.programmeId, code: mandat.programmeCode ?? '', libelleFr: mandat.programmeLibelle ?? '', sectionId: mandat.sectionId }]
          : visibles;
        setProgrammes(finale);
        setProgrammeId(cur => (cur && finale.some(p => p.id === cur) ? cur : finale.length === 1 ? finale[0].id : ''));
      })
      .catch(e => alive && setRefErr(errMsg(e)));
    ref.chapitresSection(mandat.sectionId).then(c => alive && setChapitres(c)).catch(e => alive && setRefErr(errMsg(e)));
    return () => { alive = false; };
  }, [mandat]);

  // Actions, activités et tâches du programme pour l'exercice
  useEffect(() => {
    if (!programmeId || !exerciceId) { setActions([]); setActivites([]); setTaches([]); return; }
    let alive = true;
    const echec = (e: unknown) => { if (alive) setRefErr(errMsg(e)); };
    ref.actionsProgramme(programmeId, exerciceId).then(a => alive && setActions(a)).catch(echec);
    ref.activitesProgramme(programmeId, exerciceId).then(a => alive && setActivites(a)).catch(echec);
    ref.tachesProgramme(programmeId, exerciceId)
      .then(t => { if (alive) { setTaches(t); setTacheId(cur => (t.some(x => x.id === cur) ? cur : '')); } })
      .catch(echec);
    return () => { alive = false; };
  }, [programmeId, exerciceId, arboVersion]);

  // Classification fonctionnelle de l'exercice
  useEffect(() => {
    if (!exerciceId) return;
    let alive = true;
    ref.classesExercice(exerciceId)
      .then(c => { if (alive) { setClasses(c); setClasseErr(''); setClasseId(cur => (c.some(x => x.id === cur) ? cur : '')); } })
      .catch(e => { if (alive) { setClasses([]); setClasseErr(errMsg(e)); } });
    return () => { alive = false; };
  }, [exerciceId]);

  // Natures économiques de l'exercice
  useEffect(() => {
    if (!exerciceId) return;
    let alive = true;
    ref.naturesExercice(exerciceId)
      .then(n => { if (alive) { setNatures(n); setNatureId(cur => (n.some(x => x.id === cur) ? cur : '')); } })
      .catch(e => alive && setRefErr(errMsg(e)));
    return () => { alive = false; };
  }, [exerciceId]);

  // Lignes de crédit du programme (pour vérifier l'imputation)
  useEffect(() => {
    if (!programmeId) { setCredits(null); return; }
    let alive = true;
    ref.creditsProgramme(programmeId).then(c => alive && setCredits(c)).catch(() => alive && setCredits([]));
    return () => { alive = false; };
  }, [programmeId]);

  const tache = taches.find(t => t.id === tacheId);
  // Une tâche choisie fixe son action et son activité
  const actionId = tache?.actionId ?? actionSel;
  const activiteId = tache?.activiteId ?? activiteSel;
  const action = actions.find(a => a.id === actionId);
  const activite = activites.find(a => a.id === activiteId);
  const procedure = procedures.find(p => p.id === procedureId);
  const viderArbo = () => { setActionSel(''); setActiviteSel(''); setTacheId(''); };
  // Permission exigée par le back-end pour compléter l'arborescence
  const peutCreerArbo = session.peut('MANAGE_USERS');
  function elementAjoute(msg: string, el: ElementArbo | null) {
    const niveau = ajout;
    setAjout(null);
    setAjoutMsg(msg);
    viderCacheReferentiel();
    if (el) {
      if (niveau === 'action') { setActionSel(el.id); setActiviteSel(''); setTacheId(''); setActions(l => [...l, el as Action]); }
      if (niveau === 'activite') { setActionSel(actionId); setActiviteSel(el.id); setTacheId(''); setActivites(l => [...l, el as Activite]); }
      if (niveau === 'tache') { setActionSel(actionId); setActiviteSel(activiteId); setTaches(l => [...l, el as Tache]); setTacheId(el.id); clr('tache'); }
    }
    setArboVersion(v => v + 1);
  }
  const nature = natures.find(n => n.id === natureId);
  const chapitre = chapitres.find(c => c.id === chapitreId);
  const credit = useMemo(() => credits?.find(c =>
    c.exerciceId === exerciceId && c.programmeId === programmeId && c.actionId === tache?.actionId &&
    c.chapitreId === chapitreId && c.natureEconomiqueId === natureId), [credits, exerciceId, programmeId, tache, chapitreId, natureId]);

  // ── Options des listes ──
  const opt = (id: string, code: string | undefined, libelle: string): SelectOption => ({ id, label: code ? `${code} - ${libelle}` : libelle });
  const optActions = actions.map(a => opt(a.id, codeActionCourt(a.codeAction), a.libelleFr));
  const optActivites = activites.filter(a => !actionId || a.actionId === actionId).map(a => opt(a.id, a.code, a.libelle));
  const optTaches = taches.filter(t => (!actionId || t.actionId === actionId) && (!activiteId || t.activiteId === activiteId)).map(t => opt(t.id, t.code, t.libelle));
  const optChapitres = chapitres.map(c => opt(c.id, c.codeComplet || c.codeChap, c.libelleFr));
  const optNatures = natures.map(n => opt(n.id, n.code, n.libelleFr));
  const optClasses = (classes ?? []).map(c => opt(c.id, c.code, c.libelleFr));
  // Types proposés, plus celui du besoin s'il a été désactivé depuis
  const optProcedures = procedures.filter(p => p.choisissablePourBesoin || p.id === existant?.procedureId);
  const optMatieres: SelectOption[] = matieres.map(m => ({ id: m.id, label: m.libelle, code: m.reference }));

  const clr = (...ks: string[]) => setErrors(e => (ks.some(k => k in e) ? Object.fromEntries(Object.entries(e).filter(([k]) => !ks.includes(k))) : e));
  const setL = (i: number, patch: Partial<LigneForm>) => { clr(`l${i}`, `q${i}`, 'lignes'); setLignes(ls => ls.map((l, j) => (j === i ? { ...l, ...patch } : l))); };

  // ── Validation ──
  function valider(publier: boolean): ExpressionBesoinRequest | null {
    const e: Record<string, string> = {};
    if (!objet.trim()) e.objet = 'L\'objet du besoin est obligatoire.';
    if (!tacheId) e.tache = 'Choisissez la tâche à laquelle le besoin se rattache.';
    if (!chapitreId) e.chapitre = 'Choisissez la structure émettrice.';
    if (!natureId) e.nature = 'Choisissez la nature économique.';
    const limite = cloture ? new Date(cloture) : null;
    if (publier && (!limite || limite.getTime() <= Date.now())) e.cloture = 'Pour publier, la date limite doit être dans le futur.';
    if (!publier && limite && limite.getTime() <= Date.now() && !existant) e.cloture = 'La date limite est déjà passée.';
    const vues = new Set<string>();
    lignes.forEach((l, i) => {
      if (!l.matiereId) e[`l${i}`] = 'Choisissez une matière.';
      else if (vues.has(l.matiereId)) e[`l${i}`] = 'Cette matière figure déjà sur une autre ligne.';
      vues.add(l.matiereId);
      if (!(Number(l.quantite) > 0)) e[`q${i}`] = 'Quantité > 0 requise.';
    });
    if (lignes.length === 0) e.lignes = 'Ajoutez au moins une ligne.';
    setErrors(e);
    if (Object.keys(e).length) return null;
    return {
      objet: objet.trim(),
      dateClotureSoumission: cloture ? `${cloture}:00` : undefined,
      tacheId, chapitreId,
      beneficiaireId: beneficiaireId || undefined,
      natureEconomiqueId: natureId,
      procedureId: procedureId || undefined,
      lignes: lignes.map(l => ({ matiereId: l.matiereId, quantiteDemandee: Number(l.quantite), specifications: l.specifications.trim() || undefined })),
    };
  }

  async function enregistrer(publier: boolean) {
    setApiErr('');
    const body = valider(publier);
    if (!body) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setSaving(publier ? 'publier' : 'brouillon');
    try {
      const saved = existant
        ? await api.put<ExpressionBesoin>(DEPENSE_ENDPOINTS.BESOIN(existant.id), body)
        : await api.post<ExpressionBesoin>(DEPENSE_ENDPOINTS.BESOINS(), body);
      if (publier && saved.statut === 'BROUILLON') await api.patch(DEPENSE_ENDPOINTS.BESOIN_PUBLIER(saved.id));
      const msg = publier ? 'publie' : existant ? 'modifie' : 'cree';
      router.push(`${APP_ROUTES.ORD_BESOIN_DETAIL(saved.id)}?ok=${msg}`);
    } catch (e) {
      setApiErr(errMsg(e));
      setSaving('');
    }
  }

  if (mandatsUtiles.length === 0) {
    return <Alert type="warning" title="Aucun mandat actif">Votre compte n&apos;a aucun mandat actif (section / programme). Demandez à l&apos;administrateur de vous en attribuer un pour exprimer des besoins.</Alert>;
  }

  const err = (k: string) => errors[k];
  const publie = existant?.statut === 'PUBLIEE';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 340px', gap: 20, alignItems: 'start' }} className="dossier-grid">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
        {(apiErr || refErr) && <Alert type="error" title={apiErr ? 'Enregistrement refusé' : 'Référentiel indisponible'}>{apiErr || refErr}</Alert>}
        {publie && <Alert type="info" title="Besoin déjà publié">Vous pouvez encore le modifier car aucune offre n&apos;a été déposée et la date limite n&apos;est pas atteinte. Il doit rester complet.</Alert>}

        {/* 1. Objet */}
        <Card>
          <CardHeader title="1. Objet et calendrier" accent={C.blue} subtitle="Ce que vous voulez acquérir et jusqu'à quand les fournisseurs peuvent répondre" />
          <div style={{ padding: 24, display: 'grid', gap: 16 }}>
            <Field label="Objet du besoin" required error={err('objet')}>
              <TextInput value={objet} onChange={e => { setObjet(e.target.value); clr('objet'); }} placeholder="Ex. : Acquisition de fournitures de bureau pour la DGB" maxLength={255} />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <Field label="Date et heure limites des soumissions" required error={err('cloture')} hint="Après cette date, plus aucune offre n'est acceptée.">
                <TextInput type="datetime-local" value={cloture} onChange={e => { setCloture(e.target.value); clr('cloture'); }} />
              </Field>
              <Field label="Exercice budgétaire" required>
                <Select value={exerciceId} onChange={e => { setExerciceId(e.target.value); viderArbo(); }} disabled={loadingRef || !!existant}>
                  {exercices.map(ex => <option key={ex.id} value={ex.id}>{libelleExercice(ex)}{!ex.actif ? ' (clôturé)' : ''}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Type de dépense"
              hint={procedure?.typeActe ? `Forme de l'acte : ${TYPE_ACTE[procedure.typeActe].label} (${TYPE_ACTE[procedure.typeActe].seuil}).`
                : optProcedures.length === 0 ? 'Aucun type de dépense n\'est proposé par le back-end pour un besoin.'
                : 'Facultatif. Il fixe la forme de l\'acte juridique.'}>
              <Select value={procedureId} onChange={e => setProcedureId(e.target.value)} disabled={optProcedures.length === 0}>
                <option value="">— Non précisé —</option>
                {optProcedures.map(p => <option key={p.id} value={p.id}>{p.code} - {p.libelleFr}{!p.choisissablePourBesoin ? ' (non disponible)' : ''}</option>)}
              </Select>
            </Field>
            {procedure?.typeActe && !TYPE_ACTE[procedure.typeActe].disponible && (
              <Alert type="warning">Seul le bon de commande est disponible aujourd&apos;hui côté back-end : l&apos;acte de ce type ne pourra pas encore être préparé.</Alert>
            )}
          </div>
        </Card>

        {/* 2. Imputation */}
        <Card style={{ overflow: 'visible' }}>
          <CardHeader title="2. Imputation budgétaire" accent={C.amber} subtitle="Section › Programme › Action › Activité › Tâche · Chapitre · Nature économique · Classification fonctionnelle" />
          <div style={{ padding: 24, display: 'grid', gap: 16 }}>
            {mandatsUtiles.length > 1 && (
              <Field label="Mandat (périmètre)" required hint="Vous avez plusieurs mandats : choisissez celui au titre duquel vous exprimez ce besoin.">
                <Select value={mandatId} onChange={e => { setMandatId(e.target.value); setProgrammeId(''); viderArbo(); setChapitreId(''); setBeneficiaireId(''); }}>
                  {mandatsUtiles.map(m => <option key={m.mandatId} value={m.mandatId}>{m.sectionCode ? `${m.sectionCode} - ` : ''}{m.sectionLibelle}{m.programmeLibelle ? ` — ${m.programmeLibelle}` : ' (section entière)'}</option>)}
                </Select>
              </Field>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              <Field label="Section">
                <div style={{ padding: '10px 12px', borderRadius: 8, background: C.light, border: `1.5px solid ${C.border}`, fontSize: '.86rem', color: C.sub }}>
                  {mandat ? `${mandat.sectionCode ? mandat.sectionCode + ' - ' : ''}${mandat.sectionLibelle}` : '—'}
                </div>
              </Field>
              <Field label="Programme" required>
                <Select value={programmeId} onChange={e => { setProgrammeId(e.target.value); viderArbo(); }} disabled={programmes.length <= 1}>
                  {programmes.length !== 1 && <option value="">— Choisir un programme —</option>}
                  {programmes.map(p => <option key={p.id} value={p.id}>{p.code} - {p.libelleFr}</option>)}
                </Select>
              </Field>
            </div>

            <AvecAjout titre="Ajouter une action" disabled={!programmeId || !exerciceId} onAjouter={() => setAjout('action')}>
              <SearchableSelect multiple={false} label="Action" placeholder={!programmeId ? 'Choisissez d\'abord le programme' : actions.length ? 'Rechercher une action (code ou libellé)…' : 'Aucune action pour ce programme et cet exercice'}
                options={[{ id: '', label: '— Toutes les actions —' }, ...optActions]} value={actionId} onChange={v => { setActionSel(v); setActiviteSel(''); setTacheId(''); }} disabled={!programmeId || actions.length === 0} />
            </AvecAjout>
            <AvecAjout titre={actionId ? 'Ajouter une activité' : 'Choisissez d\'abord une action'} disabled={!actionId} onAjouter={() => setAjout('activite')}>
              <SearchableSelect multiple={false} label="Activité" placeholder={!programmeId ? 'Choisissez d\'abord le programme' : optActivites.length ? 'Rechercher une activité (code ou libellé)…' : `Aucune activité pour ${actionId ? 'cette action' : 'ce programme et cet exercice'}`}
                options={[{ id: '', label: '— Toutes les activités —' }, ...optActivites]} value={activiteId} onChange={v => { setActiviteSel(v); setActionSel(activites.find(a => a.id === v)?.actionId ?? actionId); setTacheId(''); }} disabled={!programmeId || optActivites.length === 0} />
            </AvecAjout>
            <AvecAjout titre={activiteId ? 'Ajouter une tâche' : 'Choisissez d\'abord une activité'} disabled={!activiteId} onAjouter={() => setAjout('tache')}>
              <SearchableSelect multiple={false} label="Tâche *" placeholder={!programmeId ? 'Choisissez d\'abord le programme' : optTaches.length ? 'Rechercher une tâche (code ou libellé)…' : activiteId ? 'Aucune tâche pour cette activité' : actionId ? 'Aucune tâche pour cette action' : 'Aucune tâche pour ce programme et cet exercice'}
                options={optTaches} value={tacheId} onChange={v => { setTacheId(v); clr('tache'); }} error={err('tache')} disabled={!programmeId || optTaches.length === 0} />
            </AvecAjout>
            {ajoutMsg && <Alert type="success">{ajoutMsg}</Alert>}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              <SearchableSelect multiple={false} label="Structure émettrice (chapitre) *" placeholder={chapitres.length ? 'Rechercher un chapitre…' : 'Aucun chapitre pour cette section'}
                options={optChapitres} value={chapitreId} onChange={v => { setChapitreId(v); clr('chapitre'); }} error={err('chapitre')} disabled={chapitres.length === 0} />
              <SearchableSelect multiple={false} label="Au profit de (bénéficiaire)" placeholder="Par défaut : la structure émettrice"
                options={[{ id: '', label: '— Identique à la structure émettrice —' }, ...optChapitres].filter(o => o.id !== chapitreId || o.id === '')}
                value={beneficiaireId} onChange={setBeneficiaireId} disabled={chapitres.length === 0} />
            </div>

            <SearchableSelect multiple={false} label="Nature économique *" placeholder={natures.length ? 'Rechercher par code ou libellé…' : 'Aucune nature économique pour cet exercice'}
              options={optNatures} value={natureId} onChange={v => { setNatureId(v); clr('nature'); }} error={err('nature')} disabled={natures.length === 0} />

            <div>
              <SearchableSelect multiple={false} label="Classification fonctionnelle" placeholder={classes === null ? 'Chargement…' : classes.length ? 'Rechercher par code ou libellé…' : 'Aucune classe fonctionnelle pour cet exercice'}
                options={[{ id: '', label: '— Aucune —' }, ...optClasses]} value={classeId} onChange={setClasseId} disabled={!classes?.length} />
              <p style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: '.72rem', color: C.muted, marginTop: 6 }}>
                <BadgeFactice label="Choix non enregistré" title="L'expression de besoin du back-end n'a pas encore de champ pour la classification fonctionnelle." />
                La liste vient du back-end, mais l&apos;expression de besoin n&apos;a pas encore de champ pour l&apos;enregistrer.
              </p>
              {classeErr && <p style={{ fontSize: '.72rem', color: C.red, marginTop: 4 }}>{classeErr}</p>}
            </div>
          </div>
        </Card>

        {/* 3. Lignes */}
        <Card style={{ overflow: 'visible' }}>
          <CardHeader title="3. Lignes du besoin" accent={C.green}
            subtitle="Une matière par ligne, la quantité et les caractéristiques attendues. Les fournisseurs proposeront les prix." />
          {err('lignes') && <div style={{ padding: '12px 24px 0' }}><Alert type="error">{err('lignes')}</Alert></div>}
          <div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead><tr>{['#', 'Matière', 'Quantité', 'Spécifications techniques', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
              <tbody>
                {lignes.map((l, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #F0F2F5', verticalAlign: 'top' }}>
                    <td style={{ ...td, paddingTop: 40, width: 36, color: C.muted }}>{i + 1}</td>
                    <td style={{ ...td, minWidth: 260 }}>
                      <SearchableSelect multiple={false} label="" placeholder="Rechercher une matière…" options={optMatieres}
                        value={l.matiereId} onChange={v => setL(i, { matiereId: v })} error={err(`l${i}`)} />
                    </td>
                    <td style={{ ...td, width: 120, paddingTop: 30 }}>
                      <TextInput type="number" min={0} step="any" value={l.quantite} onChange={e => setL(i, { quantite: e.target.value })} placeholder="0"
                        style={err(`q${i}`) ? { borderColor: C.red } : undefined} />
                      {err(`q${i}`) && <span style={{ fontSize: '.68rem', color: C.red }}>{err(`q${i}`)}</span>}
                    </td>
                    <td style={{ ...td, minWidth: 220, paddingTop: 30 }}>
                      <TextInput value={l.specifications} onChange={e => setL(i, { specifications: e.target.value })} placeholder="Marque, format, conditionnement, garantie…" />
                    </td>
                    <td style={{ ...td, width: 44, paddingTop: 34 }}>
                      {lignes.length > 1 && <IconBtn title="Retirer la ligne" color={C.red} onClick={() => setLignes(ls => ls.filter((_, j) => j !== i))}><Icon.Trash size={14} /></IconBtn>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '14px 24px', borderTop: `1px solid ${C.border}` }}>
            <Btn small variant="outline" icon={<Icon.Plus size={14} />} onClick={() => { clr('lignes'); setLignes(ls => [...ls, { matiereId: '', quantite: '', specifications: '' }]); }}>Ajouter une ligne</Btn>
          </div>
          {matieres.length === 0 && !loadingRef && (
            <div style={{ padding: 16 }}><Alert type="warning">Le catalogue des matières est vide : demandez à l&apos;administrateur d&apos;ajouter des matières.</Alert></div>
          )}
        </Card>
      </div>

      {/* ── Récapitulatif ── */}
      <div style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Card>
          <CardHeader title="Récapitulatif" accent={C.navy} />
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, fontSize: '.82rem' }}>
            <Recap k="Objet" v={objet || '—'} />
            <Recap k="Type de dépense" v={procedure ? `${procedure.code} - ${procedure.libelleFr}` : '—'} />
            <Recap k="Action" v={action ? `${codeActionCourt(action.codeAction)} - ${action.libelleFr}` : '—'} />
            <Recap k="Activité" v={activite ? `${activite.code} - ${activite.libelle}` : '—'} />
            <Recap k="Tâche" v={tache ? `${tache.code} - ${tache.libelle}` : '—'} />
            <Recap k="Structure émettrice" v={chapitre ? `${chapitre.codeComplet || chapitre.codeChap} - ${chapitre.libelleFr}` : '—'} />
            <Recap k="Nature économique" v={nature ? `${nature.code} - ${nature.libelleFr}` : '—'} />
            <Recap k="Lignes" v={`${lignes.filter(l => l.matiereId).length} matière(s)`} />

            <div style={{ height: 1, background: C.border }} />

            {/* Contrôle de la ligne de crédit */}
            <div>
              <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 6 }}>Ligne de crédit</p>
              {!tache || !chapitreId || !natureId ? (
                <p style={{ fontSize: '.78rem', color: C.muted }}>Complétez l&apos;imputation pour vérifier les crédits disponibles.</p>
              ) : credits === null ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: C.muted }}><Spinner size={12} /> Vérification…</span>
              ) : credit ? (
                <div style={{ padding: 12, borderRadius: 10, background: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                  <p style={{ fontFamily: 'monospace', fontSize: '.76rem', fontWeight: 600, color: C.navy, wordBreak: 'break-all' }}>{credit.codeImputation}</p>
                  <p style={{ fontSize: '.76rem', color: '#166534', marginTop: 4 }}>AE disponibles : <strong>{fcfa(credit.montantAEDisponible)}</strong></p>
                  {credit.statut !== 'DISPONIBLE' && <p style={{ fontSize: '.72rem', color: C.red, marginTop: 4 }}>⚠ Crédit {credit.statut.toLowerCase()} : non consommable.</p>}
                </div>
              ) : (
                <Alert type="warning">Aucune ligne de crédit pour cette imputation. Le besoin peut être publié, mais l&apos;acte ne pourra pas être soumis au CF tant qu&apos;un crédit n&apos;est pas inscrit.</Alert>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
              {existant && existant.statut !== 'BROUILLON' ? (
                <Btn full variant="success" icon={<Icon.Check />} disabled={!!saving} onClick={() => enregistrer(false)}>
                  {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
                </Btn>
              ) : (
                <>
                  <Btn full variant="success" icon={<Icon.Megaphone />} disabled={!!saving} onClick={() => enregistrer(true)}>
                    {saving === 'publier' ? 'Publication…' : 'Enregistrer et publier'}
                  </Btn>
                  <Btn full variant="primary" icon={<Icon.Check />} disabled={!!saving} onClick={() => enregistrer(false)}>
                    {saving === 'brouillon' ? 'Enregistrement…' : existant ? 'Enregistrer le brouillon' : 'Enregistrer en brouillon'}
                  </Btn>
                </>
              )}
              <Btn full variant="ghost" href={existant ? APP_ROUTES.ORD_BESOIN_DETAIL(existant.id) : APP_ROUTES.ORD_BESOINS}>Annuler</Btn>
            </div>
          </div>
        </Card>
        <Alert type="info">Une fois publié, le besoin est visible <strong>sans compte</strong> sur le portail des besoins ouverts jusqu&apos;à sa date limite.</Alert>
      </div>

      {ajout && (
        <ArboModal niveau={ajout} sansPermission={!peutCreerArbo}
          ctx={{ exerciceId, sectionId: mandat?.sectionId ?? '', programmeId, actionId, activiteId }}
          parent={ajout === 'action' ? `Programme : ${programmes.find(p => p.id === programmeId)?.libelleFr ?? ''}`
            : ajout === 'activite' ? `Action : ${action ? `${codeActionCourt(action.codeAction)} - ${action.libelleFr}` : ''}`
            : `Activité : ${activite ? `${activite.code} - ${activite.libelle}` : ''}`}
          onClose={() => setAjout(null)} onSaved={elementAjoute} />
      )}
    </div>
  );
}

/** Liste déroulante suivie d'un bouton « Ajouter » */
function AvecAjout({ children, titre, disabled, onAjouter }: { children: React.ReactNode; titre: string; disabled: boolean; onAjouter: () => void }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
      <div style={{ paddingTop: 28 }}><Btn variant="outline" icon={<Icon.Plus size={14} />} title={titre} disabled={disabled} onClick={onAjouter}>Ajouter</Btn></div>
    </div>
  );
}

function Recap({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 2 }}>{k}</p>
      <p style={{ color: C.text, fontWeight: 500, lineHeight: 1.4, wordBreak: 'break-word' }}>{v}</p>
    </div>
  );
}
