import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ReadingsPage from './pages/ReadingsPage';
import RegisterPage from './pages/RegisterPage';
import ReportsPage from './pages/ReportsPage';

function AuthenticatedLayout({ children }) {
  return (
    <ProtectedRoute>
      <div className="app-shell">
        <Navbar />
        {children}
        <footer className="app-footer">
          Sweety — Personal Blood Glucose Tracker. For personal tracking only; not medical advice.
        </footer>
      </div>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/dashboard"
            element={
              <AuthenticatedLayout>
                <DashboardPage />
              </AuthenticatedLayout>
            }
          />
          <Route
            path="/readings"
            element={
              <AuthenticatedLayout>
                <ReadingsPage />
              </AuthenticatedLayout>
            }
          />
          <Route
            path="/reports"
            element={
              <AuthenticatedLayout>
                <ReportsPage />
              </AuthenticatedLayout>
            }
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
