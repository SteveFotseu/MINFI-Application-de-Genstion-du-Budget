'use client';

// ============================================================
// FICHIER  : src/components/depense/DepenseShell.tsx
// RÔLE     : Gabarit des pages « exécution de la dépense »
//            (livraison, PV, liquidation, ordonnancement,
//            paiement) qui n'ont pas encore d'API : elles
//            fonctionnent en MODE DÉMONSTRATION (données locales).
//
//   Elles utilisent la MÊME sidebar que les pages connectées
//   du rôle (OrdonnateurSidebar / RoleSidebar + nav.tsx), la
//   même topbar et la bande tricolore, avec en plus un bandeau
//   « Démonstration » bien visible.
// ============================================================

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ActeurDepense } from '@/types/depense';
import RoleSidebar from '@/components/RoleSidebar';
import OrdonnateurSidebar from '@/components/OrdonnateurSidebar';
import { ESPACES, sidebarItems } from '@/components/gbe/nav';
import { Tricolore } from '@/components/gbe/AppShell';
import { libelleRole } from '@/lib/gbe/session';
import { getUserContext } from '@/lib/authService';
import { Icon } from './icons';
import { C } from './ui';
import { useDepenses } from '@/lib/depense/store';
import { ACTEURS_DEMO } from '@/data/referentielDepense';

interface Props {
  acteur:     ActeurDepense;
  title:      string;
  subtitle?:  React.ReactNode;
  actions?:   React.ReactNode;
  back?:      { href: string; label: string };
  children:   React.ReactNode;
}

/** Acteur du module démo → espace (menu) de l'application */
const ESPACE_DE: Record<Exclude<ActeurDepense, 'ORDONNATEUR'>, keyof typeof ESPACES> = {
  FOURNISSEUR: 'FOURNISSEUR',
  COMPTABLE_MATIERE: 'COMPTABLE_MATIERE',
  CONTROLEUR_FINANCIER: 'CONTROLEUR_FINANCIER',
  COMPTABLE_PUBLIC: 'COMPTABLE',
};

/** Entrée de menu active : celle dont l'URL est le plus long préfixe du chemin */
function cleActive(espace: keyof typeof ESPACES, pathname: string, defaut: string): string {
  const it = ESPACES[espace].items
    .filter(i => pathname === i.href || pathname.startsWith(i.href + '/'))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return it?.key ?? defaut;
}

const DEFAUT: Record<Exclude<ActeurDepense, 'ORDONNATEUR'>, string> = {
  FOURNISSEUR: 'commandes', COMPTABLE_MATIERE: 'receptions', CONTROLEUR_FINANCIER: 'ordonnancements', COMPTABLE_PUBLIC: 'mandats',
};

export default function DepenseShell({ acteur, title, subtitle, actions, back, children }: Props) {
  const pathname = usePathname() ?? '';
  const { state, run } = useDepenses();

  // Utilisateur réellement connecté (sinon persona de démonstration)
  const [connecte, setConnecte] = useState<{ nom: string; role: string } | null>(null);
  useEffect(() => {
    const ctx = getUserContext();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique du stockage local
    if (ctx) setConnecte({ nom: `${ctx.firstName} ${ctx.lastName}`.trim(), role: libelleRole(ctx.role) });
  }, []);

  const persona = acteur === 'FOURNISSEUR'
    ? { nom: state?.fournisseurs.find(f => f.id === state.currentFournisseurId)?.raisonSociale ?? '…', fonction: 'Fournisseur (démo)' }
    : { nom: ACTEURS_DEMO[acteur].nom, fonction: `${ACTEURS_DEMO[acteur].fonction} (démo)` };
  const userName = connecte?.nom || persona.nom;
  const userSubtitle = connecte?.role || persona.fonction;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: C.bg, fontFamily: 'var(--font-body)' }}>

      {acteur === 'ORDONNATEUR'
        ? <OrdonnateurSidebar active="execution" userName={userName} userSubtitle={userSubtitle} />
        : <RoleSidebar
            roleLabel={ESPACES[ESPACE_DE[acteur]].roleLabel}
            accentColor={ESPACES[ESPACE_DE[acteur]].accent}
            userName={userName} userSubtitle={userSubtitle}
            items={sidebarItems(ESPACE_DE[acteur], cleActive(ESPACE_DE[acteur], pathname, DEFAUT[acteur]))} />}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ background: '#fff', minHeight: 64, padding: '10px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottom: `1px solid ${C.border}`, position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 1px 8px rgba(0,0,0,.06)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            {back && (
              <Link href={back.href} title={back.label} style={{ textDecoration: 'none' }}>
                <span style={{ width: 34, height: 34, borderRadius: 8, border: `1.5px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.navy }}><Icon.Back /></span>
              </Link>
            )}
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: C.navy, lineHeight: 1.2 }}>{title}</h1>
              {subtitle && <div style={{ fontSize: '.72rem', color: C.muted, marginTop: 2 }}>{subtitle}</div>}
            </div>
          </div>
          {actions && <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>{actions}</div>}
        </header>

        <Tricolore h={4} />

        {/* Bandeau mode démonstration */}
        <div style={{ background: '#FFFBEB', borderBottom: '1px solid #FCD34D', padding: '8px 32px', fontSize: '.74rem', color: '#92400E', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Icon.Alert size={14} />
          <span><strong>Données factices (démonstration)</strong> : l&apos;exécution (livraison, réception, liquidation, ordonnancement, paiement) n&apos;est pas encore servie par le back-end ; tout est enregistré dans ce navigateur.</span>
          {acteur === 'FOURNISSEUR' && state && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
              Fournisseur simulé :
              <select value={state.currentFournisseurId}
                onChange={e => run((s, v: string) => ({ ...s, currentFournisseurId: v }), e.target.value)}
                style={{ border: '1px solid #FCD34D', borderRadius: 6, padding: '3px 6px', background: '#fff', color: '#92400E', fontWeight: 600, fontSize: '.74rem', fontFamily: 'var(--font-body)' }}>
                {state.fournisseurs.map(f => <option key={f.id} value={f.id}>{f.raisonSociale}</option>)}
              </select>
            </label>
          )}
          <Link href="/depenses" style={{ marginLeft: acteur === 'FOURNISSEUR' ? 0 : 'auto', color: '#92400E', fontWeight: 600, textDecoration: 'underline' }}>Accueil démo</Link>
        </div>

        <main style={{ flex: 1, padding: '28px 32px 60px', overflowY: 'auto' }}>
          {children}
          <p style={{ textAlign: 'center', fontSize: '.72rem', color: C.muted, marginTop: 40 }}>
            GBE – Application de Gestion du Budget de l&apos;État · Ministère des Finances du Cameroun
          </p>
        </main>
      </div>
    </div>
  );
}
