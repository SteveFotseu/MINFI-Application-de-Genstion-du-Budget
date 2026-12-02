// ============================================================
// FICHIER  : src/components/gbe/Factice.tsx
// RÔLE     : Signale à l'écran toute donnée qui ne provient PAS
//            du back-end (fictive, simulée ou enregistrée
//            seulement dans ce navigateur).
//
//   <BadgeFactice />          à côté d'une valeur ou d'un champ
//   <BandeauFactice>…</…>     en tête d'une page ou d'un bloc
// ============================================================

import React from 'react';

const IconAlerte = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }} aria-hidden="true">
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
  </svg>
);

export function BadgeFactice({ label = 'Donnée factice', title = 'Cette donnée ne provient pas du back-end.' }: { label?: string; title?: string }) {
  return (
    <span title={title} style={{
      display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap', padding: '1px 7px', borderRadius: 4,
      background: '#FFF7ED', color: '#92400E', border: '1px solid #FCD34D', fontSize: '.66rem', fontWeight: 600,
    }}>
      <IconAlerte size={10} />{label}
    </span>
  );
}

export function BandeauFactice({ titre = 'Données factices', children, style }: { titre?: string; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div role="note" style={{
      display: 'flex', gap: 10, padding: '12px 16px', borderRadius: 10, marginBottom: 20,
      background: '#FFFBEB', border: '1px solid #FCD34D', color: '#92400E', fontSize: '.82rem', lineHeight: 1.5, fontFamily: 'var(--font-body)', ...style,
    }}>
      <span style={{ marginTop: 2 }}><IconAlerte size={16} /></span>
      <div><strong>{titre}</strong>{' : '}{children}</div>
    </div>
  );
}
