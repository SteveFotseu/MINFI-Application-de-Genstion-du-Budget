'use client';

// ============================================================
// FICHIER  : src/app/comptable-matiere/receptions/page.tsx
// ROUTE    : /comptable-matiere/receptions
// RÔLE     : Livraisons à constater et PV établis.
// ============================================================

import { ListePage } from '@/components/depense/pages';
import DossiersTable, { COL } from '@/components/depense/DossiersTable';
import { Pill, C } from '@/components/depense/ui';
import { dateCourte } from '@/lib/depense/format';

export default function ReceptionsPage() {
  return (
    <ListePage acteur="COMPTABLE_MATIERE" title="Réceptions & procès-verbaux" subtitle="Constater les produits livrés, dresser les PV">
      {s => {
        const nomTitulaire = (id: string) => {
          const d = s.dossiers.find(x => x.id === id)!;
          const sm = d.soumissions.find(x => x.id === d.soumissionRetenueId);
          return s.fournisseurs.find(f => f.id === sm?.fournisseurId)?.raisonSociale ?? '—';
        };
        return (
          <DossiersTable
            state={s} acteur="COMPTABLE_MATIERE"
            dossiers={s.dossiers.filter(d => d.statut === 'EN_COURS_LIVRAISON' || d.pvs.length > 0)}
            colonnes={[
              COL.objet(),
              { header: 'Fournisseur', render: d => <span style={{ fontSize: '.8rem' }}>{nomTitulaire(d.id)}</span> },
              {
                header: 'Livraison',
                render: d => d.livraison?.dateLivraison
                  ? <div><p style={{ fontSize: '.78rem' }}>{dateCourte(d.livraison.dateLivraison)}</p><p style={{ fontSize: '.7rem', color: C.muted, fontFamily: 'monospace' }}>{d.livraison.bordereau}</p></div>
                  : <Pill color={C.muted}>{d.statut === 'EN_COURS_LIVRAISON' ? 'En attente' : '—'}</Pill>,
              },
              {
                header: 'PV',
                render: d => d.pvs.length
                  ? <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>{d.pvs.map(p => <Pill key={p.numero} color={p.conforme ? C.green : C.red}>{p.numero}</Pill>)}</div>
                  : <span style={{ color: C.muted }}>—</span>,
              },
              COL.statut(), COL.prochaine('COMPTABLE_MATIERE'),
            ]}
            vide={{ title: 'Aucune livraison', text: 'Les dossiers apparaissent ici après notification de l\'acte au fournisseur.' }}
          />
        );
      }}
    </ListePage>
  );
}
