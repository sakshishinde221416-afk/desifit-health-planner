import datetime
from django.contrib.auth.models import User
from rest_framework import viewsets, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework.authtoken.models import Token

from .models import UserProfile, FoodItem, DailyMealLog, WorkoutLog, HydrationLog, WeightLog
from .serializers import (
    UserProfileSerializer, 
    FoodItemSerializer, 
    DailyMealLogSerializer, 
    WorkoutLogSerializer, 
    HydrationLogSerializer, 
    WeightLogSerializer
)
from .services import (
    calculate_bmr, 
    calculate_tdee, 
    predict_calorie_burn, 
    predict_cardiometabolic_risk,
    generate_desi_meal_plan,
    forecast_weight_target, 
    aggregate_grocery_list,
    add_recipe_ingredients_to_grocery_list
)
from .gemini_service import (
    generate_indian_recipe,
    generate_custom_meal_plan,
    regenerate_full_day_meal_plan,
    swap_meal_slot,
    apply_custom_to_slot_meal,
    generate_ai_workout_suggestions
)


def _get_active_user(request):
    """
    Helper to extract active authenticated User object from Token header or query param.
    """
    if request.user and request.user.is_authenticated:
        return request.user
    
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Token '):
        token_key = auth_header.split(' ')[1]
        token = Token.objects.filter(key=token_key).first()
        if token:
            return token.user
            
    username = request.query_params.get('username') or request.data.get('username')
    if username:
        user = User.objects.filter(username=username).first()
        if user:
            return user

    return User.objects.first()


@api_view(['GET'])
def health_check(request):
    """
    Health check API endpoint.
    """
    return Response({
        "status": "ok",
        "database": "connected"
    })


@api_view(['POST'])
def auth_register(request):
    """
    POST /api/auth/register/
    Registers a new user and user profile.
    """
    data = request.data
    email = data.get('email', '').strip().lower()
    username = data.get('username', email.split('@')[0] if email else 'user').strip().lower()
    password = data.get('password', '')
    first_name = data.get('first_name', 'User')

    if not email or not password:
        return Response({"status": "error", "message": "Please provide a valid email and password."}, status=400)

    if User.objects.filter(email=email).exists() or User.objects.filter(username=username).exists():
        return Response({"status": "error", "message": "An account with this email or username already exists."}, status=400)

    user = User.objects.create_user(username=username, email=email, password=password, first_name=first_name)
    token, _ = Token.objects.get_or_create(user=user)

    profile = UserProfile.objects.create(
        user=user,
        age=int(data.get('age', 25)),
        gender=data.get('gender', 'Male'),
        height_cm=float(data.get('height_cm', 170.0)),
        weight_kg=float(data.get('weight_kg', 70.0)),
        target_weight_kg=float(data.get('target_weight_kg', 65.0)),
        activity_level=data.get('activity_level', 'Moderately Active'),
        diet_preference=data.get('diet_preference', 'Veg')
    )

    return Response({
        "status": "success",
        "token": token.key,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name
        },
        "profile": UserProfileSerializer(profile).data
    })


@api_view(['POST'])
def auth_login(request):
    """
    POST /api/auth/login/
    Authenticates user and returns API auth token.
    """
    data = request.data
    email_or_user = data.get('email', data.get('username', '')).strip().lower()
    password = data.get('password', '')

    user = User.objects.filter(email=email_or_user).first() or User.objects.filter(username=email_or_user).first()
    if not user or not user.check_password(password):
        return Response({"status": "error", "message": "Invalid email address or password. Please try again."}, status=400)

    token, _ = Token.objects.get_or_create(user=user)
    profile = getattr(user, 'profile', None)
    if not profile:
        profile = UserProfile.objects.create(user=user)

    return Response({
        "status": "success",
        "token": token.key,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name
        },
        "profile": UserProfileSerializer(profile).data
    })


@api_view(['POST'])
def auth_logout(request):
    """
    POST /api/auth/logout/
    """
    user = _get_active_user(request)
    if user:
        Token.objects.filter(user=user).delete()
    return Response({"status": "success", "message": "Logged out successfully."})


@api_view(['GET'])
def auth_me(request):
    """
    GET /api/auth/me/
    Returns current authenticated user and profile information.
    """
    user = _get_active_user(request)
    if not user:
        return Response({"status": "error", "message": "Authentication required"}, status=401)

    profile = getattr(user, 'profile', None)
    if not profile:
        profile = UserProfile.objects.create(user=user)

    return Response({
        "status": "success",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name
        },
        "profile": UserProfileSerializer(profile).data
    })


