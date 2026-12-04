import os
import json
import pandas as pd
import numpy as np
import joblib
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

from ml.api.schemas import PredictRequest, PredictResponse, EquipmentDetail, DashboardStats

app = FastAPI(
    title="MedPredict API",
    description="AI-Powered Medical Equipment Predictive Maintenance System Backend",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify the React origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables
model = None
metadata = {}
devices_df = pd.DataFrame()
user_predictions = []
user_predictions_file = os.path.join('ml', 'data', 'user_predictions.json')

# Helper to run basic NLP issue extraction
def extract_nlp_issues(report_text: str) -> List[str]:
    if not isinstance(report_text, str) or not report_text.strip():
        return []
    
    report_text_lower = report_text.lower()
    issues = []
    
    # NLP Keyword mapping rules
    keyword_map = {
        'battery': 'Battery Wear/Replacement',
        'overheating': 'Thermal Overheating',
        'voltage': 'Voltage Fluctuation/Power Issue',
        'circuit': 'Circuit Board Fault',
        'sensor': 'Sensor Misalignment/Error',
        'calibration': 'Calibration Out-of-Bounds',
        'delay': 'Operational Delay',
        'lag': 'System Data Lag',
        'software': 'Software Crash/Bug',
        'crash': 'System Crash',
        'firmware': 'Firmware Corrupted/Needs Update',
        'driver': 'Device Driver Fault',
        'pressure': 'Pressure System Error',
        'motor': 'Mechanical Motor Wear',
        'replacement': 'Component Replacement Needed',
        'upgrade': 'Component Upgrade'
    }
    
    for kw, label in keyword_map.items():
        if kw in report_text_lower:
            issues.append(label)
            
    # Add a fallback if nothing detected
    if not issues:
        issues.append("Routine Maintenance Check Required")
        
    return issues

# Load model and data on startup
@app.on_event("startup")
def startup_event():
    global model, metadata, devices_df, user_predictions
    
    # 1. Load model pipeline
    model_path = os.path.join('ml', 'models', 'medpredict_model.pkl')
    metadata_path = os.path.join('ml', 'models', 'model_metadata.json')
    
    if os.path.exists(model_path):
        try:
            model = joblib.load(model_path)
            print(f"Model loaded successfully from {model_path}")
        except Exception as e:
            print(f"Error loading model: {str(e)}")
            model = None
    else:
        print(f"Model file not found at {model_path}")
        model = None
        
    # 2. Load model metadata
    if os.path.exists(metadata_path):
        try:
            with open(metadata_path, 'r') as f:
                metadata = json.load(f)
            print("Model metadata loaded successfully")
        except Exception as e:
            print(f"Error loading metadata: {str(e)}")
            metadata = {}
            
    # 3. Load dataset CSV
    csv_path = os.path.join('ml', 'data', 'Medical_Device_Failure_dataset.csv')
    if os.path.exists(csv_path):
        try:
            devices_df = pd.read_csv(csv_path)
            # Data Cleaning: Clip negative maintenance costs to 0
            devices_df['Maintenance_Cost'] = devices_df['Maintenance_Cost'].clip(lower=0)
            print(f"Dataset loaded successfully. Shape: {devices_df.shape}")
        except Exception as e:
            print(f"Error loading CSV: {str(e)}")
            devices_df = pd.DataFrame()
    else:
        print(f"Dataset CSV file not found at {csv_path}")
        devices_df = pd.DataFrame()
        
    # 4. Load prior user predictions if files exist
    if os.path.exists(user_predictions_file):
        try:
            with open(user_predictions_file, 'r') as f:
                user_predictions = json.load(f)
            print(f"Loaded {len(user_predictions)} custom user predictions.")
        except Exception as e:
            print(f"Error loading user predictions: {str(e)}")
            user_predictions = []

# Health check
@app.get("/health")
def health_check():
    return {
        "status": "UP",
        "model_loaded": model is not None,
        "dataset_rows": len(devices_df),
        "total_custom_predictions": len(user_predictions)
    }

# Predict maintenance class
@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest):
    global model, user_predictions
    
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Machine learning model is currently unavailable on the backend. Please ensure the training script has run."
        )
        
    try:
        print(f"FastAPI RECEIVED PREDICT REQUEST: {request.model_dump()}")
        # Check date or extract
        if request.purchase_date:
            try:
                dt = pd.to_datetime(request.purchase_date)
                purchase_year = dt.year
                purchase_month = dt.month
            except:
                # Fallback to estimation if date parsing fails
                purchase_year = datetime.now().year - int(request.age)
                purchase_month = 1
        else:
            purchase_year = datetime.now().year - int(request.age)
            purchase_month = 1

        # Build feature DataFrame matching model training column order
        input_data = pd.DataFrame([{
            'Age': request.age,
            'Maintenance_Cost': request.maintenance_cost,
            'Downtime': request.downtime,
            'Maintenance_Frequency': request.maintenance_frequency,
            'Failure_Event_Count': request.failure_event_count,
            'Purchase_Year': purchase_year,
            'Purchase_Month': purchase_month,
            'Device_Type': request.device_type,
            'Manufacturer': request.manufacturer,
            'Model': request.model,
            'Country': request.country
        }])
        
        # Predict class and probabilities
        pred_class = int(model.predict(input_data)[0])
        probabilities = model.predict_proba(input_data)[0]
        
        # Map class probabilities
        class_probs = {
            "1": float(probabilities[0]),
            "2": float(probabilities[1]),
            "3": float(probabilities[2])
        }
        confidence = class_probs[str(pred_class)]
        
        # Explanation layer
        important_factors = {}
        important_factors["Age"] = "High" if request.age > 9 else ("Medium" if request.age > 5 else "Low")
        important_factors["Downtime"] = "High" if request.downtime > 15 else ("Medium" if request.downtime > 7 else "Low")
        important_factors["Failure Event Count"] = "High" if request.failure_event_count > 3 else ("Medium" if request.failure_event_count > 1 else "Low")
        important_factors["Maintenance Cost"] = "High" if request.maintenance_cost > 12000 else ("Medium" if request.maintenance_cost > 5000 else "Low")
        important_factors["Maintenance Frequency"] = "High" if request.maintenance_frequency > 3 else ("Medium" if request.maintenance_frequency > 1 else "Low")
        
        # Recommendation layer
        recommendations = []
        if pred_class == 3:
            recommendations = [
                "Schedule immediate preventive inspection.",
                "Review recent maintenance history for recurring faults.",
                "Check frequently failing components (battery, sensors, power supply).",
                "Verify spare parts availability (e.g., replacement kits, backup batteries).",
                "Re-evaluate the device's overall maintenance frequency."
            ]
        elif pred_class == 2:
            recommendations = [
                "Schedule standard preventive maintenance inspection within 30 days.",
                "Monitor equipment condition and performance metrics closely.",
                "Review technician notes from the last service cycle.",
                "Ensure software/firmware is up-to-date."
            ]
        else:
            recommendations = [
                "Continue with routine scheduled preventive maintenance.",
                "Maintain standard monitoring and inspection schedule.",
                "No immediate corrective action required."
            ]
            
        disclaimer = "Prototype recommendation — final maintenance decisions must be made by qualified biomedical/clinical engineering personnel."
        
        # Save custom prediction in memory and local JSON for dashboard
        custom_id = f"MD-PRED-{1000 + len(user_predictions)}"
        new_record = {
            "Device_ID": custom_id,
            "Device_Type": request.device_type,
            "Purchase_Date": request.purchase_date if request.purchase_date else f"{purchase_year}-01-01",
            "Age": int(request.age),
            "Manufacturer": request.manufacturer,
            "Model": request.model,
            "Country": request.country,
            "Maintenance_Cost": float(request.maintenance_cost),
            "Downtime": float(request.downtime),
            "Maintenance_Frequency": int(request.maintenance_frequency),
            "Failure_Event_Count": int(request.failure_event_count),
            "Maintenance_Class": pred_class,
            "Maintenance_Report": f"User Prediction. System generated on {datetime.now().strftime('%Y-%m-%d')}. Important factors: Age={important_factors['Age']}, Downtime={important_factors['Downtime']}.",
            "is_custom_prediction": True
        }
        
        user_predictions.append(new_record)
        with open(user_predictions_file, 'w') as f:
            json.dump(user_predictions, f, indent=4)
            
        return PredictResponse(
            predicted_class=pred_class,
            confidence=confidence,
            class_probabilities=class_probs,
            important_factors=important_factors,
            recommendations=recommendations,
            disclaimer=disclaimer
        )
        
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Inference prediction error: {str(e)}")

