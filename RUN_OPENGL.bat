@echo off
REM Start OpenGL Visualization
REM Run this AFTER running RUN.bat (Flask backend)

echo.
echo ============================================
echo   SMART CITY POLLUTION DASHBOARD
echo   OpenGL 3D Visualization
echo ============================================
echo.
echo Make sure Flask backend is running!
echo (Run RUN.bat first, then this script)
echo.
echo Starting OpenGL visualization...
echo.

call venv\Scripts\activate.bat
python opengl.py

pause
