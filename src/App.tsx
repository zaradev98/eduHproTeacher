import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Schedule from './pages/Schedule'
import Students from './pages/Students'
import Salary from './pages/Salary'
import Groups from './pages/Groups'
import AttendanceJournal from './pages/AttendanceJournal'
import TestResults from './pages/TestResults'
import Login from './pages/Login'
import { useAuthStore } from './stores/authStore'
import { Loader2 } from 'lucide-react'

// Protected Route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-950">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function App() {
  const { validateSession, isAuthenticated } = useAuthStore()

  useEffect(() => {
    validateSession()
  }, [validateSession])

  return (
    <Routes>
      {/* Public route */}
      <Route 
        path="/login" 
        element={
          isAuthenticated ? <Navigate to="/" replace /> : <Login />
        } 
      />

      {/* Protected routes */}
      <Route 
        path="/" 
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="students" element={<Students />} />
        <Route path="salary" element={<Salary />} />
        <Route path="groups" element={<Groups />} />
        <Route path="groups/:groupId/journal" element={<AttendanceJournal />} />
        <Route path="groups/:groupId/tests" element={<TestResults />} />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
