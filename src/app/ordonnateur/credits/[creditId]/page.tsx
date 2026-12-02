'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/credits/[creditId]/page.tsx
// ROUTE    : /ordonnateur/credits/{creditId}
// RÔLE     : Détail d'une ligne de crédit et opérations sur son
//            cycle de vie (permissions REVISER_AE / REVISER_CP) :
//
//   DISPONIBLE ──cantonner──▶ CANTONNE ──décantonner──▶ DISPONIBLE
//   DISPONIBLE ──suspendre──▶ SUSPENDU ──débloquer───▶ DISPONIBLE
//   DISPONIBLE / CANTONNE / SUSPENDU ──annuler──▶ ANNULE (définitif,
//   refusé si des AE ou CP sont consommés)
//   + révision du montant des AE et des CP
//
// API : GET /credits/{id}
//       PATCH /credits/{id}/cantonner | decantionner | suspendre
//             | debloquer | annuler   (204, sans corps)
//       PATCH /credits/{id}/ae | cp   { montant }
// ============================================================

import React, { useCallback, useState } from 'react';
import { useParams } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { APP_ROUTES, CREDIT_ENDPOINTS, canManageCredits } from '@/constants/auth';
import { getStatutConfig, libelleExercice } from '@/lib/creditHelpers';
import { ref } from '@/lib/gbe/referentiel';
import { useLibelleChapitre } from '@/lib/gbe/chapitres';
import { C, Card, CardHeader, Btn, Alert, Loading, InfoGrid, ProgressBar, Modal, Field, TextInput, useToast } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, useConfirm } from '@/components/gbe/widgets';
import { fcfa, dateCourte } from '@/lib/depense/format';
import type { CreditBudgetaire } from '@/types/gbe';

type Credit = CreditBudgetaire & { createdDate?: string; creditParentCodeImputation?: string; chapitreTutelleLibelle?: string };

const EXPLICATION: Record<string, string> = {
  DISPONIBLE: 'La ligne peut être consommée : réservations d\'AE par le CF et paiements sur CP.',
  CANTONNE: 'Crédits mis en réserve : la ligne ne peut plus être consommée tant qu\'elle n\'est pas décantonnée.',
  SUSPENDU: 'Ligne bloquée temporairement : aucune consommation possible jusqu\'au déblocage.',
  ANNULE: 'Statut terminal : la ligne est close et ne peut plus être utilisée.',
};

