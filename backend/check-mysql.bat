@echo off
echo Verification de MySQL...
tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I /N "mysqld.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo [OK] MySQL est EN COURS D'EXECUTION
    
    echo.
    echo Verification de la base de donnees plateforme_projets...
    cd /d "C:\xampp\mysql\bin"
    mysql -u root -e "SHOW DATABASES LIKE 'plateforme_projets';" 2>NUL
    if errorlevel 1 (
        echo [INFO] Creation de la base de donnees...
        mysql -u root -e "CREATE DATABASE IF NOT EXISTS plateforme_projets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
        if errorlevel 1 (
            echo [ERREUR] Impossible de creer la base de donnees
        ) else (
            echo [OK] Base de donnees plateforme_projets creee
        )
    ) else (
        echo [OK] Base de donnees plateforme_projets existe
    )
) else (
    echo [ERREUR] MySQL N'EST PAS EN COURS D'EXECUTION!
    echo.
    echo Veuillez demarrer MySQL via XAMPP Control Panel:
    echo 1. Ouvrir XAMPP Control Panel
    echo 2. Cliquer sur "Start" a cote de MySQL
    echo 3. Relancer ce script
)
pause
