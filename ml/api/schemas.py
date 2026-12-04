from pydantic import BaseModel, Field
from typing import Dict, List, Optional

class PredictRequest(BaseModel):
    device_type: str = Field(..., min_length=1, description="Type of medical device (e.g. Ventilator, Defibrillator)")
    age: float = Field(..., ge=0, description="Age of the device in years")
    manufacturer: str = Field(..., min_length=1, description="Manufacturer name")
    model: str = Field(..., min_length=1, description="Model name")
    country: str = Field(..., min_length=1, description="Country of use")
    maintenance_cost: float = Field(..., ge=0, description="Maintenance cost in USD")
    downtime: float = Field(..., ge=0, description="Downtime in hours")
    maintenance_frequency: int = Field(..., ge=0, description="Number of maintenance visits per year")
    failure_event_count: int = Field(..., ge=0, description="Number of historical failure events")
    purchase_date: Optional[str] = Field(None, description="Optional purchase date in YYYY-MM-DD format")

class PredictResponse(BaseModel):
    predicted_class: int
    confidence: float
    class_probabilities: Dict[str, float]
    important_factors: Dict[str, str]
    recommendations: List[str]
    disclaimer: str

class EquipmentDetail(BaseModel):
    Device_ID: str
    Device_Type: str
    Purchase_Date: str
    Age: int
    Manufacturer: str
    Model: str
    Country: str
    Maintenance_Cost: float
    Downtime: float
    Maintenance_Frequency: int
    Failure_Event_Count: int
    Maintenance_Class: int
    Maintenance_Report: str
    detected_issues: Optional[List[str]] = None
    is_custom_prediction: bool = False

class DashboardStats(BaseModel):
    total_equipment: int
    total_predictions: int
    class_1_count: int
    class_2_count: int
    class_3_count: int
    pred_class_1_count: int
    pred_class_2_count: int
    pred_class_3_count: int
    class_distribution: Dict[str, int]
    device_type_distribution: Dict[str, int]
    failure_event_distribution: Dict[str, int]
    maintenance_cost_range_distribution: Dict[str, int]
