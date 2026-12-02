'use client';

// ============================================================
// FICHIER  : src/components/depense/pages.tsx
// RÔLE     : Gabarits de pages réutilisés par les 5 espaces :
//   - DossierPage    : page « détail d'un dossier »
//   - ActeurDashboard: tableau de bord d'un acteur
//                      (bienvenue, KPIs, dossiers à traiter)
// ============================================================

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ActeurDepense, DossierDepense } from '@/types/depense';
import type { DepenseState } from '@/lib/depense/workflow';
import { actionAttendue } from '@/lib/depense/workflow';
import { useDepenses } from '@/lib/depense/store';
import { ACTEURS_DEMO } from '@/data/referentielDepense';
import DepenseShell from './DepenseShell';
import DossierVue from './DossierVue';
import DossiersTable, { COL } from './DossiersTable';
import { ACTEURS, STATUTS_EXECUTION } from './config';
import { Card, CardHeader, KpiGrid, Loading, EmptyState, Btn, C, type Kpi } from './ui';
import { Icon } from './icons';

/** Dossiers concernant le fournisseur courant (offre déposée) */
export function dossiersDuFournisseur(s: DepenseState): DossierDepense[] {
  return s.dossiers.filter(d => d.soumissions.some(x => x.fournisseurId === s.currentFournisseurId));
}
export function estTitulaire(s: DepenseState, d: DossierDepense): boolean {
  return d.soumissions.find(x => x.id === d.soumissionRetenueId)?.fournisseurId === s.currentFournisseurId;
}

/** Dossiers où l'acteur doit agir (phase d'exécution uniquement) */
export function aTraiter(s: DepenseState, acteur: ActeurDepense): DossierDepense[] {
  return s.dossiers.filter(d => {
    if (!STATUTS_EXECUTION.includes(d.statut)) return false;
    const a = actionAttendue(d);
    if (!a || a.acteur !== acteur) return false;
    if (acteur === 'FOURNISSEUR') return d.statut !== 'PUBLIEE' && estTitulaire(s, d);
    return true;
  });
}

// ── Détail d'un dossier ─────────────────────────────────────
export function DossierPage({ acteur, back }: { acteur: ActeurDepense; back: { href: string; label: string } }) {
  const params = useParams<{ id: string }>();
  const { state } = useDepenses();
  const d = state?.dossiers.find(x => x.id === params?.id);

  let contenu: React.ReactNode;
  if (!state) contenu = <Loading />;
  else if (!d) contenu = (
    <Card><EmptyState title="Dossier introuvable" text="Ce dossier n'existe pas ou a été supprimé (les données de démonstration ont peut-être été réinitialisées)." action={<Btn href={back.href} icon={<Icon.Back />}>{back.label}</Btn>} /></Card>
  );
  else if (acteur === 'FOURNISSEUR' && d.statut !== 'PUBLIEE' && !d.soumissions.some(x => x.fournisseurId === state.currentFournisseurId)) contenu = (
    <Card><EmptyState title="Accès restreint" text="Cette consultation est close et vous n'y avez pas soumissionné." action={<Btn href={back.href} icon={<Icon.Back />}>{back.label}</Btn>} /></Card>
  );
  else contenu = <DossierVue dossier={d} state={state} acteur={acteur} />;

  return (
    <DepenseShell acteur={acteur} back={back} title={d ? d.objet : 'Dossier de dépense'} subtitle={d ? `${d.reference} · ${ACTEURS[acteur].label}` : undefined}>
      {contenu}
    </DepenseShell>
  );
}

// ── Tableau de bord d'un acteur ────────────────────────────
interface DashProps {
  acteur:   ActeurDepense;
  kpis:     (s: DepenseState) => Kpi[];
  liens:    { label: string; description: string; href: string; icon: React.ReactNode; color: string }[];
  actions?: React.ReactNode;
}

