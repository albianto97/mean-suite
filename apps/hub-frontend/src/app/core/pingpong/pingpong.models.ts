export type PingpongStats = {
  matchesPlayed: number; wins: number; losses: number; setsWon: number; setsLost: number; pointsFor: number; pointsAgainst: number;
};

export type PingpongPlayer = {
  _id: string; userId: string; username: string; singleRating: number; lastSingleRatingDelta: number; stats: PingpongStats;
};

export type PingpongPair = {
  _id: string; key: string; players: PingpongPlayer[]; doubleRating: number; lastDoubleRatingDelta: number; stats: PingpongStats & { tournamentsPlayed: number; tournamentsWon: number };
};

export type PingpongSet = { p1: number; p2: number };

export type PingpongParticipant = {
  participantType: 'player' | 'pair'; playerId?: PingpongPlayer | string | null; pairId?: PingpongPair | string | null; seed: number; ratingAtSeed: number;
};

export type PingpongScheduledMatch = {
  _id: string; bracketId: string; format: 'round_robin' | 'single_elimination'; round: number; stage: string; order: number; scheduledAt?: string | null;
  side1?: PingpongParticipant | null; side2?: PingpongParticipant | null; source1?: string | null; source2?: string | null;
  matchId?: PingpongMatch | string | null; completed: boolean; winner?: PingpongParticipant | null;
};

export type PingpongStanding = {
  participantType: 'player' | 'pair'; playerId?: PingpongPlayer | string | null; pairId?: PingpongPair | string | null; seed: number;
  played: number; wins: number; losses: number; setsWon: number; setsLost: number; pointsFor: number; pointsAgainst: number; eloDelta: number; atpPoints: number;
};

export type PingpongMatch = {
  _id: string; type: 'single' | 'double'; player1?: PingpongPlayer; player2?: PingpongPlayer; team1Players?: PingpongPlayer[]; team2Players?: PingpongPlayer[];
  pair1?: PingpongPair; pair2?: PingpongPair; winner?: PingpongPlayer; loser?: PingpongPlayer; winningPair?: PingpongPair; losingPair?: PingpongPair;
  sets: PingpongSet[]; bestOf: 1 | 3 | 5; pointsToWin: 11 | 21; winnerSide: 'side1' | 'side2'; ratingDelta: { side1: number; side2: number }; createdAt: string;
};

export type PingpongTournament = {
  _id: string; name: string; type: 'single' | 'double'; format: 'round_robin' | 'single_elimination'; status: 'draft' | 'scheduled' | 'active' | 'completed';
  players: PingpongPlayer[]; pairs: PingpongPair[]; participants: PingpongParticipant[];
  rules: { bestOf: 1 | 3 | 5; pointsToWin: 11 | 21; tournamentKFactor: number; thirdPlaceFinal: boolean };
  matches: PingpongScheduledMatch[]; standings: PingpongStanding[]; winnerPlayer?: PingpongPlayer | null; winnerPair?: PingpongPair | null; createdAt: string;
};
