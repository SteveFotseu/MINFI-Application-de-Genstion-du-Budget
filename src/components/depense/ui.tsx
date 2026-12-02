'use client';

// ============================================================
// FICHIER  : src/components/depense/ui.tsx
// RÔLE     : Composants UI réutilisables du module Dépense,
//            fidèles à la charte existante (bleu #0D2B55,
//            cartes blanches arrondies, badges pastille).
// ============================================================

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import type { StatutDossier } from '@/types/depense';
import { STATUT_DOSSIER } from './config';
import { Icon } from './icons';
import { BadgeFactice } from '@/components/gbe/Factice';

export const C = {
  navy: '#0D2B55', text: '#1A202C', muted: '#8E9BAA', sub: '#4A5568',
  border: '#E8ECF0', light: '#F8F9FB', bg: '#F5F6FA',
  green: '#007A3D', red: '#CE1126', yellow: '#FCD116', amber: '#D97706', blue: '#1D4ED8',
};

// ── Badges ──────────────────────────────────────────────────
export function StatutBadge({ statut, small }: { statut: StatutDossier; small?: boolean }) {
  const cfg = STATUT_DOSSIER[statut];
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap',
      padding: small ? '2px 9px' : '4px 12px', borderRadius: 999, border: `1px solid ${cfg.border}`,
      background: cfg.bg, color: cfg.color, fontSize: small ? '.7rem' : '.75rem', fontWeight: 600,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
}

export function Pill({ children, color = C.navy, bg, border }: { children: React.ReactNode; color?: string; bg?: string; border?: string }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap',
      padding: '3px 10px', borderRadius: 999, fontSize: '.72rem', fontWeight: 600,
      color, background: bg ?? `${color}12`, border: `1px solid ${border ?? `${color}30`}`,
    }}>{children}</span>
  );
}

