import type { Player, Transaction } from '@/types';

export function calculateBalance(
  players: Player[],
  transactions: Pick<Transaction, 'from' | 'to' | 'amount'>[]
) {
  const balance: Record<string, number> = {};

  players.forEach((p) => {
    balance[p.id] = 0;
  });

  transactions.forEach((tx) => {
    balance[tx.to] += tx.amount;
    balance[tx.from] -= tx.amount;
  });

  return balance;
}
