import {scheduled} from '../schedule.js';
import mongoose from 'mongoose';
import { SanremoArtist, SanremoNight, SanremoVote, SanremoBasicPrediction } from '../models/sanremo.model.js';

export async function seedSanremoNights() {
  const defaults = [
    { number: 1, title: 'Prima serata', categories: ['song', 'look', 'performance'], status: 'closed', rankingsVisible: false, topLimit: 5 },
    { number: 2, title: 'Seconda serata', categories: ['look', 'performance'], status: 'closed', rankingsVisible: false, topLimit: 5 },
    { number: 3, title: 'Terza serata', categories: ['look', 'performance'], status: 'closed', rankingsVisible: false, topLimit: 5 },
    { number: 4, title: 'Quarta serata', categories: ['song', 'look', 'performance'], status: 'closed', rankingsVisible: false, topLimit: 10 },
    { number: 5, title: 'Finale', categories: ['look', 'performance'], status: 'closed', rankingsVisible: false, topLimit: 30 },
  ];
  for (const n of defaults) {
    await SanremoNight.updateOne({ number: n.number }, { $setOnInsert: n }, { upsert: true });
  }
}

export async function getNightWithArtists(number) {
  const night = await SanremoNight.findOne({ number }).lean();
  if (!night) return null;
  const artists = await SanremoArtist.find({ active: true, nights: number }).sort({ order: 1, name: 1 }).lean();
  const positions=new Map((night.sequence||[]).map((id,i)=>[id,i]));
  artists.sort((a,b)=>(positions.get(String(a._id))??999)-(positions.get(String(b._id))??999));
  return { ...scheduled(night), artists };
}

export async function upsertVote({ userId, artistId, night, category, value }) {
  const nightDoc = await SanremoNight.findOne({ number: night }).lean();
  if (!nightDoc) throw Object.assign(new Error('Serata non trovata'), { status: 404 });
  if (scheduled(nightDoc).status !== 'open') throw Object.assign(new Error('Votazioni chiuse per questa serata'), { status: 403 });
  if (!nightDoc.categories.includes(category)) throw Object.assign(new Error('Categoria non valida per questa serata'), { status: 400 });
  const artist = await SanremoArtist.findOne({ _id: artistId, active: true, nights: night }).lean();
  if (!artist) throw Object.assign(new Error('Cantante non valido per questa serata'), { status: 400 });

  return SanremoVote.findOneAndUpdate(
    { userId, artistId, night, category },
    { $set: { value } },
    { returnDocument:'after', upsert: true, runValidators: true }
  ).lean();
}

export async function getMyVotes(userId, night) {
  const filter = { userId };
  if (night) filter.night = Number(night);
  return SanremoVote.find(filter).lean();
}

export async function buildRanking({ night = null, personalUserId = null } = {}) {
  const show=await SanremoNight.find({rankingsVisible:true}).distinct('number');
  const selected=night?[Number(night)].filter(n=>show.includes(n)):show.filter(n=>n!==3);
  const match = {night:{$in:selected}};
  if(!selected.length)return {ranking:[],personalRanking:[]};
  const validArtists=await SanremoArtist.find({active:true,nights:{$in:selected}}).select('nights').lean();
  match.$or=selected.map(n=>({night:n,artistId:{$in:validArtists.filter(a=>a.nights.includes(n)).map(a=>a._id)}}));

  const rows = await SanremoVote.aggregate([
    { $match: match },
    { $group: {
      _id: '$artistId',
      avgVote: { $avg: '$value' },
      totalVote: { $sum: '$value' },
      voteCount: { $sum: 1 },
    }},
    { $sort: { avgVote: -1, totalVote: -1, voteCount: -1 }},
    { $lookup: { from: 'sanremo_artists', localField: '_id', foreignField: '_id', as: 'artist' }},
    { $unwind: '$artist' },
    { $match:{'artist.active':true} },
  ]);

  let personal = [];
  if (personalUserId) {
    const personalObjectId = new mongoose.Types.ObjectId(String(personalUserId));
    personal = await SanremoVote.aggregate([
      { $match: { ...match, userId: personalObjectId } },
      { $group: { _id: '$artistId', avgVote: { $avg: '$value' }, totalVote: { $sum: '$value' }, voteCount: { $sum: 1 } } },
      { $sort: { avgVote: -1, totalVote: -1 } },
      { $lookup: { from: 'sanremo_artists', localField: '_id', foreignField: '_id', as: 'artist' }},
      { $unwind: '$artist' },
    { $match:{'artist.active':true} },
    ]);
  }

  return {
    ranking: rows.map((r, i) => ({ position: i + 1, artist: r.artist, avgVote: r.avgVote, totalVote: r.totalVote, voteCount: r.voteCount })),
    personalRanking: personal.map((r, i) => ({ position: i + 1, artist: r.artist, avgVote: r.avgVote, totalVote: r.totalVote, voteCount: r.voteCount })),
  };
}

export async function upsertPrediction(userId, payload) {
  const top5 = Array.isArray(payload.top5) ? payload.top5.map((artistId, idx) => ({ artistId, position: idx + 1 })) : [];
  return SanremoBasicPrediction.findOneAndUpdate(
    { userId },
    { $set: { winnerArtistId: payload.winnerArtistId || null, top5, notes: payload.notes || '' } },
    { returnDocument:'after', upsert: true, runValidators: true }
  ).populate('winnerArtistId top5.artistId').lean();
}

export async function getDashboard(userId) {
  const [votes, prediction, totalRanking] = await Promise.all([
    SanremoVote.find({ userId }).populate('artistId').lean(),
    SanremoBasicPrediction.findOne({ userId }).populate('winnerArtistId top5.artistId').lean(),
    buildRanking({ personalUserId: userId }),
  ]);
  return { votes, prediction, ...totalRanking };
}
