from django.db import models
from django.contrib.auth.models import User
import datetime

class UserProfile(models.Model):
    GENDER_CHOICES = [
        ('Male', 'Male'),
        ('Female', 'Female'),
    ]

    ACTIVITY_CHOICES = [
        ('Sedentary', 'Sedentary'),
        ('Lightly Active', 'Lightly Active'),
        ('Moderately Active', 'Moderately Active'),
        ('Very Active', 'Very Active'),
        ('Extra Active', 'Extra Active'),
    ]

    DIET_CHOICES = [
        ('Veg', 'Veg'),
        ('Non-Veg', 'Non-Veg'),
        ('Eggetarian', 'Eggetarian'),
        ('Vegan', 'Vegan'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile', null=True, blank=True)
    age = models.IntegerField(default=25)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, default='Male')
    height_cm = models.FloatField(default=170.0)
    weight_kg = models.FloatField(default=70.0)
    target_weight_kg = models.FloatField(default=65.0)
    activity_level = models.CharField(max_length=50, choices=ACTIVITY_CHOICES, default='Moderately Active')
    diet_preference = models.CharField(max_length=20, choices=DIET_CHOICES, default='Veg')
    is_onboarded = models.BooleanField(default=False)
    target_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"UserProfile ({self.gender}, {self.age} yrs, {self.weight_kg}kg)"


class FoodItem(models.Model):
    MEAL_SLOT_CHOICES = [
        ('Breakfast', 'Breakfast'),
        ('Lunch', 'Lunch'),
        ('Snacks', 'Snacks'),
        ('Dinner', 'Dinner'),
    ]

    CATEGORY_CHOICES = [
        ('Kirana & Staples', 'Kirana & Staples'),
        ('Fresh Sabzi & Produce', 'Fresh Sabzi & Produce'),
        ('Dairy', 'Dairy'),
        ('Masale', 'Masale'),
    ]

    name = models.CharField(max_length=100)
    regional_name = models.CharField(max_length=100, blank=True, default='')
    meal_slot = models.CharField(max_length=20, choices=MEAL_SLOT_CHOICES, default='Lunch')
    calories = models.FloatField()
    protein = models.FloatField()
    carbs = models.FloatField()
    fats = models.FloatField()
    serving_size_unit = models.CharField(max_length=50, default='1 serving')
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='Kirana & Staples')

    def __str__(self):
        return f"{self.name} ({self.calories} kcal)"


class DailyMealLog(models.Model):
    MEAL_SLOT_CHOICES = [
        ('Breakfast', 'Breakfast'),
        ('Lunch', 'Lunch'),
        ('Snacks', 'Snacks'),
        ('Dinner', 'Dinner'),
    ]

    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='meal_logs', null=True, blank=True)
    food_item = models.ForeignKey(FoodItem, on_delete=models.CASCADE, related_name='logs')
    quantity = models.FloatField(default=1.0)
    date = models.DateField(default=datetime.date.today)
    meal_slot = models.CharField(max_length=20, choices=MEAL_SLOT_CHOICES, default='Lunch')

    def __str__(self):
        return f"{self.meal_slot} log: {self.food_item.name} x {self.quantity} on {self.date}"


class WorkoutLog(models.Model):
    WORKOUT_CHOICES = [
        ('Cardio', 'Cardio'),
        ('Strength', 'Strength'),
        ('Yoga', 'Yoga'),
        ('HIIT', 'HIIT'),
    ]

    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='workout_logs', null=True, blank=True)
    workout_type = models.CharField(max_length=50, choices=WORKOUT_CHOICES)
    duration_mins = models.IntegerField()
    calories_burned = models.FloatField()
    date = models.DateField(default=datetime.date.today)
    notes = models.TextField(blank=True, default='')

    def __str__(self):
        return f"{self.workout_type} ({self.duration_mins} mins, {self.calories_burned} kcal) on {self.date}"


class HydrationLog(models.Model):
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='hydration_logs', null=True, blank=True)
    glasses_count = models.IntegerField(default=1)
    date = models.DateField(default=datetime.date.today)

    def __str__(self):
        return f"Hydration: {self.glasses_count} glasses on {self.date}"


class WeightLog(models.Model):
    user = models.ForeignKey(UserProfile, on_delete=models.CASCADE, related_name='weight_logs', null=True, blank=True)
    recorded_weight_kg = models.FloatField()
    date = models.DateField(default=datetime.date.today)

    def __str__(self):
        return f"Weight: {self.recorded_weight_kg} kg on {self.date}"
