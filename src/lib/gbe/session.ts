'use client';

// ============================================================
// FICHIER  : src/lib/gbe/session.ts
// RÔLE     : Garde d'accès des pages connectées : vérifie le
//            jeton et le rôle (même logique que les pages
//            existantes), expose le contexte utilisateur et
//            les permissions issues de ses mandats.
// ============================================================

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAccessToken, getUserContext, saveUserContext } from '@/lib/authService';
import { api } from '@/lib/api';
import { APP_ROUTES, COMPTE_ENDPOINTS, ROLE_ROUTES, isOrdonnateurRole } from '@/constants/auth';
import type { BackendUserContext, UserContext } from '@/types/auth';

export type Espace = 'ORDONNATEUR' | 'CONTROLEUR_FINANCIER' | 'FOURNISSEUR' | 'COMPTABLE_MATIERE' | 'COMPTABLE' | 'ADMIN';

function roleAutorise(role: string, espace: Espace): boolean {
  if (espace === 'ORDONNATEUR') return isOrdonnateurRole(role);
  if (espace === 'ADMIN') return role === 'ADMIN';
  return role === espace;
}

export interface Session {
  ctx:       UserContext;
  nom:       string;
  /** Libellé lisible du rôle (ex. « Ordonnateur Principal ») */
  roleLabel: string;
  /** Vrai si l'un des mandats actifs porte la permission */
  peut:      (permission: string) => boolean;
}

export function libelleRole(role: string): string {
  const map: Record<string, string> = {
    CONTROLEUR_FINANCIER: 'Contrôleur Financier',
    COMPTABLE_MATIERE:    'Comptable matières',
    FOURNISSEUR:          'Fournisseur',
  };
  return map[role] ?? role.split('_').map(w => w[0] + w.slice(1).toLowerCase()).join(' ');
}

function construireSession(ctx: UserContext): Session {
  const mandats = (ctx.mandats ?? []).filter(m => m.actif !== false);
  const perms = new Set(mandats.flatMap(m => m.permissions ?? []));
  // Si le contexte ne porte aucune permission (ancien format), on
  // laisse le serveur trancher : il renverra 403 si besoin.
  const peut = (p: string) => perms.size === 0 || perms.has(p);
  return { ctx, nom: `${ctx.firstName} ${ctx.lastName}`.trim(), roleLabel: libelleRole(ctx.role), peut };
}

/** Profil et mandats relus en base, au plus une fois par minute et par compte. */
let relecture: { compte: string; le: number; profil: Promise<BackendUserContext> } | null = null;
async function relireProfil(local: UserContext): Promise<UserContext | null> {
  if (!relecture || relecture.compte !== local.id || Date.now() - relecture.le > 60_000) {
    relecture = { compte: local.id, le: Date.now(), profil: api.get<BackendUserContext>(COMPTE_ENDPOINTS.MOI) };
  }
  try {
    const p = await relecture.profil;
    if (!p?.userId || p.userId !== local.id || getUserContext()?.id !== local.id) return null; // déconnexion ou autre compte entre-temps
    const neuf: UserContext = { id: p.userId, firstName: p.firstName, lastName: p.lastName, email: p.email, role: p.role, mandats: p.mandats ?? [] };
    if (JSON.stringify(neuf) === JSON.stringify(local)) return null;
    saveUserContext(neuf);
    return neuf;
  } catch { return null; /* le contexte local reste utilisable */ }
}

/**
 * Protège une page : redirige vers /login sans jeton, vers
 * l'espace de l'utilisateur si son rôle ne correspond pas.
 * Retourne null tant que la vérification n'est pas faite.
 */
export function useSession(espace: Espace): Session | null {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    const ctx = getUserContext();
    if (!token || !ctx) { router.replace(APP_ROUTES.LOGIN); return; }
    if (!roleAutorise(ctx.role, espace)) {
      router.replace(ROLE_ROUTES[ctx.role] ?? APP_ROUTES.DASHBOARD);
      return;
    }
    let vivant = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique du stockage local au montage
    setSession(construireSession(ctx));
    relireProfil(ctx).then(neuf => {
      if (!vivant || !neuf) return;
      if (!roleAutorise(neuf.role, espace)) { router.replace(ROLE_ROUTES[neuf.role] ?? APP_ROUTES.DASHBOARD); return; }
      setSession(construireSession(neuf));
    });
    return () => { vivant = false; };
  }, [router, espace]);

  return session;
}

/** Mandats actifs de l'utilisateur (périmètre section / programme) */
export function mandatsActifs(ctx: UserContext) {
  return (ctx.mandats ?? []).filter(m => m.actif !== false);
}
