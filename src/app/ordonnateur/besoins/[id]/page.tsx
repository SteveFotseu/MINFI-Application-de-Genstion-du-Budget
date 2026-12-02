'use client';

// ============================================================
// FICHIER  : src/app/ordonnateur/besoins/[id]/page.tsx
// ROUTE    : /ordonnateur/besoins/{id}
// RÔLE     : Dossier d'une expression de besoin (UC01 → UC04) :
//            détail, offres reçues, attribution, préparation du
//            projet d'acte, et actions selon le statut.
//
// API :
//   GET    /besoins/{id}                 PATCH /besoins/{id}/publier
//   DELETE /besoins/{id}  (brouillon)    PATCH /besoins/{id}/cloturer
//   PATCH  /besoins/{id}/annuler {motif} PATCH /besoins/{id}/infructueux
//   PATCH  /besoins/{id}/attribuer       GET   /besoins/{id}/soumissions
//   GET    /actes (rattachement)         POST  /actes  (projet d'acte)
// ============================================================

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import AppShell from '@/components/gbe/AppShell';
import OffresComparatif from '@/components/gbe/OffresComparatif';
import { useSession } from '@/lib/gbe/session';
import { ref } from '@/lib/gbe/referentiel';
import { api } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS } from '@/constants/auth';
import { STATUT_BESOIN, STATUT_ACTE, ETAPES_BESOIN, TYPE_ACTE, formeMinimale, SEUIL_BCA } from '@/lib/gbe/statuts';
import { C, Card, CardHeader, Btn, InfoGrid, Alert, Loading, useToast, Field, TextInput, Select } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { StatusPill, useApi, LoadError, Frise, LignesBesoinTable, Echeance, useConfirm, MontantsRecap } from '@/components/gbe/widgets';
import { dateCourte, dateHeure, fcfa } from '@/lib/depense/format';
import type { ActeJuridique, ExpressionBesoin, Page, Soumission, TypeActe } from '@/types/gbe';
import { estEchu } from '@/lib/gbe/temps';

const MSG_OK: Record<string, string> = {
  cree: 'Expression de besoin enregistrée en brouillon.',
  modifie: 'Modifications enregistrées.',
  publie: 'Besoin publié : il est maintenant ouvert aux soumissions.',
};

