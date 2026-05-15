# ============================================================
#  Forest Cover Type Predictor — Flask Backend
#  app.py
# ============================================================

import os
import pickle
import numpy as np
import pandas as pd
from flask import Flask, render_template, request, jsonify

# ── App setup ─────────────────────────────────────────────
app = Flask(__name__)

# ── Load model ────────────────────────────────────────────
MODEL_PATH = os.path.join(os.path.dirname(__file__), "forest_model.pkl")

with open(MODEL_PATH, "rb") as f:
    model = pickle.load(f)

print(f"✅ Model loaded: {type(model).__name__}")

# ── Cover-type mapping ────────────────────────────────────
COVER_TYPES = {
    1: {
        "name": "Spruce / Fir",
        "emoji": "🌲",
        "description": "Dense boreal forests dominated by Engelmann Spruce and Subalpine Fir, "
                       "typically found at high elevations with cold, moist climates.",
        "color": "#1a6b3a",
    },
    2: {
        "name": "Lodgepole Pine",
        "emoji": "🌳",
        "description": "One of the most common Rocky Mountain trees, thriving after wildfires "
                       "and across a wide elevation range.",
        "color": "#2d8a52",
    },
    3: {
        "name": "Ponderosa Pine",
        "emoji": "🌴",
        "description": "Large, fire-resistant pines common at lower elevations with warm, "
                       "dry conditions and well-drained soils.",
        "color": "#4aa86b",
    },
    4: {
        "name": "Cottonwood / Willow",
        "emoji": "🍃",
        "description": "Riparian species found along streams and rivers at lower elevations, "
                       "requiring abundant moisture.",
        "color": "#6abf85",
    },
    5: {
        "name": "Aspen",
        "emoji": "🍂",
        "description": "Deciduous trees that form clonal colonies, known for stunning autumn "
                       "color, found on moist slopes.",
        "color": "#f0a500",
    },
    6: {
        "name": "Douglas Fir",
        "emoji": "🌿",
        "description": "Tall conifers of the Pacific Northwest and Rocky Mountains, preferring "
                       "moderate elevations with mixed moisture.",
        "color": "#3a7d44",
    },
    7: {
        "name": "Krummholz",
        "emoji": "🏔️",
        "description": "Stunted, wind-sculpted trees at treeline, enduring the harshest alpine "
                       "conditions near rocky peaks.",
        "color": "#7a9e7e",
    },
}

# ── All 55 feature names (must match training order) ──────
FEATURE_NAMES = [
    "Id",
    "Elevation", "Aspect", "Slope",
    "Horizontal_Distance_To_Hydrology",
    "Vertical_Distance_To_Hydrology",
    "Horizontal_Distance_To_Roadways",
    "Hillshade_9am", "Hillshade_Noon", "Hillshade_3pm",
    "Horizontal_Distance_To_Fire_Points",
    "Wilderness_Area1", "Wilderness_Area2",
    "Wilderness_Area3", "Wilderness_Area4",
    *[f"Soil_Type{i}" for i in range(1, 41)],
]

# Sample inputs for each cover type (approx real-world values)
SAMPLE_INPUTS = {
    "spruce_fir": {
        "Id": 1, "Elevation": 2596, "Aspect": 51, "Slope": 3,
        "Horizontal_Distance_To_Hydrology": 258,
        "Vertical_Distance_To_Hydrology": 0,
        "Horizontal_Distance_To_Roadways": 510,
        "Hillshade_9am": 221, "Hillshade_Noon": 232, "Hillshade_3pm": 148,
        "Horizontal_Distance_To_Fire_Points": 6279,
        "Wilderness_Area1": 1, "Wilderness_Area2": 0,
        "Wilderness_Area3": 0, "Wilderness_Area4": 0,
        **{f"Soil_Type{i}": (1 if i == 29 else 0) for i in range(1, 41)},
    },
    "lodgepole_pine": {
        "Id": 2, "Elevation": 2590, "Aspect": 56, "Slope": 2,
        "Horizontal_Distance_To_Hydrology": 212,
        "Vertical_Distance_To_Hydrology": -6,
        "Horizontal_Distance_To_Roadways": 390,
        "Hillshade_9am": 220, "Hillshade_Noon": 235, "Hillshade_3pm": 151,
        "Horizontal_Distance_To_Fire_Points": 6225,
        "Wilderness_Area1": 1, "Wilderness_Area2": 0,
        "Wilderness_Area3": 0, "Wilderness_Area4": 0,
        **{f"Soil_Type{i}": (1 if i == 29 else 0) for i in range(1, 41)},
    },
}


