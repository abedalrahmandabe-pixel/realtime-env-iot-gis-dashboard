"""
Soil Moisture Sensor Simulator
Publishes simulated sensor data via MQTT
"""

import json
import time
import random
import paho.mqtt.client as mqtt
from datetime import datetime
import os
try:
    import pyproj
except ImportError:
    pyproj = None

# MQTT Configuration
MQTT_BROKER = "localhost"
MQTT_PORT = 1883
MQTT_TOPIC = "garden/sensors/soil_moisture"

# Load sensor locations from JSON
def load_sensors():
    """Load sensor locations from JSON file"""
    # Try current directory first (for htdocs setup)
    json_file = 'soil moisture sensors.json'
    if not os.path.exists(json_file):
        # Try alternative paths
        alt_paths = [
            '../soil moisture sensors.json',
            'frontend/soil moisture sensors.json',
            '../frontend/soil moisture sensors.json'
        ]
        for path in alt_paths:
            if os.path.exists(path):
                json_file = path
                break
    
    with open(json_file, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    sensors = []
    # Convert coordinates from ESRI:102204 to WGS84 (lat/lng)
    # ESRI:102204 is a projected coordinate system for Saudi Arabia
    # Try to use pyproj for accurate conversion, fallback to approximation
    try:
        transformer = pyproj.Transformer.from_crs("EPSG:102204", "EPSG:4326", always_xy=True)
        use_transformer = True
    except:
        print("⚠️ Using approximate coordinate conversion")
        use_transformer = False
    
    for feature in data['features']:
        sensor_id = feature['properties']['OBJECTID']
        sensor_name = feature['properties']['soil_moisture_sensors']
        coords = feature['geometry']['coordinates']
        
        # Convert coordinates
        if use_transformer:
            try:
                lon, lat = transformer.transform(coords[0], coords[1])
            except:
                # Fallback: approximate conversion (Riyadh area)
                lat = 24.6666 + (coords[1] - 3075000) / 111000
                lon = 46.7369 + (coords[0] - 1175000) / 111000
        else:
            # Approximate conversion (Riyadh area - King Abdullah Garden)
            # Adjust these base coordinates to match your actual location
            base_lat = 24.6666  # Approximate center of King Abdullah Garden
            base_lon = 46.7369
            lat = base_lat + (coords[1] - 3075000) / 111000
            lon = base_lon + (coords[0] - 1175000) / 111000
        
        sensors.append({
            'id': sensor_id,
            'name': sensor_name,
            'lat': lat,
            'lon': lon,
            'x': coords[0],
            'y': coords[1]
        })
    
    return sensors

def generate_sensor_reading(sensor):
    """Generate realistic sensor reading"""
    # Base moisture level (30-70% range)
    base_moisture = 50 + random.uniform(-20, 20)
    
    # Add some variation
    moisture = base_moisture + random.uniform(-5, 5)
    moisture = max(0, min(100, moisture))  # Clamp to 0-100%
    
    # Temperature (20-35°C typical for garden)
    temperature = 25 + random.uniform(-5, 10)
    
    # Humidity (40-80%)
    humidity = 60 + random.uniform(-20, 20)
    humidity = max(0, min(100, humidity))
    
    # Battery level (gradually decreasing)
    battery = 80 + random.uniform(-10, 10)
    battery = max(0, min(100, battery))
    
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

def main():
    """Main simulation loop"""
    print("🌱 Starting Soil Moisture Sensor Simulator...")
    
    # Load sensors
    sensors = load_sensors()
    print(f"✅ Loaded {len(sensors)} sensors")
    
    # Connect to MQTT broker
    client = mqtt.Client()
    
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        print(f"✅ Connected to MQTT broker at {MQTT_BROKER}:{MQTT_PORT}")
    except Exception as e:
        print(f"❌ Failed to connect to MQTT broker: {e}")
        print("💡 Make sure Mosquitto is running: mosquitto -v")
        return
    
    client.loop_start()
    
    # Simulation loop
    print("📡 Publishing sensor data...")
    print("Press Ctrl+C to stop")
    
    try:
        while True:
            # Publish data for each sensor
            for sensor in sensors:
                reading = generate_sensor_reading(sensor)
                topic = f"{MQTT_TOPIC}/{sensor['id']}"
                
                # Publish JSON message
                message = json.dumps(reading)
                client.publish(topic, message, qos=1)
                
                print(f"📤 {sensor['name']}: Moisture={reading['moisture']}%, "
                      f"Temp={reading['temperature']}°C, Battery={reading['battery']}%")
            
            # Wait before next update (every 30 seconds)
            time.sleep(30)
            
    except KeyboardInterrupt:
        print("\n🛑 Stopping simulator...")
        client.loop_stop()
        client.disconnect()
        print("✅ Simulator stopped")

if __name__ == "__main__":
    main()

