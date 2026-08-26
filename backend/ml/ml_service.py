"""
Machine Learning Service for Desi Fitness App.
Loads trained Kaggle artifacts from backend/ml/ and provides predictions for:
1. Calorie Burn Prediction (RandomForestRegressor)
2. Cardiometabolic Health Risk Assessment (RandomForestClassifier)
"""

import os
import joblib
import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
ML_DIR = BASE_DIR / 'ml'

_CALORIE_MODEL = None
_WORKOUT_MAP = None
_CALORIE_FEATURES = None

_HEALTH_MODEL = None
_HEALTH_FEATURES = None

def _load_calorie_artifacts():
    global _CALORIE_MODEL, _WORKOUT_MAP, _CALORIE_FEATURES
    if _CALORIE_MODEL is None:
        try:
            model_path = ML_DIR / 'calorie_burn_model.pkl'
            map_path = ML_DIR / 'workout_type_map.pkl'
            cols_path = ML_DIR / 'feature_columns.pkl'

            if model_path.exists():
                _CALORIE_MODEL = joblib.load(model_path)
            if map_path.exists():
                _WORKOUT_MAP = joblib.load(map_path)
            if cols_path.exists():
                _CALORIE_FEATURES = joblib.load(cols_path)
        except Exception as e:
            print(f"Warning: Could not load calorie burn model artifacts: {e}")

    if _WORKOUT_MAP is None:
        _WORKOUT_MAP = {'Cardio': 0, 'Strength': 1, 'Yoga': 2, 'HIIT': 3}
    if _CALORIE_FEATURES is None:
        _CALORIE_FEATURES = ['Age', 'Gender_Encoded', 'Weight (kg)', 'Height (m)', 'Workout_Type_Code', 'Duration_mins', 'BMI', 'BMR_Est', 'Workload_Index']

    return _CALORIE_MODEL, _WORKOUT_MAP, _CALORIE_FEATURES


def _load_health_risk_artifacts():
    global _HEALTH_MODEL, _HEALTH_FEATURES
    if _HEALTH_MODEL is None:
        try:
            model_path = ML_DIR / 'health_risk_model.pkl'
            cols_path = ML_DIR / 'health_feature_columns.pkl'

            if model_path.exists():
                _HEALTH_MODEL = joblib.load(model_path)
            if cols_path.exists():
                _HEALTH_FEATURES = joblib.load(cols_path)
        except Exception as e:
            print(f"Warning: Could not load health risk model artifacts: {e}")

    if _HEALTH_FEATURES is None:
        _HEALTH_FEATURES = ['age_years', 'gender_code', 'height', 'weight', 'bmi', 'active', 'age_bmi_risk_index']

    return _HEALTH_MODEL, _HEALTH_FEATURES


def predict_workout_burn(
    age: int,
    gender: str,
    height_cm: float,
    weight_kg: float,
    workout_type: str,
    duration_mins: int
) -> float:
    """
    Predicts calories burned using trained Kaggle model (calorie_burn_model.pkl).
    Calculates derived features: BMI, BMR_Est, and Workload_Index.
    """
    model, workout_map, feature_cols = _load_calorie_artifacts()

    age_val = int(age)
    weight_val = float(weight_kg)
    height_m = float(height_cm) / 100.0 if float(height_cm) > 3 else float(height_cm)
    dur_val = float(duration_mins)

    gender_encoded = 1 if str(gender).lower() in ['male', 'm'] else 0
    workout_code = workout_map.get(workout_type, 0)
    if workout_type not in workout_map and isinstance(workout_type, str):
        # Case-insensitive check
        for k, v in workout_map.items():
            if k.lower() in workout_type.lower():
                workout_code = v
                break

    bmi = weight_val / (height_m ** 2) if height_m > 0 else 22.0
    bmr_est = (10 * weight_val) + (6.25 * height_m * 100.0) - (5 * age_val) + (5 if gender_encoded == 1 else -161)
    workload_index = weight_val * dur_val

    if model is not None:
        try:
            # Check model expected features
            expected_cols = getattr(model, 'feature_names_in_', None)
            
            row = {
                'Age': age_val,
                'Gender_Encoded': gender_encoded,
                'Gender': gender_encoded,
                'Weight (kg)': weight_val,
                'Height (m)': height_m,
                'Workout_Type_Code': workout_code,
                'Workout_Type': workout_code,
                'Duration_mins': dur_val,
                'BMI': bmi,
                'BMR_Est': bmr_est,
                'Workload_Index': workload_index
            }

            if expected_cols is not None:
                input_df = pd.DataFrame([{col: row.get(col, 0) for col in expected_cols}])
            else:
                input_df = pd.DataFrame([{col: row.get(col, 0) for col in feature_cols}])

            prediction = model.predict(input_df)[0]
            return float(round(prediction, 1))
        except Exception as e:
            print(f"Error in ML calorie prediction: {e}")

    # MET Fallback Estimation
    met_values = {'Cardio': 8.0, 'HIIT': 9.0, 'Strength': 5.5, 'Yoga': 3.0}
    met = met_values.get(workout_type, 6.0)
    burned = met * weight_val * (dur_val / 60.0)
    return float(round(burned, 1))