class UserProfileViewSet(viewsets.ModelViewSet):
    queryset = UserProfile.objects.all()
    serializer_class = UserProfileSerializer

    def create(self, request, *args, **kwargs):
        user = _get_active_user(request)
        profile = getattr(user, 'profile', None) if user else None
        data = request.data.copy()
        data['is_onboarded'] = True
        
        if profile:
            serializer = self.get_serializer(profile, data=data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        else:
            if user:
                data['user'] = user.id
            serializer = self.get_serializer(data=data)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)


class FoodItemViewSet(viewsets.ModelViewSet):
    queryset = FoodItem.objects.all()
    serializer_class = FoodItemSerializer


class DailyMealLogViewSet(viewsets.ModelViewSet):
    queryset = DailyMealLog.objects.all().select_related('food_item')
    serializer_class = DailyMealLogSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        user = _get_active_user(self.request)
        if user and hasattr(user, 'profile'):
            queryset = queryset.filter(user=user.profile)
        log_date = self.request.query_params.get('date', None)
        if log_date:
            queryset = queryset.filter(date=log_date)
        return queryset

    def perform_create(self, serializer):
        user = _get_active_user(self.request)
        profile = getattr(user, 'profile', None) if user else None
        serializer.save(user=profile)


class WorkoutLogViewSet(viewsets.ModelViewSet):
    queryset = WorkoutLog.objects.all()
    serializer_class = WorkoutLogSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        user = _get_active_user(self.request)
        if user and hasattr(user, 'profile'):
            queryset = queryset.filter(user=user.profile)
        log_date = self.request.query_params.get('date', None)
        if log_date:
            queryset = queryset.filter(date=log_date)
        return queryset

    def perform_create(self, serializer):
        user = _get_active_user(self.request)
        profile = getattr(user, 'profile', None) if user else None
        serializer.save(user=profile)


class HydrationLogViewSet(viewsets.ModelViewSet):
    queryset = HydrationLog.objects.all()
    serializer_class = HydrationLogSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        user = _get_active_user(self.request)
        if user and hasattr(user, 'profile'):
            queryset = queryset.filter(user=user.profile)
        log_date = self.request.query_params.get('date', None)
        if log_date:
            queryset = queryset.filter(date=log_date)
        return queryset

    def perform_create(self, serializer):
        user = _get_active_user(self.request)
        profile = getattr(user, 'profile', None) if user else None
        serializer.save(user=profile)


class WeightLogViewSet(viewsets.ModelViewSet):
    queryset = WeightLog.objects.all()
    serializer_class = WeightLogSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        user = _get_active_user(self.request)
        if user and hasattr(user, 'profile'):
            queryset = queryset.filter(user=user.profile)
        return queryset

    def perform_create(self, serializer):
        user = _get_active_user(self.request)
        profile = getattr(user, 'profile', None) if user else None
        serializer.save(user=profile)


@api_view(['POST'])
def hydration_decrement_view(request):
    """
    POST /api/hydration-logs/decrement/
    Decrements water intake (-1 glass / 250ml) for today, min 0.
    """
    target_date_str = request.data.get('date', datetime.date.today().isoformat())
    try:
        target_date = datetime.date.fromisoformat(target_date_str)
    except ValueError:
        target_date = datetime.date.today()

    user = _get_active_user(request)
    profile = getattr(user, 'profile', None) if user else UserProfile.objects.first()

    log = HydrationLog.objects.filter(user=profile, date=target_date).first()
    if log:
        if log.glasses_count > 1:
            log.glasses_count -= 1
            log.save()
            return Response({"status": "success", "glasses_count": log.glasses_count})
        else:
            log.delete()
            return Response({"status": "success", "glasses_count": 0, "message": "Hydration count set to 0"})
    else:
        return Response({"status": "success", "glasses_count": 0})


@api_view(['POST'])
def hydration_reset_view(request):
    """
    POST /api/hydration-logs/reset/
    Resets today's water intake to 0 glasses.
    """
    target_date_str = request.data.get('date', datetime.date.today().isoformat())
    try:
        target_date = datetime.date.fromisoformat(target_date_str)
    except ValueError:
        target_date = datetime.date.today()

    user = _get_active_user(request)
    profile = getattr(user, 'profile', None) if user else UserProfile.objects.first()

    HydrationLog.objects.filter(user=profile, date=target_date).delete()
    return Response({"status": "success", "glasses_count": 0, "message": "Today's hydration reset to 0"})


