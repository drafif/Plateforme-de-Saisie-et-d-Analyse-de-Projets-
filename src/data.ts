/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project, AdminSettings, User, Material, ActivityBeneficiary, ActivityStatus } from './types';
import { DEFAULT_DASHBOARD_VISIBILITY } from './dashboard/dashboardVisibilityCatalog';

export const PREDEFINED_BENEFICIARIES = [
  'jeune',
  'cadre de ministère',
  'directeur de maison de jeunes',
  'animateur',
  'commissaire régional'
] as const;

/** Effectif entier positif ou nul ; null si absent ou inexploitable. */
function toHeadcount(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Math.trunc(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * Normalise les bénéficiaires. Anciens formats acceptés (`string[]`, `{label, count}`) :
 * leur effectif est un prévu si l'activité est planifiée, un réel si elle est réalisée.
 */
export function normalizeActivityBeneficiaries(
  raw: unknown,
  status: ActivityStatus
): ActivityBeneficiary[] {
  if (!Array.isArray(raw)) return [];
  const done = status === 'réalisée';

  return raw.flatMap((item): ActivityBeneficiary[] => {
    const entry = (typeof item === 'string' ? { label: item } : item) as {
      label?: string;
      planned?: unknown;
      actual?: unknown;
      count?: unknown;
    } | null;
    const label = typeof entry?.label === 'string' ? entry.label.trim() : '';
    if (!entry || !label) return [];

    if (entry.planned === undefined && entry.actual === undefined) {
      const count = Math.max(1, Number(entry.count) || 1);
      return [done ? { label, planned: null, actual: count } : { label, planned: count, actual: null }];
    }
    return [{
      label,
      planned: toHeadcount(entry.planned),
      actual: done ? toHeadcount(entry.actual) : null
    }];
  });
}

/** Récupère les bénéficiaires structurés d'une activité. */
export function getActivityBeneficiaries(act: {
  status: ActivityStatus;
  beneficiaries?: unknown;
  beneficiary?: string;
}): ActivityBeneficiary[] {
  const normalized = normalizeActivityBeneficiaries(act.beneficiaries, act.status);
  if (normalized.length > 0) return normalized;
  return normalizeActivityBeneficiaries([act.beneficiary], act.status);
}

/** Migre les activités de l'ancien format (`beneficiary` texte) vers `beneficiaries[]`. */
export function migrateProjectActivities(projects: Project[]): Project[] {
  return projects.map((project) => ({
    ...project,
    activities: project.activities.map((act) => {
      const legacyAct = act as typeof act & { beneficiary?: string };
      const migrated = {
        ...act,
        label: act.label || '',
        beneficiaries: getActivityBeneficiaries(legacyAct),
        result: act.result || '',
        startDate: act.startDate || project.startDate || '',
        endDate: act.endDate || project.endDate || ''
      };
      delete (migrated as { beneficiary?: string }).beneficiary;
      return migrated;
    })
  }));
}

/** Assure le champ `active` sur les comptes utilisateurs. */
export function migrateUsers(users: User[]): User[] {
  return users.map((user) => ({
    ...user,
    active: user.active !== false
  }));
}

/**
 * Vérifie si une activité intersecte la période sélectionnée.
 * Une date d'activité manquante est remplacée par celle du projet, s'il est fourni.
 */
export function activityIntersectsPeriod(
  act: { startDate?: string; endDate?: string },
  periodStart: string,
  periodEnd: string,
  project?: { startDate: string; endDate: string }
): boolean {
  if (!periodStart && !periodEnd) return true;
  const actStart = act.startDate || project?.startDate || '';
  const actEnd = act.endDate || project?.endDate || actStart;
  if (periodStart && actEnd && actEnd < periodStart) return false;
  if (periodEnd && actStart && actStart > periodEnd) return false;
  return true;
}

/** Chaque date renseignée doit être incluse dans la période du projet (bornes inclusives). */
export function isActivityWithinProjectPeriod(
  activityStart: string,
  activityEnd: string,
  projectStart: string,
  projectEnd: string
): boolean {
  return [activityStart, activityEnd].every(
    (day) => !day || ((!projectStart || day >= projectStart) && (!projectEnd || day <= projectEnd))
  );
}

export const ACTIVITY_OUTSIDE_PROJECT_PERIOD_MESSAGE =
  'Les dates de début et de fin de chaque activité doivent être incluses dans la période du projet.';

// Continents and Countries lists
export const CONTINENTS = [
  'Afrique',
  'Europe',
  'Asie',
  'Amérique du Nord',
  'Amérique du Sud',
  'Océanie'
];

export const COUNTRIES_BY_CONTINENT: Record<string, string[]> = {
  'Afrique': [
    'Tunisie',
    'Maroc',
    'Algérie',
    'Égypte',
    'Sénégal',
    'Afrique du Sud',
    'Côte d\'Ivoire',
    'Kenya',
    'Cameroun',
    'Rwanda'
  ],
  'Europe': [
    'France',
    'Allemagne',
    'Italie',
    'Espagne',
    'Belgique',
    'Suisse',
    'Royaume-Uni',
    'Pays-Bas',
    'Suède',
    'Autriche',
    'Norvège'
  ],
  'Asie': [
    'Chine',
    'Japon',
    'Inde',
    'Corée du Sud',
    'Arabie Saoudite',
    'Émirats Arabes Unis',
    'Turquie',
    'Singapour',
    'Malaisie'
  ],
  'Amérique du Nord': [
    'États-Unis',
    'Canada',
    'Mexique',
    'Costa Rica'
  ],
  'Amérique du Sud': [
    'Brésil',
    'Argentine',
    'Colombie',
    'Chili',
    'Pérou'
  ],
  'Océanie': [
    'Australie',
    'Nouvelle-Zélande',
    'Fidji'
  ]
};

// Tunisian Administrative divisions
export interface GovernorateData {
  name: string;
  delegations: Record<string, string[]>; // Delegation name -> Municipalities
}

export const TUNISIAN_GOVERNORATES: Record<string, GovernorateData> = {
  'Tunis': {
    name: 'Tunis',
    delegations: {
      'Tunis Centre': ['Municipalité de Tunis Centre', 'Mairie principale de Tunis'],
      'La Marsa': ['Municipalité de La Marsa', 'Sidi Bou Saïd'],
      'Carthage': ['Municipalité de Carthage', 'Le Kram Ville'],
      'Sidi El Béchir': ['Municipalité de Sidi El Béchir'],
      'Bab El Bhar': ['Municipalité de Bab El Bhar'],
      'El Menzah': ['Municipalité d\'El Menzah', 'Mutuelleville']
    }
  },
  'Ariana': {
    name: 'Ariana',
    delegations: {
      'Ariana Ville': ['Municipalité de l\'Ariana', 'Ariana Supérieure'],
      'La Soukra': ['Municipalité de La Soukra', 'Chotrana'],
      'Raoued': ['Municipalité de Raoued', 'Ghazela'],
      'Kalaat El Andalous': ['Municipalité de Kalaat El Andalous']
    }
  },
  'Sousse': {
    name: 'Sousse',
    delegations: {
      'Sousse Ville': ['Municipalité de Sousse', 'Sousse Riadh'],
      'Hammam Sousse': ['Municipalité de Hammam Sousse', 'Port El Kantaoui'],
      'Akouda': ['Municipalité d\'Akouda', 'Chott Meriem'],
      'Msaken': ['Municipalité de Msaken', 'M\'saken Nord']
    }
  },
  'Sfax': {
    name: 'Sfax',
    delegations: {
      'Sfax Ville': ['Municipalité de Sfax', 'Sfax El Jadida'],
      'Sakiet Ezzit': ['Municipalité de Sakiet Ezzit', 'El Ons'],
      'Sakiet El Eddair': ['Municipalité de Sakiet El Eddair'],
      'Thyna': ['Municipalité de Thyna', 'Chaaral']
    }
  },
  'Nabeul': {
    name: 'Nabeul',
    delegations: {
      'Nabeul Ville': ['Municipalité de Nabeul', 'Dar Chaâbane El Fehri'],
      'Hammamet': ['Municipalité de Hammamet', 'Barraket Sahel'],
      'Kélibia': ['Municipalité de Kélibia', 'Kélibia Port'],
      'Grombalia': ['Municipalité de Grombalia']
    }
  },
  'Bizerte': {
    name: 'Bizerte',
    delegations: {
      'Bizerte Nord': ['Municipalité de Bizerte', 'Bizerte Centre'],
      'Menzel Bourguiba': ['Municipalité de Menzel Bourguiba'],
      'Zarzouna': ['Municipalité de Zarzouna']
    }
  },
  'Monastir': {
    name: 'Monastir',
    delegations: {
      'Monastir Ville': ['Municipalité de MonastirCity', 'Skanes'],
      'Ksar Hellal': ['Municipalité de Ksar Hellal'],
      'Jemmal': ['Municipalité de Jemmal']
    }
  },
  'Kairouan': {
    name: 'Kairouan',
    delegations: {
      'Kairouan Nord': ['Municipalité de Kairouan', 'Sabra'],
      'Bouhajla': ['Municipalité de Bouhajla'],
      'Sbikha': ['Municipalité de Sbikha']
    }
  },
  'Gabès': {
    name: 'Gabès',
    delegations: {
      'Gabès Ville': ['Municipalité de Gabès', 'Gabès Port'],
      'El Hamma': ['Municipalité d\'El Hamma'],
      'Marethe': ['Municipalité de Mareth']
    }
  },
  'Médenine': {
    name: 'Médenine',
    delegations: {
      'Djerba Houmt Souk': ['Municipalité de Houmt Souk', 'Sidi Mahrez'],
      'Djerba Midoun': ['Municipalité de Midoun', 'Aghir'],
      'Zarzis': ['Municipalité de Zarzis', 'Sangho']
    }
  },
  'Ben Arous': {
    name: 'Ben Arous',
    delegations: {
      'Ben Arous': ['Municipalité de Ben Arous'],
      'Bou Mhel el-Bassatine': ['Municipalité de Bou Mhel el-Bassatine'],
      'El Mourouj': ['Municipalité d\'El Mourouj'],
      'Ezzahra': ['Municipalité d\'Ezzahra'],
      'Fouchana': ['Municipalité de Fouchana', 'Municipalité de Naassen'],
      'Hammam Chott': ['Municipalité de Hammam Chott'],
      'Hammam Lif': ['Municipalité de Hammam Lif'],
      'Medina Jedida': ['Municipalité de Ben Arous'],
      'Mégrine': ['Municipalité de Mégrine'],
      'Mohamedia': ['Municipalité de Mohamedia'],
      'Mornag': ['Municipalité de Mornag', 'Municipalité de Khalidia'],
      'Radès': ['Municipalité de Radès']
    }
  },
  'La Manouba': {
    name: 'La Manouba',
    delegations: {
      'Borj El Amri': ['Municipalité de Borj El Amri'],
      'Djedeida': ['Municipalité de Djedeida'],
      'Douar Hicher': ['Municipalité de Douar Hicher'],
      'El Batan': ['Municipalité d\'El Batan'],
      'La Manouba': ['Municipalité de La Manouba', 'Municipalité de Den Den'],
      'Mornaguia': ['Municipalité de Mornaguia', 'Municipalité d\'El Bassatine'],
      'Oued Ellil': ['Municipalité d\'Oued Ellil'],
      'Tebourba': ['Municipalité de Tebourba']
    }
  },
  'Zaghouan': {
    name: 'Zaghouan',
    delegations: {
      'Bir Mcherga': ['Municipalité de Bir Mcherga', 'Municipalité de Djebel Oust'],
      'El Fahs': ['Municipalité d\'El Fahs'],
      'Nadhour': ['Municipalité de Nadhour'],
      'Saouaf': ['Municipalité de Saouaf'],
      'Zaghouan': ['Municipalité de Zaghouan'],
      'Zriba': ['Municipalité de Zriba', 'Municipalité d\'El Amaiem']
    }
  },
  'Béja': {
    name: 'Béja',
    delegations: {
      'Amdoun': ['Municipalité d\'Amdoun'],
      'Béja Nord': ['Municipalité de Béja'],
      'Béja Sud': ['Municipalité de Béja', 'Municipalité d\'El Maâgoula', 'Municipalité de Sidi Ismaïl'],
      'Goubellat': ['Municipalité de Goubellat'],
      'Medjez el-Bab': ['Municipalité de Medjez el-Bab'],
      'Nefza': ['Municipalité de Nefza', 'Municipalité d\'Ouchtata-Jmila'],
      'Téboursouk': ['Municipalité de Téboursouk'],
      'Testour': ['Municipalité de Testour', 'Municipalité de Slouguia'],
      'Thibar': ['Municipalité de Thibar']
    }
  },
  'Jendouba': {
    name: 'Jendouba',
    delegations: {
      'Aïn Draham': ['Municipalité d\'Aïn Draham'],
      'Balta-Bou Aouane': ['Municipalité de Balta-Bou Aouane'],
      'Bou Salem': ['Municipalité de Bou Salem'],
      'Fernana': ['Municipalité de Fernana', 'Municipalité de Beni M\'Tir', 'Municipalité de Khmairia'],
      'Ghardimaou': ['Municipalité de Ghardimaou', 'Municipalité de Kalaa-Maaden-Farksan'],
      'Jendouba': ['Municipalité de Jendouba', 'Municipalité de Jouaouda'],
      'Jendouba Nord': ['Municipalité de Jendouba', 'Municipalité de Souk Sebt'],
      'Oued Meliz': ['Municipalité d\'Oued Meliz'],
      'Tabarka': ['Municipalité de Tabarka', 'Municipalité d\'Aïn Sobh-Nadhour']
    }
  },
  'Le Kef': {
    name: 'Le Kef',
    delegations: {
      'Dahmani': ['Municipalité de Dahmani'],
      'El Ksour': ['Municipalité d\'El Ksour'],
      'Jérissa': ['Municipalité de Jérissa'],
      'Kalâat Khasba': ['Municipalité de Kalâat Khasba'],
      'Kalaat Senan': ['Municipalité de Kalaat Senan'],
      'Kef Est': ['Municipalité du Kef', 'Municipalité de Zaafrana-Dir Kef'],
      'Kef Ouest': ['Municipalité du Kef'],
      'Nebeur': ['Municipalité de Nebeur'],
      'Sakiet Sidi Youssef': ['Municipalité de Sakiet Sidi Youssef'],
      'Sers': ['Municipalité du Sers', 'Municipalité de Bohra', 'Municipalité d\'El Marja'],
      'Tajerouine': ['Municipalité de Tajerouine', 'Municipalité de Menzel Salem'],
      'Touiref': ['Municipalité de Touiref']
    }
  },
  'Siliana': {
    name: 'Siliana',
    delegations: {
      'Bargou': ['Municipalité de Bargou'],
      'Bou Arada': ['Municipalité de Bou Arada'],
      'El Aroussa': ['Municipalité d\'El Aroussa'],
      'El Krib': ['Municipalité d\'El Krib'],
      'Gaâfour': ['Municipalité de Gaâfour'],
      'Kesra': ['Municipalité de Kesra'],
      'Makthar': ['Municipalité de Makthar'],
      'Rouhia': ['Municipalité de Rouhia', 'Municipalité de Hbabsa'],
      'Sidi Bou Rouis': ['Municipalité de Sidi Bou Rouis'],
      'Siliana Nord': ['Municipalité de Siliana'],
      'Siliana Sud': ['Municipalité de Siliana', 'Municipalité de Sidi Morched']
    }
  },
  'Kasserine': {
    name: 'Kasserine',
    delegations: {
      'El Ayoun': ['Municipalité d\'El Ayoun'],
      'Ezzouhour': ['Municipalité d\'Ezzouhour'],
      'Fériana': ['Municipalité de Fériana', 'Municipalité de Thélepte'],
      'Foussana': ['Municipalité de Foussana', 'Municipalité d\'Aïn Khmaissia', 'Municipalité de Khmouda'],
      'Haïdra': ['Municipalité de Haïdra'],
      'Hassi El Ferid': ['Municipalité de Hassi El Ferid'],
      'Jedelienne': ['Municipalité de Jedelienne'],
      'Kasserine Nord': ['Municipalité de Kasserine', 'Municipalité de Bouzguem'],
      'Kasserine Sud': ['Municipalité de Kasserine', 'Municipalité d\'Ennour'],
      'Majel Bel Abbès': ['Municipalité de Majel Bel Abbès'],
      'Sbeïtla': ['Municipalité de Sbeïtla', 'Municipalité de Chrayaa-Machrek Chams', 'Municipalité de Rakhmat'],
      'Sbiba': ['Municipalité de Sbiba'],
      'Thala': ['Municipalité de Thala']
    }
  },
  'Sidi Bouzid': {
    name: 'Sidi Bouzid',
    delegations: {
      'Bir El Hafey': ['Municipalité de Bir El Hafey'],
      'Cebbala Ouled Asker': ['Municipalité de Cebbala Ouled Asker'],
      'Essaïda': ['Municipalité d\'Essaïda'],
      'Hichria': ['Municipalité de Sidi Bouzid'],
      'Jilma': ['Municipalité de Jilma', 'Municipalité de Baten Ghzal'],
      'Meknassy': ['Municipalité de Meknassy'],
      'Menzel Bouzaiane': ['Municipalité de Menzel Bouzaiane'],
      'Mezzouna': ['Municipalité de Mezzouna'],
      'Ouled Haffouz': ['Municipalité d\'Ouled Haffouz'],
      'Regueb': ['Municipalité de Regueb', 'Municipalité de Rahal'],
      'Sidi Ali Ben Aoun': ['Municipalité de Sidi Ali Ben Aoun', 'Municipalité de Mansoura'],
      'Sidi Bouzid Est': ['Municipalité de Sidi Bouzid', 'Municipalité de Faiedh Bennour'],
      'Sidi Bouzid Ouest': ['Municipalité de Sidi Bouzid', 'Municipalité de Lessouda'],
      'Souk Jedid': ['Municipalité de Souk Jedid']
    }
  },
  'Mahdia': {
    name: 'Mahdia',
    delegations: {
      'Bou Merdes': ['Municipalité de Bou Merdes', 'Municipalité de Kerker'],
      'Chebba': ['Municipalité de Chebba'],
      'Chorbane': ['Municipalité de Chorbane'],
      'El Bradâa': ['Municipalité d\'El Bradâa'],
      'El Jem': ['Municipalité d\'El Jem', 'Municipalité de Tlelsa'],
      'Essouassi': ['Municipalité d\'Essouassi', 'Municipalité de Sidi Zid-Awled Moulahem'],
      'Hebira': ['Municipalité de Hebira'],
      'Ksour Essef': ['Municipalité de Ksour Essef'],
      'Mahdia': ['Municipalité de Mahdia', 'Municipalité de Hkaima'],
      'Melloulèche': ['Municipalité de Melloulèche'],
      'Ouled Chamekh': ['Municipalité d\'Ouled Chamekh'],
      'Rejiche': ['Municipalité de Rejiche'],
      'Sidi Alouane': ['Municipalité de Sidi Alouane', 'Municipalité de Zelba']
    }
  },
  'Gafsa': {
    name: 'Gafsa',
    delegations: {
      'Belkhir': ['Municipalité de Belkhir'],
      'El Guettar': ['Municipalité d\'El Guettar'],
      'El Ksar': ['Municipalité d\'El Ksar', 'Municipalité de Lela'],
      'Gafsa Nord': ['Municipalité de Gafsa'],
      'Gafsa Sud': ['Municipalité de Gafsa'],
      'Mdhilla': ['Municipalité de Mdhilla'],
      'Métlaoui': ['Municipalité de Métlaoui'],
      'Moularès': ['Municipalité de Moularès'],
      'Redeyef': ['Municipalité de Redeyef'],
      'Sened': ['Municipalité de Sened'],
      'Sidi Aïch': ['Municipalité de Sidi Aïch'],
      'Sidi Boubaker': ['Municipalité de Sidi Boubaker'],
      'Zannouch': ['Municipalité de Zannouch']
    }
  },
  'Tozeur': {
    name: 'Tozeur',
    delegations: {
      'Degache': ['Municipalité de Degache'],
      'El Hamma du Jérid': ['Municipalité d\'El Hamma du Jérid'],
      'Hazoua': ['Municipalité de Hazoua'],
      'Nefta': ['Municipalité de Nefta'],
      'Tamerza': ['Municipalité de Tamerza'],
      'Tozeur': ['Municipalité de Tozeur']
    }
  },
  'Kébili': {
    name: 'Kébili',
    delegations: {
      'Douz Nord': ['Municipalité de Douz'],
      'Douz Sud': ['Municipalité de Douz', 'Municipalité d\'El Golâa'],
      'Faouar': ['Municipalité de Faouar'],
      'Kébili Nord': ['Municipalité de Kébili'],
      'Kébili Sud': ['Municipalité de Kébili', 'Municipalité de Bechli-Blidet-Jerssin', 'Municipalité de Jemna'],
      'Rjim Maatoug': ['Municipalité de Rjim Maatoug'],
      'Souk Lahad': ['Municipalité de Souk Lahad', 'Municipalité de Bechri-Fatnassa']
    }
  },
  'Tataouine': {
    name: 'Tataouine',
    delegations: {
      'Beni Mhira': ['Municipalité de Smâr'],
      'Bir Lahmar': ['Municipalité de Bir Lahmar'],
      'Dehiba': ['Municipalité de Dehiba'],
      'Ghomrassen': ['Municipalité de Ghomrassen'],
      'Remada': ['Municipalité de Remada'],
      'Smâr': ['Municipalité de Smâr'],
      'Tataouine Nord': ['Municipalité de Tataouine'],
      'Tataouine Sud': ['Municipalité de Tataouine Sud']
    }
  }
};

export function getDelegationsForGovernorate(governorate: string): string[] {
  const data = TUNISIAN_GOVERNORATES[governorate];
  if (!data?.delegations) return [];
  return Object.keys(data.delegations).sort((a, b) => a.localeCompare(b, 'fr'));
}

export function getMunicipalitiesForDelegation(governorate: string, delegation: string): string[] {
  const municipalities = TUNISIAN_GOVERNORATES[governorate]?.delegations?.[delegation];
  if (!Array.isArray(municipalities)) return [];
  return [...municipalities].sort((a, b) => a.localeCompare(b, 'fr'));
}

// Default setup settings for Administrator
export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  bilateralTypes: [
    'Recherche et Innovation',
    'Coopération Technique',
    'Coopération Financière',
    'Échange Académique',
    'Appui Institutionnel'
  ],
  bilateralDomains: [
    'Éducation et Formation',
    'Énergie et Climat',
    'Santé Publique',
    'Agriculture Durable',
    'Technologies du Numérique',
    'Eau et Assainissement',
    'Économie Bleue'
  ],
  multilateralTypes: [
    'Programme d\'Appui Sectoriel',
    'Fonds Fiduciaire Multi-bailleurs',
    'Ligne de Crédit Thématique',
    'Assistance Technique Multilatérale',
    'Accord-Cadre de Coopération'
  ],
  multilateralTargetGroups: [
    'Jeunes Diplômés',
    'Femmes Entrepreneures',
    'Petites et Moyennes Entreprises (PME)',
    'Organismes Publics Décideurs',
    'Société Civile & ONGs',
    'Agriculteurs Locaux',
    'Startups Innovantes'
  ],
  budgetCurrencies: ['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'CAD'],
  tunisianPartners: [],
  foreignPartners: [],
  implementationPartners: [],
  financialPartners: [],
  projectManagers: [],
  contactNames: [],
  responsibleDepartments: [],
  multilateralEmails: [],
  materialBeneficiaries: ['Autre'],
  dashboardVisibility: DEFAULT_DASHBOARD_VISIBILITY
};

// Helper utility to calculate the project duration between two dates
export function calculateDuration(startDateStr: string, endDateStr: string): string {
  if (!startDateStr || !endDateStr) return '';
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  
  if (isNaN(start.getTime()) || !isNaN(end.getTime()) === false) return '';
  
  const diffTime = end.getTime() - start.getTime();
  if (diffTime < 0) return 'Date invalide (Fin avant Début)';
  
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 365) {
    return `${diffDays} jours`;
  } else {
    // calculate floating years rounded to 1 decimal place
    const diffYears = (diffDays / 365.25).toFixed(1);
    // clean float, if it's e.g. 2.0 conversion to 2 years
    const floatYears = parseFloat(diffYears);
    return `${floatYears} ${floatYears > 1 ? 'ans' : 'an'}`;
  }
}

export const INITIAL_PROJECT_DATA: Project[] = [
  {
    id: 'bil-1',
    displayCode: 'BILL-1',
    type: 'bilateral',
    name: 'Transition Agricole Numérique et Intelligente',
    acronym: 'TRANS-AGRI',
    description: 'Projet d\'accompagnement technique pour l\'adoption de pratiques agricoles numériques et intelligentes adaptées au changement climatique.',
    projectType: 'Coopération Technique',
    continent: 'Europe',
    country: 'Allemagne',
    startDate: '2025-01-15',
    endDate: '2028-01-14',
    durationString: '3 ans',
    tunisianPartner: 'Ministère de l\'Agriculture, des Ressources Hydrauliques et de la Pêche',
    foreignPartner: 'GIZ (Deutsche Gesellschaft für Internationale Zusammenarbeit)',
    domains: ['Agriculture Durable', 'Technologies du Numérique', 'Énergie et Climat'],
    budgetTND: 12500000,
    budgetDevise: 3800000,
    budgetCurrencySymbol: 'EUR',
    activities: [
      { id: 'act-b1', index: 1, label: 'Formation outils numériques agricoles', status: 'réalisée', beneficiaries: [{ label: 'jeune', planned: null, actual: 120 }, { label: 'animateur', planned: null, actual: 30 }], result: '150 exploitants formés aux outils numériques agricoles', startDate: '2025-02-01', endDate: '2025-08-31' },
      { id: 'act-b2', index: 2, label: 'Certification IoT agricole', status: 'réalisée', beneficiaries: [{ label: 'cadre de ministère', planned: null, actual: 8 }, { label: 'animateur', planned: null, actual: 12 }], result: '12 ingénieurs de vulgarisation certifiés IoT agricole', startDate: '2025-03-15', endDate: '2025-11-30' },
      { id: 'act-b3', index: 3, label: 'Équipement laboratoires d\'analyse des sols', status: 'planifiée', beneficiaries: [{ label: 'cadre de ministère', planned: 5, actual: null }], result: '3 laboratoires régionaux équipés pour l\'analyse des sols', startDate: '2026-01-01', endDate: '2026-06-30' }
    ],
    materials: [
      { id: 'mat-1', reference: 'MAT-001', label: 'Station Météo Connectée', quantity: 10, price: 2500, beneficiary: 'Autre' },
      { id: 'mat-2', reference: 'MAT-002', label: 'Sonde Humidité Sol', quantity: 50, price: 450, beneficiary: 'Autre' },
      { id: 'mat-9', reference: 'MAT-009', label: 'Drone Cartographie Agricole', quantity: 4, price: 8200, beneficiary: 'Autre' },
      { id: 'mat-10', reference: 'MAT-010', label: 'Capteur NDVI Multispectral', quantity: 20, price: 1200, beneficiary: 'Autre' },
      { id: 'mat-11', reference: 'MAT-011', label: 'Tablette Terrain Étanche IP68', quantity: 25, price: 980, beneficiary: 'Autre' },
      { id: 'mat-12', reference: 'MAT-012', label: 'Système Irrigation Pilotée LoRa', quantity: 8, price: 5600, beneficiary: 'Autre' }
    ],
    createdAt: '2026-01-10T12:00:00Z'
  },
  {
    id: 'bil-2',
    displayCode: 'BILL-2',
    type: 'bilateral',
    name: 'Sécurité Numérique et Dossier Médical National',
    acronym: 'SANTE-TUN-FR',
    description: 'Renforcement cyber-sécurité et numérisation des dossiers médicaux au sein des hôpitaux universitaires en Tunisie.',
    projectType: 'Appui Institutionnel',
    continent: 'Europe',
    country: 'France',
    startDate: '2025-06-01',
    endDate: '2026-05-31',
    durationString: '1 an',
    tunisianPartner: 'Ministère de la Santé Publique',
    foreignPartner: 'Agence Française de Développement (AFD)',
    domains: ['Santé Publique', 'Technologies du Numérique'],
    budgetTND: 4200000,
    budgetDevise: 1250000,
    budgetCurrencySymbol: 'EUR',
    activities: [
      { id: 'act-b4', index: 1, label: 'Déploiement dossier médical numérique', status: 'réalisée', beneficiaries: [{ label: 'cadre de ministère', planned: null, actual: 25 }], result: 'Dossier médical numérique déployé à l\'Hôpital Militaire de Tunis', startDate: '2025-06-01', endDate: '2025-09-30' },
      { id: 'act-b5', index: 2, label: 'Extension système à Sousse', status: 'planifiée', beneficiaries: [{ label: 'cadre de ministère', planned: 18, actual: null }, { label: 'commissaire régional', planned: 6, actual: null }], result: 'Extension du système à l\'Hôpital Sahloul de Sousse', startDate: '2025-10-01', endDate: '2026-03-31' }
    ],
    materials: [
      { id: 'mat-3', reference: 'MAT-006', label: 'Clé Sécurité Yubikey', quantity: 100, price: 180, beneficiary: 'Autre' },
      { id: 'mat-4', reference: 'MAT-007', label: 'Console Firewall Matérielle', quantity: 2, price: 7500, beneficiary: 'Autre' },
      { id: 'mat-13', reference: 'MAT-013', label: 'Serveur Stockage NAS Médical Chiffré', quantity: 3, price: 18500, beneficiary: 'Autre' },
      { id: 'mat-14', reference: 'MAT-014', label: 'Switch Réseau 48 Ports PoE', quantity: 6, price: 4200, beneficiary: 'Autre' },
      { id: 'mat-15', reference: 'MAT-015', label: 'Poste de Travail Sécurisé Hôpital', quantity: 40, price: 3100, beneficiary: 'Autre' },
      { id: 'mat-16', reference: 'MAT-016', label: 'Imprimante Badge Patient RFID', quantity: 8, price: 2750, beneficiary: 'Autre' }
    ],
    createdAt: '2026-01-15T14:30:00Z'
  },
  {
    id: 'bil-3',
    displayCode: 'BILL-3',
    type: 'bilateral',
    name: 'Stockage et Distribution Provinciale d\'Eau Potable',
    acronym: 'EAU-DISTRIC',
    description: 'Amélioration de l\'infrastructure locale de stockage d\'eau potable dans les régions rurales.',
    projectType: 'Coopération Financière',
    continent: 'Asie',
    country: 'Japon',
    startDate: '2026-02-01',
    endDate: '2026-09-30',
    durationString: '242 jours',
    tunisianPartner: 'SONEDE',
    foreignPartner: 'JICA (Japan International Cooperation Agency)',
    domains: ['Eau et Assainissement'],
    budgetTND: 9100000,
    budgetDevise: 420000000,
    budgetCurrencySymbol: 'JPY',
    activities: [
      { id: 'act-b6', index: 1, label: 'Installation réservoirs eau potable', status: 'planifiée', beneficiaries: [{ label: 'commissaire régional', planned: 4, actual: null }, { label: 'animateur', planned: 10, actual: null }, { label: 'habitants ruraux', planned: 350, actual: null }], result: '10 réservoirs d\'eau potable installés dans les zones isolées de Gabès', startDate: '2026-02-15', endDate: '2026-08-31' }
    ],
    materials: [
      { id: 'mat-5', reference: 'MAT-008', label: 'Débitmètre Ultrasonique', quantity: 12, price: 3400, beneficiary: 'Autre' },
      { id: 'mat-17', reference: 'MAT-017', label: 'Pompe Doseuse Chlore Automatique', quantity: 6, price: 8900, beneficiary: 'Autre' },
      { id: 'mat-18', reference: 'MAT-018', label: 'Capteur Qualité Eau Multiparamètres', quantity: 15, price: 2100, beneficiary: 'Autre' },
      { id: 'mat-19', reference: 'MAT-019', label: 'Vanne Motorisée DN100', quantity: 24, price: 1650, beneficiary: 'Autre' },
      { id: 'mat-20', reference: 'MAT-020', label: 'Réservoir Polyéthylène 5000 L', quantity: 10, price: 4800, beneficiary: 'Autre' }
    ],
    createdAt: '2026-02-05T09:15:00Z'
  },
  {
    id: 'mul-1',
    displayCode: 'MULT-1',
    type: 'multilateral',
    name: 'Programme National d\'Éco-Entrepreneuriat Vert',
    acronym: 'ECO-VENTURE',
    programName: 'Initiative Afrique Verte Horizon 2030',
    localizationType: 'local',
    locations: [
      { governorate: 'Sousse', delegation: 'Akouda', municipality: 'Municipalité d\'Akouda' }
    ],
    implementationPartner: 'Ministère de l\'Environnement et ANPE',
    financialPartner: 'Banque Mondiale, Banque Européenne d\'Investissement (BEI)',
    budgetTND: 18500000,
    budgetDevise: 5500000,
    budgetCurrencySymbol: 'USD',
    projectManager: 'Dr. Slimane Ammar',
    contactName: 'Mme Meriem Trabelsi',
    responsibleDepartment: 'Direction Générale de l\'Économie Verte',
    email: 'contact.ecoventure@environnement.gov.tn',
    projectType: 'Programme d\'Appui Sectoriel',
    targetGroups: ['Femmes Entrepreneures', 'Startups Innovantes', 'Petites et Moyennes Entreprises (PME)'],
    startDate: '2025-03-01',
    endDate: '2028-02-28',
    durationString: '3 ans',
    summary: 'Ce projet vise à encourager et guider la transition écologique des petites et moyennes entreprises côtières tunisiennes, en finançant la mise en œuvre de technologies non polluantes, de récupération d\'eau de pluie et d\'éco-conception.',
    objective: 'Améliorer de 25% l\'efficacité en ressources de 100 PME pilotes d\'ici 2028, et labelliser 50 startups orientées sur l\'économie circulaire.',
    results: [
      'Cadre réglementaire de l\'éco-labellisation finalisé et validé en Tunisie.',
      'Financements directs accordés à 45 startups vertes opérant à Sousse.',
      'Réduction carbone certifiée de 1200 tonnes par an sur les sites industriels pilotes.'
    ],
    activities: [
      {
        id: 'act-m1',
        index: 1,
        label: 'Incubation startups vertes',
        status: 'réalisée',
        beneficiaries: [{ label: 'jeune', planned: null, actual: 45 }, { label: 'directeur de maison de jeunes', planned: null, actual: 12 }],
        result: '45 startups vertes incubées et financées à Akouda',
        startDate: '2025-04-01',
        endDate: '2025-10-31'
      },
      {
        id: 'act-m2',
        index: 2,
        label: 'Réduction émissions CO₂ sites pilotes',
        status: 'planifiée',
        beneficiaries: [{ label: 'cadre de ministère', planned: 6, actual: null }, { label: 'commissaire régional', planned: 3, actual: null }],
        result: 'Réduction de 15% des émissions CO₂ sur les sites pilotes industriels',
        startDate: '2026-07-01',
        endDate: '2027-01-31'
      }
    ],
    materials: [
      { id: 'mat-6', reference: 'MAT-003', label: "Kit Analyse Qualité d'Eau", quantity: 5, price: 8500, beneficiary: 'Autre' },
      { id: 'mat-21', reference: 'MAT-021', label: 'Analyseur Émissions CO₂ Portable', quantity: 3, price: 11200, beneficiary: 'Autre' },
      { id: 'mat-22', reference: 'MAT-022', label: 'Station Météo Solaire Autonome', quantity: 7, price: 3900, beneficiary: 'Autre' },
      { id: 'mat-23', reference: 'MAT-023', label: 'Composteur Industriel Pilote 2T', quantity: 2, price: 24500, beneficiary: 'Autre' },
      { id: 'mat-24', reference: 'MAT-024', label: 'Capteur Consommation Énergétique IoT', quantity: 30, price: 680, beneficiary: 'Autre' }
    ],
    createdAt: '2026-01-20T10:00:00Z'
  },
  {
    id: 'mul-2',
    displayCode: 'MULT-2',
    type: 'multilateral',
    name: 'Initiative pour l\'Insertion Professionnelle Numérique des Jeunes',
    acronym: 'DIGI-JOB',
    programName: 'Digital Growth Fund Northern Africa',
    localizationType: 'national',
    locations: [],
    implementationPartner: 'Ministère des Technologies de la Communication et de l\'Économie Numérique',
    financialPartner: 'Union Européenne, Union pour la Méditerranée',
    budgetTND: 32000000,
    budgetDevise: 9800000,
    budgetCurrencySymbol: 'EUR',
    projectManager: 'M. Hassen Zargouni',
    contactName: 'Mlle Sonia Jerbi',
    responsibleDepartment: 'Unité de Gestion par Objectifs Smart Tunisia',
    email: 'sonia.jerbi@smarttunisia.tn',
    projectType: 'Ligne de Crédit Thématique',
    targetGroups: ['Jeunes Diplômés', 'Startups Innovantes'],
    startDate: '2025-09-01',
    endDate: '2026-08-31',
    durationString: '1 an',
    summary: 'Financement et incubation de talents à forte employabilité dans le domaine du génie logiciel, de la science des données et de l\'intelligence artificielle via des bootcamps de formation intensive.',
    objective: 'Former 2000 jeunes diplômés du supérieur au chômage et assurer un taux de placement de 85% auprès de partenaires multinationaux.',
    results: [
      '6 hubs régionaux de formation aménagés et équipés.',
      'Signature de conventions de recrutement avec 45 entreprises technologiques majeures.'
    ],
    activities: [
      {
        id: 'act-m3',
        index: 1,
        label: 'Formation compétences numériques avancées',
        status: 'réalisée',
        beneficiaries: [{ label: 'jeune', planned: null, actual: 750 }, { label: 'directeur de maison de jeunes', planned: null, actual: 18 }, { label: 'animateur', planned: null, actual: 42 }],
        result: '750 diplômés formés aux compétences numériques avancées',
        startDate: '2025-10-01',
        endDate: '2026-03-31'
      },
      {
        id: 'act-m4',
        index: 2,
        label: 'Placement professionnel jeunes diplômés',
        status: 'planifiée',
        beneficiaries: [{ label: 'jeune', planned: 120, actual: null }, { label: 'animateur', planned: 15, actual: null }, { label: 'coach emploi', planned: 8, actual: null }],
        result: '85% de taux de placement auprès des entreprises partenaires',
        startDate: '2026-06-15',
        endDate: '2026-08-30'
      }
    ],
    materials: [
      { id: 'mat-7', reference: 'MAT-004', label: 'Serveur Calcul GPU AI', quantity: 2, price: 15000, beneficiary: 'Autre' },
      { id: 'mat-8', reference: 'MAT-005', label: 'Ordinateur Portable i7', quantity: 30, price: 2200, beneficiary: 'Autre' },
      { id: 'mat-25', reference: 'MAT-025', label: 'Écran 27" 4K Professionnel', quantity: 45, price: 1450, beneficiary: 'Autre' },
      { id: 'mat-26', reference: 'MAT-026', label: 'Casque VR Formation Immersive', quantity: 20, price: 890, beneficiary: 'Autre' },
      { id: 'mat-27', reference: 'MAT-027', label: 'Tableau Interactif 75"', quantity: 6, price: 9800, beneficiary: 'Autre' },
      { id: 'mat-28', reference: 'MAT-028', label: 'Routeur Wi-Fi 6 Entreprise', quantity: 12, price: 1750, beneficiary: 'Autre' }
    ],
    createdAt: '2025-08-25T11:45:00Z'
  }
];

export const INITIAL_USER_DATA: User[] = [
  {
    id: 'usr-admin',
    lastName: 'Ben Ali',
    firstName: 'Ahmed',
    position: 'Directeur de la Planification',
    profile: 'admin',
    email: 'admin@plateforme.tn',
    password: 'admin',
    active: true
  },
  {
    id: 'usr-simple',
    lastName: 'Trabelsi',
    firstName: 'Mariem',
    position: 'Chargée de Suivi',
    profile: 'user',
    email: 'user@plateforme.tn',
    password: 'user',
    active: true
  }
];

