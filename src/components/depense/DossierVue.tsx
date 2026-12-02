'use client';

// ============================================================
// FICHIER  : src/components/depense/DossierVue.tsx
// RÔLE     : Vue complète d'un dossier de dépense, partagée
//            par les 5 acteurs. Sections :
//              1. En-tête + frise du cycle de vie
//              2. Panneau d'actions propre à l'acteur
//              3. Expression du besoin (+ lignes, vérif. CM)
//              4. Soumissions & analyse IA
//              5. Acte juridique
//              6. Contrôle financier (quitus, réservation, visa)
//              7. Exécution & réception (livraison, PV)
//              8. Liquidation, ordonnancement & paiement
//              9. Historique
// ============================================================

import React from 'react';
import Link from 'next/link';
import type { ActeurDepense, DossierDepense, Soumission } from '@/types/depense';
import type { DepenseState } from '@/lib/depense/workflow';
import { actionAttendue } from '@/lib/depense/workflow';
import { FORMES_ACTE } from '@/lib/depense/regles';
import { fcfa, dateCourte, dateHeure, nombre, joursRestants } from '@/lib/depense/format';
import { getMatiere, getNature } from '@/data/referentielDepense';
import { ACTEURS } from './config';
import { Card, CardHeader, InfoGrid, StatutBadge, Pill, th, td, C, ScoreRing, Alert, ProgressBar } from './ui';
import { Icon } from './icons';
import { DossierFrise, DossierHistorique } from './DossierTimeline';
import ActionsPanel from './ActionsPanel';

interface Props {
  dossier: DossierDepense;
  state:   DepenseState;
  acteur:  ActeurDepense;
}

