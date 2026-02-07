"""
Generate simulated sensor data and save to file
This file can be used as a data source for MQTT publisher
"""

import json
import random
import time
from datetime import datetime
from pathlib import Path

# Configuration
SENSOR_DATA_FILE = 'sensor_data.json'
SENSOR_JSON_FILE = 'soil moisture sensors.json'

def load_sensor_locations():
    """Load sensor locations from JSON file"""
    try:
        with open(SENSOR_JSON_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        sensors = []
        for feature in data['features']:
            props = feature.get('properties', {})
            geom = feature.get('geometry', {})
            coords = geom.get('coordinates', [])
            
            sensor_id = props.get('OBJECTID') or props.get('objectid') or props.get('id')
            
            # If coordinates look like WGS84 (Saudi Arabia range)
            if coords and len(coords) >= 2:
                if abs(coords[0]) <= 180 and abs(coords[1]) <= 90:
                    # Already in WGS84
                    lon = coords[0]
                    lat = coords[1]
                else:
                    # Need conversion (ESRI:102204 to WGS84)
                    # Approximate conversion for Riyadh
                    baseLat = 24.6666
                    baseLon = 46.7369
                    baseX = 1175000
                    baseY = 3075000
                    lat = baseLat + (coords[1] - baseY) / 111000
                    lon = baseLon + (coords[0] - baseX) / 111000
            else:
                lat = 24.6666
                lon = 46.7369
            
            sensors.append({
                'id': sensor_id,
                'name': props.get('soil_moisture_sensors', f'Sensor {sensor_id}'),
                'lat': lat,
                'lon': lon
            })
        
        return sensors
    except Exception as e:
        print(f"⚠️ Error loading sensor locations: {e}")
        return []

def generate_sensor_reading(sensor):
    """Generate realistic sensor reading"""
    # Base moisture level (30-70% range)
    base_moisture = 50 + random.uniform(-20, 20)
    moisture = base_moisture + random.uniform(-5, 5)
    moisture = max(0, min(100, moisture))
    
    # Temperature (20-35°C typical for garden in Saudi Arabia)
    temperature = 28 + random.uniform(-8, 12)
    
    # Humidity (30-70% typical for Riyadh)
    humidity = 45 + random.uniform(-15, 25)
    humidity = max(0, min(100, humidity))
    
    # Battery level (gradually decreasing, but staying reasonable)
    battery = 85 + random.uniform(-15, 10)
    battery = max(20, min(100, battery))
    
    return {
        'sensor_id': sensor['id'],
        'sensor_name': sensor['name'],
        'timestamp': datetime.now().isoformat(),
        'moisture': round(moisture, 2),
        'temperature': round(temperature, 2),
        'humidity': round(humidity, 2),
        'battery': round(battery, 1),
        'location': {
            'lat': sensor['lat'],
            'lon': sensor['lon']
        }
    }

def generate_data_file():
    """Generate sensor data file with current readings"""
    print("🌱 Generating sensor data file...")
    
    # Load sensor locations
    sensors = load_sensor_locations()
    if not sensors:
        print("❌ No sensors found. Please check sensor JSON file.")
        return False
    
    print(f"✅ Loaded {len(sensors)} sensors")
    
    # Generate readings for all sensors
    readings = []
    for sensor in sensors:
        reading = generate_sensor_reading(sensor)
        readings.append(reading)
        print(f"📊 {sensor['name']}: Moisture={reading['moisture']}%, "
              f"Temp={reading['temperature']}°C, Battery={reading['battery']}%")
    
    # Save to file
    data = {
        'timestamp': datetime.now().isoformat(),
        'sensors': readings
    }
    
    with open(SENSOR_DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Saved {len(readings)} sensor readings to {SENSOR_DATA_FILE}")
    return True

def main():
    """Main function - can run continuously or once"""
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == '--continuous':
        # Continuous mode - update file every 30 seconds
        print("🔄 Running in continuous mode (updating every 30 seconds)")
        print("Press Ctrl+C to stop")
        try:
            while True:
                generate_data_file()
                print(f"⏳ Waiting 30 seconds before next update...\n")
                time.sleep(30)
        except KeyboardInterrupt:
            print("\n🛑 Stopped")
    else:
        # Single run mode
        generate_data_file()

if __name__ == "__main__":
    main()

