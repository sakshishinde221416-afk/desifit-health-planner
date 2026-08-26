import React, { useState, useEffect } from 'react';
import { 
  Utensils, 
  Clock, 
  Sparkles, 
  Flame, 
  ChevronDown, 
  ChevronUp, 
  Search, 
  CheckCircle2, 
  RefreshCw, 
  X, 
  HeartPulse, 
  CheckSquare, 
  Square, 
  Bot, 
  ShoppingCart,
  Shuffle,
  Edit3,
  ChefHat,
  RotateCcw,
  PlusCircle
} from 'lucide-react';
import { 
  getMealPlanRecommendations, 
  getGeminiRecipe, 
  getGeminiCustomPrompt, 
  addRecipeIngredientsToGroceryList,
  regenerateDayMealPlan,
  swapMealSlot,
  applyCustomToSlot
} from '../services/api';

export default function MealPlannerView({ userProfile, onToast }) {
  const [activeDiet, setActiveDiet] = useState(userProfile?.diet_preference || 'Veg');
  const [mealPlan, setMealPlan] = useState([]);
  const [isRegeneratingDay, setIsRegeneratingDay] = useState(false);
  
  // Single meal slot swap state
  const [activeSwapCard, setActiveSwapCard] = useState(null); // meal index
  const [customSlotText, setCustomSlotText] = useState('');
  const [swappingMealIndex, setSwappingMealIndex] = useState(null);

  // Custom Prompt search & progressive disclosure state
  const [isSearchExpanded, setIsSearchExpanded] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [customCard, setCustomCard] = useState(null);
  const [isLoadingRecipe, setIsLoadingRecipe] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('Lunch');
  const [applyingToSlot, setApplyingToSlot] = useState(null);

  // Gemini Recipe Modal State
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [loadingRecipe, setLoadingRecipe] = useState(false);
  const [addingToKirana, setAddingToKirana] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState({});
  const [modalFeedback, setModalFeedback] = useState(null);
  const [selectedSpice, setSelectedSpice] = useState('Medium');

  const fetchMealPlan = async (diet) => {
    try {
      const res = await getMealPlanRecommendations(diet);
      if (res.status === 'success') {
        setMealPlan(res.meals || []);
      }
    } catch (err) {
      console.error("Error fetching meal plan recommendations:", err);
    }
  };

  useEffect(() => {
    fetchMealPlan(activeDiet);
  }, [activeDiet, userProfile]);

  // Global 5-Meal Day Plan Regeneration
  const handleRegenerateDayPlan = async () => {
    setIsRegeneratingDay(true);
    try {
      const res = await regenerateDayMealPlan(activeDiet, userProfile?.daily_calorie_target || 2000);
      if (res && res.meals && res.meals.length > 0) {
        setMealPlan(res.meals);
        if (onToast) onToast(`Generated a fresh, new 5-meal ${activeDiet} day plan! 🍛`);
      }
    } catch (err) {
      console.error("Error regenerating day plan:", err);
    } finally {
      setIsRegeneratingDay(false);
    }
  };

  // Single Slot Swap - Random AI Swap
  const handleRandomSlotSwap = async (mealIndex, slotName, calories) => {
    setSwappingMealIndex(mealIndex);
    setActiveSwapCard(null);
    try {
      const res = await swapMealSlot(slotName, activeDiet, calories);
      if (res && res.status === 'success' && res.meal) {
        setMealPlan(prev => prev.map((m, idx) => idx === mealIndex ? res.meal : m));
        if (onToast) onToast(`Swapped ${slotName} with ${res.meal.dish}! 🎲`);
      }
    } catch (err) {
      console.error("Error swapping meal slot:", err);
    } finally {
      setSwappingMealIndex(null);
    }
  };

  // Single Slot Swap - Custom Request
  const handleCustomSlotSwap = async (e, mealIndex, slotName, calories) => {
    e.preventDefault();
    if (!customSlotText.trim()) return;
    setSwappingMealIndex(mealIndex);
    setActiveSwapCard(null);
    try {
      const res = await swapMealSlot(slotName, activeDiet, calories, customSlotText);
      if (res && res.status === 'success' && res.meal) {
        setMealPlan(prev => prev.map((m, idx) => idx === mealIndex ? res.meal : m));
        if (onToast) onToast(`Updated ${slotName} to ${res.meal.dish}! ✨`);
        setCustomSlotText('');
      }
    } catch (err) {
      console.error("Error applying custom slot swap:", err);
    } finally {
      setSwappingMealIndex(null);
    }
  };

  // Dynamic Open-Ended Custom Search Assistant
  const handleCustomSearch = async (e) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) {
      if (onToast) onToast("Please enter a dish name or recipe prompt to search! 🔍", "error");
      return;
    }
    setIsLoadingRecipe(true);
    setCustomCard(null);
    try {
      const res = await getGeminiCustomPrompt(searchQuery, activeDiet);
      setCustomCard(res);
    } catch (err) {
      console.error("Gemini custom prompt search error:", err);
      if (onToast) onToast("Unable to fetch custom recipe right now. Please try again.", "error");
    } finally {
      setIsLoadingRecipe(false);
    }
  };

  // Pair & Add Searched Dish to Daily Plan Slot
  const handleApplyCustomToSlot = async (slotKey, dishName) => {
    setApplyingToSlot(slotKey);
    try {
      const res = await applyCustomToSlot(slotKey, dishName, activeDiet);
      if (res && res.status === 'success' && res.meal) {
        setMealPlan(prev => {
          const slotMatchIdx = prev.findIndex(m => m.slot?.toLowerCase() === slotKey.toLowerCase());
          if (slotMatchIdx !== -1) {
            return prev.map((m, idx) => idx === slotMatchIdx ? res.meal : m);
          } else {
            return [...prev, res.meal];
          }
        });
        if (onToast) onToast(`Balanced ${dishName} and updated your ${slotKey}! ✨`);
      }
    } catch (err) {
      console.error("Error applying custom to slot:", err);
      if (onToast) onToast(`Failed to update ${slotKey}. Please try again.`, "error");
    } finally {
      setApplyingToSlot(null);
    }
  };

  const handleOpenGeminiRecipe = async (dishName) => {
    setIsRecipeModalOpen(true);
    setLoadingRecipe(true);
    setSelectedRecipe(null);
    setCheckedIngredients({});
    setModalFeedback(null);
    setSelectedSpice('Medium');
    try {
      const res = await getGeminiRecipe(dishName, activeDiet);
      setSelectedRecipe(res);
    } catch (err) {
      console.error("Gemini recipe fetch error:", err);
    } finally {
      setLoadingRecipe(false);
    }
  };

  const handleAddIngredientsToKirana = async (ingredients) => {
    if (!ingredients || ingredients.length === 0) return;
    setAddingToKirana(true);
    setModalFeedback(null);
    try {
      const res = await addRecipeIngredientsToGroceryList(ingredients);
      if (res.status === 'success') {
        setModalFeedback(`Successfully added ${res.added_count} ingredients to your Kirana List!`);
        if (onToast) onToast(`Ingredients added to your Kirana List! 🛒`);
      }
    } catch (err) {
      setModalFeedback("Failed to add ingredients to Kirana List. Please try again.");
    } finally {
      setAddingToKirana(false);
    }
  };

  const toggleIngredientCheck = (index) => {
    setCheckedIngredients(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
          <Utensils className="w-6 h-6 text-emerald-400" />
          <span>Google Gemini Desi Meal Planner & Recipe Generator</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          AI-generated authentic Indian recipes, macro breakdowns, step-by-step prep timers, and 1-click Kirana grocery export
        </p>
      </div>

      {/* Diet Selector & Global Day Plan Regenerate Bar */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
          <span>Active Diet Preference:</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2 overflow-x-auto">
            {[
              { key: 'Veg', label: 'Vegetarian (Veg)' },
              { key: 'Non-Veg', label: 'Non-Vegetarian' },
              { key: 'Eggetarian', label: 'Eggetarian' },
              { key: 'Vegan', label: 'Vegan' }
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveDiet(tab.key);
                  setCustomCard(null);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                  activeDiet === tab.key
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Global Day Plan Regenerate Button */}
          <button
            onClick={handleRegenerateDayPlan}
            disabled={isRegeneratingDay}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs flex items-center space-x-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50"
          >
            <Sparkles className={`w-4 h-4 ${isRegeneratingDay ? 'animate-spin' : ''}`} />
            <span>{isRegeneratingDay ? 'AI Crafting Fresh Plan...' : '✨ Generate New 5-Meal Day Plan'}</span>
          </button>
        </div>
      </section>

      {/* Collapsible Gemini AI Custom Recipe Assistant */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
        <div 
          onClick={() => setIsSearchExpanded(!isSearchExpanded)}
          className="flex items-center justify-between cursor-pointer select-none group"
        >
          <div className="flex items-center space-x-2 text-white font-bold text-sm">
            <Bot className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-all" />
            <span>Gemini AI Custom Recipe Assistant</span>
            <span className="text-xs font-normal text-slate-400 hidden sm:inline ml-2">(Search ANY dish or fitness prompt)</span>
          </div>
          <div className="flex items-center space-x-1.5 text-xs text-slate-400 group-hover:text-white font-semibold transition-all">
            <span>{isSearchExpanded ? 'Collapse' : 'Expand Assistant'}</span>
            {isSearchExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>

        {isSearchExpanded && (
          <div className="space-y-4 pt-3 border-t border-slate-800/80 animate-fadeIn">
            <form onSubmit={handleCustomSearch} className="flex gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ANY Indian dish or custom prompt (e.g., Paneer Tikka, Egg Curry, Low oil dinner)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={isLoadingRecipe}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all shadow-md shadow-emerald-500/10 active:scale-95 disabled:opacity-50 shrink-0"
              >
                <Sparkles className={`w-4 h-4 ${isLoadingRecipe ? 'animate-spin' : ''}`} />
                <span>{isLoadingRecipe ? 'Crafting...' : 'Ask Gemini'}</span>
              </button>
            </form>

            {/* Real-time Skeleton Loader */}
            {isLoadingRecipe && (
              <div className="bg-slate-950/90 border border-emerald-500/40 rounded-2xl p-5 text-center space-y-2 animate-pulse">
                <RefreshCw className="w-7 h-7 animate-spin text-emerald-400 mx-auto" />
                <h4 className="text-xs font-bold text-white">Gemini AI is crafting your recipe for "{searchQuery}"...</h4>
              </div>
            )}

            {/* Clean Custom Recipe Result Card with Single Dropdown Slot Assignment */}
            {!isLoadingRecipe && customCard && (
              <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-5 space-y-4 animate-fadeIn">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 flex items-center space-x-1">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{customCard.tag || customCard.title || 'GEMINI AI MATCH'}</span>
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    Prep: {customCard.prep_time_mins || 10}m | Cook: {customCard.cook_time_mins || 15}m
                  </span>
                </div>

                <h4 className="text-lg font-extrabold text-white">{customCard.dish_name}</h4>

                {/* Macro Badges Grid */}
                <div className="grid grid-cols-4 gap-2 bg-slate-900/90 p-3 rounded-xl border border-slate-800 font-mono text-center text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Calories</span>
                    <span className="font-bold text-white">{customCard.calories || customCard.estimated_macros?.calories} kcal</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-400 block">Protein</span>
                    <span className="font-bold text-emerald-400">{customCard.protein_g || customCard.estimated_macros?.protein_g}g</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-amber-400 block">Carbs</span>
                    <span className="font-bold text-amber-400">{customCard.carbs_g || customCard.estimated_macros?.carbs_g}g</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-rose-400 block">Fats</span>
                    <span className="font-bold text-rose-400">{customCard.fats_g || customCard.estimated_macros?.fats_g}g</span>
                  </div>
                </div>

                {/* Ingredients & Kirana Export */}
                {customCard.ingredients && (
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-400">Ingredients:</span>
                      <button
                        onClick={() => handleAddIngredientsToKirana(customCard.ingredients)}
                        disabled={addingToKirana}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold flex items-center space-x-1 transition-all"
                      >
                        <ShoppingCart className="w-3 h-3 text-emerald-400" />
                        <span>Add to Kirana List</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {customCard.ingredients.map((ing, i) => (
                        <span key={i} className="text-[11px] bg-slate-900 px-2 py-0.5 rounded text-slate-300 border border-slate-800">
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Progressive Disclosure: Clean Dropdown Slot Assignment */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="font-semibold text-cyan-400">Add to Slot:</span>
                    <select
                      value={selectedSlot}
                      onChange={(e) => setSelectedSlot(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-bold focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Breakfast">Breakfast</option>
                      <option value="Lunch">Lunch</option>
                      <option value="Evening Snack">Evening Snack</option>
                      <option value="Dinner">Dinner</option>
                      <option value="Night Snack">Night Snack</option>
                    </select>
                  </div>

                  <button
                    onClick={() => handleApplyCustomToSlot(selectedSlot, customCard.dish_name)}
                    disabled={!!applyingToSlot}
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition-all active:scale-95 disabled:opacity-50 flex items-center space-x-1.5 shadow-md shadow-cyan-500/10"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${applyingToSlot ? 'animate-spin' : ''}`} />
                    <span>{applyingToSlot === selectedSlot ? 'AI Balancing...' : `Pair & Apply to ${selectedSlot}`}</span>
                  </button>
                </div>

              </div>
            )}
          </div>
        )}
      </section>

      {/* Minimal Meal Schedule Cards */}
      <section className="space-y-4">
        <h3 className="text-base font-bold text-white flex items-center justify-between">
          <span>Tailored 5-Meal Schedule ({activeDiet})</span>
          <span className="text-xs text-slate-400 font-normal">Tap "Recipe & Ingredients" for full details & timers</span>
        </h3>

        <div className="space-y-3">
          {mealPlan.map((meal, index) => {
            const isSwapOpen = activeSwapCard === index;
            const isSwappingThis = swappingMealIndex === index;

            return (
              <div
                key={index}
                className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 shadow-lg backdrop-blur-md transition-all space-y-3 relative"
              >
                {isSwappingThis && (
                  <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm rounded-2xl z-20 flex items-center justify-center space-x-3 text-emerald-400 font-bold text-sm">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    <span>Swapping {meal.slot}...</span>
                  </div>
                )}

                {/* Minimal Card Header & Meta */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                        {meal.slot} • {meal.time}
                      </span>
                      <span className="text-[11px] text-slate-400 font-mono flex items-center space-x-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{meal.cook_time_mins}m</span>
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-white">
                      {meal.dish} <span className="text-xs font-normal text-slate-400 ml-1">({meal.regional_name})</span>
                    </h4>
                  </div>

                  <div className="flex items-center space-x-3 text-xs">
                    {/* Compact Macro Pill */}
                    <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 font-mono text-center">
                      <span className="font-extrabold text-emerald-400 block text-xs">{meal.calories} kcal</span>
                      <span className="text-[10px] text-slate-400">P: {meal.protein} | C: {meal.carbs}</span>
                    </div>

                    {/* Primary Button -> Recipe Modal */}
                    <button
                      onClick={() => handleOpenGeminiRecipe(meal.dish)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold flex items-center space-x-1.5 transition-all active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Recipe & Ingredients</span>
                    </button>

                    {/* Single Meal Swap */}
                    <button
                      onClick={() => setActiveSwapCard(isSwapOpen ? null : index)}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 text-xs font-bold flex items-center space-x-1.5 transition-all active:scale-95"
                    >
                      <Shuffle className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Swap</span>
                    </button>
                  </div>
                </div>

                {/* Smart AI Pairing Reason Banner */}
                {meal.pairing_reason && (
                  <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-300 flex items-start space-x-2 animate-fadeIn">
                    <Sparkles className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-cyan-400 block text-[10px] uppercase tracking-wider mb-0.5">Smart AI Meal Balance:</span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">{meal.pairing_reason}</p>
                    </div>
                  </div>
                )}

                {/* In-Card Swap Popover */}
                {isSwapOpen && (
                  <div className="bg-slate-950 border border-cyan-500/30 rounded-xl p-4 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between text-xs font-bold text-cyan-400 border-b border-slate-800 pb-2">
                      <span className="flex items-center space-x-1">
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Replace Dish for {meal.slot}</span>
                      </span>
                      <button onClick={() => setActiveSwapCard(null)} className="text-slate-500 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        onClick={() => handleRandomSlotSwap(index, meal.slot, meal.calories)}
                        className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left space-y-1 transition-all group"
                      >
                        <div className="flex items-center space-x-2 text-xs font-bold text-emerald-400 group-hover:text-emerald-300">
                          <Shuffle className="w-4 h-4" />
                          <span>🎲 Surprise Me (Random AI Swap)</span>
                        </div>
                        <p className="text-[11px] text-slate-400">Generates a brand new dish matching this slot's calories ({meal.calories} kcal).</p>
                      </button>

                      <form onSubmit={(e) => handleCustomSlotSwap(e, index, meal.slot, meal.calories)} className="space-y-2">
                        <label className="text-xs font-bold text-slate-300 flex items-center space-x-1">
                          <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                          <span>✍️ Custom AI Request:</span>
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={customSlotText}
                            onChange={(e) => setCustomSlotText(e.target.value)}
                            placeholder="e.g. Paneer Wrap, Moong Dal Chilla..."
                            className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                          />
                          <button
                            type="submit"
                            disabled={!customSlotText.trim()}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-all disabled:opacity-50"
                          >
                            Swap
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

              </div>
            );
          })}
        </div>
      </section>

      {/* Glassmorphic Gemini Recipe Modal */}
      {isRecipeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl animate-fadeIn">
          <div className="relative w-full max-w-2xl overflow-y-auto max-h-[90vh] rounded-3xl bg-slate-900/95 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
            
            <button
              onClick={() => setIsRecipeModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-slate-800 transition-all z-10"
            >
              <X className="w-5 h-5" />
            </button>

            {loadingRecipe ? (
              <div className="py-16 text-center space-y-4">
                <RefreshCw className="w-10 h-10 animate-spin text-emerald-400 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-white">Gemini AI is crafting your recipe...</h3>
                  <p className="text-xs text-slate-400">Calculating exact Indian ingredients, chef tips, cooking timers & macro breakdown</p>
                </div>
              </div>
            ) : selectedRecipe ? (
              <div className="space-y-6">
                
                {/* Modal Header */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Gemini AI Pro Recipe</span>
                    </div>

                    {/* Spice Level Indicator Pill */}
                    <div className="flex items-center space-x-1 bg-slate-950 px-3 py-1 rounded-full border border-slate-800 text-xs">
                      <span className="text-slate-400">Spice Level:</span>
                      {['Mild', 'Medium', 'Spicy'].map(level => (
                        <button
                          key={level}
                          onClick={() => setSelectedSpice(level)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                            selectedSpice === level
                              ? level === 'Spicy' ? 'bg-rose-500 text-white' : level === 'Medium' ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-slate-950'
                              : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <h3 className="text-2xl font-extrabold text-white tracking-tight">
                      {selectedRecipe.dish_name}
                    </h3>
                    <span className="text-xs font-mono text-slate-400 flex items-center space-x-1 shrink-0 ml-2">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Prep: {selectedRecipe.prep_time_mins || 10}m | Cook: {selectedRecipe.cook_time_mins || 20}m</span>
                    </span>
                  </div>
                </div>

                {/* Animated Macro Progress Pills */}
                {selectedRecipe.estimated_macros && (
                  <div className="grid grid-cols-4 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800/80 font-mono">
                    <div className="space-y-1 text-center">
                      <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Calories</span>
                      <div className="text-base font-bold text-white">{selectedRecipe.estimated_macros.calories} kcal</div>
                    </div>
                    <div className="space-y-1 text-center">
                      <span className="text-[11px] text-emerald-400 uppercase tracking-wider block">Protein</span>
                      <div className="text-base font-bold text-emerald-400">{selectedRecipe.estimated_macros.protein_g}g</div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full w-4/5"></div>
                      </div>
                    </div>
                    <div className="space-y-1 text-center">
                      <span className="text-[11px] text-amber-400 uppercase tracking-wider block">Carbs</span>
                      <div className="text-base font-bold text-amber-400">{selectedRecipe.estimated_macros.carbs_g}g</div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full rounded-full w-3/5"></div>
                      </div>
                    </div>
                    <div className="space-y-1 text-center">
                      <span className="text-[11px] text-rose-400 uppercase tracking-wider block">Fats</span>
                      <div className="text-base font-bold text-rose-400">{selectedRecipe.estimated_macros.fats_g}g</div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-rose-500 h-full rounded-full w-2/5"></div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Pro Chef Secrets Card */}
                {selectedRecipe.chef_secrets && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 text-xs text-amber-300 flex items-start space-x-3 shadow-md">
                    <ChefHat className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-amber-400 block mb-0.5">👨‍🍳 Pro Chef Cooking Secret:</span>
                      <p className="leading-relaxed text-slate-300">{selectedRecipe.chef_secrets}</p>
                    </div>
                  </div>
                )}

                {/* Primary Action Button: Add Ingredients to Kirana List */}
                <div className="bg-slate-950 border border-emerald-500/30 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-white">Need these ingredients for cooking?</span>
                    <p className="text-[11px] text-slate-400">Automatically categorizes & adds to your Kirana Shopping Checklist</p>
                  </div>
                  <button
                    onClick={() => handleAddIngredientsToKirana(selectedRecipe.ingredients)}
                    disabled={addingToKirana || !selectedRecipe.ingredients}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center space-x-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-95 disabled:opacity-50"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>{addingToKirana ? 'Adding...' : 'Add Ingredients to Kirana List'}</span>
                  </button>
                </div>

                {modalFeedback && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center space-x-2 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{modalFeedback}</span>
                  </div>
                )}

                {/* Strike-through Ingredients Checklist */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Ingredients Checklist (Tap to mark prepped):
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {selectedRecipe.ingredients?.map((ing, idx) => {
                      const isChecked = !!checkedIngredients[idx];
                      return (
                        <div
                          key={idx}
                          onClick={() => toggleIngredientCheck(idx)}
                          className={`p-2.5 rounded-xl border flex items-center space-x-2.5 cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-slate-950/40 border-slate-800/40 opacity-50 line-through text-slate-500'
                              : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/40'
                          }`}
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span>{ing}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Step-by-Step Instructions */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Step-by-Step Easy Indian Cooking Method:
                  </h4>
                  <ol className="space-y-2.5 text-xs text-slate-300">
                    {selectedRecipe.instructions?.map((step, idx) => (
                      <li key={idx} className="flex items-start space-x-3 bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                        <span className="font-bold text-emerald-400 shrink-0 mt-0.5">{idx + 1}.</span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Desi Health Benefit Tip */}
                {selectedRecipe.health_tip && (
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start space-x-3">
                    <HeartPulse className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-emerald-400 block mb-0.5">Desi Nutrition Benefit:</span>
                      <p>{selectedRecipe.health_tip}</p>
                    </div>
                  </div>
                )}

              </div>
            ) : null}

          </div>
        </div>
      )}

    </div>
  );
}
