import pandas as pd

df = pd.read_csv("data/agmarknet_data.csv")
df = df.drop(df.columns[0], axis=1)

print(len(df));

print("after")
df_unique = df.drop_duplicates(subset=['market', 'price_date'])
print(len(df_unique))

df_unique.to_csv("data/agmarknet_data.csv", index=False)