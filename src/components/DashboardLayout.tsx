'use client';

// ============================================================
// FICHIER  : src/components/DashboardLayout.tsx
// RÔLE     : Layout réutilisable pour les dashboards des rôles
//            non-admin (Ordonnateur, CF, Comptable, Ministre,
//            Gestionnaire). Contient : sidebar, header, KPIs,
//            sections d'actions rapides, bande tricolore.
//
// USAGE :
//   <DashboardLayout
//     roleLabel="Ordonnateur"
//     accentColor="#007A3D"
//     userName="Steve Fotseu"
//     userSubtitle="Ordonnateur Principal"
//     sidebarItems={[...]}
//     pageTitle="Tableau de bord"
//     pageSubtitle="Aperçu de votre activité budgétaire"
//     welcomeMessage="Bienvenue dans votre espace Ordonnateur"
//     kpis={[
//       { label: 'Brouillons', value: 0, color: '#8E9BAA', icon: <IconEdit /> },
//     ]}
//     quickActions={[
//       { label: 'Créer une imputation', description: '...', href: '/...', icon: <IconPlus />, color: '#007A3D' },
//     ]}
//   />
// ============================================================

import React from 'react';
import Link from 'next/link';
import { BadgeFactice, BandeauFactice } from '@/components/gbe/Factice';
import RoleSidebar, { type RoleSidebarItem } from './RoleSidebar';

export interface DashboardKPI {
  label:       string;
  value:       number | string;
  color:       string;
  icon:        React.ReactNode;
  description?: string;
}

export interface DashboardAction {
  label:       string;
  description: string;
  href:        string;
  icon:        React.ReactNode;
  color:       string;
  disabled?:   boolean;
}

interface Props {
  roleLabel:       string;
  accentColor:     string;
  userName?:       string;
  userSubtitle?:   string;
  sidebarItems:    RoleSidebarItem[];
  pageTitle:       string;
  pageSubtitle?:   string;
  welcomeMessage?: string;
  kpis:            DashboardKPI[];
  quickActions:    DashboardAction[];
  /** Bandeau d'info contextuelle (ex: section + programme rattachés) */
  contextInfo?:    React.ReactNode;
  /** Message signalant que les chiffres ne viennent pas du back-end */
  factice?:        string;
}

