import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { PlaitLogo } from './PlaitLogo';
import { ThemeToggle } from './ThemeToggle';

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
    <nav className="bg-[var(--pc-bg-elevated)]/95 backdrop-blur-md border-b border-[var(--pc-border)] shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {backTo && (
            <Link
              to={backTo.to}
              className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] px-2 py-1 rounded-md hover:bg-[var(--pc-surface-2)] transition-colors"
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

        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggle />
          {user && (
            <>
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--pc-surface-1)] border border-[var(--pc-border)]">
                <span className="w-5 h-5 rounded-full bg-[var(--pc-amber)]/20 text-[var(--pc-amber)] font-mono-code text-[11px] font-semibold flex items-center justify-center">
                  {user.username.charAt(0).toUpperCase()}
                </span>
                <span className="text-xs font-medium text-[var(--pc-text)] max-w-[120px] truncate">
                  {user.username}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] transition-colors px-2.5 py-1.5 rounded-lg hover:bg-[var(--pc-surface-2)]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
