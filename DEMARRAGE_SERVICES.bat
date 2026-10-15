@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════════════════════
echo   ÉTAPE 7 : Démarrage des Services
echo ═══════════════════════════════════════════════════════════════
echo.
echo Cette étape va démarrer:
echo   • Backend API (Express + Prisma) sur http://localhost:5000
echo   • Frontend React (Vite) sur http://localhost:3000
echo.
echo ⚠️  IMPORTANT : 2 terminaux seront ouverts
echo    NE PAS LES FERMER pendant l'utilisation de l'application
echo.
pause

echo.
echo 📡 Démarrage du Backend API...
echo.
start "Backend API - Port 5000" cmd /k "cd /d "%~dp0backend" && echo Backend API démarré && echo URL: http://localhost:5000/api/health && echo. && npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo 🌐 Démarrage du Frontend React...
echo.
start "Frontend React - Port 3000" cmd /k "cd /d "%~dp0" && echo Frontend React démarré && echo URL: http://localhost:3000 && echo. && npm run dev"

echo.
echo ═══════════════════════════════════════════════════════════════
echo   ✅ Services en cours de démarrage...
echo ═══════════════════════════════════════════════════════════════
echo.
echo 📡 Backend API : http://localhost:5000/api/health
echo 🌐 Frontend    : http://localhost:3000
echo.
echo Attendez 10-15 secondes que les services démarrent, puis:
echo.
echo 1. Ouvrir le navigateur à : http://localhost:3000
echo 2. Se connecter avec : admin@plateforme.tn / admin
echo 3. Vérifier que les projets s'affichent
echo.
echo Pour arrêter : Fermer les 2 terminaux Backend et Frontend
echo.
pause