export default function BesoinDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const session = useSession('ORDONNATEUR');
  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();

  const loader = useCallback(() => api.get<ExpressionBesoin>(DEPENSE_ENDPOINTS.BESOIN(id)), [id]);
  const { data: b, loading, error, reload } = useApi(session ? loader : null, [session, loader]);

  // Acte juridique rattaché (s'il existe)
  const acteLoader = useCallback(async () => {
    const page = await api.get<Page<ActeJuridique>>(DEPENSE_ENDPOINTS.ACTES({ size: 200, sort: 'numero,desc' }));
    return page.content.find(a => a.besoinId === id) ?? null;
  }, [id]);
  // La réponse ne porte que le code du chapitre : libellé retrouvé dans le référentiel
  const sectionId = b?.sectionId;
  const chapLoader = useCallback(() => ref.chapitresSection(sectionId ?? ''), [sectionId]);
  const { data: chapitres } = useApi(session && sectionId ? chapLoader : null, [session, sectionId, chapLoader]);
  const chapitre = chapitres?.find(c => c.id === b?.chapitreId);

  const besoinAttribue = b?.statut === 'ATTRIBUEE';
  const { data: acte, reload: reloadActe } = useApi(session && besoinAttribue ? acteLoader : null, [session, besoinAttribue, acteLoader]);

  // Message de retour après création / modification
  useEffect(() => {
    const ok = search.get('ok');
    if (ok && MSG_OK[ok]) { show(MSG_OK[ok]); router.replace(APP_ROUTES.ORD_BESOIN_DETAIL(id)); }
  }, [search, show, router, id]);

  const peutExprimer = session?.peut('EXPRIMER_BESOIN') ?? false;
  const peutEngager = session?.peut('ENGAGE_DEPENSE') ?? false;

  // ── Étape de la frise ──
  const etape = useMemo(() => {
    if (!b) return 0;
    const base: Record<string, number> = { BROUILLON: 0, PUBLIEE: 1, EN_EVALUATION: 2, ATTRIBUEE: 3, ANNULEE: 1, INFRUCTUEUSE: 2 };
    if (b.statut !== 'ATTRIBUEE' || !acte) return base[b.statut];
    if (acte.statut === 'PROJET' || acte.statut === 'REJETE') return 4;
    if (acte.statut === 'SOUMIS_CONTROLE') return 5;
    if (acte.statut === 'VISE_CF' || acte.statut === 'SIGNE_ORDONNATEUR') return 6;
    if (acte.statut === 'NOTIFIE_PRESTATAIRE') return 7;
    return 4;
  }, [b, acte]);
  const echec = b?.statut === 'ANNULEE' ? 'Annulé' : b?.statut === 'INFRUCTUEUSE' ? 'Infructueux' : acte?.statut === 'ANNULE' ? 'Acte annulé' : undefined;

  const deadlinePassee = estEchu(b?.dateClotureSoumission);

  // ── Actions ──
  const action = (title: string, texte: React.ReactNode, confirm: string, variant: 'primary' | 'success' | 'danger' | 'warning', call: (motif: string) => Promise<unknown>, ok: string, champ?: { label: string; required?: boolean; placeholder?: string }) =>
    ask({ title, texte, confirm, variant, champ, onConfirm: async m => { await call(m); show(ok); reload(); } });

  const publier = () => action('Publier ce besoin ?',
    <>Le besoin sera visible <strong>sans compte</strong> sur le portail des besoins ouverts et les fournisseurs pourront soumissionner jusqu&apos;au <strong>{dateHeure(b?.dateClotureSoumission)}</strong>.</>,
    'Publier', 'success', () => api.patch(DEPENSE_ENDPOINTS.BESOIN_PUBLIER(id)), 'Besoin publié : la consultation est ouverte.');

  const supprimer = () => ask({
    title: 'Supprimer ce brouillon ?', texte: 'Le brouillon disparaîtra de vos listes. Cette action est irréversible.', confirm: 'Supprimer', variant: 'danger',
    onConfirm: async () => { await api.delete(DEPENSE_ENDPOINTS.BESOIN(id)); router.push(APP_ROUTES.ORD_BESOINS); },
  });

  // Clôture possible à tout moment ; avant la date limite, on avertit que c'est une clôture anticipée.
  const cloturer = () => action(deadlinePassee ? 'Clôturer les soumissions ?' : 'Clôturer avant la date limite ?',
    deadlinePassee
      ? 'Le besoin passe en évaluation : vous pourrez comparer les offres et en retenir une.'
      : <>La date limite (<strong>{dateHeure(b?.dateClotureSoumission)}</strong>) n&apos;est pas encore atteinte. En clôturant maintenant, <strong>plus aucun fournisseur ne pourra déposer ni modifier d&apos;offre</strong>. Le besoin passe en évaluation avec les offres déjà reçues.</>,
    'Clôturer et évaluer', 'primary', () => api.patch(DEPENSE_ENDPOINTS.BESOIN_CLOTURER(id)), 'Soumissions clôturées : le besoin est en évaluation.');

  const annuler = () => action('Annuler ce besoin publié ?',
    'Le besoin sera retiré du portail. Ce statut est définitif.',
    'Annuler le besoin', 'danger', m => api.patch(DEPENSE_ENDPOINTS.BESOIN_ANNULER(id), { motif: m }), 'Besoin annulé.',
    { label: 'Motif de l\'annulation', required: true, placeholder: 'Ex. : besoin couvert par ailleurs, erreur d\'imputation…' });

  const infructueux = () => action('Déclarer le besoin infructueux ?',
    'Aucune offre ne sera retenue : le besoin est clos sans engagement. Les offres restent figées.',
    'Déclarer infructueux', 'danger', () => api.patch(DEPENSE_ENDPOINTS.BESOIN_INFRUCTUEUX(id)), 'Besoin déclaré infructueux.');

  return (
    <AppShell espace="ORDONNATEUR" session={session} active="besoins"
      title={b ? `Besoin ${b.reference}` : 'Expression de besoin'}
      subtitle={b?.objet}
      back={{ href: APP_ROUTES.ORD_BESOINS, label: 'Retour aux expressions de besoin' }}
      notifHref={APP_ROUTES.ORD_NOTIFICATIONS}
      actions={b && <StatusPill s={STATUT_BESOIN[b.statut]} />}>

      {loading && !b ? <Loading /> : error ? <LoadError message={error} onRetry={reload} /> : b && (
        <>
          {/* Frise du circuit */}
          <Card style={{ marginBottom: 20 }} padding="20px 24px">
            <Frise etapes={ETAPES_BESOIN} courante={etape} echec={echec} />
          </Card>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 20, alignItems: 'start' }} className="dossier-grid">
            {/* ═════════ Colonne principale ═════════ */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
              <Card>
                <CardHeader title="Informations du besoin" accent={C.blue} />
                <div style={{ padding: 24 }}>
                  <InfoGrid items={[
                    { label: 'Référence', value: b.reference, mono: true },
                    { label: 'Exprimé le', value: dateCourte(b.dateExpression) },
                    { label: 'Publié le', value: dateHeure(b.datePublication) },
                    { label: 'Date limite des soumissions', value: b.statut === 'PUBLIEE' ? <Echeance iso={b.dateClotureSoumission} /> : dateHeure(b.dateClotureSoumission) },
                    { label: 'Tâche', value: [b.tacheCode, b.tacheLibelle].filter(Boolean).join(' - ') || '—' },
                    { label: 'Type de dépense', value: [b.procedureCode, b.procedureLibelle].filter(Boolean).join(' - ') || 'Non précisé' },
                    { label: 'Structure émettrice', value: [chapitre?.codeComplet ?? b.chapitreCode, chapitre?.libelleFr].filter(Boolean).join(' - ') || '—' },
                    { label: 'Au profit de', value: b.beneficiaireLibelle ? [b.beneficiaireCode, b.beneficiaireLibelle].filter(Boolean).join(' - ') : 'Structure émettrice' },
                    { label: 'Nature économique', value: [b.natureEconomiqueCode, b.natureEconomiqueLibelle].filter(Boolean).join(' - ') || '—' },
                    ...(b.dateDecision ? [{ label: 'Décision le', value: dateHeure(b.dateDecision) }] : []),
                  ]} />
                  {b.motifAnnulation && <div style={{ marginTop: 16 }}><Alert type="error" title="Motif d'annulation">{b.motifAnnulation}</Alert></div>}
                </div>
              </Card>

              <Card>
                <CardHeader title={`Lignes du besoin (${b.lignes.length})`} accent={C.green} subtitle="Matières, quantités et spécifications attendues" />
                <LignesBesoinTable lignes={b.lignes} />
              </Card>

              {b.statut !== 'BROUILLON' && (
                <OffresComparatif besoin={b} peutRetenir={b.statut === 'EN_EVALUATION' && peutExprimer}
                  onAttribue={() => { reload(); reloadActe(); }} notify={show} />
              )}

              {b.statut === 'ATTRIBUEE' && (
                acte
                  ? <ActeRattache acte={acte} />
                  : <PreparationActe besoin={b} peutEngager={peutEngager} onCree={a => router.push(`${APP_ROUTES.ORD_ACTE_DETAIL(a.id)}?ok=cree`)} />
              )}
            </div>

            {/* ═════════ Panneau d'actions ═════════ */}
            <div style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <Card>
                <CardHeader title="Actions disponibles" accent={C.amber} subtitle="Espace Ordonnateur" />
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {b.statut === 'BROUILLON' && peutExprimer && <>
                    <Btn full variant="success" icon={<Icon.Megaphone />} onClick={publier} disabled={deadlinePassee}>Publier le besoin</Btn>
                    {deadlinePassee && <p style={{ fontSize: '.72rem', color: C.red }}>La date limite est passée : modifiez-la avant de publier.</p>}
                    <Btn full variant="outline" icon={<Icon.Edit />} href={APP_ROUTES.ORD_BESOIN_MODIFIER(id)}>Modifier</Btn>
                    <Btn full variant="ghost" icon={<Icon.Trash />} onClick={supprimer}>Supprimer le brouillon</Btn>
                  </>}

                  {b.statut === 'PUBLIEE' && peutExprimer && <>
                    <Btn full variant="primary" icon={<Icon.Lock />} onClick={cloturer}>Clôturer et évaluer</Btn>
                    {!deadlinePassee && <p style={{ fontSize: '.72rem', color: C.muted, lineHeight: 1.45 }}>Date limite : {dateHeure(b.dateClotureSoumission)}. Une clôture avant cette date arrête immédiatement les soumissions.</p>}
                    <Btn full variant="outline" icon={<Icon.Edit />} href={APP_ROUTES.ORD_BESOIN_MODIFIER(id)} disabled={deadlinePassee}>Modifier</Btn>
                    <Btn full variant="ghost" icon={<Icon.X />} onClick={annuler}>Annuler le besoin</Btn>
                  </>}

                  {b.statut === 'EN_EVALUATION' && peutExprimer && <>
                    <Alert type="info">Comparez les offres ci-contre puis cliquez sur <strong>« Retenir »</strong> pour attribuer le besoin.</Alert>
                    <Btn full variant="ghost" icon={<Icon.X />} onClick={infructueux}>Déclarer infructueux</Btn>
                  </>}

                  {b.statut === 'ATTRIBUEE' && (acte
                    ? <Btn full variant="primary" icon={<Icon.File />} href={APP_ROUTES.ORD_ACTE_DETAIL(acte.id)}>Ouvrir l&apos;acte {acte.numero}</Btn>
                    : <Alert type="success" title="Besoin attribué">Préparez maintenant le projet d&apos;acte juridique (formulaire ci-contre).</Alert>)}

                  {(b.statut === 'ANNULEE' || b.statut === 'INFRUCTUEUSE') && (
                    <Alert type="warning">Dossier clos : {STATUT_BESOIN[b.statut].aide}</Alert>
                  )}

                  {!peutExprimer && <p style={{ fontSize: '.76rem', color: C.muted }}>Votre mandat ne comporte pas la permission « Exprimer un besoin » : consultation seule.</p>}
                </div>
              </Card>

              <Card padding={18}>
                <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 8 }}>Où en est le dossier ?</p>
                <p style={{ fontSize: '.82rem', color: C.sub, lineHeight: 1.55 }}>{acte ? STATUT_ACTE[acte.statut].aide : STATUT_BESOIN[b.statut].aide}</p>
                {b.statut === 'PUBLIEE' && (
                  <Btn small variant="outline" icon={<Icon.Eye size={13} />} href={APP_ROUTES.PUBLIC_BESOIN(b.id)}>Voir sur le portail public</Btn>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
      {confirmNode}
      {toast}
    </AppShell>
  );
}

