/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { ProjectMultilateral, ActivityMultilateral, AdminSettings, Material, ActivityBeneficiary } from '../types';
import { TUNISIAN_GOVERNORATES, calculateDuration, getActivityBeneficiaries, countTotalActivityBeneficiaries, isActivityWithinProjectPeriod, ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE, getDelegationsForGovernorate, getAllTunisianMunicipalities } from '../data';
import ActivityBeneficiariesModal from './ActivityBeneficiariesModal';
import SelectableEntityWithQuickCreate from './SelectableEntityWithQuickCreate';
import { ApprovalNotice, PendingFieldsSummary, SensitiveFieldBadge } from './approvals/SensitiveFields';
import { getFieldsPendingApproval } from '../utils/approvalFields';
import { isReferentialValueAccepted, missingReferentialMessage } from '../referentialUtils';
import SearchableSelect from './SearchableSelect';
import { Calendar, Plus, Trash2, ClipboardCheck, Info, CheckCircle, Percent } from 'lucide-react';
import {
  CURRENCY_SELECT_PLACEHOLDER_LABEL,
  CURRENCY_SELECT_PLACEHOLDER_VALUE,
  getCurrencySelectLabel,
  isValidCurrencyCode,
  normalizeCurrencyCode,
  normalizeProjectForeignBudget,
  parseForeignBudgetInput
} from '../utils/currencyLabels';

interface ProjectFormMultilateralProps {
  settings: AdminSettings;
  projectToEdit?: ProjectMultilateral;
  onSave: (project: ProjectMultilateral) => void;
  onCancel: () => void;
  onUpdateSettings: (settings: AdminSettings, options?: { silent?: boolean }) => void;
  canManageReferentials?: boolean;
  /** Profil dont les champs sensibles passent par une validation admin. */
  requiresApproval?: boolean;
}

