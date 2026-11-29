import pandas as pd
import kagglehub
import os

def is_directory_empty(path):
    # Returns True if the directory is empty, False otherwise
    with os.scandir(path) as it:
        return not any(it)
      
files_path = "./files"
force_download = False # Set to True if you want to force the download of the dataset even if it already exists
print("Iniciando script...")

if(not os.path.exists(files_path)):
  os.makedirs(files_path)

if os.path.exists(files_path) and os.path.isdir(files_path):
    if is_directory_empty(files_path) or force_download:
        path = kagglehub.dataset_download(
          "bhushandivekar/video-game-sales-and-industry-data-1980-2024",
          output_dir=files_path,
          force_download=force_download
        )

        print("Path to dataset files:", path)
    else:
        print("Dataset files already exist in the directory. Skipping download.")
 
# Read the raw dataset CSV
df_raw = pd.read_csv('./files/Video Games Sales (1980-2024) - Raw.csv')

rows, cols = df_raw.shape
print(f"Number of rows: {rows}, Number of columns: {cols}")

print("DataFrame description:")
print(df_raw.describe())

print("Missing values per column:")
print(df_raw.isna().sum())

# Quantity of games without registered sales
print("No total_sales:", df_raw['total_sales'].isnull().sum())

# Quantity of games without a release date
print("No release_date:", df_raw['release_date'].isnull().sum())

# Quantity of games without a registered developer
print("No developer:", df_raw['developer'].isnull().sum())

# ---------- PRE-PROCESSING ----------

# The chosen datased already has a cleaned version available.
# The goal of the below section (pre-processing) is to understand 
# what kind of data cleaning was used.

# With the next lines of code we can achieve almost the same result as the cleaned dataset, 
# but we want to still have the sales per region columns that the original cleaned dataset removed. 

# Quantity remaining after removing nulls from these two columns
df_filtered = df_raw.dropna(subset=['total_sales', 'release_date']).copy()

print("Remaining rows after filtering sales and dates:", len(df_filtered))

# Preenchimento de valores ausentes
df_filtered['developer'] = df_filtered['developer'].fillna('Unknown')
df_filtered['publisher'] = df_filtered['publisher'].fillna('Unknown').str.strip()
df_filtered['console'] = df_filtered['console'].fillna('Unknown').str.strip()

regional_cols = ['na_sales', 'jp_sales', 'pal_sales', 'other_sales']
df_filtered[regional_cols] = df_filtered[regional_cols].fillna(0)

# Mapeamento para unificar variações de publishers
publisher_map = {
    # Electronic Arts
    'EA Sports': 'Electronic Arts',
    'EA Sports BIG': 'Electronic Arts',
    'EA Games': 'Electronic Arts',
    'Electronic Arts Victor': 'Electronic Arts',

    # Sony
    'Sony Computer Entertainment': 'Sony Interactive Entertainment',
    'Sony Computer Entertainment America': 'Sony Interactive Entertainment',
    'Sony Computer Entertainment Europe': 'Sony Interactive Entertainment',
    'Sony Online Entertainment': 'Sony Interactive Entertainment',

    # Bandai Namco
    'Namco': 'Bandai Namco',
    'Bandai': 'Bandai Namco',
    'Namco Bandai': 'Bandai Namco',
    'Namco Bandai Games': 'Bandai Namco',
    'Bandai Namco Games': 'Bandai Namco',
    'Bandai Namco Entertainment': 'Bandai Namco',

    # Warner Bros.
    'Warner Bros. Interactive Entertainment': 'Warner Bros. Interactive',

    # Microsoft
    'Microsoft Game Studios': 'Microsoft Studios',
    'Microsoft': 'Microsoft Studios',

    # 2K
    '2K Sports': '2K Games',
    '2K Play': '2K Games',

    # Square Enix
    'SquareSoft': 'Square Enix',
    'Square': 'Square Enix',
    'Enix': 'Square Enix',
    'Square EA': 'Square Enix',

    # Koei Tecmo
    'KOEI': 'Koei Tecmo',
    'Tecmo': 'Koei Tecmo',
    'Tecmo Koei': 'Koei Tecmo',

    # Konami / Capcom / Marvelous / THQ / Spike Chunsoft / Idea Factory / D3
    'Konami Digital Entertainment': 'Konami',
    'Capcom Entertainment': 'Capcom',
    'Marvelous Entertainment': 'Marvelous',
    'Marvelous Interactive': 'Marvelous',
    'THQ Nordic': 'THQ',
    'Nordic Games': 'THQ',
    'Spike': 'Spike Chunsoft',
    'ChunSoft': 'Spike Chunsoft',
    'Idea Factory International': 'Idea Factory',
    'D3Publisher': 'D3 Publisher',

    # Ruído no CSV
    '08-Apr': 'Unknown',
    'N/A': 'Unknown'
}

# Mapeamento de marca/fabricante por console
console_owner_map = {
    # Sony (PlayStation)
    'PS': 'Sony (PlayStation)',
    'PS2': 'Sony (PlayStation)',
    'PS3': 'Sony (PlayStation)',
    'PS4': 'Sony (PlayStation)',
    'PSP': 'Sony (PlayStation)',
    'PSV': 'Sony (PlayStation)',
    'PSN': 'Sony (PlayStation)',

    # Nintendo
    'NES': 'Nintendo',
    'SNES': 'Nintendo',
    'N64': 'Nintendo',
    'GC': 'Nintendo',
    'Wii': 'Nintendo',
    'WiiU': 'Nintendo',
    'NS': 'Nintendo',
    'GB': 'Nintendo',
    'GBC': 'Nintendo',
    'GBA': 'Nintendo',
    'DS': 'Nintendo',
    '3DS': 'Nintendo',
    'VC': 'Nintendo',
    'WW': 'Nintendo',

    # Microsoft (Xbox)
    'XB': 'Microsoft (Xbox)',
    'X360': 'Microsoft (Xbox)',
    'XOne': 'Microsoft (Xbox)',
    'XBL': 'Microsoft (Xbox)',

    # Sega
    'GEN': 'Sega',
    'GG': 'Sega',
    'SCD': 'Sega',
    'SAT': 'Sega',
    'DC': 'Sega',

    # PC / Computadores
    'PC': 'PC',
    'OSX': 'PC',

    # Clássicos / Outros
    '2600': 'Atari',
    'NG': 'SNK (Neo Geo)',
    'PCE': 'NEC (PC Engine)',
    'PCFX': 'NEC (PC Engine)',
    'WS': 'Bandai (WonderSwan)',
    '3DO': '3DO',
    'Mob': 'Mobile'
}

# Mantém 'publisher' original e cria 'publisher_unified'
df_filtered['publisher_unified'] = df_filtered['publisher'].replace(publisher_map)
df_filtered['developer_unified'] = df_filtered['developer'].replace(publisher_map)

# Cria 'console_owner' (preserva 'Unknown' e agrupa consoles não mapeados em 'Outros')
df_filtered['console_owner'] = df_filtered['console'].apply(
    lambda c: 'Unknown' if c == 'Unknown' else console_owner_map.get(c, 'Outros')
)

# Export pre-processed dataset
df_filtered.to_csv('./files/Video_Games_Sales_Preprocessed.csv', index=False)
print("Preprocessed dataset saved successfully!")