/* global ApexCharts */
import { monthRevenue } from "./logic.js"

let revenueChart
let channelChart

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

function theme() {
  const dark = document.documentElement.getAttribute("data-bs-theme") === "dark"
  return { mode: dark ? "dark" : "light", primary: css("--bs-primary"), border: css("--bs-border-color") }
}

export function renderCharts(summary, format) {
  const { mode, primary, border } = theme()
  const revenue = {
    chart: { type: "bar", height: 320, toolbar: { show: false }, background: "transparent" },
    theme: { mode },
    colors: [primary],
    dataLabels: { enabled: false },
    grid: { borderColor: border },
    plotOptions: { bar: { borderRadius: 4, columnWidth: "60%" } },
    series: [{ name: "Revenue", data: summary.months.map(monthRevenue) }],
    xaxis: { categories: summary.months.map((m) => format.month(m.month)) },
    yaxis: { labels: { formatter: format.compact } },
    tooltip: { y: { formatter: format.money } },
  }
  const channels = {
    chart: { type: "donut", height: 320, background: "transparent" },
    theme: { mode },
    colors: [primary, "#f59e0b", "#6366f1", "#ec4899"],
    stroke: { width: 0 },
    labels: Object.keys(summary.channels),
    series: Object.values(summary.channels),
    legend: { position: "bottom" },
    tooltip: { y: { formatter: format.money } },
    noData: { text: "No sales in this period" },
  }

  if (!revenueChart) {
    revenueChart = new ApexCharts(document.querySelector("#chart-revenue"), revenue)
    channelChart = new ApexCharts(document.querySelector("#chart-channels"), channels)
    revenueChart.render()
    channelChart.render()
  } else {
    revenueChart.updateOptions(revenue)
    channelChart.updateOptions(channels)
  }
}
