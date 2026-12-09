import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-sm">
              DC
            </div>
            <span className="text-lg font-bold text-slate-900">DocuCheck</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600 hidden sm:inline">
              Signed in as <strong className="text-slate-900">{user?.name}</strong>
            </span>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Workspace Dashboard
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Your account (<span className="font-medium text-slate-800">{user?.email}</span>) is
            authenticated and ready. In upcoming phases, you will be able to create application
            workspaces, upload documents securely, verify cross-document consistency, and download
            submission-ready checklists, affidavits, and resized photos/signatures.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h2 className="text-sm font-semibold text-slate-900">1. Application Workspaces</h2>
              <p className="mt-1 text-xs text-slate-600">
                Group documents by scholarship, exam, passport, or KYC submission.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h2 className="text-sm font-semibold text-slate-900">2. Hybrid Verification</h2>
              <p className="mt-1 text-xs text-slate-600">
                AI reads documents while deterministic rules catch name, DOB, and expiry mismatches.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h2 className="text-sm font-semibold text-slate-900">3. Privacy by Design</h2>
              <p className="mt-1 text-xs text-slate-600">
                AES-256-GCM encryption at rest, Aadhaar masking, and 24-hour auto-deletion.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
