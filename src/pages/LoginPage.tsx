import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/features/auth/AuthContext';

/**
 * Private email/password authentication screen for Cheeku & Chikki.
 * Public signup is intentionally disabled.
 */
export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      if (!isConfigured) {
        setErrorMsg('Supabase is not configured yet. Please configure your .env file.');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });

      if (error) {
        throw error;
      }

      if (data.session) {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Decorative floating romantic elements */}
      <div className="absolute top-12 left-10 text-3xl opacity-30 select-none animate-romantic-float">
        🌸
      </div>
      <div className="absolute bottom-16 left-16 text-2xl opacity-30 select-none animate-bounce">
        🧸
      </div>
      <div className="absolute top-20 right-12 text-3xl opacity-30 select-none animate-pulse">
        ✨
      </div>
      <div className="absolute bottom-20 right-16 text-3xl opacity-30 select-none animate-romantic-float">
        🎀
      </div>

      {/* Main Login Card */}
      <div className="relative w-full max-w-md bg-white rounded-squircle-lg p-8 sm:p-10 shadow-romantic border border-scrapbook-pink-100 flex flex-col items-center">
        {/* Heart Icon Badge */}
        <div className="mb-4">
          <img
            src="/favicon.png"
            alt="Cheeku Loves Chikki"
            className="w-20 h-20 object-contain animate-pulse drop-shadow-romantic"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-scrapbook-dark text-center tracking-tight">
          Cheeku Loves Chikki
        </h1>
        <p className="text-xs sm:text-sm text-scrapbook-pink-500 font-medium text-center mt-1 flex items-center gap-1.5">
          <span>Our Romantic Scrapbook</span>
          <span>💗</span>
        </p>

        {/* Notice for Private 2-Person App */}
        <div className="mt-5 w-full bg-scrapbook-pink-50/70 border border-scrapbook-pink-200/80 rounded-2xl p-3.5 text-center flex items-center justify-center gap-2 text-xs text-scrapbook-dark font-medium">
          <ShieldCheck className="w-4 h-4 text-scrapbook-pink-500 shrink-0" />
          <span>Private romantic sanctuary for two lovers</span>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="mt-4 w-full bg-red-50 border border-red-200 text-red-600 text-xs rounded-2xl p-3.5 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="w-full mt-6 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-bold text-scrapbook-dark uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-scrapbook-softgray">
                <Mail className="w-4 h-4 text-scrapbook-pink-400" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@gmail.com"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-scrapbook-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 focus:border-transparent bg-white text-scrapbook-dark placeholder:text-gray-300 transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-scrapbook-dark uppercase tracking-wider mb-1.5">
              Secret Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-scrapbook-softgray">
                <Lock className="w-4 h-4 text-scrapbook-pink-400" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-scrapbook-pink-200 text-sm focus:outline-none focus:ring-2 focus:ring-scrapbook-pink-400 focus:border-transparent bg-white text-scrapbook-dark placeholder:text-gray-300 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full py-3 px-4 rounded-2xl bg-scrapbook-pink-500 hover:bg-scrapbook-pink-600 text-white font-semibold text-sm shadow-romantic transition-all duration-200 flex items-center justify-center gap-2 group disabled:opacity-50"
          >
            <span>{loading ? 'Opening the door...' : 'Enter Our World of Love'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>

        <p className="mt-6 text-[11px] text-scrapbook-softgray font-medium text-center">
          Authorized accounts only • Private romantic scrapbook 💗
        </p>
      </div>
    </div>
  );
};
