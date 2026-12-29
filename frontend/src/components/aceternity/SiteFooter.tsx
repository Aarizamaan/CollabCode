import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { PlaitLogo } from '../PlaitLogo';

export function SiteFooter({ isAuthenticated }: { isAuthenticated: boolean }) {
  return (
    <footer className="relative overflow-hidden border-t border-[var(--pc-border)] bg-[var(--pc-bg)] pt-14 pb-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12">
          <div className="md:col-span-5 space-y-4">
            <PlaitLogo size="md" />
            <p className="text-sm text-[var(--pc-text-secondary)] max-w-sm leading-relaxed">
              The collaborative coding studio where teammates write together live, run code across 14 languages, and verify every AI fix before it lands.
            </p>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs">
            <div className="space-y-3">
              <div className="font-mono-code uppercase tracking-wider text-[var(--pc-text-muted)]">
                Capabilities
              </div>
              <ul className="space-y-2.5 text-[var(--pc-text)]">
                <li>
                  <a href="#features" className="hover:text-[var(--pc-amber)] transition-colors">
                    Live Co-Editing
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-[var(--pc-amber)] transition-colors">
                    Self-Verifying AI
                  </a>
                </li>
                <li>
                  <a href="#languages" className="hover:text-[var(--pc-amber)] transition-colors">
                    14 Compilers
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono-code uppercase tracking-wider text-[var(--pc-text-muted)]">
                Use Cases
              </div>
              <ul className="space-y-2.5 text-[var(--pc-text)]">
                <li>
                  <a href="#workflow" className="hover:text-[var(--pc-amber)] transition-colors">
                    Pair Debugging
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-[var(--pc-amber)] transition-colors">
                    Technical Interviews
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-[var(--pc-amber)] transition-colors">
                    Live Walkthroughs
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-mono-code uppercase tracking-wider text-[var(--pc-text-muted)]">
                Workspace
              </div>
              <ul className="space-y-2.5 text-[var(--pc-text)]">
                {isAuthenticated ? (
                  <li>
                    <Link
                      to="/dashboard"
                      className="inline-flex items-center gap-1 text-[var(--pc-amber)] hover:text-[var(--pc-amber-hover)]"
                    >
                      Open Rooms <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link to="/register" className="hover:text-[var(--pc-amber)] transition-colors">
                        Create Free Account
                      </Link>
                    </li>
                    <li>
                      <Link to="/login" className="hover:text-[var(--pc-amber)] transition-colors">
                        Sign In
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--pc-border)] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--pc-text-muted)]">
          <span>PlaitCode — Multiplayer Code &amp; Verified AI Debugging</span>
          <span>Built for focused engineering teams</span>
        </div>

        <p
          aria-hidden="true"
          className="mt-8 text-center font-display font-bold tracking-[-0.04em] text-[15vw] sm:text-[11vw] leading-[0.82] select-none text-[var(--pc-text)] opacity-[0.07]"
        >
          PLAITCODE
        </p>
      </div>
    </footer>
  );
}
