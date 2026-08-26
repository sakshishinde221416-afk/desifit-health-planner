import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Share2, 
  Download, 
  CheckSquare, 
  Square, 
  RefreshCw, 
  Check, 
  Sparkles, 
  Plus, 
  Trash2, 
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { getGroceryList, addRecipeIngredientsToGroceryList } from '../services/api';

export default function GroceryListView({ onToast }) {
  const [categories, setCategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [pantryItems, setPantryItems] = useState({}); // itemKey -> boolean (true if already at home)
  const [customItemText, setCustomItemText] = useState('');
  const [addingCustom, setAddingCustom] = useState(false);
  const [localToast, setLocalToast] = useState(null);

  const fetchGroceryData = async () => {
    setLoading(true);
    try {
      const res = await getGroceryList();
      if (res.status === 'success') {
        setCategories(res.categories || {});
      }
    } catch (err) {
      console.error("Error fetching grocery list:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroceryData();
  }, []);

  const triggerToast = (msg) => {
    setLocalToast(msg);
    if (onToast) onToast(msg);
    setTimeout(() => {
      setLocalToast(null);
    }, 3000);
  };

  const togglePantryItem = (itemKey) => {
    setPantryItems(prev => ({
      ...prev,
      [itemKey]: !prev[itemKey]
    }));
  };

  const handleClearChecked = () => {
    setPantryItems({});
    triggerToast("Cleared all checked pantry items!");
  };

  const handleAddCustomItem = async (e) => {
    e.preventDefault();
    if (!customItemText.trim()) return;

    setAddingCustom(true);
    try {
      await addRecipeIngredientsToGroceryList([customItemText.trim()]);
      triggerToast(`Added "${customItemText.trim()}" to Kirana List! 🛒`);
      setCustomItemText('');
      await fetchGroceryData();
    } catch (err) {
      console.error("Failed to add custom item:", err);
      triggerToast("Failed to add custom item.");
    } finally {
      setAddingCustom(false);
    }
  };

  const handleDeleteItem = (catName, itemKey, itemName) => {
    setCategories(prev => {
      const updatedCat = (prev[catName] || []).filter(item => `${catName}_${item.name}` !== itemKey);
      return {
        ...prev,
        [catName]: updatedCat
      };
    });
    triggerToast(`Removed "${itemName}" from list.`);
  };

  // Helper to build grouped non-pantry items list
  const getExportableItems = () => {
    const exportData = {};
    Object.keys(categories).forEach(cat => {
      const needed = (categories[cat] || []).filter(item => {
        const key = `${cat}_${item.name}`;
        return !pantryItems[key];
      });
      if (needed.length > 0) {
        exportData[cat] = needed;
      }
    });
    return exportData;
  };

  const handleShareWhatsApp = () => {
    const exportData = getExportableItems();
    if (Object.keys(exportData).length === 0) {
      alert("All items are marked as already at home in your pantry checklist!");
      return;
    }

    let text = "🛒 *DesiFit Kirana Shopping List*\n\n";

    Object.keys(exportData).forEach(cat => {
      text += `📍 *${cat}*:\n`;
      exportData[cat].forEach(item => {
        text += ` • ${item.name} (${item.regional_name || ''}): ${item.unit}\n`;
      });
      text += "\n";
    });

    text += "Generated via DesiFit & Macro Planner 🌾";

    const encodedText = encodeURIComponent(text);
    window.open(`https://api.whatsapp.com/send?text=${encodedText}`, '_blank');
  };

  const handleDownloadTxt = () => {
    const exportData = getExportableItems();
    if (Object.keys(exportData).length === 0) {
      alert("All items are marked as already at home in your pantry checklist!");
      return;
    }

    let content = "=========================================\n";
    content += "   DESIFIT KIRANA SHOPPING LIST (.TXT)\n";
    content += "=========================================\n\n";

    Object.keys(exportData).forEach(cat => {
      content += `[ ${cat.toUpperCase()} ]\n`;
      exportData[cat].forEach(item => {
        content += ` - ${item.name} (${item.regional_name || ''}): ${item.unit}\n`;
      });
      content += "\n";
    });

    content += "Generated on: " + new Date().toLocaleString() + "\n";

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `DesiFit_Kirana_List_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const catKeys = Object.keys(categories);
  const totalItemsCount = catKeys.reduce((acc, cat) => acc + (categories[cat]?.length || 0), 0);
  const pantryCount = Object.values(pantryItems).filter(Boolean).length;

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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <ShoppingBag className="w-6 h-6 text-emerald-400" />
            <span>Kirana Grocery List & Pantry Checklist</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Categorized Kirana checklist aggregated from your daily logged Indian meals & custom items
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3">
          <button
            onClick={handleShareWhatsApp}
            disabled={totalItemsCount === 0}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm flex items-center space-x-2 transition-all shadow-lg shadow-emerald-600/20 active:scale-95 disabled:opacity-50"
          >
            <Share2 className="w-4 h-4 text-emerald-300" />
            <span>Share to WhatsApp</span>
          </button>

          <button
            onClick={handleDownloadTxt}
            disabled={totalItemsCount === 0}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs sm:text-sm border border-slate-700/80 flex items-center space-x-2 transition-all active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Download .TXT</span>
          </button>
        </div>
      </div>

      {/* Top Bar: Add Custom Kirana Item */}
      <form onSubmit={handleAddCustomItem} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex items-center space-x-3">
        <input
          type="text"
          value={customItemText}
          onChange={(e) => setCustomItemText(e.target.value)}
          placeholder="+ Add custom Kirana item (e.g., Mustard Oil 1L, Dahi 500g, Desi Eggs)..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={addingCustom || !customItemText.trim()}
          className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm flex items-center space-x-1.5 transition-all active:scale-95 disabled:opacity-50 shrink-0"
        >
          <Plus className={`w-4 h-4 ${addingCustom ? 'animate-spin' : ''}`} />
          <span>{addingCustom ? 'Adding...' : 'Add Item'}</span>
        </button>
      </form>

      {/* Pantry Status Banner */}
      <section className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 text-slate-300">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Check items you already have at home to exclude them from export summaries.</span>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="font-mono text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            Pantry Checklist: {pantryCount} / {totalItemsCount} items marked at home
          </div>
          {pantryCount > 0 && (
            <button
              onClick={handleClearChecked}
              className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20 transition-all"
            >
              Clear Checked Items
            </button>
          )}
        </div>
      </section>

      {/* Categorized Kirana Grid */}
      {loading ? (
        <div className="py-12 text-center text-slate-500 text-xs flex items-center justify-center space-x-2">
          <RefreshCw className="w-5 h-5 animate-spin text-emerald-400" />
          <span>Aggregating Kirana shopping items...</span>
        </div>
      ) : catKeys.length === 0 ? (
        <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-2xl">
          No Kirana items to show. Log your daily meals or add custom items above!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {catKeys.map(cat => {
            const items = categories[cat] || [];
            if (items.length === 0) return null;

            return (
              <div key={cat} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h3 className="text-base font-bold text-white flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                    <span>{cat}</span>
                  </h3>
                  <span className="text-xs font-mono text-slate-400">{items.length} items</span>
                </div>

                <div className="space-y-2">
                  {items.map(item => {
                    const itemKey = `${cat}_${item.name}`;
                    const isAtHome = !!pantryItems[itemKey];

                    return (
                      <div
                        key={itemKey}
                        className={`p-3 rounded-xl border flex items-center justify-between transition-all group ${
                          isAtHome
                            ? 'bg-slate-950/40 border-slate-800/40 opacity-50 line-through text-slate-500'
                            : 'bg-slate-950/80 border-slate-800 text-slate-200 hover:border-emerald-500/40'
                        }`}
                      >
                        <div 
                          onClick={() => togglePantryItem(itemKey)}
                          className="flex items-center space-x-3 cursor-pointer flex-1"
                        >
                          <button type="button" className="text-slate-400 hover:text-emerald-400">
                            {isAtHome ? (
                              <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 shrink-0" />
                            )}
                          </button>
                          <div>
                            <span className="font-semibold text-xs text-white">{item.name}</span>
                            {item.regional_name && (
                              <span className="text-[11px] text-slate-400 ml-1.5 font-normal">({item.regional_name})</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className="text-xs font-bold font-mono text-emerald-400">
                            {item.unit}
                          </div>
                          <button
                            onClick={() => handleDeleteItem(cat, itemKey, item.name)}
                            className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-all opacity-0 group-hover:opacity-100"
                            title="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
