'use client';

// ============================================================
// FICHIER  : src/components/gbe/widgets.tsx
// RÔLE     : Briques d'interface partagées des pages branchées
//            sur l'API (statuts, pagination, filtres, modale
//            de confirmation, frise, RIB, tableaux de lignes).
//            S'appuie sur la charte de components/depense/ui.
// ============================================================

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { StatutStyle } from '@/lib/gbe/statuts';
import { C, Btn, Modal, Field, TextArea, th, td, Alert } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { errMsg } from '@/lib/api';
import { fcfa, nombre } from '@/lib/depense/format';
import type { LigneBesoin, LigneSoumission } from '@/types/gbe';
import { msRestantes } from '@/lib/gbe/temps';

// ── Badge de statut ─────────────────────────────────────────
export function StatusPill({ s, small, title }: { s: StatutStyle; small?: boolean; title?: string }) {
  return (
    <span title={title ?? s.aide} style={{
      display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap',
      padding: small ? '2px 9px' : '4px 12px', borderRadius: 999, border: `1px solid ${s.border}`,
      background: s.bg, color: s.color, fontSize: small ? '.7rem' : '.75rem', fontWeight: 600,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.dot, flexShrink: 0 }} />
      {s.label}
    </span>
  );
}

// ── Chargement de données ───────────────────────────────────
/**
 * Charge une ressource API et expose { data, loading, error, reload }.
 * `loader` doit être stable (useCallback) ou les deps fournies.
 */
export function useApi<T>(loader: (() => Promise<T>) | null, deps: React.DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!loader);
  const [error, setError] = useState('');
  const seq = useRef(0);

  const reload = useCallback(async () => {
    if (!loader) return;
    const id = ++seq.current;
    setLoading(true);
    setError('');
    try {
      const r = await loader();
      if (id === seq.current) setData(r);
    } catch (e) {
      if (id === seq.current) setError(errMsg(e));
    } finally {
      if (id === seq.current) setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload, setData };
}

// ── Erreur de chargement ────────────────────────────────────
export function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div style={{ padding: 24 }}>
      <Alert type="error" title="Chargement impossible">
        {message}
        {onRetry && (
          <button onClick={onRetry} style={{ marginLeft: 10, border: 'none', background: 'transparent', color: '#991B1B', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer', fontSize: '.82rem' }}>Réessayer</button>
        )}
      </Alert>
    </div>
  );
}

// ── Pagination ──────────────────────────────────────────────
export function Pagination({ page, totalPages, total, onChange }: { page: number; totalPages: number; total: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null;
  const btn = (disabled: boolean): React.CSSProperties => ({
    height: 32, minWidth: 32, padding: '0 10px', borderRadius: 8, border: `1.5px solid ${C.border}`, background: '#fff',
    color: disabled ? '#C5CDD6' : C.navy, cursor: disabled ? 'not-allowed' : 'pointer', fontSize: '.8rem', fontWeight: 600,
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  });
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderTop: `1px solid ${C.border}`, flexWrap: 'wrap', gap: 10 }}>
      <span style={{ fontSize: '.76rem', color: C.muted }}>{total} élément{total > 1 ? 's' : ''} · page {page + 1} sur {totalPages}</span>
      <div style={{ display: 'flex', gap: 6 }}>
        <button style={btn(page === 0)} disabled={page === 0} onClick={() => onChange(page - 1)}>‹ Précédent</button>
        <button style={btn(page >= totalPages - 1)} disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>Suivant ›</button>
      </div>
    </div>
  );
}

