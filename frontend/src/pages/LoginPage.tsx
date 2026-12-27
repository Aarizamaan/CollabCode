import React, { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PlaitLogo } from '../components/PlaitLogo';
import { BackgroundBeams } from '../components/aceternity/BackgroundBeams';
import { DotMatrixShader } from '../components/aceternity/DotMatrixShader';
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
    <div className="min-h-screen bg-[#07080B] text-[#F4F1EA] grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
      {/* Left Visual Storytelling Column */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-r border-white/[0.08] p-12 flex-col justify-between">
        <DotMatrixShader
          dotSize={2.4}
          totalSize={16}
          speed={0.85}
          maxOpacity={0.5}
          centerFade
          className="absolute inset-0 w-full h-full"
        />
        <BackgroundBeams className="opacity-70" />

        <div className="relative z-10 flex items-center justify-between">
          <Link to="/">
            <PlaitLogo size="md" subtitle="Collaborative Code Studio" />
          </Link>
          <Link
            to="/"
            className="text-xs font-mono-code text-[#9499A6] hover:text-[#F4F1EA] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Overview
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#111318]/90 border border-white/[0.1] text-[11px] font-mono-code text-[#E8A23B]">
            <Sparkles className="w-3.5 h-3.5" /> Welcome back to the studio
          </div>

          <h2 className="font-display text-4xl font-bold tracking-[-0.03em] leading-[1.08]">
            Pick up the{' '}
            <span className="font-editorial italic font-normal text-[#E8A23B]">braid</span> right
            where your team left off.
          </h2>
          <p className="text-sm text-[#9499A6] leading-relaxed">
            Jump back into your active coding rooms with preserved version history, named live cursors, and verified debugging.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: CheckCircle2, text: 'Code together in real time with line authorship' },
              { icon: Sparkles, text: 'AI fixes tested against the compiler before approval' },
              { icon: Lock, text: 'Host-only lock controls for interviews and demos' },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-3 text-xs text-[#D6D3CC]">
                <item.icon className="w-4 h-4 text-[#E8A23B] shrink-0" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 font-mono-code text-[11px] text-[#5C6270]">
          PLAITCODE STUDIO // COLLABORATE · RUN · VERIFY
        </div>
      </div>

      {/* Right Aceternity Auth Surface */}
      <div className="lg:col-span-6 relative flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md relative z-10">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <PlaitLogo size="md" />
            </Link>
            <Link
              to="/"
              className="text-xs font-mono-code text-[#9499A6] hover:text-[#F4F1EA] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
          </div>

          <div className="rounded-2xl border border-white/[0.1] bg-[#0B0D12]/95 p-6 sm:p-8 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]">
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#F4F1EA]">
              Sign in to PlaitCode
            </h1>
            <p className="text-xs sm:text-sm text-[#9499A6] mt-1.5 mb-6">
              Access your rooms, live sessions, and saved checkpoints.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-[#F25F5C]/10 border border-[#F25F5C]/30 text-[#FECACA] text-xs px-3.5 py-2.5 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="username" className="block text-xs font-medium text-[#9499A6] mb-1.5">
                  Username
                </label>
                <GlowingInputContainer>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full bg-[#090A0D] border border-white/[0.08] text-[#F4F1EA] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[#5C6270]"
                    placeholder="Enter your username"
                  />
                </GlowingInputContainer>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-medium text-[#9499A6] mb-1.5">
                  Password
                </label>
                <GlowingInputContainer>
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full bg-[#090A0D] border border-white/[0.08] text-[#F4F1EA] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-transparent focus:outline-none placeholder-[#5C6270]"
                    placeholder="••••••••"
                  />
                </GlowingInputContainer>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group/btn relative w-full h-11 rounded-xl bg-gradient-to-br from-[#1A1D25] to-[#111318] border border-white/[0.12] hover:border-[#E8A23B]/45 disabled:opacity-60 disabled:cursor-not-allowed text-[#F4F1EA] font-semibold text-sm transition-all inline-flex items-center justify-center gap-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              >
                {loading ? 'Signing in...' : 'Sign In'}
                {!loading && <ArrowRight className="w-4 h-4 text-[#E8A23B]" />}
                <BottomGradient accent="amber" />
              </button>
            </form>

            <div className="my-5 h-px w-full bg-gradient-to-r from-transparent via-white/[0.12] to-transparent" />

            <GoogleSignInButton onCredential={handleGoogleCredential} text="signin_with" />

            <p className="text-center text-xs text-[#7D8494] mt-5">
              New to PlaitCode?{' '}
              <Link to="/register" className="text-[#E8A23B] hover:text-[#f0b152] font-medium transition-colors">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
