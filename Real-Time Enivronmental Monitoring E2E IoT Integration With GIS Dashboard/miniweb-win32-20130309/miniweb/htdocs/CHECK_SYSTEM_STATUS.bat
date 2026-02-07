@echo off
REM Check if all system components are working

echo ========================================
echo   System Status Check
echo ========================================
echo.

REM Check 1: Sensor data file
echo [1/5] Checking sensor_data.json...
if exist "sensor_data.json" (
    echo    ✅ File exists
    for %%A in ("sensor_data.json") do echo    📊 Size: %%~zA bytes
) else (
    echo    ❌ File NOT found - Run: python generate_sensor_data_file.py
)
echo.

REM Check 2: MQTT Broker
echo [2/5] Checking MQTT Broker (port 1883)...
netstat -an | findstr ":1883" >nul
if errorlevel 1 (
    echo    ❌ MQTT Broker NOT running - Start: mosquitto -v
) else (
    echo    ✅ MQTT Broker is running
)
echo.

REM Check 3: API Server
echo [3/5] Checking API Server (port 5000)...
netstat -an | findstr ":5000" >nul
if errorlevel 1 (
    echo    ❌ API Server NOT running - Start: python api_server.py
) else (
    echo    ✅ API Server is running
    echo    🔗 Testing API...
    curl -s http://localhost:5000/api/health >nul 2>&1
    if errorlevel 1 (
        echo    ⚠️  API not responding correctly
    ) else (
        echo    ✅ API responding
    )
)
echo.

REM Check 4: Database connection (uses PG_PASSWORD from env or .env)
echo [4/5] Checking Database...
python -c "from config import get_db_config; import psycopg2; c=get_db_config(); conn=psycopg2.connect(**c); conn.close(); print('   OK')" 2>nul
if errorlevel 1 (
    echo    ❌ Cannot connect to database
    echo    ⚠️  Set PG_PASSWORD in env or .env (see .env.example)
) else (
    echo    ✅ Database connection OK
)
echo.

REM Check 5: Test API endpoint
echo [5/5] Testing API /api/sensors endpoint...
curl -s http://localhost:5000/api/sensors > temp_api_test.json 2>nul
if errorlevel 1 (
    echo    ❌ Cannot reach API endpoint
) else (
    python -c "import json; data = json.load(open('temp_api_test.json')); sensors = data.get('sensors', []); print(f'   ✅ API returned {len(sensors)} sensors'); [print(f'      - {s.get(\"name\", \"Unknown\")}: Moisture={s.get(\"moisture\", \"N/A\")}%%') for s in sensors[:3]]" 2>nul
    if errorlevel 1 (
        echo    ⚠️  API returned data but couldn't parse
    )
    del temp_api_test.json 2>nul
)
echo.

echo ========================================
echo   Summary
echo ========================================
echo.
echo If all checks pass, your dashboard should show real data.
echo If sensors show 50, check:
echo   1. All services are running
echo   2. Database has data: SELECT COUNT(*) FROM sensors;
echo   3. Browser console (F12) for errors
echo   4. Wait 30-60 seconds after starting
echo.
pause

