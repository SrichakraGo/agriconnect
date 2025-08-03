import pandas as pd
from datetime import datetime, timedelta
from joblib import dump, load
import os
import requests


# Assuming df is your DataFrame and 'market' is one of its columns

locations = [
    "Devarkonda(Mallepalli)", "Devarakonda", "Devarkonda(Dindi)", "Huzzurabad",
    "Suryapeta", "Tirumalagiri", "Kodad", "Huzumnagar(Garidepally)", "Gangadhara",
    "Huzurnagar(Matampally)", "Wyra", "Huzurnagar", "Neredcherla", "Kallur",
    "Dammapet", "Burgampadu", "Bhongir", "Dharmaram", "Thungathurthy", "Bhadrachalam",
    "Manakodur", "Alampur", "Vemulawada", "Charla", "Kothagudem", "Gadwal(Lezza)",
    "Manthani", "Jagtial", "Narayanpet", "Devarakadra"
]




def create_smart_lags(df):
    # Sort by date first
    df = df.sort_values(['district', 'market', 'variety', 'grade', 'price_date'])

    # Group by market-product combination
    grouped = df.groupby(['district', 'market', 'variety', 'grade'])

    # Calculate smart lags
    for lag in [1, 2, 3, 7]:  # 1-day, 2-day, etc. lags
        df[f'max_price_lag_{lag}'] = grouped['max_price'].shift(lag)
        df[f'min_price_lag_{lag}'] = grouped['min_price'].shift(lag)
        df[f'modal_price_lag_{lag}'] = grouped['modal_price'].shift(lag)

    return df

def calculate_rolling_features(df):
    """Calculate rolling features for the updated dataset"""
    window_sizes = [3]  # 3-day, 1-week, 2-week windows
    for window in window_sizes:
        df[f'max_price_rolling_mean_{window}'] = df.groupby(['district', 'market', 'variety', 'grade'])['max_price'].transform(lambda x: x.rolling(window).mean())
        df[f'max_price_rolling_std_{window}'] = df.groupby(['district', 'market', 'variety', 'grade'])['max_price'].transform(lambda x: x.rolling(window).std())
        df[f'min_price_rolling_mean_{window}'] = df.groupby(['district', 'market', 'variety', 'grade'])['min_price'].transform(lambda x: x.rolling(window).mean())
        df[f'min_price_rolling_std_{window}'] = df.groupby(['district', 'market', 'variety', 'grade'])['min_price'].transform(lambda x: x.rolling(window).std())
        df[f'modal_price_rolling_mean_{window}'] = df.groupby(['district', 'market', 'variety', 'grade'])['modal_price'].transform(lambda x: x.rolling(window).mean())
        df[f'modal_price_rolling_std_{window}'] = df.groupby(['district', 'market', 'variety', 'grade'])['modal_price'].transform(lambda x: x.rolling(window).std())
    
    return df.dropna()


def update_model_with_csv_data():
    """Daily update workflow using CSV files"""
    
    # 1. Load today's new data
    response = requests.get("http://127.0.0.1:8000/scrape")
    data = []
    if response.status_code == 200:
        data = response.json()
    else:
        print("Error:", response.status_code)


    today_data = pd.DataFrame(data)
    today_data['price_date'] = pd.to_datetime(today_data['price_date'])
    today_data = today_data[today_data["market"].isin(locations)]

    historical_data = pd.read_csv('data/historical_data.csv')
    historical_data['price_date'] = pd.to_datetime(historical_data['price_date'])

    updated_data = pd.concat([historical_data, today_data])
    

    updated_data['price_date'] = pd.to_datetime(updated_data['price_date'])
    updated_data['day_of_week'] = updated_data['price_date'].dt.dayofweek
    updated_data['day_of_month'] = updated_data['price_date'].dt.day
    updated_data['month'] = updated_data['price_date'].dt.month
    updated_data['year'] = updated_data['price_date'].dt.year

    updated_data = create_smart_lags(updated_data)  # Your existing function
    updated_data = calculate_rolling_features(updated_data)
        
    model = load('models/current_model.joblib')

    features = ['district', 'market', 'variety', 'grade', 'day_of_week', 'day_of_month', 'month', 'year'] + \
           [col for col in updated_data.columns if 'lag_' in col or 'rolling_' in col]
    targets = ['max_price', 'min_price', 'modal_price']

    # 5. Update model
    if hasattr(model.named_steps['regressor'].estimator, 'partial_fit'):
        # Online learning update
        X_new = today_data[features]
        y_new = today_data[targets]
        model.named_steps['regressor'].partial_fit(
            model.named_steps['preprocessor'].transform(X_new),
            y_new
        )
    else:
        # Full retrain with updated data
        model.fit(updated_data[features], updated_data[targets])
    
    # 6. Save updated artifacts
    updated_data.drop(columns=["day_of_week", "day_of_month", "month", "year"], inplace=True)


    # updated_data.to_csv('data/historical_data.csv', index=False)
    dump(model, 'models/current_model.joblib')
    
    # 7. Archive today's model version
    dump(model, f'models/model_versions/model_{datetime.now().date()}.joblib')
    
    return model, updated_data

model, data = update_model_with_csv_data()

print(model.named_steps)
preprocessor = model.named_steps['preprocessor']
feature_names = preprocessor.get_feature_names_out()
print(feature_names)
