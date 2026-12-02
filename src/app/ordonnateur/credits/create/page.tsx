'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/credits/create/page.tsx
// ROUTE    : /ordonnateur/credits/create
// RÔLE     : Formulaire de création d'un crédit budgétaire.
//
// FLUX EN CASCADE :
//   1. Choix exercice
//   2. Choix section (déclenche chargement programmes + chapitres)
//   3. Choix programme (déclenche chargement actions)
//   4. Choix action
//   5. Choix chapitre
//   6. Saisie AE et CP
//   7. (Optionnel) Sélection d'un crédit parent (cantonnement)
//
// PERMISSIONS : ORDONNATEUR_PRINCIPAL uniquement.
// ============================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAccessToken, getUserContext } from '@/lib/authService';
import {
  APP_ROUTES, CREDIT_ENDPOINTS, REFERENTIEL_ENDPOINTS,
  canManageCredits,
} from '@/constants/auth';
import OrdonnateurSidebar from '@/components/OrdonnateurSidebar';
import {
  formatFCFA, parseFCFA, buildImputationPreview, codeActionCourt,
  type Exercice, type Section, type Programme, type Action, type Chapitre, type Credit,
} from '@/lib/creditHelpers';
import { ref } from '@/lib/gbe/referentiel';
import { errMsg } from '@/lib/api';
import type { NatureEconomique } from '@/types/gbe';

// ── Traduction des erreurs back-end ──────────────────────────
const ERROR_MESSAGES: Record<string, string> = {
  'VALIDATION.CREDIT.EXERCICE.NOT_BLANK':  'L\'exercice est obligatoire.',
  'VALIDATION.CREDIT.SECTION.NOT_BLANK':   'La section est obligatoire.',
  'VALIDATION.CREDIT.PROGRAMME.NOT_BLANK': 'Le programme est obligatoire.',
  'VALIDATION.CREDIT.ACTION.NOT_BLANK':    'L\'action est obligatoire.',
  'VALIDATION.CREDIT.CHAPITRE.NOT_BLANK':  'Le chapitre est obligatoire.',
  'VALIDATION.CREDIT.MONTANT_AE.MIN':      'Le montant AE doit être supérieur à zéro.',
  'VALIDATION.CREDIT.MONTANT_CP.MIN':      'Le montant CP doit être supérieur à zéro.',
  'CREDIT_ALREADY_EXISTS':                 'Un crédit existe déjà pour cette ligne budgétaire.',
  'CREDIT_PARENT_NOT_FOUND':               'Le crédit parent sélectionné est introuvable.',
  'CREDIT_PARENT_INSUFFICIENT':            'Le crédit parent n\'a pas assez de montant disponible.',
  'ENTITY_NOT_FOUND':                      'Ressource introuvable. Vérifiez votre sélection.',
};

const ERROR_FIELD_MAP: Record<string, string> = {
  'VALIDATION.CREDIT.EXERCICE.NOT_BLANK':  'exerciceId',
  'VALIDATION.CREDIT.SECTION.NOT_BLANK':   'sectionId',
  'VALIDATION.CREDIT.PROGRAMME.NOT_BLANK': 'programmeId',
  'VALIDATION.CREDIT.ACTION.NOT_BLANK':    'actionId',
  'VALIDATION.CREDIT.CHAPITRE.NOT_BLANK':  'chapitreId',
  'VALIDATION.CREDIT.MONTANT_AE.MIN':      'montantAE',
  'VALIDATION.CREDIT.MONTANT_CP.MIN':      'montantCP',
  'CREDIT_PARENT_NOT_FOUND':               'creditParentId',
  'CREDIT_PARENT_INSUFFICIENT':            'creditParentId',
};

function translateError(code: string): string {
  return ERROR_MESSAGES[code] ?? `Erreur serveur : ${code}`;
}

