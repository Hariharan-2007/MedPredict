# MedPredict – AI-Powered Medical Equipment Predictive Maintenance System

MedPredict is a complete working prototype of an AI-powered predictive-maintenance and decision-support system designed for hospitals and healthcare organizations. By analyzing historical medical equipment data, the system predicts a device's **Maintenance Class** and recommends preventive actions. This helps clinical engineering teams address issues before failures occur, reducing downtime and lowering overall maintenance costs.

---

## ⚠️ Important Medical & Regulatory Disclaimer
> [!WARNING]
> **MedPredict is a research and hackathon prototype intended for maintenance decision support only.**
> - It is **NOT** a medical diagnosis system and does **NOT** predict patient outcomes.
> - Predictions are generated based on historical equipment dataset distributions and do **NOT** guarantee device failure.
> - It is **NOT** clinically approved. Final maintenance decisions must be made by qualified biomedical engineering/clinical engineering personnel in accordance with manufacturer guidelines and regulatory requirements.

---

## 🏛️ Project Architecture
```
MedPredict/
│
├── ml/
│   ├── data/
│   │   ├── Medical_Device_Failure_dataset.csv  # Anonymized dataset (4,149 records)
│   │   └── user_predictions.json              # Custom prediction database
│   │
│   ├── models/
│   │   ├── medpredict_model.pkl               # Saved best ML pipeline
│   │   └── model_metadata.json                # Final model metrics and metadata
│   │
│   ├── reports/
│   │   ├── dataset_analysis.txt               # EDA analysis text report
│   │   ├── model_comparison.csv               # Accuracy comparison sheet
│   │   ├── class_distribution.png             # Visual target distribution
│   │   ├── failure_event_distribution.png     # Boxplot: failures vs target class
│   │   ├── downtime_distribution.png          # Boxplot: downtime vs target class
│   │   ├── confusion_matrix.png               # Best model evaluation
│   │   ├── roc_curve.png                      # One-Vs-Rest ROC Curves
│   │   └── feature_importance.png             # Feature importance weights
│   │
│   ├── api/
│   │   ├── main.py                            # FastAPI application server
│   │   └── schemas.py                         # Pydantic validation schemas
│   │
│   ├── analyze_dataset.py                     # Script to run dataset EDA
│   ├── train_model.py                         # Script to train & compare models
│   └── requirements.txt                       # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                            # React application logic (Dashboard, Predict, Details)
│   │   ├── index.css                          # Custom styles + Tailwind directives
│   │   └── main.jsx                           # Entrypoint
│   │
│   ├── .env                                   # API environment configuration
│   ├── index.html                             # Main HTML template (loads Inter font)
│   ├── tailwind.config.js                     # Tailwind configuration v3
│   ├── postcss.config.js                      # PostCSS parser config
│   ├── vite.config.js                         # Vite bundle settings
│   └── package.json                           # NPM dependencies
│
└── README.md                                  # Documentation (this file)
```

---

## 📊 Dataset Description
The system loads the anonymized dataset from `ml/data/Medical_Device_Failure_dataset.csv`. It contains **4,149 records** and **13 columns**:
1. `Device_ID` – Unique identifier (excluded from model features).
2. `Device_Type` – Category of device (e.g., Defibrillator, Ventilator, MRI Scanner).
3. `Purchase_Date` – Date bought (used to extract purchase year & month).
4. `Age` – Age of the device in years.
5. `Manufacturer` – Device maker.
6. `Model` – Device model.
7. `Country` – Country of deployment.
8. `Maintenance_Cost` – Cost of maintenance (cleaned: negative values clipped to 0).
9. `Downtime` – Accumulative downtime in hours.
10. `Maintenance_Frequency` – Standard service visits per year.
11. `Failure_Event_Count` – Number of historical failure events.
12. `Maintenance_Class` – **Target variable (1, 2, or 3)** representing maintenance priority.
13. `Maintenance_Report` – Unstructured technician notes (excluded from model, used in details for NLP issue extraction).

---

## 📈 Model Performance
We trained and evaluated four machine learning pipelines using an **80/20 stratified train/test split** (`random_state=42`). 

### Performance Summary (on Test Set)
| Model | Accuracy | Precision (Macro) | Recall (Macro) | F1-Score (Macro) | ROC-AUC (OVR Macro) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Gradient Boosting (Selected)** | **75.90%** | **76.05%** | **75.92%** | **75.79%** | **90.13%** |
| Random Forest | 75.54% | 75.54% | 75.54% | 75.17% | 88.45% |
| Logistic Regression | 70.72% | 70.72% | 70.72% | 70.66% | 87.04% |
| Decision Tree | 66.27% | 66.27% | 66.27% | 66.07% | 74.70% |

- **Best Model:** Gradient Boosting Classifier was selected based on its superior **F1-score (75.79%)** and **ROC-AUC (90.13%)**.
- **Important Predictive Features:** `Maintenance Cost`, `Downtime`, and `Age` carry the highest node-split relative importance in the classifier pipeline.

---

## 💻 Installation & Setup

