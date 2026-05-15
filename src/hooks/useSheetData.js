import { useState, useEffect, useCallback, useRef } from 'react'
import { parseSheetCSV } from '../utils/csvParser'

// Published Google Sheet CSV — supports CORS directly (no proxy needed)
const SHEET_ID = '2PACX-1vTCSfD8ZO8Qw4IM_WsBWN4a9H-qcBZ5FJZUDIFLzXkP0X-VDB3C0Aa1RQqrTU-7SC7g8SgSLkpBRB_W'
const DIRECT_URL = `https://docs.google.com/spreadsheets/d/e/${SHEET_ID}/pub?output=csv`
// CORS proxy fallback if the direct URL is blocked (e.g. strict browser settings)
const PROXY_URL  = `https://corsproxy.io/?url=${encodeURIComponent(DIRECT_URL)}`

const REFRESH_INTERVAL = 5 * 60 * 1000 // 5 minutes

async function fetchCSV() {
  // Try direct first (works for published sheets in most browsers)
  try {
    const res = await fetch(DIRECT_URL, { cache: 'no-cache' })
    if (res.ok) {
      const text = await res.text()
      if (text && text.trim().length > 20) return text
    }
  } catch {
    // fall through to proxy
  }
  // Fallback: CORS proxy
  const res = await fetch(PROXY_URL, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`HTTP ${res.status} — could not reach Google Sheet`)
  const text = await res.text()
  if (!text || text.trim().length < 20) throw new Error('Empty response from sheet')
  return text
}

export function useSheetData() {
  const [campaigns, setCampaigns]         = useState([])
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState(null)
  const [lastRefreshed, setLastRefreshed] = useState(null)
  const intervalRef = useRef(null)

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const text   = await fetchCSV()
      const parsed = parseSheetCSV(text)
      setCampaigns(parsed)
      setLastRefreshed(new Date())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    fetchData(false)
  }, [fetchData])

  // Auto-refresh every 5 minutes
  useEffect(() => {
    intervalRef.current = setInterval(() => fetchData(true), REFRESH_INTERVAL)
    return () => clearInterval(intervalRef.current)
  }, [fetchData])

  const refresh = () => fetchData(false)

  return { campaigns, loading, error, lastRefreshed, refresh }
}
