export type SpesePriority = 'Guadagno 🪙' | 'Primarie 🟢' | 'Secondarie 🟤' | 'Futuro🔴' | 'Contestate 🔵';

export type SpeseLegend = {
  base?: boolean;
  _id: string;
  description: string;
  category: string;
  priority: SpesePriority;
  color: string;
};

export type SpeseMovement = {
  hasReceipt?:boolean;
  _id: string;
  description: string;
  amount: number;
  date: string;
  notes?: string;
  year: number;
  month: number;
  editable: boolean;
  legend?: SpeseLegend | null;
  category: string;
  priority: SpesePriority;
  color: string;
};

export type SpeseSectionDetail = {
  description: string;
  category: string;
  color: string;
  values: number[];
  total: number;
  avg: number;
};

export type SpeseSectionRow = {
  category: string;
  color: string;
  values: number[];
  total: number;
  avg: number;
  details: SpeseSectionDetail[];
};

export type SpeseSummarySection = {
  title: string;
  priority: SpesePriority;
  rows: SpeseSectionRow[];
  monthTotals: number[];
  total: number;
  avg: number;
};

export type SpeseAnalysisRow = {
  label: string;
  values: number[];
  total: number;
  avg: number;
};

export type SpeseSummaryResponse = {
  year: number;
  sections: SpeseSummarySection[];
  analysis: SpeseAnalysisRow[];
  movements: SpeseMovement[];
};

export type SpeseRecurringMovement = {
  sourceKey?:string;
  _id: string;
  description: string;
  amount: number;
  note?: string;
  frequency: 'monthly' | 'yearly';
  dayOfMonth: number;
  active: boolean;
  lastGeneratedAt?: string | null;
};
