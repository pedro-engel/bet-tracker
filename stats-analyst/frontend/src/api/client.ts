// All API calls go through this single function — never use fetch directly in components
const BASE = import.meta.env.VITE_API_BASE_URL

export async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`)
  return res.json() as Promise<T>
}