# ── Routes ─────────────────────────────────────────────────

@app.route("/")
def index():
    """Render the main prediction page."""
    return render_template("index.html", cover_types=COVER_TYPES)


@app.route("/predict", methods=["POST"])
def predict():
    """
    Accept JSON with feature values, run model prediction,
    and return the cover type + confidence.
    """
    try:
        data = request.get_json(force=True)

        # Build ordered feature vector as a DataFrame so feature names match
        row = {name: float(data.get(name, 0)) for name in FEATURE_NAMES}
        df = pd.DataFrame([row])          # shape (1, 55)

        # Predict
        prediction = int(model.predict(df)[0])

        # Confidence (probability)
        confidence = None
        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(df)[0]
            confidence = round(float(np.max(proba)) * 100, 2)
            all_probs = {
                int(cls): round(float(p) * 100, 2)
                for cls, p in zip(model.classes_, proba)
            }
        else:
            all_probs = {}

        cover = COVER_TYPES.get(prediction, {})

        return jsonify({
            "success": True,
            "prediction": prediction,
            "name": cover.get("name", f"Type {prediction}"),
            "emoji": cover.get("emoji", "🌲"),
            "description": cover.get("description", ""),
            "color": cover.get("color", "#2d8a52"),
            "confidence": confidence,
            "all_probabilities": all_probs,
        })

    except Exception as exc:
        return jsonify({"success": False, "error": str(exc)}), 400


@app.route("/sample/<sample_name>")
def get_sample(sample_name):
    """Return a predefined sample input."""
    sample = SAMPLE_INPUTS.get(sample_name)
    if sample is None:
        return jsonify({"error": "Sample not found"}), 404
    return jsonify(sample)


@app.route("/feature-info")
def feature_info():
    """Return metadata about all features for tooltip display."""
    info = {
        "Id": {"label": "Record ID", "unit": "", "min": 1, "max": 999999,
               "tip": "Unique identifier for the record"},
        "Elevation": {"label": "Elevation", "unit": "m", "min": 1859, "max": 3858,
                      "tip": "Elevation in meters above sea level"},
        "Aspect": {"label": "Aspect", "unit": "°", "min": 0, "max": 360,
                   "tip": "Azimuth direction of slope face (0–360°)"},
        "Slope": {"label": "Slope", "unit": "°", "min": 0, "max": 66,
                  "tip": "Slope angle in degrees"},
        "Horizontal_Distance_To_Hydrology": {
            "label": "Horiz. Dist. to Water", "unit": "m", "min": 0, "max": 1397,
            "tip": "Horizontal distance to nearest water source"},
        "Vertical_Distance_To_Hydrology": {
            "label": "Vert. Dist. to Water", "unit": "m", "min": -173, "max": 601,
            "tip": "Vertical distance to nearest water (negative = below)"},
        "Horizontal_Distance_To_Roadways": {
            "label": "Dist. to Roadways", "unit": "m", "min": 0, "max": 7117,
            "tip": "Horizontal distance to nearest road"},
        "Hillshade_9am": {"label": "Hillshade 9am", "unit": "", "min": 0, "max": 254,
                          "tip": "Hillshade index at 9am (0–255)"},
        "Hillshade_Noon": {"label": "Hillshade Noon", "unit": "", "min": 0, "max": 254,
                           "tip": "Hillshade index at noon (0–255)"},
        "Hillshade_3pm": {"label": "Hillshade 3pm", "unit": "", "min": 0, "max": 254,
                          "tip": "Hillshade index at 3pm (0–255)"},
        "Horizontal_Distance_To_Fire_Points": {
            "label": "Dist. to Fire Points", "unit": "m", "min": 0, "max": 7173,
            "tip": "Horizontal distance to nearest wildfire ignition point"},
    }
    return jsonify(info)


# ── Run ────────────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, port=5000)
