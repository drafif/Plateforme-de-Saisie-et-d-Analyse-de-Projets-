/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Project, AdminSettings, ProjectBilateral, ProjectMultilateral, User, AuditLogEntry } from './types';
import { DEFAULT_ADMIN_SETTINGS, INITIAL_PROJECT_DATA, INITIAL_USER_DATA, migrateProjectActivities, migrateUsers } from './data';
import {
  loadAuditLogs,
  saveAuditLogs,
  createAuditEntry,
  buildCreationDescription,
  buildModificationDescription,
  buildDeletionDescription,
  getProjectLabel
} from './auditLog';
import Dashboard from './components/Dashboard';
import ProjectFormBilateral from './components/ProjectFormBilateral';
import ProjectFormMultilateral from './components/ProjectFormMultilateral';
import AdminConfig from './components/AdminConfig';
import Login from './components/Login';
import AdvancedSearch from './components/AdvancedSearch';
import { 
  Building2, BarChart3, Edit3, Settings, Database, 
  GitBranch, ShieldCheck, Check, AlertCircle, Sparkles, HelpCircle, LogOut, Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import platformLogo from '@/img/logoV1.png';

export default function App() {
  // Global States persisted in localStorage
  const [projects, setProjects] = useState<Project[]>([]);
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_ADMIN_SETTINGS);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  
  // Navigation active tab: 'dashboard' | 'search' | 'saisie' | 'admin'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'search' | 'saisie' | 'admin'>('dashboard');

  // Open project drawer from advanced search
  const [preOpenProjectId, setPreOpenProjectId] = useState<string | null>(null);
  
  // Saisie specific states: 'selection' | 'bilateral' | 'multilateral'
  const [saisieType, setSaisieType] = useState<'selection' | 'bilateral' | 'multilateral'>('selection');

  // Editing state for projects
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Success Notification banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Initial Load from LocalStorage
  useEffect(() => {
    try {
      const storedProjects = localStorage.getItem('p_projets_list');
      if (storedProjects) {
        setProjects(migrateProjectActivities(JSON.parse(storedProjects)));
      } else {
        setProjects(INITIAL_PROJECT_DATA);
        localStorage.setItem('p_projets_list', JSON.stringify(INITIAL_PROJECT_DATA));
      }

      const storedSettings = localStorage.getItem('p_admin_settings');
      if (storedSettings) {
        setSettings(JSON.parse(storedSettings));
      } else {
        setSettings(DEFAULT_ADMIN_SETTINGS);
        localStorage.setItem('p_admin_settings', JSON.stringify(DEFAULT_ADMIN_SETTINGS));
      }

      const storedUsers = localStorage.getItem('p_users_list');
      if (storedUsers) {
        setUsers(migrateUsers(JSON.parse(storedUsers)));
      } else {
        setUsers(INITIAL_USER_DATA);
        localStorage.setItem('p_users_list', JSON.stringify(INITIAL_USER_DATA));
      }

      const storedCurrentUser = localStorage.getItem('p_current_user');
      if (storedCurrentUser) {
        setCurrentUser(JSON.parse(storedCurrentUser));
      }

      setAuditLogs(loadAuditLogs());
    } catch (e) {
      console.error("Erreur de chargement du localStorage, fallback aux graines.");
      setProjects(INITIAL_PROJECT_DATA);
      setSettings(DEFAULT_ADMIN_SETTINGS);
      setUsers(INITIAL_USER_DATA);
    }
  }, []);

  const handlePreOpenConsumed = useCallback(() => setPreOpenProjectId(null), []);

  // Show customized temporal toast
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const refreshAuditLogs = useCallback(() => {
    setAuditLogs(loadAuditLogs());
  }, []);

  // Recharger les logs à la connexion et à l'ouverture du panneau admin (même principe que les projets)
  useEffect(() => {
    if (activeTab === 'admin' && currentUser?.profile === 'admin') {
      refreshAuditLogs();
    }
  }, [activeTab, currentUser?.profile, refreshAuditLogs]);

  // Handler for login success
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('p_current_user', JSON.stringify(user));
    setAuditLogs(loadAuditLogs());
    try {
      const storedProjects = localStorage.getItem('p_projets_list');
      if (storedProjects) {
        setProjects(migrateProjectActivities(JSON.parse(storedProjects)));
      }
    } catch {
      /* conserver l'état projets actuel */
    }
    triggerToast(`👋 Bienvenue, ${user.firstName} ${user.lastName} !`);
  };

  // Handler for logout
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('p_current_user');
    setActiveTab('dashboard');
    setSaisieType('selection');
    setEditingProject(null);
  };

  // Handler to update users
  const handleUpdateUsers = (newUsers: User[]) => {
    setUsers(newUsers);
    localStorage.setItem('p_users_list', JSON.stringify(newUsers));
    if (currentUser) {
      const refreshed = newUsers.find((u) => u.id === currentUser.id);
      if (refreshed) {
        setCurrentUser(refreshed);
        localStorage.setItem('p_current_user', JSON.stringify(refreshed));
      }
    }
  };

  // Handler to update administrator options
  const handleUpdateSettings = (newSettings: AdminSettings, options?: { silent?: boolean }) => {
    setSettings(newSettings);
    localStorage.setItem('p_admin_settings', JSON.stringify(newSettings));
    if (!options?.silent) {
      triggerToast("⚙️ Les options administratives ont été appliquées avec succès !");
    }
  };

  const recordAudit = useCallback((partial: Omit<AuditLogEntry, 'id' | 'timestamp' | 'userId' | 'userDisplayName'>) => {
    if (!currentUser) return;
    const entry = createAuditEntry(partial, currentUser);
    const current = loadAuditLogs();
    const updated = [entry, ...current];
    saveAuditLogs(updated);
    setAuditLogs(updated);
  }, [currentUser]);

  // Handler to save new or modified project
  const handleSaveProject = (savedProject: Project) => {
    let updated: Project[];
    if (editingProject) {
      const finalProject = {
        ...savedProject,
        id: editingProject.id,
        createdAt: editingProject.createdAt
      } as Project;
      updated = projects.map(p =>
        p.id === editingProject.id ? finalProject : p
      );
      recordAudit({
        actionType: 'modification',
        projectId: finalProject.id,
        projectLabel: getProjectLabel(finalProject),
        description: buildModificationDescription(editingProject, finalProject)
      });
      triggerToast(`💾 Projet mis à jour : ${savedProject.type === 'bilateral' ? (savedProject as ProjectBilateral).acronym : (savedProject as ProjectMultilateral).name} a été enregistré !`);
    } else {
      updated = [savedProject, ...projects];
      recordAudit({
        actionType: 'creation',
        projectId: savedProject.id,
        projectLabel: getProjectLabel(savedProject),
        description: buildCreationDescription(savedProject)
      });
      triggerToast(`🎉 Projet enregistré : ${savedProject.type === 'bilateral' ? (savedProject as ProjectBilateral).acronym : (savedProject as ProjectMultilateral).name} est disponible !`);
    }
    setProjects(updated);
    localStorage.setItem('p_projets_list', JSON.stringify(updated));
    
    // reset form state and redirect to dashboard
    setEditingProject(null);
    setSaisieType('selection');
    setActiveTab('dashboard');
  };

  // Handler to delete project
  const handleDeleteProject = (id: string) => {
    const projectToDelete = projects.find(p => p.id === id);
    if (projectToDelete) {
      recordAudit({
        actionType: 'suppression',
        projectId: projectToDelete.id,
        projectLabel: getProjectLabel(projectToDelete),
        description: buildDeletionDescription(projectToDelete)
      });
    }
    const updated = projects.filter(p => p.id !== id);
    setProjects(updated);
    localStorage.setItem('p_projets_list', JSON.stringify(updated));
    triggerToast(`🗑️ Projet ${id.toUpperCase()} retiré définitivement.`);
  };

  // Handler to initiate edit project
  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setSaisieType(project.type);
    setActiveTab('saisie');
  };

  // Render main sub view based on selected tab
  const renderSubView = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <motion.div
            key="v-dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <Dashboard 
              projects={projects} 
              onDeleteProject={handleDeleteProject} 
              onEditProject={handleEditProject}
              preOpenProjectId={preOpenProjectId}
              onPreOpenConsumed={handlePreOpenConsumed}
              currentUser={currentUser}
              auditLogs={auditLogs}
              onRecordAudit={recordAudit}
            />
          </motion.div>
        );

      case 'search':
        return (
          <motion.div
            key="v-search"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <AdvancedSearch
              projects={projects}
              onOpenProject={(project) => {
                setPreOpenProjectId(project.id);
                setActiveTab('dashboard');
              }}
            />
          </motion.div>
        );

      case 'saisie':
        if (saisieType === 'bilateral') {
          return (
            <motion.div
              key="v-form-bil"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <ProjectFormBilateral 
                settings={settings} 
                projectToEdit={editingProject as ProjectBilateral}
                onSave={handleSaveProject} 
                onUpdateSettings={handleUpdateSettings}
                canManageReferentials={currentUser.profile === 'admin'}
                onCancel={() => {
                  setSaisieType('selection');
                  setEditingProject(null);
                }} 
              />
            </motion.div>
          );
        } else if (saisieType === 'multilateral') {
          return (
            <motion.div
              key="v-form-mul"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
            >
              <ProjectFormMultilateral 
                settings={settings} 
                projectToEdit={editingProject as ProjectMultilateral}
                onSave={handleSaveProject} 
                onUpdateSettings={handleUpdateSettings}
                canManageReferentials={currentUser.profile === 'admin'}
                onCancel={() => {
                  setSaisieType('selection');
                  setEditingProject(null);
                }} 
              />
            </motion.div>
          );
        } else {
          // Selector page
          return (
            <motion.div
              key="v-form-sel"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              <div className="bg-white p-6 md:p-8 rounded-xl border border-slate-200 text-center space-y-4 shadow-sm">
                <div className="inline-flex p-3.5 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Database className="h-6 w-6" />
                </div>
                <div className="max-w-md mx-auto space-y-2">
                  <h3 className="text-xl font-bold font-display text-slate-900 tracking-tight">Quel type de fiche projet souhaitez-vous consigner ?</h3>
                  <p className="text-sm text-slate-500">
                    Chaque type de projet possède un processus de validation, de localisation et de reporting spécifique.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="saisie-selector-cards">
                
                {/* option 1: Bilatéral */}
                <div 
                  id="card-select-bilateral"
                  onClick={() => setSaisieType('bilateral')}
                  className="bg-white hover:bg-slate-50 p-6 rounded-xl border border-slate-200 hover:border-indigo-600 hover:shadow-lg hover:shadow-indigo-50/20 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between text-left space-y-6 group"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 font-bold rounded-md text-[10px] bg-slate-100 text-slate-700 tracking-wider uppercase font-semibold">
                        Saisie Projets Bilatéraux
                      </span>
                      <GitBranch className="h-5 w-5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-lg font-bold font-display text-slate-900">📊 Fiche de Projet Bilatérale</h4>
                      <p className="text-xs text-slate-500 leading-relaxed font-normal">
                        Saisie de projet avec classification géographique par continent et pays dépendant. Intègre un budget dinar et devise, les domaines concernés et des activités indexées automatiquement.
                      </p>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                    <span>Ouvrir le formulaire</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>

                {/* option 2: Multilatéral */}
                <div 
                  id="card-select-multilateral"
                  onClick={() => setSaisieType('multilateral')}
                  className="bg-white hover:bg-slate-50 p-6 rounded-xl border border-slate-200 hover:border-indigo-600 hover:shadow-lg hover:shadow-indigo-50/20 hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between text-left space-y-6 group"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="px-3 py-1 font-bold rounded-md text-[10px] bg-slate-100 text-slate-700 tracking-wider uppercase font-semibold">
                        Saisie Projets Multilatéraux
                      </span>
                      <Building2 className="h-5 w-5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-lg font-bold font-display text-slate-900">🌍 Fiche de Projet Multilatérale</h4>
                      <p className="text-xs text-slate-500 leading-relaxed font-normal">
                        Saisie de budget structuré, avec restriction géographique Tunisie (Gouvernorats, Délégations, Municipalités). Inclut le département porteur, un chef de projet, objectifs d'impact, résultats attendus multiples et calendrier d'activités précis.
                      </p>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
                    <span>Ouvrir le formulaire</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </div>

              </div>
            </motion.div>
          );
        }

      case 'admin':
        if (currentUser?.profile !== 'admin') {
          return (
            <div className="bg-red-50 border border-red-200 p-6 rounded-xl text-center space-y-3">
              <ShieldCheck className="h-10 w-10 text-red-500 mx-auto" />
              <h3 className="text-lg font-bold text-red-800">Accès Refusé</h3>
              <p className="text-sm text-red-650">Vous n'avez pas les autorisations nécessaires pour accéder à cette page.</p>
            </div>
          );
        }
        return (
          <motion.div
            key="v-admin"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <AdminConfig 
              settings={settings} 
              onUpdateSettings={handleUpdateSettings} 
              users={users}
              onUpdateUsers={handleUpdateUsers}
              currentUser={currentUser}
              auditLogs={auditLogs}
              onRefreshAuditLogs={refreshAuditLogs}
            />
          </motion.div>
        );

      default:
        return null;
    }
  };

  // Redirect if logged out or if user tries to bypass tabs
  if (!currentUser) {
    return <Login users={users} onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans" id="applet-frame">
      
      {/* Header + barre de navigation (sticky groupés) */}
      <div id="app-sticky-header-nav">
        <header className="bg-white border-b border-slate-200 shadow-xs" id="main-navbar-bar">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo representation */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-xl shadow-md shadow-indigo-100 overflow-hidden flex items-center justify-center bg-white">
              <img
                src={platformLogo}
                alt="Logo du ministère de la jeunesse et des sports"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 font-display">
                Plateforme de Saisie et d'Analyse de Projets
              </h1>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>Outil National de Suivi & Reporting</span>
              </p>
            </div>
          </div>

          {/* Quick status information & User Section */}
          <div className="flex items-center gap-4">
            
            {/* User Session Info */}
            <div className="flex items-center gap-2.5 bg-slate-55 px-3 py-1.5 rounded-xl border border-slate-200">
              <div className="text-right">
                <span className="block text-xs font-bold text-slate-800">
                  {currentUser.firstName} {currentUser.lastName}
                </span>
                <span className="block text-[9px] font-semibold text-slate-450 uppercase tracking-tight">
                  {currentUser.position} • {currentUser.profile === 'admin' ? 'Administrateur' : 'Utilisateur'}
                </span>
              </div>
              <span className={`h-2 w-2 rounded-full shrink-0 ${currentUser.profile === 'admin' ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'}`} />
            </div>

            {/* Logout Button */}
            <button
              id="btn-logout"
              onClick={handleLogout}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-xl cursor-pointer transition-colors"
              title="Se déconnecter de la session"
            >
              <LogOut className="h-4 w-4" />
            </button>
            
          </div>

        </div>
      </header>

      {/* Nav tabs — espacement supérieur via .navbar (10px) */}
      <nav className="navbar bg-slate-50 border-b border-slate-200/80 shadow-sm" id="main-navigation-wrapper">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex border-b border-slate-200/80" id="main-navigation-tabs">
          <button
            id="tab-btn-dashboard"
            onClick={() => {
              setActiveTab('dashboard');
              setSaisieType('selection');
              setEditingProject(null);
            }}
            className={`flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Tableau de Bord & Analyses</span>
          </button>

          <button
            id="tab-btn-search"
            onClick={() => {
              setActiveTab('search');
              setSaisieType('selection');
              setEditingProject(null);
            }}
            className={`flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
              activeTab === 'search'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Search className="h-4 w-4" />
            <span>Recherche Avancée</span>
          </button>

          <button
            id="tab-btn-saisie"
            onClick={() => {
              setActiveTab('saisie');
              if (!editingProject) {
                setSaisieType('selection');
              }
            }}
            className={`flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
              activeTab === 'saisie'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Edit3 className="h-4 w-4" />
            <span>
              {editingProject 
                ? `Modification : ${editingProject.type === 'bilateral' ? 'Projet Bilatéral' : 'Projet Multilatéral'}`
                : 'Saisie de Nouveau Projet'
              }
            </span>
          </button>

          {currentUser.profile === 'admin' && (
            <button
              id="tab-btn-admin"
              onClick={() => {
                setActiveTab('admin');
                setSaisieType('selection');
                setEditingProject(null);
              }}
              className={`flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
                activeTab === 'admin'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>Options Administrateur</span>
            </button>
          )}
        </div>
      </nav>
      </div>

      {/* 2. SUCCESS FLOATING SUCCESS TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-18 left-1/2 transform -translate-x-1/2 z-50 px-4 py-2.5 bg-slate-900 border border-slate-800 text-white text-xs font-semibold rounded-xl shadow-2xl flex items-center gap-2"
            id="global-toast-notification"
          >
            <span>{toastMessage}</span>
            <button 
              id="btn-dismiss-toast" 
              onClick={() => setToastMessage(null)} 
              className="ml-2 hover:bg-slate-800 rounded p-1 transition-colors"
            >
              <Check className="h-3.5 w-3.5 text-indigo-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. APPLET MAIN WRAPPER CONTAINER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="min-h-96" id="applet-subview-panel">
          <AnimatePresence mode="wait">
            {renderSubView()}
          </AnimatePresence>
        </div>
      </main>

      {/* 4. FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12 text-center text-xs text-slate-450" id="applet-footer">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p>© 2026 Plateforme de Saisie et d'Analyse de Projets. Système National de Planification.</p>
          <p className="font-mono text-[10px]">Session active pour : {currentUser.firstName} {currentUser.lastName} ({currentUser.email}) • SEC-NET 1.2</p>
        </div>
      </footer>

    </div>
  );
}
