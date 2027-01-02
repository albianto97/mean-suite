export type SanremoCategory = 'song' | 'look' | 'performance';
export type SanremoNightStatus = 'closed' | 'open' | 'readonly';

export interface SanremoArtist {
  _id: string;
  name: string;
  imageUrl?:string;
  song: string;
  nights: number[];
  active: boolean;
  order: number;
}

export interface SanremoNight {
  sequence?:string[]; onStage?:string; mode:string; opensAt:string; closesAt:string;
  _id?: string;
  number: number;
  title: string;
  categories: SanremoCategory[];
  status: SanremoNightStatus;
  rankingsVisible: boolean;
  topLimit: number;
  artists?: SanremoArtist[];
}

export interface SanremoVote {
  _id: string;
  artistId: string | SanremoArtist;
  night: number;
  category: SanremoCategory;
  value: number;
}

export interface RankingRow {
  position: number;
  artist: SanremoArtist;
  avgVote: number;
  totalVote: number;
  voteCount: number;
}
