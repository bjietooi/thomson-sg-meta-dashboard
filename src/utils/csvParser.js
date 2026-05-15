import Papa from 'papaparse'

// ─── Column indices for campaign metadata ───────────────────────────────────
const COL = {
  PLATFORM: 0,
  CAMPAIGN: 1,
  AUDIENCE: 2,
  FOCUS: 3,
  BUDGET: 4,
  DURATION: 5,
  CTA: 6,
  STRATEGY: 7,
  OPT_GOAL: 8,
  GOAL_MEASUREMENTS: 9,
  CREATIVE_DIR: 10,
  // cols 11-13: creative preview / links area
  // col 12: WEEK INDICATOR (W1, W2...) for standard performance rows
  // col 13: Ad set name
  // col 14: Date
  // col 15: Total Spend
  // col 16: CTR (or CPC if no CTR campaign)
  // col 17: CPC
  // col 18: Leads / Link Clicks
  // col 19: Optimisation Notes
  // col 21: Verdict
  // col 22: Bernie's Comments
}

// ─── String helpers ──────────────────────────────────────────────────────────
function clean(val) {
  return String(val ?? '').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()
}

function isEmpty(val) {
  return !clean(val)
}

function isUrl(val) {
  const s = clean(val)
  return s.startsWith('http://') || s.startsWith('https://')
}

function isEmptyRow(row) {
  return row.every(cell => isEmpty(cell))
}

// Skip rows that are purely decorative / status markers
function isJunkRow(row) {
  const filled = row.map(clean).filter(Boolean)
  if (filled.length === 0) return true
  if (filled.length === 1) {
    const v = filled[0].toLowerCase()
    if (/^(completed|please stop|set up ads|stop campaign)/i.test(v)) return true
  }
  return false
}

// ─── Numeric parsers ─────────────────────────────────────────────────────────
function parseSpend(val) {
  if (!val) return null
  // "$129.79" → 129.79  |  "SGD 1200" → null (budget, not spend)
  const s = String(val).replace(/[$,\s]/g, '').replace(/SGD/i, '')
  const n = parseFloat(s)
  // Reject unreasonably large values that are likely budget entries
  return isNaN(n) || n > 50000 ? null : n
}

function parseCTR(val) {
  if (!val) return null
  const s = clean(val)
  const pct = s.match(/([\d.]+)\s*%/)
  if (pct) return parseFloat(pct[1])
  // Plain decimal < 100 with no $ can be a CTR
  if (!s.includes('$') && !s.includes('per') && !s.includes('lead')) {
    const n = parseFloat(s)
    if (!isNaN(n) && n > 0 && n < 100) return n
  }
  return null
}

function parseCPC(val) {
  if (!val) return null
  const s = clean(val)
    .replace(/[$\s]/g, '')
    .replace(/,(\d{2})\b/, '.$1') // handle European "0,22" → "0.22"
    .replace(/,/g, '')
  const n = parseFloat(s)
  return isNaN(n) || n <= 0 ? null : n
}

function parseClicksLeads(val) {
  if (!val) return { clicks: null, leads: null }
  const s = clean(val)

  const linkClicks = s.match(/(\d[\d,]*)\s+link\s+click/i)
  if (linkClicks) return { clicks: parseInt(linkClicks[1].replace(/,/g, '')), leads: null }

  const leadForms = s.match(/(\d[\d,]*)\s+leads?\s+form/i)
  if (leadForms) return { clicks: null, leads: parseInt(leadForms[1].replace(/,/g, '')) }

  const pureInt = s.match(/^(\d+)$/)
  if (pureInt) return { clicks: null, leads: parseInt(pureInt[1]) }

  return { clicks: null, leads: null }
}

// ─── Date / month inference ──────────────────────────────────────────────────
const MONTH_MAP = {
  jan: 'Jan', feb: 'Feb', mar: 'Mar', apr: 'Apr', may: 'May', jun: 'Jun',
  jul: 'Jul', aug: 'Aug', sep: 'Sep', oct: 'Oct', nov: 'Nov', dec: 'Dec',
  january: 'Jan', february: 'Feb', march: 'Mar', april: 'Apr', june: 'Jun',
  july: 'Jul', august: 'Aug', september: 'Sep', october: 'Oct', november: 'Nov',
  december: 'Dec',
}

