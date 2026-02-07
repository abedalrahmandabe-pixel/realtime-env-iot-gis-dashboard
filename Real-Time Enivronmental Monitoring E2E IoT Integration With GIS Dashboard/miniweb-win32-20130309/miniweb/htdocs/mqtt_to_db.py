"""
MQTT Subscriber and Database Writer
Subscribes to MQTT topics and stores sensor data in PostgreSQL
"""

import json
import paho.mqtt.client as mqtt
import psycopg2
from datetime import datetime
import os

from config import get_db_config, MQTT_BROKER, MQTT_PORT

DB_CONFIG = get_db_config()
MQTT_TOPIC = "garden/sensors/soil_moisture/#"

def get_db_connection():
    """Get database connection"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        return conn
    except Exception as e:
        print(f"❌ Database connection error: {e}")
        return None

def init_database():
    """Initialize database tables"""
    conn = get_db_connection()
    if not conn:
        return False
    
    try:
        cur = conn.cursor()
        
        # Create sensors table
        cur.execute("""
            CREATE TABLE IF NOT EXISTS sensors (
                id SERIAL PRIMARY KEY,
                sensor_id INTEGER NOT NULL,
                sensor_name VARCHAR(100),
                timestamp TIMESTAMP NOT NULL,
                moisture DECIMAL(5,2),
                temperature DECIMAL(5,2),
                humidity DECIMAL(5,2),
                battery DECIMAL(5,2),
                latitude DECIMAL(10,7),
                longitude DECIMAL(10,7),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Create index for faster queries
        cur.execute("""
            CREATE INDEX IF NOT EXISTS idx_sensor_id_timestamp 
            ON sensors(sensor_id, timestamp DESC)
        """)
        
        # Create index for latest readings
        cur.execute("""
            CREATE INDEX IF NOT EXISTS idx_sensor_latest 
            ON sensors(sensor_id, created_at DESC)
        """)
        
        conn.commit()
        cur.close()
        conn.close()
        print("✅ Database initialized successfully")
        return True
        
    except Exception as e:
        print(f"❌ Database initialization error: {e}")
        return False

def store_sensor_data(data):
    """Store sensor reading in database"""
    conn = get_db_connection()
    if not conn:
        return False
    
    try:
        cur = conn.cursor()
        
        cur.execute("""
            INSERT INTO sensors 
            (sensor_id, sensor_name, timestamp, moisture, temperature, 
             humidity, battery, latitude, longitude)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            data['sensor_id'],
            data['sensor_name'],
            datetime.fromisoformat(data['timestamp']),
            data['moisture'],
            data['temperature'],
            data['humidity'],
            data['battery'],
            data['location']['lat'],
            data['location']['lon']
        ))
        
        conn.commit()
        cur.close()
        conn.close()
        return True
        
    except Exception as e:
        print(f"❌ Error storing data: {e}")
        return False

def on_connect(client, userdata, flags, rc):
    """Callback when MQTT client connects"""
    if rc == 0:
        print(f"✅ Connected to MQTT broker")
        client.subscribe(MQTT_TOPIC)
        print(f"ðﾟﾓﾡ Subscribed to topic: {MQTT_TOPIC}")
    else:
        print(f"❌ Failed to connect, return code {rc}")

def on_message(client, userdata, msg):
    """Callback when MQTT message is received"""
    try:
        data = json.loads(msg.payload.decode())
        print(f"ðﾟﾓﾥ Received: {data['sensor_name']} - Moisture: {data['moisture']}%")
        
        # Store in database
        if store_sensor_data(data):
            print(f"ðﾟﾒﾾ Stored data for {data['sensor_name']}")
        else:
            print(f"⚠️ Failed to store data for {data['sensor_name']}")
            
    except Exception as e:
        print(f"❌ Error processing message: {e}")

def main():
    """Main function"""
    print("ðﾟﾌﾱ Starting MQTT to Database Bridge...")
    
    # Initialize database
    if not init_database():
        print("❌ Database initialization failed")
        return
    
    # Create MQTT client
    client = mqtt.Client()
    client.on_connect = on_connect
    client.on_message = on_message
    
    try:
        client.connect(MQTT_BROKER, MQTT_PORT, 60)
        print(f"ðﾟﾔﾄ Connecting to MQTT broker at {MQTT_BROKER}:{MQTT_PORT}...")
    except Exception as e:
        print(f"❌ Failed to connect to MQTT broker: {e}")
        return
    
    # Start listening
    print("ðﾟﾑﾂ Listening for sensor data...")
    print("Press Ctrl+C to stop")
    
    try:
        client.loop_forever()
    except KeyboardInterrupt:
        print("\nðﾟﾛﾑ Stopping...")
        client.disconnect()
        print("✅ Stopped")

if __name__ == "__main__":
    main()

