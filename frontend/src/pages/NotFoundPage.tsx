import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Navbar } from '../components/Navbar';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#090A0D] flex flex-col pc-grid-bg">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="pc-panel rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <p className="font-mono-code text-4xl font-bold text-[#E8A23B]">404</p>
          <h1 className="font-display text-xl font-semibold text-[#F2EFE9]">Page or room not found</h1>
          <p className="text-sm text-[#9499A6]">
            The route or room code you requested does not exist or may have expired.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/"
              className="px-4 py-2 rounded-xl bg-[#171A21] border border-white/[0.1] hover:border-white/[0.2] text-[#F2EFE9] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-xl bg-[#E8A23B] hover:bg-[#f0b152] text-[#090A0D] text-xs font-semibold transition-colors"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
