@echo off
echo ========================================
echo Starting Garden Sensor System
echo ========================================
echo.

echo [1/3] Starting MQTT to Database Bridge...
start "MQTT Bridge" cmd /k "python mqtt_to_db.py"
timeout /t 3 /nobreak >nul

echo [2/3] Starting Sensor Simulator...
start "Sensor Simulator" cmd /k "python sensor_simulator.py"
timeout /t 3 /nobreak >nul

echo [3/3] Starting API Server...
start "API Server" cmd /k "python api_server.py"
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo All services started!
echo ========================================
echo.
echo Open index.html in your browser to view the dashboard
echo.
echo Press any key to close this window...
pause >nul

