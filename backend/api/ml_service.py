"""
API ML Service Wrapper.
Re-exports ML services from backend/ml/ml_service.py for API views.
"""

from ml.ml_service import (
    predict_workout_burn,
    predict_calorie_burn,
    evaluate_cardiometabolic_risk,
    predict_cardiometabolic_risk
)

__all__ = [
    'predict_workout_burn',
    'predict_calorie_burn',
    'evaluate_cardiometabolic_risk',
    'predict_cardiometabolic_risk'
]
