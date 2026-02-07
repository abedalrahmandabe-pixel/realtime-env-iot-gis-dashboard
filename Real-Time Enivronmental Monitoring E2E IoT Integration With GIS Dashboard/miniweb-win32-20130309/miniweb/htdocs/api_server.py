"""
Flask API Server
Serves sensor data to the dashboard
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import psycopg2
from datetime import datetime, timedelta
import json
import os

from config import get_db_config

app = Flask(__name__)
CORS(app)  # Enable CORS for dashboard

# Serve static files (dashboard)
FRONTEND_FOLDER = '.'

@app.route('/')
def index():
    """Serve dashboard"""
    return send_from_directory(FRONTEND_FOLDER, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files (JS, CSS, JSON, images)"""
    # Don't serve API routes as static files
    if path.startswith('api/'):
        return None
    return send_from_directory(FRONTEND_FOLDER, path)

DB_CONFIG = get_db_config()

def get_db_connection():
    """Get database connection"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        return conn
    except Exception as e:
        print(f"Database connection error: {e}")
        return None

@app.route('/api/sensors', methods=['GET'])
def get_all_sensors():
    """Get latest reading for all sensors"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        
        # Get latest reading for each sensor
        cur.execute("""
            SELECT DISTINCT ON (sensor_id)
                sensor_id, sensor_name, timestamp, moisture, temperature,
                humidity, battery, latitude, longitude
            FROM sensors
            ORDER BY sensor_id, timestamp DESC
        """)
        
        sensors = []
        for row in cur.fetchall():
            sensors.append({
                'id': row[0],
                'name': row[1],
                'timestamp': row[2].isoformat() if row[2] else None,
                'moisture': float(row[3]) if row[3] else None,
                'temperature': float(row[4]) if row[4] else None,
                'humidity': float(row[5]) if row[5] else None,
                'battery': float(row[6]) if row[6] else None,
                'location': {
                    'lat': float(row[7]) if row[7] else None,
                    'lon': float(row[8]) if row[8] else None
                }
            })
        
        cur.close()
        conn.close()
        
        return jsonify({'sensors': sensors})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/sensors/<int:sensor_id>', methods=['GET'])
def get_sensor(sensor_id):
    """Get latest reading for a specific sensor"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        
        cur.execute("""
            SELECT sensor_id, sensor_name, timestamp, moisture, temperature,
                   humidity, battery, latitude, longitude
            FROM sensors
            WHERE sensor_id = %s
            ORDER BY timestamp DESC
            LIMIT 1
        """, (sensor_id,))
        
        row = cur.fetchone()
        if not row:
            return jsonify({'error': 'Sensor not found'}), 404
        
        sensor = {
            'id': row[0],
            'name': row[1],
            'timestamp': row[2].isoformat() if row[2] else None,
            'moisture': float(row[3]) if row[3] else None,
            'temperature': float(row[4]) if row[4] else None,
            'humidity': float(row[5]) if row[5] else None,
            'battery': float(row[6]) if row[6] else None,
            'location': {
                'lat': float(row[7]) if row[7] else None,
                'lon': float(row[8]) if row[8] else None
            }
        }
        
        cur.close()
        conn.close()
        
        return jsonify(sensor)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/sensors/<int:sensor_id>/history', methods=['GET'])
def get_sensor_history(sensor_id):
    """Get historical data for a sensor"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        hours = request.args.get('hours', 24, type=int)
        limit = request.args.get('limit', 100, type=int)
        
        cur = conn.cursor()
        
        since = datetime.now() - timedelta(hours=hours)
        
        cur.execute("""
            SELECT timestamp, moisture, temperature, humidity, battery
            FROM sensors
            WHERE sensor_id = %s AND timestamp >= %s
            ORDER BY timestamp DESC
            LIMIT %s
        """, (sensor_id, since, limit))
        
        history = []
        for row in cur.fetchall():
            history.append({
                'timestamp': row[0].isoformat() if row[0] else None,
                'moisture': float(row[1]) if row[1] else None,
                'temperature': float(row[2]) if row[2] else None,
                'humidity': float(row[3]) if row[3] else None,
                'battery': float(row[4]) if row[4] else None
            })
        
        cur.close()
        conn.close()
        
        return jsonify({'history': history})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get overall statistics"""
    conn = get_db_connection()
    if not conn:
        return jsonify({'error': 'Database connection failed'}), 500
    
    try:
        cur = conn.cursor()
        
        # Get statistics
        cur.execute("""
            SELECT 
                COUNT(DISTINCT sensor_id) as total_sensors,
                AVG(moisture) as avg_moisture,
                AVG(temperature) as avg_temperature,
                AVG(humidity) as avg_humidity,
                AVG(battery) as avg_battery,
                COUNT(*) as total_readings
            FROM sensors
            WHERE timestamp >= NOW() - INTERVAL '1 hour'
        """)
        
        row = cur.fetchone()
        
        stats = {
            'total_sensors': row[0] or 0,
            'avg_moisture': round(float(row[1] or 0), 2),
            'avg_temperature': round(float(row[2] or 0), 2),
            'avg_humidity': round(float(row[3] or 0), 2),
            'avg_battery': round(float(row[4] or 0), 2),
            'total_readings': row[5] or 0
        }
        
        cur.close()
        conn.close()
        
        return jsonify(stats)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'timestamp': datetime.now().isoformat()})

if __name__ == '__main__':
    print("🚀 Starting API Server...")
    print("📡 API will be available at http://localhost:5000")
    print("🌐 Dashboard will be available at http://localhost:5000/")
    print(f"📁 Serving files from: {os.path.abspath(FRONTEND_FOLDER)}")
    app.run(host='0.0.0.0', port=5000, debug=True)

