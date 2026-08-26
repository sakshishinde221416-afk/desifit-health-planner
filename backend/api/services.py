import os
import joblib
import pandas as pd
import datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# Cache loaded models & mappings
_MODEL = None
_WORKOUT_MAP = None
_HEALTH_RISK_MODEL = None

def _get_ml_components():
    global _MODEL, _WORKOUT_MAP
    if _MODEL is None or _WORKOUT_MAP is None:
        try:
            model_path = BASE_DIR / 'ml' / 'calorie_burn_model.pkl'
            map_path = BASE_DIR / 'ml' / 'workout_type_map.pkl'
            if model_path.exists() and map_path.exists():
                _MODEL = joblib.load(model_path)
                _WORKOUT_MAP = joblib.load(map_path)
        except Exception as e:
            print(f"Warning: Could not load ML model: {e}")
            _MODEL = None
            _WORKOUT_MAP = {'Cardio': 0, 'Strength': 1, 'Yoga': 2, 'HIIT': 3}
    
    if _WORKOUT_MAP is None:
        _WORKOUT_MAP = {'Cardio': 0, 'Strength': 1, 'Yoga': 2, 'HIIT': 3}
        
    return _MODEL, _WORKOUT_MAP


def _get_health_risk_model():
    global _HEALTH_RISK_MODEL
    if _HEALTH_RISK_MODEL is None:
        try:
            model_path = BASE_DIR / 'ml' / 'health_risk_model.pkl'
            if model_path.exists():
                _HEALTH_RISK_MODEL = joblib.load(model_path)
        except Exception as e:
            print(f"Warning: Could not load health_risk_model.pkl: {e}")
            _HEALTH_RISK_MODEL = None
    return _HEALTH_RISK_MODEL


def calculate_bmr(age: int, gender: str, height_cm: float, weight_kg: float) -> float:
    """
    Calculates Basal Metabolic Rate (BMR) using Mifflin-St Jeor Equation.
    """
    if gender.lower() in ['male', 'm']:
        bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + 5
    else:
        bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) - 161
    return round(bmr, 2)


def calculate_tdee(bmr: float, activity_level: str) -> float:
    """
    Calculates Total Daily Energy Expenditure (TDEE) based on activity level.
    """
    multipliers = {
        'Sedentary': 1.2,
        'Lightly Active': 1.375,
        'Moderately Active': 1.55,
        'Very Active': 1.725,
        'Extra Active': 1.9
    }
    multiplier = multipliers.get(activity_level, 1.55)
    return round(bmr * multiplier, 2)


def predict_calorie_burn(age: int, gender: str, weight_kg: float, height_cm: float, workout_type: str, duration_mins: int) -> float:
    """
    Predicts calories burned using trained Kaggle model (ml.ml_service).
    """
    from ml.ml_service import predict_workout_burn
    return predict_workout_burn(
        age=age,
        gender=gender,
        height_cm=height_cm,
        weight_kg=weight_kg,
        workout_type=workout_type,
        duration_mins=duration_mins
    )


def predict_cardiometabolic_risk(age: int, gender: str, height_cm: float, weight_kg: float, is_active: int = 1) -> dict:
    """
    Predicts cardiometabolic risk using trained Kaggle model (ml.ml_service).
    """
    from ml.ml_service import evaluate_cardiometabolic_risk
    activity_level = "Sedentary" if is_active == 0 else "Moderately Active"
    return evaluate_cardiometabolic_risk(
        age=age,
        gender=gender,
        height_cm=height_cm,
        weight_kg=weight_kg,
        activity_level=activity_level
    )


