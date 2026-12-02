'use client';

// ============================================================
// FICHIER  : src/app/controleur-financier/accreditation/page.tsx
// ROUTE    : /controleur-financier/accreditation
// RÔLE     : « Mon mandat » — fiche d'accréditation du CF
//            construite à partir des mandats réels de
//            l'utilisateur connecté (section, programme,
//            décision, période, permissions).
// ============================================================

import React from 'react';
import Image from 'next/image';
import AppShell from '@/components/gbe/AppShell';
import { useSession, mandatsActifs } from '@/lib/gbe/session';
import { C, Card, InfoGrid, Pill, Alert } from '@/components/depense/ui';
import { dateCourte } from '@/lib/depense/format';
import { estEchu } from '@/lib/gbe/temps';

const LIBELLE_PERM: Record<string, string> = {
  VISA_CFI: 'Visa des engagements', REJETER_CFI: 'Rejet des engagements', RESERVER_CREDIT: 'Réservation des crédits',
  QUITUS_NATURE: 'Quitus sur la nature économique', VISER_ORDONNANCEMENT: 'Visa des ordonnancements', CONSULTER: 'Consultation',
};

export default function MonMandatPage() {
  const session = useSession('CONTROLEUR_FINANCIER');
  const mandats = session ? mandatsActifs(session.ctx) : [];

  return (
    <AppShell espace="CONTROLEUR_FINANCIER" session={session} active="mandat"
      title="Mon mandat" subtitle="Fiche d'accréditation au contrôle financier">
      {session && (mandats.length === 0 ? (
        <Alert type="warning" title="Aucun mandat actif">Votre compte n&apos;a aucun mandat actif. Contactez l&apos;administrateur.</Alert>
      ) : mandats.map(m => {
        const valide = m.valide !== false && (!m.dateFin || !estEchu(m.dateFin));
        return (
          <Card key={m.mandatId} style={{ maxWidth: 860, marginBottom: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', height: 6 }}>
              <div style={{ background: '#007A3D' }} /><div style={{ background: '#CE1126' }} /><div style={{ background: '#FCD116' }} />
            </div>
            <div style={{ padding: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
                <Image src="/images/logo-minfi.png" alt="MINFI" width={64} height={64} style={{ borderRadius: '50%' }} />
                <div>
                  <p style={{ fontSize: '.72rem', color: C.muted, letterSpacing: '.1em', textTransform: 'uppercase' }}>République du Cameroun · Ministère des Finances</p>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, color: C.navy }}>
                    Mandat {m.numeroDecision ? `— ${m.numeroDecision}` : ''}
                  </h2>
                </div>
                <span style={{ marginLeft: 'auto' }}><Pill color={valide ? C.green : C.red}>{valide ? 'Valide' : 'Expiré'}</Pill></span>
              </div>
              <InfoGrid items={[
                { label: 'Titulaire', value: session.nom },
                { label: 'Rôle', value: session.roleLabel },
                { label: 'Section', value: `${m.sectionCode ? m.sectionCode + ' - ' : ''}${m.sectionLibelle}` },
                { label: 'Programme', value: m.programmeLibelle ? `${m.programmeCode ? m.programmeCode + ' - ' : ''}${m.programmeLibelle}` : 'Toute la section' },
                { label: 'Date de début', value: dateCourte(m.dateDebut) },
                { label: 'Date de fin', value: m.dateFin ? dateCourte(m.dateFin) : 'Sans limite' },
              ]} />
              {m.permissions?.length > 0 && (
                <div style={{ marginTop: 20 }}>
                  <p style={{ fontSize: '.68rem', color: C.muted, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600, marginBottom: 8 }}>Habilitations</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {m.permissions.map(p => <Pill key={p} color={C.amber}>{LIBELLE_PERM[p] ?? p}</Pill>)}
                  </div>
                </div>
              )}
            </div>
          </Card>
        );
      }))}
    </AppShell>
  );
}
