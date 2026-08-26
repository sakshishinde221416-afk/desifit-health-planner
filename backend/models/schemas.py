from pydantic import BaseModel, Field
from typing import List, Optional

class UserProfile(BaseModel):
    age: int = Field(..., ge=12, le=100)
    gender: str
    weight_kg: float = Field(..., gt=0)
    height_cm: float = Field(..., gt=0)
    activity_level: str  # sedentary, light, moderate, active, extra_active
    fitness_goal: str     # weight_loss, muscle_gain, maintenance
    dietary_preference: str # vegetarian, non_vegetarian, eggetarian, vegan, jain

class MacroTarget(BaseModel):
    calories: int
    protein_g: int
    carbs_g: int
    fat_g: int

class FoodItem(BaseModel):
    id: str
    name: str
    hindi_name: Optional[str] = None
    category: str  # dal, roti, rice, paneer, chicken, snack, etc.
    serving_size: str
    calories: float
    protein_g: float
    carbs_g: float
    fat_g: float
    is_veg: bool
