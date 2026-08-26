import os
import json
import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

GEMINI_REST_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"


def _clean_json_text(text: str) -> str:
    """
    Strips markdown code fences (```json ... ```) from Gemini output.
    """
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return cleaned


def _call_gemini_rest_api(prompt: str, temperature: float = 0.7) -> dict:
    """
    Calls Google Gemini REST API using requests over HTTPS with model fallback and fast 3s timeout.
    """
    api_key = getattr(settings, 'GEMINI_API_KEY', '') or os.environ.get('GEMINI_API_KEY', '')
    if not api_key or api_key == 'demo_key':
        return None

    candidate_models = ['gemini-3.6-flash', 'gemini-flash-latest']

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt}
                ]
            }
        ],
        "generationConfig": {
            "temperature": temperature
        }
    }

    for model in candidate_models:
        url = f"{GEMINI_REST_URL.format(model=model)}?key={api_key}"
        try:
            response = requests.post(url, json=payload, headers={'Content-Type': 'application/json'}, timeout=3.0)
            if response.status_code == 200:
                res_data = response.json()
                text = res_data['candidates'][0]['content']['parts'][0]['text']
                cleaned_json = _clean_json_text(text)
                parsed_data = json.loads(cleaned_json)
                parsed_data['status'] = 'success'
                parsed_data['source'] = f'gemini_api_live ({model})'
                return parsed_data
            else:
                logger.warning(f"Gemini REST model {model} returned status {response.status_code}")
        except Exception as e:
            logger.warning(f"Gemini REST model {model} error: {e}")
            continue

    return None


def generate_indian_recipe(dish_name: str, diet_type: str = 'Veg', target_calories: float = None) -> dict:
    """
    Generates a structured Indian recipe using Gemini REST API with chef_secrets & spice options, plus fallback data.
    """
    prompt = f"""
    You are a master Indian chef and nutritionist.
    Generate a detailed authentic Indian recipe for the dish "{dish_name}" adhering to diet preference "{diet_type}".
    Return ONLY a valid raw JSON object (no markdown code blocks, no extra text) with the following exact structure:
    {{
        "dish_name": "{dish_name}",
        "prep_time_mins": 10,
        "cook_time_mins": 20,
        "spice_level_options": ["Mild", "Medium", "Spicy"],
        "chef_secrets": "Pro chef secret tip for unlocking deep authentic Desi flavor and aroma.",
        "estimated_macros": {{
            "calories": 350,
            "protein_g": 18,
            "carbs_g": 42,
            "fats_g": 10
        }},
        "ingredients": [
            "Ingredient 1 with exact quantity (e.g. 1/2 cup Moong Dal)",
            "Ingredient 2 with exact quantity"
        ],
        "instructions": [
            "Step 1 prep instruction",
            "Step 2 cooking instruction"
        ],
        "health_tip": "Desi health/nutrition benefit of key ingredients."
    }}
    """

    api_result = _call_gemini_rest_api(prompt)
    if api_result:
        if "chef_secrets" not in api_result:
            api_result["chef_secrets"] = "Temper cumin seeds and hing in hot Desi Ghee before adding onions for maximum aroma."
        if "spice_level_options" not in api_result:
            api_result["spice_level_options"] = ["Mild", "Medium", "Spicy"]
        return api_result

    # Fallback authentic Desi recipe dictionary
    fallback_recipes = {
        "moong dal khichdi": {
            "dish_name": "Moong Dal Khichdi with Curd",
            "prep_time_mins": 10,
            "cook_time_mins": 20,
            "spice_level_options": ["Mild", "Medium", "Spicy"],
            "chef_secrets": "Always temper cumin seeds, hing, and fresh ginger in Desi Ghee at the very end (tadka) to lock in fragrance.",
            "estimated_macros": {"calories": 380, "protein_g": 16, "carbs_g": 58, "fats_g": 8},
            "ingredients": [
                "1/2 cup Yellow Moong Dal",
                "1/2 cup Basmati Rice",
                "1 tsp Desi Ghee",
                "1/2 tsp Cumin seeds & Pinch of Hing",
                "1/2 tsp Turmeric powder",
                "1 cup Fresh Curd (Dahi)"
            ],
            "instructions": [
                "Wash moong dal and rice together. Soak for 15 minutes.",
                "Heat 1 tsp ghee in pressure cooker, temper cumin seeds, hing, and chopped ginger.",
                "Add soaked dal, rice, turmeric powder, salt, and 3.5 cups water.",
                "Pressure cook for 4 whistles on medium flame.",
                "Garnish with fresh coriander and serve warm with cold curd."
            ],
            "health_tip": "Yellow Moong Dal is exceptionally easy to digest, rich in dietary fiber, and provides essential plant protein."
        },
        "ragi dosa": {
            "dish_name": "Ragi Dosa with Coconut Mint Chutney",
            "prep_time_mins": 10,
            "cook_time_mins": 15,
            "spice_level_options": ["Mild", "Medium", "Spicy"],
            "chef_secrets": "Add a tablespoon of sour curd to the ragi batter for a light, crispy texture without long fermentation.",
            "estimated_macros": {"calories": 240, "protein_g": 8, "carbs_g": 38, "fats_g": 5},
            "ingredients": [
                "1/2 cup Ragi (Finger Millet) flour",
                "1/4 cup Urad dal batter",
                "1/2 tsp Ghee",
                "1/4 cup Fresh grated coconut",
                "Mint & coriander leaves",
                "Pinch of Salt"
            ],
            "instructions": [
                "Mix Ragi flour into Urad dal batter with water until smooth.",
                "Heat non-stick tawa, pour batter, and spread thinly in circles.",
                "Drizzle 1/2 tsp ghee and cook until crisp on medium flame.",
                "Grind coconut, mint, coriander, and chillies into a smooth dip."
            ],
            "health_tip": "Ragi is a superfood packed with calcium, iron, and slow-digesting complex carbs for steady energy."
        },
        "paneer tikka": {
            "dish_name": "Grilled Paneer Tikka Salad",
            "prep_time_mins": 15,
            "cook_time_mins": 12,
            "spice_level_options": ["Mild", "Medium", "Spicy"],
            "chef_secrets": "Use thick hung curd for the marinade and add 1/2 tsp mustard oil for authentic dhaba-style smokiness.",
            "estimated_macros": {"calories": 290, "protein_g": 18, "carbs_g": 10, "fats_g": 19},
            "ingredients": [
                "120g Low-fat Paneer cubes",
                "1/2 Green Capsicum & Red Onion petals",
                "3 tbsp Thick Hung Curd",
                "1 tsp Kashmiri red chilli & Garam masala",
                "Lemon juice & Chaat masala"
            ],
            "instructions": [
                "Whisk hung curd with red chilli powder, garam masala, lemon juice, and salt.",
                "Coat paneer cubes, capsicum, and onions in marinade for 10 minutes.",
                "Grill on skillet or air-fryer at 180°C for 10-12 minutes until charred.",
                "Serve warm garnished with fresh coriander and chaat masala."
            ],
            "health_tip": "Paneer provides high-quality milk casein protein that supports muscle repair and satiety."
        }
    }

    key = dish_name.lower().strip()
    match = next((val for k, val in fallback_recipes.items() if k in key), None)
    if not match:
        match = {
            "dish_name": dish_name.title(),
            "prep_time_mins": 10,
            "cook_time_mins": 20,
            "spice_level_options": ["Mild", "Medium", "Spicy"],
            "chef_secrets": f"Crush whole spices fresh before cooking {dish_name} to release aromatic essential oils.",
            "estimated_macros": {"calories": 320, "protein_g": 16, "carbs_g": 40, "fats_g": 9},
            "ingredients": [
                f"150g Main staple for {dish_name}",
                "1 tsp Desi Ghee / Mustard Oil",
                "1/2 tsp Cumin & Turmeric",
                "Fresh herbs & Spices"
            ],
            "instructions": [
                f"Prepare fresh ingredients for {dish_name}.",
                "Heat ghee/oil in pan, add spices and sauté until aromatic.",
                "Cook on medium heat for 15-20 minutes until tender and well-seasoned.",
                "Garnish with lemon juice and serve fresh."
            ],
            "health_tip": "Traditional Desi cooking uses whole spices like cumin and turmeric which have powerful anti-inflammatory benefits."
        }

    match["status"] = "success"
    match["source"] = "desifit_engine_fallback"
    return match


