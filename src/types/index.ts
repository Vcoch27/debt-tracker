export type Player = {
  id: string;
  name: string;
};

export type Session = {
  id: string;
  status: 'ACTIVE' | 'ENDED';
  players: Player[];
  createdAt: string;
};

export type Transaction = {
  id: string;
  sessionId: string;
  from: string;
  to: string;
  amount: number;
  createdAt: string;
};
