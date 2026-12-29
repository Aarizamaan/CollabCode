import React, { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PlaitLogo } from '../components/PlaitLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { BackgroundBeams } from '../components/aceternity/BackgroundBeams';
import { DotMatrixShader } from '../components/aceternity/DotMatrixShader';
import { BottomGradient, GlowingInputContainer } from '../components/aceternity/AuthGlowPrimitives';

export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, loginWithGoogle } = useAuth();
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
        setError(apiError.response?.data?.error || 'Google sign-up failed.');
      } finally {
        setLoading(false);
      }
    },
    [loginWithGoogle, navigate]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await register({ username, email, password });
      navigate('/dashboard');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string; username?: string; email?: string } } };
      const data = error.response?.data;
      setError(data?.error || data?.username || data?.email || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--pc-bg)] text-[var(--pc-text)] grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
      {/* Left Visual Storytelling Column */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-r border-[var(--pc-border)] p-12 flex-col justify-between bg-[var(--pc-bg-elevated)]">
        <DotMatrixShader
          dotSize={2.4}
          totalSize={16}
          speed={0.85}
          maxOpacity={0.48}
          colors={[
            [52, 211, 153],
            [232, 162, 59],
            [244, 241, 234],
          ]}
          centerFade
          className="absolute inset-0 w-full h-full"
        />
        <BackgroundBeams className="opacity-65" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/">
            <PlaitLogo size="md" subtitle="Collaborative Code Studio" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-xs font-mono-code text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Overview
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--pc-surface-1)] border border-[var(--pc-border)] text-[11px] font-mono-code text-[var(--pc-sage)]">
            <Sparkles className="w-3.5 h-3.5" /> Start in under 30 seconds
          </div>

          <h2 className="font-display text-4xl font-bold tracking-[-0.03em] leading-[1.08]">
            Create a room in{' '}
            <span className="font-editorial italic font-normal text-[var(--pc-sage)]">seconds.</span>
            <br />
            Debug in the open.
          </h2>
          <p className="text-sm text-[var(--pc-text-secondary)] leading-relaxed">
            Share an 8-character invite code for pair programming, technical interviews, or live debugging sessions with version snapshots.
          </p>

          <div className="space-y-2.5 pt-2">
            {[
              'Named live cursors and colored line authorship',
              'Instant code runs across 14 languages with stdin',
              'AI fixes tested before you click Approve',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-xs text-[var(--pc-text)]">
                <CheckCircle2 className="w-4 h-4 text-[var(--pc-sage)] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 font-mono-code text-[11px] text-[var(--pc-text-muted)]">
          PLAITCODE STUDIO // FREE DEVELOPER WORKSPACE
        </div>
      </div>

      {/* Right Aceternity Signup Surface */}
      <div className="lg:col-span-6 relative flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md relative z-10">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <PlaitLogo size="md" />
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                to="/"
                className="text-xs font-mono-code text-[var(--pc-text-secondary)] hover:text-[var(--pc-text)] inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Home
              </Link>
            </div>
          </div>

          <div className="rounded-2xl pc-panel p-6 sm:p-8 shadow-xl">
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[var(--pc-text)]">
              Create your account
            </h1>
            <p className="text-xs sm:text-sm text-[var(--pc-text-secondary)] mt-1.5 mb-6">
              Set up your PlaitCode profile to start hosting live rooms.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-[var(--pc-danger)]/10 border border-[var(--pc-danger)]/35 text-[var(--pc-danger-text)] text-xs px-3.5 py-2.5 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reg-username" className="block text-xs font-medium text-[var(--pc-text-secondary)] mb-1.5">
                  Username
                </label>
                <GlowingInputContainer>
                  <input
                    id="reg-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    minLength={3}
                    maxLength={50}
                    className="w-full bg-[var(--pc-bg)] border border-[var(--pc-border)] text-[var(--pc-text)] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[var(--pc-text-muted)]"
                    placeholder="Choose a username"
                  />
                </GlowingInputContainer>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[var(--pc-text-secondary)] mb-1.5">
                  Email Address
                </label>
                <GlowingInputContainer>
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full bg-[var(--pc-bg)] border border-[var(--pc-border)] text-[var(--pc-text)] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[var(--pc-text-muted)]"
                    placeholder="you@example.com"
                  />
                </GlowingInputContainer>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-medium text-[var(--pc-text-secondary)] mb-1.5">
                    Password
                  </label>
                  <GlowingInputContainer>
                    <input
                      id="reg-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="w-full bg-[var(--pc-bg)] border border-[var(--pc-border)] text-[var(--pc-text)] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[var(--pc-text-muted)]"
                      placeholder="Min 6 chars"
                    />
                  </GlowingInputContainer>
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-medium text-[var(--pc-text-secondary)] mb-1.5">
                    Confirm
                  </label>
                  <GlowingInputContainer>
                    <input
                      id="reg-confirm"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="w-full bg-[var(--pc-bg)] border border-[var(--pc-border)] text-[var(--pc-text)] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[var(--pc-text-muted)]"
                      placeholder="Repeat password"
                    />
                  </GlowingInputContainer>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group/btn relative w-full h-11 rounded-xl bg-[var(--pc-surface-2)] border border-[var(--pc-border-strong)] hover:border-[var(--pc-sage)]/60 disabled:opacity-60 disabled:cursor-not-allowed text-[var(--pc-text)] font-semibold text-sm transition-all inline-flex items-center justify-center gap-2"
              >
                {loading ? 'Creating account...' : 'Create Account'}
                {!loading && <ArrowRight className="w-4 h-4 text-[var(--pc-sage)]" />}
                <BottomGradient accent="emerald" />
              </button>
            </form>

            <div className="my-5 h-px w-full bg-gradient-to-r from-transparent via-[var(--pc-border-strong)] to-transparent" />

            <GoogleSignInButton onCredential={handleGoogleCredential} text="signup_with" />

            <p className="text-center text-xs text-[var(--pc-text-muted)] mt-5">
              Already have an account?{' '}
              <Link to="/login" className="text-[var(--pc-amber)] hover:text-[var(--pc-amber-hover)] font-medium transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