export function inferMonth(dateStr) {
  if (!dateStr) return null
  const s = dateStr.toLowerCase()
  for (const [key, abbr] of Object.entries(MONTH_MAP)) {
    if (s.includes(key)) return abbr
  }
  return null
}

export function inferYear(dateStr) {
  if (!dateStr) return null
  const match = String(dateStr).match(/\b(202\d)\b/)
  return match ? parseInt(match[1]) : 2026
}

// ─── Week indicator detection ────────────────────────────────────────────────
function findWeekIndex(row) {
  return row.findIndex(cell => /^W\d+$/i.test(clean(cell)))
}

// ─── Extract performance data from a row given the week-indicator position ──
function extractPerf(row, wIdx, state) {
  const week    = clean(row[wIdx])
  const adSet   = clean(row[wIdx + 1])
  const date    = clean(row[wIdx + 2])
  const spend   = parseSpend(row[wIdx + 3])
  const col4    = clean(row[wIdx + 4])
  const col5    = clean(row[wIdx + 5])
  const col6    = clean(row[wIdx + 6])
  const notes   = clean(row[wIdx + 7])
  const verdict = clean(row[wIdx + 9])
  const comments = clean(row[wIdx + 10])

  // Smart CTR / CPC disambiguation:
  // If col4 contains '%' it's CTR; otherwise it's CPC (campaign reports cost not rate)
  let ctr = null, cpc = null
  if (col4.includes('%')) {
    ctr = parseCTR(col4)
    cpc = parseCPC(col5)
  } else if (col4) {
    cpc = parseCPC(col4)
  }

  const { clicks, leads } = parseClicksLeads(col6)
  const month = inferMonth(date)

  // Skip completely empty performance entries
  if (spend === null && ctr === null && clicks === null && leads === null) return null

  return {
    week,
    adSet,
    date,
    month,
    spend,
    ctr,
    cpc,
    clicks,
    leads,
    notes,
    verdict,
    comments,
    creative_direction: state.creativeDir,
    audience: state.audience,
    focus: state.focus,
    opt_goal: state.optGoal,
  }
}

// ─── Try to extract a sub-row (no W indicator) at fixed positions 13-22 ──────
function extractSubRowPerf(row, state) {
  const adSet  = clean(row[13])
  const date   = clean(row[14])
  const spend  = parseSpend(row[15])
  const col16  = clean(row[16])
  const col17  = clean(row[17])
  const col18  = clean(row[18])
  const notes  = clean(row[19])
  const verdict = clean(row[21])
  const comments = clean(row[22])

  if (spend === null) return null
  if (!adSet && !date) return null
  // Reject known junk ad-set names
  if (/^(COMPLETED|Please Stop|set up ads)/i.test(adSet)) return null

  let ctr = null, cpc = null
  if (col16.includes('%')) {
    ctr = parseCTR(col16)
    cpc = parseCPC(col17)
  } else if (col16) {
    cpc = parseCPC(col16)
  }

  const { clicks, leads } = parseClicksLeads(col18)
  const month = inferMonth(date)

  return {
    week: state.currentWeek ?? '—',
    adSet,
    date,
    month,
    spend,
    ctr,
    cpc,
    clicks,
    leads,
    notes,
    verdict,
    comments,
    creative_direction: state.creativeDir,
    audience: state.audience,
    focus: state.focus,
    opt_goal: state.optGoal,
  }
}

// ─── Collect creative / ad-set links from a row ──────────────────────────────
function collectLinks(row) {
  const links = []
  // Check the creative link area (cols 3, 11, 12, 13) for URLs
  for (const idx of [3, 11, 12, 13]) {
    if (row[idx] && isUrl(row[idx])) links.push(clean(row[idx]))
  }
  return links
}

// ─── Unique campaign ID ──────────────────────────────────────────────────────
function toId(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
}