def _build_dynamic_custom_recipe(user_query: str, diet_preference: str) -> dict:
    """
    Generates a 100% dynamic authentic Indian recipe matching the user's specific search prompt.
    """
    title_clean = user_query.strip().title()
    diet_tag = diet_preference.upper()
    q_lower = user_query.lower()
    
    if 'protein' in q_lower or 'paneer' in q_lower or 'chicken' in q_lower or 'egg' in q_lower:
        cals, prot, carbs, fats = 380, 28, 25, 14
        tag = f"HIGH PROTEIN {diet_tag} SPECIAL"
    elif 'low carb' in q_lower or 'keto' in q_lower or 'salad' in q_lower:
        cals, prot, carbs, fats = 260, 20, 12, 14
        tag = f"LOW CARB {diet_tag} SPECIAL"
    elif 'quick' in q_lower or 'min' in q_lower or 'snack' in q_lower:
        cals, prot, carbs, fats = 240, 12, 35, 6
        tag = f"QUICK 15-MINUTE {diet_tag} DESI SPECIAL"
    else:
        cals, prot, carbs, fats = 360, 18, 48, 10
        tag = f"HEALTHY {diet_tag} DESI RECIPE"

    return {
        "status": "success",
        "source": "dynamic_query_engine",
        "dish_name": f"{title_clean} ({title_clean})",
        "tag": tag,
        "title": tag,
        "prep_time_mins": 10,
        "cook_time_mins": 15,
        "calories": cals,
        "protein_g": prot,
        "carbs_g": carbs,
        "fats_g": fats,
        "estimated_macros": {
            "calories": cals,
            "protein_g": prot,
            "carbs_g": carbs,
            "fats_g": fats
        },
        "ingredients": [
            f"150g Main core ingredient for {title_clean}",
            "1 tsp Desi Ghee or Mustard Oil",
            "1/2 tsp Cumin seeds, Turmeric & Garam Masala",
            "Fresh chopped coriander & Lemon juice"
        ],
        "instructions": [
            f"Prepare fresh, clean ingredients for {title_clean}.",
            "Heat ghee/oil in a pan, temper cumin seeds and spices until fragrant.",
            f"Add main ingredients for {title_clean} and simmer/cook for 10-15 minutes.",
            "Garnish with lemon juice & coriander, serve warm."
        ],
        "health_tip": f"Nutritious home-cooked {title_clean} provides essential macronutrients and authentic Desi flavors."
    }


