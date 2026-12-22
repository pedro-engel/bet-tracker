// Local-only development authentication.
//
// The CAP backend uses mocked basic-auth in development. We keep the
// credentials in memory only — never in localStorage, the URL, logs, or the
// bundle — so a page reload requires logging in again. This is a dev aid, not
// production auth.

let authHeader: string | null = null
const listeners = new Set<() => void>()

// Returns the current Authorization header value, or null when logged out
export function getAuthHeader(): string | null {
  return authHeader
}

export function isLoggedIn(): boolean {
  return authHeader !== null
}

// Stores basic-auth credentials in memory for subsequent requests
export function login(username: string, password: string): void {
  authHeader = `Basic ${btoa(`${username}:${password}`)}`
  listeners.forEach((l) => l())
}

export function logout(): void {
  authHeader = null
  listeners.forEach((l) => l())
}

// Subscribe to login/logout changes; returns an unsubscribe function
export function onAuthChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
