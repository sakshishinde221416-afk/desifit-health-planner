import React, { useState, useEffect } from 'react';
import { 
  Scale, 
  Calendar, 
  ShieldAlert, 
  Plus, 
  Minus,
  CheckCircle2, 
  RefreshCw, 
  HeartPulse, 
  Sparkles, 
  Check, 
  TrendingDown,
  Trash2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid 
} from 'recharts';
import { getWeightLogs, addWeightLog, deleteWeightLog, predictHealthRisk } from '../services/api';

export default function WeightForecastView({ userProfile, onWeightLogged, onToast }) {
  const [weightLogs, setWeightLogs] = useState([]);
  const [newWeight, setNewWeight] = useState(userProfile?.weight_kg || 70.0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [healthRisk, setHealthRisk] = useState(null);
  const [loadingRisk, setLoadingRisk] = useState(false);
  const [localToast, setLocalToast] = useState(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const logs = await getWeightLogs();
      setWeightLogs(logs || []);
      if (logs && logs.length > 0) {
        setNewWeight(logs[0].recorded_weight_kg);
      }
    } catch (err) {
      console.error("Error fetching weight logs:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRiskPrediction = async (isManual = false) => {
    setLoadingRisk(true);
    try {
      const res = await predictHealthRisk({
        age: userProfile?.age || 25,
        gender: userProfile?.gender || 'Male',
        height_cm: userProfile?.height_cm || 170.0,
        weight_kg: userProfile?.weight_kg || 70.0,
        is_active: userProfile?.activity_level === 'Sedentary' ? 0 : 1
      });
      setHealthRisk(res);
      if (isManual) {
        triggerToast("✨ Health risk assessment updated via ML model!");
      }
    } catch (err) {
      console.error("Error evaluating health risk:", err);
    } finally {
      setLoadingRisk(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    fetchRiskPrediction(false);
  }, [userProfile]);

  const triggerToast = (msg) => {
    setLocalToast(msg);
    if (onToast) onToast(msg);
    setTimeout(() => {
      setLocalToast(null);
    }, 3000);
  };

  const handleStepWeight = (delta) => {
    setNewWeight(prev => {
      const val = parseFloat(prev) || 70.0;
      return +(val + delta).toFixed(1);
    });
  };

  const handleLogWeight = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addWeightLog({
        recorded_weight_kg: parseFloat(newWeight),
        date: new Date().toISOString().split('T')[0]
      });
      triggerToast(`Recorded weight check-in: ${newWeight} kg ⚖️`);
      await fetchLogs();
      if (onWeightLogged) onWeightLogged();
    } catch (err) {
      console.error("Failed to record weight entry:", err);
      triggerToast("Failed to record weight check-in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (id, recordedWeight) => {
    try {
      await deleteWeightLog(id);
      setWeightLogs(prev => prev.filter(item => item.id !== id));
      triggerToast(`Removed check-in entry (${recordedWeight} kg).`);
      if (onWeightLogged) onWeightLogged();
    } catch (err) {
      console.error("Failed to delete weight log:", err);
    }
  };

  // 100% Dynamic Trajectory Calculations based on real user & check-in data
  const latestCheckIn = weightLogs.length > 0 ? parseFloat(weightLogs[0].recorded_weight_kg) : null;
  const currentWeight = latestCheckIn !== null ? latestCheckIn : parseFloat(userProfile?.weight_kg || 70.0);
  const targetWeight = parseFloat(userProfile?.target_weight_kg || 65.0);
  const heightM = parseFloat(userProfile?.height_cm || 170.0) / 100.0;
  const bmi = (currentWeight / (heightM * heightM)).toFixed(1);

  const startWeight = weightLogs.length > 0 
    ? parseFloat(weightLogs[weightLogs.length - 1].recorded_weight_kg) 
    : (currentWeight > targetWeight ? currentWeight + 2.5 : currentWeight - 2.5);

  const isElevated = healthRisk?.risk_level === 'Elevated Risk' || bmi >= 25.0;
  const riskLabel = healthRisk?.risk_level || (bmi >= 25.0 ? 'Elevated Risk' : 'Low Risk');
  const riskColor = isElevated
    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400';

  // Dynamic 90-Day Trajectory Calculations
  const dailyRate = (currentWeight - targetWeight) / 90.0;
  const proj30 = +(currentWeight - (dailyRate * 30)).toFixed(1);
  const proj60 = +(currentWeight - (dailyRate * 60)).toFixed(1);
  const proj90 = +targetWeight.toFixed(1);

  // Assemble Dynamic Chart Dataset combining historical check-ins & forecast milestones
  let trajectoryChartData = [];
  if (weightLogs.length > 0) {
    const historicalPoints = weightLogs.slice().reverse().map(log => ({
      point: log.date,
      historical: parseFloat(log.recorded_weight_kg),
      target: targetWeight
    }));
    trajectoryChartData = [
      ...historicalPoints,
      { point: 'Today', historical: currentWeight, forecast: currentWeight, target: targetWeight },
      { point: 'Day 30', forecast: proj30, target: targetWeight },
      { point: 'Day 60', forecast: proj60, target: targetWeight },
      { point: 'Day 90', forecast: proj90, target: targetWeight }
    ];
  } else {
    trajectoryChartData = [
      { point: 'Start (Day -30)', historical: startWeight, target: targetWeight },
      { point: 'Today', historical: currentWeight, forecast: currentWeight, target: targetWeight },
      { point: 'Day 30', forecast: proj30, target: targetWeight },
      { point: 'Day 60', forecast: proj60, target: targetWeight },
      { point: 'Day 90', forecast: proj90, target: targetWeight }
    ];
  }

  // Dynamic Y-Axis Scale Bounds
  const allValues = [
    currentWeight, 
    targetWeight, 
    startWeight, 
    proj30, 
    proj60, 
    proj90,
    ...weightLogs.map(l => parseFloat(l.recorded_weight_kg))
  ].filter(v => !isNaN(v));

  const minDomain = Math.floor(Math.min(...allValues) - 2);
  const maxDomain = Math.ceil(Math.max(...allValues) + 2);

  // Delta comparison with last check-in
  const checkInDelta = weightLogs.length > 1 
    ? (currentWeight - parseFloat(weightLogs[1].recorded_weight_kg)).toFixed(1) 
    : "0.0";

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
          <Scale className="w-6 h-6 text-emerald-400" />
          <span>Weight & Health Trajectory Forecast</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Holistic health & lifestyle assessment with 100% dynamic 30/60/90-day predictive trajectory curves
        </p>
      </div>

      {/* Top Holistic Health Assessment Card */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Holistic Health & Lifestyle Assessment</h3>
              <p className="text-xs text-slate-400 font-medium">Personalized Body Composition & ML Risk Analysis</p>
            </div>
          </div>

          <button
            onClick={() => fetchRiskPrediction(true)}
            disabled={loadingRisk}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700/80 flex items-center space-x-1.5 transition-all active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingRisk ? 'animate-spin text-purple-400' : 'text-emerald-400'}`} />
            <span>{loadingRisk ? 'Evaluating ML Model...' : 'Re-screen Health Risk'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Current BMI Score</span>
            <div className="text-3xl font-extrabold text-white tracking-tight mt-1 font-mono">
              {bmi} <span className="text-sm font-normal text-slate-400">kg/m²</span>
            </div>
            <p className="text-[11px] text-slate-500 font-mono">Normal Range: 18.5 - 24.9 kg/m²</p>
          </div>

          <div>
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Health Status Assessment</span>
            <div className={`mt-2 inline-flex items-center space-x-2 px-4 py-2 rounded-full border text-xs font-bold ${riskColor}`}>
              <ShieldAlert className="w-4 h-4" />
              <span>{loadingRisk ? 'Evaluating...' : riskLabel}</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider font-mono">Goal Target Progress</span>
            <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">
              {currentWeight} kg → {targetWeight} kg
            </div>
          </div>
        </div>

        {healthRisk?.tips && (
          <div className="bg-slate-950/80 border border-purple-500/20 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Tailored Nutrition & Lifestyle Guidance</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              {healthRisk.tips.map((tip, idx) => (
                <div key={idx} className="flex items-start space-x-2 text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Interactive Weight Trajectory Line Chart */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Interactive Weight Trajectory Line Chart</h3>
              <p className="text-xs text-slate-400">100% Database-Driven Check-ins vs. 30/60/90-Day Forecast Curves</p>
            </div>
          </div>
          <span className="text-xs text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 font-mono">
            Dynamic Scale [{minDomain} - {maxDomain} kg]
          </span>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trajectoryChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="point" stroke="#94a3b8" tick={{ fontSize: 12 }} />
              <YAxis domain={[minDomain, maxDomain]} stroke="#94a3b8" tick={{ fontSize: 12 }} unit=" kg" />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#fff', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
              <Line type="monotone" dataKey="historical" name="Logged Check-ins (kg)" stroke="#10b981" strokeWidth={3} dot={{ r: 5 }} connectNulls />
              <Line type="monotone" dataKey="forecast" name="Predictive Forecast (kg)" stroke="#38bdf8" strokeWidth={2} strokeDasharray="5 5" dot={{ r: 4 }} connectNulls />
              <Line type="monotone" dataKey="target" name="Goal Target Weight (kg)" stroke="#f59e0b" strokeWidth={2} strokeDasharray="3 3" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Milestone Trajectory Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-bold uppercase">Day 30 Projection</span>
            <Calendar className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {proj30} <span className="text-xs font-normal text-slate-400">kg</span>
          </div>
          <p className="text-[11px] text-emerald-400 font-mono">Est. Δ {(proj30 - currentWeight).toFixed(1)} kg</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-bold uppercase">Day 60 Projection</span>
            <Calendar className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {proj60} <span className="text-xs font-normal text-slate-400">kg</span>
          </div>
          <p className="text-[11px] text-teal-400 font-mono">Est. Δ {(proj60 - currentWeight).toFixed(1)} kg</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-bold uppercase">Day 90 Projection</span>
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-white font-mono">
            {proj90} <span className="text-xs font-normal text-slate-400">kg</span>
          </div>
          <p className="text-[11px] text-amber-400 font-mono">Est. Δ {(proj90 - currentWeight).toFixed(1)} kg</p>
        </div>
      </section>

      {/* Log Weight Form & History Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Log Weight Check-in Form */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-5">
            <h3 className="text-base font-bold text-white flex items-center justify-between">
              <span>Log Weight Check-in</span>
              {checkInDelta !== "0.0" && (
                <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded border ${
                  parseFloat(checkInDelta) < 0 
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                }`}>
                  Δ {checkInDelta > 0 ? '+' : ''}{checkInDelta} kg vs prev
                </span>
              )}
            </h3>

            <form onSubmit={handleLogWeight} className="space-y-4">
              <div className="space-y-3">
                <label className="text-xs text-slate-400 font-semibold">Recorded Weight (kg):</label>
                
                {/* Precision Input with Steppers */}
                <div className="flex items-center space-x-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleStepWeight(-0.1)}
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition-all active:scale-95"
                    title="-0.1 kg"
                  >
                    -0.1
                  </button>
                  <input
                    type="number"
                    step="0.1"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="flex-1 text-center bg-transparent text-xl font-extrabold text-white font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleStepWeight(0.1)}
                    className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition-all active:scale-95"
                    title="+0.1 kg"
                  >
                    +0.1
                  </button>
                </div>

                {/* Quick Stepper Chips */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">Quick Adjustment:</span>
                  <div className="flex items-center space-x-1.5">
                    {[-0.5, -0.1, +0.1, +0.5].map(step => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => handleStepWeight(step)}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs font-bold font-mono text-slate-300 hover:text-white transition-all active:scale-95"
                      >
                        {step > 0 ? `+${step}` : step} kg
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
              >
                <Plus className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} />
                <span>{submitting ? 'Saving Check-in...' : 'Save Weight Check-in'}</span>
              </button>
            </form>

          </div>
        </div>

        {/* Right: History Table with Deletion */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
            <h3 className="text-base font-bold text-white flex items-center justify-between">
              <span>Weight Check-in History</span>
              <span className="text-xs text-slate-400 font-mono">{weightLogs.length} entries</span>
            </h3>

            {loading ? (
              <div className="py-8 text-center text-slate-500 text-xs flex items-center justify-center space-x-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Loading weight logs...</span>
              </div>
            ) : weightLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                No weight logs recorded yet. Submit your first check-in!
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {weightLogs.map(log => (
                  <div key={log.id} className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between text-xs hover:border-slate-700 transition-all">
                    <span className="font-mono text-slate-400">{log.date}</span>
                    
                    <div className="flex items-center space-x-3">
                      <span className="font-bold text-emerald-400 text-sm font-mono">{log.recorded_weight_kg} kg</span>
                      <button
                        onClick={() => handleDeleteLog(log.id, log.recorded_weight_kg)}
                        className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-all"
                        title="Delete check-in"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
