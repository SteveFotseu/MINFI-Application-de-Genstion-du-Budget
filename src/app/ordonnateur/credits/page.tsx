'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/credits/page.tsx
// ROUTE    : /ordonnateur/credits
// RÔLE     : Liste des crédits budgétaires d'un exercice.
//
// PERMISSIONS :
//   - Tous les rôles ORDONNATEUR_* peuvent VOIR
//   - Seul ORDONNATEUR_PRINCIPAL peut CRÉER / ANNULER / MODIFIER
//
// FILTRAGE :
//   - Sélecteur d'exercice (obligatoire, l'API impose un exercice)
//   - Filtre côté front : seuls les crédits dont section+programme
//     correspondent aux mandats actifs de l'utilisateur sont affichés.
//     // TODO BACKEND : déléguer ce filtre au backend.
//
// API :
//   GET /api/v1/referentiel/exercices
//   GET /api/v1/credits/exercice/{exerciceId}
// ============================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAccessToken, getUserContext } from '@/lib/authService';
import {
  APP_ROUTES, CREDIT_ENDPOINTS, REFERENTIEL_ENDPOINTS,
  isOrdonnateurRole, canManageCredits,
} from '@/constants/auth';
import { useLibelleChapitre } from '@/lib/gbe/chapitres';
import OrdonnateurSidebar from '@/components/OrdonnateurSidebar';
import {
  formatFCFA, getStatutConfig,
  type Exercice, type Credit,
} from '@/lib/creditHelpers';

// ── Icônes ──────────────────────────────────────────────────
const IconWallet  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>;
const IconPlus    = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IconEye     = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const IconRefresh = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,4 23,11 16,11"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 11"/></svg>;
const IconUp      = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="20" x2="12" y2="4"/><polyline points="5,11 12,4 19,11"/></svg>;
const IconDown    = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19,12 12,19 5,12"/></svg>;
const IconLink    = () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>;
const IconEmpty   = () => <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>;

const Spinner = ({ size = 16, color = '#0D2B55' }: { size?: number; color?: string }) => (
  <span style={{ display: 'inline-block', width: size, height: size, flexShrink: 0, border: '2px solid rgba(0,0,0,.1)', borderTopColor: color, borderRadius: '50%', animation: 'spin .65s linear infinite' }} />
);