# Get dashboard stats
@app.get("/stats", response_model=DashboardStats)
def get_stats():
    global devices_df, user_predictions
    
    if devices_df.empty:
        return DashboardStats(
            total_equipment=0,
            total_predictions=0,
            class_1_count=0,
            class_2_count=0,
            class_3_count=0,
            pred_class_1_count=0,
            pred_class_2_count=0,
            pred_class_3_count=0,
            class_distribution={},
            device_type_distribution={},
            failure_event_distribution={},
            maintenance_cost_range_distribution={}
        )
        
    total_eq = len(devices_df)
    total_preds = len(user_predictions)
    
    # Calculate historical class distribution
    class_counts = devices_df['Maintenance_Class'].value_counts()
    class_dist = {str(k): int(v) for k, v in class_counts.items()}
    
    class_1 = class_dist.get("1", 0)
    class_2 = class_dist.get("2", 0)
    class_3 = class_dist.get("3", 0)
    
    # Calculate prediction class counts
    pred_1 = 0
    pred_2 = 0
    pred_3 = 0
    for p in user_predictions:
        cls_str = str(p.get("Maintenance_Class"))
        if cls_str == "1":
            pred_1 += 1
        elif cls_str == "2":
            pred_2 += 1
        elif cls_str == "3":
            pred_3 += 1
            
    # Calculate historical device type distribution
    dt_counts = devices_df['Device_Type'].value_counts().head(10)
    dt_dist = {str(k): int(v) for k, v in dt_counts.items()}
    
    # Calculate historical failure event count distribution
    fe_counts = devices_df['Failure_Event_Count'].value_counts()
    fe_dist = {str(k): int(v) for k, v in fe_counts.items()}
    
    # Calculate historical maintenance cost range distribution
    cost_bins = [0, 2000, 5000, 10000, 15000, float('inf')]
    cost_labels = ["0-2k", "2k-5k", "5k-10k", "10k-15k", "15k+"]
    costs_binned = pd.cut(devices_df['Maintenance_Cost'], bins=cost_bins, labels=cost_labels).value_counts()
    cost_dist = {str(k): int(v) for k, v in costs_binned.items()}
    
    return DashboardStats(
        total_equipment=total_eq,
        total_predictions=total_preds,
        class_1_count=class_1,
        class_2_count=class_2,
        class_3_count=class_3,
        pred_class_1_count=pred_1,
        pred_class_2_count=pred_2,
        pred_class_3_count=pred_3,
        class_distribution=class_dist,
        device_type_distribution=dt_dist,
        failure_event_distribution=fe_dist,
        maintenance_cost_range_distribution=cost_dist
    )

