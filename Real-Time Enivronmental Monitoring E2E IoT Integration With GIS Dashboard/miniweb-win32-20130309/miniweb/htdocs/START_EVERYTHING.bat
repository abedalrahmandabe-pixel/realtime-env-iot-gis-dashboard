@echo off
REM Complete system startup script
REM This starts all required services in order

REM Ensure UTF-8 encoding so Python can print emojis correctly
chcp 65001 >nul
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8

echo ========================================
echo   King Abdullah Garden - Full System
echo ========================================
echo.

REM Check if PostgreSQL is needed (user might need to start it manually)
echo Checking prerequisites...
echo.

REM Step 1: Mosquitto MQTT Broker
echo [STEP 1/5] Ensuring Mosquitto MQTT Broker is running on port 1883...

set "MOSQPID="
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":1883" ^| findstr "LISTENING"') do (
    set "MOSQPID=%%a"
)

if "%MOSQPID%"=="" (
    echo No process is listening on port 1883. Starting Mosquitto...
    start "Mosquitto MQTT Broker" cmd /k "\"C:\Program Files\mosquitto\mosquitto.exe\" -v"
) else (
    echo A process is already listening on port 1883 with PID %MOSQPID%.
    echo Reusing existing broker. If this is not Mosquitto, close that process and rerun this script.
)

timeout /t 3 >nul

REM Step 2: Generate initial sensor data file
echo [STEP 2/5] Generating initial sensor data file...
py -3.11 generate_sensor_data_file.py
if errorlevel 1 (
    echo ERROR: Failed to generate sensor data file
    pause
    exit /b 1
)
timeout /t 2 >nul

REM Step 3: Start sensor data generator (continuous updates)
echo [STEP 3/5] Starting Sensor Data Generator (continuous)...
start "Sensor Data Generator" cmd /k "cd /d %~dp0 && py -3.11 generate_sensor_data_file.py --continuous"
timeout /t 3 >nul

REM Step 4: Start file to MQTT publisher
echo [STEP 4/5] Starting File to MQTT Publisher...
start "File to MQTT Publisher" cmd /k "cd /d %~dp0 && py -3.11 file_to_mqtt_publisher.py"
timeout /t 3 >nul

REM Step 5: Start MQTT to Database bridge
echo [STEP 5/5] Starting MQTT to Database Bridge...
start "MQTT to Database Bridge" cmd /k "cd /d %~dp0 && py -3.11 mqtt_to_db.py"
timeout /t 5 >nul

REM Step 6: Start API Server
echo [STEP 6/6] Starting API Server...
start "API Server" cmd /k "cd /d %~dp0 && py -3.11 api_server.py"
timeout /t 3 >nul

echo.
echo ========================================
echo   All services started!
echo ========================================
echo.
echo Services running:
echo   1. Mosquitto MQTT Broker (port 1883)
echo   2. Sensor Data Generator (updates sensor_data.json)
echo   3. File to MQTT Publisher (reads file, publishes to MQTT)
echo   4. MQTT to Database Bridge (MQTT ? PostgreSQL)
echo   5. API Server (http://localhost:5000)
echo.
echo Data Flow:
echo   sensor_data.json ? MQTT ? PostgreSQL ? API ? Dashboard
echo.
echo IMPORTANT:
echo   - Make sure PostgreSQL is running
echo   - Database 'garden_db' must exist
echo   - Check each window for errors
echo   - Wait 30-60 seconds for data to appear
echo.
echo To view dashboard:
echo   http://localhost:5000
echo.
echo To stop: Close each window individually
echo.
pause