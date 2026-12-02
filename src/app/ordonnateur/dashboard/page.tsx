'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/dashboard/page.tsx
// ROUTE    : /ordonnateur/dashboard
// RÔLE     : Tableau de bord pour les ordonnateurs.
//
// v3 : chiffres et listes des expressions de besoin (back-end).
//       GET /besoins (toutes les pages du périmètre)
//
// v2 : utilise OrdonnateurSidebar (3 entrées : Dashboard,
//      Mes imputations, Gérer les crédits) au lieu du
//      RoleSidebar générique. Permet d'accéder aux crédits.
// ============================================================

import React, { useCallback, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAccessToken, getUserContext } from '@/lib/authService';
import { APP_ROUTES, isOrdonnateurRole, canManageCredits } from '@/constants/auth';
import OrdonnateurSidebar from '@/components/OrdonnateurSidebar';
import { DEPENSE_ENDPOINTS } from '@/constants/auth';
import { toutesLesPages } from '@/lib/api';
import { STATUT_BESOIN } from '@/lib/gbe/statuts';
import { dateCourte } from '@/lib/depense/format';
import { useApi, LoadError, StatusPill, Echeance, rowHover } from '@/components/gbe/widgets';
import { Card, CardHeader, EmptyState, Loading, ProgressBar, th, td } from '@/components/depense/ui';
import { BadgeFactice } from '@/components/gbe/Factice';
import type { ExpressionBesoin, StatutBesoin } from '@/types/gbe';

// ── Icônes ──────────────────────────────────────────────────
const IconPlus    = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IconEdit    = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const IconClock   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>;
const IconCheck   = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20,6 9,17 4,12"/></svg>;
const IconList    = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IconEye     = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>;
const IconWallet  = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>;
const IconArrow   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12,5 19,12 12,19"/></svg>;
const IconClock2  = () => <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>;