def generate_custom_meal_plan(user_query: str, diet_preference: str = 'Veg', daily_calorie_target: float = None) -> dict:
    """
    Generates a 100% dynamic, open-ended recipe for ANY dish or prompt searched by the user using Gemini AI.
    """
    prompt = f"""
    You are an expert Indian fitness chef and clinical nutritionist.
    A user entered the search prompt: "{user_query}"
    Active Diet Filter: "{diet_preference}"

    Generate a healthy, authentic, home-cooked Indian recipe specifically fulfilling the user's prompt "{user_query}".
    If the prompt is a specific dish name (e.g., 'Paneer Tikka', 'Egg Curry', 'Moong Dal Chilla', 'Chicken Biryani'), provide the recipe for THAT EXACT DISH.
    If the prompt is a goal/restriction (e.g., 'High protein 10-minute breakfast', 'Low oil dinner under 400 kcal'), invent a suitable authentic Indian recipe.

    Respond strictly with a valid JSON object matching this schema:
    {{
      "dish_name": "<Exact dish title in English + Hindi script in brackets>",
      "tag": "<e.g., QUICK 15-MINUTE DESI SPECIAL / HIGH PROTEIN / LOW CARB>",
      "prep_time_mins": 10,
      "cook_time_mins": 15,
      "calories": 360,
      "protein_g": 22,
      "carbs_g": 40,
      "fats_g": 11,
      "ingredients": ["<quantity> <ingredient 1>", "<quantity> <ingredient 2>"],
      "instructions": ["<step 1>", "<step 2>"],
      "health_tip": "<Evidence-based Indian nutrition benefit>"
    }}
    """

    api_result = _call_gemini_rest_api(prompt)
    if api_result and isinstance(api_result, dict):
        if "dish_name" in api_result:
            if "estimated_macros" not in api_result:
                api_result["estimated_macros"] = {
                    "calories": api_result.get("calories", 350),
                    "protein_g": api_result.get("protein_g", 20),
                    "carbs_g": api_result.get("carbs_g", 40),
                    "fats_g": api_result.get("fats_g", 10)
                }
            if "title" not in api_result:
                api_result["title"] = api_result.get("tag", "DESI FITNESS RECIPE")
            api_result["status"] = "success"
            return api_result

    # Dynamic recipe fallback for ANY search query
    return _build_dynamic_custom_recipe(user_query, diet_preference)


def calculate_slot_calorie_cap(slot_name: str, daily_target: float = 2000.0) -> int:
    """
    Strict clinical nutritionist portion control calorie budgeting:
    - Breakfast: 22.5% (~450 kcal for 2000)
    - Lunch: 32.5% (~650 kcal for 2000)
    - Dinner: 27.5% (~550 kcal for 2000)
    - Evening Snack: 12.5% (~250 kcal for 2000)
    - Night Snack: 5.0% (~100 kcal for 2000)
    Sum = 100% of daily target exactly.
    """
    s_lower = slot_name.lower()
    if 'break' in s_lower:
        return int(round(daily_target * 0.225))
    elif 'lunch' in s_lower:
        return int(round(daily_target * 0.325))
    elif 'din' in s_lower:
        return int(round(daily_target * 0.275))
    elif 'night' in s_lower or 'bed' in s_lower:
        return int(round(daily_target * 0.05))
    elif 'even' in s_lower or 'tea' in s_lower or 'snack' in s_lower:
        return int(round(daily_target * 0.125))
    else:
        return int(round(daily_target * 0.20))


def scale_fallback_meals_to_budget(meals: list, daily_calories: float = 2000.0) -> list:
    """
    Scales fallback meal calories and macros strictly to profile daily calorie target.
    """
    scaled_meals = []
    for m in meals:
        slot = m.get("slot", "")
        cap = calculate_slot_calorie_cap(slot, daily_calories)
        m_copy = m.copy()
        m_copy["calories"] = cap
        m_copy["protein"] = f"{int(round(cap * 0.25 / 4))}g"
        m_copy["carbs"] = f"{int(round(cap * 0.50 / 4))}g"
        m_copy["fats"] = f"{int(round(cap * 0.25 / 9))}g"
        scaled_meals.append(m_copy)
    return scaled_meals


