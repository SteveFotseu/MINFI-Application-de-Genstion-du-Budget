'use client';

// ============================================================
// FICHIER  : src/app/admin/fournisseurs/create/page.tsx
// ROUTE    : /admin/fournisseurs/create
// RÔLE     : Créer un fournisseur ET le compte ROLE_FOURNISSEUR
//            de son représentant (sans agent ni mandat).
// API      : POST /api/v1/admin/fournisseurs
// ============================================================

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminShell from '@/components/gbe/AdminShell';
import { useSession } from '@/lib/gbe/session';
import { api, errMsg } from '@/lib/api';
import { APP_ROUTES, ADMIN_DEPENSE_ENDPOINTS } from '@/constants/auth';
import { C, Card, CardHeader, Btn, Field, TextInput, Alert, IconBtn } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { formatRib, ribValide } from '@/components/gbe/widgets';
import type { Fournisseur } from '@/types/gbe';

const MDP = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*\W).{8,72}$/;

export default function CreerFournisseurPage() {
  const router = useRouter();
  const session = useSession('ADMIN');
  const [f, setF] = useState({ raisonSociale: '', niu: '', rccm: '', adresse: '', telephone: '', prenomRepresentant: '', nomRepresentant: '', email: '', telephoneRepresentant: '', password: '' });
  const [ribs, setRibs] = useState<string[]>(['']);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiErr, setApiErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF(x => ({ ...x, [k]: e.target.value }));

  async function submit() {
    const e: Record<string, string> = {};
    if (!f.raisonSociale.trim()) e.raisonSociale = 'Obligatoire.';
    if (!f.niu.trim()) e.niu = 'Obligatoire.';
    if (!f.telephone.trim()) e.telephone = 'Obligatoire.';
    if (!f.prenomRepresentant.trim()) e.prenomRepresentant = 'Obligatoire.';
    if (!f.nomRepresentant.trim()) e.nomRepresentant = 'Obligatoire.';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'E-mail invalide.';
    if (!f.telephoneRepresentant.trim()) e.telephoneRepresentant = 'Obligatoire (identifiant du compte).';
    if (!MDP.test(f.password)) e.password = '8 caractères min. avec majuscule, minuscule, chiffre et caractère spécial.';
    ribs.forEach((r, i) => { if (r.trim() && !ribValide(r)) e[`rib${i}`] = 'RIB invalide : 23 caractères (banque 5 chiffres, guichet 5, compte 11, clé 2).'; });
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true); setApiErr('');
    try {
      const created = await api.post<Fournisseur>(ADMIN_DEPENSE_ENDPOINTS.FOURNISSEURS, {
        ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])),
        ribs: ribs.map(r => r.trim()).filter(Boolean),
      });
      router.push(`${APP_ROUTES.ADMIN_FOURNISSEUR_DETAIL(created.id)}?ok=cree`);
    } catch (err) { setApiErr(errMsg(err)); setBusy(false); }
  }

  const input = (k: keyof typeof f, label: string, opts: { required?: boolean; type?: string; placeholder?: string; hint?: string } = {}) => (
    <Field label={label} required={opts.required} error={errors[k]} hint={opts.hint}>
      <TextInput type={opts.type ?? 'text'} value={f[k]} onChange={set(k)} placeholder={opts.placeholder} />
    </Field>
  );

  return (
    <AdminShell session={session} active="fournisseurs" title="Nouveau fournisseur" subtitle="Le compte de connexion du représentant est créé en même temps"
      back={{ href: APP_ROUTES.ADMIN_FOURNISSEURS, label: 'Retour aux fournisseurs' }}>
      <div style={{ maxWidth: 920, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {apiErr && <Alert type="error" title="Création refusée">{apiErr}</Alert>}
        <Card>
          <CardHeader title="1. Entreprise" accent="#0E7490" />
          <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {input('raisonSociale', 'Raison sociale', { required: true, placeholder: 'Ex. : ETS BUREAUTIQUE DU CENTRE SARL' })}
            {input('niu', 'NIU', { required: true, placeholder: 'M0421000…' })}
            {input('rccm', 'RCCM', { placeholder: 'RC/YAO/2019/B/…' })}
            {input('telephone', 'Téléphone de l\'entreprise', { required: true, placeholder: '+237 6…' })}
            <div style={{ gridColumn: '1 / -1' }}>{input('adresse', 'Adresse', { placeholder: 'Quartier, ville, BP' })}</div>
          </div>
        </Card>
        <Card>
          <CardHeader title="2. Représentant et compte de connexion" accent={C.navy} subtitle="Rôle FOURNISSEUR, sans mandat" />
          <div style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {input('prenomRepresentant', 'Prénom', { required: true })}
            {input('nomRepresentant', 'Nom', { required: true })}
            {input('email', 'E-mail', { required: true, type: 'email' })}
            {input('telephoneRepresentant', 'Téléphone du représentant', { required: true, hint: 'Identifiant unique du compte.' })}
            {input('password', 'Mot de passe provisoire', { required: true, type: 'password', hint: 'Changement imposé à la première connexion.' })}
          </div>
        </Card>
        <Card>
          <CardHeader title="3. Coordonnées bancaires (RIB)" accent={C.green} subtitle="Facultatif à la création — indispensable pour soumissionner"
            right={<Btn small variant="outline" icon={<Icon.Plus size={14} />} onClick={() => setRibs(r => [...r, ''])}>Ajouter un RIB</Btn>} />
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {ribs.map((r, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <Field label={`RIB n° ${i + 1}`} error={errors[`rib${i}`]} hint={r && ribValide(r) ? `✔ ${formatRib(r)}` : '23 caractères : banque (5) · guichet (5) · compte (11) · clé (2). Espaces et tirets acceptés.'}>
                    <TextInput value={r} onChange={e => setRibs(x => x.map((y, j) => (j === i ? e.target.value : y)))} placeholder="10005 00001 01234567890 12" style={{ fontFamily: 'monospace' }} />
                  </Field>
                </div>
                {ribs.length > 1 && <div style={{ marginTop: 26 }}><IconBtn title="Retirer" color={C.red} onClick={() => setRibs(x => x.filter((_, j) => j !== i))}><Icon.Trash size={14} /></IconBtn></div>}
              </div>
            ))}
          </div>
        </Card>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Btn variant="ghost" href={APP_ROUTES.ADMIN_FOURNISSEURS}>Annuler</Btn>
          <Btn variant="success" icon={<Icon.Check />} onClick={submit} disabled={busy}>{busy ? 'Création…' : 'Créer le fournisseur'}</Btn>
        </div>
      </div>
    </AdminShell>
  );
}
