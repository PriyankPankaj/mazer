// Data layer: the only file that knows where the data comes from.
// To use a real API, change data-source on #dashboard in index.html.
const REQUIRED_ARRAYS = ["monthly", "orders", "products", "activity"]

export function validate(data) {
  if (!data || typeof data !== "object") throw new Error("Response is not a JSON object")
  for (const key of REQUIRED_ARRAYS) {
    if (!Array.isArray(data[key])) throw new Error(`"${key}" is missing or not a list`)
  }
  if (!data.meta || !data.user) throw new Error('"meta" or "user" is missing')
  return data
}

export async function loadDashboard(url, { timeout = 8000 } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, { signal: controller.signal, cache: "no-store" })
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`)
    return validate(await response.json())
  } finally {
    clearTimeout(timer)
  }
}
