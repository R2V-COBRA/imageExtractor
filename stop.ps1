# Stop Script for Gemini Image Text Extractor
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Stopping Gemini Image Extractor" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Stopping backend container..." -ForegroundColor Yellow
docker-compose down

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Backend stopped successfully!" -ForegroundColor Green
} else {
    Write-Host "⚠️  Backend may have been already stopped" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  All services stopped" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "To start again, run: .\start.ps1" -ForegroundColor Cyan
