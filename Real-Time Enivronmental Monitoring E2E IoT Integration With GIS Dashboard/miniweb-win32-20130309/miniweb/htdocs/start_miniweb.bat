@echo off
echo ========================================
echo Starting Garden Sensor System with MiniWeb
echo ========================================
echo.

REM Change to htdocs directory
cd /d "%~dp0"

echo [1/4] Starting MQTT to Database Bridge...
start "MQTT Bridge" cmd /k "python mqtt_to_db.py"
timeout /t 3 /nobreak >nul

echo [2/4] Starting Sensor Simulator...
start "Sensor Simulator" cmd /k "python sensor_simulator.py"
timeout /t 3 /nobreak >nul

echo [3/4] Starting API Server...
start "API Server" cmd /k "python api_server.py"
timeout /t 3 /nobreak >nul

echo [4/4] Starting MiniWeb Server...
echo.
echo NOTE: Start MiniWeb server manually from:
echo C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\
echo.
echo Or configure MiniWeb to start automatically
echo.

timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo Services Started!
echo ========================================
echo.
echo Access your dashboard at:
echo   - MiniWeb: http://localhost:8080/index.html
echo   - API: http://localhost:5000/api/health
echo.
echo Press any key to close this window...
pause >nul

