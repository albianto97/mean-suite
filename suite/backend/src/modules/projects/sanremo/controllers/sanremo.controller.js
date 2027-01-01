import {scheduled,settings} from '../schedule.js';
import { SanremoArtist, SanremoNight, SanremoBasicPrediction } from '../models/sanremo.model.js';
import { buildRanking, getDashboard, getMyVotes, getNightWithArtists, seedSanremoNights, upsertPrediction, upsertVote } from '../services/sanremo.service.js';

const userIdOf = (req) => req.user?.sub || req.user?._id || req.user?.id;

export async function initNights(req, res, next) {
  try { await seedSanremoNights(); res.json({ ok: true }); } catch (e) { next(e); }
}

export async function listNights(req, res, next) {
  try { res.json({ nights: (await SanremoNight.find().sort({ number: 1 }).lean()).map(n=>scheduled(n)) }); } catch (e) { next(e); }
}

export async function updateNight(req, res, next) {
  try {
    const patch=settings(req.body);
    if(!patch)return res.status(400).json({message:'Verifica gli orari di febbraio 2027.'});
    if(Array.isArray(req.body.sequence)){
      const list=req.body.sequence;
      if(list.length>100||new Set(list).size!==list.length||list.some(k=>typeof k!=='string'||!/^[a-f0-9]{24}$/.test(k))||
         (req.body.onStage&&!list.includes(req.body.onStage)))return res.sendStatus(400);
      const count=await SanremoArtist.countDocuments({_id:{$in:list},active:true,nights:Number(req.params.number)});
      if(count!==list.length)return res.status(409).json({message:'Scaletta cambiata. Aggiorna la pagina.'});
      patch.sequence=list;patch.onStage=req.body.onStage||'';
    }
    const night = scheduled(await SanremoNight.findOneAndUpdate({ number: Number(req.params.number) }, { $set: patch }, { returnDocument:'after', runValidators: true }).lean());
    req.app.get('io')?.to('project:sanremo').emit('sanremo:night-updated', { night });
    res.json({ night });
  } catch (e) { next(e); }
}

export async function listArtists(req, res, next) {
  try { res.json({ artists: await SanremoArtist.find().sort({ order: 1, name: 1 }).lean() }); } catch (e) { next(e); }
}

export async function createArtist(req, res, next) {
  try {
    const artist = await SanremoArtist.create(req.body);
    req.app.get('io')?.to('project:sanremo').emit('sanremo:artist-created', { artist });
    res.status(201).json({ artist });
  } catch (e) { next(e); }
}

export async function updateArtist(req, res, next) {
  try {
    const artist = await SanremoArtist.findByIdAndUpdate(req.params.id, req.body, { returnDocument:'after', runValidators: true }).lean();
    if (!artist) return res.status(404).json({ message: 'Cantante non trovato' });
    req.app.get('io')?.to('project:sanremo').emit('sanremo:artist-updated', { artist });
    res.json({ artist });
  } catch (e) { next(e); }
}

export async function deleteArtist(req, res, next) {
  try {
    await SanremoArtist.findByIdAndDelete(req.params.id);
    req.app.get('io')?.to('project:sanremo').emit('sanremo:artist-deleted', { artistId: req.params.id });
    res.json({ ok: true });
  } catch (e) { next(e); }
}

export async function getNight(req, res, next) {
  try {
    const data = await getNightWithArtists(Number(req.params.number));
    if (!data) return res.status(404).json({ message: 'Serata non trovata' });
    res.json({ night: data });
  } catch (e) { next(e); }
}

export async function saveVote(req, res, next) {
  try {
    const vote = await upsertVote({ ...req.body, userId: userIdOf(req), night: Number(req.params.number) });
    req.app.get('io')?.to('project:sanremo').emit('sanremo:vote-updated', { night: Number(req.params.number) });
    res.json({ vote });
  } catch (e) { next(e); }
}

export async function myVotes(req, res, next) {
  try { res.json({ votes: await getMyVotes(userIdOf(req), req.query.night) }); } catch (e) { next(e); }
}

export async function ranking(req, res, next) {
  try { res.json(await buildRanking({ night: req.query.night ? Number(req.query.night) : null, personalUserId: userIdOf(req) })); } catch (e) { next(e); }
}

export async function savePrediction(req, res, next) {
  try { res.json({ prediction: await upsertPrediction(userIdOf(req), req.body) }); } catch (e) { next(e); }
}

export async function getPredictions(req, res, next) {
  try { res.json({ predictions: await SanremoBasicPrediction.find().populate('userId winnerArtistId top5.artistId').lean() }); } catch (e) { next(e); }
}

export async function dashboard(req, res, next) {
  try { res.json(await getDashboard(userIdOf(req))); } catch (e) { next(e); }
}
