import { useSheetData } from './hooks/useSheetData'
import { Dashboard }    from './components/Dashboard'

export default function App() {
  const { campaigns, loading, error, lastRefreshed, refresh } = useSheetData()

  return (
    <Dashboard
      campaigns={campaigns}
      loading={loading}
      error={error}
      lastRefreshed={lastRefreshed}
      onRefresh={refresh}
    />
  )
}