export default function CreditDetailPage() {
  const { creditId } = useParams<{ creditId: string }>();
  const session = useSession('ORDONNATEUR');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();
  const [revision, setRevision] = useState<'AE' | 'CP' | null>(null);

  const loader = useCallback(() => api.get<Credit>(CREDIT_ENDPOINTS.BY_ID(creditId)), [creditId]);
  const { data: c, loading, error, reload } = useApi(session ? loader : null, [session, loader]);
  // La réponse du crédit ne porte que l'année : on retrouve le code de l'exercice dans le référentiel
  const exLoader = useCallback(() => ref.exercices(), []);
  const { data: exercices } = useApi(session ? exLoader : null, [session, exLoader]);
  const libChap = useLibelleChapitre(c);
  const exercice = exercices?.find(e => e.id === c?.exerciceId);

  const gestion = canManageCredits(session?.ctx.role) ;
  const peutAE = gestion && (session?.peut('REVISER_AE') ?? false);
  const peutCP = gestion && (session?.peut('REVISER_CP') ?? false);
  const st = c ? getStatutConfig(c.statut) : null;

  const operation = (titre: string, texte: React.ReactNode, confirm: string, variant: 'primary' | 'warning' | 'danger' | 'success', url: string, ok: string) =>
    ask({ title: titre, texte, confirm, variant, onConfirm: async () => { await api.patch(url); show(ok); reload(); } });

  return (
    <AppShell espace="ORDONNATEUR" session={session} active="credits"
      title={c ? 'Ligne de crédit' : 'Crédit budgétaire'}
      subtitle={c?.codeImputation}
      back={{ href: APP_ROUTES.ORD_CREDITS, label: 'Retour aux crédits' }}
      notifHref={APP_ROUTES.ORD_NOTIFICATIONS}
      actions={st && <span style={{ display: 'inline-flex', padding: '4px 12px', borderRadius: 999, fontSize: '.75rem', fontWeight: 600, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>{st.label}</span>}>

      {loading && !c ? <Loading /> : error ? <Card><LoadError message={error} onRetry={reload} /></Card> : c && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 20, alignItems: 'start' }} className="dossier-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
            {/* Montants */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
              {([
                { t: 'Autorisations d\'engagement (AE)', total: c.montantAE, conso: c.montantAEConsomme, dispo: c.montantAEDisponible, color: C.green },
                { t: 'Crédits de paiement (CP)', total: c.montantCP, conso: c.montantCPConsomme, dispo: c.montantCPDisponible, color: C.blue },
              ]).map(k => (
                <Card key={k.t} padding={20} style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: k.color }} />
                  <p style={{ fontSize: '.75rem', color: C.muted }}>{k.t}</p>
                  <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, color: k.color, marginTop: 4 }}>{fcfa(k.dispo)}</p>
                  <p style={{ fontSize: '.72rem', color: C.muted, marginBottom: 10 }}>disponibles</p>
                  <ProgressBar value={k.dispo} max={k.total} color={k.color} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.74rem', color: C.sub, marginTop: 8 }}>
                    <span>Inscrit : <strong>{fcfa(k.total)}</strong></span>
                    <span>Consommé : <strong>{fcfa(k.conso)}</strong></span>
                  </div>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader title="Imputation" accent={C.amber} />
              <div style={{ padding: 24 }}>
                <InfoGrid items={[
                  { label: 'Code d\'imputation', value: c.codeImputation, mono: true },
                  { label: 'Exercice', value: libelleExercice(exercice ?? { annee: c.exerciceAnnee }) },
                  { label: 'Section', value: [c.sectionCode, c.sectionLibelle].filter(Boolean).join(' - ') || '—' },
                  { label: 'Programme', value: [c.programmeCode, c.programmeLibelle].filter(Boolean).join(' - ') || '—' },
                  { label: 'Action', value: c.actionLibelle ?? '—' },
                  { label: 'Chapitre', value: libChap(c) },
                  { label: 'Nature économique', value: [c.natureEconomiqueCode, c.natureEconomiqueLibelle].filter(Boolean).join(' - ') || '—' },
                  ...(c.creditParentCodeImputation ? [{ label: 'Crédit parent', value: c.creditParentCodeImputation, mono: true }] : []),
                  ...(c.createdDate ? [{ label: 'Inscrit le', value: dateCourte(c.createdDate) }] : []),
                ]} />
              </div>
            </Card>

            <Card padding={18}>
              <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 8 }}>Cycle de vie d&apos;une ligne de crédit</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: '.78rem', color: C.sub }}>
                {['DISPONIBLE', 'CANTONNE', 'SUSPENDU', 'ANNULE'].map(s => {
                  const cfg = getStatutConfig(s);
                  const on = s === c.statut;
                  return <span key={s} style={{ padding: '4px 12px', borderRadius: 999, fontWeight: on ? 700 : 500, background: on ? cfg.bg : '#fff', color: on ? cfg.color : C.muted, border: `1.5px solid ${on ? cfg.color : C.border}` }}>{cfg.label}</span>;
                })}
              </div>
              <p style={{ fontSize: '.8rem', color: C.sub, marginTop: 10, lineHeight: 1.5 }}>{EXPLICATION[c.statut] ?? ''}</p>
            </Card>
          </div>

          {/* Actions */}
          <div style={{ position: 'sticky', top: 90 }}>
            <Card>
              <CardHeader title="Actions disponibles" accent={C.amber} subtitle="Gestion de la ligne de crédit" />
              <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {!gestion && <Alert type="info">Votre rôle permet la consultation seule de cette ligne.</Alert>}

                {gestion && c.statut !== 'ANNULE' && <>
                  <Btn full variant="primary" icon={<Icon.Edit />} disabled={!peutAE} onClick={() => setRevision('AE')}>Réviser les AE</Btn>
                  <Btn full variant="primary" icon={<Icon.Edit />} disabled={!peutCP} onClick={() => setRevision('CP')}>Réviser les CP</Btn>
                  <div style={{ height: 1, background: C.border, margin: '4px 0' }} />
                </>}

                {gestion && c.statut === 'DISPONIBLE' && <>
                  <Btn full variant="outline" icon={<Icon.Lock />} disabled={!peutAE}
                    onClick={() => operation('Cantonner ce crédit ?', 'Les crédits sont mis en réserve : plus aucune réservation ni consommation tant qu\'ils ne sont pas décantonnés.', 'Cantonner', 'primary', CREDIT_ENDPOINTS.CANTONNER(creditId), 'Crédit cantonné.')}>Cantonner</Btn>
                  <Btn full variant="warning" icon={<Icon.Clock />} disabled={!peutAE}
                    onClick={() => operation('Suspendre ce crédit ?', 'La ligne est bloquée temporairement : aucune consommation possible jusqu\'au déblocage.', 'Suspendre', 'warning', CREDIT_ENDPOINTS.SUSPENDRE(creditId), 'Crédit suspendu.')}>Suspendre</Btn>
                </>}
                {gestion && c.statut === 'CANTONNE' && (
                  <Btn full variant="success" icon={<Icon.Check />} disabled={!peutAE}
                    onClick={() => operation('Décantonner ce crédit ?', 'La ligne redevient disponible et consommable.', 'Décantonner', 'success', CREDIT_ENDPOINTS.DECANTONNER(creditId), 'Crédit décantonné : ligne disponible.')}>Décantonner</Btn>
                )}
                {gestion && c.statut === 'SUSPENDU' && (
                  <Btn full variant="success" icon={<Icon.Check />} disabled={!peutAE}
                    onClick={() => operation('Débloquer ce crédit ?', 'La ligne redevient disponible et consommable.', 'Débloquer', 'success', CREDIT_ENDPOINTS.DEBLOQUER(creditId), 'Crédit débloqué : ligne disponible.')}>Débloquer</Btn>
                )}
                {gestion && c.statut !== 'ANNULE' && (
                  <Btn full variant="ghost" icon={<Icon.X />} disabled={!peutAE}
                    onClick={() => operation('Annuler ce crédit ?', <>Statut <strong>définitif</strong>. L&apos;annulation est refusée tant que des AE ou des CP sont consommés{(c.montantAEConsomme > 0 || c.montantCPConsomme > 0) ? ' — c\'est le cas de cette ligne.' : '.'}</>, 'Annuler le crédit', 'danger', CREDIT_ENDPOINTS.ANNULER(creditId), 'Crédit annulé.')}>Annuler le crédit</Btn>
                )}
                {c.statut === 'ANNULE' && <Alert type="error">Ligne annulée : aucune opération possible.</Alert>}
                {gestion && (!peutAE || !peutCP) && <p style={{ fontSize: '.72rem', color: C.muted }}>Permissions requises : « Réviser les AE » (statut et AE), « Réviser les CP ».</p>}
              </div>
            </Card>
          </div>
        </div>
      )}

      {revision && c && (
        <RevisionModal type={revision} credit={c} onClose={() => setRevision(null)}
          onDone={() => { setRevision(null); show(`Montant des ${revision} révisé.`); reload(); }} />
      )}
      {confirmNode}
      {toast}
    </AppShell>
  );
}

