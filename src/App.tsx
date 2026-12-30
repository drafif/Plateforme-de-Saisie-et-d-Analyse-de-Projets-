/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Project, AdminSettings, ProjectBilateral, ProjectMultilateral, User, AuditLogEntry } from './types';
import { DEFAULT_ADMIN_SETTINGS } from './data';
import { mergeDashboardVisibility } from './dashboard/dashboardVisibilityCatalog';
import { getProjectLabel } from './auditLog';
import { ApiClientError, apiClient } from './services/apiClient';
import { platformApi } from './services/platformApi';
import Dashboard from './components/Dashboard';
import ProjectFormBilateral from './components/ProjectFormBilateral';
import ProjectFormMultilateral from './components/ProjectFormMultilateral';
import AdminConfig from './components/AdminConfig';
import Login from './components/Login';
import AdvancedSearch, { DEFAULT_SEARCH_PARAMS, type SearchParams } from './components/AdvancedSearch';
import { getUnseenDecisions } from './utils/approvalFields';
import UserApprovalRequestsModal from './components/UserApprovalRequestsModal';
import {
  Building2, BarChart3, Edit3, Settings,
  GitBranch, ShieldCheck, Check, AlertCircle, Sparkles, HelpCircle, LogOut, Search, ClipboardList
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import platformLogo from '@/img/logoV1.png';

/** Fréquence d'actualisation des demandes de validation (page visible uniquement). */
const APPROVAL_REFRESH_MS = 60_000;

export default function App() {
  // Global States persisted in localStorage
  const [projects, setProjects] = useState<Project[]>([]);
  const [settings, setSettings] = useState<AdminSettings>(DEFAULT_ADMIN_SETTINGS);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
  const [unseenDecisionCount, setUnseenDecisionCount] = useState(0);
  const knownDecisionIds = useRef(new Set<string>());
  const [showUserRequestsModal, setShowUserRequestsModal] = useState(false);
  
  // Navigation active tab: 'dashboard' | 'search' | 'saisie' | 'admin'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'search' | 'saisie' | 'admin'>('dashboard');

  const [searchParams, setSearchParams] = useState<SearchParams>(DEFAULT_SEARCH_PARAMS);

  // Open project drawer from advanced search
  const [preOpenProjectId, setPreOpenProjectId] = useState<string | null>(null);

  // Au prochain affichage du tableau de bord, se placer sur la liste des projets plutôt qu'en haut
  const [returnToProjectList, setReturnToProjectList] = useState(false);
  
  // Saisie specific states: 'selection' | 'bilateral' | 'multilateral'
  const [saisieType, setSaisieType] = useState<'selection' | 'bilateral' | 'multilateral'>('selection');

  // Editing state for projects
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Success Notification banner
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingProject, setIsSavingProject] = useState(false);

  const loadWorkspaceData = useCallback(async (user: User) => {
    setDataLoading(true);
    setLoadError(null);
    try {
      const [fetchedProjects, fetchedSettings, fetchedLogs] = await Promise.all([
        platformApi.fetchProjects(),
        platformApi.fetchAdminSettings(),
        platformApi.fetchAuditLogs(),
      ]);
      setProjects(fetchedProjects);
      setSettings(fetchedSettings);
      setAuditLogs(fetchedLogs);
      if (user.profile === 'admin') {
        const [fetchedUsers, pendingCount] = await Promise.all([
          platformApi.fetchUsers(),
          platformApi.getPendingApprovalCount(),
        ]);
        setUsers(fetchedUsers);
        setPendingApprovalCount(pendingCount);
      } else {
        setUsers([]);
        const userRequests = await platformApi.getApprovalRequests();
        const unseen = getUnseenDecisions(userRequests);
        knownDecisionIds.current = new Set(unseen.map((r) => r.id));
        setUnseenDecisionCount(unseen.length);
      }
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Impossible de charger les données depuis le serveur.';
      setLoadError(message);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    apiClient.setSessionExpiredHandler(() => {
      setCurrentUser(null);
      setProjects([]);
      setUsers([]);
      setAuditLogs([]);
    });

    (async () => {
      if (!apiClient.isAuthenticated()) {
        setAuthReady(true);
        return;
      }
      try {
        const user = await platformApi.fetchCurrentUser();
        setCurrentUser(user);
        await loadWorkspaceData(user);
      } catch {
        apiClient.clearTokens();
      } finally {
        setAuthReady(true);
      }
    })();

    return () => apiClient.setSessionExpiredHandler(null);
  }, [loadWorkspaceData]);

  const handlePreOpenConsumed = useCallback(() => setPreOpenProjectId(null), []);
  const handleReturnToListConsumed = useCallback(() => setReturnToProjectList(false), []);

  // Chaque changement d'onglet ou d'écran de saisie s'ouvre en haut de la page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab, saisieType]);

  // Show customized temporal toast
  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  const refreshAuditLogs = useCallback(async () => {
    try {
      setAuditLogs(await platformApi.fetchAuditLogs());
    } catch (error) {
      console.error(error);
    }
  }, []);

  const refreshProjectsAndLogs = useCallback(async () => {
    try {
      const [fetchedProjects, fetchedLogs] = await Promise.all([
        platformApi.fetchProjects(),
        platformApi.fetchAuditLogs(),
      ]);
      setProjects(fetchedProjects);
      setAuditLogs(fetchedLogs);
    } catch (error) {
      console.error(error);
    }
  }, []);

  /** Actualise le compteur : demandes à traiter (admin) ou décisions non vues (utilisateur). */
  const refreshApprovals = useCallback(async (profile: User['profile']) => {
    try {
      if (profile === 'admin') {
        setPendingApprovalCount(await platformApi.getPendingApprovalCount());
        return;
      }
      const unseen = getUnseenDecisions(await platformApi.getApprovalRequests());
      const fresh = unseen.filter((r) => !knownDecisionIds.current.has(r.id));
      knownDecisionIds.current = new Set(unseen.map((r) => r.id));
      setUnseenDecisionCount(unseen.length);
      if (fresh.length === 0) return;

      const [first] = fresh;
      const outcome = first.status === 'REJECTED'
        ? 'rejetée'
        : first.reviewNotes?.adminChanges && Object.keys(first.reviewNotes.adminChanges).length > 0
          ? 'approuvée avec corrections'
          : 'approuvée';
      triggerToast(
        fresh.length === 1
          ? `🔔 Votre demande sur « ${first.projectName} » a été ${outcome}. Détails dans « Mes demandes ».`
          : `🔔 ${fresh.length} de vos demandes ont reçu une décision. Détails dans « Mes demandes ».`
      );
      await refreshProjectsAndLogs();
    } catch (error) {
      console.error(error);
    }
  }, [refreshProjectsAndLogs, triggerToast]);

  const approvalProfile = currentUser?.profile;
  useEffect(() => {
    if (!approvalProfile) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') void refreshApprovals(approvalProfile);
    };
    const timer = window.setInterval(refresh, APPROVAL_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [approvalProfile, refreshApprovals]);

  const handleDecisionsSeen = useCallback(() => {
    knownDecisionIds.current = new Set();
    setUnseenDecisionCount(0);
  }, []);

  // Recharger les logs à la connexion et à l'ouverture du panneau admin (même principe que les projets)
  useEffect(() => {
    if (activeTab === 'admin' && currentUser?.profile === 'admin') {
      refreshAuditLogs();
    }
  }, [activeTab, currentUser?.profile, refreshAuditLogs]);

  // Synchronise --nav-h avec la hauteur réelle du header sticky pour que les panneaux sticky enfants s'y collent correctement
  useEffect(() => {
    const nav = document.getElementById('app-sticky-header-nav');
    if (!nav) return;
    const update = () => document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
    update();
    const ro = new ResizeObserver(update);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [currentUser, authReady]);

  const handleLoginSuccess = async (user: User) => {
    setCurrentUser(user);
    await loadWorkspaceData(user);
    triggerToast(`👋 Bienvenue, ${user.firstName} ${user.lastName} !`);
  };

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      if (refreshToken && apiClient.isAuthenticated()) {
        await apiClient.post('/auth/logout', { refreshToken });
      }
    } catch {
      /* déconnexion locale même si l'API échoue */
    } finally {
      apiClient.clearTokens();
      setCurrentUser(null);
      setProjects([]);
      setUsers([]);
      setAuditLogs([]);
      setReturnToProjectList(false);
      setActiveTab('dashboard');
      setSaisieType('selection');
      setEditingProject(null);
    }
  };

  const handleUpdateSettings = async (
    newSettings: AdminSettings,
    options?: { silent?: boolean }
  ) => {
    try {
      const payload: AdminSettings = {
        ...settings,
        ...newSettings,
        budgetCurrencies:
          newSettings.budgetCurrencies?.length > 0
            ? newSettings.budgetCurrencies
            : settings.budgetCurrencies?.length > 0
              ? settings.budgetCurrencies
              : DEFAULT_ADMIN_SETTINGS.budgetCurrencies,
        dashboardVisibility: mergeDashboardVisibility(
          newSettings.dashboardVisibility ?? settings.dashboardVisibility
        ),
      };
      const saved = await platformApi.updateAdminSettings(payload);
      setSettings(saved);
      if (!options?.silent) {
        triggerToast('⚙️ Les options administratives ont été appliquées avec succès !');
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Enregistrement des options impossible.');
    }
  };

  const syncUsersState = useCallback(
    async (updater: () => Promise<User[]>) => {
      const list = await updater();
      setUsers(list);
      if (currentUser) {
        const refreshed = list.find((u) => u.id === currentUser.id);
        if (refreshed) setCurrentUser(refreshed);
      }
    },
    [currentUser]
  );

  const recordAudit = useCallback(
    async (partial: Omit<AuditLogEntry, 'id' | 'timestamp' | 'userId' | 'userDisplayName'>) => {
      if (partial.actionType !== 'exportation') return;
      try {
        await platformApi.logExportAudit({
          projectId: partial.projectId,
          projectLabel: partial.projectLabel,
          description: partial.description,
        });
        setAuditLogs(await platformApi.fetchAuditLogs());
      } catch (error) {
        console.error(error);
      }
    },
    []
  );

  const handleSaveProject = async (savedProject: Project) => {
    if (isSavingProject) return;
    setIsSavingProject(true);
    try {
      const isEdit = Boolean(editingProject);
      const payload = isEdit
        ? ({ ...savedProject, id: editingProject!.id, createdAt: editingProject!.createdAt } as Project)
        : savedProject;
      const result = await platformApi.saveProject(payload, isEdit);

      if (result.type === 'pending') {
        const refreshed = result.project;
        if (refreshed) {
          setProjects((prev) => prev.map((p) => (p.id === refreshed.id ? refreshed : p)));
        }
        triggerToast(`⏳ Demande soumise — en attente de validation par l'administrateur.`);
        setEditingProject(null);
        setSaisieType('selection');
        setReturnToProjectList(true);
        setActiveTab('dashboard');
        return;
      }

      const persisted = result.project;
      setProjects((prev) => {
        const without = prev.filter((p) => p.id !== persisted.id);
        return [persisted, ...without];
      });
      setAuditLogs(await platformApi.fetchAuditLogs());
      const label =
        savedProject.type === 'bilateral'
          ? (savedProject as ProjectBilateral).acronym
          : (savedProject as ProjectMultilateral).name;
      triggerToast(
        isEdit
          ? `💾 Projet mis à jour : ${label} a été enregistré !`
          : `🎉 Projet enregistré : ${label} est disponible !`
      );
      setEditingProject(null);
      setSaisieType('selection');
      setReturnToProjectList(true);
      setActiveTab('dashboard');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Enregistrement du projet impossible.');
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      const result = await platformApi.deleteProject(id);
      if (result.type === 'pending') {
        triggerToast(`⏳ Demande de suppression soumise — en attente de validation par l'administrateur.`);
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setAuditLogs(await platformApi.fetchAuditLogs());
      triggerToast(`🗑️ Projet retiré définitivement.`);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Suppression impossible.');
    }
  };

  // Handler to initiate edit project
  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setSaisieType(project.type);
    setReturnToProjectList(true);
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
              scrollToList={returnToProjectList}
              onScrollToListConsumed={handleReturnToListConsumed}
              currentUser={currentUser}
              auditLogs={auditLogs}
              onRecordAudit={recordAudit}
              dashboardVisibility={settings.dashboardVisibility}
              searchParams={searchParams}
              onSearchParamsChange={setSearchParams}
              onOpenAdvancedSearch={() => setActiveTab('search')}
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
              searchParams={searchParams}
              onSearchParamsChange={setSearchParams}
              onOpenProject={(project) => {
                setPreOpenProjectId(project.id);
                setReturnToProjectList(true);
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
                requiresApproval={currentUser.profile === 'user'}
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
                requiresApproval={currentUser.profile === 'user'}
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
                      <h4 className="text-lg font-bold font-display text-slate-900">🌍 Fiche de Projet Multilatérale (PTF)</h4>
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
              onCreateUser={async (input) => {
                await syncUsersState(() => platformApi.createUser({ ...input, active: true }));
              }}
              onDeleteUser={async (userId) => {
                await syncUsersState(() => platformApi.deleteUser(userId));
              }}
              onResetUserPassword={async (userId, password) => {
                await syncUsersState(() => platformApi.updateUser(userId, { password }));
              }}
              onSaveEditedUser={async (userId, data) => {
                await syncUsersState(() => platformApi.updateUser(userId, data));
              }}
              onToggleUserActive={async (userId, active) => {
                await syncUsersState(() => platformApi.updateUser(userId, { active }));
              }}
              currentUser={currentUser}
              auditLogs={auditLogs}
              onRefreshAuditLogs={refreshAuditLogs}
              onNavigateToDashboard={() => setActiveTab('dashboard')}
              pendingApprovalCount={pendingApprovalCount}
              onPendingCountChange={setPendingApprovalCount}
              onApprovalDecision={refreshProjectsAndLogs}
            />
          </motion.div>
        );

      default:
        return null;
    }
  };

  // Redirect if logged out or if user tries to bypass tabs
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        Chargement de la session…
      </div>
    );
  }

  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans" id="applet-frame">
      
      {/* Header + barre de navigation (sticky groupés) */}
      <div id="app-sticky-header-nav">
        <header className="bg-white border-b border-slate-200 shadow-xs" id="main-navbar-bar">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo representation */}
          <div className="flex items-center gap-3">
            <div className="h-[4.68rem] w-[4.68rem] shrink-0 rounded-xl shadow-md shadow-indigo-100 overflow-hidden flex items-center justify-center bg-white">
              <img
                src={platformLogo}
                alt="Logo du ministère de la jeunesse et des sports"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex flex-col items-center">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 font-display">
                Ministère de la jeunesse et des Sports
              </h1>
              <p className="text-xs text-slate-600 font-medium tracking-wide mt-0.5">
                Bureau de Coopération Internationale
              </p>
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex border-b border-slate-200/80 overflow-x-auto scrollbar-none" id="main-navigation-tabs">
          <button
            id="tab-btn-dashboard"
            onClick={() => {
              setActiveTab('dashboard');
              setSaisieType('selection');
              setEditingProject(null);
            }}
            className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="h-4 w-4 shrink-0" />
            <span>Tableau de Bord & Analyses</span>
          </button>

          <button
            id="tab-btn-search"
            onClick={() => {
              setActiveTab('search');
              setSaisieType('selection');
              setEditingProject(null);
            }}
            className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
              activeTab === 'search'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Search className="h-4 w-4 shrink-0" />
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
            className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
              activeTab === 'saisie'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Edit3 className="h-4 w-4 shrink-0" />
            <span>
              {editingProject
                ? `Modification : ${editingProject.type === 'bilateral' ? 'Projet Bilatéral' : 'Projet Multilatéral'}`
                : 'Saisie de Nouveau Projet'
              }
            </span>
          </button>

          {currentUser.profile === 'user' && (
            <button
              id="tab-btn-mes-demandes"
              type="button"
              onClick={() => setShowUserRequestsModal(true)}
              className="shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 border-transparent text-slate-500 hover:text-slate-800 tracking-tight transition-all cursor-pointer"
            >
              <ClipboardList className="h-4 w-4 shrink-0" />
              <span>Mes demandes</span>
              {unseenDecisionCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full">
                  {unseenDecisionCount}
                </span>
              )}
            </button>
          )}

          {currentUser.profile === 'admin' && (
            <button
              id="tab-btn-admin"
              onClick={() => {
                setActiveTab('admin');
                setSaisieType('selection');
                setEditingProject(null);
              }}
              className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
                activeTab === 'admin'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>Options Administrateur</span>
              {pendingApprovalCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full">
                  {pendingApprovalCount}
                </span>
              )}
            </button>
          )}
        </div>
      </nav>
      </div>

      {/* 2. USER APPROVAL REQUESTS MODAL */}
      {showUserRequestsModal && (
        <UserApprovalRequestsModal
          onClose={() => setShowUserRequestsModal(false)}
          onDecisionsSeen={handleDecisionsSeen}
        />
      )}

      {/* 3. SUCCESS FLOATING SUCCESS TOAST NOTIFICATION */}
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
        {loadError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}
        {dataLoading && (
          <p className="mb-4 text-sm text-slate-500">Synchronisation avec le serveur…</p>
        )}
        {isSavingProject && (
          <p className="mb-4 text-sm text-indigo-600">Enregistrement du projet en cours…</p>
        )}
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
