import { Account } from '../types';

export async function hashPasswordOnServer(password: string): Promise<string> {
  const response = await fetch('/api/auth/hash-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = await response.json();
  if (!response.ok || !data.success || typeof data.hash !== 'string') {
    throw new Error(data.error || 'මුරපදය ආරක්ෂිතව සැකසීමේ දෝෂයක් ඇති විය.');
  }
  return data.hash;
}

export async function verifyPasswordOnServer(password: string, hash: string): Promise<boolean> {
  const response = await fetch('/api/auth/verify-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password, hash }),
  });
  if (!response.ok) return false;
  const data = await response.json();
  return Boolean(data.success && data.valid);
}

export async function authenticateAccount(
  accounts: Account[],
  username: string,
  password: string
): Promise<Account | null> {
  const normalizedUsername = username.trim().toLowerCase();
  if (!normalizedUsername || !password) return null;

  const candidate = accounts.find(
    (acc) => acc.username.trim().toLowerCase() === normalizedUsername
  );
  if (!candidate) return null;

  const valid = await verifyPasswordOnServer(password, candidate.passwordHash);
  return valid ? candidate : null;
}
