import React, { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { PlaitLogo } from '../components/PlaitLogo';
import { BraidCanvas } from '../components/BraidCanvas';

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
    <div className="min-h-screen bg-[#090A0D] text-[#F2EFE9] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Brand Column */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden border-r border-white/[0.08] pc-grid-bg p-12 flex-col justify-between">
        <BraidCanvas className="absolute inset-0 w-full h-full pointer-events-none opacity-80" />
        <div className="relative z-10 flex items-center justify-between">
          <Link to="/">
            <PlaitLogo size="md" subtitle="Collaborative Code Studio" />
          </Link>
          <Link
            to="/"
            className="text-xs font-mono-code text-[#9499A6] hover:text-[#F2EFE9] inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Overview
          </Link>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="font-display text-4xl font-bold tracking-[-0.03em] leading-[1.08]">
            Create a room in{' '}
            <span className="font-editorial italic font-normal text-[#34D399]">seconds.</span>
            <br />
            Debug in the open.
          </h2>
          <p className="text-sm text-[#9499A6] leading-relaxed">
            Share an 8-character code for pair programming, technical interviews, or live bug bashes with full version history.
          </p>

          <div className="space-y-2.5 pt-2">
            {[
              'Named multi-user cursors synced over /ws/yjs',
              'Instant 14-language execution + custom stdin',
              'Closed-loop Gemini patches verified before you approve',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-xs text-[#D6D3CC]">
                <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 font-mono-code text-[11px] text-[#5C6270]">
          PLAITCODE // FREE DEVELOPER WORKSPACE
        </div>
      </div>

      {/* Right Form Surface */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <PlaitLogo size="md" />
            </Link>
            <Link
              to="/"
              className="text-xs font-mono-code text-[#9499A6] hover:text-[#F2EFE9] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Home
            </Link>
          </div>

          <div className="mb-7">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F2EFE9]">
              Create your account
            </h1>
            <p className="text-sm text-[#9499A6] mt-1.5">
              Join PlaitCode to create collaborative rooms and run the AI debug agent.
            </p>
          </div>

          <div className="rounded-2xl pc-panel p-6 sm:p-7">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-[#F25F5C]/10 border border-[#F25F5C]/30 text-[#FECACA] text-xs px-3.5 py-2.5 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reg-username" className="block text-xs font-medium text-[#9499A6] mb-1.5">
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  minLength={3}
                  maxLength={50}
                  className="w-full bg-[#090A0D] border border-white/[0.1] text-[#F2EFE9] rounded-xl px-3.5 py-2.5 text-sm focus:border-[#E8A23B] focus:outline-none focus:ring-1 focus:ring-[#E8A23B]/40 transition-all placeholder-[#5C6270]"
                  placeholder="Choose a username"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#9499A6] mb-1.5">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-[#090A0D] border border-white/[0.1] text-[#F2EFE9] rounded-xl px-3.5 py-2.5 text-sm focus:border-[#E8A23B] focus:outline-none focus:ring-1 focus:ring-[#E8A23B]/40 transition-all placeholder-[#5C6270]"
                  placeholder="you@example.com"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-medium text-[#9499A6] mb-1.5">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full bg-[#090A0D] border border-white/[0.1] text-[#F2EFE9] rounded-xl px-3.5 py-2.5 text-sm focus:border-[#E8A23B] focus:outline-none focus:ring-1 focus:ring-[#E8A23B]/40 transition-all placeholder-[#5C6270]"
                    placeholder="Min 6 chars"
                  />
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#9499A6] mb-1.5">
                    Confirm
                  </label>
                  <input
                    id="reg-confirm"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="w-full bg-[#090A0D] border border-white/[0.1] text-[#F2EFE9] rounded-xl px-3.5 py-2.5 text-sm focus:border-[#E8A23B] focus:outline-none focus:ring-1 focus:ring-[#E8A23B]/40 transition-all placeholder-[#5C6270]"
                    placeholder="Repeat password"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#E8A23B] hover:bg-[#f0b152] disabled:opacity-60 disabled:cursor-not-allowed text-[#090A0D] font-semibold py-2.5 rounded-xl text-sm transition-colors inline-flex items-center justify-center gap-2"
              >
                {loading ? 'Creating account...' : 'Create Account'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            <GoogleSignInButton onCredential={handleGoogleCredential} text="signup_with" />

            <p className="text-center text-xs text-[#7D8494] mt-5">
              Already have an account?{' '}
              <Link to="/login" className="text-[#E8A23B] hover:text-[#f0b152] font-medium transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
