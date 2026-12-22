export const sessionKey = 'hospital-rx-session';
export const tokenKey = 'hospital-rx-token';
export const idleMs = 30 * 60 * 1000;

export function readSession(token) {
  try {
    const session = JSON.parse(localStorage.getItem(sessionKey));
    if (!session || typeof session.token !== 'string' || typeof session.id !== 'string'
        || !Number.isFinite(session.lastActivityAt) || !Number.isFinite(session.serverActivityAt) || !Number.isFinite(session.expiresAt)) return null;
    if (token && session.token !== token) return null;
    return session;
  } catch { return null; }
}

export function writeSession(session) {
  try { localStorage.setItem(sessionKey, JSON.stringify(session)); } catch { /* په حافظه کې ناسته بیا هم کار کوي. */ }
}

export function rememberSession(token, details, fresh = false) {
  const previous = readSession();
  const id = details?.id || token;
  let lastActivityAt = Date.parse(details?.lastActivityAt);
  if (!Number.isFinite(lastActivityAt)) lastActivityAt = Date.now();
  let expiresAt = Date.parse(details?.expiresAt);
  if (!Number.isFinite(expiresAt)) expiresAt = lastActivityAt + idleMs;
  const session = { id, token, serverActivityAt: lastActivityAt, lastActivityAt, expiresAt };
  if (!fresh && previous?.id === id) session.lastActivityAt = Math.max(lastActivityAt, previous.lastActivityAt);
  writeSession(session);
  try { localStorage.setItem(tokenKey, token); } catch { /* ذخیره اختیاري ده. */ }
  return session;
}
