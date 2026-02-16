export function settleDebts(balance: Record<string, number>) {
  const debtors: { playerId: string; amount: number }[] = [];
  const creditors: { playerId: string; amount: number }[] = [];

  for (const playerId in balance) {
    const value = balance[playerId];

    if (value < 0) debtors.push({ playerId, amount: -value });
    if (value > 0) creditors.push({ playerId, amount: value });
  }

  const result = [];

  let i = 0,
    j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];

    const payAmount = Math.min(d.amount, c.amount);

    result.push({
      from: d.playerId,
      to: c.playerId,
      amount: payAmount,
    });

    d.amount -= payAmount;
    c.amount -= payAmount;

    if (d.amount === 0) i++;
    if (c.amount === 0) j++;
  }

  return result;
}