def regenerate_full_day_meal_plan(diet_preference: str = 'Veg', daily_calories: float = 2000.0, user_preferences: str = '') -> dict:
    """
    Generates a fresh non-repetitive 5-meal Indian day plan using Gemini API or portion-controlled regional pools.
    """
    import random
    b_cap = calculate_slot_calorie_cap("Breakfast", daily_calories)
    l_cap = calculate_slot_calorie_cap("Lunch", daily_calories)
    s_cap = calculate_slot_calorie_cap("Evening Snack", daily_calories)
    d_cap = calculate_slot_calorie_cap("Dinner", daily_calories)
    n_cap = calculate_slot_calorie_cap("Night Snack", daily_calories)

    prompt = f"""
    You are a clinical Indian nutritionist and executive chef.
    Generate a complete fresh 5-meal daily Indian meal plan adhering strictly to diet preference "{diet_preference}".
    Total Daily Target Calories: STRICTLY {daily_calories} kcal.
    User Preferences / Notes: "{user_preferences}"

    STRICT PORTION CONTROL & SLOT BUDGET CAPS:
    - Breakfast Limit: 20-25% (Target: ~{b_cap} kcal)
    - Lunch Limit: 30-35% (Target: ~{l_cap} kcal)
    - Evening Snack Limit: 10-15% (Target: ~{s_cap} kcal)
    - Dinner Limit: 25-30% (Target: ~{d_cap} kcal)
    - Night Snack Limit: 5-10% (Target: ~{n_cap} kcal)

    PORTION RULES:
    1. You MUST scale all ingredient gram weights (e.g., '2 small phulkas (50g total)', '100g low-fat paneer', '1 small katori dal (150ml)') so the 5-meal daily sum NEVER exceeds {daily_calories} kcal.
    2. Prioritize low-calorie high-satiety fillers (green salad, cucumber raita, mint chaas, sliced radishes) instead of heavy carbs or excess ghee/oil.

    Return ONLY a valid raw JSON object with this exact structure:
    {{
        "diet_preference": "{diet_preference}",
        "daily_calories": {daily_calories},
        "meals": [
            {{
                "slot": "Breakfast",
                "time": "08:00 AM",
                "dish": "Dish Name",
                "regional_name": "Regional Indian Name",
                "cook_time_mins": 15,
                "calories": {b_cap},
                "protein": "{int(round(b_cap * 0.25 / 4))}g",
                "carbs": "{int(round(b_cap * 0.50 / 4))}g",
                "fats": "{int(round(b_cap * 0.25 / 9))}g",
                "ingredients": ["Ingredient 1 with gram weight", "Ingredient 2"],
                "prep_instructions": ["Step 1", "Step 2"]
            }},
            {{
                "slot": "Lunch",
                "time": "01:30 PM",
                "dish": "Dish Name",
                "regional_name": "Regional Indian Name",
                "cook_time_mins": 25,
                "calories": {l_cap},
                "protein": "{int(round(l_cap * 0.25 / 4))}g",
                "carbs": "{int(round(l_cap * 0.50 / 4))}g",
                "fats": "{int(round(l_cap * 0.25 / 9))}g",
                "ingredients": ["Ingredient 1 with gram weight", "Ingredient 2"],
                "prep_instructions": ["Step 1", "Step 2"]
            }},
            {{
                "slot": "Evening Snack",
                "time": "05:00 PM",
                "dish": "Dish Name",
                "regional_name": "Regional Indian Name",
                "cook_time_mins": 10,
                "calories": {s_cap},
                "protein": "{int(round(s_cap * 0.25 / 4))}g",
                "carbs": "{int(round(s_cap * 0.50 / 4))}g",
                "fats": "{int(round(s_cap * 0.25 / 9))}g",
                "ingredients": ["Ingredient 1 with gram weight", "Ingredient 2"],
                "prep_instructions": ["Step 1", "Step 2"]
            }},
            {{
                "slot": "Dinner",
                "time": "08:30 PM",
                "dish": "Dish Name",
                "regional_name": "Regional Indian Name",
                "cook_time_mins": 20,
                "calories": {d_cap},
                "protein": "{int(round(d_cap * 0.25 / 4))}g",
                "carbs": "{int(round(d_cap * 0.50 / 4))}g",
                "fats": "{int(round(d_cap * 0.25 / 9))}g",
                "ingredients": ["Ingredient 1 with gram weight", "Ingredient 2"],
                "prep_instructions": ["Step 1", "Step 2"]
            }},
            {{
                "slot": "Night Snack",
                "time": "10:00 PM",
                "dish": "Dish Name",
                "regional_name": "Regional Indian Name",
                "cook_time_mins": 5,
                "calories": {n_cap},
                "protein": "{int(round(n_cap * 0.25 / 4))}g",
                "carbs": "{int(round(n_cap * 0.50 / 4))}g",
                "fats": "{int(round(n_cap * 0.25 / 9))}g",
                "ingredients": ["Ingredient 1 with gram weight", "Ingredient 2"],
                "prep_instructions": ["Step 1", "Step 2"]
            }}
        ]
    }}
    """
    api_result = _call_gemini_rest_api(prompt)
    if api_result and "meals" in api_result and len(api_result["meals"]) == 5:
        api_result["status"] = "success"
        return api_result

    # Diverse regional fallback options per diet preference
    curated_plans = {
        "Veg": [
            [
                {"slot": "Breakfast", "time": "08:00 AM", "dish": "Poha with Peanuts & Mint Chaas", "regional_name": "Kanda Batata Poha", "cook_time_mins": 12, "calories": b_cap, "protein": f"{int(round(b_cap * 0.25 / 4))}g", "carbs": f"{int(round(b_cap * 0.50 / 4))}g", "fats": f"{int(round(b_cap * 0.25 / 9))}g", "ingredients": ["1 cup Pressed Rice (Poha 80g)", "1 tbsp Roasted Peanuts", "1 cup Low-fat Chaas", "Lemon juice & coriander"], "prep_instructions": ["Wash poha gently.", "Temper mustard seeds, curry leaves, onions, and peanuts in 1/2 tsp ghee.", "Toss poha with turmeric and lemon juice, serve with chaas."]},
                {"slot": "Lunch", "time": "01:30 PM", "dish": "Palak Dal & 2 Small Phulkas", "regional_name": "Spinach Dal Tadka", "cook_time_mins": 25, "calories": l_cap, "protein": f"{int(round(l_cap * 0.25 / 4))}g", "carbs": f"{int(round(l_cap * 0.50 / 4))}g", "fats": f"{int(round(l_cap * 0.25 / 9))}g", "ingredients": ["1 small katori Toor Dal (150ml) & Spinach", "2 Small Multigrain Phulkas (50g)", "1 bowl Cucumber Salad", "1/2 tsp Desi Ghee"], "prep_instructions": ["Pressure cook dal with chopped spinach.", "Temper garlic, cumin, and hing in ghee.", "Serve with 2 small phulkas and fresh green salad."]},
                {"slot": "Evening Snack", "time": "05:00 PM", "dish": "Sprouted Moong Chaat", "regional_name": "Moong Usal Chaat", "cook_time_mins": 8, "calories": s_cap, "protein": f"{int(round(s_cap * 0.25 / 4))}g", "carbs": f"{int(round(s_cap * 0.50 / 4))}g", "fats": f"{int(round(s_cap * 0.25 / 9))}g", "ingredients": ["1/2 cup Steamed Moong Sprouts (80g)", "Chopped cucumber, tomato & onion", "Chaat masala & Lemon juice"], "prep_instructions": ["Toss steamed sprouts with cucumber and spices.", "Drizzle lemon juice and serve fresh."]},
                {"slot": "Dinner", "time": "08:30 PM", "dish": "Matar Paneer (100g) & Brown Rice", "regional_name": "Desi Matar Paneer", "cook_time_mins": 20, "calories": d_cap, "protein": f"{int(round(d_cap * 0.25 / 4))}g", "carbs": f"{int(round(d_cap * 0.50 / 4))}g", "fats": f"{int(round(d_cap * 0.25 / 9))}g", "ingredients": ["100g Low-fat Paneer cubes", "1/3 cup Green Peas", "1/2 cup Steamed Brown Rice", "Cucumber Raita"], "prep_instructions": ["Sauté onion-tomato masala base.", "Add green peas and paneer cubes, simmer 8 mins.", "Serve with brown rice and cooling cucumber raita."]},
                {"slot": "Night Snack", "time": "10:00 PM", "dish": "Haldi Badam Milk", "regional_name": "Golden Turmeric Milk", "cook_time_mins": 5, "calories": n_cap, "protein": f"{int(round(n_cap * 0.25 / 4))}g", "carbs": f"{int(round(n_cap * 0.50 / 4))}g", "fats": f"{int(round(n_cap * 0.25 / 9))}g", "ingredients": ["1/2 cup Low-fat Milk (120ml)", "1/4 tsp Turmeric", "3 Soaked Almonds"], "prep_instructions": ["Warm milk with turmeric.", "Serve soothing warm beverage before sleep."]}
            ]
        ],
        "Non-Veg": [
            [
                {"slot": "Breakfast", "time": "08:00 AM", "dish": "Egg Scramble & Wheat Toast", "regional_name": "Masala Scrambled Eggs", "cook_time_mins": 10, "calories": b_cap, "protein": f"{int(round(b_cap * 0.25 / 4))}g", "carbs": f"{int(round(b_cap * 0.50 / 4))}g", "fats": f"{int(round(b_cap * 0.25 / 9))}g", "ingredients": ["1 Whole Egg + 2 Egg Whites", "Chopped onions & tomatoes", "1 slice Whole Wheat Toast"], "prep_instructions": ["Sauté onions and tomatoes with green chillies.", "Whisk egg white scramble on non-stick pan.", "Serve with 1 slice toast."]},
                {"slot": "Lunch", "time": "01:30 PM", "dish": "Chicken Breast Curry (150g) & Rice", "regional_name": "Desi Murgh Curry", "cook_time_mins": 25, "calories": l_cap, "protein": f"{int(round(l_cap * 0.25 / 4))}g", "carbs": f"{int(round(l_cap * 0.50 / 4))}g", "fats": f"{int(round(l_cap * 0.25 / 9))}g", "ingredients": ["150g Skinless Chicken Breast", "1/2 cup Steamed Rice", "Green Salad & Chaas"], "prep_instructions": ["Cook chicken breast in light onion-tomato masala.", "Serve with 1/2 cup rice and large green salad."]},
                {"slot": "Evening Snack", "time": "05:00 PM", "dish": "Boiled Egg White Chaat", "regional_name": "Anda Chaat", "cook_time_mins": 8, "calories": s_cap, "protein": f"{int(round(s_cap * 0.25 / 4))}g", "carbs": f"{int(round(s_cap * 0.50 / 4))}g", "fats": f"{int(round(s_cap * 0.25 / 9))}g", "ingredients": ["3 Boiled Egg Whites", "Chaat masala & Lemon juice"], "prep_instructions": ["Slice egg whites, sprinkle chaat masala and lemon."]},
                {"slot": "Dinner", "time": "08:30 PM", "dish": "Grilled Fish Tikka & Salad", "regional_name": "Amritsari Fish Skewer", "cook_time_mins": 18, "calories": d_cap, "protein": f"{int(round(d_cap * 0.25 / 4))}g", "carbs": f"{int(round(d_cap * 0.50 / 4))}g", "fats": f"{int(round(d_cap * 0.25 / 9))}g", "ingredients": ["160g White Fish Fillet", "1.5 cups Green Salad", "Mint Yogurt Dip"], "prep_instructions": ["Air-fry/grill fish tikka with minimal oil.", "Serve with large green salad."]},
                {"slot": "Night Snack", "time": "10:00 PM", "dish": "Soaked Almonds & Chamomile Tea", "regional_name": "Sleep Tea", "cook_time_mins": 3, "calories": n_cap, "protein": f"{int(round(n_cap * 0.25 / 4))}g", "carbs": f"{int(round(n_cap * 0.50 / 4))}g", "fats": f"{int(round(n_cap * 0.25 / 9))}g", "ingredients": ["5 Soaked Almonds", "1 cup Chamomile Herbal Tea"], "prep_instructions": ["Peel almonds and enjoy with warm herbal tea."]}
            ]
        ]
    }

    diet_key = diet_preference if diet_preference in curated_plans else "Veg"
    raw_meals = random.choice(curated_plans[diet_key])
    selected_meals = scale_fallback_meals_to_budget(raw_meals, daily_calories)
    return {
        "status": "success",
        "source": "desifit_engine_fallback",
        "diet_preference": diet_preference,
        "daily_calories": daily_calories,
        "meals": selected_meals
    }


