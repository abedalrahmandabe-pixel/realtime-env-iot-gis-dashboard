@echo off
cd /d "%~dp0"
echo ========================================
echo Garden Sensor System - MiniWeb Setup
echo ========================================
echo.
echo Starting all services...
echo.

start "MQTT Bridge" cmd /k "python mqtt_to_db.py"
timeout /t 2 /nobreak >nul

start "Sensor Simulator" cmd /k "python sensor_simulator.py"
timeout /t 2 /nobreak >nul

start "API Server" cmd /k "python api_server.py"
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo All services started!
echo ========================================
echo.
echo Access your dashboard at:
echo   - Flask API: http://localhost:5000/
echo   - MiniWeb: http://localhost:8080/index.html
echo   - API Health: http://localhost:5000/api/health
echo.
echo Press any key to close...
pause >nul