export default function ProjectFormMultilateral({
  settings,
  projectToEdit,
  onSave,
  onCancel,
  onUpdateSettings,
  canManageReferentials = false,
  requiresApproval = false
}: ProjectFormMultilateralProps) {
  // Multilateral Form fields
  const [name, setName] = useState('');
  const [acronym, setAcronym] = useState('');
  const [programName, setProgramName] = useState('');
  const [localizationType, setLocalizationType] = useState<'national' | 'local'>('national');
  const [governorate, setGovernorate] = useState('');
  const [delegation, setDelegation] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [implementationPartner, setImplementationPartner] = useState('');
  const [financialPartner, setFinancialPartner] = useState('');
  const [budgetTND, setBudgetTND] = useState<string>('');
  const [budgetDevise, setBudgetDevise] = useState<string>('');
  const [budgetCurrencySymbol, setBudgetCurrencySymbol] = useState(CURRENCY_SELECT_PLACEHOLDER_VALUE);
  const [projectManager, setProjectManager] = useState('');
  const [contactName, setContactName] = useState('');
  const [responsibleDepartment, setResponsibleDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState('');
  const [selectedTargetGroups, setSelectedTargetGroups] = useState<string[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [summary, setSummary] = useState('');
  const [objective, setObjective] = useState('');
  const [completionPercentage, setCompletionPercentage] = useState<number>(0);

  // Dynamic lists
  const [results, setResults] = useState<string[]>(['']);
  const [activities, setActivities] = useState<Omit<ActivityMultilateral, 'id'>[]>([
    { index: 1, label: '', status: 'planifiée', beneficiaries: [], result: '', startDate: '', endDate: '' }
  ]);

  // List of materials
  const [materials, setMaterials] = useState<Omit<Material, 'id'>[]>([]);

  // Derived states
  const [durationString, setDurationString] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = useCallback((field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  }, []);

  const currencyOptions =
    settings.budgetCurrencies?.length > 0 ? settings.budgetCurrencies : ['EUR'];

  useEffect(() => {
    const amount = parseForeignBudgetInput(budgetDevise);
    if (amount == null) {
      if (budgetCurrencySymbol !== CURRENCY_SELECT_PLACEHOLDER_VALUE) {
        setBudgetCurrencySymbol(CURRENCY_SELECT_PLACEHOLDER_VALUE);
      }
      return;
    }
    if (
      budgetCurrencySymbol &&
      budgetCurrencySymbol !== CURRENCY_SELECT_PLACEHOLDER_VALUE &&
      !currencyOptions.includes(budgetCurrencySymbol)
    ) {
      setBudgetCurrencySymbol(CURRENCY_SELECT_PLACEHOLDER_VALUE);
    }
  }, [budgetDevise, currencyOptions, budgetCurrencySymbol]);

  const foreignBudgetAmount = parseForeignBudgetInput(budgetDevise);
  const currencySelectRequired = foreignBudgetAmount != null;
  const foreignBudget = normalizeProjectForeignBudget(foreignBudgetAmount, budgetCurrencySymbol || undefined);
  const pendingFields = requiresApproval && projectToEdit
    ? getFieldsPendingApproval(projectToEdit, {
        name: name.trim(),
        acronym: acronym.trim(),
        programName: programName.trim(),
        budgetTND: parseFloat(budgetTND),
        summary: summary.trim(),
        objective: objective.trim(),
        results: results.map((res) => res.trim()).filter(Boolean),
        ...foreignBudget,
      })
    : [];
  const sensitiveBadge = (field: string) =>
    requiresApproval && projectToEdit ? <SensitiveFieldBadge changed={pendingFields.includes(field)} /> : null;

  // Load initial values if editing
  useEffect(() => {
    if (projectToEdit) {
      setName(projectToEdit.name);
      setAcronym(projectToEdit.acronym || '');
      setProgramName(projectToEdit.programName || '');
      setLocalizationType(projectToEdit.localizationType);
      setGovernorate(projectToEdit.governorate || '');
      setDelegation(projectToEdit.delegation || '');
      setMunicipality(projectToEdit.municipality || '');
      setImplementationPartner(projectToEdit.implementationPartner);
      setFinancialPartner(projectToEdit.financialPartner);
      setBudgetTND(projectToEdit.budgetTND?.toString() || '');
      setBudgetDevise(projectToEdit.budgetDevise?.toString() || '');
      setBudgetCurrencySymbol(
        projectToEdit.budgetDevise && projectToEdit.budgetDevise > 0
          ? projectToEdit.budgetCurrencySymbol || CURRENCY_SELECT_PLACEHOLDER_VALUE
          : CURRENCY_SELECT_PLACEHOLDER_VALUE
      );
      setProjectManager(projectToEdit.projectManager);
      setContactName(projectToEdit.contactName);
      setResponsibleDepartment(projectToEdit.responsibleDepartment);
      setEmail(projectToEdit.email);
      setProjectType(projectToEdit.projectType);
      setSelectedTargetGroups(projectToEdit.targetGroups);
      setStartDate(projectToEdit.startDate);
      setEndDate(projectToEdit.endDate);
      setSummary(projectToEdit.summary);
      setObjective(projectToEdit.objective);
      setCompletionPercentage(projectToEdit.completionPercentage);
      setResults(projectToEdit.results.length > 0 ? projectToEdit.results : ['']);
      setActivities(projectToEdit.activities.map(act => ({
        index: act.index,
        label: act.label || '',
        status: act.status,
        beneficiaries: getActivityBeneficiaries(act),
        result: act.result || '',
        startDate: act.startDate,
        endDate: act.endDate
      })));

      if (projectToEdit.materials) {
        setMaterials(projectToEdit.materials.map(m => ({
          reference: m.reference,
          label: m.label,
          quantity: m.quantity,
          price: m.price,
          beneficiary: m.beneficiary || 'Autre'
        })));
      } else {
        setMaterials([]);
      }
    }
  }, [projectToEdit]);

  // Auto-calculated duration
  useEffect(() => {
    if (startDate && endDate) {
      setDurationString(calculateDuration(startDate, endDate));
    } else {
      setDurationString('');
    }
  }, [startDate, endDate]);

  const handleGovernorateChange = (value: string) => {
    setGovernorate(value);
    setDelegation('');
    setMunicipality('');
    clearError('governorate');
    clearError('delegation');
    clearError('municipality');
  };

  const handleDelegationChange = (value: string) => {
    setDelegation(value);
    clearError('delegation');
  };

  // Handlers for Target Groups
  const handleToggleTargetGroup = (group: string) => {
    if (selectedTargetGroups.includes(group)) {
      setSelectedTargetGroups(selectedTargetGroups.filter(g => g !== group));
    } else {
      setSelectedTargetGroups([...selectedTargetGroups, group]);
    }
    clearError('targetGroups');
  };

  // Handlers for Results
  const handleAddResult = () => {
    setResults([...results, '']);
    clearError('results');
  };

  const handleRemoveResult = (idx: number) => {
    if (results.length === 1) {
      alert("Il faut au moins insérer un résultat attendu pour le projet.");
      return;
    }
    setResults(results.filter((_, i) => i !== idx));
    clearError('results');
  };

  const handleUpdateResult = (idx: number, val: string) => {
    const updated = [...results];
    updated[idx] = val;
    setResults(updated);
    clearError('results');
  };

  // Handlers for Activities list
  const handleAddActivity = () => {
    const nextIndex = activities.length + 1;
    setActivities([
      ...activities,
      { index: nextIndex, label: '', status: 'planifiée', beneficiaries: [], result: '', startDate: '', endDate: '' }
    ]);
    clearError('activities');
  };

  const handleRemoveActivity = (idxToRemove: number) => {
    if (activities.length === 1) {
      alert("Il faut saisir au moins une activité reliée pour le projet.");
      return;
    }
    const filtered = activities.filter((_, idx) => idx !== idxToRemove);
    const reindexed = filtered.map((act, idx) => ({
      ...act,
      index: idx + 1
    }));
    setActivities(reindexed);
    clearError('activities');
  };

  const handleUpdateActivity = (indexInArray: number, field: 'status' | 'result' | 'startDate' | 'endDate' | 'label', value: string) => {
    const updated = [...activities];
    updated[indexInArray] = {
      ...updated[indexInArray],
      [field]: value
    };
    setActivities(updated);
    clearError('activities');
  };

  const handleUpdateActivityBeneficiaries = (indexInArray: number, beneficiaries: ActivityBeneficiary[]) => {
    const updated = [...activities];
    updated[indexInArray] = {
      ...updated[indexInArray],
      beneficiaries
    };
    setActivities(updated);
    clearError('activities');
  };

  const totalBeneficiariesCount = countTotalActivityBeneficiaries(activities);

  // Add a material row
  const handleAddMaterial = () => {
    setMaterials([
      ...materials,
      { reference: '', label: '', quantity: 1, price: 0, beneficiary: 'Autre' }
    ]);
    clearError('materials');
  };

  // Remove a material row
  const handleRemoveMaterial = (idxToRemove: number) => {
    setMaterials(materials.filter((_, idx) => idx !== idxToRemove));
    clearError('materials');
  };

  // Update material fields
  const handleUpdateMaterial = (indexInArray: number, field: keyof Omit<Material, 'id'>, value: any) => {
    const updated = [...materials];
    updated[indexInArray] = {
      ...updated[indexInArray],
      [field]: value
    };
    setMaterials(updated);
    clearError('materials');
  };

  // Submit validation
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    // Standard string validators
    if (!name.trim()) newErrors.name = "Le nom de projet est un champ obligatoire.";
    if (!implementationPartner.trim()) newErrors.implementationPartner = "La partenaire de mise en œuvre est obligatoire.";
    else if (!isReferentialValueAccepted(settings.implementationPartners, implementationPartner, projectToEdit?.implementationPartner))
      newErrors.implementationPartner = missingReferentialMessage('Partenaire de mise en œuvre', canManageReferentials);
    if (!financialPartner.trim()) newErrors.financialPartner = "Le partenaire financier est obligatoire.";
    else if (!isReferentialValueAccepted(settings.financialPartners, financialPartner, projectToEdit?.financialPartner))
      newErrors.financialPartner = missingReferentialMessage('Partenaire financier', canManageReferentials);
    const budgetTndTrimmed = budgetTND.trim();
    if (budgetTndTrimmed === '') {
      newErrors.budgetTND = 'Le budget de projet en dinar est obligatoire.';
    } else {
      const budgetTndNum = parseFloat(budgetTndTrimmed);
      if (Number.isNaN(budgetTndNum)) {
        newErrors.budgetTND = 'Le budget de projet en dinar doit être un nombre valide.';
      } else if (budgetTndNum < 0) {
        newErrors.budgetTND = 'Le budget de projet en dinar ne peut pas être négatif.';
      }
    }

    const foreignAmount = parseForeignBudgetInput(budgetDevise);
    if (foreignAmount != null && !isValidCurrencyCode(normalizeCurrencyCode(budgetCurrencySymbol))) {
      newErrors.budgetCurrencySymbol =
        'Veuillez choisir une devise lorsque le budget en devise est renseigné.';
    }
    if (!projectManager.trim()) newErrors.projectManager = "Le nom du chef de projet est obligatoire.";
    else if (!isReferentialValueAccepted(settings.projectManagers, projectManager, projectToEdit?.projectManager))
      newErrors.projectManager = missingReferentialMessage('Chef de projet', canManageReferentials);
    if (!contactName.trim()) newErrors.contactName = "Le nom de contact est obligatoire.";
    else if (!isReferentialValueAccepted(settings.contactNames, contactName, projectToEdit?.contactName))
      newErrors.contactName = missingReferentialMessage('Nom de contact', canManageReferentials);
    if (!responsibleDepartment.trim()) newErrors.responsibleDepartment = "Le département responsable est obligatoire.";
    else if (!isReferentialValueAccepted(settings.responsibleDepartments, responsibleDepartment, projectToEdit?.responsibleDepartment))
      newErrors.responsibleDepartment = missingReferentialMessage('Département responsable', canManageReferentials);
    
    // Email validator
    if (!email.trim()) {
      newErrors.email = "L'adresse e-mail est obligatoire.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "L'adresse e-mail saisie n'est pas valide.";
    } else if (!isReferentialValueAccepted(settings.multilateralEmails, email, projectToEdit?.email)) {
      newErrors.email = missingReferentialMessage('E-mail', canManageReferentials);
    }

    if (!projectType) newErrors.projectType = "Le type de projet est obligatoire.";
    if (!startDate) newErrors.startDate = "La date de début du projet est obligatoire.";
    if (!endDate) newErrors.endDate = "La date de fin du projet est obligatoire.";
    
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      newErrors.endDate = "La date de fin ne peut pas précéder la date de début.";
    }

    // Geolocation constraints
    if (localizationType === 'local') {
      if (!governorate) newErrors.governorate = "Le gouvernorat est obligatoire pour un projet local.";
      if (!delegation) newErrors.delegation = "La délégation est obligatoire pour un projet local.";
      if (!municipality) newErrors.municipality = "La municipalité est obligatoire pour un projet local.";
    }

    // Text descriptions
    if (!summary.trim()) newErrors.summary = "Le résumé du projet est obligatoire.";
    if (!objective.trim()) newErrors.objective = "L'objectif général du projet est obligatoire.";

    if (selectedTargetGroups.length === 0) {
      newErrors.targetGroups = 'Veuillez sélectionner au moins un groupe cible pour le projet.';
    }

    // Results validity
    const emptyResults = results.some(res => !res.trim());
    if (emptyResults) {
      newErrors.results = "Chaque ligne de résultat ajoutée doit être remplie.";
    }

    // Activities verification
    const invalidAct = activities.some(act =>
      !act.label.trim() || !act.result.trim() || !act.startDate || !act.endDate
      || act.beneficiaries.some(b => !b.label.trim() || b.count < 1)
    );
    if (invalidAct) {
      newErrors.activities = "Toutes les activités doivent avoir un libellé, un résultat et une période de réalisation définis.";
    }

    // Activity timeline validation
    const timelineErr = activities.some(act => act.startDate && act.endDate && new Date(act.endDate) < new Date(act.startDate));
    if (timelineErr) {
      newErrors.activities = "La date fin d'une activité ne peut pas être antérieure à sa date de début.";
    }

    if (!newErrors.activities && startDate && endDate) {
      const outsideProject = activities.some(
        (act) => act.startDate && act.endDate && !isActivityWithinProjectPeriod(act.startDate, act.endDate, startDate, endDate)
      );
      if (outsideProject) {
        newErrors.activities = ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE;
      }
    }

    // Validate materials
    const invalidMaterial = materials.some(mat => !mat.reference.trim() || !mat.label.trim() || mat.quantity <= 0 || mat.price < 0 || !mat.beneficiary?.trim());
    if (invalidMaterial) {
      newErrors.materials = "Toutes les lignes de matériel ajoutées doivent être complètement renseignées (référence, libellé, quantité positive, prix et bénéficiaire obligatoires).";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const formEl = document.getElementById('multilateral-form');
      if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Build saved object
    const finalActivities: ActivityMultilateral[] = activities.map((act, i) => {
      const existingAct = projectToEdit?.activities.find(a => a.index === act.index);
      return {
        id: existingAct ? existingAct.id : `act-m-saved-${Date.now()}-${i}`,
        ...act
      };
    });

    const finalResults = results.map(res => res.trim()).filter(Boolean);

    const finalMaterials: Material[] = materials.map((mat, i) => {
      const existingMat = projectToEdit?.materials?.find((_, idx) => idx === i);
      return {
        id: existingMat ? existingMat.id : `mat-m-saved-${Date.now()}-${i}`,
        ...mat
      };
    });

    const project: ProjectMultilateral = {
      id: projectToEdit ? projectToEdit.id : `mul-${Date.now()}`,
      displayCode: projectToEdit?.displayCode,
      type: 'multilateral',
      name: name.trim(),
      acronym: acronym.trim() || undefined,
      programName: programName.trim() || undefined,
      localizationType,
      governorate: localizationType === 'local' ? governorate : undefined,
      delegation: localizationType === 'local' ? delegation : undefined,
      municipality: localizationType === 'local' ? municipality : undefined,
      implementationPartner: implementationPartner.trim(),
      financialPartner: financialPartner.trim(),
      budgetTND: parseFloat(budgetTND),
      ...foreignBudget,
      projectManager: projectManager.trim(),
      contactName: contactName.trim(),
      responsibleDepartment: responsibleDepartment.trim(),
      email: email.trim(),
      projectType,
      targetGroups: selectedTargetGroups,
      startDate,
      endDate,
      durationString: durationString || 'Inconnue',
      summary: summary.trim(),
      objective: objective.trim(),
      results: finalResults,
      activities: finalActivities,
      materials: finalMaterials,
      completionPercentage,
      createdAt: projectToEdit ? projectToEdit.createdAt : new Date().toISOString()
    };

    onSave(project);
  };

  const governorateOptions = Object.keys(TUNISIAN_GOVERNORATES).sort((a, b) => a.localeCompare(b, 'fr'));
  const delegationOptions = governorate ? getDelegationsForGovernorate(governorate) : [];
  const municipalityOptions = governorate ? getAllTunisianMunicipalities() : [];

  return (
    <form onSubmit={handleSubmit} id="multilateral-form" className="space-y-8 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-xs">
      
      {/* Header and Details */}
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg">
          <ClipboardCheck className="h-6 w-6" id="mul-form-icon" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {projectToEdit ? `Modification : ${projectToEdit.acronym || projectToEdit.name}` : "Nouvelle Saisie : Projet Multilatéral"}
          </h2>
          <p className="text-sm text-slate-500 mt-1">Fournissez les caractéristiques analytiques, géographiques et les activités à période de réalisation de la fiche.</p>
        </div>
      </div>

      {requiresApproval && <ApprovalNotice isEdit={Boolean(projectToEdit)} />}

      {Object.keys(errors).length > 0 && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 text-sm rounded-lg space-y-1">
          <p className="font-semibold flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-red-600" />
            Veuillez corriger les erreurs suivantes :
          </p>
          <ul className="list-disc list-inside pl-6 space-y-0.5">
            {Object.entries(errors).map(([field, message]) => (
              <li key={field}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* BLOCK 1: Identification de Base */}
      <div className="space-y-6">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">1. État Civil & Programme</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Nom du projet */}
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="proj-name" className="block text-sm font-medium text-slate-700">
              Nom Officiel du Projet <span className="text-red-500">*</span>
              {sensitiveBadge('name')}
            </label>
            <input
              id="proj-name"
              type="text"
              placeholder="Ex: Projet de Modernisation Technologique des Réseaux Hydriques"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError('name');
              }}
              className={`w-full text-sm bg-slate-50 border rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                errors.name ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
              }`}
            />
            {errors.name && <p className="text-xs text-red-600">{errors.name}</p>}
          </div>

          {/* Acronyme */}
          <div className="space-y-1.5">
            <label htmlFor="proj-acronym" className="block text-sm font-medium text-slate-700">
              Acronyme du Projet <span className="text-slate-400 font-normal">(Facultatif)</span>
              {sensitiveBadge('acronym')}
            </label>
            <input
              id="proj-acronym"
              type="text"
              placeholder="Ex: HYDRO-MODERN"
              value={acronym}
              onChange={(e) => setAcronym(e.target.value)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Nom de Programme */}
          <div className="space-y-1.5">
            <label htmlFor="proj-program" className="block text-sm font-medium text-slate-700">
              Nom du Programme global <span className="text-slate-400 font-normal">(Facultatif)</span>
              {sensitiveBadge('programName')}
            </label>
            <input
              id="proj-program"
              type="text"
              placeholder="Ex: Plan National de l'Eau Horizon 2040"
              value={programName}
              onChange={(e) => setProgramName(e.target.value)}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>
        </div>
      </div>

      {/* BLOCK 2: Localisation avec cascade Tunisie */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">2. Localisation du Projet</h3>
        
        <div className="space-y-4">
          <span className="block text-sm font-medium text-slate-700">Portée du Projet <span className="text-red-500">*</span></span>
          <div className="flex gap-4">
            <label className={`flex-1 flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer transition-all ${
              localizationType === 'national' ? 'bg-indigo-50 border-indigo-200 text-indigo-950 font-medium' : 'bg-slate-55 border-slate-200 hover:bg-slate-50'
            }`}>
              <input
                type="radio"
                name="locality"
                checked={localizationType === 'national'}
                onChange={() => setLocalizationType('national')}
                className="h-4 w-4 text-indigo-600 focus:ring-0"
              />
              <div className="text-xs">
                <span className="block font-semibold">Projet National</span>
                <span className="text-slate-500 block font-normal mt-0.5">L'impact et la répartition concernent l'échelle globale de la Tunisie.</span>
              </div>
            </label>

            <label className={`flex-1 flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer transition-all ${
              localizationType === 'local' ? 'bg-indigo-50 border-indigo-200 text-indigo-950 font-medium' : 'bg-slate-55 border-slate-200 hover:bg-slate-50'
            }`}>
              <input
                type="radio"
                name="locality"
                checked={localizationType === 'local'}
                onChange={() => setLocalizationType('local')}
                className="h-4 w-4 text-indigo-600 focus:ring-0"
              />
              <div className="text-xs">
                <span className="block font-semibold">Projet Localisé</span>
                <span className="text-slate-500 block font-normal mt-0.5">Le projet cible un gouvernorat, une délégation et une municipalité précis.</span>
              </div>
            </label>
          </div>
        </div>

        {/* Formulaires d'impact local (Governorat cascading filter list) */}
        {localizationType === 'local' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-slate-50 rounded-xl border border-slate-150" id="tunisia-local-selectors">
            <SearchableSelect
              id="gov"
              label={<>Gouvernorat de Tunisie <span className="text-red-500">*</span></>}
              value={governorate}
              onChange={handleGovernorateChange}
              options={governorateOptions}
              error={errors.governorate}
              placeholder="Rechercher un gouvernorat..."
            />

            <SearchableSelect
              id="deleg"
              label={<>Délégation <span className="text-red-500">*</span></>}
              value={delegation}
              onChange={handleDelegationChange}
              options={delegationOptions}
              disabled={!governorate}
              error={errors.delegation}
              placeholder="Rechercher une délégation..."
              disabledPlaceholder="-- Choisir d'abord le gouvernorat --"
            />

            <SearchableSelect
              id="muni"
              label={<>Municipalité associée <span className="text-red-500">*</span></>}
              value={municipality}
              onChange={(value) => {
                setMunicipality(value);
                clearError('municipality');
              }}
              options={municipalityOptions}
              disabled={!governorate}
              error={errors.municipality}
              placeholder="Rechercher une municipalité..."
              disabledPlaceholder="-- Choisir d'abord le gouvernorat --"
            />
          </div>
        )}
      </div>

      {/* BLOCK 3: Partenaires & Budgets */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">3. Acteurs & Budget</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Partenaire mise en œuvre */}
          <SelectableEntityWithQuickCreate
            id="impl-part"
            label={<>Partenaire de Mise en Œuvre <span className="text-red-500">*</span></>}
            options={settings.implementationPartners}
            value={implementationPartner}
            originalValue={projectToEdit?.implementationPartner}
            onChange={(v) => { setImplementationPartner(v); clearError('implementationPartner'); }}
            settingsKey="implementationPartners"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.implementationPartner}
            helperText="Ex: Ministère de l'Environnement, ANPE..."
            required
          />

          {/* Partenaire financier */}
          <SelectableEntityWithQuickCreate
            id="fin-part"
            label={<>Partenaire Financier / Bailleurs <span className="text-red-500">*</span></>}
            options={settings.financialPartners}
            value={financialPartner}
            originalValue={projectToEdit?.financialPartner}
            onChange={(v) => { setFinancialPartner(v); clearError('financialPartner'); }}
            settingsKey="financialPartners"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.financialPartner}
            helperText="Ex: Banque Mondiale, BEI, Union Européenne..."
            required
          />

          {/* Budget Dinar (Obligatoire) */}
          <div className="space-y-1.5">
            <label htmlFor="mul-budget-tnd" className="block text-sm font-medium text-slate-700">
              Budget Global en Dinar (TND) <span className="text-red-500">*</span>
              {sensitiveBadge('budgetTND')}
            </label>
            <div className="relative">
              <input
                id="mul-budget-tnd"
                type="number"
                min="0"
                step="any"
                placeholder="Ex: 24500000"
                value={budgetTND}
                onChange={(e) => {
                  setBudgetTND(e.target.value);
                  clearError('budgetTND');
                }}
                className={`w-full text-sm bg-slate-50 border rounded-lg pl-3.5 pr-14 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                  errors.budgetTND ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
                }`}
              />
              <span className="absolute right-3.5 top-3.5 font-semibold text-xs text-slate-400">TND</span>
            </div>
            {errors.budgetTND && <p className="text-xs text-red-600">{errors.budgetTND}</p>}
          </div>

          {/* Budget Devise (Facultatif) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="mul-budget-dev" className="block text-sm font-medium text-slate-700">
                Budget Devise <span className="text-slate-450 text-[11px] font-normal">(Optionnel)</span>
                {sensitiveBadge('budgetDevise')}
              </label>
              <input
                id="mul-budget-dev"
                type="number"
                min="0"
                step="any"
                placeholder="Ex: 7500000"
                value={budgetDevise}
                onChange={(e) => {
                  const next = e.target.value;
                  setBudgetDevise(next);
                  clearError('budgetCurrencySymbol');
                  if (parseForeignBudgetInput(next) == null) {
                    setBudgetCurrencySymbol(CURRENCY_SELECT_PLACEHOLDER_VALUE);
                  }
                }}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all focus:border-indigo-500"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="mul-budget-dev-symbol" className="block text-sm font-medium text-slate-700">
                Devise{' '}
                {currencySelectRequired ? (
                  <span className="text-red-600">*</span>
                ) : (
                  <span className="text-slate-400 font-normal text-[11px]">(si budget devise)</span>
                )}
                {pendingFields.includes('budgetCurrencySymbol') && sensitiveBadge('budgetCurrencySymbol')}
              </label>
              <select
                id="mul-budget-dev-symbol"
                value={budgetCurrencySymbol}
                onChange={(e) => {
                  setBudgetCurrencySymbol(e.target.value);
                  clearError('budgetCurrencySymbol');
                }}
                disabled={!currencySelectRequired}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white focus:border-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value={CURRENCY_SELECT_PLACEHOLDER_VALUE}>{CURRENCY_SELECT_PLACEHOLDER_LABEL}</option>
                {currencyOptions.map((code) => (
                  <option key={code} value={code}>
                    {getCurrencySelectLabel(code)}
                  </option>
                ))}
              </select>
              {errors.budgetCurrencySymbol && (
                <p className="text-xs text-red-600">{errors.budgetCurrencySymbol}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* BLOCK 4: Responsables & Messagerie */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">4. Gouvernance, Chef de projet & Contacts</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Chef de Projet */}
          <SelectableEntityWithQuickCreate
            id="manager"
            label={<>Chef de Projet Titulaire <span className="text-red-500">*</span></>}
            options={settings.projectManagers}
            value={projectManager}
            originalValue={projectToEdit?.projectManager}
            onChange={(v) => { setProjectManager(v); clearError('projectManager'); }}
            settingsKey="projectManagers"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.projectManager}
            helperText="Ex: Dr. Moncef Slimani"
            required
          />

          {/* Nom du Contact */}
          <SelectableEntityWithQuickCreate
            id="contact-name"
            label={<>Nom de Contact du Projet <span className="text-red-500">*</span></>}
            options={settings.contactNames}
            value={contactName}
            originalValue={projectToEdit?.contactName}
            onChange={(v) => { setContactName(v); clearError('contactName'); }}
            settingsKey="contactNames"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.contactName}
            helperText="Ex: Mme Salma Trabelsi"
            required
          />

          {/* Département responsable */}
          <SelectableEntityWithQuickCreate
            id="dept"
            label={<>Département Responsable <span className="text-red-500">*</span></>}
            options={settings.responsibleDepartments}
            value={responsibleDepartment}
            originalValue={projectToEdit?.responsibleDepartment}
            onChange={(v) => { setResponsibleDepartment(v); clearError('responsibleDepartment'); }}
            settingsKey="responsibleDepartments"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.responsibleDepartment}
            helperText="Ex: Direction de la Planification Globale"
            required
          />

          {/* E-mail (mail obligatoire) */}
          <SelectableEntityWithQuickCreate
            id="email"
            label={<>Messagerie Électronique du Projet <span className="text-red-500">*</span></>}
            options={settings.multilateralEmails}
            value={email}
            originalValue={projectToEdit?.email}
            onChange={(v) => { setEmail(v); clearError('email'); }}
            settingsKey="multilateralEmails"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.email}
            helperText="Ex: contact.muni@site.tn"
            required
          />
        </div>
      </div>

      {/* BLOCK 5: Types de Projets & Groupes cibles de l'Administrateur */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">5. Description Analytique Admin</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Type de projet (administrateur unique) */}
          <SelectableEntityWithQuickCreate
            id="multilateral-project-type"
            label={<>Type de Projet Multilatéral <span className="text-red-500">*</span></>}
            options={settings.multilateralTypes}
            value={projectType}
            originalValue={projectToEdit?.projectType}
            onChange={(value) => {
              setProjectType(value);
              clearError('projectType');
            }}
            settingsKey="multilateralTypes"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.projectType}
          />

          {/* Taux de Réalisation (%) */}
          <div className="space-y-1.5">
            <label htmlFor="percentage" className="block text-sm font-medium text-slate-700">
              Taux de Réalisation Global du Projet <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="percentage"
                type="number"
                min="0"
                max="100"
                value={completionPercentage}
                onChange={(e) => setCompletionPercentage(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white focus:border-indigo-500 transition-all font-semibold"
              />
              <div className="absolute right-3.5 top-3 pt-0.5 text-slate-500">
                <Percent className="h-4 w-4" />
              </div>
            </div>
            {/* Elegant slider */}
            <input
              id="percentage-slider"
              type="range"
              min="0"
              max="100"
              value={completionPercentage}
              onChange={(e) => setCompletionPercentage(parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-2"
            />
          </div>
        </div>

        {/* Groupe cible (multiple choices administrateur) */}
        <SelectableEntityWithQuickCreate
          id="multilateral-target-groups"
          mode="multiselect"
          label={<>Groupes Cibles Visés <span className="text-slate-400 font-normal">(Choix multiples)</span></>}
          options={settings.multilateralTargetGroups}
          selectedValues={selectedTargetGroups}
          originalValues={projectToEdit?.targetGroups}
          onToggle={handleToggleTargetGroup}
          settingsKey="multilateralTargetGroups"
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          canManage={canManageReferentials}
          error={errors.targetGroups}
        />
      </div>

      {/* BLOCK 6: Dates de projet multilatéraux */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">6. Calendrier & Durée</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          {/* Date de Début */}
          <div className="space-y-1.5 relative">
            <label htmlFor="mul-start-date" className="block text-sm font-medium text-slate-700">
              Date Début <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="mul-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  clearError('startDate');
                  clearError('endDate');
                }}
                onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                className={`w-full text-sm bg-slate-50 border rounded-lg pl-3.5 pr-10 py-2 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                  errors.startDate ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
                }`}
              />
              <Calendar className="absolute right-3.5 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
            {errors.startDate && <p className="text-xs text-red-600">{errors.startDate}</p>}
          </div>

          {/* Date de Fin */}
          <div className="space-y-1.5 relative">
            <label htmlFor="mul-end-date" className="block text-sm font-medium text-slate-700">
              Date Fin <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="mul-end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  clearError('endDate');
                }}
                onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                className={`w-full text-sm bg-slate-50 border rounded-lg pl-3.5 pr-10 py-2 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                  errors.endDate ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
                }`}
              />
              <Calendar className="absolute right-3.5 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
            {errors.endDate && <p className="text-xs text-red-600">{errors.endDate}</p>}
          </div>

          {/* Durée de projet calculée */}
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Durée de vie</span>
              <div className="text-base font-bold text-slate-800" id="mul-duration-display">
                {durationString ? (
                  <span className="text-indigo-700 font-semibold">{durationString}</span>
                ) : (
                  <span className="text-slate-400 font-normal text-sm">Précisez dates</span>
                )}
              </div>
            </div>
            <div className="rounded-full bg-indigo-50 p-1.5 text-indigo-600">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>

      {/* BLOCK 7: Résumé, Objectif, Résultats attendus (Obligatoire) */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">7. Narrative du Projet</h3>
        
        {/* Résumé (Zone étendue obligatoire) */}
        <div className="space-y-1.5">
          <label htmlFor="summary" className="block text-sm font-medium text-slate-700">
            Résumé du Projet <span className="text-red-500">*</span>
            {sensitiveBadge('summary')}
          </label>
          <textarea
            id="summary"
            rows={4}
            placeholder="Rédigez un résumé détaillé intégrant l'environnement d'impact du projet..."
            value={summary}
            onChange={(e) => {
              setSummary(e.target.value);
              clearError('summary');
            }}
            className={`w-full text-sm bg-slate-50 border rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
              errors.summary ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
            }`}
          />
          {errors.summary && <p className="text-xs text-red-600">{errors.summary}</p>}
        </div>

        {/* Objectif (Zone étendue obligatoire) */}
        <div className="space-y-1.5">
          <label htmlFor="objective" className="block text-sm font-medium text-slate-700">
            Objectif Général du Projet <span className="text-red-500">*</span>
            {sensitiveBadge('objective')}
          </label>
          <textarea
            id="objective"
            rows={3}
            placeholder="Formulez l'impact attendu et le but stratégique général..."
            value={objective}
            onChange={(e) => {
              setObjective(e.target.value);
              clearError('objective');
            }}
            className={`w-full text-sm bg-slate-50 border rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
              errors.objective ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
            }`}
          />
          {errors.objective && <p className="text-xs text-red-600">{errors.objective}</p>}
        </div>

        {/* Liste des résultats attendus (nombre imprévu) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-700">
              Résultats Attendus <span className="text-red-500">*</span>
              {sensitiveBadge('results')}
            </label>
            <button
              id="btn-add-result"
              type="button"
              onClick={handleAddResult}
              className="text-xs p-1.5 font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded flex items-center gap-1 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              <span>Ajouter un résultat</span>
            </button>
          </div>

          <div className="space-y-2" id="results-inputs-list">
            {results.map((result, idx) => (
              <div key={`res-${idx}`} className="flex gap-2 items-center">
                <span className="text-xs text-slate-400 font-bold shrink-0 w-16">Résultat {idx + 1}</span>
                <input
                  id={`result-input-${idx}`}
                  type="text"
                  placeholder="Ex: Formulation du décret exécutif adopté..."
                  value={result}
                  onChange={(e) => handleUpdateResult(idx, e.target.value)}
                  className="flex-1 text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-1 focus:ring-indigo-500"
                />
                <button
                  id={`btn-remove-result-${idx}`}
                  type="button"
                  onClick={() => handleRemoveResult(idx)}
                  className="text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-lg p-1.5 transition-colors cursor-pointer"
                  title="Supprimer la ligne"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BLOCK 8: Activités à période de réalisation */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">8. Liste des Activités avec Périodes</h3>
            <p className="text-xs text-slate-500">Chaque activité doit comporter un libellé, un résultat et une plage temporelle d'exécution ; les bénéficiaires sont facultatifs.</p>
          </div>
          
          <button
            id="btn-add-mul-activity"
            type="button"
            onClick={handleAddActivity}
            className="text-xs font-semibold px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-md hover:bg-indigo-100 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter une Activité</span>
          </button>
        </div>

        <div className="space-y-4" id="mul-activities-list">
          {activities.map((activity, indexInArray) => (
            <div
              key={`mulact-${indexInArray}`}
              className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-3 hover:border-slate-200 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase">Référence</span>
                  <span className="h-7 min-w-[2rem] px-2 font-bold text-xs bg-slate-200 text-slate-700 rounded-md flex items-center justify-center font-mono">
                    {activity.index}
                  </span>
                  <span className="text-[10px] text-slate-400 italic">(auto)</span>
                </div>
                <button
                  id={`btn-remove-mul-activity-${indexInArray}`}
                  type="button"
                  onClick={() => handleRemoveActivity(indexInArray)}
                  className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
                  title="Enlever cet élément"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-12 space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase">
                    Libellé <span className="text-red-500">*</span>
                  </label>
                  <input
                    id={`mul-activity-label-${indexInArray}`}
                    type="text"
                    placeholder="Ex: Formation aux outils numériques..."
                    value={activity.label}
                    onChange={(e) => handleUpdateActivity(indexInArray, 'label', e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase">État <span className="text-red-500">*</span></label>
                  <select
                    id={`mul-activity-status-${indexInArray}`}
                    value={activity.status}
                    onChange={(e) => handleUpdateActivity(indexInArray, 'status', e.target.value as 'planifiée' | 'réalisée')}
                    className="w-full text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none"
                  >
                    <option value="planifiée">🔴 Planifiée</option>
                    <option value="réalisée">🟢 Réalisée</option>
                  </select>
                </div>

                <div className="md:col-span-4 grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase">Début <span className="text-red-500">*</span></label>
                    <input
                      id={`mul-activity-start-${indexInArray}`}
                      type="date"
                      value={activity.startDate}
                      min={startDate || undefined}
                      max={endDate || undefined}
                      onChange={(e) => handleUpdateActivity(indexInArray, 'startDate', e.target.value)}
                      onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                      className="w-full text-xs bg-white border border-slate-200 rounded-md p-1 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase">Fin <span className="text-red-500">*</span></label>
                    <input
                      id={`mul-activity-end-${indexInArray}`}
                      type="date"
                      value={activity.endDate}
                      min={activity.startDate || startDate || undefined}
                      max={endDate || undefined}
                      onChange={(e) => handleUpdateActivity(indexInArray, 'endDate', e.target.value)}
                      onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                      className="w-full text-xs bg-white border border-slate-200 rounded-md p-1 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="md:col-span-6 space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase">Résultat associé <span className="text-red-500">*</span></label>
                  <input
                    id={`mul-activity-result-${indexInArray}`}
                    type="text"
                    placeholder="Ex: 50 jeunes formés et insérés professionnellement..."
                    value={activity.result}
                    onChange={(e) => handleUpdateActivity(indexInArray, 'result', e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="md:col-span-12 space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase">Bénéficiaires <span className="text-slate-400 font-normal">(Facultatif)</span></label>
                  <ActivityBeneficiariesModal
                    beneficiaries={activity.beneficiaries}
                    onChange={(beneficiaries) => handleUpdateActivityBeneficiaries(indexInArray, beneficiaries)}
                    inputIdPrefix={`mul-activity-beneficiary-${indexInArray}`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2">
            Total bénéficiaires du projet :{' '}
            <span className="font-bold text-indigo-700">{totalBeneficiariesCount}</span>
          </div>
        </div>
      </div>

      {/* BLOCK 9: Matériels */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">8. Suivi du Matériel Reçu</h3>
            <p className="text-xs text-slate-450">Déclarez les matériels et équipements reçus ou prévus dans le cadre de ce projet.</p>
          </div>
          
          <button
            id="btn-add-material"
            type="button"
            onClick={handleAddMaterial}
            className="text-xs font-semibold px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter un Matériel</span>
          </button>
        </div>

        {errors.materials && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-red-600" />
            <span>{errors.materials}</span>
          </div>
        )}

        {materials.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-4 text-center border border-dashed border-slate-200 rounded-xl">
            Aucun matériel déclaré pour le moment. Cliquez sur "Ajouter un Matériel" pour commencer le suivi.
          </p>
        ) : (
          <div className="space-y-4" id="mul-materials-list">
            <div className="overflow-x-auto border border-slate-150 rounded-xl bg-slate-50/50">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">Référence</th>
                    <th className="py-2.5 px-3">Libellé</th>
                    <th className="py-2.5 px-3 w-24">Quantité</th>
                    <th className="py-2.5 px-3 w-36">Prix Unit. (TND)</th>
                    <th className="py-2.5 px-3 w-44">Bénéficiaire <span className="text-red-500">*</span></th>
                    <th className="py-2.5 px-3 w-36">Total (TND)</th>
                    <th className="py-2.5 px-3 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 text-xs text-slate-800">
                  {materials.map((material, idx) => {
                    const lineTotal = material.quantity * material.price;
                    return (
                      <tr key={`matrow-mul-${idx}`} className="bg-white">
                        <td className="p-2">
                          <input
                            id={`mat-ref-mul-${idx}`}
                            type="text"
                            placeholder="Ex: REF-402"
                            value={material.reference}
                            onChange={(e) => handleUpdateMaterial(idx, 'reference', e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md p-1.5 focus:outline-none focus:border-indigo-400"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            id={`mat-label-mul-${idx}`}
                            type="text"
                            placeholder="Ex: Routeur Wifi Cisco"
                            value={material.label}
                            onChange={(e) => handleUpdateMaterial(idx, 'label', e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md p-1.5 focus:outline-none focus:border-indigo-400"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            id={`mat-qty-mul-${idx}`}
                            type="number"
                            min="1"
                            placeholder="1"
                            value={material.quantity}
                            onChange={(e) => handleUpdateMaterial(idx, 'quantity', parseInt(e.target.value) || 0)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md p-1.5 focus:outline-none focus:border-indigo-400"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            id={`mat-price-mul-${idx}`}
                            type="number"
                            min="0"
                            placeholder="0"
                            value={material.price || ''}
                            onChange={(e) => handleUpdateMaterial(idx, 'price', parseFloat(e.target.value) || 0)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md p-1.5 focus:outline-none focus:border-indigo-400"
                          />
                        </td>
                        <td className="p-2">
                          <SelectableEntityWithQuickCreate
                            id={`mat-beneficiary-mul-${idx}`}
                            label=""
                            options={settings.materialBeneficiaries}
                            value={material.beneficiary || 'Autre'}
                            onChange={(value) => handleUpdateMaterial(idx, 'beneficiary', value)}
                            settingsKey="materialBeneficiaries"
                            settings={settings}
                            onUpdateSettings={onUpdateSettings}
                            canManage={canManageReferentials}
                            selectClassName="w-full text-xs bg-slate-50 border border-slate-200 rounded-md p-1.5 focus:outline-none focus:border-indigo-400"
                          />
                        </td>
                        <td className="p-2 font-mono font-bold text-slate-900">
                          {lineTotal.toLocaleString('fr-TN')} DT
                        </td>
                        <td className="p-2 text-center">
                          <button
                            id={`btn-remove-material-mul-${idx}`}
                            type="button"
                            onClick={() => handleRemoveMaterial(idx)}
                            className="text-slate-400 hover:text-red-655 p-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
                            title="Supprimer la ligne"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Totals Summary Row */}
                  <tr className="bg-indigo-50/50 font-bold border-t border-slate-350">
                    <td colSpan={5} className="py-3 px-3 text-right text-indigo-950 text-xs uppercase tracking-wide">
                      Valeur totale estimée du matériel :
                    </td>
                    <td colSpan={2} className="py-3 px-3 text-left font-extrabold font-mono text-indigo-700 text-sm">
                      {materials.reduce((sum, m) => sum + (m.quantity * m.price), 0).toLocaleString('fr-TN')} DT
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <PendingFieldsSummary fields={pendingFields} />

      {/* Buttons submit */}
      <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-100">
        <button
          id="btn-cancel-mul-form"
          type="button"
          onClick={onCancel}
          className="text-sm font-medium px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors cursor-pointer"
        >
          Annuler
        </button>
        <button
          id="btn-submit-mul-form"
          type="submit"
          className="text-sm font-semibold px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <CheckCircle className="h-4 w-4" />
          <span>{pendingFields.length > 0 ? "Enregistrer et soumettre à validation" : projectToEdit ? "Mettre à jour le Projet" : "Enregistrer le Projet Multilatéral"}</span>
        </button>
      </div>

    </form>
  );
}
