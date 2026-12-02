'use client';

// ============================================================
// FICHIER  : src/components/gbe/PublicShell.tsx
// RÔLE     : Gabarit du portail public (sans compte) : bandeau
//            institutionnel bleu nuit, bande tricolore, accès
//            à l'espace fournisseur.
// ============================================================

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { APP_ROUTES } from '@/constants/auth';
import { Tricolore } from './AppShell';

export default function PublicShell({ title, subtitle, children, back }: {
  title: string; subtitle?: string; children: React.ReactNode; back?: { href: string; label: string };
}) {
  return (
    <div style={{ minHeight: '100vh', background: '#F5F6FA', fontFamily: 'var(--font-body)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: 'linear-gradient(135deg, #0D2B55 0%, #091e3a 100%)', color: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Link href={APP_ROUTES.PUBLIC_BESOINS} style={{ display: 'flex', alignItems: 'center', gap: 12, textDecoration: 'none', color: '#fff' }}>
            <span style={{ width: 46, height: 46, borderRadius: '50%', border: '2px solid rgba(255,255,255,.25)', overflow: 'hidden', flexShrink: 0 }}>
              <Image src="/images/logo-minfi.png" alt="MINFI" width={46} height={46} style={{ objectFit: 'cover' }} />
            </span>
            <span>
              <span style={{ display: 'block', fontSize: '.66rem', letterSpacing: '.12em', textTransform: 'uppercase', opacity: .6 }}>République du Cameroun · Ministère des Finances</span>
              <span style={{ display: 'block', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem' }}>GBE — Portail des besoins ouverts</span>
            </span>
          </Link>
          <Link href={APP_ROUTES.LOGIN} style={{ marginLeft: 'auto', textDecoration: 'none' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 16px', borderRadius: 10, background: '#FCD116', color: '#0D2B55', fontWeight: 700, fontSize: '.84rem' }}>
              Espace fournisseur — Se connecter
            </span>
          </Link>
        </div>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '8px 24px 26px' }}>
          {back && <Link href={back.href} style={{ color: 'rgba(255,255,255,.7)', fontSize: '.8rem', textDecoration: 'none' }}>← {back.label}</Link>}
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700, marginTop: back ? 8 : 0, lineHeight: 1.25 }}>{title}</h1>
          {subtitle && <p style={{ fontSize: '.88rem', opacity: .75, marginTop: 6, maxWidth: 760 }}>{subtitle}</p>}
        </div>
        <Tricolore h={5} />
      </header>
      <main style={{ flex: 1, maxWidth: 1200, width: '100%', margin: '0 auto', padding: '28px 24px 60px' }}>{children}</main>
      <footer style={{ textAlign: 'center', fontSize: '.72rem', color: '#8E9BAA', padding: '0 0 28px' }}>
        GBE – Application de Gestion du Budget de l&apos;État · Ministère des Finances du Cameroun
      </footer>
    </div>
  );
}
