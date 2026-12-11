// Controller: holds the state, listens for events and calls the renderers.
import { loadDashboard } from "./data.js"
import { createFormatters } from "./format.js"
import { summarise, queryOrders, paginate, toCsv } from "./logic.js"
import { renderCharts } from "./charts.js"
import { renderKpis, renderOrders, renderOrderDetail, renderProducts, renderProfile } from "./render.js"

const PAGE_SIZE = 8
const root = document.querySelector("#dashboard")
const $ = (selector) => root.querySelector(selector)

const state = {
  data: null,
  format: null,
  summary: null,
  range: 6,
  query: { search: "", status: "", sortKey: "date", direction: "desc" },
  page: 1,
}

function showSummary() {
  state.summary = summarise(state.data.monthly, state.range)
  renderKpis(state.summary, state.range, state.format)
  renderCharts(state.summary, state.format)
}

function showOrders() {
  const view = paginate(queryOrders(state.data.orders, state.query), state.page, PAGE_SIZE)
  state.page = view.page
  renderOrders(view, state.query, state.format)
}

function fillStatusFilter() {
  const select = $("#order-status")
  const statuses = [...new Set(state.data.orders.map((o) => o.status))].sort()
  select.replaceChildren(new Option("All statuses", ""), ...statuses.map((s) => new Option(s, s)))
  // Keep the chosen filter across a refresh, if it still exists
  state.query.status = statuses.includes(state.query.status) ? state.query.status : ""
  select.value = state.query.status
}

async function load() {
  const refresh = $("#refresh")
  refresh.disabled = true
  $("#content").setAttribute("aria-busy", "true")
  $("#load-error").classList.add("d-none")
  try {
    state.data = await loadDashboard(root.dataset.source)
    state.format = createFormatters(state.data.meta)
    $("#content").classList.remove("d-none")
    showSummary()
    fillStatusFilter()
    showOrders()
    renderProducts(state.data.products, state.format)
    renderProfile(state.data, state.format)
    $("#updated-at").textContent =
      `${state.data.meta.store} · data as of ${state.format.dateTime(state.data.meta.updatedAt)}`
  } catch (error) {
    console.error(error)
    const reason = error.name === "AbortError" ? "The request timed out" : error.message
    $("#load-error-text").textContent = state.data
      ? `Could not refresh: ${reason}. You are seeing the last loaded data.`
      : `Could not load the dashboard: ${reason}.`
    $("#load-error").classList.remove("d-none")
    if (!state.data) {
      $("#content").classList.add("d-none")
      $("#updated-at").textContent = "No data loaded"
    }
  } finally {
    refresh.disabled = false
    $("#content").setAttribute("aria-busy", "false")
  }
}

function updateQuery(changes) {
  if (!state.data) return
  Object.assign(state.query, changes)
  state.page = 1
  showOrders()
}

function exportCsv() {
  if (!state.data) return
  const columns = ["id", "date", "customer", "city", "channel", "product", "quantity", "amount", "status"]
  const csv = toCsv(queryOrders(state.data.orders, state.query), columns)
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }))
  link.download = "orders.csv"
  link.click()
  URL.revokeObjectURL(link.href)
}

$("#refresh").addEventListener("click", load)
$("#retry").addEventListener("click", load)
$("#export-csv").addEventListener("click", exportCsv)
$("#order-search").addEventListener("input", (e) => updateQuery({ search: e.target.value }))
$("#order-status").addEventListener("change", (e) => updateQuery({ status: e.target.value }))

root.addEventListener("change", (e) => {
  if (e.target.name !== "range") return
  state.range = Number(e.target.value)
  if (state.data) showSummary()
})

root.addEventListener("click", (e) => {
  if (!state.data) return
  const sortButton = e.target.closest("[data-sort]")
  const pageButton = e.target.closest("[data-page]")
  const viewButton = e.target.closest("[data-order]")
  if (sortButton) {
    const sortKey = sortButton.dataset.sort
    const direction = state.query.sortKey === sortKey && state.query.direction === "asc" ? "desc" : "asc"
    updateQuery({ sortKey, direction })
  } else if (pageButton) {
    state.page = Number(pageButton.dataset.page)
    showOrders()
  } else if (viewButton) {
    const order = state.data.orders.find((o) => o.id === viewButton.dataset.order)
    renderOrderDetail(order, state.format)
    window.bootstrap.Modal.getOrCreateInstance($("#order-modal")).show()
  }
})

// Redraw charts when the light/dark switch changes
new MutationObserver(() => state.data && renderCharts(state.summary, state.format)).observe(
  document.documentElement,
  { attributes: true, attributeFilter: ["data-bs-theme"] }
)

// Sidebar section links scroll within this page instead of reloading it
document.querySelectorAll('.sidebar-link[href^="index.html#"]').forEach((link) =>
  link.addEventListener("click", (e) => {
    e.preventDefault()
    if (window.innerWidth < 1200) document.querySelector(".sidebar-hide")?.click()
    const hash = link.hash
    history.replaceState(null, "", hash)
    document.querySelector(hash)?.scrollIntoView({ behavior: "smooth" })
  })
)

// The sections only reach full height once data is in, so jump to the hash again
load().then(() => location.hash && document.getElementById(location.hash.slice(1))?.scrollIntoView())
