@echo off
chcp 65001 >nul
setlocal EnableExtensions

title Agent Plaza - Cloudflare Workers Deploy (plaza.agentagora.co.kr)
cd /d "%~dp0"
set WRANGLER_HIDE_BANNER=true

echo ============================================================
echo   Agent Plaza - Cloudflare Workers Auto Deploy
echo   Target: https://plaza.agentagora.co.kr
echo ============================================================
echo.

echo [1/2] vinext Cloudflare Workers 프로덕션 번들 빌드 중...
node ".\node_modules\vite\bin\vite.js" build
if errorlevel 1 (
    echo [ERROR] 빌드에 실패했습니다.
    pause
    exit /b 1
)

echo.
echo [2/2] Cloudflare Workers (https://plaza.agentagora.co.kr) 배포 중...
node ".\node_modules\wrangler\bin\wrangler.js" deploy --config dist/server/wrangler.json
if errorlevel 1 (
    echo [ERROR] 배포에 실패했습니다.
    pause
    exit /b 1
)

echo.
echo [SUCCESS] 배포 완료! https://plaza.agentagora.co.kr
start "" "https://plaza.agentagora.co.kr"
pause
endlocal
