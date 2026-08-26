import datetime
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from rest_framework.authtoken.models import Token
from api.models import UserProfile, FoodItem, DailyMealLog, WorkoutLog, HydrationLog, WeightLog

class Command(BaseCommand):
    help = 'Seeds 3 realistic demo users with pre-configured profiles, meal logs, workouts, hydration, and weight logs'

    def handle(self, *args, **kwargs):
        today = datetime.date.today()

        demo_users_data = [
            {
                "username": "priya",
                "email": "priya@desifit.in",
                "password": "demo123",
                "first_name": "Priya",
                "last_name": "Sharma",
                "profile": {
                    "age": 26,
                    "gender": "Female",
                    "height_cm": 162.0,
                    "weight_kg": 62.0,
                    "target_weight_kg": 55.0,
                    "activity_level": "Lightly Active",
                    "diet_preference": "Veg"
                },
                "meals": [
                    {"food": "Kanda Poha", "quantity": 1.0, "slot": "Breakfast"},
                    {"food": "Dal Tadka", "quantity": 1.0, "slot": "Lunch"},
                    {"food": "Whole Wheat Roti", "quantity": 2.0, "slot": "Lunch"},
                    {"food": "Curd / Dahi", "quantity": 1.0, "slot": "Lunch"},
                    {"food": "Moong Sprouts Salad", "quantity": 1.0, "slot": "Snacks"},
                    {"food": "Paneer Bhurji", "quantity": 1.0, "slot": "Dinner"},
                    {"food": "Whole Wheat Roti", "quantity": 1.0, "slot": "Dinner"}
                ],
                "workouts": [
                    {"workout_type": "Yoga", "duration_mins": 30, "calories_burned": 150.0, "notes": "5 rounds Surya Namaskar + Deep Stretching"}
                ],
                "hydration_glasses": 6,
                "weight": 62.0
            },
            {
                "username": "rahul",
                "email": "rahul@desifit.in",
                "password": "demo123",
                "first_name": "Rahul",
                "last_name": "Verma",
                "profile": {
                    "age": 28,
                    "gender": "Male",
                    "height_cm": 178.0,
                    "weight_kg": 72.0,
                    "target_weight_kg": 78.0,
                    "activity_level": "Very Active",
                    "diet_preference": "Non-Veg"
                },
                "meals": [
                    {"food": "Boiled Eggs (2 pcs)", "quantity": 1.5, "slot": "Breakfast"},
                    {"food": "Desi Chicken Curry", "quantity": 1.0, "slot": "Lunch"},
                    {"food": "Steamed Basmati Rice", "quantity": 2.0, "slot": "Lunch"},
                    {"food": "Roasted Chana", "quantity": 1.0, "slot": "Snacks"},
                    {"food": "Paneer Tikka (Grilled)", "quantity": 1.0, "slot": "Dinner"}
                ],
                "workouts": [
                    {"workout_type": "Strength", "duration_mins": 50, "calories_burned": 380.0, "notes": "Chest & Triceps hypertrophy workout"}
                ],
                "hydration_glasses": 9,
                "weight": 72.0
            },
            {
                "username": "ananya",
                "email": "ananya@desifit.in",
                "password": "demo123",
                "first_name": "Ananya",
                "last_name": "Iyer",
                "profile": {
                    "age": 24,
                    "gender": "Female",
                    "height_cm": 165.0,
                    "weight_kg": 58.0,
                    "target_weight_kg": 58.0,
                    "activity_level": "Moderately Active",
                    "diet_preference": "Vegan"
                },
                "meals": [
                    {"food": "Besan Chilla", "quantity": 1.0, "slot": "Breakfast"},
                    {"food": "Rajma Masala", "quantity": 1.0, "slot": "Lunch"},
                    {"food": "Steamed Basmati Rice", "quantity": 1.0, "slot": "Lunch"},
                    {"food": "Mix Vegetable Soup", "quantity": 1.0, "slot": "Snacks"},
                    {"food": "Soya Chunks Curry", "quantity": 1.0, "slot": "Dinner"},
                    {"food": "Whole Wheat Roti", "quantity": 1.0, "slot": "Dinner"}
                ],
                "workouts": [
                    {"workout_type": "Cardio", "duration_mins": 35, "calories_burned": 280.0, "notes": "Morning outdoor jogging 4km"}
                ],
                "hydration_glasses": 8,
                "weight": 58.0
            }
        ]

        for user_data in demo_users_data:
            user, created = User.objects.get_or_create(
                username=user_data["username"],
                defaults={
                    "email": user_data["email"],
                    "first_name": user_data["first_name"],
                    "last_name": user_data["last_name"]
                }
            )
            user.set_password(user_data["password"])
            user.email = user_data["email"]
            user.save()

            # Ensure API auth token is generated
            Token.objects.get_or_create(user=user)

            # Create or update UserProfile
            profile, _ = UserProfile.objects.update_or_create(
                user=user,
                defaults=user_data["profile"]
            )

            # Clear old logs for past 7 days for clean seeding
            start_date = today - datetime.timedelta(days=6)
            DailyMealLog.objects.filter(user=profile, date__gte=start_date).delete()
            WorkoutLog.objects.filter(user=profile, date__gte=start_date).delete()
            HydrationLog.objects.filter(user=profile, date__gte=start_date).delete()
            WeightLog.objects.filter(user=profile, date__gte=start_date).delete()

            # Seed past 6 days + today (7 days total)
            for days_back in range(6, -1, -1):
                log_date = today - datetime.timedelta(days=days_back)
                
                # Seed Meal Logs with slight variation per day
                for idx, meal_info in enumerate(user_data["meals"]):
                    # Skip 1 item on alternate past days to create realistic intake variation
                    if days_back > 0 and (days_back + idx) % 4 == 0:
                        continue
                    food_item = FoodItem.objects.filter(name=meal_info["food"]).first()
                    if food_item:
                        DailyMealLog.objects.create(
                            user=profile,
                            food_item=food_item,
                            quantity=meal_info["quantity"],
                            meal_slot=meal_info["slot"],
                            date=log_date
                        )

                # Seed Workout Logs with slight duration variation
                for w_info in user_data["workouts"]:
                    burn_variance = (days_back % 3 - 1) * 30.0  # -30, 0, or +30 kcal variation
                    WorkoutLog.objects.create(
                        user=profile,
                        workout_type=w_info["workout_type"],
                        duration_mins=max(20, w_info["duration_mins"] + (days_back % 3 - 1) * 5),
                        calories_burned=max(120.0, w_info["calories_burned"] + burn_variance),
                        notes=w_info["notes"],
                        date=log_date
                    )

                # Seed Hydration Log
                water_variance = (days_back % 3 - 1)
                HydrationLog.objects.create(
                    user=profile,
                    glasses_count=max(4, user_data["hydration_glasses"] + water_variance),
                    date=log_date
                )

                # Seed Weight Log
                WeightLog.objects.create(
                    user=profile,
                    recorded_weight_kg=user_data["weight"] + (days_back * 0.05),
                    date=log_date
                )

            self.stdout.write(self.style.SUCCESS(f"Seeded Demo User: {user.username} ({user.email}) with 7-day history"))

        self.stdout.write(self.style.SUCCESS("All 3 demo users & realistic logs successfully created!"))
