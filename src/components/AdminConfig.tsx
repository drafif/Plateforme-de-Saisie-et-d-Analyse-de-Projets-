/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { addReferentialValue, toCanonicalKey, type ReferentialKey } from '../referentialUtils';
import { platformApi } from '../services/platformApi';
import { getCurrencySelectLabel, isValidCurrencyCode, normalizeCurrencyCode } from '../utils/currencyLabels';
import { AdminSettings, User, AuditLogEntry } from '../types';
import { Plus, Edit2, Trash2, Check, X, ShieldAlert, Settings, Users, Key, Power, ScrollText, LayoutDashboard, Coins, Handshake, ClipboardCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SystemAuditLog from './SystemAuditLog';
import DashboardVisibilitySettings from './admin/DashboardVisibilitySettings';
import ManageReferentialModal from './ManageReferentialModal';
import ProjectApprovalsPanel from './admin/ProjectApprovalsPanel';

interface AdminConfigProps {
  settings: AdminSettings;
  onUpdateSettings: (newSettings: AdminSettings, options?: { silent?: boolean }) => void | Promise<void>;
  users: User[];
  onCreateUser: (input: {
    lastName: string;
    firstName: string;
    email: string;
    position: string;
    profile: 'admin' | 'user';
    password: string;
  }) => Promise<void>;
  onDeleteUser: (userId: string) => Promise<void>;
  onResetUserPassword: (userId: string, password: string) => Promise<void>;
  onSaveEditedUser: (
    userId: string,
    data: {
      lastName: string;
      firstName: string;
      email: string;
      position: string;
      profile: 'admin' | 'user';
      active: boolean;
      password?: string;
    }
  ) => Promise<void>;
  onToggleUserActive: (userId: string, active: boolean) => Promise<void>;
  currentUser: User | null;
  auditLogs: AuditLogEntry[];
  onRefreshAuditLogs: () => void | Promise<void>;
  onNavigateToDashboard?: () => void;
  pendingApprovalCount?: number;
  onPendingCountChange?: (count: number) => void;
  onApprovalDecision?: () => void;
}

const noop = () => {};

export default function AdminConfig({ 
  settings, 
  onUpdateSettings,
  users,
  onCreateUser,
  onDeleteUser,
  onResetUserPassword,
  onSaveEditedUser,
  onToggleUserActive,
  currentUser,
  auditLogs,
  onRefreshAuditLogs,
  onNavigateToDashboard,
  pendingApprovalCount = 0,
  onPendingCountChange = noop,
  onApprovalDecision = noop,
}: AdminConfigProps) {
  const [adminTab, setAdminTab] = useState<'settings' | 'dashboard' | 'users' | 'audit' | 'validations'>('settings');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [adminTab]);

  // User Management states
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [newLastName, setNewLastName] = useState('');
  const [newFirstName, setNewFirstName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPosition, setNewPosition] = useState('');
  const [newProfile, setNewProfile] = useState<'admin' | 'user'>('user');
  const [newPassword, setNewPassword] = useState('');
  
  // Password reset state
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editLastName, setEditLastName] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [editProfile, setEditProfile] = useState<'admin' | 'user'>('user');
  const [editPassword, setEditPassword] = useState('');
  const [editActive, setEditActive] = useState(true);

  // Handler to create user
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailTrim = newEmail.trim().toLowerCase();
    if (!newLastName.trim() || !newFirstName.trim() || !emailTrim || !newPosition.trim() || !newPassword) {
      alert("Veuillez remplir tous les champs.");
      return;
    }
    
    if (users.some(u => u.email.toLowerCase() === emailTrim)) {
      alert("Cet e-mail est déjà utilisé par un autre compte.");
      return;
    }

    try {
      await onCreateUser({
        lastName: newLastName.trim(),
        firstName: newFirstName.trim(),
        email: emailTrim,
        position: newPosition.trim(),
        profile: newProfile,
        password: newPassword,
      });
      setNewLastName('');
      setNewFirstName('');
      setNewEmail('');
      setNewPosition('');
      setNewProfile('user');
      setNewPassword('');
      setShowAddUserForm(false);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Impossible de créer le compte.');
    }
  };

  // Handler to delete user (only simple users)
  const handleDeleteUser = async (userId: string, userEmail: string) => {
    if (userId === currentUser?.id) {
      alert("Vous ne pouvez pas supprimer votre propre compte.");
      return;
    }
    const targetUser = users.find(u => u.id === userId);
    if (targetUser?.profile === 'admin') {
      alert("Par sécurité, la suppression directe des administrateurs est restreinte.");
      return;
    }

    if (confirm(`Êtes-vous sûr de vouloir supprimer définitivement le compte de ${userEmail} ?`)) {
      try {
        await onDeleteUser(userId);
      } catch (error) {
        alert(error instanceof Error ? error.message : 'Suppression impossible.');
      }
    }
  };

  // Handler to reset password
  const handleResetPassword = async (userId: string) => {
    if (!resetPasswordValue.trim()) {
      alert("Veuillez saisir un mot de passe valide.");
      return;
    }
    try {
      await onResetUserPassword(userId, resetPasswordValue.trim());
      setResettingUserId(null);
      setResetPasswordValue('');
      alert("Le mot de passe a été réinitialisé avec succès.");
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Réinitialisation impossible.');
    }
  };

  const openEditUserModal = (user: User) => {
    setEditingUser(user);
    setEditLastName(user.lastName);
    setEditFirstName(user.firstName);
    setEditEmail(user.email);
    setEditPosition(user.position);
    setEditProfile(user.profile);
    setEditPassword('');
    setEditActive(user.active !== false);
  };

  const closeEditUserModal = () => {
    setEditingUser(null);
    setEditPassword('');
  };

  const handleSaveEditedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const emailTrim = editEmail.trim().toLowerCase();
    if (!editLastName.trim() || !editFirstName.trim() || !emailTrim || !editPosition.trim()) {
      alert('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    if (users.some((u) => u.id !== editingUser.id && u.email.toLowerCase() === emailTrim)) {
      alert("Cet e-mail est déjà utilisé par un autre compte.");
      return;
    }

    if (editingUser.id === currentUser?.id && editActive === false) {
      alert("Vous ne pouvez pas désactiver votre propre compte pendant votre session.");
      return;
    }

    try {
      await onSaveEditedUser(editingUser.id, {
        lastName: editLastName.trim(),
        firstName: editFirstName.trim(),
        email: emailTrim,
        position: editPosition.trim(),
        profile: editProfile,
        active: editActive,
        password: editPassword.trim() || undefined,
      });
      closeEditUserModal();
      alert('Les informations du compte ont été mises à jour.');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Mise à jour impossible.');
    }
  };

  const handleToggleUserActive = async (user: User) => {
    if (user.id === currentUser?.id && user.active !== false) {
      alert("Vous ne pouvez pas désactiver votre propre compte pendant votre session.");
      return;
    }

    const nextActive = user.active === false;
    const actionLabel = nextActive ? 'activer' : 'désactiver';
    if (!confirm(`Confirmer la ${actionLabel === 'activer' ? 'activation' : 'désactivation'} du compte ${user.email} ?`)) {
      return;
    }

    try {
      await onToggleUserActive(user.id, nextActive);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Action impossible.');
    }
  };

  // Local states for inputs and editing items
  const [newBilateralType, setNewBilateralType] = useState('');
  const [editingBilateralTypeIdx, setEditingBilateralTypeIdx] = useState<number | null>(null);
  const [editingBilateralTypeVal, setEditingBilateralTypeVal] = useState('');

  const [newBilateralDomain, setNewBilateralDomain] = useState('');
  const [editingBilateralDomainIdx, setEditingBilateralDomainIdx] = useState<number | null>(null);
  const [editingBilateralDomainVal, setEditingBilateralDomainVal] = useState('');

  const [newMultilateralType, setNewMultilateralType] = useState('');
  const [editingMultilateralTypeIdx, setEditingMultilateralTypeIdx] = useState<number | null>(null);
  const [editingMultilateralTypeVal, setEditingMultilateralTypeVal] = useState('');

  const [newMultilateralTargetGroup, setNewMultilateralTargetGroup] = useState('');
  const [editingMultilateralTargetGroupIdx, setEditingMultilateralTargetGroupIdx] = useState<number | null>(null);
  const [editingMultilateralTargetGroupVal, setEditingMultilateralTargetGroupVal] = useState('');

  const [newCurrencyCode, setNewCurrencyCode] = useState('');
  const [editingCurrencyIdx, setEditingCurrencyIdx] = useState<number | null>(null);
  const [editingCurrencyVal, setEditingCurrencyVal] = useState('');

  // Modal de gestion pour les 8 nouveaux référentiels partenaires
  const [partnerModalKey, setPartnerModalKey] = useState<ReferentialKey | null>(null);

  // Modal pour le référentiel bénéficiaires de matériel
  const [materialBeneficiariesModalOpen, setMaterialBeneficiariesModalOpen] = useState(false);

  // Generic helpers to modify arrays in Settings
  const addValue = (key: ReferentialKey, value: string, resetFn: () => void) => {
    const result = addReferentialValue(settings, key, value);
    if (result.success === false) {
      alert(result.error);
      return;
    }
    onUpdateSettings(result.settings);
    resetFn();
  };

  const startEdit = (index: number, val: string, setIdx: (i: number | null) => void, setVal: (v: string) => void) => {
    setIdx(index);
    setVal(val);
  };

  const saveEdit = (
    key: ReferentialKey,
    index: number,
    value: string,
    setIdx: (i: number | null) => void,
    valList: string[]
  ) => {
    let trimmed = value.trim();
    if (!trimmed) return;

    if (key === 'budgetCurrencies') {
      trimmed = normalizeCurrencyCode(trimmed);
      if (!isValidCurrencyCode(trimmed)) {
        alert('Code devise invalide : 3 lettres majuscules (ex. EUR, USD).');
        return;
      }
    }

    // Check duplicity excluding current index
    const exists = valList.some((item, idx) => {
      if (idx === index) return false;
      if (key === 'budgetCurrencies') {
        return item.toUpperCase() === trimmed;
      }
      if (key === 'multilateralEmails') {
        return item.toLowerCase() === trimmed.toLowerCase();
      }
      return toCanonicalKey(item) === toCanonicalKey(trimmed);
    });
    if (exists) {
      alert('Cette valeur existe déjà dans la liste.');
      return;
    }

    const updatedArray = [...settings[key]];
    updatedArray[index] = trimmed;
    
    const updated = {
      ...settings,
      [key]: updatedArray
    };
    onUpdateSettings(updated);
    setIdx(null);
  };

  const deleteValue = async (key: ReferentialKey, index: number, value: string) => {
    if (key === 'budgetCurrencies' && settings.budgetCurrencies.length <= 1) {
      alert('Au moins une devise doit rester disponible.');
      return;
    }

    let usageCount = 0;
    try {
      usageCount = await platformApi.checkReferentialValueUsage(key, value);
    } catch {
      alert(`Impossible de vérifier l'usage de "${value}". Veuillez réessayer.`);
      return;
    }

    if (usageCount > 0) {
      alert(
        `Impossible de supprimer "${value}" : cette valeur est utilisée par ${usageCount} projet${usageCount > 1 ? 's' : ''}.\nMettez d'abord ces projets à jour.`
      );
      return;
    }

    if (confirm(`Êtes-vous sûr de vouloir supprimer "${value}" ?\nCette valeur ne sera plus disponible dans les nouveaux formulaires.`)) {
      const updatedArray = settings[key].filter((_, idx) => idx !== index);
      const updated = {
        ...settings,
        [key]: updatedArray
      };
      onUpdateSettings(updated);
    }
  };

  return (
    <div className="space-y-8" id="admin-config-container">
      {/* Banner info */}
      <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4" id="admin-banner">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-600 rounded-lg text-white">
            <Settings className="h-6 w-6" id="admin-settings-icon" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Espace d'Administration Globale</h2>
            <p className="text-slate-400 text-sm mt-1">
              Gérez les listes d'options dynamiques (types de projets, domaines d'intervention, groupes cibles) pour vos formulaires de saisie.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-lg text-slate-300 text-xs border border-slate-700" id="admin-role-badge">
          <ShieldAlert className="h-4 w-4 text-amber-500" />
          <span>Session Administrateur active</span>
        </div>
      </div>

      <div className="flex border-b border-slate-200 overflow-x-auto scrollbar-none" id="admin-internal-tabs">
        <button
          type="button"
          id="admin-tab-settings"
          onClick={() => setAdminTab('settings')}
          className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
            adminTab === 'settings'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span>Paramètres</span>
        </button>
        <button
          type="button"
          id="admin-tab-dashboard"
          onClick={() => setAdminTab('dashboard')}
          className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
            adminTab === 'dashboard'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span>Tableau de bord</span>
        </button>
        <button
          type="button"
          id="admin-tab-users"
          onClick={() => setAdminTab('users')}
          className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
            adminTab === 'users'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          <span>Utilisateurs</span>
        </button>
        <button
          type="button"
          id="admin-tab-audit"
          onClick={() => {
            setAdminTab('audit');
            onRefreshAuditLogs();
          }}
          className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
            adminTab === 'audit'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ScrollText className="h-4 w-4 shrink-0" />
          <span>Audit Log Système</span>
        </button>
        <button
          type="button"
          id="admin-tab-validations"
          onClick={() => setAdminTab('validations')}
          className={`shrink-0 whitespace-nowrap flex items-center gap-2 pb-3 px-5 text-sm font-bold border-b-2 tracking-tight transition-all cursor-pointer ${
            adminTab === 'validations'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          <span>Validations</span>
          {pendingApprovalCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full">
              {pendingApprovalCount}
            </span>
          )}
        </button>
      </div>

      {adminTab === 'settings' && (
      <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8" id="admin-config-grids">
        
        {/* --- SECTION 1 : PROJETS BILATERAUX --- */}
        <div className="space-y-6" id="admin-sec-bilateral">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="text-lg font-bold font-display text-slate-900">1. Paramètres Projets Bilatéraux</h3>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md">Bilatéral</span>
          </div>

          {/* 1.1 Types de Projets Bilatéraux */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4" id="config-bilateral-types-card">
            <div>
              <h4 className="font-medium text-slate-900 text-sm">Types de Projets Bilatéraux</h4>
              <p className="text-xs text-slate-500 mt-0.5">Choix unique dans la fiche projet.</p>
            </div>

            {/* Ajouter */}
            <div className="flex gap-2">
              <input
                id="input-add-bilateral-type"
                type="text"
                placeholder="Nouveau type de projet..."
                value={newBilateralType}
                onChange={(e) => setNewBilateralType(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addValue('bilateralTypes', newBilateralType, () => setNewBilateralType(''));
                }}
                className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button
                id="btn-add-bilateral-type"
                onClick={() => addValue('bilateralTypes', newBilateralType, () => setNewBilateralType(''))}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 transition-colors flex items-center justify-center cursor-pointer"
                title="Ajouter un type"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Liste */}
            <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              <AnimatePresence initial={false}>
                {settings.bilateralTypes.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 text-center">Aucun élément dans la liste.</p>
                ) : (
                  settings.bilateralTypes.map((item, idx) => (
                    <motion.div
                      key={`biltype-${idx}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="p-2.5 flex items-center justify-between gap-2 text-sm text-slate-700"
                    >
                      {editingBilateralTypeIdx === idx ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            id={`edit-input-bilateral-type-${idx}`}
                            type="text"
                            value={editingBilateralTypeVal}
                            onChange={(e) => setEditingBilateralTypeVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit('bilateralTypes', idx, editingBilateralTypeVal, setEditingBilateralTypeIdx, settings.bilateralTypes);
                              if (e.key === 'Escape') setEditingBilateralTypeIdx(null);
                            }}
                            className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-xs w-full focus:outline-none focus:border-indigo-500"
                            autoFocus
                          />
                          <button
                            id={`btn-save-bilateral-type-${idx}`}
                            onClick={() => saveEdit('bilateralTypes', idx, editingBilateralTypeVal, setEditingBilateralTypeIdx, settings.bilateralTypes)}
                            className="text-green-600 hover:bg-green-50 p-1 rounded cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            id={`btn-cancel-bilateral-type-${idx}`}
                            onClick={() => setEditingBilateralTypeIdx(null)}
                            className="text-slate-400 hover:bg-slate-100 p-1 rounded cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-normal truncate">{item}</span>
                          <div className="flex items-center gap-1">
                            <button
                              id={`btn-edit-bilateral-type-${idx}`}
                              onClick={() => startEdit(idx, item, setEditingBilateralTypeIdx, setEditingBilateralTypeVal)}
                              className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1 rounded cursor-pointer transition-colors"
                              title="Modifier"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              id={`btn-delete-bilateral-type-${idx}`}
                              onClick={() => deleteValue('bilateralTypes', idx, item)}
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 1.2 Domaines Intersectoriels Bilatéraux */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4" id="config-bilateral-domains-card">
            <div>
              <h4 className="font-medium text-slate-900 text-sm">Domaines d'Intervention Bilatéraux</h4>
              <p className="text-xs text-slate-500 mt-0.5">Choix multiples dans la fiche projet.</p>
            </div>

            {/* Ajouter */}
            <div className="flex gap-2">
              <input
                id="input-add-bilateral-domain"
                type="text"
                placeholder="Nouveau domaine d'intervention..."
                value={newBilateralDomain}
                onChange={(e) => setNewBilateralDomain(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addValue('bilateralDomains', newBilateralDomain, () => setNewBilateralDomain(''));
                }}
                className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button
                id="btn-add-bilateral-domain"
                onClick={() => addValue('bilateralDomains', newBilateralDomain, () => setNewBilateralDomain(''))}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 transition-colors flex items-center justify-center cursor-pointer"
                title="Ajouter un domaine"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Liste */}
            <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              <AnimatePresence initial={false}>
                {settings.bilateralDomains.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 text-center">Aucun élément dans la liste.</p>
                ) : (
                  settings.bilateralDomains.map((item, idx) => (
                    <motion.div
                      key={`bildom-${idx}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="p-2.5 flex items-center justify-between gap-2 text-sm text-slate-700"
                    >
                      {editingBilateralDomainIdx === idx ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            id={`edit-input-bilateral-domain-${idx}`}
                            type="text"
                            value={editingBilateralDomainVal}
                            onChange={(e) => setEditingBilateralDomainVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit('bilateralDomains', idx, editingBilateralDomainVal, setEditingBilateralDomainIdx, settings.bilateralDomains);
                              if (e.key === 'Escape') setEditingBilateralDomainIdx(null);
                            }}
                            className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-xs w-full focus:outline-none focus:border-indigo-500"
                            autoFocus
                          />
                          <button
                            id={`btn-save-bilateral-domain-${idx}`}
                            onClick={() => saveEdit('bilateralDomains', idx, editingBilateralDomainVal, setEditingBilateralDomainIdx, settings.bilateralDomains)}
                            className="text-green-600 hover:bg-green-50 p-1 rounded cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            id={`btn-cancel-bilateral-domain-${idx}`}
                            onClick={() => setEditingBilateralDomainIdx(null)}
                            className="text-slate-400 hover:bg-slate-100 p-1 rounded cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-normal truncate">{item}</span>
                          <div className="flex items-center gap-1">
                            <button
                              id={`btn-edit-bilateral-domain-${idx}`}
                              onClick={() => startEdit(idx, item, setEditingBilateralDomainIdx, setEditingBilateralDomainVal)}
                              className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1 rounded cursor-pointer transition-colors"
                              title="Modifier"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              id={`btn-delete-bilateral-domain-${idx}`}
                              onClick={() => deleteValue('bilateralDomains', idx, item)}
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* --- SECTION 2 : PROJETS MULTILATERAUX --- */}
        <div className="space-y-6" id="admin-sec-multilateral">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="text-lg font-bold font-display text-slate-900">2. Paramètres Projets Multilatéraux</h3>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md font-sans">Multilatéral</span>
          </div>

          {/* 2.1 Types de Projets Multilatéraux */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4" id="config-multilateral-types-card">
            <div>
              <h4 className="font-medium text-slate-900 text-sm">Types de Projets Multilatéraux</h4>
              <p className="text-xs text-slate-500 mt-0.5">Choix unique dans la fiche projet.</p>
            </div>

            {/* Ajouter */}
            <div className="flex gap-2">
              <input
                id="input-add-multilateral-type"
                type="text"
                placeholder="Nouveau type de projet..."
                value={newMultilateralType}
                onChange={(e) => setNewMultilateralType(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addValue('multilateralTypes', newMultilateralType, () => setNewMultilateralType(''));
                }}
                className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button
                id="btn-add-multilateral-type"
                onClick={() => addValue('multilateralTypes', newMultilateralType, () => setNewMultilateralType(''))}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 transition-colors flex items-center justify-center cursor-pointer"
                title="Ajouter un type"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Liste */}
            <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              <AnimatePresence initial={false}>
                {settings.multilateralTypes.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 text-center">Aucun élément dans la liste.</p>
                ) : (
                  settings.multilateralTypes.map((item, idx) => (
                    <motion.div
                      key={`multype-${idx}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="p-2.5 flex items-center justify-between gap-2 text-sm text-slate-700"
                    >
                      {editingMultilateralTypeIdx === idx ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            id={`edit-input-multilateral-type-${idx}`}
                            type="text"
                            value={editingMultilateralTypeVal}
                            onChange={(e) => setEditingMultilateralTypeVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit('multilateralTypes', idx, editingMultilateralTypeVal, setEditingMultilateralTypeIdx, settings.multilateralTypes);
                              if (e.key === 'Escape') setEditingMultilateralTypeIdx(null);
                            }}
                            className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-xs w-full focus:outline-none focus:border-indigo-500"
                            autoFocus
                          />
                          <button
                            id={`btn-save-multilateral-type-${idx}`}
                            onClick={() => saveEdit('multilateralTypes', idx, editingMultilateralTypeVal, setEditingMultilateralTypeIdx, settings.multilateralTypes)}
                            className="text-green-600 hover:bg-green-50 p-1 rounded cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            id={`btn-cancel-multilateral-type-${idx}`}
                            onClick={() => setEditingMultilateralTypeIdx(null)}
                            className="text-slate-400 hover:bg-slate-100 p-1 rounded cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-normal truncate">{item}</span>
                          <div className="flex items-center gap-1">
                            <button
                              id={`btn-edit-multilateral-type-${idx}`}
                              onClick={() => startEdit(idx, item, setEditingMultilateralTypeIdx, setEditingMultilateralTypeVal)}
                              className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1 rounded cursor-pointer transition-colors"
                              title="Modifier"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              id={`btn-delete-multilateral-type-${idx}`}
                              onClick={() => deleteValue('multilateralTypes', idx, item)}
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 2.2 Groupes Cibles Multilatéraux */}
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4" id="config-multilateral-groups-card">
            <div>
              <h4 className="font-medium text-slate-900 text-sm">Groupes Cibles Multilatéraux</h4>
              <p className="text-xs text-slate-500 mt-0.5">Choix multiples dans la fiche projet.</p>
            </div>

            {/* Ajouter */}
            <div className="flex gap-2">
              <input
                id="input-add-multilateral-target"
                type="text"
                placeholder="Nouveau groupe cible..."
                value={newMultilateralTargetGroup}
                onChange={(e) => setNewMultilateralTargetGroup(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addValue('multilateralTargetGroups', newMultilateralTargetGroup, () => setNewMultilateralTargetGroup(''));
                }}
                className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              <button
                id="btn-add-multilateral-target"
                onClick={() => addValue('multilateralTargetGroups', newMultilateralTargetGroup, () => setNewMultilateralTargetGroup(''))}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 transition-colors flex items-center justify-center cursor-pointer"
                title="Ajouter un groupe cible"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Liste */}
            <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              <AnimatePresence initial={false}>
                {settings.multilateralTargetGroups.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 text-center">Aucun élément dans la liste.</p>
                ) : (
                  settings.multilateralTargetGroups.map((item, idx) => (
                    <motion.div
                      key={`multarget-${idx}`}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="p-2.5 flex items-center justify-between gap-2 text-sm text-slate-700"
                    >
                      {editingMultilateralTargetGroupIdx === idx ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            id={`edit-input-multilateral-target-${idx}`}
                            type="text"
                            value={editingMultilateralTargetGroupVal}
                            onChange={(e) => setEditingMultilateralTargetGroupVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit('multilateralTargetGroups', idx, editingMultilateralTargetGroupVal, setEditingMultilateralTargetGroupIdx, settings.multilateralTargetGroups);
                              if (e.key === 'Escape') setEditingMultilateralTargetGroupIdx(null);
                            }}
                            className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-xs w-full focus:outline-none focus:border-indigo-500"
                            autoFocus
                          />
                          <button
                            id={`btn-save-multilateral-target-${idx}`}
                            onClick={() => saveEdit('multilateralTargetGroups', idx, editingMultilateralTargetGroupVal, setEditingMultilateralTargetGroupIdx, settings.multilateralTargetGroups)}
                            className="text-green-600 hover:bg-green-50 p-1 rounded cursor-pointer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            id={`btn-cancel-multilateral-target-${idx}`}
                            onClick={() => setEditingMultilateralTargetGroupIdx(null)}
                            className="text-slate-400 hover:bg-slate-100 p-1 rounded cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="font-normal truncate">{item}</span>
                          <div className="flex items-center gap-1">
                            <button
                              id={`btn-edit-multilateral-target-${idx}`}
                              onClick={() => startEdit(idx, item, setEditingMultilateralTargetGroupIdx, setEditingMultilateralTargetGroupVal)}
                              className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1 rounded cursor-pointer transition-colors"
                              title="Modifier"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              id={`btn-delete-multilateral-target-${idx}`}
                              onClick={() => deleteValue('multilateralTargetGroups', idx, item)}
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

      </div>

      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-4" id="admin-sec-currencies">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
              <Coins className="h-5 w-5 text-amber-600" />
              <span>Devises (budget en devise étrangère)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Codes ISO 4217 (3 lettres, ex. EUR, USD). Proposés dans les fiches projet bilatérales et multilatérales.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-amber-50 text-amber-800 rounded-md">Global</span>
        </div>

        <div className="flex gap-2 max-w-md">
          <input
            id="input-add-currency"
            type="text"
            placeholder="Ex: EUR, USD..."
            value={newCurrencyCode}
            onChange={(e) => setNewCurrencyCode(e.target.value.toUpperCase())}
            maxLength={3}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addValue('budgetCurrencies', newCurrencyCode, () => setNewCurrencyCode(''));
            }}
            className="flex-1 text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          <button
            id="btn-add-currency"
            type="button"
            onClick={() => addValue('budgetCurrencies', newCurrencyCode, () => setNewCurrencyCode(''))}
            className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg p-2 transition-colors flex items-center justify-center cursor-pointer"
            title="Ajouter une devise"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
          <AnimatePresence initial={false}>
            {settings.budgetCurrencies.length === 0 ? (
              <p className="text-xs text-slate-400 p-4 text-center">Aucune devise configurée.</p>
            ) : (
              settings.budgetCurrencies.map((item, idx) => (
                <motion.div
                  key={`currency-${item}-${idx}`}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="p-2.5 flex items-center justify-between gap-2 text-sm text-slate-700"
                >
                  {editingCurrencyIdx === idx ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        id={`edit-input-currency-${idx}`}
                        type="text"
                        value={editingCurrencyVal}
                        onChange={(e) => setEditingCurrencyVal(e.target.value.toUpperCase())}
                        maxLength={3}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            saveEdit('budgetCurrencies', idx, editingCurrencyVal, setEditingCurrencyIdx, settings.budgetCurrencies);
                          }
                          if (e.key === 'Escape') setEditingCurrencyIdx(null);
                        }}
                        className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-xs font-mono uppercase w-24 focus:outline-none focus:border-indigo-500"
                        autoFocus
                      />
                      <button
                        type="button"
                        id={`btn-save-currency-${idx}`}
                        onClick={() =>
                          saveEdit('budgetCurrencies', idx, editingCurrencyVal, setEditingCurrencyIdx, settings.budgetCurrencies)
                        }
                        className="text-green-600 hover:bg-green-50 p-1 rounded cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        id={`btn-cancel-currency-${idx}`}
                        onClick={() => setEditingCurrencyIdx(null)}
                        className="text-slate-400 hover:bg-slate-100 p-1 rounded cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="font-mono font-semibold">{item}</span>
                      <span className="text-xs text-slate-500 truncate flex-1">{getCurrencySelectLabel(item)}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          id={`btn-edit-currency-${idx}`}
                          onClick={() => startEdit(idx, item, setEditingCurrencyIdx, setEditingCurrencyVal)}
                          className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 p-1 rounded cursor-pointer transition-colors"
                          title="Modifier"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          id={`btn-delete-currency-${idx}`}
                          onClick={() => deleteValue('budgetCurrencies', idx, item)}
                          className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded cursor-pointer transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* --- SECTION 3 : RÉFÉRENTIELS PARTENAIRES --- */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-5" id="admin-sec-partners">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
              <Handshake className="h-5 w-5 text-indigo-600" />
              <span>Référentiels Partenaires & Responsables</span>
            </h3>
            <p className="text-xs text-slate-500">
              Listes contrôlées pour les champs partenaires et responsables des formulaires bilatéraux et multilatéraux.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-50 text-indigo-800 rounded-md">Global</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(
            [
              { key: 'tunisianPartners' as ReferentialKey, label: 'Partenaires Tunisiens', badge: 'Bilatéral' },
              { key: 'foreignPartners' as ReferentialKey, label: 'Partenaires Étrangers', badge: 'Bilatéral' },
              { key: 'implementationPartners' as ReferentialKey, label: 'Partenaires de Mise en Œuvre', badge: 'Multilatéral' },
              { key: 'financialPartners' as ReferentialKey, label: 'Partenaires Financiers', badge: 'Multilatéral' },
              { key: 'projectManagers' as ReferentialKey, label: 'Chefs de Projet', badge: 'Multilatéral' },
              { key: 'contactNames' as ReferentialKey, label: 'Contacts', badge: 'Multilatéral' },
              { key: 'responsibleDepartments' as ReferentialKey, label: 'Départements Responsables', badge: 'Multilatéral' },
              { key: 'multilateralEmails' as ReferentialKey, label: 'Emails Multilatéraux', badge: 'Multilatéral' },
            ] as const
          ).map(({ key, label, badge }) => (
            <div key={key} className="border border-slate-100 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">{label}</h4>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded">{badge}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPartnerModalKey(key)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Gérer
                </button>
              </div>
              <div className="text-xs text-slate-600">
                {settings[key].length === 0 ? (
                  <span className="text-slate-400 italic">Aucune entrée — cliquez sur Gérer pour en ajouter.</span>
                ) : (
                  <span>{settings[key].length} entrée{settings[key].length > 1 ? 's' : ''} : {settings[key].slice(0, 3).join(', ')}{settings[key].length > 3 ? `, +${settings[key].length - 3}` : ''}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {partnerModalKey && (
        <ManageReferentialModal
          isOpen={true}
          onClose={() => setPartnerModalKey(null)}
          title={
            partnerModalKey === 'tunisianPartners' ? 'Partenaires Tunisiens' :
            partnerModalKey === 'foreignPartners' ? 'Partenaires Étrangers' :
            partnerModalKey === 'implementationPartners' ? 'Partenaires de Mise en Œuvre' :
            partnerModalKey === 'financialPartners' ? 'Partenaires Financiers' :
            partnerModalKey === 'projectManagers' ? 'Chefs de Projet' :
            partnerModalKey === 'contactNames' ? 'Contacts' :
            partnerModalKey === 'responsibleDepartments' ? 'Départements Responsables' :
            'Emails Multilatéraux'
          }
          settingsKey={partnerModalKey}
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          inputIdPrefix={`admin-partner-${partnerModalKey}`}
        />
      )}

      {/* Section bénéficiaires de matériel */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs space-y-5" id="admin-sec-material-beneficiaries">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
              <Handshake className="h-5 w-5 text-emerald-600" />
              <span>Bénéficiaires de Matériel</span>
            </h3>
            <p className="text-xs text-slate-500">
              Liste contrôlée des bénéficiaires de matériel (champ obligatoire par ligne dans les formulaires). La valeur "Autre" est protégée.
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-md">Matériels</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="text-xs text-slate-600">
            {settings.materialBeneficiaries.length === 0 ? (
              <span className="text-slate-400 italic">Aucune entrée.</span>
            ) : (
              <span>
                {settings.materialBeneficiaries.length} entrée{settings.materialBeneficiaries.length > 1 ? 's' : ''} :{' '}
                {settings.materialBeneficiaries.slice(0, 4).join(', ')}
                {settings.materialBeneficiaries.length > 4 ? `, +${settings.materialBeneficiaries.length - 4}` : ''}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMaterialBeneficiariesModalOpen(true)}
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Gérer
          </button>
        </div>
      </div>

      {materialBeneficiariesModalOpen && (
        <ManageReferentialModal
          isOpen={true}
          onClose={() => setMaterialBeneficiariesModalOpen(false)}
          title="Bénéficiaires de Matériel"
          settingsKey="materialBeneficiaries"
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          inputIdPrefix="admin-mat-beneficiaries"
          protectedValues={['Autre']}
          migrateOnDelete={true}
        />
      )}

      </div>
      )}

      {adminTab === 'dashboard' && (
        <DashboardVisibilitySettings
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onNavigateToDashboard={onNavigateToDashboard}
        />
      )}

      {adminTab === 'users' && (
      <>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" id="admin-users-card">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold font-display text-slate-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-650" />
              <span>Gestion des Comptes Utilisateurs</span>
            </h3>
            <p className="text-xs text-slate-500 font-sans">
              Visualisez les comptes, modifiez leurs informations, activez ou désactivez l'accès, réinitialisez les mots de passe et gérez les profils.
            </p>
          </div>
          <button
            id="btn-toggle-add-user"
            onClick={() => setShowAddUserForm(!showAddUserForm)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{showAddUserForm ? "Fermer le formulaire" : "Nouveau Compte"}</span>
          </button>
        </div>

        {/* Add User Form */}
        <AnimatePresence>
          {showAddUserForm && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-b border-slate-100 bg-slate-50/50"
            >
              <form onSubmit={handleCreateUser} className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans">
                {/* Last Name */}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">Nom</label>
                  <input
                    id="input-user-lastname"
                    type="text"
                    required
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                    placeholder="Nom de famille..."
                    className="w-full bg-white border border-slate-205 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {/* First Name */}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">Prénom</label>
                  <input
                    id="input-user-firstname"
                    type="text"
                    required
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                    placeholder="Prénom..."
                    className="w-full bg-white border border-slate-205 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {/* Email / Login */}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">E-mail (Identifiant)</label>
                  <input
                    id="input-user-email"
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="adresse@mail.tn..."
                    className="w-full bg-white border border-slate-205 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {/* Position */}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">Poste Occupé actuellement</label>
                  <input
                    id="input-user-position"
                    type="text"
                    required
                    value={newPosition}
                    onChange={(e) => setNewPosition(e.target.value)}
                    placeholder="Ex: Chef de Service, Directeur..."
                    className="w-full bg-white border border-slate-205 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                {/* Profile Choice */}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">Profil / Droits d'accès</label>
                  <select
                    id="select-user-profile"
                    value={newProfile}
                    onChange={(e) => setNewProfile(e.target.value as 'admin' | 'user')}
                    className="w-full bg-white border border-slate-205 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="user">Utilisateur Simple (Accès restreint)</option>
                    <option value="admin">Administrateur (Droits complets)</option>
                  </select>
                </div>
                {/* Initial Password */}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700">Mot de passe initial</label>
                  <input
                    id="input-user-password"
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mot de passe..."
                    className="w-full bg-white border border-slate-205 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-slate-200/60 mt-2">
                  <button
                    id="btn-cancel-add-user"
                    type="button"
                    onClick={() => setShowAddUserForm(false)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-lg font-semibold transition-colors cursor-pointer text-slate-700"
                  >
                    Annuler
                  </button>
                  <button
                    id="btn-submit-add-user"
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors cursor-pointer"
                  >
                    Créer le Compte
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Utilisateur</th>
                <th className="py-3 px-4">Identifiant / E-mail</th>
                <th className="py-3 px-4">Poste occupé</th>
                <th className="py-3 px-4 text-center">Profil</th>
                <th className="py-3 px-4 text-center">Statut</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {users.map((u) => {
                const isAdmin = u.profile === 'admin';
                const isSelf = u.id === currentUser?.id;
                
                return (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {u.firstName} {u.lastName} {isSelf && <span className="text-[10px] text-indigo-650 bg-indigo-50 border border-indigo-100 rounded px-1.5 py-0.5 ml-1 font-bold">Moi</span>}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-slate-650">{u.email}</td>
                    <td className="py-3 px-4 text-slate-700">{u.position}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        isAdmin 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {isAdmin ? 'Administrateur' : 'Utilisateur'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        u.active !== false
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-red-50 text-red-700 border border-red-100'
                      }`}>
                        {u.active !== false ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-sans">
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <button
                          id={`btn-edit-user-${u.id}`}
                          onClick={() => openEditUserModal(u)}
                          className="px-2 py-1 bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 rounded-lg font-bold text-[10px] cursor-pointer flex items-center gap-1 transition-colors"
                          title="Modifier le compte"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Modifier</span>
                        </button>

                        <button
                          id={`btn-toggle-active-${u.id}`}
                          onClick={() => handleToggleUserActive(u)}
                          disabled={isSelf && u.active !== false}
                          className={`px-2 py-1 rounded-lg font-bold text-[10px] cursor-pointer flex items-center gap-1 transition-colors border ${
                            u.active !== false
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                          } ${isSelf && u.active !== false ? 'opacity-50 cursor-not-allowed' : ''}`}
                          title={u.active !== false ? 'Désactiver le compte' : 'Activer le compte'}
                        >
                          <Power className="h-3 w-3" />
                          <span>{u.active !== false ? 'Désactiver' : 'Activer'}</span>
                        </button>

                        {resettingUserId === u.id ? (
                          <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-lg border border-slate-200">
                            <input
                              id={`input-reset-pass-${u.id}`}
                              type="password"
                              placeholder="Nouveau MDP..."
                              value={resetPasswordValue}
                              onChange={(e) => setResetPasswordValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleResetPassword(u.id);
                                if (e.key === 'Escape') setResettingUserId(null);
                              }}
                              className="bg-white border border-slate-350 rounded px-2 py-0.5 text-[10px] w-28 focus:outline-none"
                              autoFocus
                            />
                            <button
                              id={`btn-save-reset-pass-${u.id}`}
                              onClick={() => handleResetPassword(u.id)}
                              className="text-green-600 hover:bg-green-150 p-1 rounded font-bold cursor-pointer"
                              title="Valider"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              id={`btn-cancel-reset-pass-${u.id}`}
                              onClick={() => setResettingUserId(null)}
                              className="text-slate-400 hover:bg-slate-250 p-1 rounded cursor-pointer"
                              title="Annuler"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            id={`btn-reset-pass-${u.id}`}
                            onClick={() => { setResettingUserId(u.id); setResetPasswordValue(''); }}
                            className="px-2 py-1 bg-slate-50 hover:bg-amber-50 text-slate-500 hover:text-amber-650 border border-slate-200 hover:border-amber-250 rounded-lg font-bold text-[10px] cursor-pointer flex items-center gap-1 transition-colors"
                            title="Réinitialiser le mot de passe"
                          >
                            <Key className="h-3 w-3" />
                            <span>Réinitialiser MDP</span>
                          </button>
                        )}

                        <button
                          id={`btn-delete-user-${u.id}`}
                          onClick={() => handleDeleteUser(u.id, u.email)}
                          disabled={isAdmin}
                          className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                            isAdmin 
                              ? 'bg-slate-55 text-slate-300 border-slate-100 cursor-not-allowed' 
                              : 'bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-650 border-slate-200 hover:border-red-200'
                          }`}
                          title={isAdmin ? "Impossible de supprimer un administrateur" : "Supprimer cet utilisateur"}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editingUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px]" onClick={closeEditUserModal} />
          <div className="relative w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Modifier le compte utilisateur</h4>
                <p className="text-[11px] text-slate-500">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={closeEditUserModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedUser} className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">Nom</label>
                <input
                  id="edit-user-lastname"
                  type="text"
                  required
                  value={editLastName}
                  onChange={(e) => setEditLastName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">Prénom</label>
                <input
                  id="edit-user-firstname"
                  type="text"
                  required
                  value={editFirstName}
                  onChange={(e) => setEditFirstName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">E-mail (identifiant)</label>
                <input
                  id="edit-user-email"
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">Poste occupé</label>
                <input
                  id="edit-user-position"
                  type="text"
                  required
                  value={editPosition}
                  onChange={(e) => setEditPosition(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">Profil / droits</label>
                <select
                  id="edit-user-profile"
                  value={editProfile}
                  onChange={(e) => setEditProfile(e.target.value as 'admin' | 'user')}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="user">Utilisateur simple</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">Nouveau mot de passe (optionnel)</label>
                <input
                  id="edit-user-password"
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Laisser vide pour conserver l'actuel"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="md:col-span-2 flex items-center justify-between bg-slate-50 border border-slate-100 rounded-lg px-4 py-3">
                <div>
                  <p className="font-semibold text-slate-800">Statut du compte</p>
                  <p className="text-[11px] text-slate-500">Un compte désactivé ne peut plus se connecter.</p>
                </div>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    id="edit-user-active"
                    type="checkbox"
                    checked={editActive}
                    onChange={(e) => setEditActive(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-semibold text-slate-700">{editActive ? 'Compte actif' : 'Compte désactivé'}</span>
                </label>
              </div>
              <div className="md:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeEditUserModal}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-lg font-semibold transition-colors cursor-pointer text-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors cursor-pointer"
                >
                  Enregistrer les modifications
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </>
      )}

      {adminTab === 'audit' && (
        <SystemAuditLog auditLogs={auditLogs} onRefreshAuditLogs={onRefreshAuditLogs} />
      )}

      {adminTab === 'validations' && (
        <ProjectApprovalsPanel
          pendingApprovalCount={pendingApprovalCount}
          onPendingCountChange={onPendingCountChange}
          onDecision={onApprovalDecision}
        />
      )}

    </div>
  );
}
