import { Router } from 'express';
import { requireAuth, requireProjectAccess } from '../../../../middleware/auth.js';
import { TombolaCard, TombolaGame } from '../models/tombola.model.js';

const router = Router();
router.use((req, _res, next) => { req.projectKey = 'tombola'; next(); });
router.use(requireAuth, requireProjectAccess);

// Una sala condivisa per istanza. Serializza anche rigenerazione e apertura.
let queue=Promise.resolve();
router.use((req,res,next)=>{
 if(req.method==='GET')return next();
 if(req.projectRole==='viewer')return res.status(403).json({error:'Solo lettura'});
 queue=queue.then(()=>new Promise(resolve=>{
  if(res.destroyed)return resolve();
  res.once('finish',resolve);res.once('close',resolve);next();
 }));
});
router.param('id',(req,res,next,id)=>/^[a-f0-9]{24}$/i.test(id)?next():res.sendStatus(400));
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function columnNumbers(col) {
  const start = col === 0 ? 1 : col * 10;
  const end = col === 8 ? 90 : col * 10 + 9;
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function generateOneCard() {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const counts = Array(9).fill(1);
    let remaining = 6; // 15 numeri totali: 9 colonne hanno già 1 numero
    for (const col of shuffle([0,1,2,3,4,5,6,7,8])) {
      if (remaining <= 0) break;
      const add = Math.min(2, remaining, Math.floor(Math.random() * 3));
      counts[col] += add;
      remaining -= add;
    }
    while (remaining > 0) {
      const candidates = counts.map((v, i) => v < 3 ? i : null).filter((v) => v !== null);
      const c = candidates[Math.floor(Math.random() * candidates.length)];
      counts[c] += 1;
      remaining -= 1;
    }

    const rows = Array.from({ length: 3 }, () => Array(9).fill(null));
    const rowCounts = [0, 0, 0];
    let ok = true;
    for (let col = 0; col < 9; col += 1) {
      const availableRows = shuffle([0, 1, 2]).slice(0, counts[col]);
      const nums = shuffle(columnNumbers(col)).slice(0, counts[col]).sort((a, b) => a - b);
      availableRows.sort((a, b) => a - b).forEach((row, idx) => {
        rows[row][col] = nums[idx];
        rowCounts[row] += 1;
      });
    }

    for (let guard = 0; guard < 200 && rowCounts.some((c) => c !== 5); guard += 1) {
      const over = rowCounts.findIndex((c) => c > 5);
      const under = rowCounts.findIndex((c) => c < 5);
      if (over < 0 || under < 0) break;
      const movableCols = shuffle([0,1,2,3,4,5,6,7,8]).filter((col) => rows[over][col] && !rows[under][col]);
      if (!movableCols.length) { ok = false; break; }
      const col = movableCols[0];
      rows[under][col] = rows[over][col];
      rows[over][col] = null;
      rowCounts[over] -= 1;
      rowCounts[under] += 1;
    }
    if (ok && rowCounts.every((c) => c === 5)) {
      for(let j=0;j<9;j++){
        const nums=rows.map(r=>r[j]).filter(Boolean).sort((a,b)=>a-b);
        for(const row of rows)if(row[j])row[j]=nums.shift();
      }
      return rows;
    }
  }
  throw new Error('Impossibile generare cartella valida');
}

function analyzeCard(card, drawnNumbers = []) {
  const drawn = new Set((drawnNumbers || []).map(Number));
  const rowHits = (card.rows || []).map((row) => row.filter((n) => n && drawn.has(Number(n))).length);
  const maxRow = Math.max(0, ...rowHits);
  const allNumbers = (card.rows || []).flat().filter(Boolean);
  const allHit = allNumbers.length === 15 && allNumbers.every((n) => drawn.has(Number(n)));
  let lastWin = null;
  if (allHit) lastWin = 'tombola';
  else if (maxRow >= 5) lastWin = 'cinquina';
  else if (maxRow >= 4) lastWin = 'quaterna';
  else if (maxRow >= 3) lastWin = 'terno';
  else if (maxRow >= 2) lastWin = 'ambo';
  return { rowHits, lastWin, allHit };
}

router.get('/cards', async (_req, res, next) => {
  try {
    const cards = await TombolaCard.find().sort({ code: 1 }).lean();
    res.json({ cards, count: cards.length });
  } catch (e) { next(e); }
});

router.post('/cards/generate', async (req, res, next) => {
  try {
    if(await TombolaGame.exists({status:'active'}))return res.status(409).json({error:'Partita in corso'});
    const existing=await TombolaCard.countDocuments();
    if(existing && !req.body?.replace && existing===500)return res.json({ok:true,count:existing});
    if(existing && req.user.role!=='admin')return res.status(403).json({error:'Solo un amministratore può sostituire le cartelle'});
    const seen=new Set(),docs=[];
    while(docs.length<500){
      const rows=generateOneCard(),key=rows.flat().filter(Boolean).sort((a,b)=>a-b).join(',');
      if(seen.has(key))continue;
      seen.add(key);
      docs.push({updateOne:{filter:{code:docs.length+1},update:{$set:{rows,generatedAt:new Date()}},upsert:true}});
    }
    await TombolaCard.bulkWrite(docs);
    const count=await TombolaCard.countDocuments();
    req.app.get('io')?.to('project:tombola').emit('tombola:cards');
    res.status(201).json({ ok: true, count });
  } catch (e) { next(e); }
});