### Prerequisites
- Python 3.10+ (Tested on Python 3.14)
- Node.js v18+ & NPM (Tested on Node v22)

### 1. Install ML & Backend Dependencies
From the project root:
```bash
python -m pip install -r ml/requirements.txt
```

### 2. Run Dataset Analysis (Optional)
Generates the EDA report text and charts:
```bash
python ml/analyze_dataset.py
```
Outputs are saved to `ml/reports/`.

### 3. Train the Model (Optional)
Compares model pipelines and saves the best-performing model to `ml/models/`:
```bash
python ml/train_model.py
```

### 4. Start the FastAPI API Server
Start the backend server on `http://localhost:8000`:
```bash
python -m uvicorn ml.api.main:app --reload --host 127.0.0.1 --port 8000
```

### 5. Install Frontend Dependencies & Start React App
Open a new terminal session. From the `frontend` directory:
```bash
cd frontend
npm install
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

---

## 🔌 API Endpoints (FastAPI)

- `GET /health` – Returns service status, model loading checks, and custom prediction counts.
- `GET /stats` – Returns total records, predictions count, and binned distribution values for the dashboard.
- `GET /equipment` – Returns filtered lists of medical devices (supports `search`, `device_type`, `maintenance_class` and `only_custom` queries).
- `GET /equipment/{device_id}` – Returns detailed info for a specific device, including NLP technician report extraction.
- `GET /model-info` – Returns training metrics metadata and paths to static evaluation charts.
- `GET /reports/{filename}` – Serves generated PNG evaluation plots directly.
- `POST /predict` – Predicts the Maintenance Class of a device.
  - **Request Body:**
    ```json
    {
      "device_type": "Ventilator",
      "age": 7,
      "manufacturer": "MedEquip",
      "model": "Model-650",
      "country": "Germany",
      "maintenance_cost": 5000,
      "downtime": 120,
      "maintenance_frequency": 4,
      "failure_event_count": 6
    }
    ```
  - **Response Body:**
    ```json
    {
      "predicted_class": 3,
      "confidence": 0.824,
      "class_probabilities": {
        "1": 0.043,
        "2": 0.133,
        "3": 0.824
      },
      "important_factors": {
        "Age": "High",
        "Downtime": "High",
        "Failure Event Count": "High",
        "Maintenance Cost": "Medium",
        "Maintenance Frequency": "High"
      },
      "recommendations": [
        "Schedule immediate preventive inspection.",
        "Review recent maintenance history for recurring faults.",
        "Check frequently failing components (battery, sensors, power supply).",
        "Verify spare parts availability (e.g., replacement kits, backup batteries).",
        "Re-evaluate the device's overall maintenance frequency."
      ],
      "disclaimer": "Prototype recommendation — final maintenance decisions must be made by qualified biomedical/clinical engineering personnel."
    }
    ```

---

## 🏆 Hackathon Demo Walkthrough Flow

Follow this structured flow to demonstrate the MedPredict prototype during your pitch:

### STEP 1: The Dashboard Overview
1. Open the app at `http://localhost:5173`.
2. Present the **Dashboard**: Highlight the total of **4,149 loaded assets** and explain that they are distributed equally across classes 1, 2, and 3 (balanced dataset).
3. Walk through the custom SVG distribution charts illustrating device type frequencies and maintenance categories.

### STEP 2: Make a Prediction
1. Click **Predict Equipment** in the sidebar.
2. Enter the following example device details:
   - **Device Type:** Ventilator
   - **Age:** 7 Years
   - **Manufacturer:** BioMed Corp
   - **Model:** V-200
   - **Country:** Germany
   - **Maintenance Cost:** 5000
   - **Downtime:** 120 Hours
   - **Maintenance Frequency:** 4
   - **Failure Event Count:** 6
3. Click **PREDICT MAINTENANCE CLASS**.

### STEP 3: Explain the Prediction & Recommendations
1. Show the result panel: Labeled **CLASS 3** with the model's confidence rating.
2. Present the **Important Predictive Factors** section: Shows that `Age` (High), `Downtime` (High), and `Failure Event Count` (High) are key indicators.
3. Show the **Recommended Preventive Actions** rule-based output (e.g. schedule inspection, review battery, verify spares).
4. Read the displayed Biomedical engineering disclaimer.

### STEP 4: Persisted Log Integration
1. Go back to the **Dashboard** or **Equipment Inventory** page.
2. Point out that the ventilator you just predicted has been dynamically added to the inventory under a custom prediction ID (e.g. `MD-PRED-1000`) and the dashboard counts have updated!
3. Click **View Details** next to the predicted ventilator.
4. Show the **NLP Issues Detected** section: Show that the NLP module scanned the report note and extracted issues like `Battery Wear/Replacement` or `Thermal Overheating`.

### STEP 5: Pitch the Model Performance
1. Click **Model Performance** in the sidebar.
2. Walk through the metric summaries. Explain that Gradient Boosting achieved a robust **90.1% ROC-AUC** score.
3. Show the actual Confusion Matrix, ROC Curves, and Feature Importance chart served directly from the backend directory.