function parseBackendError(data: Record<string, unknown>): { fieldErrors: Record<string, string>; generalError: string } {
  const fieldErrors: Record<string, string> = {};
  let generalError = '';
  if (Array.isArray(data.validationsErros)) {
    (data.validationsErros as { field?: string; code?: string; message?: string }[]).forEach(err => {
      const code  = err.code ?? err.message ?? '';
      const field = err.field ?? ERROR_FIELD_MAP[code] ?? '';
      const msg   = translateError(code);
      if (field) fieldErrors[field] = msg;
      else generalError = generalError ? `${generalError} — ${msg}` : msg;
    });
    return { fieldErrors, generalError };
  }
  if (data.code && typeof data.code === 'string') {
    const field = ERROR_FIELD_MAP[data.code];
    const msg   = translateError(data.code);
    if (field) fieldErrors[field] = msg;
    else generalError = msg;
    return { fieldErrors, generalError };
  }
  generalError = typeof data.message === 'string' ? data.message : 'Une erreur inattendue s\'est produite.';
  return { fieldErrors, generalError };
}

type Errors = Record<string, string | undefined>;

// ── Icônes ───────────────────────────────────────────────────
const IconArrowLeft = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12,19 5,12 12,5"/></svg>;
const IconCheck     = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20,6 9,17 4,12"/></svg>;
const IconCal       = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;
const IconBuilding  = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="22" x2="9" y2="18"/><line x1="15" y1="22" x2="15" y2="18"/></svg>;
const IconWallet    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>;
const IconLink      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>;
const IconAlertCircle = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;
const IconFieldError = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;

const Spinner = ({ size = 16, color = '#0D2B55' }: { size?: number; color?: string }) => (
  <span style={{ display: 'inline-block', width: size, height: size, border: '2px solid rgba(0,0,0,.1)', borderTopColor: color, borderRadius: '50%', animation: 'spin .65s linear infinite', flexShrink: 0 }} />
);

// ── UI helpers ───────────────────────────────────────────────
function Field({ label, error, required, hint, children }: { label: string; error?: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label style={{ fontSize: '.8rem', fontWeight: 600, color: '#4A5568' }}>
        {label}{required && <span style={{ color: '#CE1126', marginLeft: 3 }}>*</span>}
      </label>
      {children}
      {!error && hint && <p style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 1 }}>{hint}</p>}
      {error && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6, padding: '7px 10px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 7, marginTop: 2 }}>
          <span style={{ color: '#CE1126', flexShrink: 0, marginTop: 1 }}><IconFieldError /></span>
          <p style={{ fontSize: '.78rem', color: '#991B1B', lineHeight: 1.4 }}>{error}</p>
        </div>
      )}
    </div>
  );
}

