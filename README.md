# 🌲 ForestML — Forest Cover Type Predictor
A professional ML web application built with Flask + Vanilla JS that predicts
the forest cover type of a 30×30 m patch in Roosevelt National Forest, Colorado.

---

## 📁 Project Structure
```
forest_app/
│
├── app.py                  ← Flask backend (routes + model loading)
├── forest_model.pkl        ← Your trained Decision Tree model  ⬅ COPY HERE
├── requirements.txt        ← Python dependencies
│
├── templates/
│   └── index.html          ← Full frontend page (Jinja2 template)
│
└── static/
    ├── style.css           ← Forest-themed responsive stylesheet
    └── script.js           ← All interactivity (form, predict, history)
```

---

## 🚀 Quick Start

### Step 1 — Copy your model file
```bash
# Rename / copy your pickle file to the project root as:
cp tr.pkl forest_app/forest_model.pkl
```

### Step 2 — Create & activate virtual environment (recommended)
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate
```

### Step 3 — Install dependencies
```bash
pip install -r requirements.txt
```

### Step 4 — Run the app
```bash
cd forest_app
python app.py
```

### Step 5 — Open in browser
```
http://localhost:5000
```

---

## 🗺️ Model Details
| Property         | Value                        |
|------------------|------------------------------|
| Algorithm        | Decision Tree Classifier     |
| Total features   | 55                           |
| Classes          | 7 (cover types 1–7)          |
| Continuous feats | 11 (Id + 10 terrain values)  |
| Wilderness areas | 4 (one-hot encoded)          |
| Soil types       | 40 (one-hot encoded)         |

---

## 🌲 Cover Type Mapping
| Type | Name               | Description                                |
|------|--------------------|--------------------------------------------|
| 1    | Spruce / Fir       | High-elevation boreal, cold & moist        |
| 2    | Lodgepole Pine     | Wide elevation band, post-fire specialist  |
| 3    | Ponderosa Pine     | Fire-resistant, warm & dry lower slopes    |
| 4    | Cottonwood/Willow  | Riparian, along streams & rivers           |
| 5    | Aspen              | Clonal groves, brilliant autumn color      |
| 6    | Douglas Fir        | Moderate elevations, mixed moisture        |
| 7    | Krummholz          | Alpine treeline, stunted & wind-sculpted   |

---

## ✨ Features
- 🌲 Forest-themed hero with animated trees & floating leaves
- 🌑 Dark mode toggle (persisted in localStorage)
- 📋 Full 55-feature prediction form with validation & tooltips
- 🎯 One-click sample data loader (Spruce/Fir, Lodgepole Pine)
- 📊 Confidence score + probability bar chart for all 7 types
- 🕒 Prediction history (up to 20 entries, stored in localStorage)
- 📱 Fully responsive — mobile-friendly sidebar
- ⚠️ Real-time input validation with error highlighting

---

## 🐛 Troubleshooting
| Problem                        | Solution                                                       |
|--------------------------------|----------------------------------------------------------------|
| `ModuleNotFoundError: flask`   | Run `pip install -r requirements.txt` inside the venv         |
| `FileNotFoundError: pkl`       | Make sure `forest_model.pkl` is in the `forest_app/` folder   |
| `InconsistentVersionWarning`   | Harmless warning — model was trained on a different sklearn    |
| Port already in use            | Change port in `app.py`: `app.run(port=5001)`                 |
