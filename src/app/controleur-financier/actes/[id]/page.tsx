'use client';

// ============================================================
// FICHIER  : src/app/controleur-financier/actes/[id]/page.tsx
// ROUTE    : /controleur-financier/actes/{id}
// RÔLE     : Contrôle préalable d'un acte par le CF (UC06),
//            incluant le quitus sur la nature économique (UC08)
//            et la réservation des AE (UC07) — une seule
//            décision enregistrée d'un bloc :
//              FAVORABLE          → quitus + réservation + VISE_CF
//              DEFAVORABLE_REJET  → retour en PROJET (motif)
//              SUSPENDU_RESERVES  → reste au contrôle (motif)
//
// API : GET  /actes/{id} · GET /credits/{creditId}
//       GET  /actes/{id}/visas · POST /actes/{id}/visas
// ============================================================

import React, { useCallback, useState } from 'react';
import { useParams } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import ActeVue, { ActeEntete } from '@/components/gbe/ActeVue';
import VisasHistorique from '@/components/gbe/VisasHistorique';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS, CREDIT_ENDPOINTS } from '@/constants/auth';
import { DECISION_VISA } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, Btn, Alert, Loading, useToast, Field, TextArea, ProgressBar } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError } from '@/components/gbe/widgets';
import { fcfa } from '@/lib/depense/format';
import type { ActeJuridique, CreditBudgetaire, DecisionVisa, Visa } from '@/types/gbe';

export default function CfActeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const session = useSession('CONTROLEUR_FINANCIER');
  const { show, node: toast } = useToast();

  const loader = useCallback(() => api.get<ActeJuridique>(DEPENSE_ENDPOINTS.ACTE(id)), [id]);
  const { data: a, loading, error, reload } = useApi(session ? loader : null, [session, loader]);
  const visasLoader = useCallback(() => api.get<Visa[]>(DEPENSE_ENDPOINTS.ACTE_VISAS(id)), [id]);
  const { data: visas, loading: lv, reload: reloadVisas } = useApi(session ? visasLoader : null, [session, visasLoader]);
  const creditId = a?.creditBudgetaireId;
  const creditLoader = useCallback(() => api.get<CreditBudgetaire>(CREDIT_ENDPOINTS.BY_ID(creditId!)), [creditId]);
  const { data: credit, loading: lc, error: ec, reload: reloadCredit } = useApi(session && creditId ? creditLoader : null, [session, creditId, creditLoader]);

  const aControler = a?.statut === 'SOUMIS_CONTROLE';

  return (
    <AppShell espace="CONTROLEUR_FINANCIER" session={session} active="actes"
      title={a ? `Contrôle de l'acte ${a.numero}` : 'Contrôle de l\'acte'}
      subtitle={a?.objet}
      back={{ href: APP_ROUTES.CF_ACTES, label: 'Retour aux actes à viser' }}
      actions={a && <Btn variant="ghost" icon={<Icon.Printer size={15} />} href={APP_ROUTES.DOC_BCA(a.id)}>Document imprimable</Btn>}>

      {loading && !a ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : a && (
        <>
          <ActeEntete a={a} />
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 360px', gap: 20, alignItems: 'start' }} className="dossier-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
              <ActeVue a={a} />
              <VisasHistorique visas={visas} loading={lv} />
            </div>

            <div style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Ligne de crédit */}
              <Card>
                <CardHeader title="Ligne de crédit" accent={C.green} subtitle="Disponibilité des autorisations d'engagement" />
                <div style={{ padding: 18 }}>
                  {!creditId ? <p style={{ fontSize: '.8rem', color: C.muted }}>Ligne de crédit non rattachée.</p>
                    : lc && !credit ? <Loading />
                    : ec ? <Alert type="error">{ec}</Alert>
                    : credit && <CreditCheck credit={credit} montant={a.montantTTC} dejaReserve={a.statut !== 'SOUMIS_CONTROLE'} />}
                </div>
              </Card>

              {aControler ? (
                <DecisionCard acte={a} credit={credit} session={session}
                  onDone={(m) => { show(m); reload(); reloadVisas(); reloadCredit(); }} />
              ) : (
                <Card padding={18}>
                  <Alert type={a.statut === 'ANNULE' ? 'error' : 'success'} title="Contrôle terminé">
                    {a.statut === 'PROJET' ? 'L\'acte a été renvoyé à l\'ordonnateur pour correction.' : 'Votre décision a été enregistrée ; l\'acte poursuit son circuit.'}
                  </Alert>
                </Card>
              )}
            </div>
          </div>
        </>
      )}
      {toast}
    </AppShell>
  );
}

function CreditCheck({ credit, montant, dejaReserve }: { credit: CreditBudgetaire; montant: number; dejaReserve: boolean }) {
  const ok = dejaReserve || credit.montantAEDisponible >= montant;
  const actif = credit.statut === 'DISPONIBLE';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ fontFamily: 'monospace', fontSize: '.76rem', fontWeight: 600, color: C.navy, wordBreak: 'break-all' }}>{credit.codeImputation}</p>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.74rem', color: C.sub, marginBottom: 4 }}>
          <span>AE disponibles</span><strong>{fcfa(credit.montantAEDisponible)}</strong>
        </div>
        <ProgressBar value={credit.montantAEDisponible} max={credit.montantAE} color={ok ? C.green : C.red} />
        <p style={{ fontSize: '.7rem', color: C.muted, marginTop: 4 }}>sur {fcfa(credit.montantAE)} · consommé {fcfa(credit.montantAEConsomme)}</p>
      </div>
      {!dejaReserve && (
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.8rem', padding: '8px 10px', borderRadius: 8, background: C.light }}>
          <span>Après réservation</span>
          <strong style={{ color: ok ? C.green : C.red }}>{fcfa(credit.montantAEDisponible - montant)}</strong>
        </div>
      )}
      {!actif && <Alert type="error">Crédit {credit.statut.toLowerCase()} : non consommable. Un visa favorable sera refusé.</Alert>}
      {actif && !ok && <Alert type="error">AE insuffisantes pour {fcfa(montant)}. Un visa favorable sera refusé : rejetez l&apos;acte.</Alert>}
    </div>
  );
}

