import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import ApplicationDetail from './pages/ApplicationDetail';
import ApplicationsList from './pages/ApplicationsList';
import CreateApplication from './pages/CreateApplication';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Privacy from './pages/Privacy';
import Register from './pages/Register';

const Landing = lazy(() => import('./pages/Landing'));

function RouteLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-paper)]">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--brand-teal)] border-t-transparent" />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Suspense fallback={<RouteLoader />}>
            <Landing />
          </Suspense>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/dashboard" element={<Navigate to="/applications" replace />} />
      <Route
        path="/applications"
        element={
          <ProtectedRoute>
            <ApplicationsList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/applications/new"
        element={
          <ProtectedRoute>
            <CreateApplication />
          </ProtectedRoute>
        }
      />
      <Route
        path="/applications/:id"
        element={
          <ProtectedRoute>
            <ApplicationDetail />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