def generate_desi_meal_plan(diet_preference: str = 'Veg', calorie_target: float = 2000.0, custom_prompt: str = None) -> dict:
    """
    Generates a tailored 5-meal daily schedule filtered dynamically by diet preference
    with step-by-step cooking prep instructions and custom prompt matching.
    """
    diet = diet_preference.strip() if diet_preference else 'Veg'
    
    meal_database = {
        'Veg': [
            {
                "slot": "Breakfast",
                "time": "8:00 AM",
                "dish": "Ragi Dosa with Coconut Mint Chutney",
                "regional_name": "रागी डोसा",
                "calories": 230.0,
                "protein": "8.0g",
                "carbs": "38.0g",
                "fats": "5.5g",
                "cook_time_mins": 15,
                "ingredients": ["Ragi flour", "Urad dal batter", "Fresh grated coconut", "Mint & Green chillies", "Curry leaves"],
                "prep_instructions": [
                    "Mix 1/2 cup Ragi flour with fermented Urad dal batter and a pinch of salt.",
                    "Heat a non-stick tawa, ladle the batter, and spread thinly in circles.",
                    "Drizzle 1/2 tsp ghee/oil and cook until crisp on medium flame for 2-3 mins.",
                    "Grind coconut, mint, coriander, and green chillies into a smooth chutney."
                ]
            },
            {
                "slot": "Mid-Morning Snack",
                "time": "11:00 AM",
                "dish": "Sprouts & Pomegranate Chaat",
                "regional_name": "अंकुरित मूँग चाट",
                "calories": 140.0,
                "protein": "9.5g",
                "carbs": "22.0g",
                "fats": "1.0g",
                "cook_time_mins": 5,
                "ingredients": ["Steamed Moong sprouts", "Pomegranate seeds", "Finely chopped cucumber & tomato", "Chaat masala", "Lemon juice"],
                "prep_instructions": [
                    "Steam fresh Moong sprouts lightly for 3 minutes.",
                    "In a bowl, combine sprouts, pomegranate, cucumber, and tomato.",
                    "Toss with fresh lemon juice, roasted cumin powder, and rock salt."
                ]
            },
            {
                "slot": "Lunch",
                "time": "1:30 PM",
                "dish": "Moong Dal Khichdi + Curd & Roasted Papad",
                "regional_name": "मूंग दाल खिचड़ी और ताज़ा दही",
                "calories": 410.0,
                "protein": "16.0g",
                "carbs": "64.0g",
                "fats": "9.0g",
                "cook_time_mins": 20,
                "ingredients": ["Yellow Moong dal", "Basmati rice", "Ghee", "Cumin & Hing", "Turmeric", "Fresh Curd"],
                "prep_instructions": [
                    "Wash equal parts Moong dal and rice. Soak for 15 minutes.",
                    "Heat 1 tsp ghee in pressure cooker, temper cumin seeds, hing, and ginger.",
                    "Add dal, rice, turmeric, salt, and 3.5 cups water. Cook for 4 whistles.",
                    "Serve warm with a bowl of fresh homemade curd."
                ]
            },
            {
                "slot": "Evening Snack",
                "time": "5:00 PM",
                "dish": "Paneer Tikka Salad with Mint Dip",
                "regional_name": "पनीर टिक्का सलाद",
                "calories": 240.0,
                "protein": "16.5g",
                "carbs": "8.0g",
                "fats": "16.0g",
                "cook_time_mins": 15,
                "ingredients": ["Paneer cubes (100g)", "Capsicum & Onion petals", "Hung curd marinade", "Kashmiri red chilli", "Garam masala"],
                "prep_instructions": [
                    "Marinate paneer, capsicum, and onions in hung curd and tandoori spices for 10 mins.",
                    "Grill on a hot skillet or air-fry at 180°C for 10-12 minutes until golden brown.",
                    "Serve over bed of shredded cucumber and mint yogurt dip."
                ]
            },
            {
                "slot": "Dinner",
                "time": "8:30 PM",
                "dish": "Palak Paneer Curry + 2 Multigrain Rotis",
                "regional_name": "पालक पनीर और मिस्सी/मल्टीग्रेन रोटी",
                "calories": 380.0,
                "protein": "21.0g",
                "carbs": "36.0g",
                "fats": "16.0g",
                "cook_time_mins": 25,
                "ingredients": ["Fresh Spinach (Palak)", "Low-fat Paneer", "Garlic & Onion puree", "Multigrain atta"],
                "prep_instructions": [
                    "Blanch spinach leaves in boiling water for 2 mins, then shock in cold water and purée.",
                    "Sauté minced garlic, onion, and tomato puree in 1 tsp oil.",
                    "Add spinach purée, sautéed paneer cubes, and simmer for 5-7 minutes.",
                    "Serve hot with 2 soft multigrain rotis."
                ]
            }
        ],
        'Non-Veg': [
            {
                "slot": "Breakfast",
                "time": "8:00 AM",
                "dish": "Masala Egg Omelette with Whole Wheat Toast",
                "regional_name": "अंडा ऑमलेट और टोस्ट",
                "calories": 280.0,
                "protein": "18.5g",
                "carbs": "22.0g",
                "fats": "12.0g",
                "cook_time_mins": 10,
                "ingredients": ["2 Eggs", "Chopped onion, tomato & green chilli", "Brown bread", "Black pepper", "Butter"],
                "prep_instructions": [
                    "Whisk 2 eggs with chopped onions, tomatoes, coriander, green chillies, and salt.",
                    "Heat pan with 1/2 tsp butter, pour mixture, and cook on medium flame for 2 mins.",
                    "Flip and cook the other side for 1 min. Serve with toasted brown bread."
                ]
            },
            {
                "slot": "Mid-Morning Snack",
                "time": "11:00 AM",
                "dish": "Boiled Egg Whites with Chaat Masala",
                "regional_name": "उबले अंडे की सफेदी",
                "calories": 60.0,
                "protein": "13.0g",
                "carbs": "1.0g",
                "fats": "0.2g",
                "cook_time_mins": 10,
                "ingredients": ["3 Egg whites", "Rock salt & Chaat masala", "Lemon juice"],
                "prep_instructions": [
                    "Boil eggs in water for 10-12 minutes.",
                    "Peel eggs, remove yolks, slice whites, and sprinkle chaat masala and lemon juice."
                ]
            },
            {
                "slot": "Lunch",
                "time": "1:30 PM",
                "dish": "Desi Chicken Curry + 1 Cup Steamed Rice + Salad",
                "regional_name": "देसी चिकन करी और चावल",
                "calories": 480.0,
                "protein": "38.0g",
                "carbs": "46.0g",
                "fats": "14.0g",
                "cook_time_mins": 30,
                "ingredients": ["Chicken breast (150g)", "Onion-ginger-garlic paste", "Tomato puree", "Basmati rice", "Coriander"],
                "prep_instructions": [
                    "Sauté whole spices, onion, ginger-garlic paste in 1 tbsp oil until golden.",
                    "Add tomato puree, turmeric, coriander powder, and chicken pieces.",
                    "Cover and cook on medium heat for 20 minutes until chicken is tender.",
                    "Serve with 1 katori steamed Basmati rice and sliced cucumber salad."
                ]
            },
            {
                "slot": "Evening Snack",
                "time": "5:00 PM",
                "dish": "Grilled Masala Chicken Tikka Strips",
                "regional_name": "मसाला चिकन टिक्का",
                "calories": 210.0,
                "protein": "28.0g",
                "carbs": "4.0g",
                "fats": "8.0g",
                "cook_time_mins": 15,
                "ingredients": ["Chicken strips (120g)", "Hung curd", "Kashmiri red chilli", "Lemon juice", "Garam masala"],
                "prep_instructions": [
                    "Marinate chicken strips in curd, lemon juice, and tandoori spices for 15 mins.",
                    "Grill on a non-stick pan or air-fryer for 10-12 minutes until charred."
                ]
            },
            {
                "slot": "Dinner",
                "time": "8:30 PM",
                "dish": "Spiced Fish Curry (Rohu/Katla) + Mix Veg Sabzi",
                "regional_name": "मसाला फिश करी और मिक्स वेज",
                "calories": 360.0,
                "protein": "32.0g",
                "carbs": "16.0g",
                "fats": "15.0g",
                "cook_time_mins": 25,
                "ingredients": ["Fish fillet (150g)", "Mustard paste/Cumin gravy", "Mix vegetables", "Green chillies"],
                "prep_instructions": [
                    "Lightly pan-sear fish fillet with turmeric and salt for 2 minutes per side.",
                    "Prepare mild gravy with mustard paste, tomatoes, and green chillies.",
                    "Simmer fish in gravy for 6-8 minutes. Serve alongside mix vegetable stir-fry."
                ]
            }
        ],
        'Eggetarian': [
            {
                "slot": "Breakfast",
                "time": "8:00 AM",
                "dish": "Masala Egg Bhurji (2 Eggs) + 2 Whole Wheat Rotis",
                "regional_name": "अंडा भूर्जी और रोटी",
                "calories": 330.0,
                "protein": "18.0g",
                "carbs": "36.0g",
                "fats": "13.0g",
                "cook_time_mins": 12,
                "ingredients": ["2 Eggs", "Onion, tomato & green chilli", "Whole wheat rotis", "Mustard oil"],
                "prep_instructions": [
                    "Sauté chopped onions, chillies, and tomatoes in 1 tsp oil.",
                    "Break 2 eggs into pan, scramble on medium heat for 3-4 minutes until cooked.",
                    "Serve hot with 2 whole wheat rotis."
                ]
            },
            {
                "slot": "Mid-Morning Snack",
                "time": "11:00 AM",
                "dish": "Roasted Phool Makhana with Turmeric",
                "regional_name": "भुना मखाना",
                "calories": 110.0,
                "protein": "3.5g",
                "carbs": "20.0g",
                "fats": "2.0g",
                "cook_time_mins": 5,
                "ingredients": ["Phool Makhana (Foxnuts)", "Ghee drop", "Turmeric & Rock salt"],
                "prep_instructions": [
                    "Dry roast Makhana in a pan with 1/2 tsp ghee on low heat for 5 minutes until crunchy.",
                    "Toss with rock salt and turmeric."
                ]
            },
            {
                "slot": "Lunch",
                "time": "1:30 PM",
                "dish": "Desi Egg Curry (2 Eggs) + Steamed Rice + Beetroot Salad",
                "regional_name": "अंडा करी और चावल",
                "calories": 440.0,
                "protein": "20.0g",
                "carbs": "54.0g",
                "fats": "16.0g",
                "cook_time_mins": 25,
                "ingredients": ["2 Boiled eggs", "Tomato onion gravy", "Basmati rice", "Fresh beetroot"],
                "prep_instructions": [
                    "Hard boil 2 eggs, peel and prick lightly with fork.",
                    "Sauté onion, ginger, garlic, and tomato puree until oil separates.",
                    "Simmer eggs in gravy for 8 minutes. Serve with rice and beetroot."
                ]
            },
            {
                "slot": "Evening Snack",
                "time": "5:00 PM",
                "dish": "Boiled Egg Whites (2 pcs) with Mint Chutney",
                "regional_name": "उबले अंडे और पुदीना चटनी",
                "calories": 45.0,
                "protein": "8.0g",
                "carbs": "1.0g",
                "fats": "0.1g",
                "cook_time_mins": 10,
                "ingredients": ["2 Egg whites", "Mint coriander chutney", "Lemon"],
                "prep_instructions": [
                    "Boil eggs, slice whites, and top with fresh mint chutney."
                ]
            },
            {
                "slot": "Dinner",
                "time": "8:30 PM",
                "dish": "Paneer & Vegetable Stir Fry + 1 Roti",
                "regional_name": "पनीर सब्जी और रोटी",
                "calories": 360.0,
                "protein": "19.0g",
                "carbs": "28.0g",
                "fats": "18.0g",
                "cook_time_mins": 15,
                "ingredients": ["Paneer cubes (100g)", "Capsicum, onion & broccoli", "Whole wheat roti"],
                "prep_instructions": [
                    "Sauté paneer cubes and veggies in 1 tsp ghee with oregano and chilli flakes.",
                    "Serve warm with 1 chapati."
                ]
            }
        ],
        'Vegan': [
            {
                "slot": "Breakfast",
                "time": "8:00 AM",
                "dish": "Besan Chilla (Gram Flour Pancake) + Mint Dip",
                "regional_name": "बेसन चीला",
                "calories": 220.0,
                "protein": "11.0g",
                "carbs": "32.0g",
                "fats": "5.0g",
                "cook_time_mins": 15,
                "ingredients": ["Besan (Chickpea flour)", "Ajwain", "Chopped onion & coriander", "Mint sauce"],
                "prep_instructions": [
                    "Mix 1/2 cup besan with water, ajwain, onions, and chillies to make smooth batter.",
                    "Pour onto hot skillet, spread thin, cook 2-3 mins each side with oil drops."
                ]
            },
            {
                "slot": "Mid-Morning Snack",
                "time": "11:00 AM",
                "dish": "Kala Chana Sprouts Salad",
                "regional_name": "काला चना चाट",
                "calories": 140.0,
                "protein": "8.5g",
                "carbs": "24.0g",
                "fats": "1.5g",
                "cook_time_mins": 5,
                "ingredients": ["Sprouted Kala Chana", "Cucumber & Tomato", "Lemon juice", "Chaat masala"],
                "prep_instructions": [
                    "Combine sprouted Kala Chana with fresh cucumber and lemon juice."
                ]
            },
            {
                "slot": "Lunch",
                "time": "1:30 PM",
                "dish": "Rajma Masala + Brown Rice + Cucumber Salad",
                "regional_name": "राजमा और ब्राउन राइस",
                "calories": 420.0,
                "protein": "16.0g",
                "carbs": "72.0g",
                "fats": "5.0g",
                "cook_time_mins": 30,
                "ingredients": ["Kidney beans (Rajma)", "Brown rice", "Onion-tomato puree", "Cumin"],
                "prep_instructions": [
                    "Soak and pressure cook Rajma until soft.",
                    "Cook onion-tomato masala, add Rajma and simmer for 15 minutes.",
                    "Serve with cooked brown rice."
                ]
            },
            {
                "slot": "Evening Snack",
                "time": "5:00 PM",
                "dish": "Soya Chunks Kebabs (Air fried)",
                "regional_name": "सोया कबाब",
                "calories": 160.0,
                "protein": "18.0g",
                "carbs": "14.0g",
                "fats": "3.5g",
                "cook_time_mins": 15,
                "ingredients": ["Soya granules", "Boiled potato binder", "Garam masala", "Coriander"],
                "prep_instructions": [
                    "Boil and squeeze soya granules. Mash with potato, spices, and form patties.",
                    "Air-fry or pan-grill for 10-12 mins until crisp."
                ]
            },
            {
                "slot": "Dinner",
                "time": "8:30 PM",
                "dish": "Tofu Bhurji + Mix Veg Sabzi + 1 Roti",
                "regional_name": "टोफू भूर्जी और रोटी",
                "calories": 350.0,
                "protein": "22.0g",
                "carbs": "30.0g",
                "fats": "14.0g",
                "cook_time_mins": 20,
                "ingredients": ["Organic Tofu (120g)", "Mixed veggies", "Whole wheat roti", "Turmeric & Garlic"],
                "prep_instructions": [
                    "Crumble tofu with hands.",
                    "Sauté onions, tomatoes, turmeric, and minced garlic in 1 tsp oil.",
                    "Add crumbled tofu, cook for 5 minutes, garnish with fresh coriander.",
                    "Serve with 1 whole wheat roti."
                ]
            }
        ]
    }

    selected_plan = meal_database.get(diet, meal_database['Veg'])

    custom_card = None
    if custom_prompt and custom_prompt.strip():
        prompt_lower = custom_prompt.lower()
        if 'quick' in prompt_lower or '15' in prompt_lower or 'fast' in prompt_lower:
            custom_card = {
                "title": "Quick 15-Minute Meal Match",
                "dish": "Moong Dal Sprouts Chaat / Paneer Tikka Salad",
                "cooking_time": "12 mins",
                "calories": 250.0,
                "protein": "18.0g",
                "carbs": "22.0g",
                "fats": "9.0g",
                "description": f"Optimized 15-minute quick prep recipe matching '{custom_prompt}'."
            }
        elif 'protein' in prompt_lower or 'desk' in prompt_lower or 'lunch' in prompt_lower:
            custom_card = {
                "title": "High Protein Desk Lunch Match",
                "dish": "Paneer Tikka Salad / Grilled Soya Chunks Rice",
                "cooking_time": "20 mins",
                "calories": 420.0,
                "protein": "32.0g",
                "carbs": "45.0g",
                "fats": "11.0g",
                "description": f"High protein meal option matching '{custom_prompt}'."
            }
        else:
            custom_card = {
                "title": "Custom Desi Meal Match",
                "dish": "Besan Chilla / Sprouts Protein Bowl",
                "cooking_time": "15 mins",
                "calories": 310.0,
                "protein": "20.0g",
                "carbs": "34.0g",
                "fats": "8.5g",
                "description": f"Tailored recipe recommendation for '{custom_prompt}'."
            }

    return {
        "status": "success",
        "diet_preference": diet,
        "meals": selected_plan,
        "custom_recommendation": custom_card
    }


