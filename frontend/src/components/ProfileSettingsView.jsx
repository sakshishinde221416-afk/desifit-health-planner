import React, { useState, useEffect } from 'react';
import { 
  User, 
  Activity, 
  CheckCircle2, 
  Save, 
  Flame, 
  RefreshCw, 
  Target, 
  TrendingDown, 
  Scale, 
  Dumbbell,
  PieChart
} from 'lucide-react';
import { createOrUpdateProfile } from '../services/api';

export default function ProfileSettingsView({ userProfile, onProfileUpdated, onToast }) {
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
  const [saving, setSaving] = useState(false);
  const [localToast, setLocalToast] = useState(null);

  useEffect(() => {
    if (userProfile) {
      const curW = parseFloat(userProfile.weight_kg || 70.0);
      const tarW = parseFloat(userProfile.target_weight_kg || 65.0);
      const defaultGoal = tarW < curW ? 'Weight Loss' : (tarW > curW ? 'Muscle Gain' : 'Maintain Weight');

      setFormData({
        id: userProfile.id || null,
        age: userProfile.age || 25,
        gender: userProfile.gender || 'Male',
        height_cm: userProfile.height_cm || 170.0,
        weight_kg: userProfile.weight_kg || 70.0,
        target_weight_kg: userProfile.target_weight_kg || 65.0,
        activity_level: userProfile.activity_level || 'Moderately Active',
        diet_preference: userProfile.diet_preference || 'Veg'
      });
      setFitnessGoal(userProfile.fitness_goal || defaultGoal);
    }
  }, [userProfile]);

  // Real-Time Reactive BMR Calculation (Mifflin-St Jeor)
  const age = parseInt(formData.age) || 25;
  const weight = parseFloat(formData.weight_kg) || 70.0;
  const targetWeight = parseFloat(formData.target_weight_kg) || 65.0;
  const height = parseFloat(formData.height_cm) || 170.0;
  const isMale = formData.gender === 'Male';
  const bmr = isMale
    ? (10 * weight) + (6.25 * height) - (5 * age) + 5
    : (10 * weight) + (6.25 * height) - (5 * age) - 161;

  // Real-Time Reactive TDEE Calculation
  const multipliers = {
    'Sedentary': 1.2,
    'Lightly Active': 1.375,
    'Moderately Active': 1.55,
    'Very Active': 1.725,
    'Extra Active': 1.9
  };
  const mult = multipliers[formData.activity_level] || 1.55;
  const tdee = Math.round(bmr * mult);

  // Real-Time Calorie Budget Calculation
  let calorieOffset = 0;
  if (fitnessGoal === 'Weight Loss') calorieOffset = -400;
  else if (fitnessGoal === 'Muscle Gain') calorieOffset = 300;

  const dailyBudget = Math.max(1200, tdee + calorieOffset);

  // Macro Breakdown (50% Carbs, 25% Protein, 25% Fats)
  const carbsG = Math.round((dailyBudget * 0.50) / 4);
  const proteinG = Math.round((dailyBudget * 0.25) / 4);
  const fatsG = Math.round((dailyBudget * 0.25) / 9);

  const triggerToast = (msg) => {
    setLocalToast(msg);
    if (onToast) onToast(msg);
    setTimeout(() => {
      setLocalToast(null);
    }, 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...formData,
        fitness_goal: fitnessGoal,
        daily_calorie_target: dailyBudget
      };
      const updated = await createOrUpdateProfile(payload);
      triggerToast("Profile & macro targets updated! 🎉");
      if (onProfileUpdated) onProfileUpdated(updated);
    } catch (err) {
      console.error("Error saving profile:", err);
      triggerToast("Failed to update profile settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn max-w-4xl mx-auto relative">
      {/* Floating Top-Right Toast Notification */}
      {localToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center space-x-2.5 px-4 py-3 rounded-2xl bg-slate-900/95 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-bold shadow-2xl backdrop-blur-xl animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{localToast}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
          <User className="w-6 h-6 text-emerald-400" />
          <span>Profile & Target Preferences</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Customize biometric measurements, target weight, activity factor, and dietary preference
        </p>
      </div>

      {/* Real-time BMR, TDEE, & Calorie Budget Live Preview Badges */}
      <section className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        {/* BMR */}
        <div className="flex items-center space-x-4">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase">Instant BMR Rate</span>
            <div className="text-2xl font-extrabold text-white font-mono">{Math.round(bmr)} <span className="text-xs font-normal text-slate-400">kcal/day</span></div>
            <p className="text-[11px] text-slate-500">Mifflin-St Jeor Basal Rate</p>
          </div>
        </div>

        {/* TDEE */}
        <div className="flex items-center space-x-4 md:border-l md:border-slate-800 md:pl-6">
          <div className="p-3 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase">TDEE Maintenance</span>
            <div className="text-2xl font-extrabold text-teal-400 font-mono">{tdee} <span className="text-xs font-normal text-slate-400">kcal/day</span></div>
            <p className="text-[11px] text-slate-500">Activity Multiplier ({mult}x)</p>
          </div>
        </div>

        {/* Calorie Budget & Macro Breakdown */}
        <div className="flex items-center space-x-4 md:border-l md:border-slate-800 md:pl-6">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase">Daily Calorie Budget</span>
            <div className="text-2xl font-extrabold text-emerald-400 font-mono">~{dailyBudget} <span className="text-xs font-normal text-slate-400">kcal/day</span></div>
            <p className="text-[11px] text-slate-500">Goal: {fitnessGoal} ({calorieOffset >= 0 ? `+${calorieOffset}` : calorieOffset} kcal)</p>
          </div>
        </div>
      </section>

      {/* Target Macro Breakdown Pill Row */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 text-slate-300">
          <PieChart className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Scientific Macro Distribution based on your target calorie budget:</span>
        </div>

        <div className="flex items-center space-x-2 font-mono">
          <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold">
            🍞 Carbs: {carbsG}g (50%)
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold">
            💪 Protein: {proteinG}g (25%)
          </span>
          <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold">
            🥑 Fats: {fatsG}g (25%)
          </span>
        </div>
      </section>

      {/* Settings Form */}
      <form onSubmit={handleSubmit} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl backdrop-blur-md space-y-6">
        
        {/* Primary Fitness Goal Selector */}
        <div className="space-y-3">
          <label className="text-xs text-slate-400 font-semibold">Primary Fitness Goal:</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'Weight Loss', label: 'Weight Loss', desc: '-400 kcal deficit', icon: TrendingDown, color: 'text-emerald-400' },
              { id: 'Maintain Weight', label: 'Maintain Weight', desc: '0 kcal balance', icon: Scale, color: 'text-teal-400' },
              { id: 'Muscle Gain', label: 'Muscle Gain', desc: '+300 kcal surplus', icon: Dumbbell, color: 'text-amber-400' },
            ].map(item => {
              const Icon = item.icon;
              const active = fitnessGoal === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFitnessGoal(item.id)}
                  className={`p-4 rounded-xl text-left border transition-all flex items-center space-x-3 ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-md shadow-emerald-500/10'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className={`p-2 rounded-lg bg-slate-900 border border-slate-800 ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">{item.label}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">{item.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          
          {/* Age */}
          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-semibold">Age (Years):</label>
            <input
              type="number"
              value={formData.age}
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          {/* Gender */}
          <div className="space-y-2">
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

          {/* Height (cm) */}
          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-semibold">Height (cm):</label>
            <input
              type="number"
              step="0.5"
              value={formData.height_cm}
              onChange={(e) => setFormData({ ...formData, height_cm: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          {/* Current Weight (kg) */}
          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-semibold">Current Weight (kg):</label>
            <input
              type="number"
              step="0.5"
              value={formData.weight_kg}
              onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          {/* Target Weight (kg) */}
          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-semibold">Target Weight (kg):</label>
            <input
              type="number"
              step="0.5"
              value={formData.target_weight_kg}
              onChange={(e) => setFormData({ ...formData, target_weight_kg: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          {/* Diet Preference */}
          <div className="space-y-2">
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
        <div className="space-y-2 pt-2">
          <label className="text-xs text-slate-400 font-semibold">Daily Activity Level:</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {[
              { name: 'Sedentary', desc: 'Little to no exercise' },
              { name: 'Lightly Active', desc: 'Light exercise 1-3 days/wk' },
              { name: 'Moderately Active', desc: 'Moderate exercise 3-5 days/wk' },
              { name: 'Very Active', desc: 'Hard exercise 6-7 days/wk' },
              { name: 'Extra Active', desc: 'Very hard physical job/training' }
            ].map(item => (
              <button
                key={item.name}
                type="button"
                onClick={() => setFormData({ ...formData, activity_level: item.name })}
                className={`p-3 rounded-xl text-left border transition-all ${
                  formData.activity_level === item.name
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/10'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <div className="text-xs font-bold">{item.name}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{item.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Form Actions */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50 shrink-0"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving Settings...' : 'Save Profile Settings'}</span>
          </button>
        </div>

      </form>
    </div>
  );
}
