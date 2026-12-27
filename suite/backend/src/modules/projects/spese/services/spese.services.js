import { SpeseLegendModel } from "../models/spese-legend.model.js";

export const PRIORITIES = ["Guadagno 🪙", "Primarie 🟢", "Secondarie 🟤", "Futuro🔴", "Contestate 🔵"];

export function normalizeDescription(description = "") {
  return String(description).trim();
}

export function canEditMovement(date) {
  const movementDate = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - movementDate.getTime();
  return diffMs <= 10 * 24 * 60 * 60 * 1000;
}

export async function getLegendMap() {
  const Legend = SpeseLegendModel();
  const legends = await Legend.find({}).lean();
  const map = new Map();
  for (const legend of legends) {
    map.set(normalizeDescription(legend.description).toLowerCase(), legend);
  }
  return map;
}

export function attachLegend(movement, legendMap) {
  const key = normalizeDescription(movement.description).toLowerCase();
  const legend = legendMap.get(key) || null;
  return {
    ...movement,
    year: new Date(movement.date).getFullYear(),
    month: new Date(movement.date).getMonth() + 1,
    editable: canEditMovement(movement.date),
    legend,
    category: legend?.category || "Non classificato",
    priority: legend?.priority || "Secondarie 🟤",
    color: legend?.color || "#64748b",
  };
}

export function buildDateFilter({ year, month, from, to }) {
  const filter = {};
  if (year) {
    const y = Number(year);
    const start = month ? new Date(y, Number(month) - 1, 1) : new Date(y, 0, 1);
    const end = month ? new Date(y, Number(month), 1) : new Date(y + 1, 0, 1);
    filter.date = { $gte: start, $lt: end };
  }
  if (from || to) {
    filter.date = filter.date || {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }
  return filter;
}

function emptyMonthly() {
  return Array.from({ length: 12 }, () => 0);
}

export function monthIndex(date) {
  return new Date(date).getMonth();
}

export function progressiveAverage(total, year) {
  const now = new Date();
  const selectedYear = Number(year);
  const divisor = selectedYear === now.getFullYear() ? now.getMonth() + 1 : 12;
  return divisor > 0 ? total / divisor : 0;
}

export function roundMoney(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

export function sumMonthly(movements, predicate) {
  const values = emptyMonthly();
  for (const movement of movements) {
    if (!predicate || predicate(movement)) {
      values[monthIndex(movement.date)] += Number(movement.amount || 0);
    }
  }
  return values.map(roundMoney);
}

export function addMonthly(a, b) {
  return a.map((v, i) => roundMoney(v + (b[i] || 0)));
}

export function subtractMonthly(a, b) {
  return a.map((v, i) => roundMoney(v - (b[i] || 0)));
}

export function total(values) {
  return roundMoney(values.reduce((sum, v) => sum + Number(v || 0), 0));
}

export function buildSection(title, priority, movements, year) {
  const byCategory = new Map();

  for (const movement of movements.filter((m) => m.priority === priority)) {
    const category = movement.category || "Non classificato";
    const description = movement.description;
    if (!byCategory.has(category)) {
      byCategory.set(category, { category, color: movement.color, values: emptyMonthly(), details: new Map() });
    }
    const row = byCategory.get(category);
    const idx = monthIndex(movement.date);
    row.values[idx] += Number(movement.amount || 0);

    if (!row.details.has(description)) {
      row.details.set(description, { description, category, color: movement.color, values: emptyMonthly() });
    }
    row.details.get(description).values[idx] += Number(movement.amount || 0);
  }

  const rows = Array.from(byCategory.values()).map((row) => {
    const values = row.values.map(roundMoney);
    const rowTotal = total(values);
    return {
      category: row.category,
      color: row.color,
      values,
      total: rowTotal,
      avg: roundMoney(progressiveAverage(rowTotal, year)),
      details: Array.from(row.details.values()).map((d) => {
        const dValues = d.values.map(roundMoney);
        const dTotal = total(dValues);
        return { ...d, values: dValues, total: dTotal, avg: roundMoney(progressiveAverage(dTotal, year)) };
      }).sort((a, b) => Math.abs(b.total) - Math.abs(a.total)),
    };
  }).sort((a, b) => Math.abs(b.total) - Math.abs(a.total));

  const monthTotals = rows.reduce((acc, row) => addMonthly(acc, row.values), emptyMonthly());
  const sectionTotal = total(monthTotals);
  return { title, priority, rows, monthTotals, total: sectionTotal, avg: roundMoney(progressiveAverage(sectionTotal, year)) };
}

export function buildAnalysis(movements, year) {
  const guadagno = sumMonthly(movements, (m) => m.priority === "Guadagno 🪙");
  const primarie = sumMonthly(movements, (m) => m.priority === "Primarie 🟢");
  const secondarie = sumMonthly(movements, (m) => m.priority === "Secondarie 🟤");
  const investimenti = sumMonthly(movements, (m) => m.priority === "Futuro🔴");
  const contestate = sumMonthly(movements, m => m.priority === "Contestate 🔵");
  const spese = addMonthly(addMonthly(primarie, secondarie), contestate);
  const risparmio = subtractMonthly(guadagno, spese);
  const interessi = sumMonthly(movements, (m) => m.priority==="Guadagno 🪙" && /interess/i.test(m.description));
  const stipendio = sumMonthly(movements, (m) => /stipend/i.test(m.description));
  const grattinoVincita = sumMonthly(movements, (m) => /grattino.*vinc/i.test(m.description));
  const grattino = sumMonthly(movements, (m) => /grattino/i.test(m.description) && !/vinc/i.test(m.description));

  const rows = [
    ["Totale Guadagno", guadagno],
    ["Totale Primarie", primarie],
    ["Totale Secondarie", secondarie],
    ["Totale Contestate", contestate],
    ["Totale Spese", spese],
    ["Totale Investimenti", investimenti],
    ["Risparmio", risparmio],
    ["Risparmio Pulito - In Cassa (no investimenti)", subtractMonthly(subtractMonthly(subtractMonthly(guadagno, spese), investimenti), interessi)],
    ["Risparmio Pulito + Interessi", subtractMonthly(subtractMonthly(guadagno, spese), investimenti)],
    ["In Cassa - Copertura solo Stipendio", subtractMonthly(stipendio, spese)],
    ["In Cassa", subtractMonthly(risparmio, investimenti)],
    ["Differenza Grattino", subtractMonthly(grattinoVincita, grattino)],
  ];

  return rows.map(([label, values]) => {
    const rowTotal = total(values);
    return { label, values, total: rowTotal, avg: roundMoney(progressiveAverage(rowTotal, year)) };
  });
}
