// Firefly III iOS Widget for Scriptable
// Configure these values before running.

const fireflyBaseUrl = "https://your-firefly.example.com"
const personalAccessToken = "YOUR_FIREFLY_PERSONAL_ACCESS_TOKEN"
const currencySymbol = "$"
const locale = "en-US"
const refreshMinutes = 360
const failedRefreshMinutes = 30
const cacheNamespace = "firefly-iii-ios-widget"

// Theme mode: "system", "dark", or "light"
const themeMode = "system"

function isDarkMode() {
  if (themeMode === "dark") return true
  if (themeMode === "light") return false
  return Device.isUsingDarkAppearance()
}

function currentPalette() {
  if (isDarkMode()) {
    return {
      backgroundTop: "#111113",
      backgroundBottom: "#1C1C1E",
      primaryText: "#F5F5F7",
      secondaryText: "#A1A1A6",
      tertiaryText: "#6E6E73",
      separator: "#2C2C2E",
      positive: "#30D158",
      negative: "#FF453A",
      accent: "#0A84FF",
      warning: "#FF9F0A",
      neutralFill: "#2C2C2E"
    }
  }

  return {
    backgroundTop: "#F5F5F7",
    backgroundBottom: "#FFFFFF",
    primaryText: "#1D1D1F",
    secondaryText: "#6E6E73",
    tertiaryText: "#8E8E93",
    separator: "#D1D1D6",
    positive: "#248A3D",
    negative: "#D70015",
    accent: "#007AFF",
    warning: "#C93400",
    neutralFill: "#E5E5EA"
  }
}

const palette = currentPalette()

function makeWidget() {
  const widget = new ListWidget()
  const gradient = new LinearGradient()
  gradient.locations = [0, 1]
  gradient.colors = [new Color(palette.backgroundTop), new Color(palette.backgroundBottom)]
  widget.backgroundGradient = gradient
  widget.setPadding(18, 18, 16, 18)
  return widget
}

function text(widgetOrStack, value, size, weight = "regular", color = palette.primaryText) {
  const label = widgetOrStack.addText(String(value))
  if (weight === "bold") label.font = Font.boldSystemFont(size)
  else if (weight === "medium") label.font = Font.mediumSystemFont(size)
  else label.font = Font.systemFont(size)
  label.textColor = new Color(color)
  label.lineLimit = 1
  label.minimumScaleFactor = 0.75
  return label
}

function row(widget, left, right, rightColor = palette.primaryText) {
  const stack = widget.addStack()
  stack.layoutHorizontally()
  stack.centerAlignContent()
  text(stack, left, 13, "regular", palette.secondaryText)
  stack.addSpacer()
  text(stack, right, 13, "medium", rightColor)
  return stack
}

function divider(widget) {
  widget.addSpacer(8)
  const line = widget.addStack()
  line.size = new Size(0, 1)
  line.backgroundColor = new Color(palette.separator)
  widget.addSpacer(8)
}

function pad2(n) {
  return String(n).padStart(2, "0")
}

function isoDate(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function addDays(d, days) {
  const next = new Date(d)
  next.setDate(next.getDate() + days)
  return next
}

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function endOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0)
}

function startOfYear(d) {
  return new Date(d.getFullYear(), 0, 1)
}

function endOfYear(d) {
  return new Date(d.getFullYear(), 11, 31)
}

function amountNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function money(value, signed = true) {
  const n = amountNumber(value)
  const abs = Math.abs(n)
  const prefix = signed && n < 0 ? "-" : ""
  return `${prefix}${currencySymbol}${abs.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function compactMoney(value) {
  const n = amountNumber(value)
  const abs = Math.abs(n)
  const prefix = n < 0 ? "-" : ""
  if (abs >= 1000000) return `${prefix}${currencySymbol}${(abs / 1000000).toFixed(1)}M`
  if (abs >= 10000) return `${prefix}${currencySymbol}${(abs / 1000).toFixed(1)}K`
  return money(n)
}

function monthLabel(d) {
  const f = new DateFormatter()
  f.dateFormat = "MMM yyyy"
  return f.string(d)
}

function dayLabel(d) {
  const f = new DateFormatter()
  f.dateFormat = "MMM d"
  return f.string(d)
}

function yearLabel(d) {
  const f = new DateFormatter()
  f.dateFormat = "yyyy"
  return f.string(d)
}

function cacheKey(name) {
  return `${cacheNamespace}.${name}`
}

async function fireflyGet(path) {
  const req = new Request(`${fireflyBaseUrl}${path}`)
  req.headers = {
    "Authorization": `Bearer ${personalAccessToken}`,
    "Accept": "application/vnd.api+json"
  }
  return await req.loadJSON()
}

async function loadWithCache(name, loader) {
  const key = cacheKey(name)
  const now = new Date()
  let cache = null
  if (Keychain.contains(key)) {
    try { cache = JSON.parse(Keychain.get(key)) } catch (_) {}
  }
  try {
    const data = await loader()
    Keychain.set(key, JSON.stringify({ timestamp: now.toISOString(), data }))
    return { data, failed: false, lastSuccess: now }
  } catch (error) {
    if (!cache) throw error
    return { data: cache.data, failed: true, lastSuccess: new Date(cache.timestamp || Date.now()) }
  }
}

async function transactionsBetween(start, end) {
  const encodedStart = encodeURIComponent(isoDate(start))
  const encodedEnd = encodeURIComponent(isoDate(end))
  return await fireflyGet(`/api/v1/transactions?start=${encodedStart}&end=${encodedEnd}&limit=500`)
}

async function accounts() {
  return await fireflyGet(`/api/v1/accounts?limit=500`)
}

function splitsFromGroups(groups) {
  const output = []
  for (const group of groups || []) {
    const attrs = group.attributes || {}
    const splits = attrs.transactions || []
    for (const split of splits) {
      output.push({ group, split })
    }
  }
  return output
}

function signedAmount(split) {
  const amount = amountNumber(split.amount)
  if (split.type === "withdrawal") return -amount
  if (split.type === "deposit") return amount
  return amount
}

function totals(groups) {
  let income = 0
  let expense = 0
  let transfer = 0
  for (const item of splitsFromGroups(groups)) {
    const split = item.split
    const amount = amountNumber(split.amount)
    if (split.type === "deposit") income += amount
    else if (split.type === "withdrawal") expense += amount
    else if (split.type === "transfer") transfer += amount
  }
  return { income, expense, transfer, balance: income - expense }
}

function categoryTotals(groups) {
  const map = {}
  for (const item of splitsFromGroups(groups)) {
    const split = item.split
    if (split.type === "transfer") continue
    const name = split.category_name || "Uncategorized"
    if (!map[name]) map[name] = { name, income: 0, expense: 0, count: 0, net: 0 }
    const signed = signedAmount(split)
    if (signed < 0) map[name].expense += Math.abs(signed)
    else map[name].income += signed
    map[name].net += signed
    map[name].count += 1
  }
  return Object.values(map)
}

function uncategorizedSplits(groups) {
  return splitsFromGroups(groups).filter(item => item.split.type !== "transfer" && !(item.split.category_name || item.split.category))
}

function footer(widget, state) {
  widget.addSpacer()
  const f = new DateFormatter()
  f.useNoDateStyle()
  f.useShortTimeStyle()
  const label = state.failed ? `Offline data from ${f.string(state.lastSuccess)}` : `Updated ${f.string(state.lastSuccess)}`
  text(widget, label, 10, "regular", palette.tertiaryText)
  widget.refreshAfterDate = new Date(Date.now() + (state.failed ? failedRefreshMinutes : refreshMinutes) * 60 * 1000)
}

function renderError(message) {
  const widget = makeWidget()
  text(widget, "Firefly III", 12, "medium", palette.secondaryText)
  widget.addSpacer(8)
  text(widget, "Unavailable", 22, "bold")
  widget.addSpacer(4)
  text(widget, message, 11, "regular", palette.tertiaryText)
  return widget
}

async function finish(widget) {
  if (config.runsInWidget) Script.setWidget(widget)
  else await widget.presentMedium()
  Script.complete()
}

const widgetName = "cashflow-trend"
async function main() {
  const now = new Date()
  const thisMonthStart = startOfMonth(now)
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthStart = startOfMonth(lastMonthDate)
  const lastMonthEnd = endOfMonth(lastMonthDate)
  const state = await loadWithCache(widgetName, async () => {
    const current = await transactionsBetween(thisMonthStart, endOfMonth(now))
    const previous = await transactionsBetween(lastMonthStart, lastMonthEnd)
    return { current, previous }
  })
  const current = totals(state.data.current.data)
  const previous = totals(state.data.previous.data)
  const delta = current.expense - previous.expense
  const widget = makeWidget()
  text(widget, "Cashflow Trend", 12, "medium", palette.secondaryText)
  widget.addSpacer(6)
  text(widget, money(current.balance), 28, "bold", current.balance >= 0 ? palette.positive : palette.negative)
  text(widget, monthLabel(now), 11, "regular", palette.tertiaryText)
  divider(widget)
  row(widget, "This month spent", money(-current.expense), palette.negative)
  row(widget, "Last month spent", money(-previous.expense), palette.secondaryText)
  row(widget, "Spending delta", money(-delta), delta <= 0 ? palette.positive : palette.negative)
  footer(widget, state)
  await finish(widget)
}
await main()