function RevisionModal({ type, credit, onClose, onDone }: { type: 'AE' | 'CP'; credit: Credit; onClose: () => void; onDone: () => void }) {
  const actuel = type === 'AE' ? credit.montantAE : credit.montantCP;
  const conso = type === 'AE' ? credit.montantAEConsomme : credit.montantCPConsomme;
  const [v, setV] = useState(String(actuel));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const n = Number(v);

  async function save() {
    if (!(n >= 0.01)) { setErr('Montant invalide (minimum 0,01).'); return; }
    setBusy(true); setErr('');
    try { await api.patch(type === 'AE' ? CREDIT_ENDPOINTS.MODIFIER_AE(credit.id) : CREDIT_ENDPOINTS.MODIFIER_CP(credit.id), { montant: n }); onDone(); }
    catch (e) { setErr(errMsg(e)); setBusy(false); }
  }

  return (
    <Modal title={`Réviser les ${type === 'AE' ? 'autorisations d\'engagement' : 'crédits de paiement'}`} onClose={onClose} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy || n === actuel}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '.8rem' }}>
          <div style={{ padding: 12, borderRadius: 10, background: C.light }}>Montant actuel<br /><strong>{fcfa(actuel)}</strong></div>
          <div style={{ padding: 12, borderRadius: 10, background: C.light }}>Déjà consommé<br /><strong>{fcfa(conso)}</strong></div>
        </div>
        <Field label={`Nouveau montant des ${type} (FCFA)`} required>
          <TextInput type="number" min={0} step="1" value={v} onChange={e => setV(e.target.value)} autoFocus />
        </Field>
        {n > 0 && n !== actuel && (
          <p style={{ fontSize: '.8rem', color: n > actuel ? C.green : C.amber }}>
            {n > actuel ? `Augmentation de ${fcfa(n - actuel)}` : `Diminution de ${fcfa(actuel - n)}`} · nouveau disponible ≈ {fcfa(n - conso)}
          </p>
        )}
        {n > 0 && n < conso && <Alert type="warning">Le nouveau montant est inférieur au montant déjà consommé : le serveur risque de refuser.</Alert>}
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