def forecast_weight_target(current_weight: float, target_weight: float, tdee: float, daily_intake: float, daily_burned: float = 0.0):
    """
    Forecasts target completion date and weekly rate based on caloric intake vs TDEE.
    """
    weight_diff = target_weight - current_weight  # negative for loss, positive for gain
    
    if abs(weight_diff) < 0.1:
        return {
            "status": "Target Reached",
            "days_to_goal": 0,
            "estimated_target_date": datetime.date.today().isoformat(),
            "weekly_rate_kg": 0.0,
            "recommended_daily_calories": round(tdee, 2)
        }

    KCAL_PER_KG = 7700.0

    if weight_diff < 0:
        recommended_daily_calories = round(tdee - 500.0, 2)
        actual_daily_deficit = tdee + daily_burned - daily_intake
        effective_deficit = actual_daily_deficit if actual_daily_deficit > 100 else 500.0
        days_required = int(round((abs(weight_diff) * KCAL_PER_KG) / effective_deficit))
    else:
        recommended_daily_calories = round(tdee + 300.0, 2)
        actual_daily_surplus = daily_intake - (tdee - daily_burned)
        effective_surplus = actual_daily_surplus if actual_daily_surplus > 100 else 300.0
        days_required = int(round((abs(weight_diff) * KCAL_PER_KG) / effective_surplus))

    days_required = max(1, min(days_required, 365))
    target_date = datetime.date.today() + datetime.timedelta(days=days_required)
    weekly_rate = round((abs(weight_diff) / days_required) * 7, 2)

    return {
        "current_weight_kg": current_weight,
        "target_weight_kg": target_weight,
        "weight_difference_kg": round(weight_diff, 2),
        "days_to_goal": days_required,
        "estimated_target_date": target_date.isoformat(),
        "weekly_rate_kg": weekly_rate,
        "recommended_daily_calories": recommended_daily_calories
    }


