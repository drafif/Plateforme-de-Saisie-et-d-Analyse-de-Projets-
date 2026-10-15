@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════════════════════
echo   INSTALLATION COMPLÈTE - Backend Migration MySQL
echo ═══════════════════════════════════════════════════════════════
echo.

cd /d "%~dp0"

echo 📦 Étape 1/3 : Installation des dépendances NPM...
echo.
call npm install
if errorlevel 1 (
    echo.
    echo ❌ ERREUR : L'installation des dépendances a échoué
    echo.
    echo Vérifications:
    echo   • Node.js est-il installé ? (node --version)
    echo   • npm est-il installé ? (npm --version)
    echo.
    pause
    exit /b 1
)

echo.
echo ✅ Dépendances installées
echo.
echo.
echo 📡 Étape 2/3 : Génération du client Prisma...
echo.
call npx prisma generate
if errorlevel 1 (
    echo ❌ ERREUR : Génération du client Prisma échouée
    pause
    exit /b 1
)

echo.
echo ✅ Client Prisma généré
echo.
echo.
echo 🗄️ Étape 3/3 : Application des migrations MySQL...
echo.

REM Vérifier MySQL
tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I /N "mysqld.exe">NUL
if not "%ERRORLEVEL%"=="0" (
    echo ⚠️  ATTENTION : MySQL ne semble pas démarré
    echo    Veuillez démarrer MySQL via XAMPP Control Panel
    echo.
    pause
    echo    Tentative de migration quand même...
    echo.
)

call npx prisma migrate deploy
if errorlevel 1 (
    echo.
    echo ❌ ERREUR : Les migrations ont échoué
    echo.
    echo Causes possibles:
    echo   • MySQL n'est pas démarré (XAMPP Control Panel)
    echo   • Fichier .env mal configuré
    echo   • Base de données inaccessible
    echo.
    echo Pour créer manuellement la base de données:
    echo   C:\xampp\mysql\bin\mysql.exe -u root -e "CREATE DATABASE IF NOT EXISTS plateforme_projets CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    echo.
    pause
    exit /b 1
)

echo.
echo ✅ Migrations appliquées avec succès!
echo.
echo.
echo 🔍 Vérification de la connexion...
call npm run db:verify
if errorlevel 1 (
    echo ⚠️  La vérification a rencontré un problème
) else (
    echo ✅ Connexion vérifiée
)

echo.
echo ═══════════════════════════════════════════════════════════════
echo   ✅ INSTALLATION TERMINÉE AVEC SUCCÈS!
echo ═══════════════════════════════════════════════════════════════
echo.
echo 📋 Tables créées dans MySQL (plateforme_projets):
echo    1. users
echo    2. projects
echo    3. activities
echo    4. materials
echo    5. admin_settings
echo    6. audit_logs
echo    7. jwt_blacklist
echo.
echo 🎯 Prochaine étape: Migration des données
echo    (voir MIGRATION_GUIDE.md)
echo.
pause
