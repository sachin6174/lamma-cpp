@echo off
title DeepSeek-R1-32B Local Agent
cd /d "%~dp0"
echo Check if Ollama is running...
curl -s http://localhost:11434/api/tags >nul
if %errorlevel% neq 0 (
    echo [ERROR] Ollama does not seem to be running! 
    echo Please start Ollama first and try again.
    pause
    exit /b
)

echo Ollama is running. Starting Agent...
node agent.js
pause