def swap_meal_slot(slot: str = 'lunch', diet_preference: str = 'Veg', target_slot_calories: float = 500.0, user_custom_prompt: str = '') -> dict:
    """
    Generates 1 single replacement dish for the specified meal slot adhering strictly to portion control caps.
    """
    daily_base = target_slot_calories if target_slot_calories > 1000 else 2000.0
    slot_cap = calculate_slot_calorie_cap(slot, daily_base)

    prompt = f"""
    You are a clinical Indian nutritionist.
    Generate a single replacement dish for the meal slot "{slot}" with diet preference "{diet_preference}".
    STRICT PORTION CONTROL CAP: Maximum {slot_cap} kcal.
    User Custom Request / Craving: "{user_custom_prompt}"

    Scale ingredient gram weights (e.g. '2 small phulkas (50g)', '100g paneer') so the portion strictly stays within {slot_cap} kcal.
    Return ONLY a valid raw JSON object with this exact structure:
    {{
        "slot": "{slot.title()}",
        "time": "12:00 PM",
        "dish": "Dish Name",
        "regional_name": "Portion-Controlled Dish",
        "cook_time_mins": 15,
        "calories": {slot_cap},
        "protein": "{int(round(slot_cap * 0.25 / 4))}g",
        "carbs": "{int(round(slot_cap * 0.50 / 4))}g",
        "fats": "{int(round(slot_cap * 0.25 / 9))}g",
        "ingredients": ["Ingredient 1 with exact gram weight", "Ingredient 2"],
        "prep_instructions": ["Step 1", "Step 2"]
    }}
    """
    api_result = _call_gemini_rest_api(prompt)
    if api_result and "dish" in api_result:
        return {"status": "success", "slot": slot, "meal": api_result}

    fallback_meal = {
        "slot": slot.title(),
        "time": "12:00 PM",
        "dish": user_custom_prompt.title() if user_custom_prompt else "Stuffed Moong Dal Chilla",
        "regional_name": f"Portion-Controlled {slot.title()}",
        "cook_time_mins": 12,
        "calories": slot_cap,
        "protein": f"{int(round(slot_cap * 0.25 / 4))}g",
        "carbs": f"{int(round(slot_cap * 0.50 / 4))}g",
        "fats": f"{int(round(slot_cap * 0.25 / 9))}g",
        "ingredients": [
            f"100g Main ingredient for {user_custom_prompt.title() if user_custom_prompt else 'Moong Chilla'}",
            "1/2 cup Cucumber & Tomato Salad",
            "1 tsp Desi Ghee"
        ],
        "prep_instructions": [
            "Prepare fresh ingredients with minimal oil.",
            "Serve with large green salad portion for satiety."
        ]
    }

    return {
        "status": "success",
        "slot": slot,
        "meal": fallback_meal
    }