// ─────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────
export default function OrdonnateurCreditsPage() {
  const router = useRouter();

  const [userName,     setUserName]     = useState('');
  const [userRole,     setUserRole]     = useState('');
  const [userSubtitle, setUserSubtitle] = useState('');
  /** Liste des couples (sectionId, programmeId) sur lesquels l'utilisateur
   *  a un mandat actif. Sert au filtre client-side. */
  const [userScope,    setUserScope]    = useState<{ sectionId: string; programmeId: string | null }[]>([]);

  const [exercices,    setExercices]    = useState<Exercice[]>([]);
  const [exerciceId,   setExerciceId]   = useState<string>('');

  const [credits,      setCredits]      = useState<Credit[]>([]);
  const [loadingEx,    setLoadingEx]    = useState(true);
  const [loadingCr,    setLoadingCr]    = useState(false);
  const [search,       setSearch]       = useState('');
  const [toast,        setToast]        = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const canManage = canManageCredits(userRole);

  // ── Guard rôle ──
  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace(APP_ROUTES.LOGIN); return; }
    const ctx = getUserContext();
    if (!ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (!isOrdonnateurRole(ctx.role)) { router.replace(APP_ROUTES.DASHBOARD); return; }

    setUserName(`${ctx.firstName} ${ctx.lastName}`);
    setUserRole(ctx.role);
    setUserSubtitle(ctx.role.split('_').map(w => w[0] + w.slice(1).toLowerCase()).join(' '));

    // Extraction des couples (sectionId, programmeId) depuis les mandats du user
    type MandatLike = { sectionId?: string; programmeId?: string | null; actif?: boolean };
    const ctxAny = ctx as unknown as { mandats?: MandatLike[] };
    const scope = (ctxAny.mandats ?? [])
      .filter(m => m.actif !== false && m.sectionId)
      .map(m => ({ sectionId: m.sectionId!, programmeId: m.programmeId ?? null }));
    setUserScope(scope);
  }, [router]);

  // ── Chargement des exercices ──
  useEffect(() => {
    const loadExercices = async () => {
      setLoadingEx(true);
      try {
        const token = getAccessToken();
        const res = await fetch(REFERENTIEL_ENDPOINTS.EXERCICES, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        });
        if (!res.ok) throw new Error(`Erreur ${res.status}`);
        const data: Exercice[] = await res.json();
        setExercices(data);
        // Sélection auto du premier exercice actif
        const def = data.find(e => e.actif) ?? data[0];
        if (def) setExerciceId(def.id);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Impossible de charger les exercices.', 'error');
      } finally {
        setLoadingEx(false);
      }
    };
    loadExercices();
  }, []);

  // ── Chargement des crédits d'un exercice ──
  const loadCredits = useCallback(async (exId: string) => {
    if (!exId) return;
    setLoadingCr(true);
    try {
      const token = getAccessToken();
      const res = await fetch(CREDIT_ENDPOINTS.BY_EXERCICE(exId), {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const data: Credit[] = await res.json();
      setCredits(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Impossible de charger les crédits.', 'error');
      setCredits([]);
    } finally {
      setLoadingCr(false);
    }
  }, []);

  useEffect(() => { if (exerciceId) loadCredits(exerciceId); }, [exerciceId, loadCredits]);

  // ── Filtre par mandats + recherche ──
  const visibleCredits = useMemo(() => {
    // Filtre 1 : par mandats (côté front, à déplacer côté back idéalement)
    let list = credits;
    if (userScope.length > 0) {
      list = list.filter(c =>
        userScope.some(s =>
          s.sectionId === c.sectionId &&
          (s.programmeId === null || s.programmeId === c.programmeId)
        )
      );
    }
    // Filtre 2 : recherche texte
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        (c.codeImputation   ?? '').toLowerCase().includes(q) ||
        (c.sectionLibelle   ?? '').toLowerCase().includes(q) ||
        (c.programmeLibelle ?? '').toLowerCase().includes(q) ||
        (c.actionLibelle    ?? '').toLowerCase().includes(q) ||
        (c.chapitreLibelle  ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [credits, userScope, search]);

  const libChap = useLibelleChapitre(credits);

  // ── KPIs ──
  const totalCount   = visibleCredits.length;
  const totalAE      = visibleCredits.reduce((s, c) => s + (c.montantAE ?? 0), 0);
  const totalCP      = visibleCredits.reduce((s, c) => s + (c.montantCP ?? 0), 0);
  const cantonnesNb  = visibleCredits.filter(c => c.statut === 'CANTONNE').length;

  // ─────────────────────────────────────────────────────────────
  // RENDU
  // ─────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F6FA', fontFamily: 'var(--font-body)' }}>

      <OrdonnateurSidebar active="credits" userName={userName} userSubtitle={userSubtitle} count={totalCount} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        {/* Topbar */}
        <header style={{ background: '#fff', height: 64, padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E8ECF0', position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 1px 8px rgba(0,0,0,.06)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: '#0D2B55', lineHeight: 1 }}>Gestion des crédits budgétaires</h1>
            <p style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 2 }}>
              {canManage
                ? 'Créer, suivre et gérer les crédits de votre périmètre'
                : 'Consulter les crédits de votre périmètre (lecture seule)'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => loadCredits(exerciceId)} disabled={!exerciceId || loadingCr}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', border: '1.5px solid #E8ECF0', borderRadius: 8, background: '#fff', cursor: !exerciceId || loadingCr ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)', fontSize: '.82rem', color: '#4A5568' }}>
              <IconRefresh /> Rafraîchir
            </button>
            {canManage && (
              <Link href={APP_ROUTES.ORD_CREATE_CREDIT} style={{ textDecoration: 'none' }}>
                <button style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', border: 'none', borderRadius: 8, background: 'linear-gradient(135deg, #007A3D, #005A2D)', color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '.875rem', fontWeight: 600, boxShadow: '0 4px 14px rgba(0,122,61,.25)' }}>
                  <IconPlus /> Nouveau crédit
                </button>
              </Link>
            )}
          </div>
        </header>

        {/* Bande tricolore */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 4 }}>
          <div style={{ background: '#007A3D' }} />
          <div style={{ background: '#CE1126', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="6" height="6" viewBox="0 0 24 24"><polygon fill="#FCD116" points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>
          </div>
          <div style={{ background: '#FCD116' }} />
        </div>

        <main style={{ flex: 1, padding: '28px 32px 60px', overflowY: 'auto' }}>

          {/* Bandeau sélection exercice */}
          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #E8ECF0', boxShadow: '0 2px 12px rgba(0,0,0,.05)', padding: 18, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 220 }}>
              <p style={{ fontSize: '.7rem', color: '#8E9BAA', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 6 }}>Exercice budgétaire</p>
              {loadingEx ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#8E9BAA', fontSize: '.85rem' }}>
                  <Spinner size={14} /> Chargement des exercices…
                </div>
              ) : exercices.length === 0 ? (
                <p style={{ fontSize: '.85rem', color: '#8E9BAA', fontStyle: 'italic' }}>Aucun exercice disponible.</p>
              ) : (
                <select value={exerciceId} onChange={e => setExerciceId(e.target.value)}
                  style={{
                    height: 42, padding: '0 14px', border: '1.5px solid #E8ECF0', borderRadius: 10,
                    fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: '#0D2B55',
                    outline: 'none', background: '#fff', cursor: 'pointer', minWidth: 280,
                    appearance: 'none' as const,
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%230D2B55' stroke-width='2'%3E%3Cpolyline points='6,9 12,15 18,9'/%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 14px center', paddingRight: 36,
                  }}>
                  {exercices.map(ex => (
                    <option key={ex.id} value={ex.id}>
                      {ex.codeExercice} - {ex.annee}{!ex.actif ? ' (clôturé)' : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Recherche */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8E9BAA" strokeWidth="2" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                placeholder="Rechercher un crédit…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ height: 42, padding: '0 14px 0 36px', border: '1.5px solid #E8ECF0', borderRadius: 10, fontFamily: 'var(--font-body)', fontSize: '.875rem', width: 280, outline: 'none' }}
              />
            </div>
          </div>

          {/* KPIs */}
          {!loadingCr && credits.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
              {[
                { label: 'Total crédits',     value: totalCount.toString(),         color: '#0D2B55', icon: <IconWallet />, suffix: '' },
                { label: 'Montant AE total',  value: formatFCFA(totalAE, false),    color: '#007A3D', icon: <IconUp />,     suffix: 'FCFA' },
                { label: 'Montant CP total',  value: formatFCFA(totalCP, false),    color: '#1D4ED8', icon: <IconDown />,   suffix: 'FCFA' },
                { label: 'Cantonnés',         value: cantonnesNb.toString(),        color: '#7C3AED', icon: <IconLink />,   suffix: '' },
              ].map((k, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,.06)', border: '1px solid #E8ECF0', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: k.color }} />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <p style={{ fontSize: '.75rem', color: '#8E9BAA' }}>{k.label}</p>
                    <span style={{ color: k.color, opacity: .7 }}>{k.icon}</span>
                  </div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: k.suffix ? '1.3rem' : '2rem', fontWeight: 700, color: k.color, lineHeight: 1, wordBreak: 'break-word' }}>
                    {k.value}
                    {k.suffix && <span style={{ fontSize: '.7rem', fontWeight: 500, marginLeft: 6, color: '#8E9BAA' }}>{k.suffix}</span>}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Tableau des crédits */}
          <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8ECF0', boxShadow: '0 2px 12px rgba(0,0,0,.05)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #E8ECF0' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: '#0D2B55' }}>Crédits de l&apos;exercice</h2>
              <p style={{ fontSize: '.75rem', color: '#8E9BAA', marginTop: 2 }}>
                {visibleCredits.length} crédit{visibleCredits.length > 1 ? 's' : ''} affiché{visibleCredits.length > 1 ? 's' : ''}
                {userScope.length > 0 && credits.length !== visibleCredits.length && (
                  <span style={{ marginLeft: 8, color: '#D97706' }}>· Filtré selon vos affectations ({credits.length - visibleCredits.length} masqué{credits.length - visibleCredits.length > 1 ? 's' : ''})</span>
                )}
              </p>
            </div>

            {loadingCr ? (
              <div style={{ padding: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, color: '#8E9BAA' }}>
                <Spinner size={36} color="#0D2B55" />
                <p style={{ fontSize: '.875rem' }}>Chargement des crédits…</p>
              </div>
            ) : visibleCredits.length === 0 ? (
              <div style={{ padding: '60px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, color: '#8E9BAA' }}>
                <div style={{ color: '#D1D8E0' }}><IconEmpty /></div>
                <p style={{ fontSize: '.9rem', fontWeight: 600, color: '#4A5568' }}>
                  {search ? 'Aucun résultat pour cette recherche' : 'Aucun crédit pour cet exercice'}
                </p>
                {!search && canManage && (
                  <Link href={APP_ROUTES.ORD_CREATE_CREDIT} style={{ textDecoration: 'none' }}>
                    <button style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 7, padding: '9px 18px', border: 'none', borderRadius: 8, background: '#007A3D', color: '#fff', cursor: 'pointer', fontSize: '.82rem', fontWeight: 600 }}>
                      <IconPlus /> Créer le premier crédit
                    </button>
                  </Link>
                )}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#F8F9FB' }}>
                      {['Code Imputation', 'Section / Programme', 'Action', 'Chapitre', 'Montant AE', 'Montant CP', 'Statut', ''].map(col => (
                        <th key={col} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '.7rem', fontWeight: 600, color: '#8E9BAA', letterSpacing: '.06em', textTransform: 'uppercase', borderBottom: '1px solid #E8ECF0', whiteSpace: 'nowrap' }}>
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCredits.map((c, idx) => {
                      const statut = getStatutConfig(c.statut);
                      return (
                        <tr key={c.id}
                          style={{
                            borderBottom: idx < visibleCredits.length - 1 ? '1px solid #F0F2F5' : 'none',
                            cursor: 'pointer', transition: 'background .15s',
                          }}
                          onClick={() => router.push(APP_ROUTES.ORD_CREDIT_DETAIL(c.id))}
                          onMouseEnter={e => { e.currentTarget.style.background = '#F8F9FB'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                        >
                          <td style={{ padding: '14px 16px' }}>
                            <p style={{ fontFamily: 'monospace', fontSize: '.85rem', fontWeight: 600, color: '#0D2B55' }}>
                              {c.codeImputation}
                            </p>
                            {c.creditParentCodeImputation && (
                              <p style={{ fontSize: '.66rem', color: '#7C3AED', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                                <IconLink /> Parent : <code style={{ background: '#F0F2F5', padding: '1px 4px', borderRadius: 3 }}>{c.creditParentCodeImputation}</code>
                              </p>
                            )}
                          </td>
                          <td style={{ padding: '14px 16px', maxWidth: 240 }}>
                            <p style={{ fontSize: '.82rem', fontWeight: 600, color: '#0D2B55' }}>{c.sectionLibelle}</p>
                            <p style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 1 }}>
                              <code style={{ background: '#F0F2F5', padding: '1px 5px', borderRadius: 3, fontSize: '.7rem' }}>{c.programmeCode}</code> {c.programmeLibelle}
                            </p>
                          </td>
                          <td style={{ padding: '14px 16px', fontSize: '.78rem', color: '#4A5568', maxWidth: 180 }}>
                            {c.actionLibelle}
                          </td>
                          <td style={{ padding: '14px 16px', fontSize: '.78rem', color: '#4A5568', maxWidth: 180 }}>
                            {libChap(c)}
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                            <p style={{ fontFamily: 'monospace', fontSize: '.82rem', fontWeight: 600, color: '#007A3D' }}>
                              {formatFCFA(c.montantAE, false)}
                            </p>
                            <p style={{ fontFamily: 'monospace', fontSize: '.66rem', color: '#8E9BAA', marginTop: 1 }}>
                              Dispo : {formatFCFA(c.montantAEDisponible, false)}
                            </p>
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                            <p style={{ fontFamily: 'monospace', fontSize: '.82rem', fontWeight: 600, color: '#1D4ED8' }}>
                              {formatFCFA(c.montantCP, false)}
                            </p>
                            <p style={{ fontFamily: 'monospace', fontSize: '.66rem', color: '#8E9BAA', marginTop: 1 }}>
                              Dispo : {formatFCFA(c.montantCPDisponible, false)}
                            </p>
                          </td>
                          <td style={{ padding: '14px 16px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', padding: '3px 10px', borderRadius: 999, fontSize: '.7rem', fontWeight: 600, background: statut.bg, color: statut.color, border: `1px solid ${statut.border}`, whiteSpace: 'nowrap' }}>
                              {statut.label}
                            </span>
                          </td>
                          <td style={{ padding: '14px 16px' }} onClick={e => e.stopPropagation()}>
                            <Link href={APP_ROUTES.ORD_CREDIT_DETAIL(c.id)} style={{ textDecoration: 'none' }}>
                              <button title="Voir le détail" style={{ width: 30, height: 30, border: '1px solid #0D2B5520', borderRadius: 6, background: '#EFF6FF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0D2B55' }}>
                                <IconEye />
                              </button>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 2000, display: 'flex', alignItems: 'center', gap: 10, padding: '14px 20px', borderRadius: 10, background: toast.type === 'success' ? '#0D2B55' : '#CE1126', color: '#fff', fontSize: '.85rem', fontWeight: 500, boxShadow: '0 8px 32px rgba(0,0,0,.25)', animation: 'fadeSlideDown .3s ease' }}>
          {toast.type === 'success' ? '✅' : '❌'} {toast.msg}
        </div>
      )}
    </div>
  );
}