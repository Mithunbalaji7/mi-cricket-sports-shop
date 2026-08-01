@echo off
REM =====================================================================
REM start.bat
REM ---------
REM Installs the one Python dependency (mysql-connector-python) and
REM starts the MI Cricket Sports Shop backend on Windows.
REM
REM Before running this, make sure you have:
REM   1. Python 3.9+ installed and on PATH
REM   2. MySQL Server running
REM   3. Loaded database\schema.sql and database\seed.sql into MySQL
REM   4. Run backend\create_admin.py once to set the admin password
REM
REM See README.md for full setup instructions.
REM =====================================================================

cd /d "%~dp0"

echo ============================================
echo  MI CRICKET SPORTS SHOP - Starting Backend
echo ============================================

echo.
echo [1/2] Installing Python dependencies...
pip install -r requirements.txt

echo.
echo [2/2] Starting server on http://localhost:8000 ...
echo       Open http://localhost:8000/index.html in your browser.
echo       Press CTRL+C to stop the server.
echo.

cd backend
python server.py

pause
