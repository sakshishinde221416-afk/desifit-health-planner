import React, { useState, useEffect } from 'react';
import { 
  Dumbbell, 
  Plus, 
  Activity, 
  Sparkles, 
  RefreshCw, 
  CheckCircle2, 
  Zap, 
  Flame, 
  Trash2, 
  ArrowRight,
  Clock
} from 'lucide-react';
import { getWorkoutLogs, addWorkoutLog, deleteWorkoutLog, getAIWorkoutSuggestions } from '../services/api';

export default function FitnessTrackerView({ userProfile, onWorkoutLogged, onToast }) {
  const [workoutType, setWorkoutType] = useState('Cardio');
  const [durationMins, setDurationMins] = useState(30);
  const [notes, setNotes] = useState('');
  const [estimatedCalories, setEstimatedCalories] = useState(210);
  const [submitting, setSubmitting] = useState(false);
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  
  // AI Workout Suggestions State
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [localToast, setLocalToast] = useState(null);

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const logs = await getWorkoutLogs();
      setWorkoutHistory(logs || []);
    } catch (err) {
      console.error("Error fetching workout logs:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchAISuggestions = async (isRegenerate = false) => {
    setLoadingSuggestions(true);
    try {
      const res = await getAIWorkoutSuggestions(
        userProfile?.fitness_goal || 'Weight Loss',
        userProfile?.weight_kg || 70.0,
        400.0,
        'General'
      );
      if (res && res.suggestions) {
        setSuggestions(res.suggestions);
        if (isRegenerate) {
          triggerToast("✨ Generated 3 fresh workout routines!");
        }
      }
    } catch (err) {
      console.error("Failed to fetch AI suggestions:", err);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    fetchAISuggestions(false);
  }, []);

  // Real-Time Auto-Calculation of Calorie Burn
  useEffect(() => {
    const met = workoutType === 'Cardio' ? 8.0 : workoutType === 'HIIT' ? 9.0 : workoutType === 'Strength' ? 5.0 : 3.0;
    const weight = userProfile?.weight_kg || 70.0;
    const est = Math.round(met * weight * (durationMins / 60));
    setEstimatedCalories(est);
  }, [workoutType, durationMins, userProfile]);

  const triggerToast = (msg) => {
    setLocalToast(msg);
    if (onToast) onToast(msg);
    setTimeout(() => {
      setLocalToast(null);
    }, 3000);
  };

  const handleUseSuggestion = (sugg) => {
    setWorkoutType(sugg.activity_type || 'HIIT');
    setDurationMins(sugg.duration_mins || 20);
    const exerciseSummary = Array.isArray(sugg.exercises) ? sugg.exercises.join(', ') : '';
    setNotes(exerciseSummary ? `Includes: ${exerciseSummary}` : sugg.title);
    triggerToast(`Applied "${sugg.title}" workout! 🏋️`);
  };

  const handleLogWorkout = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addWorkoutLog({
        workout_type: workoutType,
        duration_mins: parseInt(durationMins),
        calories_burned: estimatedCalories,
        notes: notes,
        date: new Date().toISOString().split('T')[0]
      });
      triggerToast(`Saved ${workoutType} session (${durationMins} mins, ${estimatedCalories} kcal burned)! 🔥`);
      setNotes('');
      await fetchHistory();
      if (onWorkoutLogged) onWorkoutLogged();
    } catch (err) {
      console.error("Failed to save workout session:", err);
      triggerToast('Unable to save workout session. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (id, type) => {
    try {
      await deleteWorkoutLog(id);
      setWorkoutHistory(prev => prev.filter(item => item.id !== id));
      triggerToast(`Deleted ${type || 'workout'} entry.`);
      if (onWorkoutLogged) onWorkoutLogged();
    } catch (err) {
      console.error("Failed to delete workout log:", err);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn relative">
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
          <Dumbbell className="w-6 h-6 text-emerald-400" />
          <span>Smart Workout Tracker & AI Coach</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Real-time energy expenditure auto-calculator tailored to your MET profile & AI workout recommendations
        </p>
      </div>

      {/* Section: Gemini AI Workout Recommendations */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-extrabold text-white">✨ Gemini AI Workout Recommendations</h3>
          </div>
          <button
            onClick={() => fetchAISuggestions(true)}
            disabled={loadingSuggestions}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-xs text-slate-300 hover:text-white transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${loadingSuggestions ? 'animate-spin' : ''}`} />
            <span>Regenerate Suggestions</span>
          </button>
        </div>

        {loadingSuggestions ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-3 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="w-16 h-5 bg-slate-800 rounded"></div>
                  <div className="w-20 h-5 bg-slate-800 rounded"></div>
                </div>
                <div className="w-3/4 h-5 bg-slate-800 rounded"></div>
                <div className="w-1/2 h-4 bg-slate-900 rounded"></div>
                <div className="space-y-1.5 pt-2">
                  <div className="w-full h-3 bg-slate-900 rounded"></div>
                  <div className="w-5/6 h-3 bg-slate-900 rounded"></div>
                  <div className="w-4/6 h-3 bg-slate-900 rounded"></div>
                </div>
                <div className="w-full h-8 bg-slate-900 rounded-lg mt-3"></div>
              </div>
            ))}
          </div>
        ) : suggestions.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
            Click "Regenerate Suggestions" to receive AI personalized workouts!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {suggestions.map((sugg, idx) => (
              <div key={idx} className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:border-emerald-500/30 transition-all space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      {sugg.activity_type}
                    </span>
                    <span className="text-xs font-extrabold text-amber-400 font-mono flex items-center space-x-1">
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                      <span>~{sugg.target_burn_kcal} kcal</span>
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white leading-tight">{sugg.title}</h4>
                  <div className="text-[11px] text-slate-400 flex items-center space-x-1 font-mono">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>Duration: {sugg.duration_mins} mins</span>
                  </div>

                  {Array.isArray(sugg.exercises) && sugg.exercises.length > 0 && (
                    <ul className="space-y-1 text-[11px] text-slate-300 pt-1">
                      {sugg.exercises.slice(0, 3).map((ex, i) => (
                        <li key={i} className="flex items-start space-x-1.5">
                          <span className="text-emerald-400">•</span>
                          <span>{ex}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {sugg.why_recommended && (
                    <p className="text-[10px] text-slate-400 italic bg-slate-900/50 p-2 rounded border border-slate-800/40">
                      "{sugg.why_recommended}"
                    </p>
                  )}
                </div>

                <button
                  onClick={() => handleUseSuggestion(sugg)}
                  className="w-full py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center space-x-1.5 transition-all active:scale-95 mt-2"
                >
                  <span>Use This Workout</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Workout Form & Auto-Calculator */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-5">
            
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Zap className="w-5 h-5 text-emerald-400" />
                <span>Real-Time Workout Burn Auto-Calculator</span>
              </h3>
              <span className="text-xs text-emerald-400 font-medium bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                Live MET Formula
              </span>
            </div>

            {/* Workout Type Selector */}
            <div className="space-y-2">
              <label className="text-xs text-slate-400 font-semibold">Select Activity / Workout Type:</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { name: 'Cardio', label: 'Cardio / Running' },
                  { name: 'Strength', label: 'Strength Training' },
                  { name: 'Yoga', label: 'Surya Namaskar / Yoga' },
                  { name: 'HIIT', label: 'High Intensity HIIT' }
                ].map(item => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setWorkoutType(item.name)}
                    className={`p-3 rounded-xl text-xs font-bold transition-all border text-left ${
                      workoutType === item.name
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/10'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration Input & Quick Chips */}
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <label className="text-slate-400 font-semibold">Workout Duration (Minutes):</label>
                <span className="text-emerald-400 font-bold font-mono text-sm">{durationMins} mins</span>
              </div>

              {/* Quick Duration Chips */}
              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-400 font-semibold shrink-0">Quick Preset:</span>
                <div className="flex items-center space-x-1.5">
                  {[15, 30, 45, 60].map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDurationMins(m)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold font-mono transition-all border ${
                        durationMins === m
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>

              {/* Range Slider */}
              <input
                type="range"
                min="10"
                max="180"
                step="5"
                value={durationMins}
                onChange={(e) => setDurationMins(parseInt(e.target.value))}
                className="w-full accent-emerald-500 bg-slate-950 cursor-pointer"
              />
            </div>

            {/* Live Real-Time Calculated Output Box */}
            <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-5 space-y-2 shadow-xl animate-fadeIn">
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-300 font-semibold flex items-center space-x-1.5">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span>Estimated Energy Burned:</span>
                </span>
                <span className="text-emerald-400 font-semibold font-mono">Live MET Formula</span>
              </div>
              <div className="text-3xl font-extrabold text-white tracking-tight flex items-baseline space-x-2">
                <span className="text-amber-400 font-mono">🔥 ~{estimatedCalories}</span>
                <span className="text-base font-normal text-slate-400">kcal burned</span>
              </div>
              <p className="text-[11px] text-slate-400">
                Personalized calculation based on profile ({userProfile?.weight_kg || 70} kg bodyweight) for {durationMins} mins of {workoutType}.
              </p>
            </div>

            {/* Log Session Form */}
            <form onSubmit={handleLogWorkout} className="pt-2 space-y-4">
              <div className="space-y-2">
                <label className="text-xs text-slate-400 font-semibold">Workout Session Notes (Optional):</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. 5 rounds Surya Namaskar + 20 mins Treadmill"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
              >
                <Plus className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} />
                <span>{submitting ? 'Saving Session...' : 'Save Workout to Daily Log'}</span>
              </button>
            </form>

          </div>
        </div>

        {/* Right Column: Workout History with Deletion */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
            <h3 className="text-base font-bold text-white flex items-center justify-between">
              <span>Recorded Workouts History</span>
              <span className="text-xs text-slate-400 font-mono">{workoutHistory.length} logged</span>
            </h3>

            {loadingHistory ? (
              <div className="py-8 text-center text-slate-500 text-xs flex items-center justify-center space-x-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Loading history...</span>
              </div>
            ) : workoutHistory.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                No workout sessions logged yet. Select a workout to get started!
              </div>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {workoutHistory.map(log => (
                  <div key={log.id} className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 hover:border-slate-700 transition-all space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        {log.workout_type}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">{log.date}</span>
                    </div>

                    <div className="flex items-baseline justify-between pt-1">
                      <div className="text-sm font-bold text-white">
                        {log.duration_mins} <span className="text-xs font-normal text-slate-400">mins</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-extrabold text-amber-400 font-mono">
                          🔥 {Math.abs(Math.round(log.calories_burned))} kcal burned
                        </span>
                        <button
                          onClick={() => handleDeleteLog(log.id, log.workout_type)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                          title="Delete entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {log.notes && (
                      <p className="text-[11px] text-slate-400 italic bg-slate-900/40 p-2 rounded border border-slate-800/40">
                        "{log.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
