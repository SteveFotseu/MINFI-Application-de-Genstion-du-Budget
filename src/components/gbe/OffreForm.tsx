'use client';

// ============================================================
// FICHIER  : src/components/gbe/OffreForm.tsx
// RÔLE     : Saisie d'une offre par le fournisseur (UC03).
//            Dépôt   : POST /soumissions
//            Modif.  : PUT  /soumissions/{id}  (avant la date limite)
//
//   L'offre est TOTALE : un prix unitaire HT par ligne du
//   besoin, un délai en jours et le RIB de paiement. Le serveur
//   recalcule les montants (TVA, TTC, IR, net) et retourne un
//   récépissé (n° SO-année-n°, horodatage, empreinte SHA-256).
// ============================================================

import React, { useEffect, useMemo, useState } from 'react';
import { C, Card, CardHeader, Btn, Field, TextInput, Select, th, td, Alert, Modal } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { api, errMsg } from '@/lib/api';
import { DEPENSE_ENDPOINTS, FOURNISSEUR_ENDPOINTS, APP_ROUTES } from '@/constants/auth';
import { ref, taux } from '@/lib/gbe/referentiel';
import { fcfa, nombre, dateHeure } from '@/lib/depense/format';
import { MontantsRecap, formatRib } from './widgets';
import type { Fournisseur, Soumission, SoumissionRequest, Taxe } from '@/types/gbe';

export interface LigneAChiffrer {
  ligneBesoinId: string; numeroOrdre: number; matiereLibelle?: string; matiereReference?: string;
  quantite: number; specifications?: string;
}

interface Props {
  besoinId:  string;
  lignes:    LigneAChiffrer[];
  existante?: Soumission;
  onSaved:   (s: Soumission) => void;
  onCancel?: () => void;
}