# Get equipment lists with filters
@app.get("/equipment", response_model=List[EquipmentDetail])
def get_equipment(
    search: Optional[str] = Query(None),
    device_type: Optional[str] = Query(None),
    maintenance_class: Optional[int] = Query(None),
    only_custom: bool = Query(False)
):
    global devices_df, user_predictions
    
    # Merge data
    all_devices = []
    
    # Add CSV data
    if not devices_df.empty and not only_custom:
        for _, row in devices_df.iterrows():
            item = row.to_dict()
            item['is_custom_prediction'] = False
            all_devices.append(item)
            
    # Add Custom user predictions
    for row in user_predictions:
        item = dict(row)
        item['is_custom_prediction'] = True
        all_devices.append(item)
        
    # Apply filters
    filtered_devices = all_devices
    
    if search:
        search_lower = search.lower()
        filtered_devices = [
            d for d in filtered_devices 
            if search_lower in d['Device_ID'].lower() 
            or search_lower in d['Device_Type'].lower() 
            or search_lower in d['Manufacturer'].lower()
            or search_lower in d['Model'].lower()
        ]
        
    if device_type:
        filtered_devices = [d for d in filtered_devices if d['Device_Type'] == device_type]
        
    if maintenance_class is not None:
        filtered_devices = [d for d in filtered_devices if d['Maintenance_Class'] == maintenance_class]
        
    # Apply a max limit to prevent huge payload sizes in React
    # Return top 200 matches or all custom predictions first
    customs = [d for d in filtered_devices if d['is_custom_prediction']]
    non_customs = [d for d in filtered_devices if not d['is_custom_prediction']]
    
    # Slice non-customs to max 100 to make page rendering fast, putting custom predictions on top!
    results = customs + non_customs[:150]
    
    # Run NLP issue extraction on each record
    for r in results:
        r['detected_issues'] = extract_nlp_issues(r.get('Maintenance_Report', ''))
        
    return results

# Get single equipment detail
@app.get("/equipment/{device_id}", response_model=EquipmentDetail)
def get_equipment_detail(device_id: str):
    global devices_df, user_predictions
    
    # Search in custom predictions
    for pred in user_predictions:
        if pred['Device_ID'] == device_id:
            detail = dict(pred)
            detail['is_custom_prediction'] = True
            detail['detected_issues'] = extract_nlp_issues(detail.get('Maintenance_Report', ''))
            return detail
            
    # Search in CSV dataset
    if not devices_df.empty:
        match = devices_df[devices_df['Device_ID'] == device_id]
        if not match.empty:
            detail = match.iloc[0].to_dict()
            detail['is_custom_prediction'] = False
            detail['detected_issues'] = extract_nlp_issues(detail.get('Maintenance_Report', ''))
            return detail
            
    raise HTTPException(status_code=404, detail=f"Medical Device with ID {device_id} not found.")

# Get model metadata and image urls
@app.get("/model-info")
def get_model_info():
    global metadata
    return {
        "metadata": metadata,
        "model_loaded": model is not None,
        "reports_available": {
            "confusion_matrix": "/reports/confusion_matrix.png",
            "roc_curve": "/reports/roc_curve.png",
            "model_comparison": "/reports/model_comparison.png",
            "feature_importance": "/reports/feature_importance.png"
        }
    }

# Endpoint to serve generated charts safely
@app.get("/reports/{filename}")
def get_report_image(filename: str):
    file_path = os.path.join("ml", "reports", filename)
    if os.path.exists(file_path):
        return FileResponse(file_path)
    raise HTTPException(status_code=404, detail="Chart image not found")
