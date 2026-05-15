import { useState, useEffect, useCallback, useRef } from 'react'
import { parseSheetCSV } from '../utils/csvParser'

const SHEET_URL = '/sheet-data'
const REFRESH_INTERVAL = 5 * 60 * 1000 // 5 minutes

export function useSheetData() {
  const [campaigns, setCampaigns]     = useState([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [lastRefreshed, setLastRefreshed] = useState(null)
  const intervalRef = useRef(null)

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    setError(null)
    try {
      const res = await fetch(SHEET_URL, { cache: 'no-cache' })
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      const text = await res.text()
      if (!text || text.trim().length < 10) throw new Error('Empty response from sheet')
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