// ─────────────────────────────────────────────────────────────
// COMPOSANT PRINCIPAL
// ─────────────────────────────────────────────────────────────
export default function OrdonnateurDashboardPage() {
  const router = useRouter();
  const [userName,     setUserName]     = useState('');
  const [userRole,     setUserRole]     = useState('');
  const [userSubtitle, setUserSubtitle] = useState('Ordonnateur');

  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.replace(APP_ROUTES.LOGIN); return; }
    const ctx = getUserContext();
    if (!ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (!isOrdonnateurRole(ctx.role)) { router.replace(APP_ROUTES.DASHBOARD); return; }

    setUserName(`${ctx.firstName} ${ctx.lastName}`);
    setUserRole(ctx.role);
    setUserSubtitle(ctx.role.split('_').map(w => w[0] + w.slice(1).toLowerCase()).join(' '));
  }, [router]);

  const ACCENT = '#007A3D';
  const canManage = canManageCredits(userRole);

  // ── Expressions de besoin du périmètre (back-end) ──
  const loader = useCallback(() => toutesLesPages<ExpressionBesoin>(page => DEPENSE_ENDPOINTS.BESOINS({ page, size: 100, sort: 'reference,desc' })), []);
  const { data: besoins, loading, error, reload } = useApi(userRole ? loader : null, [userRole, loader]);
  const nb = (s: StatutBesoin) => (besoins ? besoins.filter(b => b.statut === s).length : '—');
  const recents = (besoins ?? []).slice(0, 6);
  const echeances = (besoins ?? []).filter(b => b.statut === 'PUBLIEE')
    .sort((a, b) => (a.dateClotureSoumission ?? '').localeCompare(b.dateClotureSoumission ?? '')).slice(0, 5);
  const compter = (cle: (b: ExpressionBesoin) => string) => Object.entries((besoins ?? []).reduce<Record<string, number>>((t, b) => { const k = cle(b); t[k] = (t[k] ?? 0) + 1; return t; }, {})).sort((a, b) => b[1] - a[1]);
  const parType = compter(b => [b.procedureCode, b.procedureLibelle].filter(Boolean).join(' - ') || 'Type non précisé');
  const parStatut = (Object.keys(STATUT_BESOIN) as StatutBesoin[]).map(s => [s, (besoins ?? []).filter(b => b.statut === s).length] as const);

  // KPIs et actions de la page
  const kpis = [
    { label: 'Brouillons',     value: nb('BROUILLON'),     color: '#8E9BAA', icon: <IconEdit />,  description: 'Besoins à compléter puis publier' },
    { label: 'Publiés',        value: nb('PUBLIEE'),       color: '#1D4ED8', icon: <IconEye />,   description: 'Besoins ouverts aux soumissions' },
    { label: 'En évaluation',  value: nb('EN_EVALUATION'), color: '#7C3AED', icon: <IconClock />, description: 'Offres à départager' },
    { label: 'Attribués',      value: nb('ATTRIBUEE'),     color: '#007A3D', icon: <IconCheck />, description: 'Offre retenue' },
  ];

  const actions: { label: string; description: string; href: string; icon: React.ReactNode; color: string; factice?: boolean }[] = [
    {
      label: 'Créer une imputation',
      description: 'Démarrer une nouvelle imputation budgétaire à partir d\'un code 26 caractères.',
      href: APP_ROUTES.ORD_IMPUTATION_NOUVELLE,
      icon: <IconPlus />, color: ACCENT, factice: true,
    },
    {
      label: 'Voir toutes mes imputations',
      description: 'Consulter la liste de vos imputations avec leur statut et leur historique.',
      href: APP_ROUTES.ORD_IMPUTATIONS,
      icon: <IconEye />, color: '#0D2B55', factice: true,
    },
    {
      label: canManage ? 'Gérer les crédits' : 'Consulter les crédits',
      description: canManage
        ? 'Créer, suivre et gérer les crédits budgétaires de votre périmètre.'
        : 'Consulter les crédits budgétaires de votre périmètre (lecture seule).',
      href: APP_ROUTES.ORD_CREDITS,
      icon: <IconWallet />, color: '#1D4ED8',
    },
    {
      label: 'Exprimer un besoin',
      description: 'Créer une expression de besoin, la publier et recevoir les offres des fournisseurs.',
      href: APP_ROUTES.ORD_BESOIN_NOUVEAU,
      icon: <IconPlus />, color: '#7C3AED',
    },
    {
      label: 'Voir toutes mes expressions de besoin',
      description: 'Filtrer par statut, publier, clôturer et retenir une offre.',
      href: APP_ROUTES.ORD_BESOINS,
      icon: <IconList />, color: '#007A3D',
    },
    {
      label: 'Suivre mes actes juridiques',
      description: 'Soumettre les projets d\'actes au CF, signer et notifier les bons de commande.',
      href: APP_ROUTES.ORD_ACTES,
      icon: <IconCheck />, color: '#D97706',
    },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F6FA', fontFamily: 'var(--font-body)' }}>

      <OrdonnateurSidebar active="dashboard" userName={userName} userSubtitle={userSubtitle} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        {/* Topbar */}
        <header style={{ background: '#fff', height: 64, padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E8ECF0', position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 1px 8px rgba(0,0,0,.06)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: '#0D2B55', lineHeight: 1 }}>Tableau de bord</h1>
            <p style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 2 }}>Suivi de vos expressions de besoin</p>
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

          {/* Bandeau bienvenue */}
          <div style={{
            background: `linear-gradient(135deg, ${ACCENT}15 0%, ${ACCENT}05 100%)`,
            border: `1px solid ${ACCENT}30`,
            borderRadius: 14,
            padding: '20px 24px',
            marginBottom: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            flexWrap: 'wrap',
          }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: '#0D2B55', marginBottom: 4 }}>
                Bonjour {userName.split(' ')[0] || ''} 👋
              </h2>
              <p style={{ fontSize: '.82rem', color: '#4A5568', marginTop: 8 }}>
                Vous êtes connecté en tant que <strong>{userSubtitle}</strong>. Depuis cet espace vous exprimez vos besoins, suivez les offres des fournisseurs et gérez vos crédits.
              </p>
            </div>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: `${ACCENT}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: ACCENT, flexShrink: 0 }}>
              <IconClock2 />
            </div>
          </div>

          {/* KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
            {kpis.map((k, i) => (
              <div key={i} style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,.06)', border: '1px solid #E8ECF0', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: k.color }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <p style={{ fontSize: '.75rem', color: '#8E9BAA' }}>{k.label}</p>
                  <span style={{ color: k.color, opacity: .7 }}>{k.icon}</span>
                </div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700, color: k.color, lineHeight: 1 }}>{k.value}</p>
                <p style={{ fontSize: '.7rem', color: '#8E9BAA', marginTop: 6 }}>{k.description}</p>
              </div>
            ))}
          </div>

          {/* Expressions de besoin */}
          {loading && !besoins ? <Loading /> : error ? <Card style={{ marginBottom: 28 }}><LoadError message={error} onRetry={reload} /></Card> : besoins && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(280px,1fr)', gap: 20, alignItems: 'start', marginBottom: 28 }} className="dossier-grid">
              <Card>
                <CardHeader title="Dernières expressions de besoin" accent={ACCENT} subtitle={`${besoins.length} besoin${besoins.length > 1 ? 's' : ''} dans votre périmètre`}
                  right={<Link href={APP_ROUTES.ORD_BESOINS} style={{ fontSize: '.78rem', color: '#0D2B55', fontWeight: 600 }}>Tout voir</Link>} />
                {recents.length === 0 ? <EmptyState title="Aucune expression de besoin" text="Exprimez votre premier besoin pour le voir apparaître ici." /> : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead><tr>{['Référence', 'Objet', 'Type de dépense', 'Statut'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                      <tbody>
                        {recents.map(b => (
                          <tr key={b.id} {...rowHover} onClick={() => router.push(APP_ROUTES.ORD_BESOIN_DETAIL(b.id))} style={{ borderTop: '1px solid #F0F2F5', cursor: 'pointer' }}>
                            <td style={{ ...td, whiteSpace: 'nowrap' }}>
                              <Link href={APP_ROUTES.ORD_BESOIN_DETAIL(b.id)} onClick={e => e.stopPropagation()} style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0D2B55', textDecoration: 'none' }}>{b.reference}</Link>
                              <p style={{ fontSize: '.7rem', color: '#8E9BAA' }}>{dateCourte(b.dateExpression)}</p>
                            </td>
                            <td style={{ ...td, fontWeight: 600, color: '#0D2B55' }}>{b.objet}</td>
                            <td style={{ ...td, fontSize: '.78rem', color: '#4A5568' }}>{[b.procedureCode, b.procedureLibelle].filter(Boolean).join(' - ') || '—'}</td>
                            <td style={td}><StatusPill s={STATUT_BESOIN[b.statut]} small /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <Card>
                  <CardHeader title="Besoins par statut" accent="#1D4ED8" />
                  <Repartition lignes={parStatut.map(([s, n]) => ({ label: STATUT_BESOIN[s].label, n, color: STATUT_BESOIN[s].dot }))} total={besoins.length} />
                </Card>
                <Card>
                  <CardHeader title="Besoins par type de dépense" accent="#7C3AED" />
                  <Repartition lignes={parType.map(([label, n]) => ({ label, n, color: '#7C3AED' }))} total={besoins.length} />
                </Card>
                <Card>
                  <CardHeader title="Prochaines dates limites" accent="#D97706" />
                  <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {echeances.length === 0 ? <p style={{ fontSize: '.8rem', color: '#8E9BAA' }}>Aucun besoin publié.</p> : echeances.map(b => (
                      <Link key={b.id} href={APP_ROUTES.ORD_BESOIN_DETAIL(b.id)} style={{ textDecoration: 'none', color: '#4A5568', fontSize: '.78rem' }}>
                        <p style={{ fontWeight: 600, color: '#0D2B55' }}>{b.reference}</p><Echeance iso={b.dateClotureSoumission} />
                      </Link>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Actions rapides */}
          <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8ECF0', boxShadow: '0 2px 12px rgba(0,0,0,.05)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #E8ECF0' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: '#0D2B55', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 4, height: 18, background: ACCENT, borderRadius: 2 }} />
                Actions rapides
              </h2>
              <p style={{ fontSize: '.75rem', color: '#8E9BAA', marginTop: 2 }}>Tâches courantes liées à votre rôle</p>
            </div>
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {actions.map((a, i) => (
                <Link key={i} href={a.href} style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'flex', alignItems: 'flex-start', gap: 14,
                    padding: 16,
                    border: '1.5px solid #E8ECF0',
                    borderRadius: 12,
                    background: '#fff',
                    cursor: 'pointer',
                    transition: 'all .15s',
                    height: '100%',
                  }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = a.color;
                      e.currentTarget.style.boxShadow = `0 4px 14px ${a.color}25`;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = '#E8ECF0';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{
                      width: 44, height: 44, borderRadius: 10,
                      background: `${a.color}15`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: a.color, flexShrink: 0,
                    }}>
                      {a.icon}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '.9rem', fontWeight: 700, color: '#0D2B55', marginBottom: 3 }}>{a.label} {a.factice && <BadgeFactice label="Données factices" title="Les imputations sont enregistrées dans ce navigateur, pas dans le back-end." />}</p>
                      <p style={{ fontSize: '.78rem', color: '#8E9BAA', lineHeight: 1.5 }}>{a.description}</p>
                    </div>
                    <span style={{ color: '#8E9BAA', flexShrink: 0, marginTop: 4 }}>
                      <IconArrow />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <p style={{ textAlign: 'center', fontSize: '.72rem', color: '#8E9BAA', marginTop: 40 }}>
            GBE – Application de Gestion du Budget de l&apos;État · Ministère des Finances du Cameroun
          </p>
        </main>
      </div>
    </div>
  );
}

function Repartition({ lignes, total }: { lignes: { label: string; n: number; color: string }[]; total: number }) {
  return (
    <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {lignes.length === 0 && <p style={{ fontSize: '.8rem', color: '#8E9BAA' }}>Aucune donnée.</p>}
      {lignes.map(l => (
        <div key={l.label}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '.78rem', color: '#4A5568', marginBottom: 4 }}><span>{l.label}</span><strong style={{ color: '#0D2B55' }}>{l.n}</strong></div>
          <ProgressBar value={l.n} max={total} color={l.color} height={6} />
        </div>
      ))}
    </div>
  );
}
