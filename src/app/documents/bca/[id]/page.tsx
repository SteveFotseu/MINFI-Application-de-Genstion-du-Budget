'use client';

// ============================================================
// FICHIER  : src/app/documents/bca/[id]/page.tsx
// ROUTE    : /documents/bca/{id}
// RÔLE     : Bon de commande administratif imprimable (A4),
//            généré à partir de l'acte renvoyé par l'API.
//            Fournisseur → /fournisseurs/moi/actes/{id}
//            Autres rôles → /actes/{id} (+ visas du CF)
// ============================================================

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { api, errMsg } from '@/lib/api';
import { getAccessToken, getUserContext } from '@/lib/authService';
import { APP_ROUTES, DEPENSE_ENDPOINTS, FOURNISSEUR_ENDPOINTS } from '@/constants/auth';
import { TYPE_ACTE } from '@/lib/gbe/statuts';
import { dateCourte, fcfa, nombre } from '@/lib/depense/format';
import { formatRib } from '@/components/gbe/widgets';
import type { ActeJuridique, Visa } from '@/types/gbe';

export default function BcaDocumentPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [a, setA] = useState<ActeJuridique | null>(null);
  const [visa, setVisa] = useState<Visa | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!getAccessToken()) { router.replace(APP_ROUTES.LOGIN); return; }
    const fournisseur = getUserContext()?.role === 'FOURNISSEUR';
    api.get<ActeJuridique>(fournisseur ? FOURNISSEUR_ENDPOINTS.MON_ACTE(id) : DEPENSE_ENDPOINTS.ACTE(id))
      .then(setA).catch(e => setErr(errMsg(e)));
    if (!fournisseur) {
      api.get<Visa[]>(DEPENSE_ENDPOINTS.ACTE_VISAS(id))
        .then(v => setVisa([...v].reverse().find(x => x.decision === 'FAVORABLE') ?? null)).catch(() => {});
    }
  }, [id, router]);

  if (err) return <p style={{ padding: 40, textAlign: 'center', fontFamily: 'var(--font-body)', color: '#991B1B' }}>{err}</p>;
  if (!a) return <p style={{ padding: 40, textAlign: 'center', fontFamily: 'var(--font-body)', color: '#8E9BAA' }}>Chargement du document…</p>;

  const designation = TYPE_ACTE[a.type]?.label ?? 'Acte juridique';
  const signe = !!a.dateSignature;
  const vise = !!visa || ['VISE_CF', 'SIGNE_ORDONNATEUR', 'NOTIFIE_PRESTATAIRE'].includes(a.statut);
  const annule = a.statut === 'ANNULE';
  const cell: React.CSSProperties = { border: '1px solid #333', padding: '6px 8px', fontSize: '11px', verticalAlign: 'top' };
  const join = (...p: (string | undefined)[]) => p.filter(Boolean).join(' - ') || '—';

  return (
    <div style={{ background: '#E5E7EB', minHeight: '100vh', padding: '24px 12px', fontFamily: '"Times New Roman", Georgia, serif' }}>
      <style>{`@media print { .no-print { display: none !important; } body, html { background: #fff !important; } .page { box-shadow: none !important; margin: 0 !important; } }`}</style>

      <div className="no-print" style={{ maxWidth: 794, margin: '0 auto 14px', display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-body)' }}>
        <button onClick={() => history.back()} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #ccc', background: '#fff', cursor: 'pointer' }}>← Retour</button>
        <button onClick={() => window.print()} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#0D2B55', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>🖨 Imprimer / PDF</button>
      </div>

      <div className="page" style={{ maxWidth: 794, margin: '0 auto', background: '#fff', padding: '40px 48px', boxShadow: '0 4px 24px rgba(0,0,0,.15)', position: 'relative', color: '#111' }}>
        {(!signe || annule) && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', overflow: 'hidden' }}>
            <span style={{ fontSize: 90, fontWeight: 700, color: 'rgba(206,17,38,.09)', transform: 'rotate(-30deg)', whiteSpace: 'nowrap' }}>{annule ? 'ANNULÉ' : 'PROJET — NON SIGNÉ'}</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, alignItems: 'center', textAlign: 'center', fontSize: 11, lineHeight: 1.45 }}>
          <div><strong>RÉPUBLIQUE DU CAMEROUN</strong><br />Paix – Travail – Patrie<br />-------<br />MINISTÈRE DES FINANCES<br />-------<br />{a.structureEmettriceLibelle ?? ''}</div>
          <Image src="/images/logo-minfi.png" alt="MINFI" width={70} height={70} />
          <div><strong>REPUBLIC OF CAMEROON</strong><br />Peace – Work – Fatherland<br />-------<br />MINISTRY OF FINANCE<br />-------<br />Exercice {a.exerciceCode ?? ''}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 4, margin: '16px 0' }}>
          <div style={{ background: '#007A3D' }} /><div style={{ background: '#CE1126' }} /><div style={{ background: '#FCD116' }} />
        </div>

        <h1 style={{ fontSize: 22, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, textAlign: 'center' }}>{designation}</h1>
        <p style={{ fontSize: 14, marginTop: 4, textAlign: 'center' }}>N° <strong>{a.numero}</strong> du {dateCourte(a.dateEmission)}</p>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 18 }}>
          <tbody>
            <tr><td style={{ ...cell, width: '32%', fontWeight: 700 }}>Objet</td><td style={cell}>{a.objet}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Structure émettrice</td><td style={cell}>{join(a.structureEmettriceCode, a.structureEmettriceLibelle)}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Au profit de</td><td style={cell}>{join(a.beneficiaireCode, a.beneficiaireLibelle)}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Titulaire</td><td style={cell}>{a.fournisseurRaisonSociale} — NIU {a.fournisseurNiu}<br />{a.fournisseurAdresse ?? ''}{a.fournisseurTelephone ? ` · ${a.fournisseurTelephone}` : ''}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Imputation</td><td style={cell}>
              Section {a.sectionCode} · Programme {join(a.programmeNumero, a.programmeLibelle)}<br />
              Action {join(a.actionNumero, a.actionLibelle)} · Activité {join(a.activiteCode, a.activiteLibelle)}<br />
              Tâche {join(a.tacheCode, a.tacheLibelle)}
            </td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Nature économique</td><td style={cell}>{join(a.natureEconomiqueCode, a.natureEconomiqueLibelle)}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Délai de livraison</td><td style={cell}>{a.delaiLivraisonMois ?? '—'} mois à compter de la notification</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Domiciliation bancaire</td><td style={{ ...cell, fontFamily: 'monospace' }}>{formatRib(a.rib)}</td></tr>
            {a.referenceDevis && <tr><td style={{ ...cell, fontWeight: 700 }}>Référence du devis</td><td style={cell}>{a.referenceDevis}</td></tr>}
          </tbody>
        </table>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 18 }}>
          <thead><tr style={{ background: '#F3F4F6' }}>{['N°', 'Désignation', 'Quantité', 'P.U. HT', 'Montant HT'].map(h => <th key={h} style={{ ...cell, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr></thead>
          <tbody>
            {[...(a.lignes ?? [])].sort((x, y) => x.numeroOrdre - y.numeroOrdre).map(l => (
              <tr key={l.ligneBesoinId}>
                <td style={cell}>{l.numeroOrdre}</td>
                <td style={cell}>{l.matiereLibelle}{l.remarquesTechniques && <><br /><em style={{ fontSize: 10 }}>{l.remarquesTechniques}</em></>}</td>
                <td style={{ ...cell, textAlign: 'right' }}>{nombre(l.quantiteDemandee)}</td>
                <td style={{ ...cell, textAlign: 'right' }}>{fcfa(l.prixUnitairePropose)}</td>
                <td style={{ ...cell, textAlign: 'right' }}>{fcfa(l.montantTotalLigneHT)}</td>
              </tr>
            ))}
            {([
              ['Total HT', a.montantTotalHT, false],
              [`TVA${a.tauxTva !== undefined ? ` ${nombre(a.tauxTva)} %` : ''}`, a.montantTva, false],
              ['Total TTC', a.montantTTC, true],
              [`Retenue IR${a.tauxIr !== undefined ? ` ${nombre(a.tauxIr)} %` : ''}`, a.montantIr !== undefined ? -a.montantIr : undefined, false],
              ['Net à payer', a.montantNetAPayer, true],
            ] as [string, number | undefined, boolean][]).filter(([, v]) => v !== undefined).map(([k, v, b]) => (
              <tr key={k}>
                <td colSpan={4} style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{k}</td>
                <td style={{ ...cell, textAlign: 'right', fontWeight: b ? 700 : 400 }}>{fcfa(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {a.montantEnLettres && <p style={{ fontSize: 12, marginTop: 14 }}>Arrêté le présent bon à la somme de : <strong>{a.montantEnLettres}</strong> toutes taxes comprises.</p>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 30, fontSize: 12 }}>
          <div style={{ border: '1px dashed #999', padding: 12, minHeight: 120 }}>
            <p style={{ fontWeight: 700, textDecoration: 'underline' }}>Visa du Contrôleur Financier</p>
            {vise ? (
              <div style={{ marginTop: 8 }}>
                {visa && <><p>Visa n° {visa.numero}</p><p>du {dateCourte(visa.dateVisa)}</p></>}
                {a.reservationNumero && <p>Réservation {a.reservationNumero}</p>}
                <div style={{ marginTop: 6, display: 'inline-block', border: '2px solid #007A3D', color: '#007A3D', padding: '4px 10px', transform: 'rotate(-4deg)', fontWeight: 700 }}>VISÉ — BON POUR ENGAGEMENT</div>
                {visa?.controleur && <p style={{ marginTop: 6 }}>{visa.controleur}</p>}
              </div>
            ) : <p style={{ marginTop: 8, color: '#888' }}>En attente de visa</p>}
          </div>
          <div style={{ border: '1px dashed #999', padding: 12, minHeight: 120 }}>
            <p style={{ fontWeight: 700, textDecoration: 'underline' }}>L&apos;Ordonnateur</p>
            {signe ? (
              <div style={{ marginTop: 8 }}>
                <p>Signé le {dateCourte(a.dateSignature)}</p>
                {a.dateNotification && <p>Notifié le {dateCourte(a.dateNotification)}</p>}
                <p style={{ marginTop: 18, fontStyle: 'italic', fontSize: 16 }}>{a.signataireNom ?? ''}</p>
              </div>
            ) : <p style={{ marginTop: 8, color: '#888' }}>Non signé</p>}
          </div>
        </div>

        <div style={{ marginTop: 26, fontSize: 10, color: '#555', borderTop: '1px solid #ddd', paddingTop: 8 }}>
          Référence de l&apos;expression de besoin : {a.besoinReference} · Offre retenue : {a.soumissionNumero}. Document généré par GBE — MINFI.
        </div>
      </div>
    </div>
  );
}
