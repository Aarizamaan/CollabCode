import React, { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PlaitLogo } from '../components/PlaitLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { BottomGradient, GlowingInputContainer } from '../components/aceternity/AuthGlowPrimitives';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setError('');
      setLoading(true);
      try {
        await loginWithGoogle(credential);
        navigate('/dashboard');
      } catch (err: unknown) {
        const apiError = err as { response?: { data?: { error?: string } } };
        setError(apiError.response?.data?.error || 'Google sign-in failed.');
      } finally {
        setLoading(false);
      }
    },
    [loginWithGoogle, navigate]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({ username, password });
      navigate('/dashboard');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06080E] text-[#F4F1EA] grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
      {/* Full-page Aceternity colourful-office background */}
      <img
        src="/images/colourful-office.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-center select-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-r from-[#06080E]/82 via-[#06080E]/48 to-[#06080E]/38"
      />

      {/* Left Visual Storytelling Column */}
      <div className="hidden lg:flex lg:col-span-6 relative z-10 border-r border-white/10 p-12 flex-col justify-between">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            style={{ '--pc-text': '#F4F1EA', '--pc-text-muted': '#9CA3B2', '--pc-surface-2': 'rgba(255,255,255,0.1)', '--pc-border-strong': 'rgba(255,255,255,0.18)' } as React.CSSProperties}
          >
            <PlaitLogo size="md" subtitle="Collaborative Code Studio" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-xs font-mono-code text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Overview
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-mono-code text-[#F5B041]">
            <Sparkles className="w-3.5 h-3.5" /> Welcome back to the studio
          </div>

          <h2 className="font-display text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-white">
            Pick up the{' '}
            <span className="font-editorial italic font-normal text-[#E8A23B]">braid</span> right
            where your team left off.
          </h2>
          <p className="text-sm text-[#D1D5DB] leading-relaxed">
            Jump back into your active coding rooms with preserved version history, named live cursors, and verified debugging.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: CheckCircle2, text: 'Code together in real time with line authorship' },
              { icon: Sparkles, text: 'AI fixes tested against the compiler before approval' },
              { icon: Lock, text: 'Host-only lock controls for interviews and demos' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 text-xs text-[#E5E7EB]">
                <item.icon className="w-4 h-4 text-[#E8A23B] shrink-0" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="font-mono-code text-[11px] text-white/55">
          PLAITCODE STUDIO // COLLABORATE · RUN · VERIFY
        </div>
      </div>

      {/* Right Frosted Auth Surface */}
      <div className="lg:col-span-6 relative z-10 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md relative z-10">
          <div className="mb-8 flex items-center justify-between lg:hidden rounded-xl bg-black/45 backdrop-blur-md border border-white/10 px-4 py-2.5">
            <Link to="/">
              <PlaitLogo size="md" />
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                to="/"
                className="text-xs font-mono-code text-[#CBD5E1] hover:text-white inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Home
              </Link>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--pc-surface-1)]/80 backdrop-blur-2xl border border-[var(--pc-border-strong)] p-6 sm:p-8 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.75)]">
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[var(--pc-text)]">
              Sign in to PlaitCode
            </h1>
            <p className="text-xs sm:text-sm text-[var(--pc-text-secondary)] mt-1.5 mb-6">
              Access your rooms, live sessions, and saved checkpoints.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-[var(--pc-danger)]/10 border border-[var(--pc-danger)]/35 text-[var(--pc-danger-text)] text-xs px-3.5 py-2.5 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="username" className="block text-xs font-medium text-[var(--pc-text-secondary)] mb-1.5">
                  Username
                </label>
                <GlowingInputContainer>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full bg-[var(--pc-bg)] border border-[var(--pc-border)] text-[var(--pc-text)] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[var(--pc-text-muted)]"
                    placeholder="Enter your username"
                  />
                </GlowingInputContainer>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-medium text-[var(--pc-text-secondary)] mb-1.5">
                  Password
                </label>
                <GlowingInputContainer>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full bg-[var(--pc-bg)] border border-[var(--pc-border)] text-[var(--pc-text)] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[var(--pc-text-muted)]"
                    placeholder="••••••••"
                  />
                </GlowingInputContainer>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group/btn relative w-full h-11 rounded-xl bg-[var(--pc-surface-2)] border border-[var(--pc-border-strong)] hover:border-[var(--pc-amber)]/60 disabled:opacity-60 disabled:cursor-not-allowed text-[var(--pc-text)] font-semibold text-sm transition-all inline-flex items-center justify-center gap-2"
              >
                {loading ? 'Signing in...' : 'Sign In'}
                {!loading && <ArrowRight className="w-4 h-4 text-[var(--pc-amber)]" />}
                <BottomGradient accent="amber" />
              </button>
            </form>

            <div className="my-5 h-px w-full bg-gradient-to-r from-transparent via-[var(--pc-border-strong)] to-transparent" />

            <GoogleSignInButton onCredential={handleGoogleCredential} text="signin_with" />

            <p className="text-center text-xs text-[var(--pc-text-muted)] mt-5">
              New to PlaitCode?{' '}
              <Link to="/register" className="text-[var(--pc-amber)] hover:text-[var(--pc-amber-hover)] font-medium transition-colors">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
