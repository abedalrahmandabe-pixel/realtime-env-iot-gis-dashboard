"""
File to MQTT Publisher
Reads sensor data from file and publishes to MQTT broker
Acts as a bridge between file-based data and MQTT
"""

import json
import time
import paho.mqtt.client as mqtt
from pathlib import Path
from datetime import datetime

# Configuration
SENSOR_DATA_FILE = 'sensor_data.json'
MQTT_BROKER = "localhost"
MQTT_PORT = 1883
MQTT_TOPIC = "garden/sensors/soil_moisture"

def read_sensor_data_file():
    """Read sensor data from file"""
    try:
        if not Path(SENSOR_DATA_FILE).exists():
            print(f"⚠️ File {SENSOR_DATA_FILE} not found")
            return None
        
        with open(SENSOR_DATA_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        return data
    except Exception as e:
        print(f"❌ Error reading file: {e}")
        return None

def publish_to_mqtt(client, sensor_data):
    """Publish sensor data to MQTT"""
    if not sensor_data or 'sensors' not in sensor_data:
        print("⚠️ No sensor data to publish")
        return False
    
    published_count = 0
    for reading in sensor_data['sensors']:
        try:
            topic = f"{MQTT_TOPIC}/{reading['sensor_id']}"
            message = json.dumps(reading)
            
            result = client.publish(topic, message, qos=1)
            
            if result.rc == mqtt.MQTT_ERR_SUCCESS:
                published_count += 1
                print(f"📤 Published: {reading['sensor_name']} - "
                      f"Moisture={reading['moisture']}%, "
                      f"Temp={reading['temperature']}°C")
            else:
                print(f"⚠️ Failed to publish {reading['sensor_name']}")
        except Exception as e:
            print(f"❌ Error publishing {reading.get('sensor_name', 'unknown')}: {e}")
    
    return published_count > 0

def main():
    """Main function"""
    print("📡 Starting File to MQTT Publisher...")
    print(f"📂 Reading from: {SENSOR_DATA_FILE}")
    
    # Connect to MQTT broker
    client = mqtt.Client(client_id="file_publisher")
    
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        print(f"✅ Connected to MQTT broker at {MQTT_BROKER}:{MQTT_PORT}")
    except Exception as e:
        print(f"❌ Failed to connect to MQTT broker: {e}")
        print("💡 Make sure Mosquitto is running: mosquitto -v")
        return
    
    client.loop_start()
    
    # Publishing loop
    print("\n🔄 Monitoring file and publishing to MQTT...")
    print("Press Ctrl+C to stop\n")
    
    last_file_time = 0
    
    try:
        while True:
            # Check if file exists and has been modified
            if Path(SENSOR_DATA_FILE).exists():
                file_time = Path(SENSOR_DATA_FILE).stat().st_mtime
                
                # Only read if file has been updated
                if file_time > last_file_time:
                    print(f"\n📖 Reading updated file (updated at {datetime.fromtimestamp(file_time)})...")
                    
                    # Read sensor data from file
                    sensor_data = read_sensor_data_file()
                    
                    if sensor_data:
                        # Publish to MQTT
                        if publish_to_mqtt(client, sensor_data):
                            print(f"✅ Published {len(sensor_data['sensors'])} sensor readings")
                        else:
                            print("⚠️ Failed to publish some readings")
                    
                    last_file_time = file_time
                else:
                    # File hasn't changed, wait a bit
                    time.sleep(2)
            else:
                print(f"⏳ Waiting for file {SENSOR_DATA_FILE} to be created...")
                time.sleep(5)
            
            # Small delay to avoid CPU spinning
            time.sleep(1)
            
    except KeyboardInterrupt:
        print("\n🛑 Stopping publisher...")
        client.loop_stop()
        client.disconnect()
        print("✅ Stopped")

if __name__ == "__main__":
    main()

