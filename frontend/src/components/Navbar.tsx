import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { PlaitLogo } from './PlaitLogo';

interface NavbarProps {
  centerSlot?: ReactNode;
  backTo?: { label: string; to: string };
}

export function Navbar({ centerSlot, backTo }: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-[#0B0C10]/95 backdrop-blur-md border-b border-white/[0.08] shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {backTo && (
            <Link
              to={backTo.to}
              className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[#9499A6] hover:text-[#F2EFE9] px-2 py-1 rounded-md hover:bg-white/[0.05] transition-colors"
              title={backTo.label}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{backTo.label}</span>
            </Link>
          )}
          <Link to={user ? '/dashboard' : '/'} className="shrink-0">
            <PlaitLogo size="sm" />
          </Link>
        </div>

        {centerSlot && <div className="hidden md:flex items-center min-w-0">{centerSlot}</div>}

        {user && (
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#14171F] border border-white/[0.08]">
              <span className="w-5 h-5 rounded-full bg-[#E8A23B]/20 text-[#E8A23B] font-mono-code text-[11px] font-semibold flex items-center justify-center">
                {user.username.charAt(0).toUpperCase()}
              </span>
              <span className="text-xs font-medium text-[#D6D3CC] max-w-[120px] truncate">
                {user.username}
              </span>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs text-[#9499A6] hover:text-[#F2EFE9] transition-colors px-2.5 py-1.5 rounded-lg hover:bg-white/[0.05]"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
