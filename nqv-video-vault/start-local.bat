@echo off
setlocal
cd /d "%~dp0"
set PORT=8765
where py >nul 2>nul
if not errorlevel 1 (
  start "NQV Video Vault server" cmd /k py -m http.server %PORT% --bind 0.0.0.0
) else (
  where python >nul 2>nul
  if not errorlevel 1 (
    start "NQV Video Vault server" cmd /k python -m http.server %PORT% --bind 0.0.0.0
  ) else (
    echo Khong tim thay Python. Cai Python 3 roi chay lai.
    pause
    exit /b 1
  )
)
timeout /t 2 >nul
start "" "http://localhost:%PORT%/"
echo.
echo NQV Video Vault dang chay tai http://localhost:%PORT%/
echo Tren dien thoai cung Wi-Fi: chay ipconfig, tim IPv4 cua Wi-Fi va mo http://DIA-CHI-IP:%PORT%/
echo Khong dong cua so server khi dang su dung. Dung server bang Ctrl+C.
echo Chi dung trong mang Wi-Fi rieng cua ban.
echo.
endlocal