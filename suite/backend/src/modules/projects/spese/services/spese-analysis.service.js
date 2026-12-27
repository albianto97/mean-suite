export function groupByMonth(movements = []) {
  const months = Array.from({ length: 12 }, (_, index) => ({ month: index + 1, income: 0, expense: 0, net: 0 }));

  for (const movement of movements) {
    const month = new Date(movement.date).getMonth();
    const value=Number(movement.amount || 0);
    const amount=movement.priority && !movement.priority.includes('Guadagno') ? -value : value;
    if (amount >= 0) months[month].income += amount;
    else months[month].expense += Math.abs(amount);
    months[month].net += amount;
  }

  return months.map(row => ({
    ...row,
    income: Number(row.income.toFixed(2)),
    expense: Number(row.expense.toFixed(2)),
    net: Number(row.net.toFixed(2)),
  }));
}

export function detectAnomalies(movements = []) {
  const expenses = movements.map(m => Math.abs(Number(m.amount || 0))).filter(v => v > 0);
  const avg = expenses.reduce((a, b) => a + b, 0) / Math.max(1, expenses.length);
  const threshold = avg * 2.5;
  return movements.filter(m => Math.abs(Number(m.amount || 0)) > threshold).map(m => ({
    movement: m,
    reason: `Importo superiore alla soglia media (${threshold.toFixed(2)})`,
  }));
}
