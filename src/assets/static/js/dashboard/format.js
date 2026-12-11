const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }

// Every value from the data source goes through this before reaching innerHTML
export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c])

export function createFormatters({ locale = "en-US", currency = "USD" } = {}) {
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 })
  const compact = new Intl.NumberFormat(locale, { style: "currency", currency, notation: "compact", maximumFractionDigits: 2 })
  const number = new Intl.NumberFormat(locale)
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" })
  const dateTime = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
  const month = new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit" })
  return {
    money: (v) => money.format(v),
    compact: (v) => compact.format(v),
    number: (v) => number.format(v),
    percent: (v) => `${(v * 100).toFixed(2)}%`,
    date: (v) => date.format(new Date(`${v}T00:00:00`)),
    dateTime: (v) => dateTime.format(new Date(v)),
    month: (v) => month.format(new Date(`${v}-01T00:00:00`)),
  }
}