router.get('/cards/:code', async (req, res, next) => {
  try {
    if(req.query.gameId&&!/^[a-f0-9]{24}$/i.test(req.query.gameId))return res.sendStatus(400);
    const code = Number.parseInt(req.params.code, 10);
    const card = await TombolaCard.findOne({ code }).lean();
    if (!card) return res.status(404).json({ error: 'Cartella non trovata' });
    const game = req.query.gameId ? await TombolaGame.findById(req.query.gameId).lean() : await TombolaGame.findOne({ status: 'active' }).sort({ updatedAt: -1 }).lean();
    res.json({ card, game, analysis: analyzeCard(card, game?.drawnNumbers || []) });
  } catch (e) { next(e); }
});

router.get('/games', async (_req, res, next) => {
  try {
    const games = await TombolaGame.find().sort({ updatedAt: -1 }).limit(50).lean();
    res.json({ games });
  } catch (e) { next(e); }
});

router.get('/games/active', async (_req, res, next) => {
  try {
    const game = await TombolaGame.findOne({ status: 'active' }).sort({ updatedAt: -1 }).lean();
    res.json({ game });
  } catch (e) { next(e); }
});

router.post('/games', async (req, res, next) => {
  try {
    if(await TombolaGame.exists({status:'active'}))return res.status(409).json({error:'Partita già in corso'});
    if(await TombolaCard.countDocuments()!==500)return res.status(409).json({error:'Genera le cartelle prima di iniziare'});
    const name = String(req.body?.name || '').trim().slice(0,80) || `Partita ${new Date().toLocaleDateString('it-IT')}`;
    const game = await TombolaGame.create({ name, createdBy: req.user.sub, drawnNumbers: [], currentNumber: null });
    req.app.get('io')?.to('project:tombola').emit('tombola:game-updated', { gameId: String(game._id) });
    res.status(201).json({ game });
  } catch (e) { next(e); }
});

router.get('/games/:id', async (req, res, next) => {
  try {
    const game = await TombolaGame.findById(req.params.id).lean();
    if (!game) return res.status(404).json({ error: 'Partita non trovata' });
    res.json({ game });
  } catch (e) { next(e); }
});

router.patch('/games/:id/draw', async (req, res, next) => {
  try {
    const game = await TombolaGame.findById(req.params.id);
    if(game && String(game.createdBy)!==req.user.sub && req.user.role!=='admin')return res.status(403).json({error:'Riservato al gestore'});
    if (!game) return res.status(404).json({ error: 'Partita non trovata' });
    if (game.status === 'closed') return res.status(409).json({ error: 'Partita già conclusa' });
    const current = new Set(game.drawnNumbers.map(Number));
    let number=req.body?.number;
    if(number!==undefined&&(!Number.isInteger(number)||number<1||number>90))return res.sendStatus(400);
    if(current.has(number))return res.status(409).json({error:'Numero già estratto'});
    if (number===undefined) {
      const available = Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !current.has(n));
      if (!available.length) return res.status(409).json({ error: 'Tutti i numeri sono già usciti' });
      number = available[Math.floor(Math.random() * available.length)];
    }
    if (number < 1 || number > 90) return res.status(400).json({ error: 'Numero non valido' });
    if (!current.has(number)) game.drawnNumbers.push(number);
    game.currentNumber = number;
    await game.save();
    req.app.get('io')?.to('project:tombola').emit('tombola:game-updated', { gameId: String(game._id), number });
    res.json({ game });
  } catch (e) { next(e); }
});

router.patch('/games/:id/undo', async (req, res, next) => {
  try {
    const game = await TombolaGame.findById(req.params.id);
    if(game && String(game.createdBy)!==req.user.sub && req.user.role!=='admin')return res.status(403).json({error:'Riservato al gestore'});
    if (!game) return res.status(404).json({ error: 'Partita non trovata' });
    if(!game.drawnNumbers.length)return res.status(409).json({error:'Nessuna estrazione'});
    const removed = game.drawnNumbers.pop();
    game.currentNumber = game.drawnNumbers.at(-1) || null;
    await game.save();
    req.app.get('io')?.to('project:tombola').emit('tombola:game-updated', { gameId: String(game._id), removed });
    res.json({ game, removed });
  } catch (e) { next(e); }
});

router.patch('/games/:id/close', async (req, res, next) => {
  try {
    const game = await TombolaGame.findById(req.params.id);
    if(game && String(game.createdBy)!==req.user.sub && req.user.role!=='admin')return res.status(403).json({error:'Riservato al gestore'});
    if (!game) return res.status(404).json({ error: 'Partita non trovata' });
    await TombolaGame.findByIdAndDelete(req.params.id);
    req.app.get('io')?.to('project:tombola').emit('tombola:game-closed', { gameId: String(game._id) });
    res.json({ ok: true, deletedGameId: String(game._id), message: 'Partita conclusa ed eliminata' });
  } catch (e) { next(e); }
});

export default router;