def aggregate_grocery_list(meal_logs):
    """
    Consolidates ingredients from logged food items by Kirana category.
    Maps cooked dishes to raw Kirana ingredients and formats clean unit quantity strings.
    """
    from .utils import categorize_kirana_item, map_dish_to_raw_kirana_ingredient, format_clean_quantity_string

    categories = {
        'Kirana & Staples': [],
        'Fresh Sabzi & Produce': [],
        'Dairy & Eggs': [],
        'Masale & Spices': []
    }
    
    item_map = {}

    for log in meal_logs:
        food = log.food_item
        raw_name, raw_reg, cat = map_dish_to_raw_kirana_ingredient(food.name)
        if cat not in categories:
            cat = categorize_kirana_item(raw_name)

        key = (raw_name, cat)
        
        if key not in item_map:
            item_map[key] = {
                'id': food.id,
                'name': raw_name,
                'regional_name': raw_reg or food.regional_name,
                'category': cat,
                'total_quantity': 0.0,
                'unit': food.serving_size_unit
            }
        item_map[key]['total_quantity'] += log.quantity

    for item in item_map.values():
        cat = item['category']
        if cat not in categories:
            cat = 'Kirana & Staples'
            
        clean_unit_str = format_clean_quantity_string(item['total_quantity'], item['unit'])
        categories[cat].append({
            'id': item['id'],
            'name': item['name'],
            'regional_name': item['regional_name'],
            'quantity': round(item['total_quantity'], 1),
            'unit': clean_unit_str
        })

    return categories


