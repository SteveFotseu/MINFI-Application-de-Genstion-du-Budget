'use client';

// ============================================================
// FICHIER  : src/components/depense/ActionsPanel.tsx
// RÔLE     : Panneau « Actions disponibles » d'un dossier,
//            spécifique à chaque acteur (cas d'utilisation) :
//   Ordonnateur  : publier, clôturer, analyse IA, retenir,
//                  sans suite, forme d'acte, transmettre CF,
//                  signer, notifier, liquider, ordonnancer…
//   Fournisseur  : soumissionner, accuser réception, livrer,
//                  demande de paiement, constater règlement
//   Compt. mat.  : vérifier le besoin, constater la livraison
//   CF           : quitus, réserver, viser / rejeter acte,
//                  viser / rejeter ordonnancement, → Trésor
//   Compt. public: prise en charge, virement
// ============================================================

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ActeurDepense, DossierDepense, TypeActe, PieceJustificative } from '@/types/depense';
import * as W from '@/lib/depense/workflow';
import type { DepenseState } from '@/lib/depense/workflow';
import { FORMES_ACTE, montantSoumissionHT, TAUX_TVA, verifierEligibilite } from '@/lib/depense/regles';
import { fcfa, nombre } from '@/lib/depense/format';
import { getMatiere, getNature } from '@/data/referentielDepense';
import { useDepenses } from '@/lib/depense/store';
import { ACTEURS } from './config';
import { Card, CardHeader, Btn, Modal, Field, TextArea, TextInput, Select, Alert, C, useToast, useAction, th, td } from './ui';
import { Icon } from './icons';

interface Props { dossier: DossierDepense; state: DepenseState; acteur: ActeurDepense }

interface Prompt {
  title:      string;
  texte?:     React.ReactNode;
  champ?:     { label: string; required?: boolean; placeholder?: string; initial?: string };
  choix?:     { label: string; value: string }[];
  confirm:    string;
  variant?:   'primary' | 'success' | 'danger' | 'warning';
  onConfirm:  (texte: string, choix: string) => boolean | void;
}