function ErrorBanner({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <div style={{ display: 'flex', gap: 12, padding: '14px 18px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 12, marginBottom: 20 }}>
      <span style={{ color: '#CE1126', flexShrink: 0, marginTop: 2 }}><IconAlertCircle /></span>
      <div>
        {errors.length > 1
          ? <ul style={{ margin: 0, paddingLeft: 16 }}>{errors.map((e, i) => <li key={i} style={{ fontSize: '.82rem', color: '#991B1B', lineHeight: 1.5 }}>{e}</li>)}</ul>
          : <p style={{ fontSize: '.82rem', color: '#991B1B' }}>{errors[0]}</p>}
      </div>
    </div>
  );
}

const inputStyle = (hasError?: boolean, disabled?: boolean): React.CSSProperties => ({
  width: '100%', height: 44, padding: '0 14px',
  border: `1.5px solid ${hasError ? '#CE1126' : '#E8ECF0'}`,
  borderRadius: 10, fontFamily: 'var(--font-body)', fontSize: '.875rem',
  color: '#1A202C', outline: 'none', background: disabled ? '#FAFBFC' : (hasError ? '#FFF5F5' : '#fff'),
  cursor: disabled ? 'not-allowed' : 'auto',
});

const selectStyle = (hasError?: boolean, disabled?: boolean): React.CSSProperties => ({
  ...inputStyle(hasError, disabled), cursor: disabled ? 'not-allowed' : 'pointer',
  appearance: 'none' as const,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238E9BAA' stroke-width='2'%3E%3Cpolyline points='6,9 12,15 18,9'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center', paddingRight: 36,
});

// ─────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────
export default function CreateCreditPage() {
  const router = useRouter();

  const [userName,     setUserName]     = useState('');
  const [userSubtitle, setUserSubtitle] = useState('');

  // ── Référentiels ──
  const [exercices,   setExercices]   = useState<Exercice[]>([]);
  const [sections,    setSections]    = useState<Section[]>([]);
  const [programmes,  setProgrammes]  = useState<Programme[]>([]);
  const [actions,     setActions]     = useState<Action[]>([]);
  const [chapitres,   setChapitres]   = useState<Chapitre[]>([]);
  const [natures,     setNatures]     = useState<NatureEconomique[]>([]);
  const [naturesErr,  setNaturesErr]  = useState('');
  const [creditsList, setCreditsList] = useState<Credit[]>([]);

  // ── Loaders ──
  const [loadingInit,   setLoadingInit]   = useState(true);
  const [loadingProg,   setLoadingProg]   = useState(false);
  const [loadingAct,    setLoadingAct]    = useState(false);
  const [loadingChap,   setLoadingChap]   = useState(false);
  const [loadingCrList, setLoadingCrList] = useState(false);

  // ── Formulaire ──
  const [form, setForm] = useState({
    exerciceId:       '',
    sectionId:        '',
    programmeId:      '',
    actionId:         '',
    chapitreId:       '',
    natureEconomiqueId: '',
    montantAE:        '',
    montantCP:        '',
    hasParent:        false,
    creditParentId:   '',
  });

  const [errors,       setErrors]       = useState<Errors>({});
  const [bannerErrors, setBannerErrors] = useState<string[]>([]);
  const [submitting,   setSubmitting]   = useState(false);
  const [toast,        setToast]        = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type }); setTimeout(() => setToast(null), 5000);
  };

  const authH = useCallback((): Record<string, string> => ({
    'Content-Type': 'application/json', 'Accept': 'application/json',
    Authorization: `Bearer ${getAccessToken()}`,
  }), []);

  // ── Guard rôle ──
  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace(APP_ROUTES.LOGIN); return; }
    const ctx = getUserContext();
    if (!ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (!canManageCredits(ctx.role)) {
      showToast('Accès refusé : seul l\'Ordonnateur Principal peut créer un crédit.', 'error');
      setTimeout(() => router.replace(APP_ROUTES.ORD_CREDITS), 1500);
      return;
    }
    setUserName(`${ctx.firstName} ${ctx.lastName}`);
    setUserSubtitle(ctx.role.split('_').map(w => w[0] + w.slice(1).toLowerCase()).join(' '));
  }, [router]);

  // ── Charger exercices + sections au mount ──
  useEffect(() => {
    const init = async () => {
      setLoadingInit(true);
      try {
        const [exRes, secRes] = await Promise.all([
          fetch(REFERENTIEL_ENDPOINTS.EXERCICES, { headers: authH() }),
          fetch(REFERENTIEL_ENDPOINTS.SECTIONS,  { headers: authH() }),
        ]);
        const exData:  Exercice[] = exRes.ok  ? await exRes.json()  : [];
        const secData: Section[]  = secRes.ok ? await secRes.json() : [];
        setExercices(exData);
        setSections(secData);
        // Pré-sélection du premier exercice actif
        const def = exData.find(e => e.actif) ?? exData[0];
        if (def) setForm(p => ({ ...p, exerciceId: def.id }));
      } catch {
        showToast('Impossible de charger les données initiales.', 'error');
      } finally {
        setLoadingInit(false);
      }
    };
    init();
  }, [authH]);

  // ── Cascade : section change → recharger programmes + chapitres ──
  const onSectionChange = async (sectionId: string) => {
    setForm(p => ({ ...p, sectionId, programmeId: '', actionId: '', chapitreId: '' }));
    setErrors(p => ({ ...p, sectionId: undefined, programmeId: undefined, actionId: undefined, chapitreId: undefined }));
    setProgrammes([]); setActions([]); setChapitres([]);
    if (!sectionId) return;

    setLoadingProg(true); setLoadingChap(true);
    try {
      const [progRes, chapRes] = await Promise.all([
        fetch(REFERENTIEL_ENDPOINTS.PROGRAMMES_BY_SECTION(sectionId), { headers: authH() }),
        fetch(REFERENTIEL_ENDPOINTS.CHAPITRES_BY_SECTION(sectionId),  { headers: authH() }),
      ]);
      setProgrammes(progRes.ok ? await progRes.json() : []);
      setChapitres(chapRes.ok  ? await chapRes.json()  : []);
    } catch {
      showToast('Impossible de charger les programmes/chapitres.', 'error');
    } finally {
      setLoadingProg(false); setLoadingChap(false);
    }
  };

  // ── Cascade : programme change → recharger actions ──
  const onProgrammeChange = async (programmeId: string) => {
    setForm(p => ({ ...p, programmeId, actionId: '' }));
    setErrors(p => ({ ...p, programmeId: undefined, actionId: undefined }));
    setActions([]);
    if (!programmeId) return;
    setLoadingAct(true);
    try {
      const res = await fetch(REFERENTIEL_ENDPOINTS.ACTIONS_BY_PROGRAMME(programmeId), { headers: authH() });
      setActions(res.ok ? await res.json() : []);
    } catch {
      showToast('Impossible de charger les actions.', 'error');
    } finally {
      setLoadingAct(false);
    }
  };

  // ── Natures économiques de l'exercice (obligatoires pour le back-end) ──
  useEffect(() => {
    if (!form.exerciceId) return;
    let vivant = true;
    ref.naturesExercice(form.exerciceId)
      .then(n => { if (vivant) { setNatures(n); setNaturesErr(''); setForm(p => (n.some(x => x.id === p.natureEconomiqueId) ? p : { ...p, natureEconomiqueId: '' })); } })
      .catch(e => { if (vivant) { setNatures([]); setNaturesErr(errMsg(e)); } });
    return () => { vivant = false; };
  }, [form.exerciceId]);

  // ── Charger la liste des crédits parents possibles ──
  // (dès qu'on coche "hasParent" + un exercice est choisi)
  useEffect(() => {
    if (!form.hasParent || !form.exerciceId) return;
    const loadList = async () => {
      setLoadingCrList(true);
      try {
        const res = await fetch(CREDIT_ENDPOINTS.BY_EXERCICE(form.exerciceId), { headers: authH() });
        setCreditsList(res.ok ? await res.json() : []);
      } catch {
        showToast('Impossible de charger la liste des crédits parents.', 'error');
      } finally {
        setLoadingCrList(false);
      }
    };
    loadList();
  }, [form.hasParent, form.exerciceId, authH]);

  // ── Aperçu code imputation ──
  const selectedExercice  = exercices.find(e => e.id === form.exerciceId);
  const selectedSection   = sections.find(s => s.id === form.sectionId);
  const selectedProgramme = programmes.find(p => p.id === form.programmeId);
  const selectedAction    = actions.find(a => a.id === form.actionId);
  const selectedChapitre  = chapitres.find(c => c.id === form.chapitreId);

  const imputationPreview = useMemo(() => buildImputationPreview({
    codeExercice:  selectedExercice?.codeExercice,
    sectionCode:   selectedSection?.codeSection,
    programmeCode: selectedProgramme?.code,
    actionCode:    selectedAction ? codeActionCourt(selectedAction.codeAction) : undefined,
    chapitreCode:  selectedChapitre?.codeComplet,
    natureCode:    natures.find(n => n.id === form.natureEconomiqueId)?.code,
  }), [selectedExercice, selectedSection, selectedProgramme, selectedAction, selectedChapitre, natures, form.natureEconomiqueId]);

  // ── Validation ──
  function validate(): boolean {
    const e: Errors = {};
    if (!form.exerciceId)  e.exerciceId  = 'Veuillez sélectionner un exercice.';
    if (!form.sectionId)   e.sectionId   = 'Veuillez sélectionner une section.';
    if (!form.programmeId) e.programmeId = 'Veuillez sélectionner un programme.';
    if (!form.actionId)    e.actionId    = 'Veuillez sélectionner une action.';
    if (!form.chapitreId)  e.chapitreId  = 'Veuillez sélectionner un chapitre.';
    if (!form.natureEconomiqueId) e.natureEconomiqueId = 'Veuillez sélectionner une nature économique.';

    const ae = parseFCFA(form.montantAE);
    const cp = parseFCFA(form.montantCP);
    if (ae <= 0) e.montantAE = 'Le montant AE doit être supérieur à zéro.';
    if (cp <= 0) e.montantCP = 'Le montant CP doit être supérieur à zéro.';

    if (form.hasParent && !form.creditParentId) {
      e.creditParentId = 'Veuillez sélectionner un crédit parent ou décocher l\'option.';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // ── Soumettre ──
  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBannerErrors([]);
    if (!validate()) {
      setBannerErrors(['Veuillez corriger les erreurs ci-dessous.']);
      return;
    }
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        exerciceId:  form.exerciceId,
        sectionId:   form.sectionId,
        programmeId: form.programmeId,
        actionId:    form.actionId,
        chapitreId:  form.chapitreId,
        natureEconomiqueId: form.natureEconomiqueId,
        montantAE:   parseFCFA(form.montantAE),
        montantCP:   parseFCFA(form.montantCP),
      };
      if (form.hasParent && form.creditParentId) {
        payload.creditParentId = form.creditParentId;
      }
      const res  = await fetch(CREDIT_ENDPOINTS.CREATE, {
        method: 'POST', headers: authH(), body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 403) {
        setBannerErrors(['Refusé par le back-end : la permission INSCRIRE_CREDIT est requise sur cette section et ce programme.']);
        return;
      }
      if (!res.ok) {
        const { fieldErrors, generalError } = parseBackendError(data);
        if (Object.keys(fieldErrors).length > 0) {
          setErrors(prev => ({ ...prev, ...fieldErrors }));
          setBannerErrors(Object.values(fieldErrors));
        } else {
          setBannerErrors([generalError || 'Une erreur est survenue.']);
        }
        return;
      }
      showToast('✓ Crédit créé avec succès !');
      setTimeout(() => router.push(APP_ROUTES.ORD_CREDITS), 1500);
    } catch {
      setBannerErrors(['Impossible de joindre le serveur. Vérifiez votre connexion.']);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F6FA', fontFamily: 'var(--font-body)' }}>

      <OrdonnateurSidebar active="credits" userName={userName} userSubtitle={userSubtitle} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ background: '#fff', height: 64, padding: '0 32px', display: 'flex', alignItems: 'center', gap: 16, borderBottom: '1px solid #E8ECF0', position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 1px 8px rgba(0,0,0,.06)' }}>
          <Link href={APP_ROUTES.ORD_CREDITS} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '7px 14px', border: '1.5px solid #E8ECF0', borderRadius: 8, textDecoration: 'none', fontSize: '.82rem', color: '#4A5568' }}>
            <IconArrowLeft /> Retour
          </Link>
          <div style={{ width: 1, height: 20, background: '#E8ECF0' }} />
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: '#0D2B55', lineHeight: 1 }}>Nouveau crédit budgétaire</h1>
            <p style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 2 }}>Allouer une enveloppe budgétaire à une ligne</p>
          </div>
        </header>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 4 }}>
          <div style={{ background: '#007A3D' }} />
          <div style={{ background: '#CE1126', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="6" height="6" viewBox="0 0 24 24"><polygon fill="#FCD116" points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg></div>
          <div style={{ background: '#FCD116' }} />
        </div>

        <main style={{ flex: 1, padding: '32px', overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: '100%', maxWidth: 760 }}>

            {loadingInit ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '80px 20px', color: '#8E9BAA' }}>
                <Spinner size={36} />
                <p>Chargement des données…</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <ErrorBanner errors={bannerErrors} />

                {/* BLOC 1 : Exercice */}
                <div style={cardStyle}>
                  <div style={cardHeaderStyle}>
                    <div style={stepBadge('#0D2B55')}><IconCal /></div>
                    <div>
                      <h2 style={cardTitle}>Exercice budgétaire</h2>
                      <p style={cardSub}>Année du budget concerné par ce crédit</p>
                    </div>
                  </div>
                  <div style={{ padding: 24 }}>
                    <Field label="Exercice" required error={errors.exerciceId}>
                      <select style={selectStyle(!!errors.exerciceId)} value={form.exerciceId}
                        onChange={e => setForm(p => ({ ...p, exerciceId: e.target.value }))}>
                        <option value="">— Sélectionner un exercice —</option>
                        {exercices.map(ex => (
                          <option key={ex.id} value={ex.id}>
                            {ex.codeExercice} - {ex.annee}{!ex.actif ? ' (clôturé)' : ''}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                </div>

                {/* BLOC 2 : Ligne budgétaire (cascade) */}
                <div style={{ ...cardStyle, marginTop: 20 }}>
                  <div style={cardHeaderStyle}>
                    <div style={stepBadge('#7C3AED')}><IconBuilding /></div>
                    <div>
                      <h2 style={cardTitle}>Ligne budgétaire</h2>
                      <p style={cardSub}>Section, programme, action, chapitre et nature économique concernés</p>
                    </div>
                  </div>
                  <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>

                    <Field label="Section" required error={errors.sectionId}>
                      <select style={selectStyle(!!errors.sectionId)} value={form.sectionId}
                        onChange={e => onSectionChange(e.target.value)}>
                        <option value="">— Sélectionner une section —</option>
                        {sections.map(s => (
                          <option key={s.id} value={s.id}>{s.codeSection} - {s.libelleFr}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Programme" required error={errors.programmeId}
                      hint={!form.sectionId ? 'Choisissez d\'abord une section.' : (loadingProg ? 'Chargement…' : `${programmes.length} programme(s) disponible(s)`)}>
                      <select style={selectStyle(!!errors.programmeId, !form.sectionId || loadingProg)}
                        value={form.programmeId} disabled={!form.sectionId || loadingProg}
                        onChange={e => onProgrammeChange(e.target.value)}>
                        <option value="">— Sélectionner un programme —</option>
                        {programmes.map(p => (
                          <option key={p.id} value={p.id}>{p.code} - {p.libelleFr}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Action" required error={errors.actionId}
                      hint={!form.programmeId ? 'Choisissez d\'abord un programme.' : (loadingAct ? 'Chargement…' : `${actions.length} action(s) disponible(s)`)}>
                      <select style={selectStyle(!!errors.actionId, !form.programmeId || loadingAct)}
                        value={form.actionId} disabled={!form.programmeId || loadingAct}
                        onChange={e => { setForm(p => ({ ...p, actionId: e.target.value })); setErrors(p => ({ ...p, actionId: undefined })); }}>
                        <option value="">— Sélectionner une action —</option>
                        {actions.map(a => (
                          <option key={a.id} value={a.id}>{codeActionCourt(a.codeAction)} - {a.libelleFr}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Chapitre" required error={errors.chapitreId}
                      hint={!form.sectionId ? 'Choisissez d\'abord une section.' : (loadingChap ? 'Chargement…' : `${chapitres.length} chapitre(s) disponible(s)`)}>
                      <select style={selectStyle(!!errors.chapitreId, !form.sectionId || loadingChap)}
                        value={form.chapitreId} disabled={!form.sectionId || loadingChap}
                        onChange={e => { setForm(p => ({ ...p, chapitreId: e.target.value })); setErrors(p => ({ ...p, chapitreId: undefined })); }}>
                        <option value="">— Sélectionner un chapitre —</option>
                        {chapitres.map(c => (
                          <option key={c.id} value={c.id}>{c.codeComplet} - {c.libelleFr}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Nature économique" required error={errors.natureEconomiqueId || naturesErr}
                      hint={!form.exerciceId ? 'Choisissez d\'abord un exercice.' : `${natures.length} nature(s) disponible(s) pour l'exercice`}>
                      <select style={selectStyle(!!errors.natureEconomiqueId, natures.length === 0)}
                        value={form.natureEconomiqueId} disabled={natures.length === 0}
                        onChange={e => { setForm(p => ({ ...p, natureEconomiqueId: e.target.value })); setErrors(p => ({ ...p, natureEconomiqueId: undefined })); }}>
                        <option value="">— Sélectionner une nature économique —</option>
                        {natures.map(n => (
                          <option key={n.id} value={n.id}>{n.code} - {n.libelleFr}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                </div>

                {/* APERÇU CODE IMPUTATION */}
                <div style={{ marginTop: 20, padding: 18, background: '#fff', border: '1.5px dashed #0D2B55', borderRadius: 12 }}>
                  <p style={{ fontSize: '.68rem', color: '#8E9BAA', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 8 }}>
                    🔗 Code d&apos;imputation (généré automatiquement)
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontFamily: 'monospace', fontSize: '1.05rem', fontWeight: 700, color: '#0D2B55' }}>
                    {imputationPreview}
                  </div>
                  <p style={{ fontSize: '.7rem', color: '#8E9BAA', marginTop: 8, lineHeight: 1.5 }}>
                    Format : <strong>Code exercice · Section · Programme · Action · Chapitre · Nature économique</strong>. Aperçu calculé dans cette page : le code définitif sera assigné par le système après création.
                  </p>
                </div>

                {/* BLOC 3 : Montants */}
                <div style={{ ...cardStyle, marginTop: 20 }}>
                  <div style={cardHeaderStyle}>
                    <div style={stepBadge('#007A3D')}><IconWallet /></div>
                    <div>
                      <h2 style={cardTitle}>Montants alloués</h2>
                      <p style={cardSub}>Autorisation d&apos;Engagement et Crédit de Paiement</p>
                    </div>
                  </div>
                  <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>

                    <Field label="Montant AE (Autorisation d'Engagement)" required error={errors.montantAE}
                      hint="Plafond des engagements pluriannuels. Saisir le montant en FCFA.">
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          style={{ ...inputStyle(!!errors.montantAE), paddingRight: 60, fontFamily: 'monospace', fontSize: '1rem', fontWeight: 600 }}
                          placeholder="Ex : 1 000 000 000"
                          value={form.montantAE ? formatFCFA(parseFCFA(form.montantAE), false) : ''}
                          onChange={e => {
                            const raw = e.target.value;
                            setForm(p => ({ ...p, montantAE: raw }));
                            setErrors(p => ({ ...p, montantAE: undefined }));
                          }}
                        />
                        <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: '.78rem', color: '#8E9BAA', fontWeight: 600 }}>FCFA</span>
                      </div>
                    </Field>

                    <Field label="Montant CP (Crédit de Paiement)" required error={errors.montantCP}
                      hint="Plafond des décaissements de l'année. Saisir le montant en FCFA.">
                      <div style={{ position: 'relative' }}>
                        <input
                          type="text"
                          style={{ ...inputStyle(!!errors.montantCP), paddingRight: 60, fontFamily: 'monospace', fontSize: '1rem', fontWeight: 600 }}
                          placeholder="Ex : 800 000 000"
                          value={form.montantCP ? formatFCFA(parseFCFA(form.montantCP), false) : ''}
                          onChange={e => {
                            const raw = e.target.value;
                            setForm(p => ({ ...p, montantCP: raw }));
                            setErrors(p => ({ ...p, montantCP: undefined }));
                          }}
                        />
                        <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', fontSize: '.78rem', color: '#8E9BAA', fontWeight: 600 }}>FCFA</span>
                      </div>
                    </Field>
                  </div>
                </div>

                {/* BLOC 4 : Cantonnement (optionnel) */}
                <div style={{ ...cardStyle, marginTop: 20 }}>
                  <div style={cardHeaderStyle}>
                    <div style={stepBadge('#1D4ED8')}><IconLink /></div>
                    <div>
                      <h2 style={cardTitle}>Cantonnement (optionnel)</h2>
                      <p style={cardSub}>Lier ce crédit à un crédit parent existant</p>
                    </div>
                  </div>
                  <div style={{ padding: 24 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', userSelect: 'none' }}>
                      <span style={{
                        width: 18, height: 18, borderRadius: 4,
                        border: `2px solid ${form.hasParent ? '#0D2B55' : '#D1D8E0'}`,
                        background: form.hasParent ? '#0D2B55' : '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        {form.hasParent && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><polyline points="20,6 9,17 4,12"/></svg>}
                      </span>
                      <input type="checkbox" checked={form.hasParent}
                        onChange={e => {
                          setForm(p => ({ ...p, hasParent: e.target.checked, creditParentId: '' }));
                          setErrors(p => ({ ...p, creditParentId: undefined }));
                        }}
                        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }} />
                      <span style={{ fontSize: '.875rem', color: '#0D2B55', fontWeight: 500 }}>
                        Ce crédit dépend d&apos;un crédit parent (cantonnement)
                      </span>
                    </label>

                    {form.hasParent && (
                      <div style={{ marginTop: 16, animation: 'fadeSlideDown .2s ease' }}>
                        <Field label="Crédit parent" required error={errors.creditParentId}
                          hint={loadingCrList ? 'Chargement…' : `${creditsList.length} crédit(s) disponible(s) sur cet exercice`}>
                          <select style={selectStyle(!!errors.creditParentId, loadingCrList || !form.exerciceId)}
                            value={form.creditParentId} disabled={loadingCrList || !form.exerciceId}
                            onChange={e => { setForm(p => ({ ...p, creditParentId: e.target.value })); setErrors(p => ({ ...p, creditParentId: undefined })); }}>
                            <option value="">— Sélectionner un crédit parent —</option>
                            {creditsList.map(c => (
                              <option key={c.id} value={c.id}>
                                {c.codeImputation} ({formatFCFA(c.montantAE, false)} FCFA)
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bouton soumettre */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
                  <Link href={APP_ROUTES.ORD_CREDITS} style={{ textDecoration: 'none' }}>
                    <button type="button" style={{ padding: '14px 22px', border: '1.5px solid #E8ECF0', borderRadius: 10, background: '#fff', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '.9rem', fontWeight: 600, color: '#4A5568' }}>
                      Annuler
                    </button>
                  </Link>
                  <button type="submit" disabled={submitting}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '14px 32px', border: 'none', borderRadius: 10, background: submitting ? '#8E9BAA' : 'linear-gradient(135deg, #007A3D, #005A2D)', color: '#fff', cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)', fontSize: '.95rem', fontWeight: 700, boxShadow: submitting ? 'none' : '0 4px 16px rgba(0,122,61,.25)' }}>
                    {submitting
                      ? <><Spinner color="#fff" /> Création…</>
                      : <><IconCheck /> Créer le crédit</>
                    }
                  </button>
                </div>
              </form>
            )}
          </div>
        </main>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 2000, display: 'flex', alignItems: 'center', gap: 10, padding: '14px 20px', borderRadius: 10, background: toast.type === 'success' ? '#0D2B55' : '#CE1126', color: '#fff', fontSize: '.85rem', fontWeight: 500, boxShadow: '0 8px 32px rgba(0,0,0,.25)', maxWidth: 440 }}>
          {toast.type === 'success' ? '✅' : '❌'} {toast.msg}
        </div>
      )}
    </div>
  );
}

const cardStyle: React.CSSProperties = { background: '#fff', borderRadius: 14, border: '1px solid #E8ECF0', boxShadow: '0 2px 12px rgba(0,0,0,.05)', overflow: 'hidden' };
const cardHeaderStyle: React.CSSProperties = { padding: '18px 24px', borderBottom: '1px solid #E8ECF0', display: 'flex', alignItems: 'center', gap: 12 };
const cardTitle: React.CSSProperties = { fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: '#0D2B55' };
const cardSub:   React.CSSProperties = { fontSize: '.75rem', color: '#8E9BAA', marginTop: 2 };
const stepBadge = (color: string): React.CSSProperties => ({ width: 34, height: 34, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 });