// ─── Main parser ─────────────────────────────────────────────────────────────
export function parseSheetCSV(csvText) {
  const { data: rows } = Papa.parse(csvText, { skipEmptyLines: false })

  // Skip the two visual header rows
  const dataRows = rows.slice(2)

  const campaignMap = {}   // campaignName → campaign object
  const campaignOrder = [] // preserve insertion order

  const state = {
    platform:     'Meta',
    campaignName: null,
    audience:     null,
    focus:        null,
    budget:       null,
    duration:     null,
    cta:          null,
    strategy:     null,
    optGoal:      null,
    goalMeasurements: null,
    creativeDir:  null,
    currentWeek:  null,
  }

  for (const row of dataRows) {
    if (isEmptyRow(row)) continue
    if (isJunkRow(row))  continue

    // ── Update carry-forward state ──────────────────────────────────────────
    const platform   = clean(row[COL.PLATFORM])
    const campaign   = clean(row[COL.CAMPAIGN])
    const audience   = clean(row[COL.AUDIENCE])
    const focus      = clean(row[COL.FOCUS])
    const budget     = clean(row[COL.BUDGET])
    const duration   = clean(row[COL.DURATION])
    const cta        = clean(row[COL.CTA])
    const strategy   = clean(row[COL.STRATEGY])
    const optGoal    = clean(row[COL.OPT_GOAL])
    const goalMeas   = clean(row[COL.GOAL_MEASUREMENTS])
    const creativeDir = clean(row[COL.CREATIVE_DIR])

    if (platform)    state.platform    = platform
    if (campaign)    state.campaignName = campaign
    if (audience)    state.audience    = audience
    if (focus && !isUrl(focus)) state.focus = focus   // guard against URL in focus col
    if (budget && !budget.toLowerCase().includes('sgd') === false || budget)
                     state.budget      = budget
    if (duration)    state.duration    = duration
    if (cta)         state.cta         = cta
    if (strategy)    state.strategy    = strategy
    if (optGoal)     state.optGoal     = optGoal
    if (goalMeas)    state.goalMeasurements = goalMeas
    if (creativeDir) state.creativeDir = creativeDir

    // ── Ensure campaign entry exists ────────────────────────────────────────
    if (state.campaignName && !campaignMap[state.campaignName]) {
      campaignMap[state.campaignName] = {
        id: toId(state.campaignName),
        platform: state.platform,
        campaign_name: state.campaignName,
        audience_targeting: state.audience,
        focus: state.focus,
        budget: state.budget,
        duration: state.duration,
        cta: state.cta,
        strategy: state.strategy,
        optimization_goal: state.optGoal,
        goal_measurements: state.goalMeasurements,
        creative_direction: state.creativeDir,
        creative_links: [],
        performance: [],
      }
      campaignOrder.push(state.campaignName)
    }

    // ── Collect creative / YouTube links ────────────────────────────────────
    const links = collectLinks(row)
    if (links.length && state.campaignName) {
      const existing = campaignMap[state.campaignName].creative_links
      links.forEach(l => { if (!existing.includes(l)) existing.push(l) })
    }

    if (!state.campaignName) continue

    // ── Try to extract performance data ─────────────────────────────────────
    const wIdx = findWeekIndex(row)

    if (wIdx >= 0) {
      state.currentWeek = clean(row[wIdx])
      const perf = extractPerf(row, wIdx, state)
      if (perf) campaignMap[state.campaignName].performance.push(perf)
    } else {
      // Try sub-row (e.g. Chi - Promoter rows, Vacancy-Leads)
      const perf = extractSubRowPerf(row, state)
      if (perf) campaignMap[state.campaignName].performance.push(perf)
    }
  }

  // ── Finalise: update campaign-level fields from latest state per campaign ──
  // (campaign metadata may be refined by later audience-phase rows)
  // We keep the initial values set at campaign creation; phases are tracked
  // per-performance-entry via creative_direction / audience / focus fields.

  return campaignOrder.map(name => campaignMap[name])
}

// ─── Derived analytics helpers ───────────────────────────────────────────────

export function flattenPerformance(campaigns) {
  return campaigns.flatMap(c =>
    c.performance.map(p => ({ ...p, campaign_name: c.campaign_name, platform: c.platform }))
  )
}

