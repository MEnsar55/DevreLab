@echo off
chcp 65001 >nul
cd /d "%~dp0"
curl -s -o nul -m 2 http://localhost:5180/ && (start "" http://localhost:5180/ & exit /b 0)
where node >nul 2>nul || (echo Node.js gerekli: https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install
if not exist dist call npm run build
echo DevreLab aciliyor... Bu pencereyi kapatirsan uygulama durur.
call npx vite preview --port 5180 --strictPort --open
pause