export default function DashboardLayout({
  roleLabel, accentColor, userName, userSubtitle, sidebarItems,
  pageTitle, pageSubtitle, welcomeMessage,
  kpis, quickActions, contextInfo, factice,
}: Props) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#F5F6FA', fontFamily: 'var(--font-body)' }}>

      <RoleSidebar
        roleLabel={roleLabel}
        accentColor={accentColor}
        userName={userName}
        userSubtitle={userSubtitle}
        items={sidebarItems}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

        {/* Topbar */}
        <header style={{ background: '#fff', height: 64, padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #E8ECF0', position: 'sticky', top: 0, zIndex: 40, boxShadow: '0 1px 8px rgba(0,0,0,.06)' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: '#0D2B55', lineHeight: 1 }}>{pageTitle}</h1>
            {pageSubtitle && <p style={{ fontSize: '.72rem', color: '#8E9BAA', marginTop: 2 }}>{pageSubtitle}</p>}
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
          {welcomeMessage && (
            <div style={{
              background: `linear-gradient(135deg, ${accentColor}15 0%, ${accentColor}05 100%)`,
              border: `1px solid ${accentColor}30`,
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
                  {welcomeMessage}
                </h2>
                {contextInfo && (
                  <div style={{ fontSize: '.82rem', color: '#4A5568', marginTop: 8 }}>
                    {contextInfo}
                  </div>
                )}
              </div>
              {/* Petit ornement décoratif */}
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: `${accentColor}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accentColor, flexShrink: 0 }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12,6 12,12 16,14"/>
                </svg>
              </div>
            </div>
          )}

          {factice && <BandeauFactice>{factice}</BandeauFactice>}

          {/* KPIs */}
          {kpis.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(kpis.length, 4)}, 1fr)`, gap: 16, marginBottom: 28 }}>
              {kpis.map((k, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 12, padding: '20px', boxShadow: '0 2px 12px rgba(0,0,0,.06)', border: '1px solid #E8ECF0', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: k.color }} />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <p style={{ fontSize: '.75rem', color: '#8E9BAA' }}>{k.label} {factice && <BadgeFactice />}</p>
                    <span style={{ color: k.color, opacity: .7 }}>{k.icon}</span>
                  </div>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700, color: k.color, lineHeight: 1 }}>{k.value}</p>
                  {k.description && (
                    <p style={{ fontSize: '.7rem', color: '#8E9BAA', marginTop: 6 }}>{k.description}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Actions rapides */}
          {quickActions.length > 0 && (
            <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #E8ECF0', boxShadow: '0 2px 12px rgba(0,0,0,.05)', overflow: 'hidden' }}>
              <div style={{ padding: '16px 24px', borderBottom: '1px solid #E8ECF0' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: '#0D2B55', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 4, height: 18, background: accentColor, borderRadius: 2 }} />
                  Actions rapides
                </h2>
                <p style={{ fontSize: '.75rem', color: '#8E9BAA', marginTop: 2 }}>Tâches courantes liées à votre rôle</p>
              </div>
              <div style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                {quickActions.map((a, i) => {
                  const inner = (
                    <div style={{
                      display: 'flex', alignItems: 'flex-start', gap: 14,
                      padding: 16,
                      border: '1.5px solid #E8ECF0',
                      borderRadius: 12,
                      background: a.disabled ? '#FAFBFC' : '#fff',
                      cursor: a.disabled ? 'not-allowed' : 'pointer',
                      opacity: a.disabled ? 0.6 : 1,
                      transition: 'all .15s',
                      height: '100%',
                    }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: 10,
                        background: `${a.color}15`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: a.color, flexShrink: 0,
                      }}>
                        {a.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: '.9rem', fontWeight: 700, color: '#0D2B55', marginBottom: 3 }}>
                          {a.label}
                          {a.disabled && (
                            <span style={{ marginLeft: 8, fontSize: '.66rem', padding: '1px 7px', borderRadius: 4, background: '#FFF7ED', color: '#92400E', border: '1px solid #FCD34D', fontWeight: 600 }}>
                              Bientôt
                            </span>
                          )}
                        </p>
                        <p style={{ fontSize: '.78rem', color: '#8E9BAA', lineHeight: 1.5 }}>{a.description}</p>
                      </div>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8E9BAA" strokeWidth="2" style={{ flexShrink: 0, marginTop: 4 }}>
                        <line x1="5" y1="12" x2="19" y2="12"/>
                        <polyline points="12,5 19,12 12,19"/>
                      </svg>
                    </div>
                  );

                  return a.disabled
                    ? <div key={i}>{inner}</div>
                    : (
                      <Link key={i} href={a.href} style={{ textDecoration: 'none' }}
                        onMouseEnter={e => {
                          (e.currentTarget.firstChild as HTMLElement).style.borderColor = a.color;
                          (e.currentTarget.firstChild as HTMLElement).style.boxShadow = `0 4px 14px ${a.color}25`;
                        }}
                        onMouseLeave={e => {
                          (e.currentTarget.firstChild as HTMLElement).style.borderColor = '#E8ECF0';
                          (e.currentTarget.firstChild as HTMLElement).style.boxShadow = 'none';
                        }}
                      >
                        {inner}
                      </Link>
                    );
                })}
              </div>
            </div>
          )}

          {/* Note bas de page */}
          <p style={{ textAlign: 'center', fontSize: '.72rem', color: '#8E9BAA', marginTop: 40 }}>
            GBE – Application de Gestion du Budget de l&apos;État · Ministère des Finances du Cameroun
          </p>
        </main>
      </div>
    </div>
  );
}