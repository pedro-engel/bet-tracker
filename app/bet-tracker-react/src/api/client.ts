const BASE = '/odata/v4/bet-tracker'

// Fetch wrapper with JSON headers and OData error parsing
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T | null> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    },
  })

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
