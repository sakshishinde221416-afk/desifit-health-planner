import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('desifit_token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

export const getHealth = async () => {
  const response = await api.get('/health/');
  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post('/auth/login/', credentials);
  if (response.data?.token) {
    localStorage.setItem('desifit_token', response.data.token);
    localStorage.setItem('desifit_user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const registerUser = async (userData) => {
  const response = await api.post('/auth/register/', userData);
  if (response.data?.token) {
    localStorage.setItem('desifit_token', response.data.token);
    localStorage.setItem('desifit_user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const logoutUser = async () => {
  try {
    await api.post('/auth/logout/');
  } catch (err) {
    console.error("Logout request error:", err);
  } finally {
    localStorage.removeItem('desifit_token');
    localStorage.removeItem('desifit_user');
  }
};

export const getMe = async () => {
  const response = await api.get('/auth/me/');
  return response.data;
};

export const getDashboardSummary = async (dateStr) => {
  const params = dateStr ? { date: dateStr } : {};
  const response = await api.get('/dashboard/summary/', { params });
  return response.data;
};

export const getProfiles = async () => {
  const response = await api.get('/profiles/');
  return response.data;
};

export const createOrUpdateProfile = async (profileData) => {
  if (profileData.id) {
    const response = await api.put(`/profiles/${profileData.id}/`, profileData);
    return response.data;
  } else {
    const response = await api.post('/profiles/', profileData);
    return response.data;
  }
};

export const getFoodItems = async () => {
  const response = await api.get('/food-items/');
  return response.data;
};

export const getMealLogs = async (dateStr) => {
  const params = dateStr ? { date: dateStr } : {};
  const response = await api.get('/meal-logs/', { params });
  return response.data;
};

export const addMealLog = async (logData) => {
  const response = await api.post('/meal-logs/', logData);
  return response.data;
};

export const deleteMealLog = async (id) => {
  const response = await api.delete(`/meal-logs/${id}/`);
  return response.data;
};

export const getMealPlanRecommendations = async (dietPreference, customPrompt = '') => {
  const response = await api.post('/meal-planner/recommend/', {
    diet_preference: dietPreference,
    custom_prompt: customPrompt
  });
  return response.data;
};

export const getGeminiRecipe = async (dishName, dietType = 'Veg') => {
  const response = await api.post('/meals/get-recipe/', {
    dish_name: dishName,
    diet_type: dietType
  });
  return response.data;
};

export const getGeminiCustomPrompt = async (prompt, dietType = 'Veg') => {
  const response = await api.post('/meals/custom-prompt/', {
    prompt: prompt,
    diet_type: dietType
  });
  return response.data;
};

export const regenerateDayMealPlan = async (dietPreference = 'Veg', dailyCalories = 2000, userPreferences = '') => {
  const response = await api.post('/meals/regenerate-day-plan/', {
    diet_preference: dietPreference,
    daily_calories: dailyCalories,
    user_preferences: userPreferences
  });
  return response.data;
};

export const swapMealSlot = async (slot = 'lunch', dietPreference = 'Veg', targetSlotCalories = 500, userCustomPrompt = '') => {
  const response = await api.post('/meals/swap-slot/', {
    slot: slot,
    diet_preference: dietPreference,
    target_slot_calories: targetSlotCalories,
    user_custom_prompt: userCustomPrompt
  });
  return response.data;
};

export const applyCustomToSlot = async (targetSlot, searchedDish, dietPreference = 'Veg', targetCalories = 500) => {
  const response = await api.post('/meals/apply-custom-to-slot/', {
    target_slot: targetSlot,
    searched_dish: searchedDish,
    diet_preference: dietPreference,
    target_calories: targetCalories
  });
  return response.data;
};

export const addRecipeIngredientsToGroceryList = async (ingredients) => {
  const response = await api.post('/grocery-list/add-ingredients/', {
    ingredients: ingredients
  });
  return response.data;
};

export const getWorkoutLogs = async (dateStr) => {
  const params = dateStr ? { date: dateStr } : {};
  const response = await api.get('/workout-logs/', { params });
  return response.data;
};

export const addWorkoutLog = async (logData) => {
  const response = await api.post('/workout-logs/', logData);
  return response.data;
};

export const deleteWorkoutLog = async (id) => {
  const response = await api.delete(`/workout-logs/${id}/`);
  return response.data;
};

export const getAIWorkoutSuggestions = async (fitnessGoal = 'Weight Loss', currentWeight = 70, remainingCaloriesToday = 400, activityPreference = 'General') => {
  const response = await api.post('/workouts/ai-suggest/', {
    fitness_goal: fitnessGoal,
    current_weight: currentWeight,
    remaining_calories_today: remainingCaloriesToday,
    activity_preference: activityPreference,
    timestamp: Date.now(),
    random_seed: Math.random()
  });
  return response.data;
};

export const predictCalories = async (workoutData) => {
  const response = await api.post('/ml/predict-calories/', workoutData);
  return response.data;
};

export const predictHealthRisk = async (profileData) => {
  const response = await api.post('/ml/predict-health-risk/', profileData);
  return response.data;
};

export const getHydrationLogs = async (dateStr) => {
  const params = dateStr ? { date: dateStr } : {};
  const response = await api.get('/hydration-logs/', { params });
  return response.data;
};

export const addHydrationLog = async (hydrationData) => {
  const response = await api.post('/hydration-logs/', hydrationData);
  return response.data;
};

export const decrementHydrationLog = async (dateStr) => {
  const response = await api.post('/hydration-logs/decrement/', { date: dateStr });
  return response.data;
};

export const resetHydrationLog = async (dateStr) => {
  const response = await api.post('/hydration-logs/reset/', { date: dateStr });
  return response.data;
};

export const getWeightLogs = async () => {
  const response = await api.get('/weight-logs/');
  return response.data;
};

export const addWeightLog = async (weightData) => {
  const response = await api.post('/weight-logs/', weightData);
  return response.data;
};

export const deleteWeightLog = async (id) => {
  const response = await api.delete(`/weight-logs/${id}/`);
  return response.data;
};

export const getGroceryList = async (dateStr) => {
  const params = dateStr ? { date: dateStr } : {};
  const response = await api.get('/grocery-list/', { params });
  return response.data;
};

export default api;