const Section = ({ title, accent, subtitle, right, children }: { title: string; accent?: string; subtitle?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) => (
  <Card style={{ marginBottom: 20 }}>
    <CardHeader title={title} accent={accent} subtitle={subtitle} right={right} />
    <div style={{ padding: '18px 24px' }}>{children}</div>
  </Card>
);

const Sub = ({ children }: { children: React.ReactNode }) => (
  <p style={{ fontSize: '.74rem', fontWeight: 700, color: C.navy, textTransform: 'uppercase', letterSpacing: '.06em', margin: '18px 0 10px' }}>{children}</p>
);

export default function DossierVue({ dossier: d, state, acteur }: Props) {
  const ligne = state.lignes.find(l => l.id === d.ligneBudgetaireId);
  const nature = getNature(d.natureCode);
  const prochaine = actionAttendue(d);
  const estFournisseur = acteur === 'FOURNISSEUR';
  const moiFournisseur = state.currentFournisseurId;
  const retenue = d.soumissions.find(x => x.id === d.soumissionRetenueId);
  const fournisseurRetenu = retenue ? state.fournisseurs.find(f => f.id === retenue.fournisseurId) : undefined;

  // Un fournisseur ne voit que sa propre offre
  const soumissionsVisibles: Soumission[] = estFournisseur ? d.soumissions.filter(x => x.fournisseurId === moiFournisseur) : d.soumissions;
  const historique = estFournisseur
    ? d.historique.filter(h => {
        if (h.acteur !== 'FOURNISSEUR') return true;
        const moi = state.fournisseurs.find(f => f.id === moiFournisseur)?.raisonSociale;
        return !(h.action.startsWith('Offre') && h.detail && h.detail !== moi);
      })
    : d.historique;

  const meilleurScore = Math.max(0, ...d.soumissions.map(x => x.analyse?.scoreGlobal ?? 0));

  return (
    <div>
      {/* ── 1. En-tête ── */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap', borderBottom: `1px solid ${C.border}` }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
              <code style={{ fontSize: '.78rem', background: '#F0F2F5', color: C.sub, padding: '3px 9px', borderRadius: 5 }}>{d.reference}</code>
              <StatutBadge statut={d.statut} />
              {d.acte && <Pill color={FORMES_ACTE[d.acte.type].couleur}>{FORMES_ACTE[d.acte.type].codeForme} · {d.acte.numero}</Pill>}
              {d.estLocation && <Pill color="#B45309">Location</Pill>}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: C.navy, lineHeight: 1.25 }}>{d.objet}</h2>
            <p style={{ fontSize: '.8rem', color: C.muted, marginTop: 4 }}>{d.structureEmettrice} · Exercice {d.exercice} · Exprimé le {dateCourte(d.dateExpression)}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em' }}>{d.acte ? 'Montant de l\'acte (TTC)' : 'Montant estimé (HT)'}</p>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 700, color: C.navy }}>{fcfa(d.acte?.montantTTC ?? d.montantEstime)}</p>
            {fournisseurRetenu && <p style={{ fontSize: '.78rem', color: C.sub }}>Titulaire : <strong>{fournisseurRetenu.raisonSociale}</strong></p>}
          </div>
        </div>
        <div style={{ padding: '18px 24px' }}>
          <DossierFrise dossier={d} />
          {prochaine && (
            <div style={{
              marginTop: 14, padding: '10px 14px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
              background: prochaine.acteur === acteur ? '#FEF2F2' : C.light,
              border: `1px solid ${prochaine.acteur === acteur ? '#FECACA' : C.border}`,
            }}>
              <Icon.Clock size={15} />
              <span style={{ fontSize: '.82rem', color: C.sub }}>Prochaine étape :</span>
              <strong style={{ fontSize: '.84rem', color: prochaine.acteur === acteur ? '#991B1B' : C.navy }}>{prochaine.libelle}</strong>
              <Pill color={ACTEURS[prochaine.acteur].color}>{ACTEURS[prochaine.acteur].label}</Pill>
              {prochaine.acteur === acteur && <span style={{ marginLeft: 'auto', fontSize: '.74rem', fontWeight: 700, color: C.red }}>À vous d&apos;agir ↓</span>}
            </div>
          )}
        </div>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 340px', gap: 20, alignItems: 'start' }} className="dossier-grid">
        <div style={{ minWidth: 0 }}>

          {/* ── 3. Expression du besoin ── */}
          <Section title="Expression du besoin" accent={C.blue} subtitle={d.description || undefined}>
            <InfoGrid items={[
              { label: 'Structure émettrice', value: d.structureEmettrice },
              { label: 'Imputation budgétaire', value: ligne?.code, mono: true },
              { label: 'Ligne', value: ligne?.libelle },
              { label: 'Programme', value: ligne && `${ligne.programme.code} - ${ligne.programme.libelle}` },
              { label: 'Action · Activité · Tâche', value: ligne && `${ligne.action.code} · ${ligne.activite.code} · ${ligne.tache.code} - ${ligne.tache.libelle}` },
              { label: 'Nature économique', value: nature ? `${nature.code} - ${nature.libelle}` : d.natureCode },
              { label: 'Date d\'expression', value: dateCourte(d.dateExpression) },
              {
                label: 'Clôture des soumissions',
                value: <>{dateCourte(d.dateClotureSoumission)}{d.statut === 'PUBLIEE' && (() => { const j = joursRestants(d.dateClotureSoumission); return <span style={{ marginLeft: 6, fontSize: '.72rem', color: j < 0 ? C.red : C.amber, fontWeight: 600 }}>({j < 0 ? 'échue' : `J-${j}`})</span>; })()}</>,
              },
              { label: 'Montant estimé (HT)', value: <strong>{fcfa(d.montantEstime)}</strong> },
            ]} />

            <Sub>Lignes du besoin</Sub>
            <div style={{ overflowX: 'auto', border: `1px solid ${C.border}`, borderRadius: 10 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead><tr>{['N°', 'Matière', 'Quantité', 'PU estimé', 'Montant', 'Spécifications'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {d.lignes.map(l => {
                    const m = getMatiere(l.matiereCode);
                    const compat = m?.natureCode === d.natureCode;
                    return (
                      <tr key={l.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                        <td style={td}>{l.numeroOrdre}</td>
                        <td style={td}>
                          <p style={{ fontWeight: 600, color: C.navy }}>{m?.designation}</p>
                          <p style={{ fontSize: '.7rem', color: compat ? C.muted : C.red }}>{l.matiereCode} · nature {m?.natureCode}{!compat && ' ⚠ incompatible'}</p>
                        </td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{nombre(l.quantiteDemandee)} {m?.unite}</td>
                        <td style={{ ...td, whiteSpace: 'nowrap' }}>{fcfa(l.prixUnitaireEstime)}</td>
                        <td style={{ ...td, whiteSpace: 'nowrap', fontWeight: 600 }}>{fcfa(l.quantiteDemandee * l.prixUnitaireEstime)}</td>
                        <td style={{ ...td, fontSize: '.78rem', color: C.sub }}>{l.specifications || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {d.verificationCM && (
              <div style={{ marginTop: 14 }}>
                <Alert type={d.verificationCM.conforme ? 'success' : 'error'} title={`Vérification du comptable matières — ${d.verificationCM.conforme ? 'conforme' : 'non conforme'} (${dateCourte(d.verificationCM.date)})`}>
                  {d.verificationCM.observations || 'Matières classées conformément à la nomenclature.'}
                </Alert>
              </div>
            )}
          </Section>

          {/* ── 4. Soumissions & analyse IA ── */}
          {soumissionsVisibles.length > 0 && (
            <Section
              title={estFournisseur ? 'Mon offre' : `Soumissions reçues (${d.soumissions.length})`}
              accent="#7C3AED"
              subtitle={d.soumissions.some(x => x.analyse) && !estFournisseur ? 'Classement établi par l\'analyse IA (conformité 40 %, prix 40 %, délai 20 %)' : undefined}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {soumissionsVisibles
                  .slice()
                  .sort((a, b) => (b.analyse?.scoreGlobal ?? 0) - (a.analyse?.scoreGlobal ?? 0))
                  .map(sm => {
                    const f = state.fournisseurs.find(x => x.id === sm.fournisseurId);
                    const rib = f?.coordonnees.find(c => c.id === sm.coordonneeBancaireId);
                    const a = sm.analyse;
                    const top = a && a.scoreGlobal === meilleurScore && !estFournisseur;
                    const sCol = sm.statut === 'RETENUE' ? C.green : sm.statut === 'NON_RETENUE' ? C.muted : sm.statut === 'EVALUEE' ? '#7C3AED' : C.blue;
                    return (
                      <div key={sm.id} style={{ border: `1.5px solid ${sm.statut === 'RETENUE' ? '#86EFAC' : top ? '#DDD6FE' : C.border}`, borderRadius: 12, padding: 16, background: sm.statut === 'RETENUE' ? '#F0FDF4' : '#fff' }}>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                          {a && <ScoreRing score={a.scoreGlobal} />}
                          <div style={{ flex: 1, minWidth: 220 }}>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                              <p style={{ fontWeight: 700, color: C.navy }}>{f?.raisonSociale}</p>
                              <Pill color={sCol}>{sm.statut.replace('_', ' ').toLowerCase()}</Pill>
                              {top && sm.statut !== 'RETENUE' && <Pill color="#7C3AED"><Icon.Sparkles size={12} /> Recommandée IA</Pill>}
                            </div>
                            <p style={{ fontSize: '.74rem', color: C.muted, marginTop: 3 }}>{sm.numero} · déposée le {dateHeure(sm.dateSoumission)} · NIU {f?.niu}</p>
                            <div style={{ display: 'flex', gap: 22, marginTop: 10, flexWrap: 'wrap' }}>
                              <div><p style={{ fontSize: '.68rem', color: C.muted }}>Montant HT</p><p style={{ fontWeight: 700, color: C.navy }}>{fcfa(sm.montantProposeHT)}</p></div>
                              <div><p style={{ fontSize: '.68rem', color: C.muted }}>Montant TTC</p><p style={{ fontWeight: 600 }}>{fcfa(sm.montantProposeTTC)}</p></div>
                              <div><p style={{ fontSize: '.68rem', color: C.muted }}>Délai</p><p style={{ fontWeight: 600 }}>{sm.delaiProposeJours} jours</p></div>
                              <div><p style={{ fontSize: '.68rem', color: C.muted }}>Écart / estimation</p><p style={{ fontWeight: 600, color: sm.montantProposeHT > d.montantEstime ? C.red : C.green }}>{d.montantEstime ? `${sm.montantProposeHT > d.montantEstime ? '+' : ''}${(((sm.montantProposeHT / d.montantEstime) - 1) * 100).toFixed(1)} %` : '—'}</p></div>
                              <div><p style={{ fontSize: '.68rem', color: C.muted }}>RIB</p><p style={{ fontSize: '.76rem', fontFamily: 'monospace' }}>{rib?.banque ?? '—'}</p></div>
                            </div>
                            {sm.observations && <p style={{ fontSize: '.78rem', color: C.sub, marginTop: 8, fontStyle: 'italic' }}>« {sm.observations} »</p>}
                          </div>
                        </div>

                        {/* Détail des prix par ligne */}
                        <details style={{ marginTop: 10 }}>
                          <summary style={{ fontSize: '.76rem', color: C.navy, cursor: 'pointer', fontWeight: 600 }}>Détail des prix par ligne</summary>
                          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 8 }}>
                            <thead><tr>{['Ligne', 'PU proposé', 'PU mercuriale', 'Sous-total HT', 'Remarques'].map(h => <th key={h} style={{ ...th, padding: '7px 10px' }}>{h}</th>)}</tr></thead>
                            <tbody>
                              {d.lignes.map(l => {
                                const ls = sm.lignes.find(x => x.ligneBesoinId === l.id);
                                const m = getMatiere(l.matiereCode);
                                const ecart = ls && m ? ls.prixUnitairePropose / m.prixReference : 1;
                                return (
                                  <tr key={l.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                                    <td style={{ ...td, padding: '7px 10px', fontSize: '.78rem' }}>{l.numeroOrdre}. {m?.designation}</td>
                                    <td style={{ ...td, padding: '7px 10px', fontSize: '.78rem', color: ecart > 1.4 ? C.red : ecart < .5 ? C.amber : C.text, fontWeight: 600 }}>{fcfa(ls?.prixUnitairePropose)}</td>
                                    <td style={{ ...td, padding: '7px 10px', fontSize: '.78rem', color: C.muted }}>{fcfa(m?.prixReference)}</td>
                                    <td style={{ ...td, padding: '7px 10px', fontSize: '.78rem' }}>{fcfa((ls?.prixUnitairePropose ?? 0) * l.quantiteDemandee)}</td>
                                    <td style={{ ...td, padding: '7px 10px', fontSize: '.74rem', color: C.sub }}>{ls?.remarquesTechniques || '—'}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </details>

                        {/* Analyse IA */}
                        {a && !estFournisseur && (
                          <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: '#FAF5FF', border: '1px solid #E9D5FF' }}>
                            <p style={{ fontSize: '.74rem', fontWeight: 700, color: '#6B21A8', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                              <Icon.Sparkles size={13} /> Analyse IA — avis {a.avis.toLowerCase()} · {dateHeure(a.dateAnalyse)}
                            </p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 8 }}>
                              {[['Conformité', a.scoreConformite], ['Prix', a.scorePrix], ['Délai', a.scoreDelai]].map(([k, v]) => (
                                <div key={k as string}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.7rem', color: C.sub, marginBottom: 3 }}><span>{k}</span><strong>{v}</strong></div>
                                  <ProgressBar value={v as number} max={100} color={(v as number) >= 75 ? C.green : (v as number) >= 50 ? C.amber : C.red} height={6} />
                                </div>
                              ))}
                            </div>
                            <p style={{ fontSize: '.76rem', color: C.text }}>
                              Compatibilité matière / nature : <strong style={{ color: a.compatibiliteMatiereNature ? C.green : C.red }}>{a.compatibiliteMatiereNature ? 'OK' : 'NON'}</strong> — {a.recommandation}
                            </p>
                            {a.alertes.length > 0 && (
                              <ul style={{ margin: '6px 0 0 18px', fontSize: '.74rem', color: '#991B1B' }}>
                                {a.alertes.map((x, i) => <li key={i}>{x}</li>)}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </Section>
          )}

          {/* ── 5. Acte juridique ── */}
          {d.acte && (!estFournisseur || retenue?.fournisseurId === moiFournisseur) && (
            <Section
              title={`Acte juridique — ${FORMES_ACTE[d.acte.type].designation}`}
              accent={FORMES_ACTE[d.acte.type].couleur}
              subtitle={`Circuit : ${FORMES_ACTE[d.acte.type].circuitVisa}`}
              right={<Link href={`/documents/acte/${d.id}`} target="_blank" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '.8rem', fontWeight: 600, color: C.navy, padding: '7px 12px', border: `1.5px solid ${C.navy}30`, borderRadius: 8 }}><Icon.Printer size={14} /> Document officiel</Link>}
            >
              {d.motifRejetCF && d.statut === 'ATTRIBUEE' && (
                <div style={{ marginBottom: 14 }}><Alert type="error" title="Visa refusé par le Contrôleur Financier">{d.motifRejetCF}</Alert></div>
              )}
              <InfoGrid items={[
                { label: 'Numéro', value: d.acte.numero, mono: true },
                { label: 'Statut de l\'acte', value: <Pill color={d.acte.statut === 'SIGNE' ? C.green : d.acte.statut === 'REJETE' ? C.red : C.navy}>{d.acte.statut.replace('_', ' ')}</Pill> },
                { label: 'Titulaire', value: fournisseurRetenu?.raisonSociale },
                { label: 'Montant HT', value: fcfa(d.acte.montantTotalHT) },
                { label: 'TVA (19,25 %)', value: fcfa(d.acte.tva) },
                { label: 'Montant TTC', value: <strong>{fcfa(d.acte.montantTTC)}</strong> },
                { label: 'Retenue AIR', value: fcfa(d.acte.retenueAIR) },
                { label: 'Net à payer', value: <strong style={{ color: C.green }}>{fcfa(d.acte.montantNetAPayer)}</strong> },
                { label: 'Délai d\'exécution', value: `${d.acte.delaiExecution} jours` },
                { label: 'Créé le', value: dateCourte(d.acte.dateCreation) },
                { label: 'Signé le', value: d.acte.dateSignature ? `${dateCourte(d.acte.dateSignature)} (${d.acte.signatureElectronique ? 'électronique' : 'manuscrite'})` : '—' },
                { label: 'Notifié le', value: dateCourte(d.acte.dateNotification) },
                ...Object.entries(d.acte.details).map(([k, v]) => ({ label: k, value: v, mono: /code|qr|n°/i.test(k) })),
              ]} />
              <p style={{ marginTop: 14, fontSize: '.8rem', color: C.sub, fontStyle: 'italic' }}>Arrêté à la somme de : <strong style={{ color: C.navy }}>{d.acte.montantEnLettres}</strong> TTC.</p>
              <Sub>Pièces exigibles</Sub>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {d.acte.piecesExigibles.map(p => <Pill key={p} color={C.sub}><Icon.File size={12} /> {p}</Pill>)}
              </div>
            </Section>
          )}

          {/* ── 6. Contrôle financier ── */}
          {(d.quitus || d.reservation || d.visaEngagement) && !estFournisseur && (
            <Section title="Contrôle financier — visa préalable" accent={C.amber}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                <MiniCard titre="Quitus de classement" ok={d.quitus?.conforme} vide="En attente">
                  {d.quitus && <><p>{d.quitus.reference}</p><p>{dateCourte(d.quitus.date)}</p>{d.quitus.observations && <p style={{ fontStyle: 'italic' }}>{d.quitus.observations}</p>}</>}
                </MiniCard>
                <MiniCard titre="Réservation de crédits" ok={d.reservation ? d.reservation.statut !== 'ANNULEE' : undefined} vide="Non réservés">
                  {d.reservation && <><p>{d.reservation.numero} — {d.reservation.statut.toLowerCase()}</p><p><strong>{fcfa(d.reservation.montant)}</strong></p><p>{dateCourte(d.reservation.dateReservation)}</p></>}
                </MiniCard>
                <MiniCard titre="Visa d'engagement" ok={d.visaEngagement ? d.visaEngagement.decision === 'ACCORDE' : undefined} vide="En attente">
                  {d.visaEngagement && <><p>{d.visaEngagement.numero} — {d.visaEngagement.decision.toLowerCase()}</p><p>{dateCourte(d.visaEngagement.dateVisa)}</p>{d.visaEngagement.observations && <p style={{ fontStyle: 'italic' }}>{d.visaEngagement.observations}</p>}</>}
                </MiniCard>
              </div>
              {ligne && (
                <div style={{ marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.76rem', color: C.sub, marginBottom: 5 }}>
                    <span>AE disponibles sur la ligne {ligne.code}</span>
                    <strong>{fcfa(ligne.aeDisponible)} / {fcfa(ligne.montantAE)}</strong>
                  </div>
                  <ProgressBar value={ligne.aeDisponible} max={ligne.montantAE} color={ligne.aeDisponible / ligne.montantAE < .2 ? C.red : C.green} />
                </div>
              )}
            </Section>
          )}
          {estFournisseur && d.visaEngagement?.decision === 'ACCORDE' && retenue?.fournisseurId === moiFournisseur && (
            <div style={{ marginBottom: 20 }}><Alert type="success" title="Engagement visé par le Contrôleur Financier">Visa {d.visaEngagement.numero} du {dateCourte(d.visaEngagement.dateVisa)}.</Alert></div>
          )}

          {/* ── 7. Exécution & réception ── */}
          {(d.livraison || d.pvs.length > 0) && (!estFournisseur || retenue?.fournisseurId === moiFournisseur) && (
            <Section title="Exécution & réception" accent="#7C3AED">
              <InfoGrid items={[
                { label: 'Notification (ordre de service)', value: dateHeure(d.acte?.dateNotification) },
                { label: 'Accusé de réception fournisseur', value: dateHeure(d.livraison?.dateAccuseReception) },
                { label: 'Livraison déclarée', value: dateHeure(d.livraison?.dateLivraison) },
                { label: 'Bordereau de livraison', value: d.livraison?.bordereau ?? '—', mono: true },
              ]} />
              {d.pvs.length > 0 && <Sub>Procès-verbaux</Sub>}
              {d.pvs.map(pv => (
                <div key={pv.numero} style={{ marginBottom: 10 }}>
                  <Alert type={pv.conforme ? 'success' : 'error'} title={`${pv.type === 'RECEPTION' ? 'PV de réception sans réserve' : 'PV de non-conformité'} — ${pv.numero} (${dateCourte(pv.date)})`}>
                    {pv.observations}
                    <ul style={{ margin: '4px 0 0 18px' }}>
                      {pv.lignes.map(l => {
                        const lb = d.lignes.find(x => x.id === l.ligneBesoinId);
                        const m = lb && getMatiere(lb.matiereCode);
                        return <li key={l.ligneBesoinId}>{m?.designation} : {nombre(l.quantiteRecue)} / {nombre(lb?.quantiteDemandee ?? 0)} {m?.unite} — {l.conforme ? 'conforme' : 'non conforme'}</li>;
                      })}
                    </ul>
                  </Alert>
                </div>
              ))}
            </Section>
          )}

          {/* ── 8. Liquidation, ordonnancement & paiement ── */}
          {d.demandePaiement && (!estFournisseur || retenue?.fournisseurId === moiFournisseur) && (
            <Section title="Liquidation, ordonnancement & paiement" accent={C.green}>
              <Sub>Demande de paiement {d.demandePaiement.numero}</Sub>
              <InfoGrid items={[
                { label: 'Déposée le', value: dateHeure(d.demandePaiement.dateDemande) },
                { label: 'Facture', value: d.demandePaiement.facture.numero, mono: true },
                { label: 'Montant facturé TTC', value: fcfa(d.demandePaiement.facture.montantTTC) },
                { label: 'Statut', value: <Pill color={d.demandePaiement.statut === 'REJETEE' ? C.red : d.demandePaiement.statut === 'LIQUIDEE' ? C.green : C.blue}>{d.demandePaiement.statut.toLowerCase()}</Pill> },
              ]} />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                {d.demandePaiement.pieces.map(p => <Pill key={p.numero} color={C.navy}><Icon.File size={12} /> {p.libelle} ({p.numero})</Pill>)}
              </div>

              {d.liquidation && (
                <>
                  <Sub>Liquidation {d.liquidation.numero}</Sub>
                  <InfoGrid items={[
                    { label: 'Date', value: dateCourte(d.liquidation.dateLiquidation) },
                    { label: 'Montant liquidé (TTC)', value: fcfa(d.liquidation.montantLiquide) },
                    { label: 'Retenues fiscales (AIR)', value: fcfa(d.liquidation.retenues) },
                    { label: 'Net à mandater', value: <strong style={{ color: C.green }}>{fcfa(d.liquidation.netALiquider)}</strong> },
                  ]} />
                </>
              )}

              {d.ordonnancement && (
                <>
                  <Sub>Ordonnancement {d.ordonnancement.numero}</Sub>
                  {d.ordonnancement.statut === 'REJETE' && <div style={{ marginBottom: 10 }}><Alert type="error" title="Ordonnancement rejeté par le CF">{d.ordonnancement.motifRejet}</Alert></div>}
                  <InfoGrid items={[
                    { label: 'Statut', value: <Pill color={d.ordonnancement.statut === 'REJETE' ? C.red : C.navy}>{d.ordonnancement.statut.replace(/_/g, ' ').toLowerCase()}</Pill> },
                    { label: 'Montant du mandat', value: <strong>{fcfa(d.ordonnancement.montant)}</strong> },
                    { label: 'Généré le', value: dateCourte(d.ordonnancement.dateOrdonnancement) },
                    { label: 'Signé le', value: dateCourte(d.ordonnancement.dateSignature) },
                    { label: 'Transmis au CF', value: dateCourte(d.ordonnancement.dateTransmissionCF) },
                    { label: 'Visa CF', value: d.visaOrdonnancement ? `${d.visaOrdonnancement.numero} (${d.visaOrdonnancement.decision.toLowerCase()})` : '—' },
                    { label: 'Transmis au Trésor', value: dateCourte(d.ordonnancement.dateTransmissionTresor) },
                    { label: 'Prise en charge', value: d.priseEnCharge ? `${d.priseEnCharge.numero} — ${dateCourte(d.priseEnCharge.datePriseEnCharge)}` : '—' },
                  ]} />
                </>
              )}

              {d.paiement && (
                <div style={{ marginTop: 16, padding: 16, borderRadius: 12, background: 'linear-gradient(135deg, #007A3D10, #FCD11610)', border: '1px solid #86EFAC' }}>
                  <p style={{ fontWeight: 700, color: C.green, display: 'flex', alignItems: 'center', gap: 8 }}><Icon.Check /> Virement exécuté — {d.paiement.reference}</p>
                  <p style={{ fontSize: '.82rem', color: C.sub, marginTop: 6 }}>
                    {fcfa(d.paiement.montant)} versés le {dateHeure(d.paiement.datePaiement)} sur le compte <code>{d.paiement.iban}</code> ({d.paiement.banque}).
                  </p>
                  {d.paiement.dateConstatFournisseur && <p style={{ fontSize: '.76rem', color: C.muted, marginTop: 4 }}>Règlement constaté par le fournisseur le {dateHeure(d.paiement.dateConstatFournisseur)}.</p>}
                </div>
              )}
            </Section>
          )}

          {/* ── 9. Historique ── */}
          <Section title="Historique du dossier" accent={C.muted}>
            <DossierHistorique dossier={{ ...d, historique }} />
          </Section>
        </div>

        {/* ── 2. Panneau d'actions ── */}
        <div style={{ position: 'sticky', top: 90 }}>
          <ActionsPanel dossier={d} state={state} acteur={acteur} />
        </div>
      </div>

      <style>{`@media (max-width: 1100px) { .dossier-grid { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}

function MiniCard({ titre, ok, vide, children }: { titre: string; ok?: boolean; vide: string; children?: React.ReactNode }) {
  const color = ok === undefined ? C.muted : ok ? C.green : C.red;
  return (
    <div style={{ border: `1.5px solid ${ok === undefined ? C.border : ok ? '#BBF7D0' : '#FECACA'}`, borderRadius: 10, padding: 12, background: ok === undefined ? C.light : ok ? '#F0FDF4' : '#FEF2F2' }}>
      <p style={{ fontSize: '.74rem', fontWeight: 700, color, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        {ok === undefined ? <Icon.Clock size={13} /> : ok ? <Icon.Check size={13} /> : <Icon.X size={13} />} {titre}
      </p>
      <div style={{ fontSize: '.76rem', color: C.sub, display: 'flex', flexDirection: 'column', gap: 2 }}>{children ?? <p>{vide}</p>}</div>
    </div>
  );
}
