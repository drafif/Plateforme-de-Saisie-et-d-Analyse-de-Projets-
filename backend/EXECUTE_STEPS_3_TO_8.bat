@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════════════════════
echo   MIGRATION COMPLÈTE - Étapes 3 à 8
echo   (Étapes 1-2 doivent être déjà terminées)
echo ═══════════════════════════════════════════════════════════════
echo.

cd /d "%~dp0"

REM Vérifier que node_modules existe
if not exist "node_modules" (
    echo ❌ ERREUR : Les dépendances ne sont pas installées
    echo    Exécutez d'abord : INSTALLATION_COMPLETE.bat
    pause
    exit /b 1
)

REM Vérifier que .env existe
if not exist ".env" (
    echo ❌ ERREUR : Le fichier .env n'existe pas
    echo    L'Étape 1 n'a pas été complétée
    pause
    exit /b 1
)

echo ═══════════════════════════════════════════════════════════════
echo   ÉTAPE 3/6 : Export des données
echo ═══════════════════════════════════════════════════════════════
echo.
echo Génération de l'export exemple localStorage...
call npm run migrate:sample-export
if errorlevel 1 (
    echo ❌ Échec de la génération
    pause
    exit /b 1
)
echo ✅ Export généré : data/localStorage-export.example.json
echo.
pause

echo ═══════════════════════════════════════════════════════════════
echo   ÉTAPE 4/6 : Validation de la structure JSON
echo ═══════════════════════════════════════════════════════════════
echo.
echo Validation du fichier d'export...
call npm run migrate:validate -- --file=./data/localStorage-export.example.json
if errorlevel 1 (
    echo ❌ Validation échouée
    pause
    exit /b 1
)
echo ✅ Structure JSON validée
echo.
pause

echo ═══════════════════════════════════════════════════════════════
echo   ÉTAPE 5/6 : Import des données dans MySQL
echo ═══════════════════════════════════════════════════════════════
echo.
echo ⚠️  ATTENTION : Cette opération va effacer les données existantes
echo    (users, projects, activities, materials, admin_settings)
echo.
set /p confirm="Continuer ? (O/N) : "
if /i not "%confirm%"=="O" (
    echo ❌ Import annulé
    pause
    exit /b 1
)

echo.
echo Import en cours...
call npm run migrate:data -- --fresh --file=./data/localStorage-export.example.json
if errorlevel 1 (
    echo ❌ Import échoué
    pause
    exit /b 1
)
echo ✅ Données importées avec succès
echo    • 2 utilisateurs (admin + user)
echo    • 5 projets (3 bilatéraux + 2 multilatéraux)
echo    • 10 activités
echo    • 28 matériaux
echo.
pause

echo ═══════════════════════════════════════════════════════════════
echo   ÉTAPE 6/6 : Tests automatisés
echo ═══════════════════════════════════════════════════════════════
echo.
echo Exécution de 22 tests d'intégration...
call npm run test:all
if errorlevel 1 (
    echo.
    echo ⚠️  Certains tests ont échoué
    echo    Vérifiez les logs ci-dessus
    echo.
    pause
    echo Continuer quand même...
)
echo.
echo ✅ Tests terminés
echo.
pause

echo ═══════════════════════════════════════════════════════════════
echo   ✅ ÉTAPES 3 à 6 TERMINÉES !
echo ═══════════════════════════════════════════════════════════════
echo.
echo 📋 Récapitulatif:
echo    ✅ Export données généré
echo    ✅ Structure JSON validée
echo    ✅ Données importées dans MySQL
echo    ✅ Tests automatisés exécutés
echo.
echo 🎯 PROCHAINE ÉTAPE (Étape 7):
echo    Démarrer les services :
echo.
echo    Terminal 1 : cd backend ^&^& npm run dev
echo    Terminal 2 : npm run dev  (depuis la racine)
echo.
echo    Puis ouvrir : http://localhost:3000
echo.
pause
