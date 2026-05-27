export type PingpongStats = {
  matchesPlayed: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  pointsFor: number;
  pointsAgainst: number;
};

export type PingpongPlayer = {
  _id: string;
  userId: string;
  username: string;
  singleRating: number;
  lastSingleRatingDelta: number;
  stats: PingpongStats;
};

export type PingpongSet = { p1: number; p2: number };

export type PingpongMatch = {
  _id: string;
  player1: PingpongPlayer;
  player2: PingpongPlayer;
  winner: PingpongPlayer;
  loser: PingpongPlayer;
  sets: PingpongSet[];
  bestOf: 1 | 3;
  pointsToWin: 11 | 21;
  ratingDelta: { player1: number; player2: number };
  createdAt: string;
};

export type PingpongTournament = {
  _id: string;
  name: string;
  status: 'draft' | 'active' | 'completed';
  players: PingpongPlayer[];
  rules: { bestOf: 1 | 3; pointsToWin: 11 | 21 };
  matches: any[];
  standings: any[];
  winner?: PingpongPlayer | null;
  createdAt: string;
};
