"""
Update htdocs files - Remove lights, add sensors layer
"""

import shutil
import os
from pathlib import Path

HTDOCS = Path(r"C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\htdocs")
SOURCE = Path(r"C:\Users\Dell\Desktop\The Garden")

def update_files():
    """Update files in htdocs"""
    print("🔄 Updating htdocs files...")
    
    files_to_update = [
        "index.html",
        "app.js", 
        "style.css",
        "generate_sensor_data_file.py",
        "file_to_mqtt_publisher.py",
        "start_simulation_system.bat"
    ]
    
    for file in files_to_update:
        src = SOURCE / file
        dst = HTDOCS / file
        
        if src.exists():
            try:
                shutil.copy2(src, dst)
                print(f"  ✅ Updated {file}")
            except Exception as e:
                print(f"  ⚠️  Could not update {file}: {e}")
        else:
            print(f"  ❌ Source file not found: {file}")
    
    # Sensor JSON is already in htdocs - don't overwrite it
    # Only verify it exists
    sensor_json_htdocs = HTDOCS / "soil moisture sensors.json"
    if sensor_json_htdocs.exists():
        print(f"  ℹ️  Sensor JSON already in htdocs (not overwritten)")
    else:
        print(f"  ⚠️  WARNING: Sensor JSON not found in htdocs!")
    
    print("\n✅ Files updated in htdocs!")
    print(f"📁 Location: {HTDOCS}")

if __name__ == "__main__":
    update_files()

