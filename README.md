# 🌾 DesiFit & Macro Planner

A full-stack Indian nutrition, meal planning, workout tracking, and health risk forecasting platform built with **Django REST Framework**, **React + Vite**, **Scikit-Learn Machine Learning**, and **Google Gemini AI**.

---

## ✨ Features

- 📊 **Interactive Dashboard**: Real-time BMR & TDEE calculation, net calorie meters, macronutrient distribution rings (50% Carbs / 25% Protein / 25% Fats), water intake logger, and cardiometabolic health risk screening.
- 🍲 **AI Custom Meal Planner & Recipe Assistant**: Open-ended Indian dish search powered by Google Gemini AI with portion control calorie budgeting, step-by-step cooking instructions, and smart meal slot pairing.
- 🥗 **Indian Nutrition & Food Logger**: Comprehensive database of authentic Indian dishes with an interactive serving multiplier drawer (`0.5x`, `1.0x`, `1.5x`, `2.0x`), real-time macro preview grid, and floating toasts.
- 🏋️ **Smart Workout Tracker & AI Coach**: Real-time MET energy expenditure auto-calculation, quick duration chips (`15, 30, 45, 60 min`), dynamic 16-item Desi workout recommendation pool, and history card deletion.
- 🛒 **Kirana Grocery List & Pantry Checklist**: Automated ingredient aggregation grouped into 4 traditional Indian market aisles (*Kirana & Staples, Fresh Sabzi & Produce, Dairy & Eggs, Masale & Spices*), custom item addition, pantry checklist strikethrough, and 1-click WhatsApp/TXT export.
- 📈 **Weight & Health Trajectory Forecast**: 100% database-driven 30/60/90-day predictive trajectory curves, precision weight steppers (`-0.1 kg`, `+0.1 kg`), and machine learning health risk classification.
- 👤 **First-Time User Onboarding Modal**: Unclosable glassmorphic onboarding popup for new accounts to set age, height, weight, activity level, and dietary preferences.

---

## 🛠️ Tech Stack

- **Backend**: Python 3.10+, Django 5.0+, Django REST Framework, SQLite / PostgreSQL
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Recharts
- **Machine Learning**: Scikit-Learn (RandomForestRegressor & RandomForestClassifier), Joblib, Pandas, NumPy
- **Generative AI**: Google Gemini AI (`google-genai` SDK)

---

## 📋 System Requirements & Prerequisites

Before setting up the project, ensure you have the following installed on your laptop:

- **Python**: Version 3.10 or higher ([Download Python](https://www.python.org/downloads/))
- **Node.js**: Version 18.0 or higher ([Download Node.js](https://nodejs.org/))
- **Git**: Installed on your system ([Download Git](https://git-scm.com/))
- **Google Gemini API Key**: Free key available at [Google AI Studio](https://aistudio.google.com/)

---

## 🚀 Laptop Setup Instructions

Follow these step-by-step instructions to get the application running locally on your laptop:

### 1. Clone the Repository

Open your terminal or command prompt and run:
```bash
git clone https://github.com/your-username/desi_fitness-app.git
cd desi_fitness-app
```

---

### 2. Backend Setup (Django REST Framework)

1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - **Windows (PowerShell)**:
     ```powershell
     .\venv\Scripts\Activate
     ```
   - **macOS / Linux**:
     ```bash
     source venv/bin/activate
     ```

4. Install the required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

5. Set up environment variables:
   Copy the example `.env.example` file to create a local `.env` file:
   - **Windows (PowerShell)**:
     ```powershell
     Copy-Item .env.example .env
     ```
   - **macOS / Linux**:
     ```bash
     cp .env.example .env
     ```
   Open the `.env` file in your text editor and insert your Google Gemini API key:
   ```env
   SECRET_KEY=django-insecure-desifit-fitness-app-key
   DEBUG=True
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

6. Run database migrations:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

7. Start the Django development server:
   ```bash
   python manage.py runserver 8000
   ```
   *The backend REST API server will run at: `http://127.0.0.1:8000/`*

---

### 3. Frontend Setup (React + Vite)

1. Open a **new terminal window** and navigate to the `frontend` directory:
   ```bash
   cd desi_fitness-app/frontend
   ```

2. Install the Node.js packages:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The frontend application will run at: `http://localhost:5173/`*

---

## 📡 REST API Endpoints Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register/` | Register a new user account & profile |
| `POST` | `/api/auth/login/` | Authenticate user and return token |
| `GET` | `/api/dashboard/summary/` | Fetch daily calorie, macro, hydration & risk summary |
| `POST` | `/api/meals/custom-prompt/` | Generate custom Gemini AI Indian recipe |
| `POST` | `/api/workouts/ai-suggest/` | Generate dynamic 3-card AI workout routines |
| `POST` | `/api/ml/predict-calories/` | Predict workout calorie burn using ML model |
| `POST` | `/api/ml/predict-health-risk/` | Evaluate cardiometabolic risk using ML model |
| `GET` | `/api/grocery-list/` | Fetch categorized Kirana shopping checklist |
| `GET` | `/api/weight-logs/` | Fetch user weight check-in history |
| `POST` | `/api/profiles/` | Create or update user biometrics & preferences |

---

## 📁 Project Folder Structure

```text
desi_fitness-app/
├── backend/
│   ├── api/                   # Django REST views, models, serializers, and services
│   ├── core/                  # Django project configuration & settings
│   ├── ml/                    # Scikit-Learn trained ML models & feature columns
│   │   ├── calorie_burn_model.pkl
│   │   ├── health_risk_model.pkl
│   │   └── ml_service.py
│   ├── manage.py              # Django CLI runner
│   ├── requirements.txt       # Python dependencies
│   └── .env.example           # Environment variables template
├── frontend/
│   ├── src/
│   │   ├── components/        # UI components (Dashboard, FoodLogger, OnboardingModal, etc.)
│   │   ├── views/             # Main application tab views
│   │   ├── services/          # Axios API client methods
│   │   ├── App.jsx            # Main React App router & state container
│   │   └── main.jsx           # React entry point
│   ├── package.json           # Frontend dependencies
│   └── vite.config.js         # Vite configuration
└── README.md                  # Project setup documentation
```

---

## 💡 Troubleshooting & Common Issues

- **`ModuleNotFoundError: No module named 'django'`**:
  Make sure you activated the virtual environment (`.\venv\Scripts\Activate`) or install dependencies using `python -m pip install -r requirements.txt`.
- **`GEMINI_API_KEY` invalid or missing**:
  Obtain a key from [Google AI Studio](https://aistudio.google.com/) and paste it into `backend/.env`.
- **CORS error on Frontend**:
  Ensure `django-cors-headers` is enabled in `backend/core/settings.py` (pre-configured for `http://localhost:5173`).
