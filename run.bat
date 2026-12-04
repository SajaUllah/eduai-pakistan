@echo off
title EduAI Pakistan
cd /d "%~dp0"
echo.
echo   Starting EduAI Pakistan...
echo   Open http://127.0.0.1:8000 in your browser.
echo   Demo login: demo@eduai.pk / demo12345
echo.
python backend\app.py
echo.
echo Server stopped.
pause
