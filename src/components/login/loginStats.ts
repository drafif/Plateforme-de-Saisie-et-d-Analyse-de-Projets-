import { FolderKanban, Handshake, TrendingUp, type LucideIcon } from 'lucide-react';

export interface LoginStatItem {
  value: string;
  label: string;
  icon: LucideIcon;
  valueClassName?: string;
}

/** Données de démonstration — remplaçables par des indicateurs officiels. */
export const LOGIN_DEMO_STATS: LoginStatItem[] = [
  { value: '142+', label: 'Projets Actifs', icon: FolderKanban },
  { value: '28', label: 'Partenaires Int.', icon: Handshake },
  {
    value: '96.4%',
    label: "Taux d'Exécution",
    icon: TrendingUp,
    valueClassName: 'text-[#36E6AD]',
  },
];

export const REMEMBER_EMAIL_STORAGE_KEY = 'mjs_login_remember_email';