function DecisionCard({ acte, credit, session, onDone }: {
  acte: ActeJuridique; credit: CreditBudgetaire | null; session: ReturnType<typeof useSession>;
  onDone: (msg: string) => void;
}) {
  const [decision, setDecision] = useState<DecisionVisa>('FAVORABLE');
  const [obs, setObs] = useState('');
  const [quitus, setQuitus] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const motifRequis = decision !== 'FAVORABLE';
  const creditKo = !!credit && (credit.statut !== 'DISPONIBLE' || credit.montantAEDisponible < acte.montantTTC);
  const permsFav = (session?.peut('VISA_CFI') ?? false) && (session?.peut('RESERVER_CREDIT') ?? false) && (session?.peut('QUITUS_NATURE') ?? false);
  const permVisa = session?.peut('VISA_CFI') ?? false;
  const bloque = busy || !permVisa || (motifRequis && !obs.trim()) || (decision === 'FAVORABLE' && (!quitus || !permsFav));

  async function valider() {
    setBusy(true); setErr('');
    try {
      await api.post(DEPENSE_ENDPOINTS.ACTE_VISAS(acte.id), { decision, observations: obs.trim() || undefined });
      onDone(decision === 'FAVORABLE' ? 'Visa favorable accordé : AE réservées, l\'ordonnateur peut signer.'
        : decision === 'DEFAVORABLE_REJET' ? 'Acte rejeté : renvoyé à l\'ordonnateur pour correction.'
        : 'Acte suspendu avec réserves : l\'ordonnateur est informé.');
      setObs('');
    } catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }

  const choix: DecisionVisa[] = ['FAVORABLE', 'SUSPENDU_RESERVES', 'DEFAVORABLE_REJET'];

  return (
    <Card>
      <CardHeader title="Décision du CF" accent={C.amber} subtitle="Une seule décision, enregistrée d'un bloc" />
      <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {choix.map(d => {
          const s = DECISION_VISA[d];
          const on = d === decision;
          return (
            <label key={d} style={{ display: 'flex', gap: 10, padding: '10px 12px', borderRadius: 10, cursor: 'pointer', border: `1.5px solid ${on ? s.dot : C.border}`, background: on ? s.bg : '#fff', transition: 'all .12s' }}>
              <input type="radio" checked={on} onChange={() => setDecision(d)} style={{ marginTop: 3 }} />
              <span>
                <span style={{ display: 'block', fontSize: '.85rem', fontWeight: 700, color: on ? s.color : C.navy }}>{s.label}</span>
                <span style={{ display: 'block', fontSize: '.72rem', color: C.sub, marginTop: 2, lineHeight: 1.4 }}>{s.aide}</span>
              </span>
            </label>
          );
        })}

        {decision === 'FAVORABLE' && (
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: '.8rem', color: C.sub, padding: '10px 12px', borderRadius: 10, background: C.light, cursor: 'pointer', lineHeight: 1.45 }}>
            <input type="checkbox" checked={quitus} onChange={e => setQuitus(e.target.checked)} style={{ marginTop: 3 }} />
            <span><strong style={{ color: C.navy }}>Quitus de classement</strong> : j&apos;atteste que les matières de l&apos;acte relèvent bien de la nature économique <code>{acte.natureEconomiqueCode}</code> {acte.natureEconomiqueLibelle ? `(${acte.natureEconomiqueLibelle})` : ''}.</span>
          </label>
        )}
        {decision === 'FAVORABLE' && creditKo && <Alert type="warning">La ligne de crédit ne permet pas la réservation : le serveur refusera le visa favorable.</Alert>}

        <Field label={motifRequis ? 'Motif (obligatoire)' : 'Observations'} required={motifRequis}>
          <TextArea value={obs} onChange={e => setObs(e.target.value)}
            placeholder={decision === 'FAVORABLE' ? 'Dossier régulier.' : decision === 'DEFAVORABLE_REJET' ? 'Ex. : imputation erronée, pièce manquante…' : 'Ex. : fournir le devis signé…'} />
        </Field>

        {err && <Alert type="error">{err}</Alert>}
        {!permVisa && <p style={{ fontSize: '.74rem', color: C.red }}>Permission « VISA_CFI » absente de votre mandat.</p>}
        {decision === 'FAVORABLE' && permVisa && !permsFav && <p style={{ fontSize: '.74rem', color: C.red }}>Un visa favorable requiert aussi les permissions « Réserver les crédits » et « Quitus nature ».</p>}

        <Btn full variant={decision === 'FAVORABLE' ? 'success' : decision === 'DEFAVORABLE_REJET' ? 'danger' : 'warning'}
          icon={decision === 'FAVORABLE' ? <Icon.Stamp /> : decision === 'DEFAVORABLE_REJET' ? <Icon.X /> : <Icon.Clock />}
          disabled={bloque} onClick={valider}>
          {busy ? 'Enregistrement…' : decision === 'FAVORABLE' ? `Viser et réserver ${fcfa(acte.montantTTC)}` : decision === 'DEFAVORABLE_REJET' ? 'Rejeter l\'acte' : 'Suspendre avec réserves'}
        </Btn>
      </div>
    </Card>
  );
}
