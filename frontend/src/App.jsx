import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Utensils, 
  PlusCircle, 
  Dumbbell, 
  ShoppingBag, 
  TrendingUp, 
  User, 
  RefreshCw, 
  CheckCircle2, 
  LogOut,
  LogIn,
  UserCheck
} from 'lucide-react';

import { getHealth, getDashboardSummary, addHydrationLog, logoutUser } from './services/api';

import DashboardView from './components/DashboardView';
import MealPlannerView from './components/MealPlannerView';
import FoodLoggerView from './components/FoodLoggerView';
import FitnessTrackerView from './components/FitnessTrackerView';
import GroceryListView from './components/GroceryListView';
import WeightForecastView from './components/WeightForecastView';
import ProfileSettingsView from './components/ProfileSettingsView';
import AuthModal from './components/AuthModal';
import OnboardingModal from './components/OnboardingModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [backendOnline, setBackendOnline] = useState(false);
  const [checkingBackend, setCheckingBackend] = useState(true);
  const [summary, setSummary] = useState(null);
  const [toast, setToast] = useState(null);

  // Auth State
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('desifit_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState(true); // true = Login, false = Register

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchHealthAndSummary = async () => {
    setCheckingBackend(true);
    try {
      const healthData = await getHealth();
      if (healthData && healthData.status === 'ok') {
        setBackendOnline(true);
        const summaryData = await getDashboardSummary();
        setSummary(summaryData);
      } else {
        setBackendOnline(false);
      }
    } catch (err) {
      setBackendOnline(false);
      console.error("Health check error:", err);
    } finally {
      setCheckingBackend(false);
    }
  };

  useEffect(() => {
    fetchHealthAndSummary();
  }, [user]);

  const handleAuthSuccess = (authUser, authProfile) => {
    setUser(authUser);
    showToast(`Welcome, ${authUser.first_name || authUser.username}! 🎉`);
    fetchHealthAndSummary();
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setAuthModalMode(true); // Default to Login mode after logout
    setIsAuthModalOpen(true); // Automatically open Auth Modal after logout
    showToast("Signed out successfully. Select a account to log in.");
    fetchHealthAndSummary();
  };

  const handleLogHydration = async (count = 1) => {
    try {
      await addHydrationLog({
        glasses_count: count,
        date: new Date().toISOString().split('T')[0]
      });
      showToast(`Added ${count} glass of water (250ml)! 💧`);
      fetchHealthAndSummary();
    } catch (err) {
      showToast("Unable to update hydration. Please try again.", "error");
    }
  };

  const openLoginModal = () => {
    setAuthModalMode(true);
    setIsAuthModalOpen(true);
  };

  const openRegisterModal = () => {
    setAuthModalMode(false);
    setIsAuthModalOpen(true);
  };

  const navTabs = [
    { id: 'dashboard', label: 'Dashboard & Daily Log', icon: LayoutDashboard },
    { id: 'planner', label: 'Desi Meal Planner', icon: Utensils },
    { id: 'logger', label: 'Indian Food Logger', icon: PlusCircle },
    { id: 'fitness', label: 'Smart Workout Tracker', icon: Dumbbell },
    { id: 'grocery', label: 'Kirana Grocery List', icon: ShoppingBag },
    { id: 'forecast', label: 'Weight & Health Forecast', icon: TrendingUp },
    { id: 'profile', label: 'Profile & Targets', icon: User },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-hidden selection:bg-emerald-500 selection:text-slate-950">
      
      {/* Background glow shapes */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2"></div>
      <div className="absolute top-1/3 right-10 w-96 h-96 bg-saffron-500/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 right-6 z-50 animate-bounce">
          <div className={`px-4 py-3 rounded-xl border text-xs font-bold shadow-2xl flex items-center space-x-2 backdrop-blur-md ${
            toast.type === 'error'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-300'
              : 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300'
          }`}>
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialLoginMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-slate-800/80 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          
          {/* Logo & Title */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-saffron-400 p-0.5 shadow-lg shadow-emerald-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Dumbbell className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-emerald-400 bg-clip-text text-transparent">
                DesiFit & Macro Planner
              </h1>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                Smart Indian Nutrition, Fitness & Kirana System
              </p>
            </div>
          </div>

          {/* System Status & Auth Header Controls */}
          <div className="flex items-center space-x-3">
            
            {/* System Status Badge */}
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full border border-slate-800 bg-slate-950/80 text-xs font-semibold backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${backendOnline ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${backendOnline ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
              </span>
              <span className="text-slate-300">System Status:</span>
              <span className={backendOnline ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                {checkingBackend ? 'Checking...' : backendOnline ? 'Active' : 'Offline'}
              </span>
            </div>

            {/* Auth Login / User Status Button */}
            {user ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={openLoginModal}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700/80 text-xs font-bold flex items-center space-x-1.5 transition-all"
                  title="Switch user account"
                >
                  <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="max-w-[100px] truncate">{user.first_name || user.username}</span>
                </button>
                <button
                  onClick={handleLogout}
                  title="Sign Out"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 border border-slate-700/80 transition-all active:scale-95"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <button
                  onClick={openLoginModal}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-md shadow-emerald-500/10 active:scale-95"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Log In / Demo</span>
                </button>
              </div>
            )}

            {/* Refresh Data Button */}
            <button
              onClick={fetchHealthAndSummary}
              disabled={checkingBackend}
              title="Refresh Summary"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80 transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${checkingBackend ? 'animate-spin' : ''}`} />
            </button>

          </div>

        </div>

        {/* Tab Navigation Menu */}
        <nav className="max-w-7xl mx-auto mt-3 pt-2 border-t border-slate-800/60 overflow-x-auto no-scrollbar">
          <div className="flex space-x-1 min-w-max pb-1">
            {navTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold shadow-md shadow-emerald-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main App Content View Switcher */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 z-10">
        {activeTab === 'dashboard' && (
          <DashboardView
            summary={summary}
            onRefresh={fetchHealthAndSummary}
            onLogHydration={handleLogHydration}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'planner' && (
          <MealPlannerView
            userProfile={summary?.user_profile}
          />
        )}

        {activeTab === 'logger' && (
          <FoodLoggerView
            onMealLogged={() => {
              fetchHealthAndSummary();
              showToast("Meal logged successfully!");
            }}
          />
        )}

        {activeTab === 'fitness' && (
          <FitnessTrackerView
            userProfile={summary?.user_profile}
            onWorkoutLogged={() => {
              fetchHealthAndSummary();
              showToast("Workout session saved!");
            }}
          />
        )}

        {activeTab === 'grocery' && (
          <GroceryListView />
        )}

        {activeTab === 'forecast' && (
          <WeightForecastView
            userProfile={summary?.user_profile}
            onWeightLogged={() => {
              fetchHealthAndSummary();
              showToast("Weight check-in recorded!");
            }}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileSettingsView
            userProfile={summary?.user_profile}
            onProfileUpdated={(newProfile) => {
              fetchHealthAndSummary();
              showToast("Profile settings saved!");
            }}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-xs text-slate-500 z-10">
        DesiFit & Macro Planner — Full-Stack Django REST + PostgreSQL + React Architecture
      </footer>

      {/* First-Time User Mandatory Onboarding Profile Setup Modal */}
      {summary?.user_profile && summary.user_profile.is_onboarded === false && (
        <OnboardingModal
          userProfile={summary.user_profile}
          onComplete={async (updatedProfile) => {
            await fetchHealthAndSummary();
            showToast("Welcome to DesiFit! Your personalized profile is ready 🚀");
          }}
        />
      )}

    </div>
  );
}
