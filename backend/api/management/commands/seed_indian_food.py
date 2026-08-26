from django.core.management.base import BaseCommand
from api.models import FoodItem

class Command(BaseCommand):
    help = 'Seeds the database with 25+ authentic staple Indian food items'

    def handle(self, *args, **kwargs):
        indian_foods = [
            {
                "name": "Dal Tadka",
                "regional_name": "मूंग/तूर दाल तड़का",
                "meal_slot": "Lunch",
                "calories": 150.0,
                "protein": 8.5,
                "carbs": 20.0,
                "fats": 4.0,
                "serving_size_unit": "1 bowl (150g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Whole Wheat Roti",
                "regional_name": "गेहूं की रोटी",
                "meal_slot": "Lunch",
                "calories": 85.0,
                "protein": 3.0,
                "carbs": 17.5,
                "fats": 0.5,
                "serving_size_unit": "1 roti (35g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Paneer Bhurji",
                "regional_name": "पनीर भूर्जी",
                "meal_slot": "Dinner",
                "calories": 240.0,
                "protein": 16.0,
                "carbs": 6.0,
                "fats": 17.0,
                "serving_size_unit": "1 bowl (150g)",
                "category": "Dairy"
            },
            {
                "name": "Kanda Poha",
                "regional_name": "कांदा पोहा",
                "meal_slot": "Breakfast",
                "calories": 180.0,
                "protein": 3.5,
                "carbs": 32.0,
                "fats": 5.0,
                "serving_size_unit": "1 plate (150g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Moong Sprouts Salad",
                "regional_name": "अंकुरित मूंग सलाद",
                "meal_slot": "Snacks",
                "calories": 120.0,
                "protein": 9.0,
                "carbs": 18.0,
                "fats": 1.0,
                "serving_size_unit": "1 bowl (120g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Idli Sambar",
                "regional_name": "इडली सांभर",
                "meal_slot": "Breakfast",
                "calories": 210.0,
                "protein": 7.5,
                "carbs": 42.0,
                "fats": 2.0,
                "serving_size_unit": "2 idlis + sambar",
                "category": "Kirana & Staples"
            },
            {
                "name": "Desi Chicken Curry",
                "regional_name": "देसी चिकन करी",
                "meal_slot": "Dinner",
                "calories": 280.0,
                "protein": 32.0,
                "carbs": 4.0,
                "fats": 15.0,
                "serving_size_unit": "1 bowl (200g)",
                "category": "Masale"
            },
            {
                "name": "Masala Oats",
                "regional_name": "मसाला ओट्स",
                "meal_slot": "Breakfast",
                "calories": 160.0,
                "protein": 6.0,
                "carbs": 26.0,
                "fats": 3.5,
                "serving_size_unit": "1 bowl (150g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Boiled Eggs (2 pcs)",
                "regional_name": "उबले अंडे",
                "meal_slot": "Breakfast",
                "calories": 155.0,
                "protein": 13.0,
                "carbs": 1.0,
                "fats": 10.5,
                "serving_size_unit": "2 whole eggs",
                "category": "Masale"
            },
            {
                "name": "Palak Paneer",
                "regional_name": "पालक पनीर",
                "meal_slot": "Dinner",
                "calories": 220.0,
                "protein": 12.0,
                "carbs": 8.0,
                "fats": 16.0,
                "serving_size_unit": "1 bowl (180g)",
                "category": "Dairy"
            },
            {
                "name": "Rajma Masala",
                "regional_name": "राजमा मसाला",
                "meal_slot": "Lunch",
                "calories": 210.0,
                "protein": 11.0,
                "carbs": 34.0,
                "fats": 4.5,
                "serving_size_unit": "1 bowl (180g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Chole Masala",
                "regional_name": "छोले मसाला",
                "meal_slot": "Lunch",
                "calories": 230.0,
                "protein": 10.0,
                "carbs": 36.0,
                "fats": 5.0,
                "serving_size_unit": "1 bowl (180g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Besan Chilla",
                "regional_name": "बेसन चीला",
                "meal_slot": "Breakfast",
                "calories": 170.0,
                "protein": 8.0,
                "carbs": 22.0,
                "fats": 5.5,
                "serving_size_unit": "2 chillas",
                "category": "Kirana & Staples"
            },
            {
                "name": "Curd / Dahi",
                "regional_name": "ताज़ा दही",
                "meal_slot": "Lunch",
                "calories": 90.0,
                "protein": 4.5,
                "carbs": 5.0,
                "fats": 6.0,
                "serving_size_unit": "1 bowl (150g)",
                "category": "Dairy"
            },
            {
                "name": "Steamed Basmati Rice",
                "regional_name": "स्टीम्ड चावल",
                "meal_slot": "Lunch",
                "calories": 130.0,
                "protein": 2.5,
                "carbs": 28.0,
                "fats": 0.4,
                "serving_size_unit": "1 katori (100g cooked)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Bhindi Masala",
                "regional_name": "भिंडी मसाला",
                "meal_slot": "Dinner",
                "calories": 110.0,
                "protein": 2.5,
                "carbs": 10.0,
                "fats": 7.0,
                "serving_size_unit": "1 bowl (130g)",
                "category": "Fresh Sabzi & Produce"
            },
            {
                "name": "Aloo Gobi Sabzi",
                "regional_name": "आलू गोभी",
                "meal_slot": "Lunch",
                "calories": 140.0,
                "protein": 3.0,
                "carbs": 18.0,
                "fats": 6.5,
                "serving_size_unit": "1 bowl (150g)",
                "category": "Fresh Sabzi & Produce"
            },
            {
                "name": "Baingan Bharta",
                "regional_name": "बैंगन भर्ता",
                "meal_slot": "Dinner",
                "calories": 125.0,
                "protein": 2.0,
                "carbs": 11.0,
                "fats": 8.0,
                "serving_size_unit": "1 bowl (140g)",
                "category": "Fresh Sabzi & Produce"
            },
            {
                "name": "Egg Bhurji",
                "regional_name": "अंडा भूर्जी",
                "meal_slot": "Breakfast",
                "calories": 210.0,
                "protein": 14.0,
                "carbs": 3.0,
                "fats": 16.0,
                "serving_size_unit": "2 eggs bhurji",
                "category": "Masale"
            },
            {
                "name": "Soya Chunks Curry",
                "regional_name": "सोया चंक्स करी",
                "meal_slot": "Lunch",
                "calories": 190.0,
                "protein": 22.0,
                "carbs": 14.0,
                "fats": 4.5,
                "serving_size_unit": "1 bowl (150g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Masala Chai (Low Sugar)",
                "regional_name": "मसाला चाय",
                "meal_slot": "Snacks",
                "calories": 65.0,
                "protein": 2.0,
                "carbs": 8.0,
                "fats": 2.5,
                "serving_size_unit": "1 cup (150ml)",
                "category": "Dairy"
            },
            {
                "name": "Roasted Chana",
                "regional_name": "भुना चना",
                "meal_slot": "Snacks",
                "calories": 140.0,
                "protein": 7.0,
                "carbs": 22.0,
                "fats": 2.5,
                "serving_size_unit": "1 handful (40g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Mix Vegetable Soup",
                "regional_name": "मिक्स वेज सूप",
                "meal_slot": "Snacks",
                "calories": 75.0,
                "protein": 2.0,
                "carbs": 12.0,
                "fats": 1.5,
                "serving_size_unit": "1 bowl (200ml)",
                "category": "Fresh Sabzi & Produce"
            },
            {
                "name": "Upma (Semolina)",
                "regional_name": "रवा उपमा",
                "meal_slot": "Breakfast",
                "calories": 190.0,
                "protein": 5.0,
                "carbs": 32.0,
                "fats": 4.5,
                "serving_size_unit": "1 bowl (150g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Fish Curry (Rohu/Katla)",
                "regional_name": "मसाला फिश करी",
                "meal_slot": "Dinner",
                "calories": 230.0,
                "protein": 26.0,
                "carbs": 3.0,
                "fats": 12.0,
                "serving_size_unit": "1 bowl (180g)",
                "category": "Masale"
            },
            {
                "name": "Dalia Khichdi",
                "regional_name": "दलियां खिचड़ी",
                "meal_slot": "Dinner",
                "calories": 165.0,
                "protein": 5.5,
                "carbs": 28.0,
                "fats": 3.0,
                "serving_size_unit": "1 bowl (180g)",
                "category": "Kirana & Staples"
            },
            {
                "name": "Paneer Tikka (Grilled)",
                "regional_name": "पनीर टिक्का",
                "meal_slot": "Snacks",
                "calories": 260.0,
                "protein": 18.0,
                "carbs": 6.0,
                "fats": 18.0,
                "serving_size_unit": "1 plate (150g)",
                "category": "Dairy"
            }
        ]

        count = 0
        for item in indian_foods:
            food_obj, created = FoodItem.objects.update_or_create(
                name=item["name"],
                defaults=item
            )
            if created:
                count += 1

        self.stdout.write(self.style.SUCCESS(f'Successfully seeded {len(indian_foods)} Indian food items ({count} new created).'))
