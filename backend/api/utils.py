"""
Kirana Grocery Utilities for Desi Fitness App.
Provides smart ingredient categorization, dish-to-raw ingredient mapping,
and clean unit quantity string formatting.
"""

def categorize_kirana_item(item_name: str) -> str:
    """
    Categorizes grocery items strictly into 4 Kirana categories:
    - 'Dairy & Eggs'
    - 'Fresh Sabzi & Produce'
    - 'Masale & Spices'
    - 'Kirana & Staples'
    """
    s_lower = item_name.lower().strip()
    
    # 1. Dairy & Eggs
    if any(w in s_lower for w in ['egg', 'eggs', 'anda', 'paneer', 'milk', 'curd', 'dahi', 'tofu', 'cheese', 'butter', 'ghee', 'chaas', 'malai', 'yogurt']):
        return 'Dairy & Eggs'

    # 2. Masale & Spices
    if any(w in s_lower for w in ['masala', 'haldi', 'turmeric', 'jeera', 'cumin', 'hing', 'mustard', 'ajwain', 'pepper', 'chilli powder', 'chili powder', 'garam masala', 'rock salt', 'salt', 'coriander powder', 'amchur', 'kasuri methi']):
        return 'Masale & Spices'

    # 3. Fresh Sabzi & Produce
    if any(w in s_lower for w in ['onion', 'tomato', 'spinach', 'palak', 'cucumber', 'capsicum', 'garlic', 'ginger', 'coriander', 'lemon', 'chilli', 'chili', 'gobi', 'matar', 'pomegranate', 'beetroot', 'broccoli', 'veg', 'mint', 'lauki', 'bhindi', 'baingan', 'karela', 'kaddu']):
        return 'Fresh Sabzi & Produce'

    # 4. Kirana & Staples (Default)
    return 'Kirana & Staples'


def map_dish_to_raw_kirana_ingredient(food_name: str) -> tuple:
    """
    Maps cooked Indian dish names to raw Kirana pantry ingredients & category.
    Returns (raw_ingredient_name, regional_name, category)
    """
    s_lower = food_name.lower().strip()

    if 'egg' in s_lower or 'anda' in s_lower:
        return ("Fresh Eggs", "Desi Ande", "Dairy & Eggs")
    elif 'paneer' in s_lower:
        if 'palak' in s_lower:
            return ("Fresh Palak (Spinach) & Paneer", "Palak Paneer Kirana", "Fresh Sabzi & Produce")
        return ("Low-fat Paneer", "Fresh Cottage Cheese", "Dairy & Eggs")
    elif 'dal' in s_lower or 'khichdi' in s_lower:
        if 'palak' in s_lower:
            return ("Spinach & Toor Dal", "Palak Dal Ingredients", "Fresh Sabzi & Produce")
        elif 'moong' in s_lower:
            return ("Yellow Moong Dal & Rice", "Moong Dal Staples", "Kirana & Staples")
        return ("Toor Dal & Cumin (Jeera)", "Yellow Lentils & Spices", "Kirana & Staples")
    elif 'besan' in s_lower or 'chilla' in s_lower or 'missi' in s_lower:
        return ("Besan (Gram Flour)", "Chana Atta", "Kirana & Staples")
    elif 'poha' in s_lower:
        return ("Pressed Rice (Poha) & Peanuts", "Flattened Rice & Groundnuts", "Kirana & Staples")
    elif 'chicken' in s_lower or 'murgh' in s_lower:
        return ("Fresh Chicken Breast", "Skinless Chicken", "Kirana & Staples")
    elif 'fish' in s_lower:
        return ("Fresh Fish Fillet", "Surmai / Rohu Fillet", "Kirana & Staples")
    elif 'rajma' in s_lower:
        return ("Kidney Beans (Rajma)", "Red Rajma Staples", "Kirana & Staples")
    elif 'chole' in s_lower or 'chana' in s_lower:
        return ("Kabuli Chana (Chickpeas)", "White Chickpeas", "Kirana & Staples")
    elif 'roti' in s_lower or 'phulka' in s_lower or 'chapati' in s_lower or 'paratha' in s_lower:
        return ("Whole Wheat Atta", "Chakki Fresh Atta", "Kirana & Staples")
    elif 'rice' in s_lower or 'pulao' in s_lower or 'biryani' in s_lower or 'chawal' in s_lower:
        return ("Basmati / Brown Rice", "Desi Rice", "Kirana & Staples")
    elif 'ragi' in s_lower or 'millet' in s_lower:
        return ("Ragi Flour (Nachni Atta)", "Millet Grain", "Kirana & Staples")
    elif 'oats' in s_lower:
        return ("Rolled Oats", "Desi Oats", "Kirana & Staples")
    elif 'makhana' in s_lower:
        return ("Phool Makhana (Foxnuts)", "Roasted Makhana", "Kirana & Staples")
    elif 'bhindi' in s_lower:
        return ("Fresh Bhindi (Okra)", "Lady Finger", "Fresh Sabzi & Produce")
    elif 'baingan' in s_lower or 'eggplant' in s_lower:
        return ("Fresh Eggplant (Baingan)", "Brinjal", "Fresh Sabzi & Produce")
    elif 'lauki' in s_lower:
        return ("Fresh Lauki (Bottle Gourd)", "Ghiya", "Fresh Sabzi & Produce")
    elif 'milk' in s_lower or 'badam milk' in s_lower or 'haldi' in s_lower:
        return ("Low-fat Milk & Almonds", "Toned Milk", "Dairy & Eggs")

    cat = categorize_kirana_item(food_name)
    return (food_name, "", cat)


def format_clean_quantity_string(quantity: float, raw_unit: str) -> str:
    """
    Cleans up duplicate quantity rendering bugs (e.g., '1 1 bowl', '1 2 chillas').
    Produces clean formatting: '1 bowl (150g)', '2 chillas', '100g raw', or '2 pcs'.
    """
    unit_clean = (raw_unit or '').strip()
    if not unit_clean:
        return f"{quantity:.1f} pcs" if quantity % 1 != 0 else f"{int(quantity)} pcs"

    # Check if unit string already starts with a number (e.g. "1 medium phulka", "2 chillas", "1 cup")
    import re
    match = re.match(r'^(\d+(\.\d+)?)\s*(.*)$', unit_clean)
    if match:
        base_num = float(match.group(1))
        unit_rest = match.group(3).strip()
        total_num = base_num * quantity
        formatted_num = f"{total_num:.1f}" if total_num % 1 != 0 else f"{int(total_num)}"
        return f"{formatted_num} {unit_rest}" if unit_rest else f"{formatted_num} pcs"

    # If unit is just a measure like 'serving', 'g', 'ml', 'katori', 'bowl'
    formatted_qty = f"{quantity:.1f}" if quantity % 1 != 0 else f"{int(quantity)}"
    return f"{formatted_qty} {unit_clean}"