def predict_calorie_burn(age: int, gender: str, weight_kg: float, height_cm: float, workout_type: str, duration_mins: int) -> float:
    """
    Alias wrapper for predict_workout_burn.
    """
    return predict_workout_burn(
        age=age,
        gender=gender,
        height_cm=height_cm,
        weight_kg=weight_kg,
        workout_type=workout_type,
        duration_mins=duration_mins
    )


def evaluate_cardiometabolic_risk(
    age: int,
    gender: str,
    height_cm: float,
    weight_kg: float,
    activity_level: str
) -> dict:
    """
    Evaluates cardiometabolic risk using trained model (health_risk_model.pkl).
    Calculates derived features: BMI, active flag, and age_bmi_risk_index.
    """
    model, health_cols = _load_health_risk_artifacts()

    age_years = int(age)
    gender_code = 1 if str(gender).lower() in ['male', 'm'] else 0
    height = float(height_cm)
    weight = float(weight_kg)
    height_m = height / 100.0 if height > 3 else height
    bmi = round(weight / (height_m ** 2), 2) if height_m > 0 else 22.0

    act_str = str(activity_level).lower()
    active = 0 if act_str in ['sedentary', '0', 'false'] else 1
    age_bmi_risk_index = (age_years * bmi) / 100.0

    risk_level = "Low Risk"
    confidence = 0.85

    if model is not None:
        try:
            expected_cols = getattr(model, 'feature_names_in_', None)

            row = {
                'age_years': age_years,
                'gender_code': gender_code,
                'height': height,
                'weight': weight,
                'bmi': bmi,
                'active': active,
                'age_bmi_risk_index': age_bmi_risk_index
            }

            if expected_cols is not None:
                input_df = pd.DataFrame([{col: row.get(col, 0) for col in expected_cols}])
            else:
                input_df = pd.DataFrame([{col: row.get(col, 0) for col in health_cols}])

            prediction = model.predict(input_df)[0]
            risk_code = int(prediction)
            risk_level = "Elevated Risk" if risk_code == 1 else "Low Risk"

            if hasattr(model, 'predict_proba'):
                probas = model.predict_proba(input_df)[0]
                confidence = float(round(max(probas), 2))

        except Exception as e:
            print(f"Error in ML health risk prediction: {e}")
            risk_level = "Elevated Risk" if (bmi >= 25.0 or active == 0) else "Low Risk"
            confidence = 0.75
    else:
        risk_level = "Elevated Risk" if (bmi >= 25.0 or active == 0) else "Low Risk"

    tips = [
        "Prioritize whole grains, sprouted pulses, and fresh green sabzi.",
        "Maintain a balanced daily caloric deficit with high-satiety protein & fiber.",
        "Aim for 30 minutes of daily physical activity."
    ]

    return {
        "status": "success",
        "bmi": bmi,
        "risk_level": risk_level,
        "confidence": confidence,
        "tips": tips
    }


def predict_cardiometabolic_risk(age: int, gender: str, height_cm: float, weight_kg: float, is_active: int = 1) -> dict:
    """
    Alias wrapper for evaluate_cardiometabolic_risk.
    """
    return evaluate_cardiometabolic_risk(
        age=age,
        gender=gender,
        height_cm=height_cm,
        weight_kg=weight_kg,
        activity_level="Sedentary" if is_active == 0 else "Moderately Active"
    )
