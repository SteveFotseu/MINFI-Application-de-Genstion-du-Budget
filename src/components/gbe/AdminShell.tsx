'use client';

// ============================================================
// FICHIER  : src/components/gbe/AdminShell.tsx
// RÔLE     : Gabarit des nouvelles pages d'administration
//            (fournisseurs, matières & taxes) : AdminSidebar
//            existante + topbar + bande tricolore.
// ============================================================

import React from 'react';
import Link from 'next/link';
import AdminSidebar, { type AdminSection } from '@/components/admin/AdminSidebar';
import { Tricolore } from './AppShell';
import type { Session } from '@/lib/gbe/session';
import { Icon } from '@/components/depense/icons';

export default function AdminShell({ session, active, title, subtitle, actions, back, children }: {
  session: Session | null; active: AdminSection; title: string; subtitle?: React.ReactNode;
  actions?: React.ReactNode; back?: { href: string; label: string }; children: React.ReactNode;
}) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F6FA', fontFamily: 'var(--font-body)' }}>
      <AdminSidebar active={active} adminName={session?.nom} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header style={{ background: '#fff', minHeight: 64, padding: '10px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderBottom: '1px solid #E8ECF0', position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 1px 8px rgba(0,0,0,.06)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {back && (
              <Link href={back.href} title={back.label} style={{ textDecoration: 'none' }}>
                <span style={{ width: 34, height: 34, borderRadius: 8, border: '1.5px solid #E8ECF0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0D2B55' }}><Icon.Back /></span>
              </Link>
            )}
            <div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: '#0D2B55', lineHeight: 1.2 }}>{title}</h1>
              {subtitle && <div style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 2 }}>{subtitle}</div>}
            </div>
          </div>
          {actions && <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{actions}</div>}
        </header>
        <Tricolore h={4} />
        <main style={{ flex: 1, padding: '28px 32px 60px', overflowY: 'auto' }}>
          {session ? children : (
            <div style={{ padding: 80, textAlign: 'center', color: '#8E9BAA', fontSize: '.875rem' }}>Chargement…</div>
          )}
        </main>
      </div>
    </div>
  );
}
