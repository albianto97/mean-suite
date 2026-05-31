export type SanremoEdition = {
  _id: string;
  year: number;
  name: string;
  status: 'draft' | 'active' | 'closed';
  notes?: string;
};

export type SanremoPrediction = {
  _id?: string;
  editionYear: number;
  winnerArtistId?: string | null;
  top5: string[];
  bestLookArtistId?: string | null;
  bestPerformanceArtistId?: string | null;
  surpriseArtistId?: string | null;
  score?: number;
};

export type SanremoRankingRow = {
  artistId: string;
  artistName: string;
  song?: string;
  totalScore: number;
  averageScore: number;
  totalVotes: number;
  position: number;
};

export type SanremoRankingSnapshot = {
  _id: string;
  editionYear: number;
  nightNumber?: number | null;
  type: 'night' | 'final';
  generatedAt: string;
  ranking: SanremoRankingRow[];
};

export type SanremoBadge = { key: string; label: string };
