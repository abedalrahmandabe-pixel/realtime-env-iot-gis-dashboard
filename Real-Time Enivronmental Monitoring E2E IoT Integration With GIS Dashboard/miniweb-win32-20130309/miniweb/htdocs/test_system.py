"""
System Test Script
Tests all components of the sensor system
"""

import requests
import json
import time
import sys

# Configuration
API_BASE_URL = "http://localhost:5000/api"
MQTT_BROKER = "localhost"
MQTT_PORT = 1883

def test_api_health():
    """Test API health endpoint"""
    print("🔍 Testing API Health...")
    try:
        response = requests.get(f"{API_BASE_URL}/health", timeout=5)
        if response.status_code == 200:
            print("✅ API is running")
            return True
        else:
            print(f"❌ API returned status {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to API. Is api_server.py running?")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_api_sensors():
    """Test API sensors endpoint"""
    print("\n🔍 Testing Sensors Endpoint...")
    try:
        response = requests.get(f"{API_BASE_URL}/sensors", timeout=5)
        if response.status_code == 200:
            data = response.json()
            sensors = data.get('sensors', [])
            print(f"✅ Found {len(sensors)} sensors")
            
            if len(sensors) > 0:
                # Show first sensor as example
                sensor = sensors[0]
                print(f"   Example: {sensor.get('name', 'Unknown')}")
                print(f"   - Moisture: {sensor.get('moisture', 'N/A')}%")
                print(f"   - Temperature: {sensor.get('temperature', 'N/A')}°C")
                print(f"   - Battery: {sensor.get('battery', 'N/A')}%")
            
            return True
        else:
            print(f"❌ API returned status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_api_stats():
    """Test API statistics endpoint"""
    print("\n🔍 Testing Statistics Endpoint...")
    try:
        response = requests.get(f"{API_BASE_URL}/stats", timeout=5)
        if response.status_code == 200:
            stats = response.json()
            print("✅ Statistics retrieved:")
            print(f"   - Total Sensors: {stats.get('total_sensors', 0)}")
            print(f"   - Avg Moisture: {stats.get('avg_moisture', 0)}%")
            print(f"   - Avg Temperature: {stats.get('avg_temperature', 0)}°C")
            print(f"   - Total Readings: {stats.get('total_readings', 0)}")
            return True
        else:
            print(f"❌ API returned status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_mqtt_connection():
    """Test MQTT broker connection"""
    print("\n🔍 Testing MQTT Broker...")
    try:
        import socket
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(2)
        result = sock.connect_ex((MQTT_BROKER, MQTT_PORT))
        sock.close()
        
        if result == 0:
            print(f"✅ MQTT broker is running on {MQTT_BROKER}:{MQTT_PORT}")
            return True
        else:
            print(f"❌ Cannot connect to MQTT broker on {MQTT_BROKER}:{MQTT_PORT}")
            print("   Start Mosquitto: mosquitto -v")
            return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_database_connection():
    """Test database connection"""
    print("\n🔍 Testing Database Connection...")
    try:
        import psycopg2
        from config import get_db_config
        conn = psycopg2.connect(**get_db_config())
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) FROM sensors")
        count = cur.fetchone()[0]
        cur.close()
        conn.close()
        print(f"✅ Database connected. Found {count} sensor readings")
        return True
    except psycopg2.OperationalError as e:
        print(f"❌ Database connection failed: {e}")
        print("   Check PostgreSQL is running and database 'garden_db' exists")
        return False
    except ImportError:
        print("⚠️  psycopg2 not installed. Skipping database test.")
        return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

def test_sensor_file():
    """Test if sensor JSON file exists"""
    print("\n🔍 Testing Sensor JSON File...")
    try:
        with open('soil moisture sensors.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
            features = data.get('features', [])
            print(f"✅ Found sensor file with {len(features)} sensors")
            return True
    except FileNotFoundError:
        print("❌ 'soil moisture sensors.json' not found")
        print("   Make sure you're running from the correct directory")
        return False
    except Exception as e:
        print(f"❌ Error reading file: {e}")
        return False

def main():
    """Run all tests"""
    print("=" * 50)
    print("🧪 System Test Suite")
    print("=" * 50)
    print()
    
    results = {
        'API Health': test_api_health(),
        'API Sensors': test_api_sensors(),
        'API Stats': test_api_stats(),
        'MQTT Broker': test_mqtt_connection(),
        'Database': test_database_connection(),
        'Sensor File': test_sensor_file()
    }
    
    print("\n" + "=" * 50)
    print("📊 Test Results Summary")
    print("=" * 50)
    
    passed = 0
    failed = 0
    skipped = 0
    
    for test_name, result in results.items():
        if result is True:
            print(f"✅ {test_name}: PASSED")
            passed += 1
        elif result is False:
            print(f"❌ {test_name}: FAILED")
            failed += 1
        else:
            print(f"⚠️  {test_name}: SKIPPED")
            skipped += 1
    
    print()
    print(f"Total: {passed} passed, {failed} failed, {skipped} skipped")
    
    if failed == 0:
        print("\n🎉 All tests passed! System is ready.")
        return 0
    else:
        print("\n⚠️  Some tests failed. Check the errors above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())

