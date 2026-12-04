import os
import json
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
from datetime import datetime

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder, label_binarize
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, roc_curve, auc
)

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier

# Set seaborn theme
sns.set_theme(style="whitegrid")

def train_and_evaluate():
    # 1. Load dataset
    data_path = os.path.join('ml', 'data', 'Medical_Device_Failure_dataset.csv')
    df = pd.read_csv(data_path)
    
    # 2. Clean dataset
    # Clip negative maintenance costs to 0
    df['Maintenance_Cost'] = df['Maintenance_Cost'].clip(lower=0)
    
    # Convert dates and extract year/month
    df['Purchase_Date'] = pd.to_datetime(df['Purchase_Date'])
    df['Purchase_Year'] = df['Purchase_Date'].dt.year
    df['Purchase_Month'] = df['Purchase_Date'].dt.month
    
    # 3. Separate X and y
    # Defined features
    num_features = ['Age', 'Maintenance_Cost', 'Downtime', 'Maintenance_Frequency', 'Failure_Event_Count', 'Purchase_Year', 'Purchase_Month']
    cat_features = ['Device_Type', 'Manufacturer', 'Model', 'Country']
    features = num_features + cat_features
    
    X = df[features]
    y = df['Maintenance_Class']
    
    # 4. Train/test split
    # 80% training, 20% testing, stratified split, random_state=42
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )
    
    # 5. Build preprocessing pipeline
    preprocessor = ColumnTransformer(
        transformers=[
            ('num', StandardScaler(), num_features),
            ('cat', OneHotEncoder(handle_unknown='ignore'), cat_features)
        ]
    )
    
    # 6. Models to compare
    models = {
        'Logistic Regression': LogisticRegression(max_iter=1000, random_state=42),
        'Decision Tree': DecisionTreeClassifier(random_state=42),
        'Random Forest': RandomForestClassifier(n_estimators=100, random_state=42),
        'Gradient Boosting': GradientBoostingClassifier(random_state=42)
    }
    
    results = []
    trained_pipelines = {}
    
    # Target classes: [1, 2, 3]
    classes = [1, 2, 3]
    y_test_bin = label_binarize(y_test, classes=classes)
    
    print("Training and evaluating models...")
    for name, model in models.items():
        pipeline = Pipeline(steps=[
            ('preprocessor', preprocessor),
            ('classifier', model)
        ])
        
        # Train model
        pipeline.fit(X_train, y_train)
        trained_pipelines[name] = pipeline
        
        # Predict
        y_pred = pipeline.predict(X_test)
        y_probs = pipeline.predict_proba(X_test)
        
        # Metrics
        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred, average='macro')
        rec = recall_score(y_test, y_pred, average='macro')
        f1 = f1_score(y_test, y_pred, average='macro')
        
        # Multiclass ROC-AUC (One-vs-Rest)
        roc_auc = roc_auc_score(y_test_bin, y_probs, multi_class='ovr', average='macro')
        
        results.append({
            'Model': name,
            'Accuracy': acc,
            'Precision': prec,
            'Recall': rec,
            'F1': f1,
            'AUC': roc_auc
        })
        
        print(f"  {name} -> Accuracy: {acc:.4f}, F1: {f1:.4f}, AUC: {roc_auc:.4f}")
        
    # Create results dataframe
    results_df = pd.DataFrame(results)
    
    # Save comparison report
    reports_dir = os.path.join('ml', 'reports')
    os.makedirs(reports_dir, exist_ok=True)
    results_df.to_csv(os.path.join(reports_dir, 'model_comparison.csv'), index=False)
    
    # Select best model based on F1 score primarily
    best_row = results_df.sort_values(by=['F1', 'AUC', 'Accuracy'], ascending=False).iloc[0]
    best_model_name = best_row['Model']
    print(f"\nBest Model Selected: {best_model_name}")
    
    best_pipeline = trained_pipelines[best_model_name]
    
    # Save the final model
    models_dir = os.path.join('ml', 'models')
    os.makedirs(models_dir, exist_ok=True)
    model_save_path = os.path.join(models_dir, 'medpredict_model.pkl')
    joblib.dump(best_pipeline, model_save_path)
    print(f"Best model saved to {model_save_path}")
    
    # Save metadata
    metadata = {
        'model_name': best_model_name,
        'features_used': features,
        'target_column': 'Maintenance_Class',
        'training_date': datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        'test_size': 0.20,
        'accuracy': float(best_row['Accuracy']),
        'precision': float(best_row['Precision']),
        'recall': float(best_row['Recall']),
        'f1_score': float(best_row['F1']),
        'auc_score': float(best_row['AUC']),
        'classes': [str(c) for c in classes]
    }
    
    with open(os.path.join(models_dir, 'model_metadata.json'), 'w') as f:
        json.dump(metadata, f, indent=4)
    print("Model metadata saved to model_metadata.json")
    
    # Generate Charts
    
    # Chart 1: Model Comparison Bar Chart
    plt.figure(figsize=(10, 6))
    comparison_melted = results_df.melt(id_vars='Model', value_vars=['Accuracy', 'Precision', 'Recall', 'F1', 'AUC'], 
                                        var_name='Metric', value_name='Value')
    sns.barplot(x='Model', y='Value', hue='Metric', data=comparison_melted, palette='muted')
    plt.title('Machine Learning Model Comparison')
    plt.ylim(0, 1.05)
    plt.ylabel('Score')
    plt.savefig(os.path.join(reports_dir, 'model_comparison.png'), dpi=150, bbox_inches='tight')
    plt.close()
    
    # Generate Predictions for Best Model metrics
    y_pred_best = best_pipeline.predict(X_test)
    y_probs_best = best_pipeline.predict_proba(X_test)
    
    # Chart 2: Confusion Matrix
    cm = confusion_matrix(y_test, y_pred_best)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', xticklabels=classes, yticklabels=classes)
    plt.title(f'Confusion Matrix - {best_model_name}')
    plt.ylabel('True Class')
    plt.xlabel('Predicted Class')
    plt.savefig(os.path.join(reports_dir, 'confusion_matrix.png'), dpi=150, bbox_inches='tight')
    plt.close()
    
    # Chart 3: ROC Curve (One-vs-Rest per class for best model)
    plt.figure(figsize=(8, 6))
    for i, cls in enumerate(classes):
        fpr, tpr, _ = roc_curve(y_test_bin[:, i], y_probs_best[:, i])
        roc_auc_val = auc(fpr, tpr)
        plt.plot(fpr, tpr, lw=2, label=f'Class {cls} (AUC = {roc_auc_val:.2f})')
        
    plt.plot([0, 1], [0, 1], color='navy', lw=2, linestyle='--')
    plt.xlim([0.0, 1.0])
    plt.ylim([0.0, 1.05])
    plt.xlabel('False Positive Rate')
    plt.ylabel('True Positive Rate')
    plt.title(f'Receiver Operating Characteristic (ROC) - {best_model_name}')
    plt.legend(loc="lower right")
    plt.savefig(os.path.join(reports_dir, 'roc_curve.png'), dpi=150, bbox_inches='tight')
    plt.close()
    
    # Chart 4: Feature Importance
    # Check if classifier has feature_importances_
    classifier = best_pipeline.named_steps['classifier']
    preprocessor_transformer = best_pipeline.named_steps['preprocessor']
    
    # Retrieve feature names from ColumnTransformer
    # Categorical encoder feature names
    cat_encoder = preprocessor_transformer.named_transformers_['cat']
    cat_feature_names = cat_encoder.get_feature_names_out(cat_features)
    all_feature_names = list(num_features) + list(cat_feature_names)
    
    if hasattr(classifier, 'feature_importances_'):
        importances = classifier.feature_importances_
        feat_imp = pd.Series(importances, index=all_feature_names).sort_values(ascending=False).head(10)
        
        plt.figure(figsize=(10, 6))
        sns.barplot(x=feat_imp.values, y=feat_imp.index, palette='viridis')
        plt.title('Top 10 Important Predictive Features')
        plt.xlabel('Relative Importance')
        plt.ylabel('Features')
        plt.savefig(os.path.join(reports_dir, 'feature_importance.png'), dpi=150, bbox_inches='tight')
        plt.close()
        print("Feature importance chart successfully saved.")
    else:
        # Fallback for models without feature_importances_ (e.g. Logistic Regression coefficients)
        if hasattr(classifier, 'coef_'):
            # Multi-class coefficients: take mean of absolute coefficients across classes
            coef_mean = np.mean(np.abs(classifier.coef_), axis=0)
            feat_imp = pd.Series(coef_mean, index=all_feature_names).sort_values(ascending=False).head(10)
            
            plt.figure(figsize=(10, 6))
            sns.barplot(x=feat_imp.values, y=feat_imp.index, palette='viridis')
            plt.title('Top 10 Important Predictive Features (Mean Absolute Coefficients)')
            plt.xlabel('Relative Coefficient Magnitude')
            plt.ylabel('Features')
            plt.savefig(os.path.join(reports_dir, 'feature_importance.png'), dpi=150, bbox_inches='tight')
            plt.close()
            print("Feature coefficient importance chart successfully saved.")
            
    print("Model training execution and artifact generation complete.")

if __name__ == '__main__':
    train_and_evaluate()
