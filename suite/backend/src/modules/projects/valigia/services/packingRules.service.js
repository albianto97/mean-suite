const CATEGORY_ORDER = [
  'documenti', 'elettronica', 'intimo', 'abbigliamento', 'scarpe',
  'bagno e igiene', 'salute', 'mare', 'montagna', 'lavoro', 'accessori', 'extra'
];

function ceil(n) { return Math.ceil(n); }
function slug(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function add(map, item) {
  const key = item.key || slug(item.label);
  const existing = map.get(key);
  if (existing) {
    existing.qty = Math.max(existing.qty, item.qty ?? 1);
    existing.suggestedBy = Array.from(new Set([...(existing.suggestedBy || []), ...(item.suggestedBy || [])]));
    return;
  }
  map.set(key, {
    key,
    label: item.label,
    qty: item.qty ?? 1,
    category: item.category || 'extra',
    checked: false,
    custom: Boolean(item.custom),
    suggestedBy: item.suggestedBy || [],
    notes: item.notes || '',
  });
}

function styleFactor(style) {
  if (style === 'essenziale') return -1;
  if (style === 'abbondante') return 1;
  return 0;
}

function clothingQty(days, answers, base) {
  let qty = base;
  if (answers.laundry) qty = ceil(qty / 2) + 1;
  qty += styleFactor(answers.style);
  return Math.max(1, qty);
}

function applyUniversalRules(map, answers) {
  const r = ['base universale'];
  [
    ['documento-identita', 'Documento d’identità', 'documenti'],
    ['portafoglio', 'Portafoglio / carte', 'documenti'],
    ['telefono', 'Telefono', 'elettronica'],
    ['caricatore-telefono', 'Caricatore telefono', 'elettronica'],
    ['spazzolino', 'Spazzolino', 'bagno e igiene'],
    ['dentifricio', 'Dentifricio', 'bagno e igiene'],
    ['deodorante', 'Deodorante', 'bagno e igiene'],
    ['beauty-case', 'Beauty case', 'bagno e igiene'],
    ['medicine-personali', 'Medicine personali', 'salute'],
  ].forEach(([key, label, category]) => add(map, { key, label, category, qty: 1, suggestedBy: r }));

  if (answers.destinationType === 'estero') {
    add(map, { key: 'passaporto', label: 'Passaporto', category: 'documenti', qty: 1, suggestedBy: ['estero'] });
    add(map, { key: 'adattatore-presa', label: 'Adattatore presa', category: 'elettronica', qty: 1, suggestedBy: ['estero'] });
  }
}

function applyBaseClothingRules(map, answers) {
  const d = Number(answers.days || 1);
  add(map, { key: 'mutande', label: 'Mutande', category: 'intimo', qty: clothingQty(d, answers, d + 1), suggestedBy: ['giorni viaggio'] });
  add(map, { key: 'calzini', label: 'Calzini', category: 'intimo', qty: clothingQty(d, answers, d + 1), suggestedBy: ['giorni viaggio'] });
  add(map, { key: 'magliette', label: 'Magliette', category: 'abbigliamento', qty: clothingQty(d, answers, d), suggestedBy: ['giorni viaggio'] });
  add(map, { key: 'pantaloni', label: 'Pantaloni', category: 'abbigliamento', qty: Math.max(1, ceil(d / 3) + styleFactor(answers.style)), suggestedBy: ['giorni viaggio'] });
  add(map, { key: 'pigiama', label: 'Pigiama', category: 'abbigliamento', qty: Math.max(1, ceil(d / 5)), suggestedBy: ['giorni viaggio'] });
  add(map, { key: 'scarpe-principali', label: 'Scarpe principali', category: 'scarpe', qty: 1, suggestedBy: ['base universale'] });
}

function applyDestinationRules(map, answers) {
  if (answers.destinationType === 'mare') {
    add(map, { key: 'costume', label: 'Costume', category: 'mare', qty: answers.style === 'essenziale' ? 1 : 2, suggestedBy: ['mare'] });
    add(map, { key: 'infradito', label: 'Infradito', category: 'mare', qty: 1, suggestedBy: ['mare'] });
    add(map, { key: 'telo-mare', label: 'Telo mare', category: 'mare', qty: 1, suggestedBy: ['mare'] });
    add(map, { key: 'crema-solare', label: 'Crema solare', category: 'mare', qty: 1, suggestedBy: ['mare'] });
    add(map, { key: 'occhiali-sole', label: 'Occhiali da sole', category: 'accessori', qty: 1, suggestedBy: ['mare'] });
    add(map, { key: 'cappellino', label: 'Cappellino', category: 'accessori', qty: 1, suggestedBy: ['mare'] });
  }

  if (answers.destinationType === 'montagna') {
    add(map, { key: 'scarpe-trekking', label: 'Scarpe da trekking', category: 'montagna', qty: 1, suggestedBy: ['montagna'] });
    add(map, { key: 'pantaloni-lunghi', label: 'Pantaloni lunghi', category: 'montagna', qty: 1, suggestedBy: ['montagna'] });
    add(map, { key: 'felpa', label: 'Felpa', category: 'abbigliamento', qty: Math.max(1, ceil((answers.days || 1) / 3)), suggestedBy: ['montagna'] });
    add(map, { key: 'giacca', label: 'Giacca', category: 'abbigliamento', qty: 1, suggestedBy: ['montagna'] });
    if (answers.season === 'inverno' || answers.weather?.cold) {
      add(map, { key: 'cappello-caldo', label: 'Cappello caldo', category: 'montagna', qty: 1, suggestedBy: ['freddo'] });
      add(map, { key: 'sciarpa', label: 'Sciarpa', category: 'montagna', qty: 1, suggestedBy: ['freddo'] });
      add(map, { key: 'guanti', label: 'Guanti', category: 'montagna', qty: 1, suggestedBy: ['freddo'] });
    }
  }
}

function applyWorkRules(map, answers) {
  if (answers.tripType === 'lavoro' || answers.destinationType === 'lavoro') {
    const d = Number(answers.days || 1);
    add(map, { key: 'camicie-polo', label: 'Camicie / polo', category: 'lavoro', qty: clothingQty(d, answers, d), suggestedBy: ['lavoro'] });
    add(map, { key: 'pantaloni-eleganti', label: 'Pantaloni adeguati', category: 'lavoro', qty: Math.max(1, ceil(d / 3)), suggestedBy: ['lavoro'] });
    add(map, { key: 'cintura', label: 'Cintura', category: 'lavoro', qty: 1, suggestedBy: ['lavoro'] });
    add(map, { key: 'pc-portatile', label: 'PC portatile', category: 'elettronica', qty: 1, suggestedBy: ['lavoro'] });
    add(map, { key: 'caricatore-pc', label: 'Caricatore PC', category: 'elettronica', qty: 1, suggestedBy: ['lavoro'] });
    add(map, { key: 'documenti-lavoro', label: 'Documenti di lavoro', category: 'documenti', qty: 1, suggestedBy: ['lavoro'] });
  }
}

function applyWeatherRules(map, answers) {
  if (answers.weather?.rain) {
    add(map, { key: 'ombrello', label: 'Ombrello', category: 'accessori', qty: 1, suggestedBy: ['pioggia'] });
    add(map, { key: 'k-way', label: 'K-way', category: 'abbigliamento', qty: 1, suggestedBy: ['pioggia'] });
  }
  if (answers.weather?.hot) {
    add(map, { key: 'borraccia', label: 'Borraccia', category: 'accessori', qty: 1, suggestedBy: ['caldo'] });
  }
  if (answers.weather?.cold && answers.destinationType !== 'montagna') {
    add(map, { key: 'felpa', label: 'Felpa', category: 'abbigliamento', qty: Math.max(1, ceil((answers.days || 1) / 3)), suggestedBy: ['freddo'] });
    add(map, { key: 'giacca', label: 'Giacca', category: 'abbigliamento', qty: 1, suggestedBy: ['freddo'] });
  }
}

function applyActivityRules(map, answers) {
  const activities = answers.activities || [];
  if (activities.includes('trekking')) {
    add(map, { key: 'zaino-giornaliero', label: 'Zaino giornaliero', category: 'montagna', qty: 1, suggestedBy: ['trekking'] });
    add(map, { key: 'borraccia', label: 'Borraccia', category: 'accessori', qty: 1, suggestedBy: ['trekking'] });
  }
  if (activities.includes('piscina')) add(map, { key: 'ciabatte-piscina', label: 'Ciabatte piscina', category: 'mare', qty: 1, suggestedBy: ['piscina'] });
  if (activities.includes('palestra')) add(map, { key: 'abbigliamento-sportivo', label: 'Abbigliamento sportivo', category: 'abbigliamento', qty: 1, suggestedBy: ['palestra'] });
  if (activities.includes('cena_elegante') || activities.includes('cerimonia')) {
    add(map, { key: 'outfit-elegante', label: 'Outfit elegante', category: 'abbigliamento', qty: 1, suggestedBy: ['evento elegante'] });
    add(map, { key: 'scarpe-eleganti', label: 'Scarpe eleganti', category: 'scarpe', qty: 1, suggestedBy: ['evento elegante'] });
  }
}

function applyLuggageRules(map, answers) {
  if (answers.transport === 'aereo') {
    add(map, { key: 'biglietti-carte-imbarco', label: 'Biglietti / carte d’imbarco', category: 'documenti', qty: 1, suggestedBy: ['aereo'] });
  }
  if (answers.luggageType === 'carry_on') {
    add(map, { key: 'liquidi-formato-viaggio', label: 'Liquidi formato viaggio', category: 'bagno e igiene', qty: 1, suggestedBy: ['bagaglio a mano'] });
    add(map, { key: 'sacchetto-liquidi', label: 'Sacchetto trasparente liquidi', category: 'bagno e igiene', qty: 1, suggestedBy: ['bagaglio a mano'] });
  }
}

export function generatePackingList(answers) {
  const map = new Map();
  applyUniversalRules(map, answers);
  applyBaseClothingRules(map, answers);
  applyDestinationRules(map, answers);
  applyWorkRules(map, answers);
  applyWeatherRules(map, answers);
  applyActivityRules(map, answers);
  applyLuggageRules(map, answers);

  return Array.from(map.values()).sort((a, b) => {
    const ca = CATEGORY_ORDER.indexOf(a.category);
    const cb = CATEGORY_ORDER.indexOf(b.category);
    return (ca === -1 ? 99 : ca) - (cb === -1 ? 99 : cb) || a.label.localeCompare(b.label);
  });
}
