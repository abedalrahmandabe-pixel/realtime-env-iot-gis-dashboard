@echo off
REM Start the complete simulation system:
REM 1. File generator (creates sensor_data.json)
REM 2. File to MQTT publisher (reads file and publishes to MQTT)
REM 3. MQTT to Database bridge (already exists)
REM 4. API Server (serves data to HTML)

REM Ensure UTF-8 encoding so Python can print emojis correctly
chcp 65001 >nul
set PYTHONUTF8=1
set PYTHONIOENCODING=utf-8

echo ========================================
echo   King Abdullah Garden Simulation System
echo ========================================
echo.
echo Starting components...
echo.

REM [1] Start sensor data file generator (continuous mode)
echo [1/4] Starting Sensor Data File Generator...
start "Sensor Data Generator" cmd /k "cd /d %~dp0 && py -3.11 generate_sensor_data_file.py --continuous"
timeout /t 3 >nul

REM [2] Start file to MQTT publisher
echo [2/4] Starting File to MQTT Publisher...
start "File to MQTT Publisher" cmd /k "cd /d %~dp0 && py -3.11 file_to_mqtt_publisher.py"
timeout /t 3 >nul

REM [3] Start MQTT to Database bridge
echo [3/4] Starting MQTT to Database Bridge...
start "MQTT to Database Bridge" cmd /k "cd /d %~dp0 && py -3.11 mqtt_to_db.py"
timeout /t 3 >nul

REM [4] Start API Server
echo [4/4] Starting API Server...
start "API Server" cmd /k "cd /d %~dp0 && py -3.11 api_server.py"
timeout /t 2 >nul

echo.
echo ========================================
echo   All components started!
echo ========================================
echo.
echo Components running:
echo   - Sensor Data Generator (updates sensor_data.json)
echo   - File to MQTT Publisher (reads file, publishes to MQTT)
echo   - MQTT to Database Bridge (MQTT → PostgreSQL)
echo   - API Server (PostgreSQL → HTML Dashboard)
echo.
echo Data Flow:
echo   sensor_data.json → MQTT → PostgreSQL → HTML Dashboard
echo.
echo Close this window to keep all services running.
echo To stop all, close each window individually.
echo.
pause