export function getKPIs(rows) {
  const withSpend = rows.filter(r => r.spend != null)
  const withCTR   = rows.filter(r => r.ctr   != null)
  const withCPC   = rows.filter(r => r.cpc   != null)

  const totalSpend  = withSpend.reduce((s, r) => s + r.spend, 0)
  const totalClicks = rows.reduce((s, r) => s + (r.clicks ?? 0), 0)
  const totalLeads  = rows.reduce((s, r) => s + (r.leads  ?? 0), 0)
  const avgCTR      = withCTR.length ? withCTR.reduce((s, r) => s + r.ctr, 0) / withCTR.length : null
  const avgCPC      = withCPC.length ? withCPC.reduce((s, r) => s + r.cpc, 0) / withCPC.length : null

  // Best / worst campaign by average CTR (for campaigns with CTR data)
  const byCampaign = {}
  for (const r of withCTR) {
    if (!byCampaign[r.campaign_name]) byCampaign[r.campaign_name] = []
    byCampaign[r.campaign_name].push(r.ctr)
  }
  const campaignAvgCTR = Object.entries(byCampaign).map(([name, ctrs]) => ({
    name,
    avgCTR: ctrs.reduce((a, b) => a + b, 0) / ctrs.length,
  }))
  campaignAvgCTR.sort((a, b) => b.avgCTR - a.avgCTR)

  const best  = campaignAvgCTR[0]?.name ?? '—'
  const worst = campaignAvgCTR[campaignAvgCTR.length - 1]?.name ?? '—'

  const convRate = totalClicks > 0 ? (totalLeads / totalClicks) * 100 : null

  return { totalSpend, totalClicks, totalLeads, avgCTR, avgCPC, best, worst, convRate }
}

export function getSpendTrend(rows) {
  // Group by week + campaign, sum spend
  const map = {}
  for (const r of rows) {
    if (r.spend == null) continue
    const key = r.week
    if (!map[key]) map[key] = { week: key }
    const camp = r.campaign_name
    map[key][camp] = (map[key][camp] ?? 0) + r.spend
  }
  return Object.values(map).sort(weekSort)
}

export function getCTRTrend(rows) {
  // Average CTR per week per campaign
  const sums = {}, counts = {}
  for (const r of rows) {
    if (r.ctr == null) continue
    const k = `${r.week}||${r.campaign_name}`
    sums[k] = (sums[k] ?? 0) + r.ctr
    counts[k] = (counts[k] ?? 0) + 1
  }
  const weekMap = {}
  for (const [k, sum] of Object.entries(sums)) {
    const [week, camp] = k.split('||')
    if (!weekMap[week]) weekMap[week] = { week }
    weekMap[week][camp] = +(sum / counts[k]).toFixed(2)
  }
  return Object.values(weekMap).sort(weekSort)
}

export function getLeadsByCampaign(rows) {
  const map = {}
  for (const r of rows) {
    const c = r.campaign_name
    if (!map[c]) map[c] = { campaign: c, leads: 0, clicks: 0 }
    map[c].leads  += r.leads  ?? 0
    map[c].clicks += r.clicks ?? 0
  }
  return Object.values(map)
}

export function getSpendByCampaign(rows) {
  const map = {}
  for (const r of rows) {
    if (r.spend == null) continue
    const c = r.campaign_name
    if (!map[c]) map[c] = { campaign: c, spend: 0 }
    map[c].spend += r.spend
  }
  return Object.values(map)
}

export function getHeatmapData(rows) {
  // campaigns × weeks → CTR value
  const campaigns = [...new Set(rows.map(r => r.campaign_name))]
  const weeks = [...new Set(rows.map(r => r.week))].sort(weekSortKey)
  return { campaigns, weeks, rows }
}

function weekSortKey(a, b) {
  const n = s => parseInt(String(s).replace(/^W/i, '')) || 999
  return n(a) - n(b)
}

function weekSort(a, b) {
  return weekSortKey(a.week, b.week)
}

export function getUniqueCampaigns(campaigns) {
  return campaigns.map(c => c.campaign_name)
}

export function getUniqueMonths(rows) {
  const months = [...new Set(rows.map(r => r.month).filter(Boolean))]
  const ORDER = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  return months.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))
}

export function getUniqueFocusTypes(rows) {
  return [...new Set(rows.map(r => r.focus).filter(Boolean))]
}

export function getUniqueCreativeDirections(rows) {
  return [...new Set(rows.map(r => r.creative_direction).filter(Boolean))]
}
