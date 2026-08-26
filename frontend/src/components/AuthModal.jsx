import React, { useState, useEffect } from 'react';
import { X, Lock, Mail, User, Sparkles, ArrowRight, Dumbbell, AlertCircle, CheckCircle2, ShieldCheck, Heart, Target } from 'lucide-react';
import { loginUser, registerUser } from '../services/api';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, initialLoginMode = true }) {
  const [isLoginMode, setIsLoginMode] = useState(initialLoginMode);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dietPreference, setDietPreference] = useState('Veg');
  const [fitnessGoal, setFitnessGoal] = useState('Fat Loss');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    setIsLoginMode(initialLoginMode);
    setErrorMsg(null);
  }, [initialLoginMode, isOpen]);

  if (!isOpen) return null;

  const handleQuickDemoLogin = async (demoEmail) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await loginUser({
        email: demoEmail,
        password: 'demo123'
      });
      if (res.status === 'success') {
        onAuthSuccess(res.user, res.profile);
        onClose();
      } else {
        setErrorMsg(res.message || 'Demo login failed');
      }
    } catch (err) {
      setErrorMsg('Unable to connect to authentication service. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      if (isLoginMode) {
        // Login Flow
        const res = await loginUser({
          email: emailOrUsername,
          password: password
        });

        if (res.status === 'success') {
          onAuthSuccess(res.user, res.profile);
          onClose();
        } else {
          setErrorMsg(res.message || 'Invalid email/username or password.');
        }
      } else {
        // Register Flow
        if (password !== confirmPassword) {
          setErrorMsg('Passwords do not match. Please verify your password.');
          setLoading(false);
          return;
        }

        const username = emailOrUsername.includes('@') ? emailOrUsername.split('@')[0] : emailOrUsername;
        const res = await registerUser({
          email: emailOrUsername.includes('@') ? emailOrUsername : `${emailOrUsername}@desifit.in`,
          username: username.toLowerCase().replace(/\s+/g, ''),
          password: password,
          first_name: fullName || 'User',
          diet_preference: dietPreference,
          activity_level: fitnessGoal === 'Fat Loss' ? 'Lightly Active' : fitnessGoal === 'Muscle Gain' ? 'Very Active' : 'Moderately Active'
        });

        if (res.status === 'success') {
          onAuthSuccess(res.user, res.profile);
          onClose();
        } else {
          setErrorMsg(res.message || 'Account registration failed.');
        }
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Authentication error. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg overflow-y-auto max-h-[90vh] rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-slate-800 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Dumbbell className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">DesiFit Account</span>
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">
            {isLoginMode ? 'Welcome Back' : 'Create Your Account'}
          </h2>
          <p className="text-xs text-slate-400">
            {isLoginMode ? 'Log in to access your logs & nutrition targets' : 'Personalize your Indian diet preferences & fitness goals'}
          </p>
        </div>

        {/* Prominent Tab Switcher */}
        <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800">
          <button
            type="button"
            onClick={() => { setIsLoginMode(true); setErrorMsg(null); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
              isLoginMode
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => { setIsLoginMode(false); setErrorMsg(null); }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
              !isLoginMode
                ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign Up / Register
          </button>
        </div>

        {/* 1-Click Quick Demo Profiles (Visible in BOTH Login & Register Mode) */}
        <div className="bg-slate-950/80 border border-emerald-500/20 rounded-2xl p-4 space-y-3">
          <div className="flex items-center space-x-2 text-xs font-bold text-emerald-400">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>1-Click Demo Profiles (Instant Test Access):</span>
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleQuickDemoLogin('priya@desifit.in')}
              disabled={loading}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-left border border-slate-800 hover:border-emerald-500/50 flex items-center justify-between text-slate-200 transition-all active:scale-95 disabled:opacity-50"
            >
              <div>
                <span className="font-bold text-white">Login as Priya</span>
                <span className="text-emerald-400 ml-2 font-medium">(Veg / Fat Loss)</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemoLogin('rahul@desifit.in')}
              disabled={loading}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-left border border-slate-800 hover:border-saffron-500/50 flex items-center justify-between text-slate-200 transition-all active:scale-95 disabled:opacity-50"
            >
              <div>
                <span className="font-bold text-white">Login as Rahul</span>
                <span className="text-saffron-400 ml-2 font-medium">(Non-Veg / Muscle Gain)</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-saffron-400" />
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemoLogin('ananya@desifit.in')}
              disabled={loading}
              className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-left border border-slate-800 hover:border-teal-500/50 flex items-center justify-between text-slate-200 transition-all active:scale-95 disabled:opacity-50"
            >
              <div>
                <span className="font-bold text-white">Login as Ananya</span>
                <span className="text-teal-400 ml-2 font-medium">(Vegan / Wellness)</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-teal-400" />
            </button>
          </div>
        </div>

        <div className="relative flex items-center justify-center my-2">
          <div className="w-full border-t border-slate-800"></div>
          <span className="bg-slate-900 px-3 text-[11px] text-slate-500 uppercase tracking-wider">or custom account</span>
        </div>

        {/* Dynamic Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* Register Mode Specific Field: Full Name */}
          {!isLoginMode && (
            <div className="space-y-1">
              <label className="text-slate-400 font-semibold">Full Name:</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          {/* Email / Username Field */}
          <div className="space-y-1">
            <label className="text-slate-400 font-semibold">
              {isLoginMode ? 'Email or Username:' : 'Email Address:'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder={isLoginMode ? "email@domain.com or username" : "name@example.com"}
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="space-y-1">
            <label className="text-slate-400 font-semibold">Password:</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Register Mode Specific Fields: Confirm Password, Diet Preference, Fitness Goal */}
          {!isLoginMode && (
            <>
              <div className="space-y-1">
                <label className="text-slate-400 font-semibold">Confirm Password:</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label className="text-slate-400 font-semibold">Diet Preference:</label>
                  <select
                    value={dietPreference}
                    onChange={(e) => setDietPreference(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Veg">Vegetarian (Veg)</option>
                    <option value="Non-Veg">Non-Vegetarian (Non-Veg)</option>
                    <option value="Eggetarian">Eggetarian</option>
                    <option value="Vegan">Vegan</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-400 font-semibold">Fitness Goal:</label>
                  <select
                    value={fitnessGoal}
                    onChange={(e) => setFitnessGoal(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Fat Loss">Fat Loss</option>
                    <option value="Muscle Gain">Muscle Gain</option>
                    <option value="Maintenance">Maintenance / Wellness</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Processing...' : (isLoginMode ? 'Log In' : 'Create Account')}
          </button>
        </form>

        {/* Bottom Mode Switch Link */}
        <div className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800/60">
          {isLoginMode ? "Don't have an account?" : "Already have an account?"}{' '}
          <button
            type="button"
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setErrorMsg(null);
            }}
            className="text-emerald-400 font-bold hover:underline ml-1"
          >
            {isLoginMode ? 'Sign Up / Register' : 'Log In'}
          </button>
        </div>

      </div>
    </div>
  );
}
