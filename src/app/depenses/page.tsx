'use client';

// ============================================================
// FICHIER  : src/app/depenses/page.tsx
// ROUTE    : /depenses
// RÔLE     : Accueil de la DÉMONSTRATION de l'exécution de la
//            dépense (livraison → paiement), seule partie du
//            circuit pas encore servie par le back-end :
//              - accès aux espaces acteurs (pages démo)
//              - cycle de vie : partie réelle / partie démo
//              - réinitialisation du jeu de données
// ============================================================

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { ActeurDepense } from '@/types/depense';
import { useDepenses, reinitialiserDemo } from '@/lib/depense/store';
import { actionAttendue } from '@/lib/depense/workflow';
import { ACTEURS, STATUT_DOSSIER, ETAPES, PHASES, STATUTS_EXECUTION } from '@/components/depense/config';
import { Card, CardHeader, Btn, Modal, C, Loading } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { fcfa } from '@/lib/depense/format';

const ORDRE: ActeurDepense[] = ['FOURNISSEUR', 'COMPTABLE_MATIERE', 'ORDONNATEUR', 'CONTROLEUR_FINANCIER', 'COMPTABLE_PUBLIC'];

/** Point d'entrée démo de chaque acteur (phase d'exécution) */
const ENTREE: Record<ActeurDepense, { href: string; mission: string }> = {
  FOURNISSEUR:          { href: '/fournisseur/commandes',               mission: 'Accuser réception de la commande, déclarer la livraison puis introduire la demande de paiement.' },
  COMPTABLE_MATIERE:    { href: '/comptable-matiere/dashboard',         mission: 'Constater la livraison et dresser le procès-verbal de réception (ou de non-conformité).' },
  ORDONNATEUR:          { href: '/ordonnateur/execution',               mission: 'Liquider la dépense, générer, signer et transmettre l\'ordonnancement.' },
  CONTROLEUR_FINANCIER: { href: '/controleur-financier/ordonnancements', mission: 'Viser l\'ordonnancement et transmettre le dossier au Trésor.' },
  COMPTABLE_PUBLIC:     { href: '/comptable-public/mandats',            mission: 'Prendre en charge le mandat et exécuter le virement bancaire.' },
};

