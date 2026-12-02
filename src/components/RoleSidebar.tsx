'use client';

// ============================================================
// FICHIER  : src/components/RoleSidebar.tsx
// RÔLE     : Sidebar générique paramétrable pour tous les rôles
//            non-admin (Ordonnateur, CF, Comptable, Ministre, Gestionnaire).
//
// USAGE :
//   <RoleSidebar
//     roleLabel="Ordonnateur"
//     accentColor="#007A3D"
//     userName="Steve Fotseu"
//     userSubtitle="Ordonnateur Principal"
//     items={[
//       { label: 'Tableau de bord', href: '/ordonnateur/dashboard', icon: <IconHome />, active: true },
//       { label: 'Imputations',     href: '/ordonnateur/imputations', icon: <IconList /> },
//     ]}
//   />
// ============================================================

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { clearTokens } from '@/lib/authService';
import { APP_ROUTES } from '@/constants/auth';

const IconLogout = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;

export interface RoleSidebarItem {
  label:   string;
  href:    string;
  icon?:   React.ReactNode;
  active?: boolean;
  count?:  number;
}

interface Props {
  /** Libellé du rôle affiché sous le logo (ex: "Ordonnateur") */
  roleLabel: string;
  /** Couleur d'accent (ex: pour highlight, badges) */
  accentColor?: string;
  /** Nom de l'utilisateur connecté */
  userName?: string;
  /** Sous-titre affiché sous le nom (ex: "Ordonnateur Principal") */
  userSubtitle?: string;
  /** Liste des items du menu */
  items: RoleSidebarItem[];
}

export default function RoleSidebar({
  roleLabel,
  accentColor = '#FCD116',
  userName,
  userSubtitle,
  items,
}: Props) {
  const router = useRouter();

  return (
    <aside style={{
      width: 240, flexShrink: 0,
      background: 'linear-gradient(180deg, #0D2B55 0%, #091e3a 100%)',
      display: 'flex', flexDirection: 'column',
      position: 'sticky', top: 0, height: '100vh', zIndex: 50,
    }}>
      {/* En-tête */}
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', border: '2px solid rgba(255,255,255,.25)', overflow: 'hidden', flexShrink: 0 }}>
            <Image src="/images/logo-minfi.png" alt="MINFI" width={40} height={40} style={{ objectFit: 'cover' }} />
          </div>
          <div>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '.9rem', fontWeight: 700, color: '#fff', lineHeight: 1.1 }}>GBE – MINFI</p>
            <p style={{ fontSize: '.65rem', color: 'rgba(255,255,255,.45)', letterSpacing: '.06em' }}>{roleLabel}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto' }}>
        <p style={{ fontSize: '.65rem', color: 'rgba(255,255,255,.3)', fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', padding: '6px 8px 10px' }}>Navigation</p>

        {items.map((item, i) => (
          <Link key={i} href={item.href} style={{ textDecoration: 'none' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 8,
              background: item.active ? 'rgba(255,255,255,.12)' : 'transparent',
              border: item.active ? '1px solid rgba(255,255,255,.15)' : '1px solid transparent',
              transition: 'background .12s',
            }}>
              {item.icon && (
                <span style={{ color: item.active ? accentColor : 'rgba(255,255,255,.55)', display: 'flex' }}>
                  {item.icon}
                </span>
              )}
              <span style={{ fontSize: '.85rem', fontWeight: item.active ? 600 : 400, color: item.active ? '#fff' : 'rgba(255,255,255,.6)' }}>
                {item.label}
              </span>
              {item.active && typeof item.count === 'number' && item.count > 0 && (
                <span style={{ marginLeft: 'auto', fontSize: '.65rem', background: '#CE1126', color: '#fff', borderRadius: 999, padding: '1px 7px', fontWeight: 700 }}>
                  {item.count}
                </span>
              )}
            </div>
          </Link>
        ))}

        {userName && (
          <div style={{ margin: '16px 8px 0', padding: '12px', background: 'rgba(255,255,255,.06)', borderRadius: 8, border: '1px solid rgba(255,255,255,.08)' }}>
            <p style={{ fontSize: '.65rem', color: 'rgba(255,255,255,.4)', marginBottom: 4 }}>Connecté en tant que</p>
            <p style={{ fontSize: '.82rem', color: accentColor, fontWeight: 600 }}>{userName}</p>
            {userSubtitle && <p style={{ fontSize: '.7rem', color: 'rgba(255,255,255,.5)', marginTop: 2 }}>{userSubtitle}</p>}
          </div>
        )}
      </nav>

      {/* Pied */}
      <div style={{ padding: '12px', borderTop: '1px solid rgba(255,255,255,.08)' }}>
        <button
          onClick={() => { clearTokens(); router.push(APP_ROUTES.LOGIN); }}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', border: '1px solid rgba(255,255,255,.12)', borderRadius: 8, background: 'rgba(255,255,255,.06)', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '.82rem', color: 'rgba(255,255,255,.6)' }}
        >
          <IconLogout /> Déconnexion
        </button>
      </div>

      {/* Bande tricolore Cameroun */}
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