import { escapeHtml as esc } from "./format.js"
import { stockLevel } from "./logic.js"

const $ = (selector) => document.querySelector(selector)

const STATUS_COLOURS = {
  Delivered: "success",
  Shipped: "info",
  Paid: "primary",
  Pending: "warning",
  Refunded: "danger",
}
const badge = (status) =>
  `<span class="badge bg-light-${STATUS_COLOURS[status] || "secondary"}">${esc(status)}</span>`

const empty = (message) => `<p class="text-muted text-center py-4 mb-0">${message}</p>`

export function renderKpis({ current, delta }, range, format) {
  const cards = [
    ["revenue", "Revenue", "currency-rupee", format.compact],
    ["orders", "Orders", "bag-check", format.number],
    ["averageOrder", "Average order value", "receipt", format.money],
    ["conversion", "Conversion rate", "funnel", format.percent],
  ]
  $("#kpis").innerHTML = cards
    .map(([key, label, icon, show]) => {
      const d = delta[key]
      const trend =
        d === null
          ? '<small class="text-muted">No earlier period to compare</small>'
          : `<small class="${d >= 0 ? "text-success" : "text-danger"}"><i class="bi bi-arrow-${d >= 0 ? "up" : "down"}-right"></i> ${Math.abs(d).toFixed(1)}%</small> <small class="text-muted">vs previous ${range} months</small>`
      return `<div class="col-12 col-sm-6 col-xxl-3"><div class="card"><div class="card-body">
        <div class="d-flex justify-content-between align-items-start">
          <h6 class="text-muted">${label}</h6><span class="kpi-icon"><i class="bi bi-${icon}"></i></span>
        </div>
        <p class="kpi-value font-extrabold mb-1">${esc(show(current[key]))}</p>${trend}
      </div></div></div>`
    })
    .join("")
}

export function renderOrders(view, sort, format) {
  $("#order-rows").innerHTML = view.rows.length
    ? view.rows
        .map(
          (o) => `<tr>
      <td data-label="Order" class="font-bold num">${esc(o.id)}</td>
      <td data-label="Date" class="num">${esc(format.date(o.date))}</td>
      <td data-label="Customer"><span>${esc(o.customer)}<br><small class="text-muted">${esc(o.city)}</small></span></td>
      <td data-label="Product">${esc(o.product)}</td>
      <td data-label="Amount" class="num">${esc(format.money(o.amount))}</td>
      <td data-label="Status">${badge(o.status)}</td>
      <td><button type="button" class="btn btn-sm btn-outline-primary ms-auto" data-order="${esc(o.id)}" aria-label="View order ${esc(o.id)}">View</button></td>
    </tr>`
        )
        .join("")
    : `<tr><td colspan="7">${empty("No orders match these filters.")}</td></tr>`

  $("#order-count").textContent = view.total
    ? `Showing ${view.start + 1}–${view.start + view.rows.length} of ${view.total} orders`
    : "0 orders"

  const item = (page, label, { disabled = false, active = false } = {}) =>
    `<li class="page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}">
       <button type="button" class="page-link" data-page="${page}" ${disabled ? "disabled" : ""} ${active ? 'aria-current="page"' : ""}>${label}</button></li>`
  $("#order-pages").innerHTML =
    view.pages < 2
      ? ""
      : item(view.page - 1, "‹", { disabled: view.page === 1 }) +
        Array.from({ length: view.pages }, (_, i) => item(i + 1, i + 1, { active: view.page === i + 1 })).join("") +
        item(view.page + 1, "›", { disabled: view.page === view.pages })

  document.querySelectorAll("th[data-key]").forEach((th) => {
    const active = th.dataset.key === sort.sortKey
    th.setAttribute("aria-sort", active ? (sort.direction === "asc" ? "ascending" : "descending") : "none")
    th.querySelector("i").className = `bi bi-${active ? (sort.direction === "asc" ? "sort-up" : "sort-down") : "arrow-down-up"}`
  })
}

export function renderOrderDetail(order, format) {
  $("#order-modal-title").textContent = `Order ${order.id}`
  const fields = [
    ["Customer", order.customer],
    ["City", order.city],
    ["Date", format.date(order.date)],
    ["Channel", order.channel],
    ["Product", order.product],
    ["Quantity", order.quantity],
    ["Amount", format.money(order.amount)],
  ]
  $("#order-modal-body").innerHTML =
    fields.map(([k, v]) => `<dt class="col-4">${k}</dt><dd class="col-8">${esc(v)}</dd>`).join("") +
    `<dt class="col-4">Status</dt><dd class="col-8">${badge(order.status)}</dd>`
}

export function renderProducts(products, format) {
  const sorted = [...products].sort((a, b) => b.unitsSold - a.unitsSold)
  const top = sorted[0]?.unitsSold || 1
  const stock = { out: ["danger", () => "Out of stock"], low: ["warning", (n) => `Low: ${n} left`], ok: ["success", (n) => `${n} in stock`] }
  $("#product-list").innerHTML = sorted.length
    ? sorted
        .map((p) => {
          const [colour, label] = stock[stockLevel(p.stock)]
          return `<div class="mb-3">
        <div class="d-flex justify-content-between gap-3">
          <div><strong>${esc(p.name)}</strong> <small class="text-muted">${esc(p.category)} · ${esc(format.money(p.price))}</small></div>
          <span class="badge bg-light-${colour} align-self-start">${label(esc(p.stock))}</span>
        </div>
        <div class="progress mt-2" role="progressbar" aria-label="${esc(p.name)} units sold" aria-valuenow="${esc(p.unitsSold)}" aria-valuemin="0" aria-valuemax="${esc(top)}">
          <div class="progress-bar" style="width:${Math.round((p.unitsSold / top) * 100)}%"></div>
        </div>
        <small class="text-muted">${esc(format.number(p.unitsSold))} sold</small>
      </div>`
        })
        .join("")
    : empty("No products yet.")
}

export function renderProfile({ user, activity }, format) {
  $("#user-name").textContent = user.name
  $("#user-role").textContent = user.role
  $("#user-avatar").src = user.avatar
  $("#user-avatar").alt = user.name
  const icons = { order: "bag", stock: "box-seam", refund: "arrow-counterclockwise" }
  $("#activity-list").innerHTML = activity.length
    ? activity
        .map(
          (a) => `<li class="list-group-item d-flex gap-3 px-0 bg-transparent">
        <i class="bi bi-${icons[a.type] || "info-circle"} text-primary"></i>
        <div>${esc(a.text)}<br><small class="text-muted">${esc(format.dateTime(a.time))}</small></div></li>`
        )
        .join("")
    : `<li class="list-group-item bg-transparent">${empty("Nothing has happened yet.")}</li>`
}
