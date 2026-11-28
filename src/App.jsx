import { Navigate, Route, Routes } from 'react-router-dom'
import DesignSystemPage from '@/pages/shared/DesignSystemPage'

export default function App() {
  return (
    <Routes>
      <Route path="/design-system" element={<DesignSystemPage />} />
      {/* Redirect root to design system during scaffolding */}
      <Route path="*" element={<Navigate to="/design-system" replace />} />
    </Routes>
  )
}
