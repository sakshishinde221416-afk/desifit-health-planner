from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    health_check,
    auth_register,
    auth_login,
    auth_logout,
    auth_me,
    UserProfileViewSet,
    FoodItemViewSet,
    DailyMealLogViewSet,
    WorkoutLogViewSet,
    HydrationLogViewSet,
    WeightLogViewSet,
    hydration_decrement_view,
    hydration_reset_view,
    predict_calories_view,
    predict_health_risk_view,
    recommend_meal_plan_view,
    gemini_get_recipe_view,
    gemini_custom_prompt_view,
    regenerate_day_plan_view,
    swap_slot_view,
    apply_custom_to_slot_view,
    ai_suggest_workout_view,
    add_ingredients_to_grocery_view,
    dashboard_summary_view,
    grocery_list_view
)

router = DefaultRouter()
router.register(r'profiles', UserProfileViewSet, basename='userprofile')
router.register(r'food-items', FoodItemViewSet, basename='fooditem')
router.register(r'meal-logs', DailyMealLogViewSet, basename='dailymeallog')
router.register(r'workout-logs', WorkoutLogViewSet, basename='workoutlog')
router.register(r'hydration-logs', HydrationLogViewSet, basename='hydrationlog')
router.register(r'weight-logs', WeightLogViewSet, basename='weightlog')

urlpatterns = [
    path('health/', health_check, name='health_check'),
    path('auth/register/', auth_register, name='auth_register'),
    path('auth/login/', auth_login, name='auth_login'),
    path('auth/logout/', auth_logout, name='auth_logout'),
    path('auth/me/', auth_me, name='auth_me'),
    path('hydration-logs/decrement/', hydration_decrement_view, name='hydration_decrement'),
    path('hydration-logs/reset/', hydration_reset_view, name='hydration_reset'),
    path('ml/predict-calories/', predict_calories_view, name='predict_calories'),
    path('ml/predict-health-risk/', predict_health_risk_view, name='predict_health_risk'),
    path('meal-planner/recommend/', recommend_meal_plan_view, name='recommend_meal_plan'),
    path('meals/get-recipe/', gemini_get_recipe_view, name='gemini_get_recipe'),
    path('meals/custom-prompt/', gemini_custom_prompt_view, name='gemini_custom_prompt'),
    path('meals/regenerate-day-plan/', regenerate_day_plan_view, name='regenerate_day_plan'),
    path('meals/swap-slot/', swap_slot_view, name='swap_slot'),
    path('meals/apply-custom-to-slot/', apply_custom_to_slot_view, name='apply_custom_to_slot'),
    path('workouts/ai-suggest/', ai_suggest_workout_view, name='ai_suggest_workout'),
    path('grocery-list/add-ingredients/', add_ingredients_to_grocery_view, name='add_ingredients_to_grocery'),
    path('dashboard/summary/', dashboard_summary_view, name='dashboard_summary'),
    path('grocery-list/', grocery_list_view, name='grocery_list'),
    path('', include(router.urls)),
]
