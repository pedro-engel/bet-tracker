// Helpers for building safe OData v4 request paths.
//
// Values interpolated into URLs must never be trusted blindly: a stray single
// quote in a string literal, or a malformed id, can break or manipulate the
// query (the OData analogue of SQL injection). These helpers canonicalise ids,
// escape string literals per the OData spec, and percent-encode query params.

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Returns a validated, lowercased UUID or throws. Guards every id that reaches a URL.
export function assertUuid(id: string): string {
  if (typeof id !== 'string' || !UUID_RE.test(id)) {
    throw new Error(`Invalid id: ${JSON.stringify(id)}`)
  }
  return id.toLowerCase()
}

// Escapes a value for use inside an OData string literal: single quotes are
// doubled per the spec, then the whole literal is wrapped in quotes.
export function odataString(value: string): string {
  return `'${String(value).replace(/'/g, "''")}'`
}

// Builds a key-predicate segment like `Bets('<uuid>')` with a validated id.
// The quoted-string key form is what the existing CAP service calls use.
export function entityKey(entitySet: string, id: string): string {
  return `/${entitySet}(${odataString(assertUuid(id))})`
}

// Serialises a record of OData system query options into an encoded query string.
// Each value is encoded with encodeURIComponent; callers pass already-escaped
// $filter literals via odataString().
export function queryString(options: Record<string, string | number | undefined>): string {
  const parts = Object.entries(options)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
  return parts.length ? `?${parts.join('&')}` : ''
}
