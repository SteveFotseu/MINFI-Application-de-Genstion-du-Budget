'use client';

// ============================================================
// FICHIER  : src/components/gbe/ActeVue.tsx
// RÔLE     : Présentation d'un acte juridique (BCA) telle
//            qu'elle figure sur le document : parties,
//            imputation, lignes, montants, signature.
//            Partagée par l'Ordonnateur, le CF et le Fournisseur.
// ============================================================

import React from 'react';
import { C, Card, CardHeader, InfoGrid } from '@/components/depense/ui';
import { STATUT_ACTE, TYPE_ACTE } from '@/lib/gbe/statuts';
import { dateCourte, dateHeure, fcfa } from '@/lib/depense/format';
import { StatusPill, LignesPrixTable, MontantsRecap, RibText } from './widgets';
import type { ActeJuridique } from '@/types/gbe';

export function ActeEntete({ a }: { a: ActeJuridique }) {
  const st = STATUT_ACTE[a.statut];
  return (
    <Card style={{ marginBottom: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 5 }}>
        <div style={{ background: '#007A3D' }} /><div style={{ background: '#CE1126' }} /><div style={{ background: '#FCD116' }} />
      </div>
      <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.08em', fontWeight: 600 }}>{TYPE_ACTE[a.type]?.label ?? a.type}</p>
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700, color: C.navy, marginTop: 2 }}>{a.numero}</p>
          <p style={{ fontSize: '.86rem', color: C.sub, marginTop: 4 }}>{a.objet}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <StatusPill s={st} />
          <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 700, color: C.navy, marginTop: 10 }}>{fcfa(a.montantTTC)}</p>
          <p style={{ fontSize: '.72rem', color: C.muted }}>montant TTC</p>
        </div>
      </div>
      {st.aide && <div style={{ padding: '10px 24px', background: C.light, borderTop: `1px solid ${C.border}`, fontSize: '.78rem', color: C.sub }}>{st.aide}</div>}
    </Card>
  );
}

export default function ActeVue({ a, vueFournisseur }: { a: ActeJuridique; vueFournisseur?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Card>
        <CardHeader title="Parties et références" accent={C.navy} />
        <div style={{ padding: 24 }}>
          <InfoGrid items={[
            { label: 'Structure émettrice', value: [a.structureEmettriceCode, a.structureEmettriceLibelle].filter(Boolean).join(' - ') || '—' },
            { label: 'Au profit de', value: [a.beneficiaireCode, a.beneficiaireLibelle].filter(Boolean).join(' - ') || '—' },
            { label: 'Besoin d\'origine', value: a.besoinReference ?? '—', mono: true },
            { label: 'Offre retenue', value: a.soumissionNumero ?? '—', mono: true },
            { label: 'Date d\'émission', value: dateCourte(a.dateEmission) },
            { label: 'Délai de livraison', value: a.delaiLivraisonMois ? `${a.delaiLivraisonMois} mois` : '—' },
            { label: 'Référence du devis', value: a.referenceDevis || '—' },
          ]} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Titulaire" accent={C.blue} />
        <div style={{ padding: 24 }}>
          <InfoGrid items={[
            { label: 'Raison sociale', value: <strong>{a.fournisseurRaisonSociale ?? '—'}</strong> },
            { label: 'NIU', value: a.fournisseurNiu ?? '—', mono: true },
            { label: 'Adresse', value: a.fournisseurAdresse || '—' },
            { label: 'Téléphone', value: a.fournisseurTelephone || '—' },
            { label: 'RIB de paiement', value: <RibText rib={a.rib} /> },
          ]} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Imputation budgétaire" accent={C.amber} />
        <div style={{ padding: 24 }}>
          <InfoGrid items={[
            { label: 'Exercice', value: a.exerciceCode ?? '—' },
            { label: 'Section', value: a.sectionCode ?? '—' },
            { label: 'Programme', value: [a.programmeNumero, a.programmeLibelle].filter(Boolean).join(' - ') || '—' },
            { label: 'Action', value: [a.actionNumero, a.actionLibelle].filter(Boolean).join(' - ') || '—' },
            { label: 'Activité', value: [a.activiteCode, a.activiteLibelle].filter(Boolean).join(' - ') || '—' },
            { label: 'Tâche', value: [a.tacheCode, a.tacheLibelle].filter(Boolean).join(' - ') || '—' },
            { label: 'Nature économique', value: [a.natureEconomiqueCode, a.natureEconomiqueLibelle].filter(Boolean).join(' - ') || '—' },
            ...(!vueFournisseur && a.reservationNumero ? [
              { label: 'Réservation des AE', value: <span><code>{a.reservationNumero}</code> · {fcfa(a.montantReserve)}{a.reservationStatut ? ` · ${a.reservationStatut.toLowerCase()}` : ''}</span> },
            ] : []),
          ]} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Désignation des fournitures" accent={C.green} />
        <LignesPrixTable lignes={a.lignes ?? []} totalHT={a.montantTotalHT} />
        <div style={{ padding: '18px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, borderTop: `1px solid ${C.border}` }}>
          <MontantsRecap ht={a.montantTotalHT} tauxTva={a.tauxTva} tva={a.montantTva} ttc={a.montantTTC} tauxIr={a.tauxIr} ir={a.montantIr} net={a.montantNetAPayer} />
          {a.montantEnLettres && (
            <div style={{ padding: 16, borderRadius: 10, background: C.light, border: `1px solid ${C.border}`, alignSelf: 'start' }}>
              <p style={{ fontSize: '.7rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 6 }}>Arrêté le présent bon à la somme de</p>
              <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '.95rem', color: C.navy, lineHeight: 1.5 }}>{a.montantEnLettres}</p>
            </div>
          )}
        </div>
      </Card>

      {(a.dateSignature || a.dateNotification || a.dateAnnulation) && (
        <Card>
          <CardHeader title="Signature et notification" accent={a.dateAnnulation ? C.red : C.green} />
          <div style={{ padding: 24 }}>
            <InfoGrid items={[
              ...(a.dateSoumissionControle ? [{ label: 'Soumis au CF le', value: dateHeure(a.dateSoumissionControle) }] : []),
              ...(a.dateSignature ? [{ label: 'Signé par', value: a.signataireNom ?? '—' }, { label: 'Signé le', value: dateHeure(a.dateSignature) }] : []),
              ...(a.dateNotification ? [{ label: 'Notifié au fournisseur le', value: dateHeure(a.dateNotification) }] : []),
              ...(a.dateAnnulation ? [{ label: 'Annulé le', value: dateHeure(a.dateAnnulation) }, { label: 'Motif d\'annulation', value: a.motifAnnulation ?? '—' }] : []),
            ]} />
          </div>
        </Card>
      )}
    </div>
  );
}
