const BASE = '/odata/v4/bet-tracker'

// Maps raw server error messages to user-friendly ones
function friendlyMessage(raw: string): string {
  if (/UNIQUE constraint failed/i.test(raw)) {
    // Extract table/entity name: "bettracker_Bookmakers.name" → "Bookmaker"
    const match = raw.match(/bettracker_(\w+?)\./i)
    const entity = match
      ? match[1].replace(/s$/, '') // strip trailing 's': Bookmakers → Bookmaker
      : 'item'
    return `A ${entity} with this name already exists.`
  }
  return raw
}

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
      const raw = body?.error?.message ?? body?.message ?? message
      message = friendlyMessage(raw)
    } catch {
      // ignore parse errors
    }
    throw new Error(message)
  }

  return res.json() as Promise<T>
}
