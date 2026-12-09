@echo off
setlocal

set "PORT=3000"
if not "%~1"=="" set "PORT=%~1"

set "FOUND=0"

for /f "tokens=5" %%P in ('netstat -ano -p tcp ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    if not defined SEEN_%%P (
        set "SEEN_%%P=1"
        set "FOUND=1"

        tasklist /FI "PID eq %%P" /NH 2>nul | findstr /I "node" >nul
        if errorlevel 1 (
            echo [SKIP] PID %%P on port %PORT% is not a Node.js process.
        ) else (
            echo [STOP] Node.js PID %%P on port %PORT% ...
            taskkill /PID %%P /F >nul 2>&1
            if errorlevel 1 (
                echo [FAIL] Could not stop PID %%P. Try running as administrator.
            ) else (
                echo [OK] PID %%P stopped.
            )
        )
    )
)

if "%FOUND%"=="0" (
    echo [INFO] No server is listening on port %PORT%.
) else (
    echo Done.
)

"%SystemRoot%\System32\ping.exe" -n 4 127.0.0.1 >nul
endlocal
