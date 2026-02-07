"""
Test Database Connection
Run this to verify your database setup is correct.
Set PG_PASSWORD (and optional PG_* env vars) or use a .env file.
"""

import os
import psycopg2
import sys

from config import get_db_config

DB_CONFIG = get_db_config()

def test_connection():
    """Test database connection"""
    print("🔍 Testing database connection...")
    print(f"   Host: {DB_CONFIG['host']}")
    print(f"   Port: {DB_CONFIG['port']}")
    print(f"   Database: {DB_CONFIG['database']}")
    print(f"   User: {DB_CONFIG['user']}")
    print()
    
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        print("✅ Connected to database successfully!")
        
        # Test query
        cur = conn.cursor()
        cur.execute("SELECT version();")
        version = cur.fetchone()
        print(f"✅ PostgreSQL version: {version[0]}")
        
        # Check if sensors table exists
        cur.execute("""
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'sensors'
            );
        """)
        table_exists = cur.fetchone()[0]
        
        if table_exists:
            print("✅ Sensors table exists!")
            
            # Count records
            cur.execute("SELECT COUNT(*) FROM sensors;")
            count = cur.fetchone()[0]
            print(f"✅ Sensors table has {count} records")
            
            # Show latest record if any
            if count > 0:
                cur.execute("""
                    SELECT sensor_id, sensor_name, moisture, timestamp 
                    FROM sensors 
                    ORDER BY timestamp DESC 
                    LIMIT 1;
                """)
                latest = cur.fetchone()
                print(f"✅ Latest reading: Sensor {latest[0]} ({latest[1]}) - Moisture: {latest[2]}%")
        else:
            print("⚠️  Sensors table does NOT exist!")
            print("   Run the SQL script to create it:")
            print("   - Open pgAdmin4")
            print("   - Connect to garden_db")
            print("   - Run setup_database_complete.sql")
        
        cur.close()
        conn.close()
        
        print()
        print("✅ All tests passed! Database is ready.")
        return True
        
    except psycopg2.OperationalError as e:
        print(f"❌ Connection failed: {e}")
        print()
        print("Common issues:")
        print("   1. PostgreSQL service not running")
        print("   2. Wrong password - update DB_CONFIG in this file")
        print("   3. Database 'garden_db' doesn't exist - create it in pgAdmin4")
        print("   4. Wrong host/port settings")
        return False
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return False

if __name__ == "__main__":
    print("=" * 50)
    print("  Database Connection Test")
    print("=" * 50)
    print()
    
    # Check if password is set
    if not (DB_CONFIG.get('password') or os.environ.get('PG_PASSWORD')):
        print("⚠️  WARNING: PG_PASSWORD not set!")
        print("   Set the PG_PASSWORD environment variable or create a .env file (see .env.example).")
        print()
        response = input("Continue anyway? (y/n): ")
        if response.lower() != 'y':
            print("Set PG_PASSWORD and run again.")
            sys.exit(1)
    
    print()
    success = test_connection()
    print()
    
    if success:
        print("🚀 You're ready to start the system!")
        print("   Run: START_EVERYTHING.bat")
    else:
        print("❌ Please fix the issues above before continuing.")
    
    input("\nPress Enter to exit...")

