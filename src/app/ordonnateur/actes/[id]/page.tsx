'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/actes/[id]/page.tsx
// ROUTE    : /ordonnateur/actes/{id}
// RÔLE     : Suivi d'un acte juridique par l'ordonnateur :
//            modifier le projet → soumettre au CF → signer
//            (et notifier) → éventuellement annuler.
//
// API :
//   GET   /actes/{id}            PUT   /actes/{id}  (projet)
//   PATCH /actes/{id}/soumettre  PATCH /actes/{id}/signer
//   PATCH /actes/{id}/annuler {motif}
//   GET   /actes/{id}/visas
// ============================================================

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import ActeVue, { ActeEntete } from '@/components/gbe/ActeVue';
import VisasHistorique from '@/components/gbe/VisasHistorique';
import { useSession } from '@/lib/gbe/session';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, Btn, Alert, Loading, useToast, Modal, Field, TextInput } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { useApi, LoadError, useConfirm, Frise } from '@/components/gbe/widgets';
import { DECISION_VISA } from '@/lib/gbe/statuts';
import { fcfa } from '@/lib/depense/format';
import type { ActeJuridique, Visa } from '@/types/gbe';

const ETAPES = [
  { key: 'PROJET', label: 'Projet' },
  { key: 'SOUMIS', label: 'Contrôle CF' },
  { key: 'VISE', label: 'Visa' },
  { key: 'SIGNE', label: 'Signature' },
  { key: 'NOTIFIE', label: 'Notification' },
];
const IDX: Record<string, number> = { PROJET: 0, REJETE: 0, SOUMIS_CONTROLE: 1, VISE_CF: 3, SIGNE_ORDONNATEUR: 4, NOTIFIE_PRESTATAIRE: 5, ANNULE: 3 };

