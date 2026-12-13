/** Decode only for routing hints; API authorization remains server-owned. */
interface JwtPayload {
  exp?: number;
  role?: string;
  Role?: string;
  [key: string]: unknown;
}

function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padding = '='.repeat((4 - (normalized.length % 4)) % 4);
    const decoded = atob(`${normalized}${padding}`);
    return JSON.parse(decoded) as JwtPayload;
  } catch {
    return null;
  }
}

export function getTokenState(token: string | undefined) {
  if (!token || token === 'undefined' || token === 'null') {
    return { authenticated: false, role: null as string | null };
  }

  const payload = decodeJwtPayload(token);
  if (!payload) {
    return { authenticated: false, role: null as string | null };
  }

  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) {
    return { authenticated: false, role: null as string | null };
  }

  const roleClaim =
    payload.role ??
    payload.Role ??
    payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

  return {
    authenticated: true,
    role: typeof roleClaim === 'string' ? roleClaim : null,
  };
}

