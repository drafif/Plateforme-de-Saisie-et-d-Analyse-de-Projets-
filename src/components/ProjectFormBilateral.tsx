/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { ProjectBilateral, ActivityBilateral, AdminSettings, Material, ActivityBeneficiary } from '../types';
import { CONTINENTS, COUNTRIES_BY_CONTINENT, calculateDuration, getActivityBeneficiaries, countTotalActivityBeneficiaries, isActivityWithinProjectPeriod, ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE } from '../data';
import ActivityBeneficiariesModal from './ActivityBeneficiariesModal';
import SelectableEntityWithQuickCreate from './SelectableEntityWithQuickCreate';
import { ApprovalNotice, PendingFieldsSummary, SensitiveFieldBadge } from './approvals/SensitiveFields';
import { getFieldsPendingApproval } from '../utils/approvalFields';
import { isReferentialValueAccepted, missingReferentialMessage } from '../referentialUtils';
import { Calendar, HelpCircle, Plus, Trash2, ClipboardList, CheckCircle, Info } from 'lucide-react';
import {
  CURRENCY_SELECT_PLACEHOLDER_LABEL,
  CURRENCY_SELECT_PLACEHOLDER_VALUE,
  getCurrencySelectLabel,
  isValidCurrencyCode,
  normalizeCurrencyCode,
  normalizeProjectForeignBudget,
  parseForeignBudgetInput
} from '../utils/currencyLabels';

interface ProjectFormBilateralProps {
  settings: AdminSettings;
  projectToEdit?: ProjectBilateral;
  onSave: (project: ProjectBilateral) => void;
  onCancel: () => void;
  onUpdateSettings: (settings: AdminSettings, options?: { silent?: boolean }) => void;
  canManageReferentials?: boolean;
  /** Profil dont les champs sensibles passent par une validation admin. */
  requiresApproval?: boolean;
}

