import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HistoryPage } from './pages/HistoryPage'
import { HomePage } from './pages/HomePage'
import { StatisticsPage } from './pages/StatisticsPage'
import { getHealth } from './services/api'
import type { HealthResponse } from './types/waste'

export function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)

  useEffect(() => {
    let active = true
    const checkHealth = async () => {
      try {
        const data = await getHealth()
        if (active) setHealth(data)
      } catch {
        if (active) {
          setHealth({
            status: 'unreachable',
            model_loaded: false,
            num_classes: 0,
            classes: [],
            model_accuracy_note: '~89.13%',
            error: 'Cannot connect to the FastAPI backend at /api/health.',
            preprocessing: {},
          })
        }
      }
    }
    checkHealth()
    return () => {
      active = false
    }
  }, [])

  return (
    <BrowserRouter>
      <Layout health={health}>
        <Routes>
          <Route path="/" element={<HomePage health={health} />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/statistics" element={<StatisticsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
