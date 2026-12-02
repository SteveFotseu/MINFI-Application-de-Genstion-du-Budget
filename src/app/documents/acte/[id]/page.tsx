'use client';

// ============================================================
// FICHIER  : src/app/documents/acte/[id]/page.tsx
// ROUTE    : /documents/acte/:id
// RÔLE     : Document officiel imprimable de l'acte juridique
//            (genererDocumentContractuel / imprimerBCA) :
//            BCA, lettre-commande, marché ou convention de bail.
// ============================================================

import { BandeauFactice } from '@/components/gbe/Factice';
import type React from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { useDepenses } from '@/lib/depense/store';
import { FORMES_ACTE } from '@/lib/depense/regles';
import { fcfa, dateCourte, nombre } from '@/lib/depense/format';
import { getMatiere, getNature, ACTEURS_DEMO } from '@/data/referentielDepense';
import { Loading } from '@/components/depense/ui';

/** Motif pseudo-QR déterministe (visuel uniquement) */
function PseudoQR({ seed, size = 92 }: { seed: string; size?: number }) {
  const n = 21;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const cells: boolean[] = [];
  for (let i = 0; i < n * n; i++) { h = (h * 1103515245 + 12345) >>> 0; cells.push(((h >>> 16) & 1) === 1); }
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  const c = size / n;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ background: '#fff' }}>
      {cells.map((on, i) => {
        const x = i % n, y = Math.floor(i / n);
        if (finder(x, y)) return null;
        return on ? <rect key={i} x={x * c} y={y * c} width={c} height={c} fill="#000" /> : null;
      })}
      {[[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x * c} y={y * c} width={7 * c} height={7 * c} fill="#000" />
          <rect x={(x + 1) * c} y={(y + 1) * c} width={5 * c} height={5 * c} fill="#fff" />
          <rect x={(x + 2) * c} y={(y + 2) * c} width={3 * c} height={3 * c} fill="#000" />
        </g>
      ))}
    </svg>
  );
}

