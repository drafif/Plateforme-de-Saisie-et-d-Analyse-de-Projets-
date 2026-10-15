@echo off
echo ========================================
echo   Migration Prisma - Base de donnees
echo ========================================
echo.

cd /d "%~dp0"

echo Verification de MySQL...
tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I /N "mysqld.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo [OK] MySQL est en cours d'execution
) else (
    echo [ERREUR] MySQL n'est pas en cours d'execution!
    echo Veuillez demarrer MySQL via XAMPP Control Panel
    pause
    exit /b 1
)

echo.
echo Application des migrations Prisma...
call npx prisma migrate deploy
if errorlevel 1 (
    echo [ERREUR] Echec des migrations
    pause
    exit /b 1
)

echo.
echo [OK] Migrations appliquees avec succes!
echo.
echo Verification de la connexion...
call npm run db:verify
if errorlevel 1 (
    echo [ATTENTION] La verification a echoue
    pause
    exit /b 1
)

echo.
echo ========================================
echo   Migration terminee avec succes!
echo ========================================
pause