def apply_custom_to_slot_meal(target_slot: str, searched_dish: str, diet_preference: str = 'Veg', target_calories: float = 500.0) -> dict:
    """
    Intelligently pairs a searched dish into a complete balanced meal for target_slot adhering strictly to portion control caps.
    """
    daily_base = target_calories if target_calories > 1000 else 2000.0
    slot_cap = calculate_slot_calorie_cap(target_slot, daily_base)

    prompt = f"""
    You are a clinical Indian sports nutritionist and executive chef.
    A user wants to add the searched item: "{searched_dish}" to their "{target_slot}" slot.
    Diet preference: "{diet_preference}". Target slot calories: STRICTLY <= {slot_cap} kcal.

    STRICT PORTION CONTROL & CALORIE CAP MANDATE:
    1. Turn this item into a complete, balanced Indian meal.
       - If standalone curry/protein (e.g., 'Chicken Curry', 'Paneer Bhurji', 'Egg Curry'), pair with staple carbs & sides (e.g., '+ 2 small multigrain phulkas (50g) & Cucumber Salad').
       - If staple carb (e.g., 'Jeera Rice', 'Roti'), pair with protein & fiber side (e.g., '+ 1 small katori Dal Tadka (150ml) & Cucumber Raita').
    2. YOU MUST STRICTLY SCALE ingredient gram weights and portion counts (e.g., '2 small phulkas (50g total)', '100g low-fat paneer', '1 small katori dal (150ml)') so the combined paired meal NEVER exceeds {slot_cap} kcal.
    3. PRIORITIZE low-calorie high-satiety fillers (green salad, cucumber raita, mint chaas, sliced radishes) instead of heavy carbs, extra rotis, or excess ghee/oil.
    4. Balance macros around ~50% Carbs / 25% Protein / 25% Healthy Fats.

    Return ONLY a valid raw JSON object:
    {{
      "dish": "Full paired meal name (e.g. Desi Chicken Curry + 2 Small Phulkas & Green Salad)",
      "dish_name": "Full paired meal name",
      "slot": "{target_slot.title()}",
      "regional_name": "Portion-Controlled Indian Pairing",
      "time": "12:00 PM",
      "prep_time_mins": 10,
      "cook_time_mins": 15,
      "calories": {slot_cap},
      "protein_g": {round(slot_cap * 0.25 / 4)},
      "carbs_g": {round(slot_cap * 0.50 / 4)},
      "fats_g": {round(slot_cap * 0.25 / 9)},
      "protein": "{round(slot_cap * 0.25 / 4)}g",
      "carbs": "{round(slot_cap * 0.50 / 4)}g",
      "fats": "{round(slot_cap * 0.25 / 9)}g",
      "ingredients": ["100g Main Dish Portion", "2 Small Multigrain Phulkas (50g)", "1 bowl Cucumber Salad"],
      "prep_instructions": ["Step 1 prep main dish", "Step 2 assemble portioned sides"],
      "pairing_reason": "Portion-controlled with multigrain phulkas and fresh salad to stay strictly within your {slot_cap} kcal slot budget."
    }}
    """
    api_result = _call_gemini_rest_api(prompt)
    if api_result and isinstance(api_result, dict) and ("dish" in api_result or "dish_name" in api_result):
        dish_title = api_result.get("dish") or api_result.get("dish_name") or searched_dish
        api_result["dish"] = dish_title
        api_result["dish_name"] = dish_title
        api_result["slot"] = target_slot.title()
        api_result["calories"] = min(int(api_result.get("calories", slot_cap)), slot_cap)
        if "protein" not in api_result and "protein_g" in api_result:
            api_result["protein"] = f"{api_result['protein_g']}g"
        if "carbs" not in api_result and "carbs_g" in api_result:
            api_result["carbs"] = f"{api_result['carbs_g']}g"
        if "fats" not in api_result and "fats_g" in api_result:
            api_result["fats"] = f"{api_result['fats_g']}g"
        if "prep_instructions" not in api_result and "instructions" in api_result:
            api_result["prep_instructions"] = api_result["instructions"]
        if "pairing_reason" not in api_result:
            api_result["pairing_reason"] = f"Portion-controlled {searched_dish} with complex carbs & salad to strictly meet your {slot_cap} kcal slot limit."
        return {"status": "success", "slot": target_slot, "meal": api_result}

    # Dynamic fallback pairing generator
    s_lower = searched_dish.lower()
    t_title = target_slot.title()
    prot_g = int(round(slot_cap * 0.25 / 4))
    carbs_g = int(round(slot_cap * 0.50 / 4))
    fats_g = int(round(slot_cap * 0.25 / 9))
    
    if any(k in s_lower for k in ['curry', 'bhurji', 'paneer', 'chicken', 'egg', 'tikka', 'fish', 'soya']):
        paired_dish = f"{searched_dish.title()} + 2 Small Phulkas & Green Salad"
        reason = f"Portion-controlled standalone protein ({searched_dish.title()}) with 2 small phulkas (50g) & salad to strictly fit {slot_cap} kcal."
        ing = [f"100g {searched_dish.title()}", "2 Small Multigrain Phulkas (50g)", "1 bowl Cucumber & Radish Salad", "1/2 tsp Desi Ghee"]
    elif any(k in s_lower for k in ['rice', 'roti', 'paratha', 'poha', 'pulao', 'dosa']):
        paired_dish = f"{searched_dish.title()} + 1 Katori Dal & Cucumber Raita"
        reason = f"Portion-controlled staple carb ({searched_dish.title()}) with 1 small katori Dal (150ml) & cooling Raita to strictly fit {slot_cap} kcal."
        ing = [f"1 small serving {searched_dish.title()}", "1 small katori Dal Fry (150ml)", "1/2 cup Cucumber Dahi Raita", "Fresh coriander"]
    else:
        paired_dish = f"{searched_dish.title()} with Sprouts & Mint Dip"
        reason = f"Enhanced {searched_dish.title()} with steamed sprouts & mint dip to maintain high satiety within your {slot_cap} kcal cap."
        ing = [f"1 portion {searched_dish.title()}", "1/3 cup Steamed Moong Sprouts (50g)", "2 tbsp Mint Dip"]

    fallback_meal = {
        "dish": paired_dish,
        "dish_name": paired_dish,
        "slot": t_title,
        "regional_name": f"Portion-Controlled {t_title}",
        "time": "08:00 AM" if "break" in target_slot.lower() else "01:30 PM" if "lunch" in target_slot.lower() else "08:30 PM" if "din" in target_slot.lower() else "05:00 PM",
        "cook_time_mins": 15,
        "calories": slot_cap,
        "protein": f"{prot_g}g",
        "carbs": f"{carbs_g}g",
        "fats": f"{fats_g}g",
        "ingredients": ing,
        "prep_instructions": [
            f"Prepare {searched_dish.title()} using measured gram portions and minimal oil.",
            "Serve with large green salad for high satiety without calorie surplus."
        ],
        "pairing_reason": reason
    }

    return {"status": "success", "slot": target_slot, "meal": fallback_meal}