export default function ActeDocumentPage() {
  const { id } = useParams<{ id: string }>();
  const { state } = useDepenses();
  if (!state) return <Loading />;
  const d = state.dossiers.find(x => x.id === id);
  if (!d?.acte) return <p style={{ padding: 40, textAlign: 'center' }}>Acte introuvable.</p>;

  const a = d.acte;
  const forme = FORMES_ACTE[a.type];
  const sm = d.soumissions.find(x => x.id === d.soumissionRetenueId)!;
  const f = state.fournisseurs.find(x => x.id === sm.fournisseurId)!;
  const rib = f.coordonnees.find(c => c.id === sm.coordonneeBancaireId);
  const ligne = state.lignes.find(l => l.id === d.ligneBudgetaireId)!;
  const brouillon = a.statut !== 'SIGNE';
  const cell: React.CSSProperties = { border: '1px solid #333', padding: '6px 8px', fontSize: '11px' };

  return (
    <div style={{ background: '#E5E7EB', minHeight: '100vh', padding: '24px 12px', fontFamily: '"Times New Roman", Georgia, serif' }}>
      <style>{`@media print { .no-print { display: none !important; } body, html { background: #fff !important; } .page { box-shadow: none !important; margin: 0 !important; } }`}</style>

      <div className="no-print" style={{ maxWidth: 794, margin: '0 auto 14px', display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-body)' }}>
        <button onClick={() => history.back()} style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid #ccc', background: '#fff', cursor: 'pointer' }}>← Retour</button>
        <button onClick={() => window.print()} style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: '#0D2B55', color: '#fff', cursor: 'pointer', fontWeight: 600 }}>🖨 Imprimer / PDF</button>
      </div>

      <div style={{ maxWidth: 794, margin: '0 auto' }}><BandeauFactice titre="Document factice">cet acte de démonstration ne provient pas du back-end et n&apos;a aucune valeur.</BandeauFactice></div>

      <div className="page" style={{ maxWidth: 794, margin: '0 auto', background: '#fff', padding: '40px 48px', boxShadow: '0 4px 24px rgba(0,0,0,.15)', position: 'relative', color: '#111' }}>
        {brouillon && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', overflow: 'hidden' }}>
            <span style={{ fontSize: 90, fontWeight: 700, color: 'rgba(206,17,38,.09)', transform: 'rotate(-30deg)', whiteSpace: 'nowrap' }}>PROJET — NON SIGNÉ</span>
          </div>
        )}

        {/* En-tête bilingue */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 12, alignItems: 'center', textAlign: 'center', fontSize: 11, lineHeight: 1.45 }}>
          <div><strong>RÉPUBLIQUE DU CAMEROUN</strong><br />Paix – Travail – Patrie<br />-------<br />MINISTÈRE DES FINANCES<br />-------<br />{d.structureEmettrice}</div>
          <Image src="/images/logo-minfi.png" alt="MINFI" width={70} height={70} />
          <div><strong>REPUBLIC OF CAMEROON</strong><br />Peace – Work – Fatherland<br />-------<br />MINISTRY OF FINANCE<br />-------<br />Exercice {d.exercice}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 4, margin: '16px 0' }}>
          <div style={{ background: '#007A3D' }} /><div style={{ background: '#CE1126' }} /><div style={{ background: '#FCD116' }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>{forme.designation}</h1>
            <p style={{ fontSize: 14, marginTop: 4 }}>N° <strong>{a.numero}</strong> du {dateCourte(a.dateSignature ?? a.dateCreation)}</p>
            {Object.entries(a.details).filter(([k]) => !/qr/i.test(k)).map(([k, v]) => <p key={k} style={{ fontSize: 11, marginTop: 2 }}>{k} : <strong>{v}</strong></p>)}
          </div>
          <div style={{ textAlign: 'center' }}>
            <PseudoQR seed={a.numero + (a.details['QR code de sécurité'] ?? '')} />
            <p style={{ fontSize: 9, marginTop: 2, fontFamily: 'monospace' }}>{a.details['QR code de sécurité'] ?? a.numero}</p>
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 18 }}>
          <tbody>
            <tr><td style={{ ...cell, width: '32%', fontWeight: 700 }}>Objet</td><td style={cell}>{a.objet}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Titulaire</td><td style={cell}>{f.raisonSociale} — NIU {f.niu} — RCCM {f.rccm}<br />{f.adresse} · {f.telephone}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Imputation budgétaire</td><td style={{ ...cell, fontFamily: 'monospace' }}>{ligne.code} - {ligne.libelle}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Nature économique</td><td style={cell}>{d.natureCode} - {getNature(d.natureCode)?.libelle}</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Délai d&apos;exécution</td><td style={cell}>{a.delaiExecution} jours à compter de la notification</td></tr>
            <tr><td style={{ ...cell, fontWeight: 700 }}>Domiciliation bancaire</td><td style={{ ...cell, fontFamily: 'monospace' }}>{rib?.banque} — {rib?.iban}</td></tr>
          </tbody>
        </table>

        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 18 }}>
          <thead>
            <tr style={{ background: '#F3F4F6' }}>{['N°', 'Désignation', 'Unité', 'Quantité', 'P.U. HT', 'Montant HT'].map(h => <th key={h} style={{ ...cell, fontWeight: 700, textAlign: 'left' }}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {d.lignes.map(l => {
              const m = getMatiere(l.matiereCode);
              const pu = sm.lignes.find(x => x.ligneBesoinId === l.id)?.prixUnitairePropose ?? 0;
              return (
                <tr key={l.id}>
                  <td style={cell}>{l.numeroOrdre}</td>
                  <td style={cell}>{m?.designation}{l.specifications && <><br /><em style={{ fontSize: 10 }}>{l.specifications}</em></>}</td>
                  <td style={cell}>{m?.unite}</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{nombre(l.quantiteDemandee)}</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{fcfa(pu)}</td>
                  <td style={{ ...cell, textAlign: 'right' }}>{fcfa(pu * l.quantiteDemandee)}</td>
                </tr>
              );
            })}
            {[['Total HT', a.montantTotalHT], ['TVA 19,25 %', a.tva], ['Total TTC', a.montantTTC], ['Retenue AIR', -a.retenueAIR], ['Net à payer', a.montantNetAPayer]].map(([k, v]) => (
              <tr key={k as string}>
                <td colSpan={5} style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{k}</td>
                <td style={{ ...cell, textAlign: 'right', fontWeight: k === 'Total TTC' || k === 'Net à payer' ? 700 : 400 }}>{fcfa(v as number)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p style={{ fontSize: 12, marginTop: 14 }}>Arrêté le présent {forme.designation.toLowerCase()} à la somme de : <strong>{a.montantEnLettres}</strong> toutes taxes comprises.</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginTop: 30, fontSize: 12 }}>
          <div style={{ border: '1px dashed #999', padding: 12, minHeight: 120 }}>
            <p style={{ fontWeight: 700, textDecoration: 'underline' }}>Visa du Contrôleur Financier</p>
            {d.visaEngagement?.decision === 'ACCORDE' ? (
              <div style={{ marginTop: 8 }}>
                <p>Visa n° {d.visaEngagement.numero}</p>
                <p>du {dateCourte(d.visaEngagement.dateVisa)}</p>
                <p>Réservation {d.reservation?.numero}</p>
                <div style={{ marginTop: 6, display: 'inline-block', border: '2px solid #007A3D', color: '#007A3D', padding: '4px 10px', transform: 'rotate(-4deg)', fontWeight: 700 }}>VISÉ — BON POUR ENGAGEMENT</div>
                <p style={{ marginTop: 6 }}>{ACTEURS_DEMO.CONTROLEUR_FINANCIER.nom}</p>
              </div>
            ) : <p style={{ marginTop: 8, color: '#888' }}>En attente de visa</p>}
          </div>
          <div style={{ border: '1px dashed #999', padding: 12, minHeight: 120 }}>
            <p style={{ fontWeight: 700, textDecoration: 'underline' }}>L&apos;Ordonnateur</p>
            {a.dateSignature ? (
              <div style={{ marginTop: 8 }}>
                <p>Signé le {dateCourte(a.dateSignature)}</p>
                <p>{a.signatureElectronique ? 'Signature électronique certifiée' : 'Signature manuscrite'}</p>
                <p style={{ marginTop: 18, fontStyle: 'italic', fontSize: 16 }}>{ACTEURS_DEMO.ORDONNATEUR.nom}</p>
              </div>
            ) : <p style={{ marginTop: 8, color: '#888' }}>Non signé</p>}
          </div>
        </div>

        <div style={{ marginTop: 26, fontSize: 10, color: '#555', borderTop: '1px solid #ddd', paddingTop: 8 }}>
          Pièces exigibles : {a.piecesExigibles.join(' · ')}.<br />
          Référence de l&apos;expression de besoin : {d.reference}. Document généré par GBE — MINFI (données de démonstration).
          {a.details['Code-barres'] && <span style={{ display: 'block', marginTop: 6, fontFamily: '"Libre Barcode 39", monospace', fontSize: 14, letterSpacing: 2 }}>*{a.details['Code-barres']}*</span>}
        </div>
      </div>
    </div>
  );
}
