export type DestinationType = 'mare' | 'montagna' | 'citta' | 'lavoro' | 'campagna' | 'estero';
export type Season = 'primavera' | 'estate' | 'autunno' | 'inverno';
export type TripType = 'vacanza' | 'lavoro' | 'misto';
export type Transport = 'auto' | 'treno' | 'aereo' | 'bus' | 'altro';
export type LuggageType = 'carry_on' | 'stiva' | 'zaino' | 'grande';
export type Accommodation = 'hotel' | 'casa' | 'campeggio' | 'altro';
export type PackingStyle = 'essenziale' | 'standard' | 'abbondante';

export type TripAnswers = {
  title: string;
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
};

export type ValigiaSharedUser = {
  userId: string;
  email: string;
  sharedAt?: string;
};

export type ValigiaTrip = {
  _id: string;
  userId: string;
  sharedWith?: ValigiaSharedUser[];
  answers: TripAnswers;
  items: PackingItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
};