@api_view(['POST'])
def predict_calories_view(request):
    """
    POST /api/ml/predict-calories/
    Predicts calorie burn using Random Forest model.
    """
    data = request.data
    try:
        age = int(data.get('age', 25))
        gender = str(data.get('gender', 'Male'))
        weight_kg = float(data.get('weight_kg', 70.0))
        height_cm = float(data.get('height_cm', 170.0))
        workout_type = str(data.get('workout_type', 'Cardio'))
        duration_mins = int(data.get('duration_mins', 30))

        predicted_burn = predict_calorie_burn(
            age=age,
            gender=gender,
            weight_kg=weight_kg,
            height_cm=height_cm,
            workout_type=workout_type,
            duration_mins=duration_mins
        )

        return Response({
            "status": "success",
            "workout_type": workout_type,
            "duration_mins": duration_mins,
            "calories_burned": predicted_burn
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({
            "status": "error",
            "message": "Unable to calculate burn. Please check parameters."
        }, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def predict_health_risk_view(request):
    """
    POST /api/ml/predict-health-risk/
    Predicts health & cardiometabolic risk.
    """
    data = request.data
    try:
        age = int(data.get('age', 25))
        gender = str(data.get('gender', 'Male'))
        height_cm = float(data.get('height_cm', 170.0))
        weight_kg = float(data.get('weight_kg', 70.0))
        is_active = int(data.get('is_active', 1))

        risk_data = predict_cardiometabolic_risk(
            age=age,
            gender=gender,
            height_cm=height_cm,
            weight_kg=weight_kg,
            is_active=is_active
        )

        return Response(risk_data, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({
            "status": "error",
            "message": "Unable to complete health risk assessment."
        }, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST', 'GET'])
def recommend_meal_plan_view(request):
    """
    POST/GET /api/meal-planner/recommend/
    Returns tailored 5-meal daily schedule with step-by-step cooking instructions.
    """
    if request.method == 'POST':
        data = request.data
        diet_preference = data.get('diet_preference') or data.get('diet', 'Veg')
        custom_prompt = data.get('custom_prompt', '')
    else:
        diet_preference = request.query_params.get('diet', 'Veg')
        custom_prompt = request.query_params.get('prompt', '')

    user = _get_active_user(request)
    profile = getattr(user, 'profile', None) if user else UserProfile.objects.first()
    if profile and not diet_preference:
        diet_preference = profile.diet_preference

    result = generate_desi_meal_plan(
        diet_preference=diet_preference,
        custom_prompt=custom_prompt
    )
    return Response(result, status=status.HTTP_200_OK)


@api_view(['POST'])
def gemini_get_recipe_view(request):
    """
    POST /api/meals/get-recipe/
    Accepts {'dish_name': '...', 'diet_type': '...'}
    Returns structured Gemini recipe payload.
    """
    data = request.data
    dish_name = data.get('dish_name', 'Moong Dal Khichdi')
    diet_type = data.get('diet_type', 'Veg')

    result = generate_indian_recipe(dish_name=dish_name, diet_type=diet_type)
    return Response(result, status=status.HTTP_200_OK)


@api_view(['POST'])
def gemini_custom_prompt_view(request):
    """
    POST /api/meals/custom-prompt/
    Accepts {'prompt': '...', 'diet_type': '...'}
    Returns structured Gemini recipe/meal match.
    """
    data = request.data
    prompt = data.get('prompt', 'High protein lunch')
    diet_type = data.get('diet_type', 'Veg')

    user = _get_active_user(request)
    profile = getattr(user, 'profile', None) if user else UserProfile.objects.first()
    target_calories = 2000.0
    if profile:
        bmr = calculate_bmr(profile.age, profile.gender, profile.height_cm, profile.weight_kg)
        tdee = calculate_tdee(bmr, profile.activity_level)
        target_calories = tdee

    result = generate_custom_meal_plan(user_query=prompt, diet_preference=diet_type, daily_calorie_target=target_calories)
    return Response(result, status=status.HTTP_200_OK)


@api_view(['POST'])
def regenerate_day_plan_view(request):
    """
    POST /api/meals/regenerate-day-plan/
    Generates a fresh non-repetitive 5-meal Indian day plan with regional dishes.
    """
    data = request.data
    diet_preference = data.get('diet_preference', 'Veg')
    daily_calories = float(data.get('daily_calories', 2000.0))
    user_preferences = data.get('user_preferences', '')

    result = regenerate_full_day_meal_plan(
        diet_preference=diet_preference,
        daily_calories=daily_calories,
        user_preferences=user_preferences
    )
    return Response(result, status=status.HTTP_200_OK)


@api_view(['POST'])
def swap_slot_view(request):
    """
    POST /api/meals/swap-slot/
    Swaps a single meal slot with a replacement dish matching exact macros/calories.
    """
    data = request.data
    slot = data.get('slot', 'lunch')
    diet_preference = data.get('diet_preference', 'Veg')
    target_slot_calories = float(data.get('target_slot_calories', 500.0))
    user_custom_prompt = data.get('user_custom_prompt', '')

    result = swap_meal_slot(
        slot=slot,
        diet_preference=diet_preference,
        target_slot_calories=target_slot_calories,
        user_custom_prompt=user_custom_prompt
    )
    return Response(result, status=status.HTTP_200_OK)


@api_view(['POST'])
def apply_custom_to_slot_view(request):
    """
    POST /api/meals/apply-custom-to-slot/
    Intelligently pairs a searched dish with staples & sides into a balanced meal for the target slot.
    """
    data = request.data
    target_slot = data.get('target_slot', 'lunch')
    searched_dish = data.get('searched_dish', 'Paneer Tikka')
    diet_preference = data.get('diet_preference', 'Veg')
    target_calories = float(data.get('target_calories', 500.0))

    result = apply_custom_to_slot_meal(
        target_slot=target_slot,
        searched_dish=searched_dish,
        diet_preference=diet_preference,
        target_calories=target_calories
    )
    return Response(result, status=status.HTTP_200_OK)


@api_view(['POST'])
def ai_suggest_workout_view(request):
    """
    POST /api/workouts/ai-suggest/
    Generates 3 dynamic, personalized Indian-friendly workout suggestions using Gemini AI.
    """
    data = request.data
    fitness_goal = data.get('fitness_goal', 'Weight Loss')
    current_weight = float(data.get('current_weight', 70.0))
    remaining_calories_today = float(data.get('remaining_calories_today', 400.0))
    activity_preference = data.get('activity_preference', 'General')

    result = generate_ai_workout_suggestions(
        fitness_goal=fitness_goal,
        current_weight=current_weight,
        remaining_calories_today=remaining_calories_today,
        activity_preference=activity_preference
    )
    return Response(result, status=status.HTTP_200_OK)


@api_view(['POST'])
def add_ingredients_to_grocery_view(request):
    """
    POST /api/grocery-list/add-ingredients/
    Accepts {'ingredients': ["200g Paneer", "2 medium Onions", "1 tsp Garam Masala", "1 cup Basmati Rice"]}
    Categorizes each ingredient and merges into active profile's Kirana grocery list.
    """
    data = request.data
    ingredients = data.get('ingredients', [])
    if not isinstance(ingredients, list) or len(ingredients) == 0:
        return Response({"status": "error", "message": "No valid ingredients list provided."}, status=400)

    user = _get_active_user(request)
    profile = getattr(user, 'profile', None) if user else UserProfile.objects.first()
    if not profile:
        profile = UserProfile.objects.create()

    result = add_recipe_ingredients_to_grocery_list(profile, ingredients)
    return Response(result, status=status.HTTP_200_OK)


@api_view(['GET'])
def dashboard_summary_view(request):
    """
    GET /api/dashboard/summary/
    Returns daily calories, macro rings, hydration, net calories, weight target, and health assessment.
    """
    target_date_str = request.query_params.get('date', datetime.date.today().isoformat())
    try:
        target_date = datetime.date.fromisoformat(target_date_str)
    except ValueError:
        target_date = datetime.date.today()

    user = _get_active_user(request)
    profile = getattr(user, 'profile', None) if user else UserProfile.objects.first()
    if not profile:
        profile = UserProfile.objects.create(
            age=25,
            gender='Male',
            height_cm=170.0,
            weight_kg=70.0,
            target_weight_kg=65.0,
            activity_level='Moderately Active',
            diet_preference='Veg'
        )

    bmr = calculate_bmr(profile.age, profile.gender, profile.height_cm, profile.weight_kg)
    tdee = calculate_tdee(bmr, profile.activity_level)

    is_active = 0 if profile.activity_level == 'Sedentary' else 1
    health_risk = predict_cardiometabolic_risk(
        age=profile.age,
        gender=profile.gender,
        height_cm=profile.height_cm,
        weight_kg=profile.weight_kg,
        is_active=is_active
    )

    # Fetch user daily meal logs
    meal_logs = DailyMealLog.objects.filter(user=profile, date=target_date).select_related('food_item')
    consumed_calories = sum(log.food_item.calories * log.quantity for log in meal_logs)
    consumed_protein = sum(log.food_item.protein * log.quantity for log in meal_logs)
    consumed_carbs = sum(log.food_item.carbs * log.quantity for log in meal_logs)
    consumed_fats = sum(log.food_item.fats * log.quantity for log in meal_logs)

    # Fetch workout logs
    workout_logs = WorkoutLog.objects.filter(user=profile, date=target_date)
    burned_calories = sum(log.calories_burned for log in workout_logs)

    # Fetch hydration logs
    hydration_logs = HydrationLog.objects.filter(user=profile, date=target_date)
    glasses_count = sum(log.glasses_count for log in hydration_logs)

    net_calories = consumed_calories - burned_calories

    forecaster = forecast_weight_target(
        current_weight=profile.weight_kg,
        target_weight=profile.target_weight_kg,
        tdee=tdee,
        daily_intake=consumed_calories,
        daily_burned=burned_calories
    )
    
    target_calories = forecaster["recommended_daily_calories"]

    target_carbs_g = round((target_calories * 0.50) / 4.0, 1)
    target_protein_g = round((target_calories * 0.25) / 4.0, 1)
    target_fats_g = round((target_calories * 0.25) / 9.0, 1)

    # Compute 7-day history (last 6 days + target_date) strictly database-driven
    day_labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    weekly_history = []

    for days_back in range(6, -1, -1):
        d = target_date - datetime.timedelta(days=days_back)
        lbl = "Today" if days_back == 0 else day_labels[d.weekday()]
        
        m_logs = DailyMealLog.objects.filter(user=profile, date=d).select_related('food_item')
        d_intake = sum(log.food_item.calories * log.quantity for log in m_logs)
        
        w_logs = WorkoutLog.objects.filter(user=profile, date=d)
        d_burn = sum(log.calories_burned for log in w_logs)

        weekly_history.append({
            "day": lbl,
            "date": d.isoformat(),
            "intake": round(d_intake, 1),
            "burn": round(d_burn, 1),
            "target": target_calories
        })

    return Response({
        "date": target_date.isoformat(),
        "user_profile": UserProfileSerializer(profile).data,
        "bmr": bmr,
        "tdee": tdee,
        "health_risk": health_risk,
        "calories": {
            "consumed": round(consumed_calories, 1),
            "burned": round(burned_calories, 1),
            "net": round(net_calories, 1),
            "target": target_calories,
            "remaining": round(max(0.0, target_calories - net_calories), 1)
        },
        "macros": {
            "protein": {"consumed": round(consumed_protein, 1), "target": target_protein_g, "unit": "g"},
            "carbs": {"consumed": round(consumed_carbs, 1), "target": target_carbs_g, "unit": "g"},
            "fats": {"consumed": round(consumed_fats, 1), "target": target_fats_g, "unit": "g"}
        },
        "hydration": {
            "glasses_count": glasses_count,
            "total_ml": glasses_count * 250,
            "target_glasses": 12,
            "target_ml": 3000
        },
        "forecast": forecaster,
        "weekly_history": weekly_history
    })


@api_view(['GET'])
def grocery_list_view(request):
    """
    GET /api/grocery-list/
    Returns categorized Kirana shopping list from logged food items.
    """
    target_date_str = request.query_params.get('date', None)
    user = _get_active_user(request)
    profile = getattr(user, 'profile', None) if user else UserProfile.objects.first()

    if target_date_str:
        try:
            target_date = datetime.date.fromisoformat(target_date_str)
            meal_logs = DailyMealLog.objects.filter(user=profile, date=target_date).select_related('food_item')
        except ValueError:
            meal_logs = DailyMealLog.objects.filter(user=profile).select_related('food_item')
    else:
        meal_logs = DailyMealLog.objects.filter(user=profile).select_related('food_item')

    if not meal_logs.exists():
        food_items = FoodItem.objects.all()[:15]
        categories = {
            'Kirana & Staples': [],
            'Fresh Sabzi & Produce': [],
            'Dairy': [],
            'Masale': []
        }
        for item in food_items:
            cat = item.category if item.category in categories else 'Kirana & Staples'
            categories[cat].append({
                'id': item.id,
                'name': item.name,
                'regional_name': item.regional_name,
                'quantity': 1.0,
                'unit': item.serving_size_unit
            })
        return Response({
            "status": "success",
            "source": "database_inventory",
            "categories": categories
        })

    grocery_data = aggregate_grocery_list(meal_logs)
    return Response({
        "status": "success",
        "source": "logged_meals",
        "categories": grocery_data
    })