export function ActeurDashboard({ acteur, kpis, liens, actions }: DashProps) {
  const { state } = useDepenses();
  const cfg = ACTEURS[acteur];
  const fournisseur = state?.fournisseurs.find(f => f.id === state.currentFournisseurId);
  const nom = acteur === 'FOURNISSEUR' ? fournisseur?.raisonSociale ?? '' : ACTEURS_DEMO[acteur].nom;
  const taches = state ? aTraiter(state, acteur) : [];

  return (
    <DepenseShell acteur={acteur} title="Exécution de la dépense" subtitle={`Livraison, réception, liquidation, ordonnancement et paiement · ${cfg.label}`} actions={actions}>
      {!state ? <Loading /> : (
        <>
          {/* Bandeau bienvenue (même style que les dashboards existants) */}
          <div style={{
            background: `linear-gradient(135deg, ${cfg.color}15 0%, ${cfg.color}05 100%)`, border: `1px solid ${cfg.color}30`,
            borderRadius: 14, padding: '20px 24px', marginBottom: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap',
          }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: C.navy, marginBottom: 4 }}>
                Bonjour {acteur === 'FOURNISSEUR' ? '' : nom.split(' ')[0]} 👋 {acteur === 'FOURNISSEUR' && <span>— {nom}</span>}
              </h2>
              <p style={{ fontSize: '.82rem', color: C.sub, marginTop: 8 }}>Votre mission : <strong>{cfg.mission}</strong></p>
              {taches.length > 0
                ? <p style={{ fontSize: '.82rem', color: '#991B1B', marginTop: 8, fontWeight: 600 }}>● {taches.length} dossier{taches.length > 1 ? 's' : ''} en attente de votre action.</p>
                : <p style={{ fontSize: '.82rem', color: C.green, marginTop: 8, fontWeight: 600 }}>✔ Aucun dossier en attente de votre action.</p>}
            </div>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: `${cfg.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: cfg.color, flexShrink: 0 }}>
              {cfg.icon}
            </div>
          </div>

          <KpiGrid kpis={kpis(state)} factice />

          {/* À traiter */}
          <div style={{ marginBottom: 24 }}>
            <Card style={{ marginBottom: 0 }}>
              <CardHeader title="Dossiers à traiter" accent={C.red} subtitle="Dossiers dont la prochaine étape relève de votre rôle" />
            </Card>
            <div style={{ marginTop: -1 }}>
              <DossiersTable
                state={state} dossiers={taches} acteur={acteur} filtres={false}
                colonnes={[COL.objet(), COL.montant(), COL.statut(), COL.prochaine(acteur), COL.maj()]}
                vide={{ title: 'Rien à traiter pour le moment', text: 'Les dossiers apparaîtront ici dès qu\'une action de votre part sera requise.' }}
              />
            </div>
          </div>

          {/* Accès rapides */}
          <Card>
            <CardHeader title="Accès rapides" accent={cfg.color} subtitle="Tâches courantes liées à votre rôle" />
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
              {liens.map(a => (
                <Link key={a.href} href={a.href} style={{ textDecoration: 'none' }}>
                  <div
                    style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: 16, border: `1.5px solid ${C.border}`, borderRadius: 12, background: '#fff', height: '100%', transition: 'all .15s' }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = a.color; e.currentTarget.style.boxShadow = `0 4px 14px ${a.color}25`; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.boxShadow = 'none'; }}
                  >
                    <div style={{ width: 44, height: 44, borderRadius: 10, background: `${a.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: a.color, flexShrink: 0 }}>{a.icon}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '.9rem', fontWeight: 700, color: C.navy, marginBottom: 3 }}>{a.label}</p>
                      <p style={{ fontSize: '.78rem', color: C.muted, lineHeight: 1.5 }}>{a.description}</p>
                    </div>
                    <span style={{ color: C.muted, marginTop: 4 }}><Icon.Arrow /></span>
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </>
      )}
    </DepenseShell>
  );
}

/** Gabarit simple pour une page « liste » */
export function ListePage({ acteur, title, subtitle, actions, children }: { acteur: ActeurDepense; title: string; subtitle?: string; actions?: React.ReactNode; children: (s: DepenseState) => React.ReactNode }) {
  const { state } = useDepenses();
  return (
    <DepenseShell acteur={acteur} title={title} subtitle={subtitle} actions={actions}>
      {!state ? <Loading /> : children(state)}
    </DepenseShell>
  );
}