export default function ActionsPanel({ dossier: d, state, acteur }: Props) {
  const router = useRouter();
  const { run } = useDepenses();
  const { show, node: toast } = useToast();
  const act = useAction(show);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [texte, setTexte] = useState('');
  const [choix, setChoix] = useState('');
  const [modal, setModal] = useState<'soumission' | 'reception' | 'paiement' | 'livraison' | null>(null);

  const ouvrir = (p: Prompt) => { setTexte(p.champ?.initial ?? ''); setChoix(p.choix?.[0]?.value ?? ''); setPrompt(p); };
  const fermer = () => setPrompt(null);

  const cfg = ACTEURS[acteur];
  const prochaine = W.actionAttendue(d);
  const actions: React.ReactNode[] = [];
  const add = (n: React.ReactNode) => actions.push(<div key={actions.length}>{n}</div>);
  const ligne = state.lignes.find(l => l.id === d.ligneBudgetaireId);

  // ════════════════ ORDONNATEUR ════════════════
  if (acteur === 'ORDONNATEUR') {
    if (d.statut === 'BROUILLON') {
      if (!d.verificationCM) add(<Alert type="info">Le comptable matières n&apos;a pas encore vérifié ce besoin. Vous pouvez néanmoins le publier.</Alert>);
      add(<Btn full variant="success" icon={<Icon.Megaphone />} onClick={() => act(() => run(W.publierBesoin, d.id), 'Besoin publié : la consultation est ouverte aux fournisseurs.')}>Publier l&apos;expression de besoin</Btn>);
      add(<Btn full variant="ghost" icon={<Icon.Trash />} onClick={() => ouvrir({
        title: 'Supprimer ce brouillon ?', texte: 'Cette action est irréversible.', confirm: 'Supprimer', variant: 'danger',
        onConfirm: () => { const ok = act(() => run(W.supprimerBesoin, d.id), 'Brouillon supprimé.'); if (ok) router.push('/ordonnateur/execution'); return ok; },
      })}>Supprimer</Btn>);
    }
    if (d.statut === 'PUBLIEE') {
      add(<Btn full variant="primary" icon={<Icon.Lock />} onClick={() => ouvrir({
        title: 'Clôturer les soumissions ?',
        texte: <>{d.soumissions.length} offre(s) reçue(s). Après clôture, plus aucune offre ne pourra être déposée et l&apos;évaluation pourra commencer.</>,
        confirm: 'Clôturer', onConfirm: () => act(() => run(W.cloturerSoumissions, d.id), 'Soumissions clôturées — dossier en évaluation.'),
      })}>Clôturer les soumissions</Btn>);
    }
    if (d.statut === 'EN_EVALUATION') {
      add(<Btn full variant="primary" icon={<Icon.Sparkles />} disabled={d.soumissions.length === 0}
        onClick={() => act(() => run(W.lancerAnalyseIA, d.id), 'Analyse IA terminée : les offres ont été notées et classées.')}>
        {d.soumissions.some(x => x.analyse) ? 'Relancer l\'analyse IA' : 'Lancer l\'analyse IA des offres'}
      </Btn>);
      if (d.soumissions.length > 0) {
        add(<Btn full variant="success" icon={<Icon.Check />} onClick={() => ouvrir({
          title: 'Retenir une soumission',
          texte: 'Le projet d\'acte juridique sera généré automatiquement (forme déterminée selon le montant).',
          choix: [...d.soumissions]
            .sort((a, b) => (b.analyse?.scoreGlobal ?? 0) - (a.analyse?.scoreGlobal ?? 0))
            .map(x => ({ value: x.id, label: `${state.fournisseurs.find(f => f.id === x.fournisseurId)?.raisonSociale} — ${fcfa(x.montantProposeTTC)} TTC${x.analyse ? ` — score ${x.analyse.scoreGlobal}` : ''}` })),
          confirm: 'Retenir et générer l\'acte', variant: 'success',
          onConfirm: (_, c) => act(() => run(W.retenirSoumission, d.id, c), 'Soumission retenue — projet d\'acte juridique généré.'),
        })}>Retenir une soumission</Btn>);
      }
    }
    if (['BROUILLON', 'PUBLIEE', 'EN_EVALUATION'].includes(d.statut)) {
      add(<Btn full variant="ghost" icon={<Icon.X />} onClick={() => ouvrir({
        title: 'Déclarer sans suite / infructueux',
        champ: { label: 'Motif', required: true, placeholder: d.soumissions.length === 0 ? 'Aucune offre reçue…' : 'Aucune offre valide…' },
        confirm: 'Déclarer sans suite', variant: 'danger',
        onConfirm: t => act(() => run(W.declarerSansSuite, d.id, t), 'Dossier déclaré sans suite.'),
      })}>Déclarer sans suite</Btn>);
    }
    if (d.statut === 'ATTRIBUEE' && d.acte) {
      add(<Field label="Forme de l'acte (FormeActeStrategie)" hint="Proposée automatiquement selon le montant TTC.">
        <Select value={d.acte.type} onChange={e => act(() => run(W.changerFormeActe, d.id, e.target.value as TypeActe), 'Forme de l\'acte modifiée.')}>
          {(Object.keys(FORMES_ACTE) as TypeActe[]).map(t => {
            const ok = verifierEligibilite(t, d.acte!.montantTTC, d.estLocation).ok;
            return <option key={t} value={t} disabled={!ok}>{FORMES_ACTE[t].designation}{!ok ? ' (non éligible)' : ''}</option>;
          })}
        </Select>
      </Field>);
      add(<Btn full variant="primary" icon={<Icon.Send />} onClick={() => act(() => run(W.transmettreActeAuCF, d.id), 'Projet d\'acte transmis au Contrôleur Financier.')}>
        {d.motifRejetCF ? 'Retransmettre au CF' : 'Transmettre le dossier au CF'}
      </Btn>);
    }
    if (d.statut === 'VISE_CF') {
      add(<Btn full variant="success" icon={<Icon.Pen />} onClick={() => ouvrir({
        title: 'Signer l\'acte juridique',
        texte: <>Acte {d.acte?.numero} — {fcfa(d.acte?.montantTTC)} TTC. La signature consomme les AE réservées et génère le document officiel.</>,
        choix: [{ value: 'oui', label: 'Signature électronique (certificat)' }, { value: 'non', label: 'Signature manuscrite (scan)' }],
        confirm: 'Signer', variant: 'success',
        onConfirm: (_, c) => act(() => run(W.signerActe, d.id, c === 'oui'), 'Acte signé : engagement juridique constitué.'),
      })}>Signer l&apos;acte juridique</Btn>);
    }
    if (d.statut === 'SIGNE_ENGAGE') {
      add(<Btn full variant="primary" icon={<Icon.Send />} onClick={() => act(() => run(W.notifierFournisseur, d.id), 'Acte notifié au fournisseur (ordre de service).')}>Notifier le fournisseur</Btn>);
    }
    if (d.statut === 'RECEPTIONNE_MATIERE' && d.demandePaiement?.statut === 'SOUMISE') {
      add(<Btn full variant="success" icon={<Icon.Check />} onClick={() => ouvrir({
        title: 'Liquider la dépense',
        texte: <>Vérification des pièces et du service fait. Montant : <strong>{fcfa(d.acte?.montantTTC)}</strong> TTC, retenue AIR {fcfa(d.acte?.retenueAIR)}, net à mandater <strong>{fcfa(d.acte?.montantNetAPayer)}</strong>.</>,
        champ: { label: 'Observations', placeholder: 'Pièces vérifiées, service fait constaté.' },
        confirm: 'Liquider', variant: 'success',
        onConfirm: t => act(() => run(W.liquiderDepense, d.id, t), 'Dépense liquidée.'),
      })}>Liquider la dépense</Btn>);
      add(<Btn full variant="ghost" icon={<Icon.X />} onClick={() => ouvrir({
        title: 'Rejeter la demande de paiement', champ: { label: 'Motif', required: true }, confirm: 'Rejeter', variant: 'danger',
        onConfirm: t => act(() => run(W.rejeterDemandePaiement, d.id, t), 'Demande de paiement rejetée.'),
      })}>Rejeter la demande</Btn>);
    }
    if (d.statut === 'FACTURE_LIQUIDEE') {
      const o = d.ordonnancement;
      if (!o || o.statut === 'REJETE') add(<Btn full variant="primary" icon={<Icon.File />} onClick={() => act(() => run(W.genererOrdonnancement, d.id), 'Projet d\'ordonnancement généré.')}>Générer le projet d&apos;ordonnancement</Btn>);
      if (o?.statut === 'PROJET') add(<Btn full variant="success" icon={<Icon.Pen />} onClick={() => act(() => run(W.signerOrdonnancement, d.id), 'Ordonnancement signé — mandat émis.')}>Signer l&apos;ordonnancement</Btn>);
      if (o?.statut === 'SIGNE' && !o.dateTransmissionCF) add(<Btn full variant="primary" icon={<Icon.Send />} onClick={() => act(() => run(W.transmettreOrdonnancementCF, d.id), 'Dossier d\'ordonnancement transmis au CF.')}>Transmettre au CF pour visa</Btn>);
    }
  }

  // ════════════════ FOURNISSEUR ════════════════
  const moi = state.currentFournisseurId;
  const titulaire = d.soumissions.find(x => x.id === d.soumissionRetenueId)?.fournisseurId === moi;
  if (acteur === 'FOURNISSEUR') {
    const monOffre = d.soumissions.find(x => x.fournisseurId === moi);
    if (d.statut === 'PUBLIEE') {
      add(<Btn full variant="success" icon={<Icon.Send />} onClick={() => setModal('soumission')}>{monOffre ? 'Modifier mon offre' : 'Soumissionner'}</Btn>);
      if (monOffre) add(<Btn full variant="ghost" icon={<Icon.Trash />} onClick={() => ouvrir({
        title: 'Retirer mon offre ?', confirm: 'Retirer', variant: 'danger',
        onConfirm: () => act(() => run(W.retirerSoumission, d.id, moi), 'Offre retirée.'),
      })}>Retirer mon offre</Btn>);
    }
    if (titulaire && d.statut === 'EN_COURS_LIVRAISON') {
      if (!d.livraison?.dateAccuseReception) add(<Btn full variant="primary" icon={<Icon.Check />} onClick={() => act(() => run(W.accuserReception, d.id), 'Notification réceptionnée.')}>Accuser réception de la notification</Btn>);
      else if (!d.livraison.dateLivraison) add(<Btn full variant="success" icon={<Icon.Truck />} onClick={() => ouvrir({
        title: 'Déclarer la livraison', texte: 'Livraison physique au magasin de la structure.',
        champ: { label: 'N° du bordereau de livraison', required: true, placeholder: 'BL-2026-…' },
        confirm: 'Confirmer la livraison', variant: 'success',
        onConfirm: t => act(() => run(W.declarerLivraison, d.id, t, ''), 'Livraison déclarée — en attente du constat du comptable matières.'),
      })}>Déclarer la livraison</Btn>);
      else add(<Alert type="info">Livraison effectuée. Le comptable matières doit dresser le PV de réception.</Alert>);
      const nc = [...d.pvs].reverse().find(p => p.type === 'NON_CONFORMITE');
      if (nc && !d.livraison?.dateLivraison) add(<Alert type="error" title="Livraison non conforme — reprise demandée">{nc.observations}</Alert>);
    }
    if (titulaire && d.statut === 'RECEPTIONNE_MATIERE') {
      if (!d.demandePaiement || d.demandePaiement.statut === 'REJETEE') {
        if (d.demandePaiement?.statut === 'REJETEE') add(<Alert type="error">Votre précédente demande a été rejetée. Vous pouvez en introduire une nouvelle.</Alert>);
        add(<Btn full variant="success" icon={<Icon.Wallet />} onClick={() => setModal('paiement')}>Introduire la demande de paiement</Btn>);
      } else add(<Alert type="info">Demande de paiement {d.demandePaiement.numero} en cours de liquidation.</Alert>);
    }
    if (titulaire && d.statut === 'PAYE_SOLDE' && !d.paiement?.dateConstatFournisseur) {
      add(<Btn full variant="success" icon={<Icon.Check />} onClick={() => act(() => run(W.constaterReglement, d.id), 'Règlement constaté. Merci !')}>Constater le règlement reçu</Btn>);
    }
  }

  // ════════════════ COMPTABLE MATIÈRES ════════════════
  if (acteur === 'COMPTABLE_MATIERE') {
    if (d.statut === 'BROUILLON' || d.statut === 'PUBLIEE') {
      const incompat = d.lignes.filter(l => getMatiere(l.matiereCode)?.natureCode !== d.natureCode);
      if (incompat.length) add(<Alert type="warning" title="Contrôle automatique">{incompat.length} ligne(s) dont la matière ne correspond pas à la nature économique {d.natureCode}.</Alert>);
      add(<Btn full variant={d.verificationCM ? 'outline' : 'primary'} icon={<Icon.Clipboard />} onClick={() => ouvrir({
        title: 'Vérifier le besoin & classer les matières',
        texte: <>Nature économique de l&apos;imputation : <strong>{d.natureCode} - {getNature(d.natureCode)?.libelle}</strong></>,
        choix: [{ value: 'oui', label: 'Conforme — matières correctement classées' }, { value: 'non', label: 'Non conforme — correction requise' }],
        champ: { label: 'Observations', placeholder: 'Matières conformes à la nomenclature…' },
        confirm: 'Enregistrer la vérification',
        onConfirm: (t, c) => act(() => run(W.verifierBesoin, d.id, c === 'oui', t), 'Vérification enregistrée.'),
      })}>{d.verificationCM ? 'Refaire la vérification' : 'Vérifier le besoin'}</Btn>);
    }
    if (d.statut === 'EN_COURS_LIVRAISON') {
      if (d.livraison?.dateLivraison) add(<Btn full variant="primary" icon={<Icon.Package />} onClick={() => setModal('reception')}>Constater la livraison (PV)</Btn>);
      else add(<Alert type="info">En attente de la livraison du fournisseur.</Alert>);
    }
  }

  // ════════════════ CONTRÔLEUR FINANCIER ════════════════
  if (acteur === 'CONTROLEUR_FINANCIER') {
    if (d.statut === 'CONTROLE_PREALABLE_CF') {
      const incompat = d.lignes.filter(l => getMatiere(l.matiereCode)?.natureCode !== d.natureCode);
      add(<Btn full variant={d.quitus ? 'outline' : 'primary'} icon={<Icon.Clipboard />} onClick={() => ouvrir({
        title: 'Quitus sur le classement en nature économique',
        texte: <>
          Nature de l&apos;imputation : <strong>{d.natureCode} - {getNature(d.natureCode)?.libelle}</strong>.<br />
          {incompat.length === 0
            ? <span style={{ color: C.green }}>✔ Toutes les matières sont compatibles avec cette nature.</span>
            : <span style={{ color: C.red }}>⚠ {incompat.length} matière(s) incompatible(s).</span>}
        </>,
        choix: [{ value: 'oui', label: 'Accorder le quitus (classement conforme)' }, { value: 'non', label: 'Refuser (classement non conforme)' }],
        champ: { label: 'Observations' },
        confirm: 'Enregistrer',
        onConfirm: (t, c) => act(() => run(W.donnerQuitus, d.id, c === 'oui', t), 'Quitus enregistré.'),
      })}>{d.quitus ? 'Modifier le quitus' : '1. Donner le quitus de classement'}</Btn>);
      add(<Btn full variant="primary" icon={<Icon.Lock />} disabled={!d.quitus?.conforme || (!!d.reservation && d.reservation.statut !== 'ANNULEE')} onClick={() => ouvrir({
        title: 'Réserver les crédits budgétaires',
        texte: <>Blocage de <strong>{fcfa(d.acte?.montantTTC)}</strong> d&apos;AE sur la ligne <code>{ligne?.code}</code>.<br />AE disponibles : <strong>{fcfa(ligne?.aeDisponible)}</strong> → après réservation : <strong>{fcfa((ligne?.aeDisponible ?? 0) - (d.acte?.montantTTC ?? 0))}</strong></>,
        confirm: 'Réserver', variant: 'warning',
        onConfirm: () => act(() => run(W.reserverCredits, d.id), 'Crédits réservés.'),
      })}>2. Réserver les crédits</Btn>);
      add(<Btn full variant="success" icon={<Icon.Stamp />} disabled={!d.quitus?.conforme || !d.reservation || d.reservation.statut === 'ANNULEE'} onClick={() => ouvrir({
        title: 'Délivrer le visa favorable', champ: { label: 'Observations', placeholder: 'Dossier régulier.' }, confirm: 'Viser', variant: 'success',
        onConfirm: t => act(() => run(W.viserActe, d.id, t), 'Visa favorable accordé.'),
      })}>3. Viser l&apos;acte</Btn>);
      add(<Btn full variant="ghost" icon={<Icon.X />} onClick={() => ouvrir({
        title: 'Refuser le visa / rejeter', texte: 'Le dossier retournera à l\'ordonnateur pour correction. Les crédits éventuellement réservés seront libérés.',
        champ: { label: 'Motif du rejet', required: true }, confirm: 'Rejeter', variant: 'danger',
        onConfirm: t => act(() => run(W.rejeterActe, d.id, t), 'Acte rejeté — retourné à l\'ordonnateur.'),
      })}>Rejeter (correction demandée)</Btn>);
    }
    if (d.statut === 'FACTURE_LIQUIDEE' && d.ordonnancement) {
      const o = d.ordonnancement;
      if (o.statut === 'SIGNE' && o.dateTransmissionCF) {
        add(<Alert type="info">Contrôle de la liquidation et des retenues fiscales : AIR {fcfa(d.liquidation?.retenues)}, net {fcfa(d.liquidation?.netALiquider)}.</Alert>);
        add(<Btn full variant="success" icon={<Icon.Stamp />} onClick={() => ouvrir({
          title: 'Viser le projet d\'ordonnancement', champ: { label: 'Observations', placeholder: 'Liquidation et retenues vérifiées.' }, confirm: 'Viser', variant: 'success',
          onConfirm: t => act(() => run(W.viserOrdonnancement, d.id, t), 'Ordonnancement visé.'),
        })}>Viser l&apos;ordonnancement</Btn>);
        add(<Btn full variant="ghost" icon={<Icon.X />} onClick={() => ouvrir({
          title: 'Rejeter l\'ordonnancement', champ: { label: 'Motif', required: true }, confirm: 'Rejeter', variant: 'danger',
          onConfirm: t => act(() => run(W.rejeterOrdonnancement, d.id, t), 'Ordonnancement rejeté.'),
        })}>Rejeter</Btn>);
      }
      if (o.statut === 'VISE') add(<Btn full variant="primary" icon={<Icon.Send />} onClick={() => act(() => run(W.transmettreAuTresor, d.id), 'Dossier transmis au Trésor (Comptable Public).')}>Transmettre au Trésor</Btn>);
    }
  }

  // ════════════════ COMPTABLE PUBLIC ════════════════
  if (acteur === 'COMPTABLE_PUBLIC' && d.statut === 'ORDONNANCE_TRANSMIS_TRESOR') {
    const sm = d.soumissions.find(x => x.id === d.soumissionRetenueId);
    const f = state.fournisseurs.find(x => x.id === sm?.fournisseurId);
    const rib = f?.coordonnees.find(c => c.id === sm?.coordonneeBancaireId);
    if (!d.priseEnCharge) {
      add(<Btn full variant="primary" icon={<Icon.Inbox />} onClick={() => ouvrir({
        title: 'Prendre en charge le mandat', texte: <>Contrôle de régularité comptable du mandat {d.ordonnancement?.numero} ({fcfa(d.ordonnancement?.montant)}).</>,
        champ: { label: 'Observations', placeholder: 'Contrôle de régularité satisfaisant.' }, confirm: 'Prendre en charge',
        onConfirm: t => act(() => run(W.prendreEnCharge, d.id, t), 'Mandat pris en charge.'),
      })}>Prendre en charge le mandat</Btn>);
    } else {
      add(<Btn full variant="success" icon={<Icon.Bank />} onClick={() => ouvrir({
        title: 'Exécuter le virement bancaire',
        texte: <>
          Bénéficiaire : <strong>{f?.raisonSociale}</strong><br />
          Banque : {rib?.banque}<br />
          IBAN : <code>{rib?.iban}</code><br />
          Montant : <strong>{fcfa(d.ordonnancement?.montant)}</strong>
          {rib && !rib.estActif && <><br /><span style={{ color: C.red }}>⚠ Ce RIB est désactivé.</span></>}
        </>,
        confirm: 'Exécuter le virement', variant: 'success',
        onConfirm: () => act(() => run(W.executerPaiement, d.id), 'Virement exécuté — dépense soldée.'),
      })}>Exécuter le virement</Btn>);
    }
  }

  return (
    <>
      <Card>
        <CardHeader title="Actions disponibles" accent={cfg.color} subtitle={`Espace ${cfg.label}`} />
        <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {actions.length > 0 ? actions : (
            <div style={{ textAlign: 'center', padding: '10px 4px', color: C.muted }}>
              <p style={{ fontSize: '.84rem', fontWeight: 600, color: C.sub }}>Aucune action requise de votre part</p>
              {prochaine && <p style={{ fontSize: '.76rem', marginTop: 6 }}>En attente : <strong style={{ color: ACTEURS[prochaine.acteur].color }}>{ACTEURS[prochaine.acteur].label}</strong> — {prochaine.libelle.toLowerCase()}.</p>}
              {prochaine && (
                <a href={espaceDe(prochaine.acteur, d.id)} style={{ display: 'inline-block', marginTop: 10, fontSize: '.76rem', color: C.navy, fontWeight: 600 }}>
                  Ouvrir ce dossier dans l&apos;espace {ACTEURS[prochaine.acteur].label} →
                </a>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* ── Modale générique ── */}
      {prompt && (
        <Modal title={prompt.title} onClose={fermer} footer={<>
          <Btn variant="ghost" onClick={fermer}>Annuler</Btn>
          <Btn variant={prompt.variant ?? 'primary'} disabled={!!prompt.champ?.required && !texte.trim()} onClick={() => { if (prompt.onConfirm(texte, choix) !== false) fermer(); }}>{prompt.confirm}</Btn>
        </>}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {prompt.texte && <div style={{ fontSize: '.84rem', color: C.sub, lineHeight: 1.6 }}>{prompt.texte}</div>}
            {prompt.choix && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {prompt.choix.map(c => (
                  <label key={c.value} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 12px', border: `1.5px solid ${choix === c.value ? C.navy : C.border}`, borderRadius: 8, cursor: 'pointer', fontSize: '.84rem', background: choix === c.value ? '#F8FAFF' : '#fff' }}>
                    <input type="radio" checked={choix === c.value} onChange={() => setChoix(c.value)} /> {c.label}
                  </label>
                ))}
              </div>
            )}
            {prompt.champ && (
              <Field label={prompt.champ.label} required={prompt.champ.required}>
                <TextArea value={texte} onChange={e => setTexte(e.target.value)} placeholder={prompt.champ.placeholder} autoFocus />
              </Field>
            )}
          </div>
        </Modal>
      )}

      {modal === 'soumission' && <SoumissionModal d={d} state={state} onClose={() => setModal(null)} onSubmit={input => act(() => run(W.deposerSoumission, d.id, input), 'Offre enregistrée.') && setModal(null)} />}
      {modal === 'reception' && <ReceptionModal d={d} onClose={() => setModal(null)} onSubmit={input => act(() => run(W.constaterLivraison, d.id, input), 'Procès-verbal enregistré.') && setModal(null)} />}
      {modal === 'paiement' && <PaiementModal d={d} onClose={() => setModal(null)} onSubmit={input => act(() => run(W.introduireDemandePaiement, d.id, input), 'Demande de paiement introduite.') && setModal(null)} />}
      {toast}
    </>
  );
}

function espaceDe(acteur: ActeurDepense, id: string) {
  switch (acteur) {
    case 'ORDONNATEUR':          return `/ordonnateur/execution/${id}`;
    case 'FOURNISSEUR':          return `/fournisseur/dossiers/${id}`;
    case 'COMPTABLE_MATIERE':    return `/comptable-matiere/dossiers/${id}`;
    case 'CONTROLEUR_FINANCIER': return `/controleur-financier/dossiers/${id}`;
    case 'COMPTABLE_PUBLIC':     return `/comptable-public/mandats/${id}`;
  }
}

// ── Formulaire de soumission (Fournisseur) ─────────────────
function SoumissionModal({ d, state, onClose, onSubmit }: { d: DossierDepense; state: DepenseState; onClose: () => void; onSubmit: (i: W.SoumissionInput) => void }) {
  const f = state.fournisseurs.find(x => x.id === state.currentFournisseurId)!;
  const existante = d.soumissions.find(x => x.fournisseurId === f.id);
  const [prix, setPrix] = useState<Record<string, string>>(() => Object.fromEntries(d.lignes.map(l => [l.id, String(existante?.lignes.find(x => x.ligneBesoinId === l.id)?.prixUnitairePropose ?? '')])));
  const [rem, setRem] = useState<Record<string, string>>(() => Object.fromEntries(d.lignes.map(l => [l.id, existante?.lignes.find(x => x.ligneBesoinId === l.id)?.remarquesTechniques ?? ''])));
  const [delai, setDelai] = useState(String(existante?.delaiProposeJours ?? ''));
  const ribsActifs = f.coordonnees.filter(c => c.estActif);
  const [rib, setRib] = useState(existante?.coordonneeBancaireId ?? ribsActifs[0]?.id ?? '');
  const [obs, setObs] = useState(existante?.observations ?? '');

  const lignes = d.lignes.map(l => ({ ligneBesoinId: l.id, prixUnitairePropose: Number(prix[l.id]) || 0, delaiLivraisonLigne: Number(delai) || 0, remarquesTechniques: rem[l.id] ?? '' }));
  const ht = montantSoumissionHT(d, { lignes });

  return (
    <Modal title={existante ? 'Modifier mon offre' : 'Déposer une soumission'} onClose={onClose} width={820} footer={<>
      <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Send />} onClick={() => onSubmit({ fournisseurId: f.id, lignes, delaiProposeJours: Number(delai), coordonneeBancaireId: rib, observations: obs })}>Envoyer l&apos;offre</Btn>
    </>}>
      <p style={{ fontSize: '.8rem', color: C.sub, marginBottom: 12 }}>Soumissionnaire : <strong>{f.raisonSociale}</strong> · NIU {f.niu}</p>
      <div style={{ overflowX: 'auto', border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 14 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Matière', 'Qté', 'PU proposé (HT)', 'Sous-total', 'Remarques techniques'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>
            {d.lignes.map(l => {
              const m = getMatiere(l.matiereCode);
              return (
                <tr key={l.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                  <td style={td}><p style={{ fontWeight: 600, fontSize: '.8rem' }}>{m?.designation}</p><p style={{ fontSize: '.7rem', color: C.muted }}>{l.specifications}</p></td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>{nombre(l.quantiteDemandee)} {m?.unite}</td>
                  <td style={{ ...td, minWidth: 130 }}><TextInput type="number" min={0} value={prix[l.id]} onChange={e => setPrix(p => ({ ...p, [l.id]: e.target.value }))} placeholder="0" /></td>
                  <td style={{ ...td, whiteSpace: 'nowrap', fontWeight: 600 }}>{fcfa((Number(prix[l.id]) || 0) * l.quantiteDemandee)}</td>
                  <td style={{ ...td, minWidth: 160 }}><TextInput value={rem[l.id]} onChange={e => setRem(p => ({ ...p, [l.id]: e.target.value }))} placeholder="Marque, garantie…" /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Field label="Délai de livraison (jours)" required><TextInput type="number" min={1} value={delai} onChange={e => setDelai(e.target.value)} /></Field>
        <Field label="RIB pour le paiement" required hint={ribsActifs.length === 0 ? 'Aucun RIB actif : ajoutez-en un dans « Profil & RIB ».' : undefined}>
          <Select value={rib} onChange={e => setRib(e.target.value)}>
            {ribsActifs.map(c => <option key={c.id} value={c.id}>{c.banque} — {c.iban}</option>)}
          </Select>
        </Field>
      </div>
      <div style={{ marginTop: 14 }}><Field label="Observations"><TextArea value={obs} onChange={e => setObs(e.target.value)} placeholder="Garantie, conditions particulières…" /></Field></div>
      <div style={{ marginTop: 14, padding: '12px 16px', borderRadius: 10, background: C.light, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <span style={{ fontSize: '.84rem' }}>Total HT : <strong>{fcfa(ht)}</strong></span>
        <span style={{ fontSize: '.84rem' }}>TVA 19,25 % : {fcfa(Math.round(ht * TAUX_TVA))}</span>
        <span style={{ fontSize: '.9rem', color: C.navy }}>Total TTC : <strong>{fcfa(Math.round(ht * (1 + TAUX_TVA)))}</strong></span>
      </div>
    </Modal>
  );
}

// ── Constat de livraison / PV (Comptable matières) ─────────
function ReceptionModal({ d, onClose, onSubmit }: { d: DossierDepense; onClose: () => void; onSubmit: (i: { lignes: { ligneBesoinId: string; quantiteRecue: number; conforme: boolean }[]; observations: string }) => void }) {
  const [rows, setRows] = useState(() => d.lignes.map(l => ({ ligneBesoinId: l.id, quantiteRecue: l.quantiteDemandee, conforme: true })));
  const [obs, setObs] = useState('');
  const conforme = rows.every(r => r.conforme && r.quantiteRecue >= (d.lignes.find(l => l.id === r.ligneBesoinId)?.quantiteDemandee ?? 0));
  return (
    <Modal title="Constater les produits livrés" onClose={onClose} width={760} footer={<>
      <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
      <Btn variant={conforme ? 'success' : 'danger'} onClick={() => onSubmit({ lignes: rows, observations: obs })}>
        {conforme ? 'Dresser le PV de réception' : 'Dresser le PV de non-conformité'}
      </Btn>
    </>}>
      <p style={{ fontSize: '.8rem', color: C.sub, marginBottom: 12 }}>Bordereau : <code>{d.livraison?.bordereau}</code> — contrôle de conformité : matière, qualité, quantité.</p>
      <div style={{ overflowX: 'auto', border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 14 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead><tr>{['Matière', 'Commandé', 'Reçu', 'Conforme'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
          <tbody>
            {d.lignes.map((l, i) => {
              const m = getMatiere(l.matiereCode);
              return (
                <tr key={l.id} style={{ borderTop: '1px solid #F0F2F5' }}>
                  <td style={td}><p style={{ fontWeight: 600, fontSize: '.8rem' }}>{m?.designation}</p><p style={{ fontSize: '.7rem', color: C.muted }}>{l.specifications}</p></td>
                  <td style={{ ...td, whiteSpace: 'nowrap' }}>{nombre(l.quantiteDemandee)} {m?.unite}</td>
                  <td style={{ ...td, width: 130 }}><TextInput type="number" min={0} value={rows[i].quantiteRecue} onChange={e => setRows(r => r.map((x, j) => j === i ? { ...x, quantiteRecue: Number(e.target.value) } : x))} /></td>
                  <td style={td}><input type="checkbox" checked={rows[i].conforme} onChange={e => setRows(r => r.map((x, j) => j === i ? { ...x, conforme: e.target.checked } : x))} style={{ width: 18, height: 18, cursor: 'pointer' }} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Field label={conforme ? 'Observations' : 'Réserves (obligatoire)'} required={!conforme}>
        <TextArea value={obs} onChange={e => setObs(e.target.value)} placeholder={conforme ? 'Livraison conforme en qualité et en quantité.' : 'Décrire les non-conformités constatées…'} />
      </Field>
      <div style={{ marginTop: 12 }}>
        {conforme
          ? <Alert type="success">Livraison conforme : le PV de réception sera délivré au fournisseur et l&apos;ordonnateur informé du service fait.</Alert>
          : <Alert type="warning">Livraison non conforme : un PV de non-conformité sera notifié au prestataire, qui devra reprendre la livraison.</Alert>}
      </div>
    </Modal>
  );
}

// ── Demande de paiement (Fournisseur) ──────────────────────
const PIECES_OPTIONNELLES: { type: PieceJustificative['type']; libelle: string }[] = [
  { type: 'ATTESTATION', libelle: 'Attestation de non redevance' },
  { type: 'ATTESTATION', libelle: 'Attestation CNPS' },
  { type: 'DECOMPTE',    libelle: 'Décompte' },
  { type: 'AUTRE',       libelle: 'Bordereau de livraison signé' },
];

function PaiementModal({ d, onClose, onSubmit }: { d: DossierDepense; onClose: () => void; onSubmit: (i: { numeroFacture: string; pieces: Omit<PieceJustificative, 'numero' | 'dateEmission'>[] }) => void }) {
  const [num, setNum] = useState('');
  const [sel, setSel] = useState<Record<number, boolean>>({ 0: true });
  const pv = d.pvs.find(p => p.type === 'RECEPTION');
  return (
    <Modal title="Introduire une demande de paiement" onClose={onClose} width={560} footer={<>
      <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Send />} disabled={!num.trim()} onClick={() => onSubmit({
        numeroFacture: num,
        pieces: PIECES_OPTIONNELLES.filter((_, i) => sel[i]).map(p => ({ ...p, fichier: `${p.libelle.toLowerCase().replace(/\s+/g, '_')}.pdf` })),
      })}>Déposer</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ padding: 12, borderRadius: 10, background: C.light, fontSize: '.82rem', lineHeight: 1.7 }}>
          Acte : <strong>{d.acte?.numero}</strong><br />
          Montant HT : {fcfa(d.acte?.montantTotalHT)} · TVA : {fcfa(d.acte?.tva)}<br />
          Montant TTC facturé : <strong>{fcfa(d.acte?.montantTTC)}</strong>
        </div>
        <Field label="N° de la facture définitive" required><TextInput value={num} onChange={e => setNum(e.target.value)} placeholder="FACT-2026-…" autoFocus /></Field>
        <div>
          <p style={{ fontSize: '.78rem', fontWeight: 600, color: C.navy, marginBottom: 8 }}>Pièces justificatives</p>
          <label style={{ display: 'flex', gap: 8, fontSize: '.82rem', marginBottom: 6, color: C.green }}><input type="checkbox" checked readOnly /> Facture définitive (jointe automatiquement)</label>
          {pv && <label style={{ display: 'flex', gap: 8, fontSize: '.82rem', marginBottom: 6, color: C.green }}><input type="checkbox" checked readOnly /> PV de réception {pv.numero} (joint automatiquement)</label>}
          {PIECES_OPTIONNELLES.map((p, i) => (
            <label key={i} style={{ display: 'flex', gap: 8, fontSize: '.82rem', marginBottom: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!sel[i]} onChange={e => setSel(s => ({ ...s, [i]: e.target.checked }))} /> {p.libelle}
            </label>
          ))}
        </div>
      </div>
    </Modal>
  );
}
