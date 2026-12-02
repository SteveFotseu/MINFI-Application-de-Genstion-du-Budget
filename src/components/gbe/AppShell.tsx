'use client';

// ============================================================
// FICHIER  : src/components/gbe/AppShell.tsx
// RÔLE     : Gabarit des pages connectées du module Dépense.
//            Reproduit à l'identique la structure des pages
//            existantes (ex. /ordonnateur/credits) :
//              sidebar du rôle · topbar blanche 64px ·
//              bande tricolore · <main> · pied de page.
//            Ajouts : bouton retour, cloche de notifications.
// ============================================================

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import RoleSidebar from '@/components/RoleSidebar';
import OrdonnateurSidebar, { type OrdonnateurSection } from '@/components/OrdonnateurSidebar';
import { ESPACES, sidebarItems } from './nav';
import type { Espace, Session } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { NOTIFICATION_ENDPOINTS } from '@/constants/auth';
import { Icon } from '@/components/depense/icons';

interface Props {
  espace:    Exclude<Espace, 'ADMIN'>;
  session:   Session | null;
  /** Clé de l'entrée de menu active */
  active:    string;
  title:     string;
  subtitle?: React.ReactNode;
  actions?:  React.ReactNode;
  back?:     { href: string; label: string };
  /** Lien vers la page des notifications de l'espace (affiche la cloche) */
  notifHref?: string;
  count?:    number;
  children:  React.ReactNode;
}

export const Tricolore = ({ h = 4 }: { h?: number }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: h, flexShrink: 0 }}>
    <div style={{ background: '#007A3D' }} />
    <div style={{ background: '#CE1126', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={h + 2} height={h + 2} viewBox="0 0 24 24"><polygon fill="#FCD116" points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>
    </div>
    <div style={{ background: '#FCD116' }} />
  </div>
);

/** Cloche + pastille du nombre de notifications non lues (rafraîchie toutes les 60 s) */
function NotificationBell({ href }: { href: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => api.get<{ nonLues: number }>(NOTIFICATION_ENDPOINTS.NON_LUES)
      .then(r => { if (alive) setN(r?.nonLues ?? 0); })
      .catch(() => { /* silencieux : badge facultatif */ });
    load();
    const t = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return (
    <Link href={href} title={n > 0 ? `${n} notification(s) non lue(s)` : 'Notifications'} style={{ textDecoration: 'none' }}>
      <span style={{ position: 'relative', width: 38, height: 38, borderRadius: 10, border: '1.5px solid #E8ECF0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0D2B55', background: '#fff' }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        {n > 0 && (
          <span style={{ position: 'absolute', top: -6, right: -6, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 999, background: '#CE1126', color: '#fff', fontSize: '.62rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>
            {n > 99 ? '99+' : n}
          </span>
        )}
      </span>
    </Link>
  );
}

export default function AppShell({ espace, session, active, title, subtitle, actions, back, notifHref, count, children }: Props) {
  const nom = session?.nom ?? '';
  const sousTitre = session?.roleLabel ?? '';

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F6FA', fontFamily: 'var(--font-body)' }}>

      {espace === 'ORDONNATEUR'
        ? <OrdonnateurSidebar active={active as OrdonnateurSection} userName={nom} userSubtitle={sousTitre} count={count} />
        : <RoleSidebar roleLabel={ESPACES[espace].roleLabel} accentColor={ESPACES[espace].accent} userName={nom} userSubtitle={sousTitre} items={sidebarItems(espace, active, count)} />}

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        {/* Topbar */}
        <header style={{ background: '#fff', minHeight: 64, padding: '10px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottom: '1px solid #E8ECF0', position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 1px 8px rgba(0,0,0,.06)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            {back && (
              <Link href={back.href} title={back.label} style={{ textDecoration: 'none' }}>
                <span style={{ width: 34, height: 34, borderRadius: 8, border: '1.5px solid #E8ECF0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0D2B55' }}><Icon.Back /></span>
              </Link>
            )}
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: '#0D2B55', lineHeight: 1.2 }}>{title}</h1>
              {subtitle && <div style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 2 }}>{subtitle}</div>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {actions}
            {notifHref && session && <NotificationBell href={notifHref} />}
          </div>
        </header>

        <Tricolore h={4} />

        <main style={{ flex: 1, padding: '28px 32px 60px', overflowY: 'auto' }}>
          {session ? children : (
            <div style={{ padding: '80px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, color: '#8E9BAA' }}>
              <span style={{ display: 'inline-block', width: 36, height: 36, border: '2px solid rgba(0,0,0,.1)', borderTopColor: '#0D2B55', borderRadius: '50%', animation: 'spin .65s linear infinite' }} />
              <p style={{ fontSize: '.875rem' }}>Chargement de votre espace…</p>
            </div>
          )}
          <p style={{ textAlign: 'center', fontSize: '.72rem', color: '#8E9BAA', marginTop: 40 }}>
            GBE – Application de Gestion du Budget de l&apos;État · Ministère des Finances du Cameroun
          </p>
        </main>
      </div>
    </div>
  );
}
