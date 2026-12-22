// Reads a scalar column from a raw DB row by name, case-insensitively.
//
// Why: SQLite preserves the CSN element casing (e.g. `user_ID`,
// `currentCapital`), but PostgreSQL folds unquoted identifiers to lower case
// (`user_id`, `currentcapital`). Custom repository reads of flattened columns
// must tolerate both so the same code runs on either database.
export function readField<T = unknown>(row: Record<string, any> | null | undefined, name: string): T | undefined {
  if (!row) return undefined;
  if (name in row) return row[name];
  const lower = name.toLowerCase();
  if (lower in row) return row[lower];
  // Fall back to a scan for any other casing variant
  for (const key of Object.keys(row)) {
    if (key.toLowerCase() === lower) return row[key];
  }
  return undefined;
}

// Rewrites a raw DB row's keys to the given CSN element names, matching
// case-insensitively. Keys not in `names` are preserved as-is. Nested arrays
// (e.g. expanded selections) can be normalised by passing a `nested` map.
export function normalizeRow(
  row: Record<string, any> | null | undefined,
  names: string[],
  nested: Record<string, string[]> = {},
): any {
  if (!row) return row;
  const out: Record<string, any> = { ...row };
  for (const name of names) {
    const value = readField(row, name);
    if (value !== undefined) out[name] = value;
  }
  for (const [key, childNames] of Object.entries(nested)) {
    const arr = readField<any[]>(row, key);
    if (Array.isArray(arr)) out[key] = arr.map((child) => normalizeRow(child, childNames));
  }
  return out;
}

