export type DestinationType = 'mare' | 'montagna' | 'citta' | 'lavoro' | 'campagna' | 'estero';
export type Season = 'primavera' | 'estate' | 'autunno' | 'inverno';
export type TripType = 'vacanza' | 'lavoro' | 'misto';
export type Transport = 'auto' | 'treno' | 'aereo' | 'bus' | 'altro';
export type LuggageType = 'carry_on' | 'stiva' | 'zaino' | 'grande';
export type Accommodation = 'hotel' | 'casa' | 'campeggio' | 'altro';
export type PackingStyle = 'essenziale' | 'standard' | 'abbondante';
export type ShareRole = 'viewer' | 'editor';

export type TripAnswers = {
  title: string;
  destinationCity?: string;
  startDate?: string;
  days: number;
  destinationType: DestinationType;
  season: Season;
  tripType: TripType;
  transport: Transport;
  luggageType: LuggageType;
  accommodation: Accommodation;
  laundry: boolean;
  style: PackingStyle;
  activities: string[];
  weather: { cold: boolean; rain: boolean; hot: boolean };
};

export type PackingItem = {
  _id?: string;
  key: string;
  label: string;
  qty: number;
  category: string;
  checked: boolean;
  custom: boolean;
  suggestedBy?: string[];
  notes?: string;
  weightGrams?: number;
  volumeLiters?: number;
};

export type ValigiaShare = {
  userId: string;
  email: string;
  role: ShareRole;
  addedAt?: string;
};

export type ValigiaEstimate = {
  weightGrams: number;
  weightKg: number;
  volumeLiters: number;
};

export type ValigiaTrip = {
  _id: string;
  userId: string;
  answers: TripAnswers;
  items: PackingItem[];
  notes?: string;
  weatherHint?: string;
  weatherInfo?: any;
  sharedWith?: ValigiaShare[];
  createdAt: string;
  updatedAt: string;
};

export type ValigiaSettings = {
  _id?: string;
  userId?: string;
  defaultStyle: PackingStyle;
  defaultLuggageType: LuggageType;
  includeWeightEstimate: boolean;
  reminderDaysBefore: number;
};

export type ValigiaPreset = {
  _id: string;
  userId?: string | null;
  name: string;
  description?: string;
  global: boolean;
  items: PackingItem[];
  createdAt?: string;
  updatedAt?: string;
};