export default function OffreForm({ besoinId, lignes, existante, onSaved, onCancel }: Props) {
  const [prix, setPrix] = useState<Record<string, string>>(() =>
    Object.fromEntries(lignes.map(l => [l.ligneBesoinId, String(existante?.lignes?.find(x => x.ligneBesoinId === l.ligneBesoinId)?.prixUnitairePropose ?? '')])));
  const [rem, setRem] = useState<Record<string, string>>(() =>
    Object.fromEntries(lignes.map(l => [l.ligneBesoinId, existante?.lignes?.find(x => x.ligneBesoinId === l.ligneBesoinId)?.remarquesTechniques ?? ''])));
  const [delai, setDelai] = useState(existante ? String(existante.delaiProposeJours) : '');
  const [ribId, setRibId] = useState(existante?.coordonneeBancaireId ?? '');
  const [profil, setProfil] = useState<Fournisseur | null>(null);
  const [taxes, setTaxes] = useState<Taxe[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmer, setConfirmer] = useState(false);

  useEffect(() => {
    api.get<Fournisseur>(FOURNISSEUR_ENDPOINTS.MOI)
      .then(f => { setProfil(f); setRibId(cur => cur || f.ribs?.[0]?.id || ''); })
      .catch(e => setErr(errMsg(e)));
    ref.taxes().then(setTaxes).catch(() => setTaxes([]));
  }, []);

  const tTva = taux(taxes, 'TVA');
  const tIr = taux(taxes, 'IR');
  const ht = useMemo(() => lignes.reduce((s, l) => s + (Number(prix[l.ligneBesoinId]) || 0) * l.quantite, 0), [lignes, prix]);
  const tauxConnus = tTva !== null && tIr !== null;
  const tva = Math.round(ht * (tTva ?? 0) / 100);
  const ttc = ht + tva;
  const ir = Math.round(ht * (tIr ?? 0) / 100);

  const manquantes = lignes.filter(l => !(Number(prix[l.ligneBesoinId]) > 0)).length;
  const valide = manquantes === 0 && Number(delai) > 0 && !!ribId;

  async function envoyer() {
    setBusy(true); setErr('');
    const body: SoumissionRequest = {
      besoinId,
      coordonneeBancaireId: ribId,
      delaiProposeJours: Number(delai),
      lignes: lignes.map(l => ({ ligneBesoinId: l.ligneBesoinId, prixUnitairePropose: Number(prix[l.ligneBesoinId]), remarquesTechniques: rem[l.ligneBesoinId]?.trim() || undefined })),
    };
    try {
      const s = existante
        ? await api.put<Soumission>(DEPENSE_ENDPOINTS.SOUMISSION(existante.id), body)
        : await api.post<Soumission>(DEPENSE_ENDPOINTS.SOUMISSIONS(), body);
      setConfirmer(false);
      onSaved(s);
    } catch (e) {
      setErr(errMsg(e));
      setConfirmer(false);
    } finally { setBusy(false); }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 20, alignItems: 'start' }} className="dossier-grid">
      <Card>
        <CardHeader title={existante ? 'Modifier mon offre' : 'Mon offre'} accent="#0E7490"
          subtitle="Indiquez un prix unitaire HT pour chaque ligne : l'offre doit être complète" />
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr>{['#', 'Matière demandée', 'Quantité', 'Prix unitaire HT *', 'Sous-total HT', 'Remarques techniques'].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
            <tbody>
              {lignes.map(l => {
                const pu = Number(prix[l.ligneBesoinId]) || 0;
                return (
                  <tr key={l.ligneBesoinId} style={{ borderTop: '1px solid #F0F2F5', verticalAlign: 'top' }}>
                    <td style={{ ...td, color: C.muted, width: 36, paddingTop: 22 }}>{l.numeroOrdre}</td>
                    <td style={{ ...td, minWidth: 200 }}>
                      <p style={{ fontWeight: 600, color: C.navy }}>{l.matiereLibelle}</p>
                      {l.matiereReference && <code style={{ fontSize: '.68rem', color: C.muted }}>{l.matiereReference}</code>}
                      {l.specifications && <p style={{ fontSize: '.72rem', color: C.sub, marginTop: 4 }}>{l.specifications}</p>}
                    </td>
                    <td style={{ ...td, whiteSpace: 'nowrap', paddingTop: 22, fontWeight: 600 }}>{nombre(l.quantite)}</td>
                    <td style={{ ...td, width: 150 }}>
                      <TextInput type="number" min={0} step="any" value={prix[l.ligneBesoinId]} placeholder="0"
                        onChange={e => setPrix(p => ({ ...p, [l.ligneBesoinId]: e.target.value }))} />
                    </td>
                    <td style={{ ...td, whiteSpace: 'nowrap', paddingTop: 22, fontFamily: 'monospace', fontWeight: 600, color: pu ? C.navy : C.muted }}>{fcfa(pu * l.quantite)}</td>
                    <td style={{ ...td, minWidth: 200 }}>
                      <TextInput value={rem[l.ligneBesoinId]} placeholder="Marque, garantie, conditionnement…"
                        onChange={e => setRem(p => ({ ...p, [l.ligneBesoinId]: e.target.value }))} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ padding: 20, borderTop: `1px solid ${C.border}`, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <Field label="Délai de livraison proposé (jours)" required>
            <TextInput type="number" min={1} value={delai} onChange={e => setDelai(e.target.value)} placeholder="Ex. : 15" />
          </Field>
          <Field label="RIB sur lequel vous serez payé" required
            hint={profil && profil.ribs.length === 0 ? 'Aucun RIB enregistré : ajoutez-en un dans « Profil & RIB ».' : undefined}>
            <Select value={ribId} onChange={e => setRibId(e.target.value)} disabled={!profil || profil.ribs.length === 0}>
              {profil?.ribs.map(r => <option key={r.id} value={r.id}>{formatRib(r.rib)}</option>)}
            </Select>
          </Field>
        </div>
      </Card>

      <div style={{ position: 'sticky', top: 90, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Card>
          <CardHeader title="Montant de l'offre" accent={C.navy} subtitle="Estimation — le serveur fait foi" />
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {tauxConnus
              ? <MontantsRecap ht={ht} tauxTva={tTva} tva={tva} ttc={ttc} tauxIr={tIr || undefined} ir={tIr ? ir : undefined} net={tIr ? ttc - ir : undefined} />
              : <>
                  <p style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.84rem', color: C.sub }}><span>Montant HT</span><strong style={{ fontFamily: 'monospace' }}>{fcfa(ht)}</strong></p>
                  {taxes && <Alert type="warning">Taux de TVA et d&apos;IR non fournis par le back-end : le TTC sera calculé par le serveur au dépôt.</Alert>}
                </>}
            {manquantes > 0 && <p style={{ fontSize: '.74rem', color: C.amber }}>{manquantes} ligne(s) encore sans prix.</p>}
            {err && <Alert type="error">{err}</Alert>}
            <Btn full variant="success" icon={<Icon.Send />} disabled={!valide || busy} onClick={() => setConfirmer(true)}>
              {existante ? 'Enregistrer les modifications' : 'Déposer mon offre'}
            </Btn>
            {onCancel && <Btn full variant="ghost" onClick={onCancel}>Annuler</Btn>}
          </div>
        </Card>
        <Alert type="info">Une seule offre par besoin. Vous pourrez la <strong>modifier jusqu&apos;à la date limite</strong> ; elle ne peut pas être retirée.</Alert>
      </div>

      {confirmer && (
        <Modal title={existante ? 'Confirmer la modification' : 'Confirmer le dépôt de l\'offre'} onClose={() => !busy && setConfirmer(false)} footer={<>
          <Btn variant="ghost" onClick={() => setConfirmer(false)} disabled={busy}>Revoir</Btn>
          <Btn variant="success" icon={<Icon.Send />} onClick={envoyer} disabled={busy}>{busy ? 'Envoi…' : 'Confirmer'}</Btn>
        </>}>
          <p style={{ fontSize: '.86rem', color: C.sub, lineHeight: 1.6 }}>
            {tauxConnus ? 'Montant TTC estimé' : 'Montant HT'} : <strong style={{ color: C.navy }}>{fcfa(tauxConnus ? ttc : ht)}</strong> · délai <strong>{delai} jours</strong><br />
            Paiement sur le RIB <code>{formatRib(profil?.ribs.find(r => r.id === ribId)?.rib)}</code>.
          </p>
          <p style={{ fontSize: '.8rem', color: C.muted, marginTop: 10 }}>Un récépissé horodaté et scellé (empreinte SHA-256) vous sera délivré.</p>
        </Modal>
      )}
    </div>
  );
}

/** Récépissé affiché après dépôt / modification */
export function RecepisseModal({ s, onClose }: { s: Soumission; onClose: () => void }) {
  return (
    <Modal title="Récépissé de dépôt" onClose={onClose} width={560} footer={<>
      <Btn variant="primary" href={APP_ROUTES.FRS_SOUMISSION(s.id)}>Voir mon offre</Btn>
      <Btn variant="ghost" onClick={onClose}>Fermer</Btn>
    </>}>
      <div style={{ textAlign: 'center', padding: '6px 0 14px' }}>
        <span style={{ width: 56, height: 56, borderRadius: '50%', background: '#F0FDF4', color: C.green, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #BBF7D0' }}><Icon.Check size={26} /></span>
        <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem', color: C.navy, marginTop: 10 }}>Offre {s.numero}</p>
        <p style={{ fontSize: '.8rem', color: C.muted }}>{s.besoinReference} — {s.besoinObjet}</p>
      </div>
      <div style={{ display: 'grid', gap: 8, fontSize: '.82rem' }}>
        <Ligne k="Horodatage" v={dateHeure(s.dateDerniereModification ?? s.dateSoumission)} />
        <Ligne k="Montant TTC" v={fcfa(s.montantProposeTTC)} />
        <Ligne k="Délai proposé" v={`${s.delaiProposeJours} jours`} />
      </div>
      {s.empreinte && (
        <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: C.light, border: `1px solid ${C.border}` }}>
          <p style={{ fontSize: '.68rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600 }}>Empreinte SHA-256</p>
          <p style={{ fontFamily: 'monospace', fontSize: '.7rem', color: C.sub, wordBreak: 'break-all', marginTop: 4 }}>{s.empreinte}</p>
        </div>
      )}
    </Modal>
  );
}

function Ligne({ k, v }: { k: string; v: React.ReactNode }) {
  return <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: `1px dashed ${C.border}` }}><span style={{ color: C.sub }}>{k}</span><strong style={{ color: C.navy }}>{v}</strong></div>;
}
