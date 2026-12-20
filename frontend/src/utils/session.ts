import type { Session, SupabaseClient } from '@supabase/supabase-js';

export async function verifySession(auth: SupabaseClient['auth'], session: Session) {
  const {data, error} = await auth.getUser(session.access_token);
  if (error) return [401, 403, 404].includes(error.status ?? 0)
    ? {status: 'expired' as const} : {status: 'retry' as const};
  if (!data.user || data.user.id !== session.user.id) return {status: 'retry' as const};
  return {status: 'verified' as const, user: data.user};
}

export async function exchangeAuthLink(
  url: string, resetUrl: string, loginUrl: string,
  exchange: SupabaseClient['auth']['exchangeCodeForSession'],
) {
  const parsed = new URL(url);
  const endpoint = (u: URL) => u.protocol + '//' + u.host + u.pathname.replace(/\/$/, '');
  const recovery = endpoint(parsed) === endpoint(new URL(resetUrl));
  if (!recovery && endpoint(parsed) !== endpoint(new URL(loginUrl))) return null;
  if (parsed.username || parsed.password || parsed.searchParams.getAll('code').length > 1)
    throw new Error('INVALID_LINK');
  const code = parsed.searchParams.get('code');
  if (parsed.searchParams.has('error') || (recovery && !code)) throw new Error('INVALID_LINK');
  if (!code) return null;
  const {data,error} = await exchange(code);
  if (error || !data.session) throw error ?? new Error('INVALID_LINK');
  // Supabase stores the request purpose with this device's PKCE verifier.
  const verifiedRecovery = 'redirectType' in data && data.redirectType === 'PASSWORD_RECOVERY';
  if (recovery !== verifiedRecovery) throw new Error('INVALID_LINK');
  return {user: data.session.user, recovery};
}