// ── Acte déjà préparé ───────────────────────────────────────
function ActeRattache({ acte }: { acte: ActeJuridique }) {
  return (
    <Card>
      <CardHeader title="Acte juridique" accent={C.navy} right={<StatusPill s={STATUT_ACTE[acte.statut]} small />} />
      <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <p style={{ fontFamily: 'monospace', fontWeight: 700, color: C.navy, fontSize: '1rem' }}>{acte.numero}</p>
          <p style={{ fontSize: '.8rem', color: C.sub, marginTop: 2 }}>{TYPE_ACTE[acte.type]?.label} · {acte.fournisseurRaisonSociale} · <strong>{fcfa(acte.montantTTC)} TTC</strong></p>
        </div>
        <Btn variant="primary" icon={<Icon.Arrow size={15} />} href={APP_ROUTES.ORD_ACTE_DETAIL(acte.id)}>Suivre l&apos;acte</Btn>
      </div>
    </Card>
  );
}

// ── Préparation du projet d'acte (UC04) ─────────────────────
function PreparationActe({ besoin, peutEngager, onCree }: { besoin: ExpressionBesoin; peutEngager: boolean; onCree: (a: ActeJuridique) => void }) {
  const loader = useCallback(async () => {
    const page = await api.get<Page<Soumission>>(DEPENSE_ENDPOINTS.BESOIN_OFFRES(besoin.id, { size: 100 }));
    return page.content.find(s => s.statut === 'RETENUE') ?? null;
  }, [besoin.id]);
  const { data: retenue, loading } = useApi(loader, [loader]);

  // Le type de dépense du besoin, s'il est précisé, fixe la forme de l'acte
  const procLoader = useCallback(() => ref.procedures(), []);
  const { data: procedures, loading: procLoading, error: procErr } = useApi(besoin.procedureId ? procLoader : null, [besoin.procedureId, procLoader]);
  const typeFixe = procedures?.find(p => p.id === besoin.procedureId)?.typeActe ?? null;
  const [choix, setChoix] = useState<TypeActe>('BON_DE_COMMANDE');
  const type = typeFixe ?? choix;
  const [delai, setDelai] = useState('');
  const [devis, setDevis] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const delaiPropose = retenue ? Math.max(1, Math.ceil(retenue.delaiProposeJours / 30)) : 1;
  const forme = retenue ? formeMinimale(retenue.montantProposeTTC) : 'BON_DE_COMMANDE';
  const bloque = !!retenue && retenue.montantProposeTTC >= SEUIL_BCA;
  const formeIndisponible = !TYPE_ACTE[type].disponible;

  async function creer() {
    setBusy(true); setErr('');
    try {
      const a = await api.post<ActeJuridique>(DEPENSE_ENDPOINTS.ACTES(), {
        besoinId: besoin.id,
        // Procédure illisible : le serveur applique lui-même la forme qu'elle fixe
        type: besoin.procedureId && !typeFixe ? undefined : type,
        delaiLivraisonMois: delai ? Number(delai) : undefined,
        referenceDevis: devis.trim() || undefined,
      });
      onCree(a);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Erreur.');
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Préparer le projet d'acte juridique" accent={C.navy}
        subtitle="L'acte reprend automatiquement l'objet, le fournisseur, le RIB, les lignes et les montants de l'offre retenue" />
      {loading || procLoading ? <Loading /> : !retenue ? (
        <div style={{ padding: 24 }}><Alert type="warning">Offre retenue introuvable.</Alert></div>
      ) : (
        <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ padding: 14, borderRadius: 10, background: '#F0FDF4', border: '1px solid #BBF7D0' }}>
              <p style={{ fontSize: '.7rem', color: '#166534', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 700 }}>Offre retenue</p>
              <p style={{ fontWeight: 700, color: C.navy, marginTop: 4 }}>{retenue.fournisseurRaisonSociale}</p>
              <p style={{ fontSize: '.76rem', color: C.sub }}>{retenue.numero} · délai {retenue.delaiProposeJours} jours</p>
            </div>
            <MontantsRecap ht={retenue.montantProposeHT} tauxTva={retenue.tauxTva} tva={retenue.montantTva} ttc={retenue.montantProposeTTC} tauxIr={retenue.tauxIr} ir={retenue.montantIr} net={retenue.montantNetAPayer} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Field label="Forme de l'acte" required hint={`${typeFixe ? `Fixée par le type de dépense ${besoin.procedureCode} - ${besoin.procedureLibelle}. ` : ''}Forme minimale exigée par le montant : ${TYPE_ACTE[forme].label} (${TYPE_ACTE[forme].seuil}).`}>
              <Select value={type} onChange={e => setChoix(e.target.value as TypeActe)} disabled={!!besoin.procedureId}>
                {(Object.keys(TYPE_ACTE) as TypeActe[]).map(t => (
                  <option key={t} value={t} disabled={!TYPE_ACTE[t].disponible}>{TYPE_ACTE[t].label}{!TYPE_ACTE[t].disponible ? ' — bientôt disponible' : ''}</option>
                ))}
              </Select>
            </Field>
            <Field label="Délai de livraison (mois)" hint={`Proposé d'après l'offre : ${delaiPropose} mois (${retenue.delaiProposeJours} jours ÷ 30, arrondi au supérieur).`}>
              <TextInput type="number" min={1} value={delai} onChange={e => setDelai(e.target.value)} placeholder={String(delaiPropose)} />
            </Field>
            <Field label="Référence du devis du fournisseur" hint="Facultatif">
              <TextInput value={devis} onChange={e => setDevis(e.target.value)} placeholder="Ex. : DEV-2026-118" maxLength={100} />
            </Field>
            {bloque && <Alert type="warning" title="Montant ≥ 5 000 000 FCFA TTC">Ce montant exige une lettre-commande ou un marché public. Seul le BCA est disponible pour l&apos;instant : la création sera refusée.</Alert>}
            {formeIndisponible && <Alert type="warning">La forme « {TYPE_ACTE[type].label} » n&apos;est pas encore disponible côté back-end : la création sera refusée.</Alert>}
            {procErr && <Alert type="warning">Type de dépense illisible ({procErr}) : le serveur appliquera la forme qu&apos;il fixe.</Alert>}
            {err && <Alert type="error">{err}</Alert>}
            <Btn variant="success" icon={<Icon.File />} onClick={creer} disabled={busy || !peutEngager}>
              {busy ? 'Préparation…' : 'Préparer le projet d\'acte'}
            </Btn>
            {!peutEngager && <p style={{ fontSize: '.74rem', color: C.muted }}>Permission « Engager la dépense » requise.</p>}
          </div>
        </div>
      )}
    </Card>
  );
}
