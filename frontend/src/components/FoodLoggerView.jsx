import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  Utensils, 
  Flame, 
  Check, 
  RefreshCw, 
  CheckCircle2, 
  X, 
  Sparkles,
  PieChart
} from 'lucide-react';
import { getFoodItems, addMealLog, getMealLogs, deleteMealLog } from '../services/api';

export default function FoodLoggerView({ onMealLogged, onToast }) {
  const [foodDatabase, setFoodDatabase] = useState([]);
  const [mealLogs, setMealLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('Lunch');
  const [selectedFood, setSelectedFood] = useState(null);
  const [quantity, setQuantity] = useState(1.0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [localToast, setLocalToast] = useState(null);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [foods, logs] = await Promise.all([
        getFoodItems(),
        getMealLogs()
      ]);
      setFoodDatabase(foods || []);
      setMealLogs(logs || []);
    } catch (err) {
      console.error("Error loading food logger data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const triggerToast = (msg) => {
    setLocalToast(msg);
    if (onToast) onToast(msg);
    setTimeout(() => {
      setLocalToast(null);
    }, 3000);
  };

  const filteredFoods = foodDatabase.filter(food => 
    food.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (food.regional_name && food.regional_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    food.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleIncrement = () => {
    setQuantity(prev => Math.min(10.0, +(prev + 0.5).toFixed(1)));
  };

  const handleDecrement = () => {
    setQuantity(prev => Math.max(0.5, +(prev - 0.5).toFixed(1)));
  };

  const handleAddMeal = async (e) => {
    if (e) e.preventDefault();
    if (!selectedFood) return;
    
    setSubmitting(true);
    try {
      await addMealLog({
        food_item: selectedFood.id,
        quantity: parseFloat(quantity),
        meal_slot: selectedSlot,
        date: new Date().toISOString().split('T')[0]
      });
      
      triggerToast(`Logged ${quantity}x ${selectedFood.name} to ${selectedSlot}! 🍲`);
      setSelectedFood(null);
      setQuantity(1.0);
      await fetchInitialData();
      if (onMealLogged) onMealLogged();
    } catch (err) {
      console.error("Failed to log meal:", err);
      triggerToast('Failed to log meal. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLog = async (id, dishName) => {
    try {
      await deleteMealLog(id);
      setMealLogs(prev => prev.filter(item => item.id !== id));
      triggerToast(`Removed ${dishName || 'meal'} from history.`);
      if (onMealLogged) onMealLogged();
    } catch (err) {
      console.error("Failed to delete log:", err);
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

      {/* View Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
          <Utensils className="w-6 h-6 text-emerald-400" />
          <span>Indian Nutrition & Food Logger</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Search 25+ staple Indian dishes, adjust serving multipliers, and track daily macros in real-time
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Search & Portion Multiplier Drawer */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-5">
            <h3 className="text-base font-bold text-white flex items-center justify-between">
              <span>Select Meal Slot & Food Item</span>
              <span className="text-xs text-slate-400 font-mono">{filteredFoods.length} items found</span>
            </h3>

            {/* Meal Slot Selector */}
            <div className="grid grid-cols-4 gap-2">
              {['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map(slot => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setSelectedSlot(slot)}
                  className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                    selectedSlot === slot
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/10'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Dal Tadka, Roti, Paneer Bhurji, Chicken..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Food Selection Scroll Area */}
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1 border border-slate-800 rounded-xl p-2 bg-slate-950/60">
              {filteredFoods.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">No matching food items found</div>
              ) : (
                filteredFoods.map(item => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedFood(item);
                      setQuantity(1.0);
                    }}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                      selectedFood?.id === item.id
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-white shadow-sm ring-1 ring-emerald-500/30'
                        : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-white flex items-center space-x-2">
                        <span>{item.name}</span>
                        {item.regional_name && (
                          <span className="text-[10px] text-emerald-400 font-normal bg-emerald-500/10 px-1.5 py-0.5 rounded">
                            {item.regional_name}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {item.serving_size_unit} • <span className="text-emerald-400">P: {item.protein}g</span> | <span className="text-amber-400">C: {item.carbs}g</span> | <span className="text-rose-400">F: {item.fats}g</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-amber-400 text-sm">{item.calories} kcal</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Portion Multiplier Drawer */}
            {selectedFood && (
              <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-5 space-y-4 animate-fadeIn shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">Selected Dish Portion:</span>
                    <h4 className="text-base font-extrabold text-white">{selectedFood.name}</h4>
                    <p className="text-[11px] text-slate-400">Base Serving: {selectedFood.serving_size_unit}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedFood(null)} 
                    className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-slate-900 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stepper Controls & Quick Chips */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                    <span className="text-xs font-semibold text-slate-300">Serving Multiplier:</span>
                    
                    <div className="flex items-center space-x-3">
                      <button
                        type="button"
                        onClick={handleDecrement}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition-all active:scale-95"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-base font-extrabold font-mono text-white w-12 text-center">
                        {quantity}x
                      </span>
                      <button
                        type="button"
                        onClick={handleIncrement}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition-all active:scale-95"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Multiplier Chips */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-400 shrink-0">Quick Select:</span>
                    <div className="flex items-center space-x-1.5 overflow-x-auto">
                      {[0.5, 1.0, 1.5, 2.0, 3.0].map(mult => (
                        <button
                          key={mult}
                          type="button"
                          onClick={() => setQuantity(mult)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all border ${
                            quantity === mult
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                              : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {mult}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Real-time Scaled Macro Grid */}
                <div className="grid grid-cols-4 gap-2 bg-slate-900/90 p-3 rounded-xl border border-slate-800 font-mono text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Calories</span>
                    <span className="text-xs font-bold text-white">
                      {Math.round(selectedFood.calories * quantity)} kcal
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-400 block">Protein</span>
                    <span className="text-xs font-bold text-emerald-400">
                      {(selectedFood.protein * quantity).toFixed(1)}g
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-400 block">Carbs</span>
                    <span className="text-xs font-bold text-amber-400">
                      {(selectedFood.carbs * quantity).toFixed(1)}g
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-rose-400 block">Fats</span>
                    <span className="text-xs font-bold text-rose-400">
                      {(selectedFood.fats * quantity).toFixed(1)}g
                    </span>
                  </div>
                </div>

                {/* Primary Action Button */}
                <button
                  type="button"
                  onClick={handleAddMeal}
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
                >
                  <Plus className={`w-4 h-4 ${submitting ? 'animate-spin' : ''}`} />
                  <span>{submitting ? 'Logging Meal...' : `Log ${quantity}x ${selectedFood.name} to ${selectedSlot}`}</span>
                </button>
              </div>
            )}

          </div>
        </div>

        {/* Right Side: Logged Meals History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
            <h3 className="text-base font-bold text-white flex items-center justify-between">
              <span>Today's Logged Meals</span>
              <span className="text-xs text-slate-400 font-mono">{mealLogs.length} logged</span>
            </h3>

            {loading ? (
              <div className="py-8 text-center text-slate-500 text-xs flex items-center justify-center space-x-2">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Loading logs...</span>
              </div>
            ) : mealLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-xl">
                No meals logged today yet. Select a food item to get started!
              </div>
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {mealLogs.map(log => (
                  <div key={log.id} className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5 flex items-center justify-between hover:border-slate-700 transition-all">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                          {log.meal_slot}
                        </span>
                        <span className="text-xs font-bold text-white">
                          {log.food_item_detail?.name || 'Food Item'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 font-mono">
                        Qty: {log.quantity}x • {log.food_item_detail?.serving_size_unit || 'serving'}
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="text-right">
                        <div className="text-xs font-bold text-amber-400">
                          {Math.round((log.food_item_detail?.calories || 0) * log.quantity)} kcal
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          P: {((log.food_item_detail?.protein || 0) * log.quantity).toFixed(1)}g
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteLog(log.id, log.food_item_detail?.name)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                        title="Delete entry"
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

      </div>
    </div>
  );
}
