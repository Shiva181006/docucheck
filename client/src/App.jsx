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

function LandingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading landing page" className="min-h-dvh overflow-x-clip bg-[var(--bg-paper)]">
      <div className="border-b border-[var(--border-paper)] h-16 px-4 sm:px-6 flex items-center justify-between max-w-6xl mx-auto">
        <div className="h-8 w-36 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
        <div className="hidden sm:flex gap-2">
          <div className="h-9 w-20 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
          <div className="h-9 w-28 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <div className="h-6 w-56 rounded-full bg-[var(--bg-subtle)] animate-pulse" />
          <div className="h-12 w-full rounded-2xl bg-[var(--bg-subtle)] animate-pulse" />
          <div className="h-12 w-4/5 rounded-2xl bg-[var(--bg-subtle)] animate-pulse" />
          <div className="h-20 w-full rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
          <div className="flex gap-3 pt-2">
            <div className="h-12 w-40 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
            <div className="h-12 w-40 rounded-xl bg-[var(--bg-subtle)] animate-pulse" />
          </div>
        </div>
        <div className="lg:col-span-6 h-80 rounded-3xl border border-[var(--border-paper)] bg-[var(--bg-card)] animate-pulse" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Suspense fallback={<LandingSkeleton />}>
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