def add_recipe_ingredients_to_grocery_list(profile, ingredient_strings: list) -> dict:
    """
    Parses raw ingredient strings from a recipe, categorizes each item into
    ('Kirana & Staples', 'Fresh Sabzi & Produce', 'Dairy & Eggs', 'Masale & Spices'),
    and merges them into the active profile's Kirana list.
    """
    from .models import FoodItem, DailyMealLog
    from .utils import categorize_kirana_item
    today = datetime.date.today()
    added_count = 0

    for raw_item in ingredient_strings:
        if not raw_item or not str(raw_item).strip():
            continue

        item_str = str(raw_item).strip()
        category = categorize_kirana_item(item_str)

        food_item = FoodItem.objects.filter(name__iexact=item_str).first()
        if not food_item:
            food_item = FoodItem.objects.create(
                name=item_str,
                regional_name='',
                meal_slot='Lunch',
                calories=50.0,
                protein=2.0,
                carbs=8.0,
                fats=1.0,
                serving_size_unit='1 portion',
                category=category
            )

        existing_log = DailyMealLog.objects.filter(user=profile, food_item=food_item, date=today).first()
        if existing_log:
            existing_log.quantity += 1.0
            existing_log.save()
        else:
            DailyMealLog.objects.create(
                user=profile,
                food_item=food_item,
                quantity=1.0,
                meal_slot='Lunch',
                date=today
            )
        added_count += 1

    return {
        "status": "success",
        "added_count": added_count,
        "message": f"Successfully added {added_count} ingredients to Kirana List!"
    }
