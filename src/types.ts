export type DivisionCategory = 
  | 'PropTech'
  | 'Commercial IoT'
  | 'FinTech Quant'
  | 'EdTech AI'
  | 'HRTech'
  | 'Cloud & Media'
  | 'Knowledge Vault';

export type BranchStatus = 'Operational' | 'Active Live' | 'Calibrated' | 'Standby';

export interface Branch {
  id: string;
  name: string;
  code: string;
  city: string;
  address: string;
  picName: string;
  picRole: string;
  operatingHours: string;
  status: BranchStatus;
  metrics: {
    label: string;
    value: string;
    change?: string;
  }[];
  activeUnitsOrDevices: string;
  telemetrySummary: string;
  features: string[];
}

export interface Headquarters {
  id: string;
  name: string;
  codename: string;
  category: DivisionCategory;
  tagline: string;
  shortTag: string;
  description: string;
  leadArchitect: string;
  version: string;
  liveUrl?: string;
  downloadUrl?: string;
  obsidianPath: string;
  accentColor: string; // Tailwind color name like cyan, emerald, amber, violet
  badgeText: string;
  iconName: string;
  gradient: string;
  stats: {
    label: string;
    value: string;
  }[];
  techStack: string[];
  keyInnovations: string[];
  branches: Branch[];
}

export interface EcosystemMetric {
  title: string;
  value: string;
  subtext: string;
  iconName: string;
  changePositive?: boolean;
}

export interface LivePortal {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  liveUrl: string;
  external: boolean;
  statusText: string;
  badge: string;
  description: string;
  highlights: string[];
}
