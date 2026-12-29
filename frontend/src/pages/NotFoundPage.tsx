import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Navbar } from '../components/Navbar';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[var(--pc-bg)] flex flex-col pc-grid-bg">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="pc-panel rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <p className="font-mono-code text-4xl font-bold text-[var(--pc-amber)]">404</p>
          <h1 className="font-display text-xl font-semibold text-[var(--pc-text)]">Page or room not found</h1>
          <p className="text-sm text-[var(--pc-text-secondary)]">
            The route or room code you requested does not exist or may have expired.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/"
              className="px-4 py-2 rounded-xl bg-[var(--pc-surface-2)] border border-[var(--pc-border)] hover:border-[var(--pc-border-strong)] text-[var(--pc-text)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-xl bg-[var(--pc-amber)] hover:bg-[var(--pc-amber-hover)] text-[var(--pc-amber-ink)] text-xs font-semibold transition-colors"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
