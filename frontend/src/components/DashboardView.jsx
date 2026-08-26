import React, { useState } from 'react';
import { 
  Flame, 
  Dumbbell, 
  Droplet, 
  PieChart, 
  TrendingUp, 
  Plus, 
  Minus, 
  RotateCcw,
  Sparkles, 
  RefreshCw,
  Calendar,
  BarChart2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid 
} from 'recharts';
import { decrementHydrationLog, resetHydrationLog } from '../services/api';

export default function DashboardView({ summary, onRefresh, onLogHydration, onNavigate }) {
  const [updatingWater, setUpdatingWater] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  if (!summary) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-3 text-emerald-400 font-semibold">
          <RefreshCw className="w-6 h-6 animate-spin" />
          <span>Loading Dashboard Summary...</span>
        </div>
      </div>
    );
  }

  const { calories, macros, hydration, forecast, user_profile } = summary;

  const handleAddGlass = async () => {
    setUpdatingWater(true);
    await onLogHydration(1);
    setUpdatingWater(false);
  };

  const handleMinusGlass = async () => {
    if (hydration.glasses_count <= 0) return;
    setUpdatingWater(true);
    try {
      await decrementHydrationLog();
      await onRefresh();
    } catch (err) {
      console.error("Error decrementing water:", err);
    } finally {
      setUpdatingWater(false);
    }
  };

  const handleResetWater = async () => {
    setUpdatingWater(true);
    try {
      await resetHydrationLog();
      await onRefresh();
      setShowResetConfirm(false);
    } catch (err) {
      console.error("Error resetting water:", err);
    } finally {
      setUpdatingWater(false);
    }
  };

  const calPercent = Math.min(100, Math.round((calories.consumed / (calories.target || 2000)) * 100));
  const proteinPercent = Math.min(100, Math.round((macros.protein.consumed / (macros.protein.target || 1)) * 100));
  const carbsPercent = Math.min(100, Math.round((macros.carbs.consumed / (macros.carbs.target || 1)) * 100));
  const fatsPercent = Math.min(100, Math.round((macros.fats.consumed / (macros.fats.target || 1)) * 100));

  // Weekly Trend Chart Data strictly driven by backend database API
  const weeklyData = summary.weekly_history || [];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Namaste, {user_profile?.diet_preference || 'Desi'} Champion!</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Daily Macro & Calorie Overview
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm">
              Daily Energy Target: <span className="text-emerald-400 font-bold">{calories.target} kcal</span> | Current Weight: <span className="text-white font-semibold">{user_profile?.weight_kg} kg</span> (Target: {user_profile?.target_weight_kg} kg)
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => onNavigate('logger')}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Log Meal</span>
            </button>
            <button
              onClick={() => onNavigate('fitness')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs sm:text-sm border border-slate-700/80 flex items-center space-x-2 transition-all active:scale-95"
            >
              <Dumbbell className="w-4 h-4 text-emerald-400" />
              <span>Log Workout</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Metric Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Calorie Balance Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-saffron-500/10 text-saffron-400">
                <Flame className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Net Calorie Balance</h3>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {calories.net < 0 ? `${calories.target} kcal target remaining` : `${calories.remaining} kcal left`}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-2">
            <div className="text-3xl font-extrabold text-white tracking-tight">
              {calories.net < 0 ? 0 : calories.net} <span className="text-sm font-normal text-slate-400">/ {calories.target} kcal</span>
            </div>
            {calories.net < 0 && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center space-x-1">
                <Sparkles className="w-3 h-3 inline" />
                <span>{Math.abs(Math.round(calories.net))} kcal Deficit</span>
              </span>
            )}
          </div>

          <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
            <div 
              className="bg-gradient-to-r from-emerald-500 to-saffron-500 h-full transition-all duration-500 rounded-full"
              style={{ width: `${calPercent}%` }}
            ></div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 text-xs border-t border-slate-800/80">
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
              <span className="text-slate-400">Food Intake:</span>
              <div className="font-bold text-emerald-400 text-sm mt-0.5">{calories.consumed} kcal</div>
            </div>
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
              <span className="text-slate-400">Workout Burn:</span>
              <div className="font-bold text-saffron-400 text-sm mt-0.5">-{calories.burned} kcal</div>
            </div>
          </div>
        </div>

        {/* Desi Macro Targets */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4 md:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                <PieChart className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Macro Targets (50C / 25P / 25F)</h3>
            </div>
            <span className="text-xs text-slate-400">Optimal Nutrition Balance</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* Protein */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs leading-snug">
                <span className="font-bold text-emerald-400 shrink-0">Protein</span>
                <span className="text-slate-400 font-mono text-[11px] whitespace-nowrap">{macros.protein.consumed}g / {macros.protein.target}g</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800/50">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${proteinPercent}%` }}
                ></div>
              </div>
              <p className="text-[11px] text-slate-400/80 leading-normal">Paneer, Dal, Soya, Eggs, Chicken</p>
            </div>

            {/* Carbs */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs leading-snug">
                <span className="font-bold text-amber-400 shrink-0">Carbohydrates</span>
                <span className="text-slate-400 font-mono text-[11px] whitespace-nowrap">{macros.carbs.consumed}g / {macros.carbs.target}g</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800/50">
                <div 
                  className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${carbsPercent}%` }}
                ></div>
              </div>
              <p className="text-[11px] text-slate-400/80 leading-normal">Roti, Rice, Millets, Poha</p>
            </div>

            {/* Fats */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs leading-snug">
                <span className="font-bold text-rose-400 shrink-0">Healthy Fats</span>
                <span className="text-slate-400 font-mono text-[11px] whitespace-nowrap">{macros.fats.consumed}g / {macros.fats.target}g</span>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden border border-slate-800/50">
                <div 
                  className="bg-rose-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${fatsPercent}%` }}
                ></div>
              </div>
              <p className="text-[11px] text-slate-400/80 leading-normal">Ghee, Mustard Oil, Nuts, Seeds</p>
            </div>

          </div>
        </div>

      </section>

      {/* Interactive Weekly Calorie Intake vs Workout Burn Chart */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <BarChart2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Weekly Calorie Intake vs. Workout Burn</h3>
              <p className="text-xs text-slate-400">7-Day Energy Balance Comparison</p>
            </div>
          </div>
          <span className="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            Last 7 Days Trend
          </span>
        </div>

        <div className="h-64 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" stroke="#94a3b8" tick={{ fontSize: 12 }} />
              <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#fff', fontSize: '12px' }}
                itemStyle={{ color: '#34d399' }}
              />
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
              <Bar dataKey="intake" name="Calorie Intake (kcal)" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="burn" name="Workout Burn (kcal)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Hydration Counter & Forecast Banner */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Interactive Hydration Tracker */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <Droplet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Daily Hydration Log</h3>
                <p className="text-xs text-slate-400">Goal: {hydration.target_glasses} glasses ({hydration.target_ml} ml)</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleMinusGlass}
                disabled={updatingWater || hydration.glasses_count <= 0}
                title="Remove 1 glass (250ml)"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition-all active:scale-95 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>

              <button
                onClick={handleAddGlass}
                disabled={updatingWater}
                title="Add 1 glass (250ml)"
                className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-xs font-bold flex items-center space-x-1 transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Add Glass</span>
              </button>

              <button
                onClick={() => setShowResetConfirm(true)}
                disabled={updatingWater || hydration.glasses_count <= 0}
                title="Reset Today's Water Count"
                className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 border border-slate-700/80 transition-all active:scale-95 disabled:opacity-40"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Reset Confirmation Overlay */}
          {showResetConfirm && (
            <div className="bg-rose-950/60 border border-rose-500/30 rounded-xl p-3 flex items-center justify-between text-xs text-rose-200 animate-fadeIn">
              <span>Reset today's water log to 0 glasses?</span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleResetWater}
                  className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold"
                >
                  Yes, Reset
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1 rounded bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-cyan-400">{hydration.glasses_count}</span>
            <span className="text-slate-400 text-sm font-medium">/ {hydration.target_glasses} glasses</span>
            <span className="text-slate-500 text-xs ml-auto">({hydration.total_ml} ml recorded)</span>
          </div>

          {/* Visual Glass Icons Grid */}
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 pt-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className={`h-8 rounded-lg flex items-center justify-center border transition-all ${
                  i < hydration.glasses_count 
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300 shadow-sm shadow-cyan-500/20 scale-105' 
                    : 'bg-slate-950 border-slate-800 text-slate-700'
                }`}
              >
                <Droplet className="w-3.5 h-3.5" />
              </div>
            ))}
          </div>
        </div>

        {/* Milestone Forecast Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Weight Trajectory Goal</h3>
                <p className="text-xs text-slate-400">Caloric Deficit Forecast</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('forecast')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center space-x-1"
            >
              <span>View Roadmap</span>
              <TrendingUp className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
              <span className="text-xs text-slate-400">Target Completion Date:</span>
              <div className="text-base font-bold text-emerald-400 mt-1 flex items-center space-x-1.5">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <span>{forecast?.estimated_target_date || 'N/A'}</span>
              </div>
            </div>

            <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80">
              <span className="text-xs text-slate-400">Estimated Duration:</span>
              <div className="text-base font-bold text-white mt-1">
                {forecast?.days_to_goal || 0} days
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-400 bg-slate-950/40 p-3 rounded-xl border border-slate-800/60 flex items-center justify-between">
            <span>Weekly Progress Rate:</span>
            <span className="font-bold text-emerald-400">{forecast?.weekly_rate_kg || 0.5} kg / week</span>
          </div>
        </div>

      </section>
    </div>
  );
}
