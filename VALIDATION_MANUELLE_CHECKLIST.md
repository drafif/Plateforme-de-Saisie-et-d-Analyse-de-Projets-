# ✅ Étape 8 : Checklist de Validation Manuelle UI

## 📋 Objectif

Vérifier que la migration localStorage → MySQL est complète et fonctionnelle en testant tous les scénarios utilisateurs dans l'interface web.

---

## 🚀 Prérequis

Avant de commencer cette checklist :

- ✅ Étapes 1-6 terminées (base de données configurée, données importées, tests passés)
- ✅ Backend API lancé (http://localhost:5000)
- ✅ Frontend React lancé (http://localhost:3000)
- ✅ MySQL XAMPP actif
- ✅ Navigateur ouvert sur http://localhost:3000

---

## 🔐 Test 1 : Authentification Admin

**Comptes de test disponibles** :
- Admin : `admin@plateforme.tn` / `admin`
- User : `user@plateforme.tn` / `user`

### Actions :

1. [ ] **Login Admin**
   - Aller sur http://localhost:3000
   - Entrer : `admin@plateforme.tn` / `admin`
   - Cliquer sur "Se connecter"
   - ✅ Devrait rediriger vers le tableau de bord

2. [ ] **Vérifier le profil utilisateur**
   - En haut à droite : voir "Admin Plateforme"
   - Menu déroulant devrait afficher :
     - "Tableau de bord"
     - "Admin" (visible seulement pour les admins)
     - "Se déconnecter"

3. [ ] **Vérifier la persistance de session**
   - Rafraîchir la page (F5)
   - ✅ Devrait rester connecté (pas de redirection vers login)

---

## 📊 Test 2 : Affichage des Projets (Admin)

### Actions :

1. [ ] **Voir la liste des projets**
   - Sur le tableau de bord
   - ✅ Devrait afficher 5 projets :
     - 3 projets bilatéraux
     - 2 projets multilatéraux
   - Format des cartes : nom, type, dates, budget

2. [ ] **Filtrer par type**
   - Cliquer sur "Bilatéral"
   - ✅ Afficher uniquement 3 projets
   - Cliquer sur "Multilatéral"
   - ✅ Afficher uniquement 2 projets
   - Cliquer sur "Tous"
   - ✅ Afficher les 5 projets

3. [ ] **Recherche de projet**
   - Barre de recherche : taper "Coopération"
   - ✅ Filtrer en temps réel les projets correspondants
   - Effacer la recherche
   - ✅ Réafficher tous les projets

---

## ✏️ Test 3 : Création de Projet (Admin)

### Scénario A : Projet Bilatéral

1. [ ] **Créer un nouveau projet bilatéral**
   - Cliquer sur "+ Nouveau Projet"
   - Choisir "Bilatéral"
   - Remplir :
     - Nom : "Test Migration Bilatéral"
     - Acronyme : "TMB"
     - Date début : 2026-01-01
     - Date fin : 2026-12-31
     - Type : "Coopération technique"
     - Pays : "France"
     - Budget TND : 100000
   - Cliquer "Enregistrer"

2. [ ] **Vérifier la création**
   - ✅ Message de succès affiché
   - ✅ Projet apparaît dans la liste
   - ✅ Compteur de projets augmente

### Scénario B : Projet Multilatéral

1. [ ] **Créer un nouveau projet multilatéral**
   - "+ Nouveau Projet" → "Multilatéral"
   - Remplir :
     - Nom : "Test Migration Multilatéral"
     - Programme : "Programme Test"
     - Date début : 2026-06-01
     - Date fin : 2027-05-31
     - Type localisation : "National"
     - Budget : 200000 TND
   - "Enregistrer"

2. [ ] **Vérifier la création**
   - ✅ Projet créé visible dans la liste
   - Type affiché : "Multilatéral"

---

## 🔧 Test 4 : Modification de Projet (Admin)

1. [ ] **Modifier un projet existant**
   - Cliquer sur un projet (ex: "Test Migration Bilatéral")
   - Cliquer sur "Modifier"
   - Changer le nom en "Test Migration Bilatéral - Modifié"
   - Changer le budget à 150000
   - "Enregistrer"

2. [ ] **Vérifier la modification**
   - ✅ Message de succès
   - ✅ Modifications visibles dans la liste
   - ✅ Date "updatedAt" mise à jour

---

## 📝 Test 5 : Activités et Matériaux

### Test Activités :

1. [ ] **Voir les activités d'un projet**
   - Ouvrir un projet
   - Onglet "Activités"
   - ✅ Liste des activités affichée (si projet exemple)

2. [ ] **Ajouter une activité**
   - "Ajouter une activité"
   - Remplir :
     - Libellé : "Test Activité Migration"
     - Statut : "Planifiée"
     - Dates : 2026-02-01 → 2026-03-31
     - Bénéficiaires : 50
   - "Enregistrer"
   - ✅ Activité créée

3. [ ] **Modifier une activité**
   - Cliquer sur l'activité créée
   - Changer le statut en "Réalisée"
   - "Enregistrer"
   - ✅ Statut mis à jour

### Test Matériaux :

1. [ ] **Ajouter un matériau**
   - Onglet "Matériaux"
   - "Ajouter matériau"
   - Remplir :
     - Référence : "MAT-TEST-001"
     - Libellé : "Ordinateur portable test"
     - Quantité : 10
     - Prix unitaire : 2500
   - "Enregistrer"
   - ✅ Matériau créé

2. [ ] **Vérifier le calcul du total**
   - ✅ Total affiché : 25000 TND (10 × 2500)

---

## 🗑️ Test 6 : Suppression (Admin)

1. [ ] **Supprimer une activité**
   - Sélectionner une activité
   - Cliquer "Supprimer"
   - Confirmer
   - ✅ Activité supprimée

2. [ ] **Supprimer un matériau**
   - Similaire
   - ✅ Matériau supprimé

3. [ ] **Supprimer un projet**
   - Retour à la liste
   - Sélectionner "Test Migration Multilatéral"
   - "Supprimer"
   - Confirmer
   - ✅ Projet supprimé
   - ✅ Activités et matériaux supprimés en cascade

---

## ⚙️ Test 7 : Administration (Admin uniquement)

1. [ ] **Accéder à la page Admin**
   - Menu utilisateur → "Admin"
   - ✅ Page admin accessible

2. [ ] **Gérer les référentiels**
   - Onglet "Types bilatéraux"
   - Ajouter : "Test Type Migration"
   - "Enregistrer"
   - ✅ Type ajouté

3. [ ] **Créer un utilisateur**
   - Onglet "Utilisateurs"
   - "Créer utilisateur"
   - Remplir :
     - Email : `test@migration.tn`
     - Nom : "Test"
     - Prénom : "Migration"
     - Profil : "user"
     - Mot de passe : `test123`
   - "Enregistrer"
   - ✅ Utilisateur créé

4. [ ] **Voir le journal d'audit**
   - Onglet "Audit"
   - ✅ Liste des actions récentes :
     - Création de projets
     - Modifications
     - Suppressions
     - Export CSV (si testé)
   - Colonnes : Date, Utilisateur, Action, Projet, Description

---

## 👤 Test 8 : RBAC - Utilisateur Simple

1. [ ] **Déconnexion Admin**
   - Menu utilisateur → "Se déconnecter"
   - ✅ Redirection vers login

2. [ ] **Connexion utilisateur simple**
   - Login : `user@plateforme.tn` / `user`
   - ✅ Connexion réussie

3. [ ] **Vérifier les restrictions RBAC**
   - ✅ Menu "Admin" **non visible** (réservé aux admins)
   - ✅ Ne voit **que ses propres projets** (créés par lui)
   - ✅ Ne peut **pas modifier** les projets d'autres utilisateurs
   - ✅ Ne peut **pas supprimer** les projets d'autres utilisateurs

4. [ ] **Créer un projet en tant qu'utilisateur**
   - "+ Nouveau Projet"
   - Créer un projet bilatéral simple
   - ✅ Projet créé
   - ✅ `createdBy` = ID de l'utilisateur connecté

5. [ ] **Vérifier la visibilité croisée**
   - Se déconnecter
   - Se reconnecter en admin
   - ✅ Admin voit **tous les projets** (les siens + ceux de "user")

---

## 📤 Test 9 : Export CSV

1. [ ] **Export en tant qu'admin**
   - Aller sur le tableau de bord
   - Cliquer "Exporter CSV"
   - ✅ Fichier `export_projets_YYYY-MM-DD.csv` téléchargé
   - Ouvrir avec Excel/LibreOffice
   - ✅ Contenu : tous les projets avec colonnes complètes

2. [ ] **Vérifier l'entrée d'audit**
   - Menu Admin → Onglet "Audit"
   - ✅ Ligne d'exportation ajoutée avec :
     - Type : "exportation"
     - Utilisateur : admin
     - Description : "Export CSV de X projets"

---

## 🔄 Test 10 : Token JWT et Sécurité

### Test Refresh Token :

1. [ ] **Persistance de session longue durée**
   - Rester connecté 10 minutes (faire d'autres tests)
   - ✅ Pas de déconnexion automatique
   - Naviguer entre pages
   - ✅ Token rafraîchi automatiquement (Access Token expire après 7j, Refresh après 30j)

### Test Déconnexion et Blacklist :

1. [ ] **Déconnexion explicite**
   - Menu → "Se déconnecter"
   - ✅ Redirection vers login

2. [ ] **Vérifier la blacklist JWT**
   - Dans phpMyAdmin, ouvrir `jwt_blacklist`
   - ✅ Devrait contenir au moins une entrée (token révoqué)
   - Colonnes : `token_id`, `user_id`, `token_hash`, `expires_at`

3. [ ] **Token blacklisté invalide**
   - Essayer de réutiliser un ancien token (via DevTools → localStorage)
   - ✅ Devrait recevoir une erreur 401 Unauthorized

---

## 🌐 Test 11 : CORS et Requêtes API

1. [ ] **Vérifier les requêtes réseau**
   - F12 → Onglet "Network"
   - Recharger la page
   - Vérifier les requêtes API :
     - `GET /api/projects` → 200 OK
     - `POST /api/auth/login` → 200 OK
     - `GET /api/users/profile` → 200 OK
   - ✅ Headers CORS présents :
     - `Access-Control-Allow-Origin: http://localhost:3000`
     - `Access-Control-Allow-Credentials: true`

2. [ ] **Erreurs gérées proprement**
   - Essayer de créer un projet sans nom
   - ✅ Erreur de validation affichée (Zod)
   - Essayer de créer un projet avec des dates invalides
   - ✅ Message d'erreur clair

---

## 🧪 Test 12 : Performance et Stabilité

1. [ ] **Chargement rapide des projets**
   - Recharger le tableau de bord
   - ✅ Liste des projets affichée en < 2 secondes

2. [ ] **Navigation fluide**
   - Naviguer entre les pages (Dashboard → Admin → Projet → Dashboard)
   - ✅ Pas de lag, transitions fluides

3. [ ] **Pas de fuites mémoire**
   - Rester sur l'app 5 minutes
   - Créer/modifier quelques projets
   - ✅ Pas de ralentissements

---

## ✅ Récapitulatif Final

### Si tous les tests sont passés :

- ✅ Authentification fonctionnelle (JWT + Refresh Token)
- ✅ RBAC respecté (admin vs user)
- ✅ CRUD projets complet
- ✅ Activités et matériaux fonctionnels
- ✅ Administration (référentiels + utilisateurs)
- ✅ Journal d'audit enregistré
- ✅ Export CSV opérationnel
- ✅ Token blacklist fonctionne
- ✅ CORS et sécurité OK
- ✅ Performance satisfaisante

### Rapport final :

```
═══════════════════════════════════════════════════════════════
  ✅ MIGRATION localStorage → MySQL COMPLÉTÉE
═══════════════════════════════════════════════════════════════

Résultats :
  ✅ 8/8 étapes terminées
  ✅ 22 tests automatisés passés
  ✅ 12 scénarios de validation manuelle validés
  ✅ Base de données MySQL opérationnelle
  ✅ API Backend sécurisée (JWT + RBAC + Rate Limit)
  ✅ Frontend React connecté à l'API
  ✅ Données migrées et cohérentes

Statistiques :
  • 7 tables MySQL créées
  • 2 utilisateurs (admin + user)
  • 5+ projets actifs
  • 10+ activités
  • 28+ matériaux
  • Journal d'audit complet

🎉 La plateforme est prête pour la production !
```

---

## 📌 Actions Post-Migration (Optionnel)

Si tout fonctionne, vous pouvez :

1. **Nettoyer localStorage** (optionnel, les clés JWT doivent rester) :
   ```javascript
   localStorage.removeItem('p_users_list');
   localStorage.removeItem('p_projets_list');
   localStorage.removeItem('p_admin_settings');
   localStorage.removeItem('p_audit_logs');
   ```

2. **Configurer Redis** (pour rate limiting distribué en production)

3. **Générer des secrets JWT uniques pour la production**

4. **Configurer CORS pour l'URL de production**

5. **Activer `REDIS_OPTIONAL=false` en production**

6. **Backup MySQL réguliers**

---

## 💬 Confirmation

Une fois tous les tests validés, confirmer avec :

✅ **"Étape 8 terminée - Tous les tests manuels passés"**

Ou signaler les problèmes rencontrés : **"Étape 8 - Erreur sur [scénario] : [description]"**