// ── Cartes / sections ──────────────────────────────────────
export function Card({ children, style, padding = 0 }: { children: React.ReactNode; style?: React.CSSProperties; padding?: number | string }) {
  return (
    <div style={{ background: '#fff', borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: '0 2px 12px rgba(0,0,0,.05)', overflow: 'hidden', padding, ...style }}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, accent = C.navy, right }: { title: React.ReactNode; subtitle?: React.ReactNode; accent?: string; right?: React.ReactNode }) {
  return (
    <div style={{ padding: '16px 24px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700, color: C.navy, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 4, height: 18, background: accent, borderRadius: 2 }} />
          {title}
        </h2>
        {subtitle && <p style={{ fontSize: '.75rem', color: C.muted, marginTop: 2 }}>{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function InfoGrid({ items, cols = 3 }: { items: { label: string; value: React.ReactNode; mono?: boolean }[]; cols?: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${cols >= 3 ? 190 : 240}px, 1fr))`, gap: '14px 24px' }}>
      {items.map((it, i) => (
        <div key={i} style={{ minWidth: 0 }}>
          <p style={{ fontSize: '.68rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 3 }}>{it.label}</p>
          <div style={{ fontSize: '.86rem', color: C.text, fontWeight: 500, fontFamily: it.mono ? 'monospace' : undefined, wordBreak: 'break-word' }}>{it.value}</div>
        </div>
      ))}
    </div>
  );
}

// ── KPIs ────────────────────────────────────────────────────
export interface Kpi { label: string; value: React.ReactNode; color: string; icon: React.ReactNode; description?: string }

export function KpiGrid({ kpis, factice }: { kpis: Kpi[]; factice?: boolean }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16, marginBottom: 24 }}>
      {kpis.map((k, i) => (
        <div key={i} style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 2px 12px rgba(0,0,0,.06)', border: `1px solid ${C.border}`, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: k.color }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <p style={{ fontSize: '.75rem', color: C.muted }}>{k.label} {factice && <BadgeFactice />}</p>
            <span style={{ color: k.color, opacity: .7 }}>{k.icon}</span>
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: typeof k.value === 'number' ? '2rem' : '1.25rem', fontWeight: 700, color: k.color, lineHeight: 1.1 }}>{k.value}</div>
          {k.description && <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 6 }}>{k.description}</p>}
        </div>
      ))}
    </div>
  );
}

// ── Boutons ────────────────────────────────────────────────
type BtnVariant = 'primary' | 'success' | 'danger' | 'ghost' | 'outline' | 'warning';

export function Btn({
  children, onClick, variant = 'primary', disabled, icon, type = 'button', small, href, title, full,
}: {
  children?: React.ReactNode; onClick?: () => void; variant?: BtnVariant; disabled?: boolean;
  icon?: React.ReactNode; type?: 'button' | 'submit'; small?: boolean; href?: string; title?: string; full?: boolean;
}) {
  const styles: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: 'linear-gradient(135deg, #0D2B55, #1A3A6B)', color: '#fff', border: 'none', boxShadow: '0 4px 14px rgba(13,43,85,.22)' },
    success: { background: 'linear-gradient(135deg, #007A3D, #00964B)', color: '#fff', border: 'none', boxShadow: '0 4px 14px rgba(0,122,61,.22)' },
    danger:  { background: '#CE1126', color: '#fff', border: 'none' },
    warning: { background: 'linear-gradient(135deg, #D97706, #F59E0B)', color: '#fff', border: 'none', boxShadow: '0 4px 14px rgba(217,119,6,.22)' },
    ghost:   { background: 'transparent', color: C.sub, border: `1.5px solid ${C.border}` },
    outline: { background: '#fff', color: C.navy, border: `1.5px solid ${C.navy}30` },
  };
  const btn = (
    <button
      type={type} onClick={onClick} disabled={disabled} title={title}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
        padding: small ? '6px 12px' : '10px 18px', borderRadius: small ? 8 : 10,
        cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? .5 : 1,
        fontFamily: 'var(--font-body)', fontSize: small ? '.78rem' : '.86rem', fontWeight: 600,
        whiteSpace: 'nowrap', transition: 'transform .1s, box-shadow .15s', width: full ? '100%' : undefined,
        ...styles[variant],
      }}
    >
      {icon}{children}
    </button>
  );
  return href && !disabled ? <Link href={href} style={{ textDecoration: 'none', display: full ? 'block' : 'inline-block' }}>{btn}</Link> : btn;
}

export function IconBtn({ title, onClick, color = C.navy, children, href }: { title: string; onClick?: () => void; color?: string; children: React.ReactNode; href?: string }) {
  const b = (
    <button title={title} onClick={onClick} style={{
      width: 30, height: 30, border: `1px solid ${color}25`, borderRadius: 6, background: `${color}0D`,
      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color,
    }}>{children}</button>
  );
  return href ? <Link href={href} style={{ textDecoration: 'none' }}>{b}</Link> : b;
}

// ── Formulaires ────────────────────────────────────────────
const inputBase: React.CSSProperties = {
  width: '100%', padding: '10px 12px', border: `1.5px solid ${C.border}`, borderRadius: 8,
  fontFamily: 'var(--font-body)', fontSize: '.86rem', color: C.text, background: '#fff', outline: 'none',
};

export function Field({ label, required, hint, children, error }: { label: string; required?: boolean; hint?: React.ReactNode; children: React.ReactNode; error?: string }) {
  return (
    <label style={{ display: 'block', minWidth: 0 }}>
      <span style={{ display: 'block', fontSize: '.78rem', fontWeight: 600, color: C.navy, marginBottom: 6 }}>
        {label}{required && <span style={{ color: C.red }}> *</span>}
      </span>
      {children}
      {hint && !error && <span style={{ display: 'block', fontSize: '.7rem', color: C.muted, marginTop: 4 }}>{hint}</span>}
      {error && <span style={{ display: 'block', fontSize: '.72rem', color: C.red, marginTop: 4 }}>{error}</span>}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ ...inputBase, ...props.style }}
    onFocus={e => { e.currentTarget.style.borderColor = C.navy; props.onFocus?.(e); }}
    onBlur={e => { e.currentTarget.style.borderColor = C.border; props.onBlur?.(e); }} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} style={{ ...inputBase, resize: 'vertical', ...props.style }}
    onFocus={e => { e.currentTarget.style.borderColor = C.navy; }}
    onBlur={e => { e.currentTarget.style.borderColor = C.border; }} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} style={{ ...inputBase, cursor: 'pointer', ...props.style }} />;
}

// ── Tableaux ────────────────────────────────────────────────
export const th: React.CSSProperties = {
  padding: '10px 16px', textAlign: 'left', fontSize: '.7rem', fontWeight: 600, color: C.muted,
  letterSpacing: '.06em', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}`, whiteSpace: 'nowrap', background: C.light,
};
export const td: React.CSSProperties = { padding: '13px 16px', fontSize: '.84rem', color: C.text, verticalAlign: 'middle' };

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div style={{ padding: '56px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, color: C.muted, textAlign: 'center' }}>
      <div style={{ color: '#D1D8E0' }}><Icon.Empty size={40} /></div>
      <p style={{ fontSize: '.9rem', fontWeight: 600, color: C.sub }}>{title}</p>
      {text && <p style={{ fontSize: '.8rem', maxWidth: 420 }}>{text}</p>}
      {action}
    </div>
  );
}

export const Spinner = ({ size = 16, color = C.navy }: { size?: number; color?: string }) => (
  <span style={{ display: 'inline-block', width: size, height: size, flexShrink: 0, border: '2px solid rgba(0,0,0,.1)', borderTopColor: color, borderRadius: '50%', animation: 'spin .65s linear infinite' }} />
);

export function Loading() {
  return (
    <div style={{ padding: '80px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, color: C.muted }}>
      <Spinner size={36} /><p style={{ fontSize: '.875rem' }}>Chargement…</p>
    </div>
  );
}

// ── Alertes ─────────────────────────────────────────────────
export function Alert({ type = 'info', title, children }: { type?: 'info' | 'warning' | 'error' | 'success'; title?: string; children?: React.ReactNode }) {
  const cfg = {
    info:    { c: '#1E40AF', bg: '#EFF6FF', b: '#BFDBFE' },
    warning: { c: '#92400E', bg: '#FFFBEB', b: '#FCD34D' },
    error:   { c: '#991B1B', bg: '#FEF2F2', b: '#FECACA' },
    success: { c: '#166534', bg: '#F0FDF4', b: '#BBF7D0' },
  }[type];
  return (
    <div style={{ display: 'flex', gap: 10, padding: '12px 16px', borderRadius: 10, background: cfg.bg, border: `1px solid ${cfg.b}`, color: cfg.c }}>
      <span style={{ flexShrink: 0, marginTop: 1 }}>{type === 'success' ? <Icon.Check /> : <Icon.Alert />}</span>
      <div style={{ fontSize: '.82rem', lineHeight: 1.5 }}>
        {title && <p style={{ fontWeight: 700, marginBottom: children ? 2 : 0 }}>{title}</p>}
        {children}
      </div>
    </div>
  );
}

// ── Modale ──────────────────────────────────────────────────
export function Modal({ title, onClose, children, footer, width = 480 }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: '#fff', borderRadius: 16, maxWidth: width, width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 80px rgba(0,0,0,.25)', animation: 'cardReveal .2s ease' }}>
        <div style={{ padding: '20px 24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 700, color: C.navy }}>{title}</h3>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: C.muted, display: 'flex' }}><Icon.X size={18} /></button>
        </div>
        <div style={{ padding: '16px 24px' }}>{children}</div>
        {footer && <div style={{ padding: '0 24px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>{footer}</div>}
      </div>
    </div>
  );
}

// ── Toast ───────────────────────────────────────────────────
export function useToast() {
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const show = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3800);
  }, []);
  const node = toast ? (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 2000, maxWidth: 440,
      display: 'flex', alignItems: 'center', gap: 10, padding: '14px 20px', borderRadius: 10,
      background: toast.type === 'success' ? C.navy : C.red, color: '#fff', fontSize: '.85rem', fontWeight: 500,
      boxShadow: '0 8px 32px rgba(0,0,0,.25)', animation: 'fadeSlideDown .3s ease',
    }}>
      {toast.type === 'success' ? '✅' : '❌'} {toast.msg}
    </div>
  ) : null;
  return { show, node };
}

/**
 * Exécute une action du workflow en affichant le résultat :
 *   const act = useAction(show);
 *   act(() => run(W.publierBesoin, id), 'Besoin publié');
 */
export function useAction(show: (m: string, t?: 'success' | 'error') => void) {
  return useCallback((fn: () => unknown, success: string) => {
    try {
      fn();
      show(success, 'success');
      return true;
    } catch (e) {
      show(e instanceof Error ? e.message : 'Erreur inattendue.', 'error');
      return false;
    }
  }, [show]);
}

// ── Barre de progression ───────────────────────────────────
export function ProgressBar({ value, max, color = C.green, height = 8 }: { value: number; max: number; color?: string; height?: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div style={{ height, background: '#EEF1F5', borderRadius: 999, overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 999, transition: 'width .4s' }} />
    </div>
  );
}

export function ScoreRing({ score, size = 54 }: { score: number; size?: number }) {
  const color = score >= 75 ? C.green : score >= 50 ? C.amber : C.red;
  const r = (size - 8) / 2, circ = 2 * Math.PI * r;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#EEF1F5" strokeWidth="6" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="6" fill="none"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - score / 100)} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size > 50 ? '.9rem' : '.72rem', fontWeight: 700, color }}>{score}</span>
    </div>
  );
}
