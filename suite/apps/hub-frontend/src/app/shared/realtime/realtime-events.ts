export type ProjectKey = 'sanremo' | 'pingpong' | 'spese' | 'frigo' | 'regali' | 'valigia' | string;

export type RealtimeEventMap = {
  'notification:new': { _id: string; title: string; message: string; projectKey?: string };
  'chat:message': { _id: string; text: string; createdAt: string; expiresAt: string; user: { email: string; username?: string } };
  'chat:deleted': { messageId: string };
  'sanremo:ranking-updated': { editionId: string; nightNumber?: number };
  'sanremo:activity': { type: string; message: string; createdAt: string };
  'pingpong:stats-updated': { playerId?: string };
  'spese:budget-alert': { budgetId: string; percentage: number };
  'frigo:expiry-alert': { productId: string; daysToExpiry: number };
  'regali:event-updated': { eventId: string };
};

export type RealtimeEventName = keyof RealtimeEventMap;
