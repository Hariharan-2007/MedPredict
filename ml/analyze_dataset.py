import os
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns

# Set style
sns.set_theme(style="whitegrid")
plt.rcParams['figure.figsize'] = (10, 6)

def analyze():
    # 1. Load CSV
    data_path = os.path.join('ml', 'data', 'Medical_Device_Failure_dataset.csv')
    df = pd.read_csv(data_path)
    
    report = []
    report.append("============================================================")
    report.append("MEDPREDICT DATASET ANALYSIS REPORT")
    report.append("============================================================\n")
    
    # 2. Dimensions
    num_rows, num_cols = df.shape
    report.append(f"Number of rows: {num_rows}")
    report.append(f"Number of columns: {num_cols}\n")
    
    # 3. Column names
    report.append("Column Names:")
    report.append(", ".join(df.columns) + "\n")
    
    # 4. Data types
    report.append("Data Types:")
    for col, dtype in df.dtypes.items():
        report.append(f"  {col}: {dtype}")
    report.append("")
    
    # 5. Missing values
    report.append("Missing Values:")
    missing = df.isnull().sum()
    for col, val in missing.items():
        report.append(f"  {col}: {val} missing values ({(val/num_rows)*100:.2f}%)")
    report.append("")
    
    # 6. Duplicate rows
    duplicates = df.duplicated().sum()
    report.append(f"Duplicate rows count: {duplicates}\n")
    
    # 7. Unique values for categorical columns
    categorical_cols = ['Device_Type', 'Manufacturer', 'Model', 'Country']
    report.append("Categorical Columns Unique Count & Samples:")
    for col in categorical_cols:
        uniq_vals = df[col].dropna().unique()
        report.append(f"  {col}: {len(uniq_vals)} unique values")
        report.append(f"    Samples: {list(uniq_vals[:8])}")
    report.append("")
    
    # 8. Numerical statistics
    numerical_cols = ['Age', 'Maintenance_Cost', 'Downtime', 'Maintenance_Frequency', 'Failure_Event_Count']
    report.append("Numerical Columns Statistics:")
    desc = df[numerical_cols].describe()
    report.append(desc.to_string())
    report.append("")
    
    # Check for negative values/anomalies
    report.append("Anomaly Detection (Negative values):")
    for col in numerical_cols:
        neg_count = (df[col] < 0).sum()
        report.append(f"  {col} has {neg_count} negative values.")
    report.append("")
    
    # 9. Maintenance_Class distribution
    report.append("Maintenance_Class Distribution:")
    class_counts = df['Maintenance_Class'].value_counts().sort_index()
    for cls, count in class_counts.items():
        pct = (count / num_rows) * 100
        report.append(f"  Class {cls}: {count} records ({pct:.2f}%)")
    report.append("")
    
    # 10 & 11. Balanced check
    min_class = class_counts.min()
    max_class = class_counts.max()
    imbalance_ratio = max_class / min_class
    is_balanced = imbalance_ratio < 1.5
    report.append(f"Dataset Balanced Check: Ratio of max class to min class is {imbalance_ratio:.2f}")
    report.append(f"  Is dataset balanced? {'Yes' if is_balanced else 'No (Requires stratified splits / class weighting)'}\n")
    
    # 12. Relationship between numerical features and target
    report.append("Numerical Features Grouped by Maintenance_Class (Means):")
    grouped_num = df.groupby('Maintenance_Class')[numerical_cols].mean()
    report.append(grouped_num.to_string())
    report.append("")
    
    # 13. Relationship between categorical features and target (Crosstabs)
    report.append("Categorical Features distribution across Maintenance_Class:")
    for col in ['Device_Type', 'Country']:
        crosstab = pd.crosstab(df[col], df['Maintenance_Class'], normalize='index') * 100
        report.append(f"\nPercentage of Class per {col}:")
        report.append(crosstab.to_string())
    report.append("")
    
    # 14. Inspect Maintenance_Report examples for every class
    report.append("Sample Maintenance_Report texts by Maintenance_Class:")
    for cls in sorted(df['Maintenance_Class'].unique()):
        report.append(f"\n--- Class {cls} Samples ---")
        samples = df[df['Maintenance_Class'] == cls]['Maintenance_Report'].dropna().head(3)
        for idx, text in enumerate(samples, 1):
            report.append(f"  {idx}. \"{text}\"")
    report.append("")
    
    # 15. Identify possible data leakage
    report.append("Data Leakage Analysis:")
    report.append("  1. Device_ID: Excluded from ML features as it is a unique identifier.")
    report.append("  2. Maintenance_Report: CONTAINS SEVERE DATA LEAKAGE for predictive classification. Reports contain words like")
    report.append("     'critical failure', 'quick fix', 'emergency shutdown', 'low priority fault'. These are written AFTER the event")
    report.append("     is resolved, revealing the exact maintenance outcome. It must be excluded from baseline ML features.")
    report.append("  3. Downtime: Let's inspect average downtime per class. If downtime is high for Class 3 and low for Class 1,")
    report.append("     it indicates a strong relationship. If Downtime is current-event downtime, it's a leakage. If historical, it is fine.")
    report.append("  4. Maintenance_Cost: Let's inspect cost. Negative costs exist in the dataset (anomaly) and must be cleaned.")
    report.append("     High costs are heavily correlated with Class 3.")
    
    # Write report file
    report_content = "\n".join(report)
    print(report_content)
    
    reports_dir = os.path.join('ml', 'reports')
    os.makedirs(reports_dir, exist_ok=True)
    with open(os.path.join(reports_dir, 'dataset_analysis.txt'), 'w', encoding='utf-8') as f:
        f.write(report_content)
    print(f"Report saved to {os.path.join(reports_dir, 'dataset_analysis.txt')}")
    
    # Generate Charts
    # Chart 1: class_distribution.png
    plt.figure()
    sns.countplot(x='Maintenance_Class', data=df, palette='Blues_d')
    plt.title('Maintenance Class Distribution')
    plt.xlabel('Maintenance Class')
    plt.ylabel('Count')
    plt.savefig(os.path.join(reports_dir, 'class_distribution.png'), dpi=150, bbox_inches='tight')
    plt.close()
    
    # Chart 2: failure_event_distribution.png
    plt.figure()
    sns.boxplot(x='Maintenance_Class', y='Failure_Event_Count', data=df, palette='Oranges')
    plt.title('Failure Event Count by Maintenance Class')
    plt.xlabel('Maintenance Class')
    plt.ylabel('Failure Event Count')
    plt.savefig(os.path.join(reports_dir, 'failure_event_distribution.png'), dpi=150, bbox_inches='tight')
    plt.close()
    
    # Chart 3: downtime_distribution.png
    plt.figure()
    sns.boxplot(x='Maintenance_Class', y='Downtime', data=df, palette='Greens')
    plt.title('Downtime (Hours) by Maintenance Class')
    plt.xlabel('Maintenance Class')
    plt.ylabel('Downtime')
    plt.savefig(os.path.join(reports_dir, 'downtime_distribution.png'), dpi=150, bbox_inches='tight')
    plt.close()
    
    # Chart 4: maintenance_cost_distribution.png
    # Filter negative costs for visualization
    valid_costs = df[df['Maintenance_Cost'] >= 0]
    plt.figure()
    sns.boxplot(x='Maintenance_Class', y='Maintenance_Cost', data=valid_costs, palette='Purples')
    plt.title('Maintenance Cost by Maintenance Class (Negative Values Omitted)')
    plt.xlabel('Maintenance Class')
    plt.ylabel('Maintenance Cost')
    plt.savefig(os.path.join(reports_dir, 'maintenance_cost_distribution.png'), dpi=150, bbox_inches='tight')
    plt.close()
    
    print("Charts successfully saved to ml/reports/")

if __name__ == '__main__':
    analyze()