export default function ProjectFormBilateral({
  settings,
  projectToEdit,
  onSave,
  onCancel,
  onUpdateSettings,
  canManageReferentials = false,
  requiresApproval = false
}: ProjectFormBilateralProps) {
  // Main form fields
  const [name, setName] = useState('');
  const [acronym, setAcronym] = useState('');
  const [description, setDescription] = useState('');
  const [projectType, setProjectType] = useState('');
  const [continent, setContinent] = useState('');
  const [country, setCountry] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [tunisianPartner, setTunisianPartner] = useState('');
  const [foreignPartner, setForeignPartner] = useState('');
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [budgetTND, setBudgetTND] = useState<string>('');
  const [budgetDevise, setBudgetDevise] = useState<string>('');
  const [budgetCurrencySymbol, setBudgetCurrencySymbol] = useState(CURRENCY_SELECT_PLACEHOLDER_VALUE);

  // List of activities
  const [activities, setActivities] = useState<Omit<ActivityBilateral, 'id'>[]>([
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
        description: description.trim(),
        budgetTND: budgetTND ? parseFloat(budgetTND) : undefined,
        ...foreignBudget,
      })
    : [];
  const sensitiveBadge = (field: string) =>
    requiresApproval && projectToEdit ? <SensitiveFieldBadge changed={pendingFields.includes(field)} /> : null;

  // Load initial values if editing
  useEffect(() => {
    if (projectToEdit) {
      setName(projectToEdit.name);
      setAcronym(projectToEdit.acronym);
      setDescription(projectToEdit.description || '');
      setProjectType(projectToEdit.projectType);
      setContinent(projectToEdit.continent);
      setCountry(projectToEdit.country);
      setStartDate(projectToEdit.startDate);
      setEndDate(projectToEdit.endDate);
      setTunisianPartner(projectToEdit.tunisianPartner);
      setForeignPartner(projectToEdit.foreignPartner);
      setSelectedDomains(projectToEdit.domains);
      setBudgetTND(projectToEdit.budgetTND?.toString() || '');
      setBudgetDevise(projectToEdit.budgetDevise?.toString() || '');
      setBudgetCurrencySymbol(
        projectToEdit.budgetDevise && projectToEdit.budgetDevise > 0
          ? projectToEdit.budgetCurrencySymbol || CURRENCY_SELECT_PLACEHOLDER_VALUE
          : CURRENCY_SELECT_PLACEHOLDER_VALUE
      );
      
      setActivities(projectToEdit.activities.map(act => ({
        index: act.index,
        label: act.label || '',
        status: act.status,
        beneficiaries: getActivityBeneficiaries(act),
        result: act.result || '',
        startDate: act.startDate || '',
        endDate: act.endDate || ''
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

  // Auto-recalculate duration with dates change
  useEffect(() => {
    if (startDate && endDate) {
      const dur = calculateDuration(startDate, endDate);
      setDurationString(dur);
    } else {
      setDurationString('');
    }
  }, [startDate, endDate]);

  // When continent change, reset country selection (preserve loaded value on edit)
  useEffect(() => {
    if (!continent) return;
    if (projectToEdit && continent === projectToEdit.continent) {
      return;
    }
    setCountry('');
  }, [continent, projectToEdit]);

  // Toggle multi-choice domains
  const handleToggleDomain = (domain: string) => {
    if (selectedDomains.includes(domain)) {
      setSelectedDomains(selectedDomains.filter(d => d !== domain));
    } else {
      setSelectedDomains([...selectedDomains, domain]);
    }
    clearError('domains');
  };

  // Add an activity with auto incremented index
  const handleAddActivity = () => {
    const nextIndex = activities.length + 1;
    setActivities([
      ...activities,
      { index: nextIndex, label: '', status: 'planifiée', beneficiaries: [], result: '', startDate: '', endDate: '' }
    ]);
    clearError('activities');
  };

  // Remove an activity
  const handleRemoveActivity = (idxToRemove: number) => {
    if (activities.length === 1) {
      alert("Il faut au moins une activité de définie pour le projet.");
      return;
    }
    const filtered = activities.filter((_, idx) => idx !== idxToRemove);
    // Re-index remaining activities
    const reindexed = filtered.map((act, idx) => ({
      ...act,
      index: idx + 1
    }));
    setActivities(reindexed);
    clearError('activities');
  };

  // Update specific activity fields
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

  // Main Form Submission Validator
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = "Le nom du projet est obligatoire.";
    if (!acronym.trim()) newErrors.acronym = "L'acronyme de projet est obligatoire.";
    if (!projectType) newErrors.projectType = "Veuillez choisir un type de projet.";
    if (!continent) newErrors.continent = "Le choix du continent est obligatoire.";
    if (!country) newErrors.country = "Le choix du pays est obligatoire.";
    if (!startDate) newErrors.startDate = "La date de début est obligatoire.";
    if (!endDate) newErrors.endDate = "La date de fin est obligatoire.";
    
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      newErrors.endDate = "La date de fin ne peut pas être antérieure à la date de début.";
    }

    if (!tunisianPartner.trim()) newErrors.tunisianPartner = "Le partenaire tunisien est obligatoire.";
    else if (!isReferentialValueAccepted(settings.tunisianPartners, tunisianPartner, projectToEdit?.tunisianPartner))
      newErrors.tunisianPartner = missingReferentialMessage('Partenaire tunisien', canManageReferentials);
    if (!foreignPartner.trim()) newErrors.foreignPartner = "Le partenaire étranger est obligatoire.";
    else if (!isReferentialValueAccepted(settings.foreignPartners, foreignPartner, projectToEdit?.foreignPartner))
      newErrors.foreignPartner = missingReferentialMessage('Partenaire étranger', canManageReferentials);

    const foreignAmount = parseForeignBudgetInput(budgetDevise);
    if (foreignAmount != null && !isValidCurrencyCode(normalizeCurrencyCode(budgetCurrencySymbol))) {
      newErrors.budgetCurrencySymbol =
        'Veuillez choisir une devise lorsque le budget en devise étrangère est renseigné.';
    }

    // Validate activities
    const invalidActivity = activities.some(act =>
      !act.label.trim() || !act.result.trim() || !act.startDate || !act.endDate
      || act.beneficiaries.some(b => !b.label.trim() || b.count < 1)
    );
    if (invalidActivity) {
      newErrors.activities = "Chaque activité doit avoir un libellé, un résultat et une période de réalisation définie.";
    }

    const timelineErr = activities.some(act =>
      act.startDate && act.endDate && new Date(act.endDate) < new Date(act.startDate)
    );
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
      // scroll to top of form
      const formEl = document.getElementById('bilateral-form');
      if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Build saved object
    const finalActivities: ActivityBilateral[] = activities.map((act, i) => {
      const existingAct = projectToEdit?.activities.find(a => a.index === act.index);
      return {
        id: existingAct ? existingAct.id : `act-b-saved-${Date.now()}-${i}`,
        ...act
      };
    });

    const finalMaterials: Material[] = materials.map((mat, i) => {
      const existingMat = projectToEdit?.materials?.find((_, idx) => idx === i);
      return {
        id: existingMat ? existingMat.id : `mat-b-saved-${Date.now()}-${i}`,
        ...mat
      };
    });

    const project: ProjectBilateral = {
      id: projectToEdit ? projectToEdit.id : `bil-${Date.now()}`,
      displayCode: projectToEdit?.displayCode,
      type: 'bilateral',
      name: name.trim(),
      acronym: acronym.trim(),
      description: description.trim() || undefined,
      projectType,
      continent,
      country,
      startDate,
      endDate,
      durationString: durationString || 'Inconnue',
      tunisianPartner: tunisianPartner.trim(),
      foreignPartner: foreignPartner.trim(),
      domains: selectedDomains,
      budgetTND: budgetTND ? parseFloat(budgetTND) : undefined,
      ...foreignBudget,
      activities: finalActivities,
      materials: finalMaterials,
      createdAt: projectToEdit ? projectToEdit.createdAt : new Date().toISOString()
    };

    onSave(project);
  };

  const countries = continent ? COUNTRIES_BY_CONTINENT[continent] : [];

  return (
    <form onSubmit={handleSubmit} id="bilateral-form" className="space-y-8 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-xs">
      
      {/* Header Form */}
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="p-2 bg-blue-50 text-blue-700 rounded-lg">
          <ClipboardList className="h-6 w-6" id="bil-form-icon" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {projectToEdit ? `Modification : ${projectToEdit.acronym}` : "Nouvelle Saisie : Projet Bilatéral"}
          </h2>
          <p className="text-sm text-slate-500 mt-1">Saisissez l'ensemble des caractéristiques obligatoires et facultatives ci-dessous.</p>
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

      {/* BLOCK 1: Identification */}
      <div className="space-y-6">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">1. Identification & Type</h3>
        
        {/* Nom du Projet (Grand champ obligatoire au tout début) */}
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium text-slate-700">
            Nom du Projet <span className="text-red-500">*</span>
            {sensitiveBadge('name')}
          </label>
          <input
            id="name"
            type="text"
            placeholder="Ex: Transition et Modernisation de l'Irrigation Agricole"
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Acronyme */}
          <div className="space-y-1.5">
            <label htmlFor="acronym" className="block text-sm font-medium text-slate-700">
              Acronyme du Projet <span className="text-red-500">*</span>
              {sensitiveBadge('acronym')}
            </label>
            <input
              id="acronym"
              type="text"
              placeholder="Ex: TRANS-AGRI"
              value={acronym}
              onChange={(e) => {
                setAcronym(e.target.value);
                clearError('acronym');
              }}
              className={`w-full text-sm bg-slate-50 border rounded-lg px-3.5 py-2 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                errors.acronym ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
              }`}
            />
            {errors.acronym && <p className="text-xs text-red-600">{errors.acronym}</p>}
          </div>

          {/* Type de projet (administrateur) */}
          <SelectableEntityWithQuickCreate
            id="bilateral-project-type"
            label={<>Type de Projet <span className="text-red-500">*</span></>}
            options={settings.bilateralTypes}
            value={projectType}
            originalValue={projectToEdit?.projectType}
            onChange={(value) => {
              setProjectType(value);
              clearError('projectType');
            }}
            settingsKey="bilateralTypes"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.projectType}
            helperText="Les choix disponibles sont gérés dynamiquement dans l'Espace Administrateur."
          />
        </div>

        {/* Description (facultatif Zone de texte) */}
        <div className="space-y-1.5">
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Description / Notes Additionnelles <span className="text-slate-400 font-normal">(Facultatif)</span>
            {sensitiveBadge('description')}
          </label>
          <textarea
            id="description"
            rows={3}
            placeholder="Détaillez brièvement les objectifs, l'historique ou le contexte..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* BLOCK 2: Géographie & Localisation */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">2. Provenance Géographique</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Continent */}
          <div className="space-y-1.5">
            <label htmlFor="continent" className="block text-sm font-medium text-slate-700">
              Continent <span className="text-red-500">*</span>
            </label>
            <select
              id="continent"
              value={continent}
              onChange={(e) => {
                setContinent(e.target.value);
                clearError('continent');
                clearError('country');
              }}
              className={`w-full text-sm bg-slate-50 border rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                errors.continent ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
              }`}
            >
              <option value="">-- Sélectionner un continent --</option>
              {CONTINENTS.map((c, i) => (
                <option key={`continent-${i}`} value={c}>{c}</option>
              ))}
            </select>
            {errors.continent && <p className="text-xs text-red-600">{errors.continent}</p>}
          </div>

          {/* Pays (filtre dépendant du continent) */}
          <div className="space-y-1.5">
            <label htmlFor="country" className="block text-sm font-medium text-slate-700">
              Pays <span className="text-red-500">*</span>
            </label>
            <select
              id="country"
              value={country}
              disabled={!continent}
              onChange={(e) => {
                setCountry(e.target.value);
                clearError('country');
              }}
              className={`w-full text-sm bg-slate-50 border rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:bg-white transition-all ${
                !continent ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : ''
              } ${
                errors.country ? 'border-red-400 focus:ring-red-100' : 'border-slate-200 focus:ring-indigo-100 focus:border-indigo-500'
              }`}
            >
              <option value="">
                {!continent ? 'Veuillez sélectionner un continent d\'abord' : '-- Sélectionner un pays --'}
              </option>
              {countries.map((p, i) => (
                <option key={`country-${i}`} value={p}>{p}</option>
              ))}
            </select>
            {errors.country && <p className="text-xs text-red-600">{errors.country}</p>}
          </div>
        </div>
      </div>

      {/* BLOCK 3: Calendrier & Durée */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">3. Calendrier d'Exécution</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-end">
          {/* Date Début */}
          <div className="space-y-1.5 relative">
            <label htmlFor="startDate" className="block text-sm font-medium text-slate-700">
              Date Début du Projet <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="startDate"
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

          {/* Date Fin */}
          <div className="space-y-1.5 relative">
            <label htmlFor="endDate" className="block text-sm font-medium text-slate-700">
              Date Fin du Projet <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="endDate"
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

          {/* Durée Calculée (Auto-affichée) */}
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex items-center justify-between col-span-1 md:col-span-2 lg:col-span-1">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Durée estimée</span>
              <div className="text-base font-bold text-slate-800" id="calculated-duration-output">
                {durationString ? (
                  <span className="text-indigo-700 font-semibold">{durationString}</span>
                ) : (
                  <span className="text-slate-400 font-normal text-sm">Automatique</span>
                )}
              </div>
            </div>
            <div className="rounded-full bg-indigo-50 p-1.5 text-indigo-600">
              <HelpCircle className="h-4 w-4" title="La durée se calcule automatiquement en Années, ou en Jours si inférieure à un an." />
            </div>
          </div>
        </div>
      </div>

      {/* BLOCK 4: Partenaires & Domaines */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">4. Gouvernance & Domaines</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Partenaire tunisien */}
          <SelectableEntityWithQuickCreate
            id="tunisianPartner"
            label={<>Partenaire Tunisien <span className="text-red-500">*</span></>}
            options={settings.tunisianPartners}
            value={tunisianPartner}
            originalValue={projectToEdit?.tunisianPartner}
            onChange={(v) => { setTunisianPartner(v); clearError('tunisianPartner'); }}
            settingsKey="tunisianPartners"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.tunisianPartner}
            helperText="Ex: Ministère de l'Enseignement Supérieur..."
            required
          />

          {/* Partenaire étranger */}
          <SelectableEntityWithQuickCreate
            id="foreignPartner"
            label={<>Partenaire Étranger <span className="text-red-500">*</span></>}
            options={settings.foreignPartners}
            value={foreignPartner}
            originalValue={projectToEdit?.foreignPartner}
            onChange={(v) => { setForeignPartner(v); clearError('foreignPartner'); }}
            settingsKey="foreignPartners"
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            canManage={canManageReferentials}
            error={errors.foreignPartner}
            helperText="Ex: Ambassade de Suisse, GIZ, USAID..."
            required
          />
        </div>

        {/* Domaines - Choix multiple de l'administrateur */}
        <SelectableEntityWithQuickCreate
          id="bilateral-domains"
          mode="multiselect"
          label={<>Domaines d'Intervention <span className="text-slate-400 font-normal">(Choix multiples)</span></>}
          description="Sélectionnez tous les domaines concernés par ce projet bilatéral."
          options={settings.bilateralDomains}
          selectedValues={selectedDomains}
          originalValues={projectToEdit?.domains}
          onToggle={handleToggleDomain}
          settingsKey="bilateralDomains"
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          canManage={canManageReferentials}
        />
      </div>

      {/* BLOCK 5: Budgets */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">5. Budgets Prévisionnels</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Budget Dinar (TND) */}
          <div className="space-y-1.5">
            <label htmlFor="budgetTND" className="block text-sm font-medium text-slate-700">
              Budget en Dinar <span className="text-slate-400 font-normal">(TND - Facultatif)</span>
              {sensitiveBadge('budgetTND')}
            </label>
            <div className="relative">
              <input
                id="budgetTND"
                type="number"
                min="0"
                step="any"
                placeholder="Ex: 5000000"
                value={budgetTND}
                onChange={(e) => setBudgetTND(e.target.value)}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg pl-3.5 pr-14 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all"
              />
              <span className="absolute right-3.5 top-2.5 font-semibold text-xs text-slate-400">TND</span>
            </div>
          </div>

          {/* Budget Devise */}
          <div className="space-y-1.5">
            <label htmlFor="budgetDevise" className="block text-sm font-medium text-slate-700">
              Budget en Devise Étrangère <span className="text-slate-400 font-normal">(Facultatif)</span>
              {sensitiveBadge('budgetDevise')}
            </label>
            <input
              id="budgetDevise"
              type="number"
              min="0"
              step="any"
              placeholder="Ex: 1500000"
              value={budgetDevise}
              onChange={(e) => {
                const next = e.target.value;
                setBudgetDevise(next);
                clearError('budgetCurrencySymbol');
                if (parseForeignBudgetInput(next) == null) {
                  setBudgetCurrencySymbol(CURRENCY_SELECT_PLACEHOLDER_VALUE);
                }
              }}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Devise choisie */}
          <div className="space-y-1.5">
            <label htmlFor="budgetCurrencySymbol" className="block text-sm font-medium text-slate-700">
              Type de Devise{' '}
              {currencySelectRequired ? (
                <span className="text-red-600">*</span>
              ) : (
                <span className="text-slate-400 font-normal">(si budget devise)</span>
              )}
              {pendingFields.includes('budgetCurrencySymbol') && sensitiveBadge('budgetCurrencySymbol')}
            </label>
            <select
              id="budgetCurrencySymbol"
              value={budgetCurrencySymbol}
              onChange={(e) => {
                setBudgetCurrencySymbol(e.target.value);
                clearError('budgetCurrencySymbol');
              }}
              disabled={!currencySelectRequired}
              className="w-full text-sm bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 focus:bg-white transition-all disabled:opacity-60 disabled:cursor-not-allowed"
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

      {/* BLOCK 6: Activités */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">6. Liste des Activités du Projet</h3>
            <p className="text-xs text-slate-450">Le nombre d'activités est illimité. L'indice s'incrémente automatiquement.</p>
          </div>
          
          <button
            id="btn-add-activity"
            type="button"
            onClick={handleAddActivity}
            className="text-xs font-semibold px-3 py-1.5 bg-blue-50 text-blue-700 rounded-md hover:bg-blue-100 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Ajouter une Activité</span>
          </button>
        </div>

        {/* Dynamic activities wrapper */}
        <div className="space-y-4" id="bil-activities-list">
          {activities.map((activity, indexInArray) => (
            <div
              key={`actform-${indexInArray}`}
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
                  id={`btn-remove-activity-${indexInArray}`}
                  type="button"
                  onClick={() => handleRemoveActivity(indexInArray)}
                  className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
                  title="Supprimer l'activité"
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
                    id={`activity-label-${indexInArray}`}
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
                    id={`activity-status-${indexInArray}`}
                    value={activity.status}
                    onChange={(e) => handleUpdateActivity(indexInArray, 'status', e.target.value as 'planifiée' | 'réalisée')}
                    className="w-full text-xs bg-white border border-slate-200 rounded-md p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="planifiée">🔴 Planifiée</option>
                    <option value="réalisée">🟢 Réalisée</option>
                  </select>
                </div>

                <div className="md:col-span-4 grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-500 uppercase">Début <span className="text-red-500">*</span></label>
                    <input
                      id={`activity-start-${indexInArray}`}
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
                      id={`activity-end-${indexInArray}`}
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
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase">
                    Résultat associé <span className="text-red-500">*</span>
                  </label>
                  <input
                    id={`activity-result-${indexInArray}`}
                    type="text"
                    placeholder="Ex: 150 jeunes formés aux compétences numériques..."
                    value={activity.result}
                    onChange={(e) => handleUpdateActivity(indexInArray, 'result', e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div className="md:col-span-12 space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase">
                    Bénéficiaires <span className="text-slate-400 font-normal">(Facultatif)</span>
                  </label>
                  <ActivityBeneficiariesModal
                    beneficiaries={activity.beneficiaries}
                    onChange={(beneficiaries) => handleUpdateActivityBeneficiaries(indexInArray, beneficiaries)}
                    inputIdPrefix={`activity-beneficiary-${indexInArray}`}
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

      {/* BLOCK 7: Matériels */}
      <div className="space-y-6 pt-4 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-md font-bold font-display text-slate-800 border-l-3 border-indigo-600 pl-2">7. Suivi du Matériel Reçu</h3>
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
          <div className="space-y-4" id="bil-materials-list">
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
                      <tr key={`matrow-${idx}`} className="bg-white">
                        <td className="p-2">
                          <input
                            id={`mat-ref-${idx}`}
                            type="text"
                            placeholder="Ex: REF-402"
                            value={material.reference}
                            onChange={(e) => handleUpdateMaterial(idx, 'reference', e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md p-1.5 focus:outline-none focus:border-indigo-400"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            id={`mat-label-${idx}`}
                            type="text"
                            placeholder="Ex: Routeur Wifi Cisco"
                            value={material.label}
                            onChange={(e) => handleUpdateMaterial(idx, 'label', e.target.value)}
                            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md p-1.5 focus:outline-none focus:border-indigo-400"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            id={`mat-qty-${idx}`}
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
                            id={`mat-price-${idx}`}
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
                            id={`mat-beneficiary-${idx}`}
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
                            id={`btn-remove-material-${idx}`}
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
          id="btn-cancel-bil-form"
          type="button"
          onClick={onCancel}
          className="text-sm font-medium px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors cursor-pointer"
        >
          Annuler
        </button>
        <button
          id="btn-submit-bil-form"
          type="submit"
          className="text-sm font-semibold px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-sm hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <CheckCircle className="h-4 w-4" />
          <span>{pendingFields.length > 0 ? "Enregistrer et soumettre à validation" : projectToEdit ? "Mettre à jour le Projet" : "Enregistrer le Projet Bilatéral"}</span>
        </button>
      </div>

    </form>
  );
}
