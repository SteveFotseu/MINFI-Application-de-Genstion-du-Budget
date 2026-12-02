'use client';

// ============================================================
// FICHIER  : src/app/fournisseur/profil/page.tsx
// ROUTE    : /fournisseur/profil
// RÔLE     : Fiche du fournisseur connecté et ses RIB (choisis
//            lors de chaque soumission).
// API      : GET /fournisseurs/moi · GET/POST /fournisseurs/moi/ribs
//            GET/PUT/DELETE /fournisseurs/moi/ribs/{ribId}
//            GET /soumissions (RIB déjà engagés)
// ============================================================

import React, { useCallback, useState } from 'react';
import AppShell from '@/components/gbe/AppShell';
import { useSession } from '@/lib/gbe/session';
import { api, toutesLesPages } from '@/lib/api';
import { APP_ROUTES, DEPENSE_ENDPOINTS, FOURNISSEUR_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, InfoGrid, Alert, Btn, Loading, Pill, useToast } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import RibModal from '@/components/gbe/RibModal';
import { useApi, useConfirm, LoadError, formatRib } from '@/components/gbe/widgets';
import type { Fournisseur, Rib, Soumission } from '@/types/gbe';

export default function ProfilFournisseurPage() {
  const session = useSession('FOURNISSEUR');
  const loader = useCallback(() => api.get<Fournisseur>(FOURNISSEUR_ENDPOINTS.MOI), []);
  const { data: f, loading, error, reload } = useApi(session ? loader : null, [session, loader]);
  const ribsLoader = useCallback(() => api.get<Rib[]>(FOURNISSEUR_ENDPOINTS.MES_RIBS), []);
  const { data: ribs, loading: ribsLoading, error: ribsErr, reload: reloadRibs } = useApi(session ? ribsLoader : null, [session, ribsLoader]);
  // RIB déjà engagés dans une offre : ni modifiables ni supprimables (règle du back-end)
  const souLoader = useCallback(() => toutesLesPages<Soumission>(page => DEPENSE_ENDPOINTS.SOUMISSIONS({ page, size: 100 })), []);
  const { data: soumissions, error: souErr } = useApi(session ? souLoader : null, [session, souLoader]);
  const offresDe = (ribId: string) => (soumissions ?? []).filter(x => x.coordonneeBancaireId === ribId).length;

  const { show, node: toast } = useToast();
  const { ask, node: confirmNode } = useConfirm();
  const [edition, setEdition] = useState<Rib | 'new' | null>(null);
  const retirer = (r: Rib) => ask({
    title: 'Supprimer ce RIB ?', confirm: 'Supprimer', variant: 'danger',
    texte: <>Le RIB <code>{formatRib(r.rib)}</code> ne pourra plus être choisi pour vos offres.</>,
    onConfirm: async () => { await api.delete(FOURNISSEUR_ENDPOINTS.MON_RIB(r.id)); show('RIB supprimé.'); reloadRibs(); },
  });

  return (
    <AppShell espace="FOURNISSEUR" session={session} active="profil"
      title="Profil & RIB" subtitle="Informations de votre entreprise et coordonnées bancaires"
      notifHref={APP_ROUTES.FRS_NOTIFICATIONS}>
      {loading && !f ? <Loading /> : error ? <Card><LoadError message={error} onRetry={reload} /></Card> : f && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 20, alignItems: 'start' }} className="dossier-grid">
          <Card>
            <CardHeader title="Entreprise" accent="#0E7490" right={<Pill color={f.actif === false ? C.red : C.green}>{f.actif === false ? 'Inactif' : 'Actif'}</Pill>} />
            <div style={{ padding: 24 }}>
              <p style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.2rem', color: C.navy, marginBottom: 18 }}>{f.raisonSociale}</p>
              <InfoGrid cols={2} items={[
                { label: 'NIU', value: f.niu, mono: true },
                { label: 'RCCM', value: f.rccm || '—', mono: true },
                { label: 'Adresse', value: f.adresse || '—' },
                { label: 'Téléphone', value: f.telephone || '—' },
              ]} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Représentant" accent={C.navy} />
            <div style={{ padding: 24 }}>
              <InfoGrid cols={2} items={[
                { label: 'Nom', value: `${f.prenomRepresentant ?? ''} ${f.nomRepresentant ?? ''}`.trim() || '—' },
                { label: 'E-mail', value: f.email || '—' },
                { label: 'Téléphone', value: f.telephoneRepresentant || '—' },
              ]} />
            </div>
          </Card>

          <Card style={{ gridColumn: '1 / -1' }}>
            <CardHeader title={`Coordonnées bancaires${ribs ? ` (${ribs.length})` : ''}`} accent={C.green} subtitle="Vous choisissez l'un de ces RIB à chaque soumission ; le paiement y est versé."
              right={<Btn variant="success" icon={<Icon.Plus size={14} />} onClick={() => setEdition('new')}>Ajouter un RIB</Btn>} />
            {ribsErr && <LoadError message={ribsErr} onRetry={reloadRibs} />}
            {ribsLoading && !ribs && <Loading />}
            <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
              {ribs?.length === 0 && <Alert type="warning">Aucun RIB enregistré : ajoutez-en un pour pouvoir soumissionner.</Alert>}
              {(ribs ?? []).map((r, i) => {
                const nb = offresDe(r.id);
                const brut = r.rib.replace(/[\s-]/g, '');
                return (
                  <div key={r.id} style={{ padding: 18, borderRadius: 12, background: 'linear-gradient(135deg, #0D2B55, #1A3A6B)', color: '#fff', position: 'relative', overflow: 'hidden' }}>
                    <span style={{ position: 'absolute', right: -20, top: -20, width: 90, height: 90, borderRadius: '50%', background: 'rgba(252,209,22,.12)' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '.72rem', opacity: .7 }}><Icon.Bank size={14} /> RIB n° {i + 1}</div>
                    <p style={{ fontFamily: 'monospace', fontSize: '1rem', letterSpacing: '.06em', marginTop: 10 }}>{formatRib(r.rib)}</p>
                    {brut.length === 23 && (
                      <div style={{ display: 'flex', gap: 14, marginTop: 10, fontSize: '.68rem', opacity: .75 }}>
                        <span>Banque {brut.slice(0, 5)}</span><span>Guichet {brut.slice(5, 10)}</span><span>Clé {brut.slice(21)}</span>
                      </div>
                    )}
                    <div style={{ marginTop: 14, minHeight: 30, display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
                      {nb > 0 ? (
                        <span title="Un RIB utilisé par une offre entre dans son empreinte et sert au paiement." style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '.72rem', color: '#FCD116', fontWeight: 600 }}>
                          <Icon.Lock size={12} /> Associé à {nb} offre{nb > 1 ? 's' : ''} : non modifiable
                        </span>
                      ) : (
                        <>
                          <Btn small variant="outline" icon={<Icon.Edit size={13} />} disabled={!soumissions && !souErr} onClick={() => setEdition(r)}>Modifier</Btn>
                          <Btn small variant="outline" icon={<Icon.Trash size={13} />} disabled={!soumissions && !souErr} onClick={() => retirer(r)}>Supprimer</Btn>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: '0 24px 20px' }}>
              {souErr
                ? <Alert type="warning">Vos offres n&apos;ont pas pu être relues : le serveur refusera la modification d&apos;un RIB déjà utilisé.</Alert>
                : <Alert type="info">Un RIB déjà associé à une de vos offres ne peut être ni modifié ni supprimé. Vous pouvez en ajouter un autre à tout moment.</Alert>}
            </div>
          </Card>
        </div>
      )}
      {edition && <RibModal rib={edition === 'new' ? null : edition} onClose={() => setEdition(null)}
        lire={edition === 'new' ? undefined : () => api.get<Rib>(FOURNISSEUR_ENDPOINTS.MON_RIB(edition.id))}
        enregistrer={v => (edition === 'new' ? api.post(FOURNISSEUR_ENDPOINTS.MES_RIBS, { rib: v }) : api.put(FOURNISSEUR_ENDPOINTS.MON_RIB(edition.id), { rib: v }))}
        onSaved={() => { show(edition === 'new' ? 'RIB ajouté.' : 'RIB modifié.'); setEdition(null); reloadRibs(); }} />}
      {confirmNode}
      {toast}
    </AppShell>
  );
}