export default function DepensesHubPage() {
  const { state } = useDepenses();
  const [confirm, setConfirm] = useState(false);

  return (
    <div style={{ minHeight: '100vh', background: C.bg, fontFamily: 'var(--font-body)' }}>
      {/* En-tête */}
      <header style={{ background: 'linear-gradient(135deg, #0D2B55 0%, #091e3a 100%)', color: '#fff' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', padding: '28px 32px', display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div style={{ width: 58, height: 58, borderRadius: '50%', border: '2px solid rgba(255,255,255,.25)', overflow: 'hidden', flexShrink: 0 }}>
            <Image src="/images/logo-minfi.png" alt="MINFI" width={58} height={58} style={{ objectFit: 'cover' }} />
          </div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <p style={{ fontSize: '.7rem', letterSpacing: '.14em', textTransform: 'uppercase', color: 'rgba(255,255,255,.55)' }}>Ministère des Finances · Direction Générale du Budget</p>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700, marginTop: 4 }}>GBE — Démonstration de l&apos;exécution de la dépense</h1>
            <p style={{ fontSize: '.86rem', color: 'rgba(255,255,255,.7)', marginTop: 4 }}>Livraison, réception, liquidation, ordonnancement et paiement par virement bancaire</p>
          </div>
          <Btn variant="outline" icon={<Icon.Refresh size={15} />} onClick={() => setConfirm(true)}>Réinitialiser la démo</Btn>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 5 }}>
          <div style={{ background: '#007A3D' }} /><div style={{ background: '#CE1126' }} /><div style={{ background: '#FCD116' }} />
        </div>
      </header>

      <div style={{ background: '#FFFBEB', borderBottom: '1px solid #FCD34D', padding: '9px 32px', fontSize: '.78rem', color: '#92400E', textAlign: 'center' }}>
        <strong>Démonstration</strong> — l&apos;expression du besoin, les offres, l&apos;acte, le visa du CF et la notification sont <strong>réels</strong> (back-end, après connexion).
        L&apos;exécution qui suit est simulée : données fictives enregistrées dans ce navigateur.
      </div>

      <main style={{ maxWidth: 1240, margin: '0 auto', padding: '28px 32px 60px' }}>
        {!state ? <Loading /> : (
          <>
            {/* Choix de l'espace */}
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: C.navy, fontWeight: 700, marginBottom: 14 }}>Espaces acteurs — phase d&apos;exécution</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 32 }}>
              {ORDRE.map(a => {
                const cfg = ACTEURS[a];
                const n = state.dossiers.filter(d => {
                  if (!STATUTS_EXECUTION.includes(d.statut)) return false;
                  const x = actionAttendue(d);
                  if (!x || x.acteur !== a) return false;
                  if (a === 'FOURNISSEUR') return d.statut !== 'PUBLIEE';
                  return true;
                }).length;
                return (
                  <Link key={a} href={ENTREE[a].href} style={{ textDecoration: 'none' }}>
                    <div
                      style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${C.border}`, padding: 20, height: '100%', position: 'relative', overflow: 'hidden', transition: 'all .15s', display: 'flex', flexDirection: 'column' }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = cfg.color; e.currentTarget.style.boxShadow = `0 6px 20px ${cfg.color}25`; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}
                    >
                      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: cfg.color }} />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div style={{ width: 48, height: 48, borderRadius: 12, background: `${cfg.color}15`, color: cfg.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{cfg.icon}</div>
                        {n > 0 && <span style={{ fontSize: '.7rem', background: C.red, color: '#fff', borderRadius: 999, padding: '2px 9px', fontWeight: 700 }}>{n} à traiter</span>}
                      </div>
                      <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.02rem', color: C.navy, marginTop: 14 }}>{cfg.label}</p>
                      <p style={{ fontSize: '.72rem', color: cfg.color, fontWeight: 600, marginTop: 2 }}>{cfg.sousTitre}</p>
                      <p style={{ fontSize: '.78rem', color: C.muted, marginTop: 8, lineHeight: 1.5, flex: 1 }}>{ENTREE[a].mission}</p>
                      <p style={{ fontSize: '.8rem', fontWeight: 600, color: cfg.color, marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>Entrer <Icon.Arrow size={14} /></p>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Cycle de vie */}
            <Card style={{ marginBottom: 24 }}>
              <CardHeader title="Cycle de vie d'une dépense" subtitle="États du diagramme UML — les deux premières phases sont servies par le back-end" accent={C.navy} />
              <div style={{ padding: 20 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '12px 14px', borderRadius: 10, background: '#F0FDF4', border: '1px solid #BBF7D0', marginBottom: 18, color: '#166534' }}>
                  <Icon.Check size={16} />
                  <span style={{ fontSize: '.82rem', flex: 1, minWidth: 240 }}><strong>Expression du besoin et engagement juridique : circuit réel.</strong> Connectez-vous avec un compte Ordonnateur, Fournisseur ou Contrôleur financier.</span>
                  <Btn small variant="success" href="/login">Se connecter</Btn>
                  <Btn small variant="outline" href="/besoins-ouverts">Portail public</Btn>
                </div>
                {PHASES.filter(ph => ph.statuts.some(st => STATUTS_EXECUTION.includes(st))).map(ph => (
                  <div key={ph.key} style={{ marginBottom: 18 }}>
                    <p style={{ fontSize: '.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: ph.color, marginBottom: 8 }}>{ph.label}</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
                      {ph.statuts.map(st => {
                        const cfg = STATUT_DOSSIER[st];
                        const n = state.dossiers.filter(d => d.statut === st).length;
                        return (
                          <div key={st} style={{ border: `1px solid ${C.border}`, borderLeft: `4px solid ${cfg.dot}`, borderRadius: 10, padding: '10px 12px', background: '#fff' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '.8rem', fontWeight: 700, color: C.navy }}>{ETAPES.indexOf(st) + 1}. {cfg.label}</span>
                              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: n ? cfg.dot : '#D1D8E0' }}>{n}</span>
                            </div>
                            <p style={{ fontSize: '.72rem', color: C.muted, marginTop: 3 }}>{cfg.description}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Synthèse */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              {[
                { l: 'Dossiers en exécution', v: String(state.dossiers.filter(d => STATUTS_EXECUTION.includes(d.statut)).length) },
                { l: 'Fournisseurs simulés', v: String(state.fournisseurs.length) },
                { l: 'Payés — soldés', v: String(state.dossiers.filter(d => d.statut === 'PAYE_SOLDE').length) },
                { l: 'Montant total payé', v: fcfa(state.dossiers.reduce((t, d) => t + (d.paiement?.montant ?? 0), 0)) },
              ].map(k => (
                <div key={k.l} style={{ background: '#fff', borderRadius: 12, border: `1px solid ${C.border}`, padding: 16 }}>
                  <p style={{ fontSize: '.74rem', color: C.muted }}>{k.l}</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.3rem', color: C.navy, marginTop: 4 }}>{k.v}</p>
                </div>
              ))}
            </div>

            <p style={{ textAlign: 'center', fontSize: '.74rem', color: C.muted, marginTop: 32 }}>
              Toute l&apos;application (besoins, offres, actes, visas, crédits, administration) est accessible via <Link href="/login" style={{ color: C.navy }}>/login</Link>.
            </p>
          </>
        )}
      </main>

      {confirm && (
        <Modal title="Réinitialiser les données de démonstration ?" onClose={() => setConfirm(false)} footer={<>
          <Btn variant="ghost" onClick={() => setConfirm(false)}>Annuler</Btn>
          <Btn variant="danger" onClick={() => { reinitialiserDemo(); setConfirm(false); }}>Réinitialiser</Btn>
        </>}>
          <p style={{ fontSize: '.86rem', color: C.sub, lineHeight: 1.6 }}>Les actions de démonstration seront perdues et les dossiers fictifs régénérés. Les données réelles du back-end ne sont pas concernées.</p>
        </Modal>
      )}
    </div>
  );
}
