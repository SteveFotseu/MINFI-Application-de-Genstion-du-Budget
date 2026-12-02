'use client';

// ============================================================
// FICHIER  : src/components/gbe/RibModal.tsx
// RÔLE     : Ajout ou modification d'un RIB (23 caractères),
//            partagé par l'espace fournisseur et l'administration.
// ============================================================

import React, { useEffect, useRef, useState } from 'react';
import { Btn, Field, TextInput, Alert, Modal } from '@/components/depense/ui';
import { Icon } from '@/components/depense/icons';
import { errMsg } from '@/lib/api';
import { formatRib, ribValide } from './widgets';
import type { Rib } from '@/types/gbe';

export default function RibModal({ rib, lire, enregistrer, onClose, onSaved }: {
  /** RIB à modifier ; absent pour un ajout */
  rib?: Rib | null;
  /** Relit la valeur en base avant modification */
  lire?: () => Promise<Rib>;
  enregistrer: (valeur: string) => Promise<unknown>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [v, setV] = useState(rib?.rib ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const modifie = useRef(false);
  const lireRef = useRef(lire);

  useEffect(() => {
    let vivant = true;
    lireRef.current?.().then(r => { if (vivant && !modifie.current) setV(r.rib); }).catch(e => { if (vivant) setErr(errMsg(e)); });
    return () => { vivant = false; };
  }, []);

  async function save() {
    if (!ribValide(v)) { setErr('RIB invalide : banque (5 chiffres), guichet (5 chiffres), compte (11 caractères), clé (2 chiffres).'); return; }
    setBusy(true); setErr('');
    try { await enregistrer(v.trim()); onSaved(); }
    catch (e) { setErr(errMsg(e)); setBusy(false); }
  }

  return (
    <Modal title={rib ? 'Modifier le RIB' : 'Ajouter un RIB'} onClose={() => { if (!busy) onClose(); }} footer={<>
      <Btn variant="ghost" onClick={onClose} disabled={busy}>Annuler</Btn>
      <Btn variant="success" icon={<Icon.Check />} onClick={save} disabled={busy || !v.trim()}>{busy ? 'Enregistrement…' : 'Enregistrer'}</Btn>
    </>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="RIB" required hint={ribValide(v) ? `✔ ${formatRib(v)}` : '23 caractères : banque (5) · guichet (5) · compte (11) · clé (2).'}>
          <TextInput value={v} onChange={e => { modifie.current = true; setV(e.target.value); setErr(''); }} placeholder="10005 00001 01234567890 12" style={{ fontFamily: 'monospace' }} autoFocus />
        </Field>
        {rib && <Alert type="info">Un RIB déjà utilisé par une offre ne peut plus être modifié.</Alert>}
        {err && <Alert type="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
