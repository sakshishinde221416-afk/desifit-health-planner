from backend.models.schemas import UserProfile, MacroTarget

class MacroCalculatorService:
    """Service to calculate BMR, TDEE, and target macros customized for Indian dietary patterns."""

    @staticmethod
    def calculate_bmr(profile: UserProfile) -> float:
        # Mifflin-St Jeor Equation
        if profile.gender.lower() in ["male", "m"]:
            return (10 * profile.weight_kg) + (6.25 * profile.height_cm) - (5 * profile.age) + 5
        else:
            return (10 * profile.weight_kg) + (6.25 * profile.height_cm) - (5 * profile.age) - 161

    @staticmethod
    def calculate_tdee(bmr: float, activity_level: str) -> float:
        multipliers = {
            "sedentary": 1.2,
            "light": 1.375,
            "moderate": 1.55,
            "active": 1.725,
            "extra_active": 1.9,
        }
        return bmr * multipliers.get(activity_level.lower(), 1.2)

    @classmethod
    def generate_macro_target(cls, profile: UserProfile) -> MacroTarget:
        bmr = cls.calculate_bmr(profile)
        tdee = cls.calculate_tdee(bmr, profile.activity_level)

        if profile.fitness_goal == "weight_loss":
            target_calories = int(tdee - 500)
            protein_g = int(profile.weight_kg * 2.0)
        elif profile.fitness_goal == "muscle_gain":
            target_calories = int(tdee + 300)
            protein_g = int(profile.weight_kg * 2.2)
        else:
            target_calories = int(tdee)
            protein_g = int(profile.weight_kg * 1.6)

        fat_calories = target_calories * 0.25
        fat_g = int(fat_calories / 9)
        protein_calories = protein_g * 4
        carbs_calories = max(0, target_calories - protein_calories - fat_calories)
        carbs_g = int(carbs_calories / 4)

        return MacroTarget(
            calories=target_calories,
            protein_g=protein_g,
            carbs_g=carbs_g,
            fat_g=fat_g
        )