// ── Chips de filtre ─────────────────────────────────────────
export function FilterChips<K extends string>({ options, value, onChange }: {
  options: { key: K | ''; label: string; color?: string; count?: number }[];
  value: K | ''; onChange: (k: K | '') => void;
}) {
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {options.map(o => {
        const on = o.key === value;
        const col = o.color ?? C.navy;
        return (
          <button key={o.key || 'all'} onClick={() => onChange(o.key)} style={{
            padding: '6px 14px', borderRadius: 999, cursor: 'pointer', fontFamily: 'var(--font-body)',
            fontSize: '.78rem', fontWeight: 600, transition: 'all .12s',
            border: `1.5px solid ${on ? col : C.border}`, background: on ? `${col}12` : '#fff', color: on ? col : C.sub,
          }}>
            {o.label}{typeof o.count === 'number' && <span style={{ marginLeft: 6, opacity: .7 }}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

// ── Barre de recherche ──────────────────────────────────────
export function SearchBox({ value, onChange, placeholder = 'Rechercher…', width = 280 }: { value: string; onChange: (v: string) => void; placeholder?: string; width?: number }) {
  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8E9BAA" strokeWidth="2" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
      <input type="text" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)}
        style={{ height: 40, padding: '0 14px 0 36px', border: '1.5px solid #E8ECF0', borderRadius: 10, fontFamily: 'var(--font-body)', fontSize: '.85rem', width, maxWidth: '100%', outline: 'none' }} />
    </div>
  );
}

// ── Modale de confirmation (avec motif facultatif) ──────────
export interface ConfirmOptions {
  title:    string;
  texte?:   React.ReactNode;
  confirm:  string;
  variant?: 'primary' | 'success' | 'danger' | 'warning';
  /** Champ texte (motif, observations…) */
  champ?:   { label: string; required?: boolean; placeholder?: string; initial?: string };
  onConfirm: (texte: string) => Promise<unknown>;
}

/**
 * const { ask, node } = useConfirm();
 * ask({ title: 'Publier ?', confirm: 'Publier', onConfirm: () => api.patch(...) });
 */
export function useConfirm() {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [texte, setTexte] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const ask = useCallback((o: ConfirmOptions) => { setTexte(o.champ?.initial ?? ''); setErr(''); setOpts(o); }, []);
  const close = () => { if (!busy) setOpts(null); };

  const node = opts ? (
    <Modal title={opts.title} onClose={close} footer={<>
      <Btn variant="ghost" onClick={close} disabled={busy}>Annuler</Btn>
      <Btn variant={opts.variant ?? 'primary'} disabled={busy || (!!opts.champ?.required && !texte.trim())}
        onClick={async () => {
          setBusy(true); setErr('');
          try { await opts.onConfirm(texte.trim()); setOpts(null); }
          catch (e) { setErr(errMsg(e)); }
          finally { setBusy(false); }
        }}>
        {busy ? 'Veuillez patienter…' : opts.confirm}
      </Btn>
    </>}>
      {opts.texte && <div style={{ fontSize: '.86rem', color: C.sub, lineHeight: 1.6, marginBottom: opts.champ ? 14 : 0 }}>{opts.texte}</div>}
      {opts.champ && (
        <Field label={opts.champ.label} required={opts.champ.required}>
          <TextArea value={texte} onChange={e => setTexte(e.target.value)} placeholder={opts.champ.placeholder} autoFocus />
        </Field>
      )}
      {err && <div style={{ marginTop: 12 }}><Alert type="error">{err}</Alert></div>}
    </Modal>
  ) : null;

  return { ask, node };
}

// ── Frise d'étapes ──────────────────────────────────────────
export function Frise({ etapes, courante, echec }: { etapes: { key: string; label: string }[]; courante: number; echec?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto', padding: '4px 2px' }}>
      {etapes.map((e, i) => {
        const done = i < courante, cur = i === courante;
        const col = echec && cur ? C.red : done ? C.green : cur ? C.navy : '#C5CDD6';
        return (
          <React.Fragment key={e.key}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 92, flexShrink: 0 }}>
              <span style={{
                width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: done ? C.green : cur ? (echec ? C.red : C.navy) : '#fff', color: done || cur ? '#fff' : '#C5CDD6',
                border: `2px solid ${col}`, fontSize: '.72rem', fontWeight: 700,
                boxShadow: cur ? `0 0 0 4px ${col}22` : 'none',
              }}>
                {done ? <Icon.Check size={13} /> : echec && cur ? <Icon.X size={13} /> : i + 1}
              </span>
              <span style={{ fontSize: '.7rem', fontWeight: cur ? 700 : 500, color: cur ? (echec ? C.red : C.navy) : done ? C.sub : C.muted, textAlign: 'center', lineHeight: 1.25 }}>
                {echec && cur ? echec : e.label}
              </span>
            </div>
            {i < etapes.length - 1 && <div style={{ flex: 1, minWidth: 18, height: 2, marginTop: 14, background: i < courante ? C.green : '#E2E8F0' }} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── RIB (23 caractères : banque 5 · guichet 5 · compte 11 · clé 2) ──
export function formatRib(rib?: string): string {
  if (!rib) return '—';
  const r = rib.replace(/[\s-]/g, '');
  if (r.length !== 23) return rib;
  return `${r.slice(0, 5)} ${r.slice(5, 10)} ${r.slice(10, 21)} ${r.slice(21)}`;
}

/** RIB camerounais valide : 5 chiffres + 5 chiffres + 11 caractères + 2 chiffres */
export const ribValide = (r: string) => /^\d{5}\d{5}[A-Za-z0-9]{11}\d{2}$/.test(r.replace(/[\s-]/g, ''));

export function RibText({ rib }: { rib?: string }) {
  return <span style={{ fontFamily: 'monospace', fontSize: '.84rem', letterSpacing: '.02em' }}>{formatRib(rib)}</span>;
}

// ── Tableau des lignes d'un besoin ──────────────────────────
export function LignesBesoinTable({ lignes }: { lignes: LigneBesoin[] }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['#', 'Matière', 'Quantité', 'Spécifications techniques'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>
          {[...lignes].sort((a, b) => a.numeroOrdre - b.numeroOrdre).map(l => (
            <tr key={l.id} style={{ borderTop: '1px solid #F0F2F5' }}>
              <td style={{ ...td, width: 40, color: C.muted }}>{l.numeroOrdre}</td>
              <td style={td}>
                <p style={{ fontWeight: 600, color: C.navy }}>{l.matiereLibelle}</p>
                <code style={{ fontSize: '.7rem', color: C.muted, background: '#F0F2F5', padding: '1px 5px', borderRadius: 3 }}>{l.matiereReference}</code>
              </td>
              <td style={{ ...td, whiteSpace: 'nowrap', fontWeight: 600 }}>{nombre(l.quantiteDemandee)}</td>
              <td style={{ ...td, color: C.sub, fontSize: '.8rem' }}>{l.specifications || <span style={{ color: C.muted }}>—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Tableau des lignes d'une offre / d'un acte ──────────────
export function LignesPrixTable({ lignes, totalHT }: { lignes: LigneSoumission[]; totalHT?: number }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead><tr>{['#', 'Matière', 'Quantité', 'Prix unitaire HT', 'Montant HT', 'Remarques techniques'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
        <tbody>
          {[...lignes].sort((a, b) => a.numeroOrdre - b.numeroOrdre).map(l => (
            <tr key={l.ligneBesoinId} style={{ borderTop: '1px solid #F0F2F5' }}>
              <td style={{ ...td, width: 40, color: C.muted }}>{l.numeroOrdre}</td>
              <td style={td}>
                <p style={{ fontWeight: 600, color: C.navy }}>{l.matiereLibelle}</p>
                {l.matiereReference && <code style={{ fontSize: '.7rem', color: C.muted, background: '#F0F2F5', padding: '1px 5px', borderRadius: 3 }}>{l.matiereReference}</code>}
              </td>
              <td style={{ ...td, whiteSpace: 'nowrap' }}>{nombre(l.quantiteDemandee)}</td>
              <td style={{ ...td, whiteSpace: 'nowrap', fontFamily: 'monospace' }}>{fcfa(l.prixUnitairePropose)}</td>
              <td style={{ ...td, whiteSpace: 'nowrap', fontFamily: 'monospace', fontWeight: 600 }}>{fcfa(l.montantTotalLigneHT)}</td>
              <td style={{ ...td, color: C.sub, fontSize: '.8rem' }}>{l.remarquesTechniques || <span style={{ color: C.muted }}>—</span>}</td>
            </tr>
          ))}
          {typeof totalHT === 'number' && (
            <tr style={{ borderTop: `2px solid ${C.border}`, background: C.light }}>
              <td style={td} colSpan={4}><strong style={{ color: C.navy }}>Total HT</strong></td>
              <td style={{ ...td, fontFamily: 'monospace', fontWeight: 700, color: C.navy, whiteSpace: 'nowrap' }}>{fcfa(totalHT)}</td>
              <td style={td} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ── Récapitulatif des montants (HT / TVA / TTC / IR / net) ──
export function MontantsRecap({ ht, tauxTva, tva, ttc, tauxIr, ir, net }: {
  ht: number; tauxTva?: number; tva?: number; ttc: number; tauxIr?: number; ir?: number; net?: number;
}) {
  const row = (k: React.ReactNode, v: React.ReactNode, strong?: boolean, color?: string) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: `1px dashed ${C.border}` }}>
      <span style={{ fontSize: '.8rem', color: C.sub }}>{k}</span>
      <span style={{ fontFamily: 'monospace', fontSize: strong ? '.95rem' : '.84rem', fontWeight: strong ? 700 : 600, color: color ?? C.text, whiteSpace: 'nowrap' }}>{v}</span>
    </div>
  );
  return (
    <div>
      {row('Montant HT', fcfa(ht))}
      {typeof tva === 'number' && row(`TVA${typeof tauxTva === 'number' ? ` (${nombre(tauxTva)} %)` : ''}`, `+ ${fcfa(tva)}`)}
      {row('Montant TTC', fcfa(ttc), true, C.navy)}
      {typeof ir === 'number' && row(`Retenue IR${typeof tauxIr === 'number' ? ` (${nombre(tauxIr)} %)` : ''}`, `− ${fcfa(ir)}`, false, C.red)}
      {typeof net === 'number' && row('Net à payer', fcfa(net), true, C.green)}
    </div>
  );
}

// ── Compte à rebours vers une date limite ───────────────────
export function Echeance({ iso }: { iso?: string }) {
  if (!iso) return <span style={{ color: C.muted }}>—</span>;
  const ms = msRestantes(iso);
  const j = Math.ceil(ms / 86_400_000);
  const passe = ms <= 0;
  const color = passe ? C.red : j <= 2 ? C.amber : C.green;
  const txt = passe ? 'échue' : j <= 1 ? `${Math.max(1, Math.ceil(ms / 3_600_000))} h restantes` : `J-${j}`;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      {new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
      <span style={{ fontSize: '.68rem', fontWeight: 700, color, background: `${color}14`, border: `1px solid ${color}40`, padding: '1px 7px', borderRadius: 999 }}>{txt}</span>
    </span>
  );
}

/** Ligne cliquable d'un tableau (survol identique aux pages existantes) */
export const rowHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLTableRowElement>) => { e.currentTarget.style.background = '#F8F9FB'; },
  onMouseLeave: (e: React.MouseEvent<HTMLTableRowElement>) => { e.currentTarget.style.background = 'transparent'; },
};
