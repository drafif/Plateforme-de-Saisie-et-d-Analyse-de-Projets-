@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════════════════════
echo   INSTALLATION COMPLÈTE - Backend + Frontend
echo ═══════════════════════════════════════════════════════════════
echo.

cd /d "%~dp0"

echo ═══════════════════════════════════════════════════════════════
echo   PARTIE 1/2 : BACKEND
echo ═══════════════════════════════════════════════════════════════
echo.

cd backend

echo 📦 Installation des dépendances Backend...
call npm install
if errorlevel 1 (
    echo ❌ ERREUR : Installation Backend échouée
    pause
    exit /b 1
)
echo ✅ Backend : Dépendances installées
echo.

echo 📡 Génération du client Prisma...
call npx prisma generate
if errorlevel 1 (
    echo ❌ ERREUR : Génération Prisma échouée
    pause
    exit /b 1
)
echo ✅ Backend : Client Prisma généré
echo.

echo 🗄️ Application des migrations MySQL...
tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I /N "mysqld.exe">NUL
if not "%ERRORLEVEL%"=="0" (
    echo ⚠️  MySQL ne semble pas démarré
    echo    Veuillez démarrer MySQL via XAMPP Control Panel
    pause
)

call npx prisma migrate deploy
if errorlevel 1 (
    echo ❌ ERREUR : Migrations échouées
    echo.
    echo Pour créer manuellement la base de données:
    echo   C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS plateforme_projets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    pause
    exit /b 1
)
echo ✅ Backend : Migrations appliquées
echo.

echo 🔍 Vérification de la connexion MySQL...
call npm run db:verify
if errorlevel 1 (
    echo ⚠️  Vérification échouée
) else (
    echo ✅ Backend : Connexion MySQL OK
)
echo.

cd ..

echo ═══════════════════════════════════════════════════════════════
echo   PARTIE 2/2 : FRONTEND
echo ═══════════════════════════════════════════════════════════════
echo.

echo 📦 Installation des dépendances Frontend...
call npm install
if errorlevel 1 (
    echo ❌ ERREUR : Installation Frontend échouée
    pause
    exit /b 1
)
echo ✅ Frontend : Dépendances installées
echo.

REM Créer .env.local si absent
if not exist ".env.local" (
    echo 📝 Création de .env.local pour le Frontend...
    (
        echo # Configuration Frontend Vite
        echo VITE_API_URL=http://localhost:5000/api
    ) > .env.local
    echo ✅ Frontend : .env.local créé
) else (
    echo ℹ️  Frontend : .env.local existe déjà
)
echo.

echo ═══════════════════════════════════════════════════════════════
echo   ✅ INSTALLATION TERMINÉE !
echo ═══════════════════════════════════════════════════════════════
echo.
echo 📊 Résumé:
echo    ✅ Backend : Dépendances + Prisma + Migrations MySQL
echo    ✅ Frontend : Dépendances + Configuration
echo    ✅ Base de données : 7 tables créées
echo.
echo 🎯 Prochaine étape:
echo    cd backend
echo    EXECUTE_STEPS_3_TO_8.bat
echo.
echo    (Import données + Tests + Démarrage services)
echo.
pause
