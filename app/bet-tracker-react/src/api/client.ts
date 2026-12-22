import { getAuthHeader, logout } from './auth'

const BASE = '/odata/v4/bet-tracker'

// Thrown on a 401 so callers (and the UI) can prompt for login
export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized')
    this.name = 'UnauthorizedError'
  }
}

// Fetch wrapper with JSON headers, local auth, and OData error parsing
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T | null> {
  const authHeader = getAuthHeader()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(authHeader ? { Authorization: authHeader } : {}),
      ...options.headers,
    },
  })

  if (res.status === 401) {
    // Credentials missing or wrong — drop them so the app re-prompts
    logout()
    throw new UnauthorizedError()
  }

  if (res.status === 204 || res.headers.get('content-length') === '0') {
    return null
  }

  if (!res.ok) {
    let message = `HTTP ${res.status}`
    try {
      const body = await res.json()
      message = body?.error?.message ?? body?.message ?? message
    } catch {
      // ignore parse errors
    }
    throw new Error(message)
  }

  return res.json() as Promise<T>
}
