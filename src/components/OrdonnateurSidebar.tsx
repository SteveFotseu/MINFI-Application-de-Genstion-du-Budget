'use client';

// ============================================================
// FICHIER  : src/components/OrdonnateurSidebar.tsx
// RÔLE     : Sidebar partagée par toutes les pages de l'espace
//            Ordonnateur (Principal, Secondaire, Délégué).
// USAGE    : <OrdonnateurSidebar active="credits" />
// ============================================================

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { clearTokens } from '@/lib/authService';
import { APP_ROUTES } from '@/constants/auth';

// ── Icônes ──────────────────────────────────────────────────
const IconHome    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>;
const IconList    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>;
const IconWallet  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4"/><path d="M4 6v12c0 1.1.9 2 2 2h14v-4"/><path d="M18 12a2 2 0 0 0-2 2c0 1.1.9 2 2 2h4v-4h-4z"/></svg>;
const IconLogout  = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
const IconClip    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>;
const IconFile    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>;
const IconBell    = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>;
const IconTruck   = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16,8 20,8 23,11 23,16 16,16"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>;

export type OrdonnateurSection =
  | 'dashboard' | 'imputations' | 'credits'
  | 'besoins' | 'actes' | 'execution' | 'notifications' | null;

interface Props {
  active?:        OrdonnateurSection;
  userName?:      string;
  userSubtitle?:  string;
  /** Compteur facultatif (pastille rouge) sur l'item actif */
  count?:         number;
}

export default function OrdonnateurSidebar({ active = null, userName, userSubtitle, count }: Props) {
  const router = useRouter();

  const items = [
    { key: 'dashboard'   as const, label: 'Tableau de bord', href: APP_ROUTES.ORD_PRINCIPAL_DASHBOARD, icon: <IconHome /> },
    { key: 'imputations' as const, label: 'Mes imputations', href: APP_ROUTES.ORD_IMPUTATIONS,         icon: <IconList /> },
    { key: 'credits'     as const, label: 'Gérer les crédits', href: APP_ROUTES.ORD_CREDITS,           icon: <IconWallet /> },
    // ── Chaîne de la dépense ──
    { key: 'besoins'       as const, label: 'Expressions de besoin', href: APP_ROUTES.ORD_BESOINS,       icon: <IconClip /> },
    { key: 'actes'         as const, label: 'Actes juridiques',      href: APP_ROUTES.ORD_ACTES,         icon: <IconFile /> },
    { key: 'execution'     as const, label: 'Exécution & paiement',  href: APP_ROUTES.ORD_EXECUTION,     icon: <IconTruck /> },
    { key: 'notifications' as const, label: 'Notifications',         href: APP_ROUTES.ORD_NOTIFICATIONS, icon: <IconBell /> },
  ];

  // Couleur d'accent vert "exécution"
  const ACCENT = '#FCD116';

  return (
    <aside style={{
      width: 240, flexShrink: 0,
      background: 'linear-gradient(180deg, #0D2B55 0%, #091e3a 100%)',
      display: 'flex', flexDirection: 'column',
      position: 'sticky', top: 0, height: '100vh', zIndex: 50,
    }}>
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', border: '2px solid rgba(255,255,255,.25)', overflow: 'hidden', flexShrink: 0 }}>
            <Image src="/images/logo-minfi.png" alt="MINFI" width={40} height={40} style={{ objectFit: 'cover' }} />
          </div>
          <div>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '.9rem', fontWeight: 700, color: '#fff', lineHeight: 1.1 }}>GBE – MINFI</p>
            <p style={{ fontSize: '.65rem', color: 'rgba(255,255,255,.45)', letterSpacing: '.06em' }}>Ordonnateur</p>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto' }}>
        <p style={{ fontSize: '.65rem', color: 'rgba(255,255,255,.3)', fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', padding: '6px 8px 10px' }}>Navigation</p>

        {items.map(item => {
          const isActive = active === item.key;
          return (
            <Link key={item.key} href={item.href} style={{ textDecoration: 'none' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderRadius: 8,
                background: isActive ? 'rgba(255,255,255,.12)' : 'transparent',
                border: isActive ? '1px solid rgba(255,255,255,.15)' : '1px solid transparent',
                transition: 'background .12s',
              }}>
                <span style={{ color: isActive ? ACCENT : 'rgba(255,255,255,.55)', display: 'flex' }}>{item.icon}</span>
                <span style={{ fontSize: '.85rem', fontWeight: isActive ? 600 : 400, color: isActive ? '#fff' : 'rgba(255,255,255,.6)' }}>
                  {item.label}
                </span>
                {isActive && typeof count === 'number' && count > 0 && (
                  <span style={{ marginLeft: 'auto', fontSize: '.65rem', background: '#CE1126', color: '#fff', borderRadius: 999, padding: '1px 7px', fontWeight: 700 }}>
                    {count}
                  </span>
                )}
              </div>
            </Link>
          );
        })}

        {userName && (
          <div style={{ margin: '16px 8px 0', padding: '12px', background: 'rgba(255,255,255,.06)', borderRadius: 8, border: '1px solid rgba(255,255,255,.08)' }}>
            <p style={{ fontSize: '.65rem', color: 'rgba(255,255,255,.4)', marginBottom: 4 }}>Connecté en tant que</p>
            <p style={{ fontSize: '.82rem', color: ACCENT, fontWeight: 600 }}>{userName}</p>
            {userSubtitle && <p style={{ fontSize: '.7rem', color: 'rgba(255,255,255,.5)', marginTop: 2 }}>{userSubtitle}</p>}
          </div>
        )}
      </nav>

      <div style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,.08)' }}>
        <button
          onClick={() => { clearTokens(); router.push(APP_ROUTES.LOGIN); }}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', border: '1px solid rgba(255,255,255,.12)', borderRadius: 8, background: 'rgba(255,255,255,.06)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '.82rem', color: 'rgba(255,255,255,.6)' }}
        >
          <IconLogout /> Déconnexion
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 6 }}>
        <div style={{ background: '#007A3D' }} />
        <div style={{ background: '#CE1126', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="8" height="8" viewBox="0 0 24 24"><polygon fill="#FCD116" points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>
        </div>
        <div style={{ background: '#FCD116' }} />
      </div>
    </aside>
  );
}