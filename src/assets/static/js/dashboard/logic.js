// Pure functions: no DOM access, so they can be unit-tested with `npm test`.
const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0)

export const monthRevenue = (month) => sum(Object.values(month.channels), (v) => v)

function totals(months) {
  const revenue = sum(months, monthRevenue)
  const orders = sum(months, (m) => m.orders)
  const visitors = sum(months, (m) => m.visitors)
  return {
    revenue,
    orders,
    averageOrder: orders ? revenue / orders : 0,
    conversion: visitors ? orders / visitors : 0,
  }
}

/** Percentage change, or null when there is nothing to compare against. */
export const change = (current, previous) =>
  previous ? ((current - previous) / previous) * 100 : null

/** Totals for the last `range` months, compared with the `range` months before. */
export function summarise(monthly, range) {
  const months = monthly.slice(-range)
  const before = monthly.slice(-range * 2, -range)
  const current = totals(months)
  const previous = before.length === range ? totals(before) : null
  const delta = Object.fromEntries(
    Object.keys(current).map((key) => [
      key,
      previous ? change(current[key], previous[key]) : null,
    ])
  )
  const channels = {}
  for (const month of months) {
    for (const [name, value] of Object.entries(month.channels)) {
      channels[name] = (channels[name] || 0) + value
    }
  }
  return { months, current, delta, channels }
}

export function queryOrders(orders, { search = "", status = "", sortKey = "date", direction = "desc" } = {}) {
  const term = search.trim().toLowerCase()
  const sign = direction === "asc" ? 1 : -1
  return orders
    .filter((o) => !status || o.status === status)
    .filter(
      (o) =>
        !term ||
        [o.id, o.customer, o.city, o.product].some((f) => f.toLowerCase().includes(term))
    )
    .sort((a, b) => {
      const x = a[sortKey]
      const y = b[sortKey]
      const result = typeof x === "number" ? x - y : String(x).localeCompare(String(y))
      return sign * (result || a.id.localeCompare(b.id))
    })
}

export function paginate(list, page, size) {
  const pages = Math.max(1, Math.ceil(list.length / size))
  const current = Math.min(Math.max(1, page), pages)
  const start = (current - 1) * size
  return { rows: list.slice(start, start + size), page: current, pages, total: list.length, start }
}

export const stockLevel = (stock) =>
  stock === 0 ? "out" : stock < 25 ? "low" : "ok"

export function toCsv(rows, columns) {
  const cell = (value) => {
    let text = String(value)
    // Stop spreadsheets from running a cell as a formula
    if (/^[=+\-@]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
  }
  return [columns, ...rows.map((row) => columns.map((c) => row[c]))]
    .map((line) => line.map(cell).join(","))
    .join("\r\n")
}
