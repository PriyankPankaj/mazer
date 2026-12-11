import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { summarise, queryOrders, paginate, stockLevel, toCsv, change } from "../src/assets/static/js/dashboard/logic.js"
import { validate } from "../src/assets/static/js/dashboard/data.js"

const data = JSON.parse(readFileSync(new URL("../src/assets/static/data/data.json", import.meta.url)))
const month = (revenue, orders, visitors) => ({ channels: { Web: revenue }, orders, visitors })

test("sample data passes validation", () => {
  assert.equal(validate(data), data)
})

test("validation rejects a missing list", () => {
  assert.throws(() => validate({ ...data, orders: undefined }), /orders/)
})

test("summarise compares with the previous period", () => {
  const result = summarise([month(100, 1, 100), month(150, 3, 100)], 1)
  assert.equal(result.current.revenue, 150)
  assert.equal(result.delta.revenue, 50)
  assert.equal(result.current.averageOrder, 50)
  assert.equal(result.current.conversion, 0.03)
})

test("no comparison without a full previous period", () => {
  assert.equal(summarise([month(100, 1, 10)], 1).delta.revenue, null)
  assert.equal(change(5, 0), null)
})

test("orders filter, search and sort", () => {
  const paid = queryOrders(data.orders, { status: "Paid", sortKey: "amount", direction: "asc" })
  assert.ok(paid.every((o) => o.status === "Paid"))
  assert.ok(paid.every((o, i) => i === 0 || paid[i - 1].amount <= o.amount))
  assert.equal(queryOrders(data.orders, { search: " mc-10480 " }).length, 1)
})

test("pagination clamps out-of-range pages", () => {
  assert.deepEqual(paginate([1, 2, 3], 9, 2), { rows: [3], page: 2, pages: 2, total: 3, start: 2 })
  assert.equal(paginate([], 1, 8).pages, 1)
})

test("stock levels", () => {
  assert.deepEqual([0, 24, 25].map(stockLevel), ["out", "low", "ok"])
})

test("CSV escapes quotes and formulas", () => {
  assert.equal(toCsv([{ a: '=1+"2"' }], ["a"]), '"a"\r\n"\'=1+""2"""')
})
