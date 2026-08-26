import React, { useState } from 'react';
import { 
  Sparkles, 
  User, 
  Flame, 
  Activity, 
  Target, 
  ArrowRight, 
  RefreshCw, 
  CheckCircle2,
  TrendingDown,
  Scale,
  Dumbbell
} from 'lucide-react';
import { createOrUpdateProfile } from '../services/api';

export default function OnboardingModal({ userProfile, onComplete }) {
  const [formData, setFormData] = useState({
    id: userProfile?.id || null,
    age: userProfile?.age || 25,
    gender: userProfile?.gender || 'Male',
    height_cm: userProfile?.height_cm || 170.0,
    weight_kg: userProfile?.weight_kg || 70.0,
    target_weight_kg: userProfile?.target_weight_kg || 65.0,
    activity_level: userProfile?.activity_level || 'Moderately Active',
    diet_preference: userProfile?.diet_preference || 'Veg'
  });

  const [fitnessGoal, setFitnessGoal] = useState('Weight Loss');
  const [submitting, setSubmitting] = useState(false);

  // Real-Time Reactive BMR & TDEE Calculations
  const age = parseInt(formData.age) || 25;
  const weight = parseFloat(formData.weight_kg) || 70.0;
  const height = parseFloat(formData.height_cm) || 170.0;
  const isMale = formData.gender === 'Male';
  const bmr = isMale
    ? (10 * weight) + (6.25 * height) - (5 * age) + 5
    : (10 * weight) + (6.25 * height) - (5 * age) - 161;

  const multipliers = {
    'Sedentary': 1.2,
    'Lightly Active': 1.375,
    'Moderately Active': 1.55,
    'Very Active': 1.725,
    'Extra Active': 1.9
  };
  const mult = multipliers[formData.activity_level] || 1.55;
  const tdee = Math.round(bmr * mult);

  let calorieOffset = -400;
  if (fitnessGoal === 'Muscle Gain') calorieOffset = 300;
  else if (fitnessGoal === 'Maintain Weight') calorieOffset = 0;

  const dailyBudget = Math.max(1200, tdee + calorieOffset);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        fitness_goal: fitnessGoal,
        daily_calorie_target: dailyBudget,
        is_onboarded: true
      };
      const updated = await createOrUpdateProfile(payload);
      if (onComplete) onComplete(updated);
    } catch (err) {
      console.error("Onboarding submission failed:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-50 flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6 my-8 relative">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-2">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Welcome to DesiFit! 🌾
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Let's set up your personalized profile for accurate BMR, TDEE, macronutrient targets, and AI meal planning.
          </p>
        </div>

        {/* Live BMR / TDEE Preview Cards */}
        <div className="grid grid-cols-3 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-center">
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase">BMR Rate</div>
            <div className="text-base sm:text-lg font-extrabold text-amber-400">{Math.round(bmr)} <span className="text-[10px] text-slate-500">kcal</span></div>
          </div>
          <div className="border-x border-slate-800">
            <div className="text-[10px] text-slate-400 font-bold uppercase">TDEE Target</div>
            <div className="text-base sm:text-lg font-extrabold text-teal-400">{tdee} <span className="text-[10px] text-slate-500">kcal</span></div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase">Daily Budget</div>
            <div className="text-base sm:text-lg font-extrabold text-emerald-400">~{dailyBudget} <span className="text-[10px] text-slate-500">kcal</span></div>
          </div>
        </div>

        {/* Onboarding Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Age */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-semibold">Age (Years):</label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>

            {/* Gender */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-semibold">Gender:</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            {/* Height */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-semibold">Height (cm):</label>
              <input
                type="number"
                step="0.5"
                value={formData.height_cm}
                onChange={(e) => setFormData({ ...formData, height_cm: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>

            {/* Current Weight */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-semibold">Current Weight (kg):</label>
              <input
                type="number"
                step="0.1"
                value={formData.weight_kg}
                onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>

            {/* Target Weight */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-semibold">Target Weight (kg):</label>
              <input
                type="number"
                step="0.1"
                value={formData.target_weight_kg}
                onChange={(e) => setFormData({ ...formData, target_weight_kg: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>

            {/* Diet Preference */}
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-semibold">Diet Preference:</label>
              <select
                value={formData.diet_preference}
                onChange={(e) => setFormData({ ...formData, diet_preference: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500"
              >
                <option value="Veg">Vegetarian (Veg)</option>
                <option value="Non-Veg">Non-Vegetarian (Non-Veg)</option>
                <option value="Eggetarian">Eggetarian</option>
                <option value="Vegan">Vegan</option>
              </select>
            </div>

          </div>

          {/* Activity Level Selector */}
          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-semibold">Daily Activity Level:</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { name: 'Sedentary', desc: 'Little/no exercise' },
                { name: 'Lightly Active', desc: '1-3 days/wk' },
                { name: 'Moderately Active', desc: '3-5 days/wk' },
                { name: 'Very Active', desc: '6-7 days/wk' },
                { name: 'Extra Active', desc: 'Hard physical job' }
              ].map(item => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setFormData({ ...formData, activity_level: item.name })}
                  className={`p-2.5 rounded-xl text-left border transition-all ${
                    formData.activity_level === item.name
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-xs font-bold leading-tight">{item.name}</div>
                  <div className="text-[9px] text-slate-500 mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Primary CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm sm:text-base flex items-center justify-center space-x-2 transition-all shadow-xl shadow-emerald-500/20 active:scale-95 disabled:opacity-50 mt-4"
          >
            {submitting ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            <span>{submitting ? 'Setting up profile...' : '✨ Complete Setup & Start My Journey'}</span>
          </button>
        </form>

      </div>
    </div>
  );
}
