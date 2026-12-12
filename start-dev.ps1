# Convenience script to start both FastAPI backend (port 8000) and Next.js frontend (port 3000)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting Duolingo Clone Backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

Write-Host "Starting Duolingo Clone Frontend on http://localhost:3000 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev"