def generate_ai_workout_suggestions(fitness_goal: str = 'Weight Loss', current_weight: float = 70.0, remaining_calories_today: float = 400.0, activity_preference: str = 'General') -> dict:
    """
    Uses Gemini AI or 16-item dynamic categorized fallback pool to generate 3 unique workout routines on every request.
    """
    import random
    import time
    seed = random.randint(1000, 9999)

    prompt = f"""
    You are an expert Indian fitness coach and sports nutritionist.
    A user requested a fresh batch of personalized workout suggestions.
    Random Seed / Variety ID: {seed}-{int(time.time())}

    User Profile:
    - Fitness Goal: "{fitness_goal}"
    - Current Weight: {current_weight} kg
    - Target Deficit Calorie Offset Today: ~{remaining_calories_today} kcal
    - Activity Preference: "{activity_preference}"

    CRITICAL VARIETY & CREATIVITY MANDATE:
    Generate 3 COMPLETELY UNIQUE, creative, non-repetitive Indian fitness workout routines.
    Avoid giving the same workouts repeatedly. Mix different training styles across the 3 options:
    - Option 1: Functional Bodyweight / Desi Akhada / Calisthenics (Dand, Baithak, Hanuman Jumps, Core)
    - Option 2: High Energy HIIT / Cardio Tabata / Garba Dance Cardio / Fat Burner
    - Option 3: Mindful Mobility / Surya Namaskar flow / Power Yoga / Recovery walk + Stretch & Pranayama

    Ensure each option has a distinct title, activity_type ('Cardio' | 'Strength' | 'Yoga' | 'HIIT'), duration_mins (15 to 45), target_burn_kcal, exercise array, and 1-line why_recommended reason.

    Return ONLY a valid raw JSON object matching this exact structure:
    {{
        "suggestions": [
            {{
                "title": "Unique Workout Name 1",
                "activity_type": "HIIT",
                "duration_mins": 20,
                "target_burn_kcal": 220,
                "exercises": ["Exercise 1", "Exercise 2", "Exercise 3"],
                "why_recommended": "1-line personalized recommendation."
            }},
            {{
                "title": "Unique Workout Name 2",
                "activity_type": "Yoga",
                "duration_mins": 30,
                "target_burn_kcal": 150,
                "exercises": ["Exercise 1", "Exercise 2", "Exercise 3"],
                "why_recommended": "1-line personalized recommendation."
            }},
            {{
                "title": "Unique Workout Name 3",
                "activity_type": "Strength",
                "duration_mins": 35,
                "target_burn_kcal": 260,
                "exercises": ["Exercise 1", "Exercise 2", "Exercise 3"],
                "why_recommended": "1-line personalized recommendation."
            }}
        ]
    }}
    """
    api_result = _call_gemini_rest_api(prompt, temperature=0.9)
    if api_result and isinstance(api_result, dict) and "suggestions" in api_result and len(api_result["suggestions"]) >= 1:
        return {"status": "success", "suggestions": api_result["suggestions"]}

    # Dynamic 16-Item Categorized Pool for Instant Variety
    pools = {
        "Cardio": [
            {
                "title": "Desi Jog & Jumping Jacks Interval",
                "exercises": ["5 mins Warmup Spot Jog", "4x30 sec Jumping Jacks", "3x20 High Knees", "5 mins Cool Down Walk"],
                "why_recommended": "Aerobic cardio intervals designed to burn fat and increase stamina.",
                "met": 8.0,
                "durations": [20, 25, 30]
            },
            {
                "title": "Brisk Park Walk & Stair Climb Circuit",
                "exercises": ["10 mins Brisk Outdoor Walk", "3 sets Stair Climbs (50 steps)", "5 mins Steady Jog"],
                "why_recommended": "Incline cardiovascular conditioning ideal for leg endurance and steady burn.",
                "met": 7.5,
                "durations": [25, 30, 35]
            },
            {
                "title": "Speed Skipping & Shadow Boxing",
                "exercises": ["3x2 mins Speed Jump Rope", "3x3 minutes Shadow Boxing Combinations", "2 mins Plank Hold"],
                "why_recommended": "Agile fast-paced cardio routine enhancing hand-eye coordination and heart health.",
                "met": 8.5,
                "durations": [15, 20, 25]
            },
            {
                "title": "Bhangra & Garba Aerobic Cardio Blast",
                "exercises": ["5 mins Bhangra Shoulder Bounce", "15 mins Garba Double-Step Intervals", "5 mins Cool Down Stretch"],
                "why_recommended": "High-energy festive Indian cardio workout burning calories through rhythmic movement.",
                "met": 8.0,
                "durations": [20, 25, 30]
            }
        ],
        "Strength": [
            {
                "title": "Baithak & Desi Pushup Hypertrophy",
                "exercises": ["4x20 Deep Baithak Squats", "4x15 Hindu Pushups (Dand)", "3x12 Chair Dips", "3x20 Crunches"],
                "why_recommended": "Traditional Akhada bodyweight routine strengthening quads, chest, and shoulders.",
                "met": 5.5,
                "durations": [25, 35, 40]
            },
            {
                "title": "Core & Plank Crusher",
                "exercises": ["3x45 sec Forearm Plank", "3x20 Russian Twists", "3x15 Leg Raises", "3x15 Superman Holds"],
                "why_recommended": "Targeted abdominal and spinal core stability routine for posture and strength.",
                "met": 5.0,
                "durations": [20, 25, 30]
            },
            {
                "title": "Dumbbell Desi Strength Flow",
                "exercises": ["3x12 Dumbbell Overhead Press", "3x15 Goblet Squats", "3x12 Bent Over Rows", "3x15 Bicep Curls"],
                "why_recommended": "Full-body hypertrophy routine building lean muscle mass and boosting metabolism.",
                "met": 6.0,
                "durations": [30, 40, 45]
            },
            {
                "title": "Kettlebell & Sandbag Desi Drills",
                "exercises": ["4x15 Kettlebell/Bucket Swings", "3x12 Sandbag Clean & Press", "3x20 Farmer Carry"],
                "why_recommended": "Functional compound strength work enhancing posterior chain power.",
                "met": 6.5,
                "durations": [25, 30, 35]
            }
        ],
        "Yoga": [
            {
                "title": "Pranayama & 15 Surya Namaskar Flow",
                "exercises": ["15 rounds Surya Namaskar A", "Trikonasana Hold", "5 mins Anulom Vilom Pranayama"],
                "why_recommended": "Full-body mobility and deep breathwork for stress reduction and flexibility.",
                "met": 3.5,
                "durations": [25, 30, 35]
            },
            {
                "title": "Spine Mobility & Deep Stretch Yoga",
                "exercises": ["Cat-Cow Flow (Marjariasana)", "Bhujangasana Cobra Stretch", "Adho Mukha Svanasana Hold", "Shavasana"],
                "why_recommended": "Decompress spinal column and release hip flexor tightness after prolonged sitting.",
                "met": 3.0,
                "durations": [20, 25, 30]
            },
            {
                "title": "Chakrasana & Warriors Balance",
                "exercises": ["Virabhadrasana I & II", "Vrksasana (Tree Pose) Balance", "Chakrasana Wheel Pose", "Pranayama"],
                "why_recommended": "Enhances core balance, shoulder opening, and mental focus.",
                "met": 3.8,
                "durations": [25, 30, 40]
            },
            {
                "title": "Vinyasa & Meditation Active Recovery",
                "exercises": ["10 rounds Vinyasa Flow", "Setu Bandhasana (Bridge Pose)", "6 mins Nadi Shodhana Meditation"],
                "why_recommended": "Restorative flow promoting active muscle recovery and mental clarity.",
                "met": 3.0,
                "durations": [20, 25, 30]
            }
        ],
        "HIIT": [
            {
                "title": "Tabata Desi Burner",
                "exercises": ["8 rounds Tabata Dand (20s work / 10s rest)", "8 rounds Tabata Baithak", "4 mins Mountain Climbers"],
                "why_recommended": "Ultra-short high-intensity interval training for maximum calorie burn in minimal time.",
                "met": 9.5,
                "durations": [15, 20, 25]
            },
            {
                "title": "Agility Cone Sprints & Burpees",
                "exercises": ["4x20m Shuttle Sprints", "3x15 Sapate Burpees", "3x20 High Knee Sprints"],
                "why_recommended": "Explosive plyometric and agility conditioning accelerating EPOC post-exercise burn.",
                "met": 9.0,
                "durations": [15, 20, 25]
            },
            {
                "title": "Full Body Metabolic Blast",
                "exercises": ["4 rounds: 15 Burpees, 20 Squat Jumps, 15 Pushups, 45 sec Plank Hold"],
                "why_recommended": "Metabolic conditioning protocol designed to burn fat and preserve muscle.",
                "met": 9.0,
                "durations": [20, 25, 30]
            },
            {
                "title": "Hanuman Jump & Sapate Blast",
                "exercises": ["3x12 Hanuman Lunge Jumps", "3x20 Sapate Burpee Dand", "3x15 Tuck Jumps"],
                "why_recommended": "Athletic Akhada plyometrics for explosive power and fast fat loss.",
                "met": 9.5,
                "durations": [15, 20, 25]
            }
        ]
    }

    # Pick 3 distinct categories at random
    selected_categories = random.sample(list(pools.keys()), 3)
    fallback_suggestions = []

    for cat in selected_categories:
        item = random.choice(pools[cat])
        dur = random.choice(item["durations"])
        burn = int(round(item["met"] * current_weight * (dur / 60)))
        fallback_suggestions.append({
            "title": item["title"],
            "activity_type": cat,
            "duration_mins": dur,
            "target_burn_kcal": burn,
            "exercises": item["exercises"],
            "why_recommended": item["why_recommended"]
        })

    return {
        "status": "success",
        "suggestions": fallback_suggestions
    }
