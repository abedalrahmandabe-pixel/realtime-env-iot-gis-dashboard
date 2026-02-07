@echo off
echo ========================================
echo Complete Automated Setup
echo ========================================
echo.

REM Get the directory where this batch file is located
cd /d "%~dp0"

echo [1/5] Running setup script...
python setup_htdocs.py
if errorlevel 1 (
    echo.
    echo ERROR: Setup failed!
    pause
    exit /b 1
)

echo.
echo [2/5] Installing Python dependencies...
pip install -r requirements.txt
if errorlevel 1 (
    echo.
    echo WARNING: Some packages may have failed to install
    echo Continue anyway? (Y/N)
    pause
)

echo.
echo [3/5] Checking PostgreSQL...
echo Please ensure PostgreSQL is running and database 'garden_db' exists
echo Press any key to continue...
pause >nul

echo.
echo [4/5] Setting up database...
cd C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\htdocs
echo.
echo NOTE: Database setup requires manual steps:
echo 1. Open pgAdmin4
echo 2. Create database: garden_db
echo 3. Update password in mqtt_to_db.py and api_server.py
echo.
echo Press any key to continue...
pause >nul

echo.
echo [5/5] Starting services...
echo.
echo Starting all services in separate windows...
echo.

start "MQTT Bridge" cmd /k "cd /d C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\htdocs && python mqtt_to_db.py"
timeout /t 3 /nobreak >nul

start "Sensor Simulator" cmd /k "cd /d C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\htdocs && python sensor_simulator.py"
timeout /t 3 /nobreak >nul

start "API Server" cmd /k "cd /d C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\htdocs && python api_server.py"
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Services started in separate windows.
echo.
echo Access your dashboard at:
echo   - Flask API: http://localhost:5000/
echo   - MiniWeb: http://localhost:8080/index.html
echo   - API Health: http://localhost:5000/api/health
echo.
echo To test the system:
echo   cd C:\Users\Dell\Downloads\miniweb-win32-20130309\miniweb\htdocs
echo   python test_system.py
echo.
echo Press any key to close...
pause >nul

