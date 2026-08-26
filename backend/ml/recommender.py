import numpy as np
from sklearn.neighbors import NearestNeighbors
import pandas as pd

class DesiDietRecommender:
    """Scikit-Learn based Nearest Neighbors meal plan recommendation model."""
    
    def __init__(self):
        self.model = NearestNeighbors(n_neighbors=3, algorithm='auto')
        self.fitted = False
        self.features_df = None

    def fit(self, foods_data: list):
        if not foods_data:
            return
        df = pd.DataFrame(foods_data)
        self.features_df = df
        matrix = df[['protein_g', 'carbs_g', 'fat_g', 'calories']].values
        self.model.fit(matrix)
        self.fitted = True

    def recommend(self, target_protein: float, target_carbs: float, target_fat: float, target_calories: float):
        if not self.fitted or self.features_df is None:
            return []
        query = np.array([[target_protein, target_carbs, target_fat, target_calories]])
        distances, indices = self.model.kneighbors(query)
        recommendations = self.features_df.iloc[indices[0]].to_dict(orient='records')
        return recommendations
