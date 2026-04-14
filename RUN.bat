@echo off
REM Smart City Pollution Monitoring Dashboard - Startup Script
REM This script sets up and runs the entire application

echo.
echo ============================================
echo   SMART CITY POLLUTION DASHBOARD
echo   Startup Script
echo ============================================
echo.

REM Check if venv exists
if not exist "venv\" (
    echo [1/3] Creating virtual environment...
    python -m venv venv
    if errorlevel 1 (
        echo ERROR: Failed to create virtual environment
        echo Make sure Python is installed and in PATH
        pause
        exit /b 1
    )
)

REM Activate venv
echo [2/3] Activating virtual environment...
call venv\Scripts\activate.bat

REM Install/update dependencies
echo [3/3] Installing dependencies...
pip install -r requirements.txt >nul 2>&1

echo.
echo ============================================
echo   Setup Complete!
echo ============================================
echo.
echo Starting Flask Backend Server...
echo.
echo [*] Dashboard will be available at:
echo     http://localhost:5000
echo.
echo [*] In another terminal window, run:
echo     python opengl.py
echo.
echo [*] Press Ctrl+C to stop the server
echo.

REM Start Flask app
python app.py

pause