export default function OrdonnateurActeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const session = useSession('ORDONNATEUR');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();
  const [edition, setEdition] = useState(false);

  const loader = useCallback(() => api.get<ActeJuridique>(DEPENSE_ENDPOINTS.ACTE(id)), [id]);
  const { data: a, loading, error, reload, setData } = useApi(session ? loader : null, [session, loader]);
  const visasLoader = useCallback(() => api.get<Visa[]>(DEPENSE_ENDPOINTS.ACTE_VISAS(id)), [id]);
  const { data: visas, loading: lv, reload: reloadVisas } = useApi(session ? visasLoader : null, [session, visasLoader]);

  useEffect(() => {
    if (search.get('ok') === 'cree') { show('Projet d\'acte préparé. Vérifiez-le puis soumettez-le au Contrôleur financier.'); router.replace(APP_ROUTES.ORD_ACTE_DETAIL(id)); }
  }, [search, show, router, id]);

  const peutEngager = session?.peut('ENGAGE_DEPENSE') ?? false;
  const peutSigner = session?.peut('SIGNER_ACTE') ?? false;
  const dernierVisa = visas && visas.length ? visas[visas.length - 1] : null;
  const refresh = () => { reload(); reloadVisas(); };

  const soumettre = () => ask({
    title: 'Soumettre au Contrôleur financier ?',
    texte: <>L&apos;acte ne sera plus modifiable. Le CF vérifiera le classement (quitus), réservera <strong>{fcfa(a?.montantTTC)}</strong> d&apos;AE sur la ligne de crédit et rendra sa décision.</>,
    confirm: 'Soumettre au CF', variant: 'primary',
    onConfirm: async () => { const r = await api.patch<ActeJuridique>(DEPENSE_ENDPOINTS.ACTE_SOUMETTRE(id)); setData(r); show('Acte soumis au contrôle du CF.'); refresh(); },
  });

  const signer = () => ask({
    title: 'Signer et notifier l\'acte ?',
    texte: <>Votre signature est tracée (signataire et date). L&apos;acte est <strong>notifié immédiatement</strong> au fournisseur, qui le verra dans son espace : l&apos;exécution peut commencer.</>,
    confirm: 'Signer et notifier', variant: 'success',
    onConfirm: async () => { const r = await api.patch<ActeJuridique>(DEPENSE_ENDPOINTS.ACTE_SIGNER(id)); setData(r); show('Acte signé et notifié au fournisseur.'); refresh(); },
  });

  const annuler = () => ask({
    title: 'Annuler cet acte ?',
    texte: 'La réservation des crédits est annulée et les AE reviennent sur la ligne. Si l\'acte avait été notifié, le fournisseur en est informé.',
    confirm: 'Annuler l\'acte', variant: 'danger',
    champ: { label: 'Motif de l\'annulation', required: true, placeholder: 'Ex. : renonciation, erreur matérielle…' },
    onConfirm: async m => { const r = await api.patch<ActeJuridique>(DEPENSE_ENDPOINTS.ACTE_ANNULER(id), { motif: m }); setData(r); show('Acte annulé : AE libérées.'); refresh(); },
  });

  return (
    <AppShell espace="ORDONNATEUR" session={session} active="actes"
      title={a ? `Acte ${a.numero}` : 'Acte juridique'}
      subtitle={a ? `Besoin ${a.besoinReference ?? ''}` : undefined}
      back={{ href: APP_ROUTES.ORD_ACTES, label: 'Retour aux actes' }}
      notifHref={APP_ROUTES.ORD_NOTIFICATIONS}
      actions={a && <Btn variant="ghost" icon={<Icon.Printer size={15} />} href={APP_ROUTES.DOC_BCA(a.id)}>Document imprimable</Btn>}>

      {loading && !a ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : a && (
        <>
          <Card style={{ marginBottom: 20 }} padding="20px 24px">
            <Frise etapes={ETAPES} courante={IDX[a.statut] ?? 0} echec={a.statut === 'ANNULE' ? 'Annulé' : undefined} />
          </Card>
          <ActeEntete a={a} />

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 20, alignItems: 'start' }} className="dossier-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
              <ActeVue a={a} />
              <VisasHistorique visas={visas} loading={lv} />
            </div>

            <div style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Card>
                <CardHeader title="Actions disponibles" accent={C.amber} subtitle="Espace Ordonnateur" />
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {a.statut === 'PROJET' && <>
                    {dernierVisa?.decision === 'DEFAVORABLE_REJET' && (
                      <Alert type="error" title="Rejeté par le CF">{dernierVisa.observations || 'Corrigez l\'acte puis soumettez-le à nouveau.'}</Alert>
                    )}
                    <Btn full variant="primary" icon={<Icon.Send />} onClick={soumettre} disabled={!peutEngager}>
                      {dernierVisa?.decision === 'DEFAVORABLE_REJET' ? 'Soumettre à nouveau au CF' : 'Soumettre au CF'}
                    </Btn>
                    <Btn full variant="outline" icon={<Icon.Edit />} onClick={() => setEdition(true)} disabled={!peutEngager}>Modifier le projet</Btn>
                  </>}

                  {a.statut === 'SOUMIS_CONTROLE' && (
                    dernierVisa?.decision === 'SUSPENDU_RESERVES'
                      ? <Alert type="warning" title={DECISION_VISA.SUSPENDU_RESERVES.label}>{dernierVisa.observations || 'Le CF attend des compléments.'}</Alert>
                      : <Alert type="info" title="En attente du CF">Le Contrôleur financier examine l&apos;acte. Vous serez notifié de sa décision.</Alert>
                  )}

                  {a.statut === 'VISE_CF' && <>
                    <Alert type="success" title="Visa favorable">Crédits réservés{a.reservationNumero ? ` (${a.reservationNumero})` : ''}. Vous pouvez signer.</Alert>
                    <Btn full variant="success" icon={<Icon.Pen />} onClick={signer} disabled={!peutSigner}>Signer et notifier</Btn>
                    {!peutSigner && <p style={{ fontSize: '.74rem', color: C.muted }}>Permission « Signer un acte » requise.</p>}
                  </>}

                  {a.statut === 'NOTIFIE_PRESTATAIRE' && (
                    <Alert type="success" title="Engagement constitué">L&apos;acte a été notifié au fournisseur. Le suivi de la livraison et du paiement se fait dans « Exécution & paiement ».</Alert>
                  )}

                  {(a.statut === 'VISE_CF' || a.statut === 'SIGNE_ORDONNATEUR' || a.statut === 'NOTIFIE_PRESTATAIRE') && (
                    <Btn full variant="ghost" icon={<Icon.X />} onClick={annuler} disabled={!peutEngager}>Annuler l&apos;acte</Btn>
                  )}

                  {a.statut === 'ANNULE' && <Alert type="error" title="Acte annulé">{a.motifAnnulation}</Alert>}

                  <Btn full variant="ghost" icon={<Icon.Clipboard />} href={APP_ROUTES.ORD_BESOIN_DETAIL(a.besoinId)}>Voir le besoin d&apos;origine</Btn>
                </div>
              </Card>
            </div>
          </div>

          {edition && <EditionProjet a={a} onClose={() => setEdition(false)} onSaved={r => { setData(r); setEdition(false); show('Projet d\'acte modifié.'); }} />}
        </>
      )}
      {confirmNode}
      {toast}
    </AppShell>
  );
}

function EditionProjet({ a, onClose, onSaved }: { a: ActeJuridique; onClose: () => void; onSaved: (a: ActeJuridique) => void }) {
  const [objet, setObjet] = useState(a.objet);
  const [delai, setDelai] = useState(String(a.delaiLivraisonMois ?? 1));
  const [devis, setDevis] = useState(a.referenceDevis ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function save() {
    if (!objet.trim() || !(Number(delai) > 0)) { setErr('L\'objet et un délai (≥ 1 mois) sont obligatoires.'); return; }
    setBusy(true); setErr('');
    try {
      onSaved(await api.put<ActeJuridique>(DEPENSE_ENDPOINTS.ACTE(a.id), { objet: objet.trim(), delaiLivraisonMois: Number(delai), referenceDevis: devis.trim() || undefined }));
    } catch (e) { setErr(e instanceof Error ? e.message : 'Erreur.'); setBusy(false); }
  }

  return (
    <Modal title="Modifier le projet d'acte" onClose={onClose} width={560} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Alert type="info">Les montants, le fournisseur, le RIB et les lignes proviennent de l&apos;offre retenue et ne se modifient pas.</Alert>
        <Field label="Objet" required><TextInput value={objet} onChange={e => setObjet(e.target.value)} /></Field>
        <Field label="Délai de livraison (mois)" required><TextInput type="number" min={1} value={delai} onChange={e => setDelai(e.target.value)} /></Field>
        <Field label="Référence du devis" hint="Facultatif"><TextInput value={devis} onChange={e => setDevis(e.target.value)} maxLength={100} /></Field>
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
