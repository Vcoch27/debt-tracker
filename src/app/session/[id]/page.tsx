'use client';

import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { calculateBalance } from '@/lib/balance';
import { settleDebts } from '@/lib/settlement';
import { toVnd, formatVnd } from '@/lib/money';
import type { Player, Transaction } from '@/types';

const POLL_INTERVAL = 3000; // 3 seconds

type SessionData = {
  id: string;
  title?: string;
  status: 'ACTIVE' | 'ENDED';
  players: Player[];
};

async function safeFetch<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const r = await fetch(url, init);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export default function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: sessionId } = use(params);

  const [session, setSession] = useState<SessionData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [amountK, setAmountK] = useState('');
  const [error, setError] = useState('');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  // Ref to track if tab is visible (pause polling when hidden)
  const visibleRef = useRef(true);

  // Load session
  const loadSession = useCallback(() => {
    safeFetch<SessionData>(`/api/sessions/${sessionId}`).then((data) => {
      if (data) {
        setSession(data);
        setLastSync(new Date());
      }
    });
  }, [sessionId]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  // Load transactions
  const loadTransactions = useCallback(() => {
    safeFetch<Transaction[]>(`/api/sessions/${sessionId}/transactions`).then((data) => {
      if (data) {
        setTransactions(data);
        setLastSync(new Date());
      }
    });
  }, [sessionId]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  // Real-time polling: auto-refresh every POLL_INTERVAL
  useEffect(() => {
    // Pause polling when tab is hidden to save bandwidth
    const handleVisibility = () => {
      visibleRef.current = document.visibilityState === 'visible';
      // Immediately sync when tab becomes visible again
      if (visibleRef.current) {
        loadSession();
        loadTransactions();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const interval = setInterval(() => {
      if (!visibleRef.current) return;
      loadSession();
      loadTransactions();
    }, POLL_INTERVAL);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadSession, loadTransactions]);

  // Balance
  const balance = useMemo(() => {
    if (!session) return {};
    return calculateBalance(session.players, transactions);
  }, [session, transactions]);

  const settlement = useMemo(() => {
    return settleDebts(balance);
  }, [balance]);

  async function addTransaction() {
    setError('');
    if (!from || !to || !amountK) return;

    if (from === to) {
      setError('Người trả và người nhận không được trùng nhau.');
      return;
    }

    const num = Number(amountK);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Số tiền không hợp lệ.');
      return;
    }

    const res = await fetch(`/api/sessions/${sessionId}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, amount: toVnd(num) }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? 'Lỗi khi ghi giao dịch');
      return;
    }

    setAmountK('');
    loadTransactions();
  }

  async function undo() {
    await fetch(`/api/sessions/${sessionId}/transactions/undo`, {
      method: 'POST',
    });
    loadTransactions();
  }

  async function endSession() {
    const res = await fetch(`/api/sessions/${sessionId}/end`, { method: 'POST' });
    if (!res.ok) return;
    const data = await safeFetch<SessionData>(`/api/sessions/${sessionId}`);
    if (data) setSession(data);
    setConfirmEnd(false);
  }

  if (!session) {
    return (
      <main className="min-h-dvh bg-neutral-950 text-neutral-50 flex items-center justify-center">
        <div className="text-neutral-400">Đang tải...</div>
      </main>
    );
  }

  const isEnded = session.status === 'ENDED';

  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-50">
      <div className="mx-auto max-w-md px-4 py-5 pb-20">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="shrink-0 text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            ← Về
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold truncate">{session.title ?? 'Phiên chơi'}</h1>
          </div>
          {isEnded && (
            <span className="shrink-0 rounded-lg bg-neutral-800 px-2.5 py-1 text-xs text-neutral-400">
              Đã kết thúc
            </span>
          )}
          {!isEnded && (
            <span className="shrink-0 flex items-center gap-1.5 rounded-lg bg-emerald-600/20 px-2.5 py-1 text-xs text-emerald-400">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Live
            </span>
          )}
        </div>

        {/* End session */}
        {!isEnded && (
          <div className="mt-3">
            {!confirmEnd ? (
              <button
                className="w-full rounded-xl bg-red-950/40 p-3 text-sm font-medium text-red-300 ring-1 ring-red-900/50 active:scale-[0.99] transition-transform"
                onClick={() => setConfirmEnd(true)}
              >
                Kết thúc phiên
              </button>
            ) : (
              <div className="rounded-xl bg-red-950/60 p-4 ring-1 ring-red-800/60 space-y-3">
                <p className="text-sm text-red-200">
                  Chốt phiên? Sau đó không thể ghi thêm giao dịch.
                </p>
                <div className="flex gap-2">
                  <button
                    className="flex-1 rounded-xl bg-red-600 p-3 text-sm font-semibold text-black active:scale-[0.99]"
                    onClick={endSession}
                  >
                    Xác nhận kết thúc
                  </button>
                  <button
                    className="flex-1 rounded-xl bg-neutral-800 p-3 text-sm font-medium text-neutral-300 active:scale-[0.99]"
                    onClick={() => setConfirmEnd(false)}
                  >
                    Huỷ
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* INPUT PANEL — only when active */}
        {!isEnded && (
          <div className="mt-4 space-y-3">
            {/* Người trả (From) */}
            <div>
              <label className="text-xs font-medium text-red-400 mb-1.5 block">Trả</label>
              <div className="flex flex-wrap gap-2">
                {session.players.map((p) => {
                  const selected = from === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setFrom(selected ? '' : p.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 min-w-[4rem] transition-all active:scale-95
                        ${
                          selected
                            ? 'bg-red-500/20 ring-2 ring-red-500 shadow-lg shadow-red-500/20'
                            : 'bg-neutral-900 ring-1 ring-neutral-800 hover:ring-neutral-600'
                        }`}
                    >
                      <span
                        className={`flex items-center justify-center w-9 h-9 rounded-full text-base font-bold
                        ${selected ? 'bg-red-500 text-white' : 'bg-neutral-800 text-neutral-300'}`}
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </span>
                      <span
                        className={`text-[11px] font-medium leading-tight truncate max-w-[3.5rem]
                        ${selected ? 'text-red-300' : 'text-neutral-400'}`}
                      >
                        {p.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Người nhận (To) */}
            <div>
              <label className="text-xs font-medium text-emerald-400 mb-1.5 block">Nhận</label>
              <div className="flex flex-wrap gap-2">
                {session.players.map((p) => {
                  const selected = to === p.id;
                  const disabled = from === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => !disabled && setTo(selected ? '' : p.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 min-w-[4rem] transition-all active:scale-95
                        ${
                          disabled
                            ? 'opacity-30 cursor-not-allowed'
                            : selected
                              ? 'bg-emerald-500/20 ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/20'
                              : 'bg-neutral-900 ring-1 ring-neutral-800 hover:ring-neutral-600'
                        }`}
                    >
                      <span
                        className={`flex items-center justify-center w-9 h-9 rounded-full text-base font-bold
                        ${
                          disabled
                            ? 'bg-neutral-800 text-neutral-600'
                            : selected
                              ? 'bg-emerald-500 text-white'
                              : 'bg-neutral-800 text-neutral-300'
                        }`}
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </span>
                      <span
                        className={`text-[11px] font-medium leading-tight truncate max-w-[3.5rem]
                        ${
                          disabled
                            ? 'text-neutral-600'
                            : selected
                              ? 'text-emerald-300'
                              : 'text-neutral-400'
                        }`}
                      >
                        {p.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <input
              className="w-full rounded-xl bg-neutral-900 p-3 ring-1 ring-neutral-800"
              placeholder="Số tiền (5 = 5k)"
              inputMode="numeric"
              value={amountK}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d]/g, '');
                setAmountK(v);
              }}
            />
            <div className="grid grid-cols-4 gap-2">
              {[2, 5, 10, 20].map((k) => (
                <button
                  key={k}
                  type="button"
                  className="rounded-xl bg-neutral-800 py-3 text-base font-semibold active:scale-[0.99]"
                  onClick={() => setAmountK(String(k))}
                >
                  {k}
                </button>
              ))}
            </div>

            <button
              className="w-full rounded-xl bg-emerald-600 p-4 font-semibold text-black active:scale-[0.99] transition-transform"
              onClick={addTransaction}
            >
              + Ghi giao dịch
            </button>

            {error && (
              <div className="rounded-xl bg-red-950/40 px-4 py-3 text-sm text-red-200 ring-1 ring-red-900">
                {error}
              </div>
            )}
          </div>
        )}

        {/* SETTLEMENT SUMMARY */}
        <div
          className={`mt-6 rounded-xl p-4 ${isEnded ? 'bg-emerald-950/30 ring-1 ring-emerald-800/40' : 'bg-neutral-900/50 ring-1 ring-neutral-800'}`}
        >
          <h2
            className={`text-sm font-medium ${isEnded ? 'text-emerald-400' : 'text-neutral-400'}`}
          >
            {isEnded ? '💰 Thanh toán cuối cùng' : 'Nếu chốt ngay'}
          </h2>

          {!settlement.length && (
            <div className="mt-2 text-neutral-500 text-sm">Đã cân bằng 👍</div>
          )}

          <div className="mt-2 space-y-2">
            {settlement.map((s, i) => {
              const fromName = session.players.find((p) => p.id === s.from)?.name;
              const toName = session.players.find((p) => p.id === s.to)?.name;

              return (
                <div
                  key={i}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                    isEnded ? 'bg-emerald-950/40' : 'bg-neutral-800/50'
                  }`}
                >
                  <span className="text-sm">
                    <span className="text-red-400">{fromName}</span>
                    <span className="text-neutral-500 mx-2">→</span>
                    <span className="text-emerald-400">{toName}</span>
                  </span>
                  <span
                    className={`text-sm font-semibold ${isEnded ? 'text-emerald-300' : 'text-neutral-200'}`}
                  >
                    {formatVnd(s.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* BALANCE */}
        <div className="mt-5">
          <h2 className="text-sm text-neutral-400 font-medium">Hiệu số mỗi người</h2>

          <div className="mt-2 space-y-1">
            {session.players.map((p) => {
              const val = balance[p.id] ?? 0;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg bg-neutral-900/50 px-3 py-2"
                >
                  <span className="text-sm">{p.name}</span>
                  <span
                    className={`text-sm font-medium ${val > 0 ? 'text-emerald-400' : val < 0 ? 'text-red-400' : 'text-neutral-500'}`}
                  >
                    {val > 0 ? '+' : ''}
                    {formatVnd(val)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* HISTORY */}
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm text-neutral-400 font-medium">
              Lịch sử ({transactions.length})
            </h2>
            {!isEnded && transactions.length > 0 && (
              <button
                className="text-xs text-red-400 hover:text-red-300 transition-colors"
                onClick={undo}
              >
                ↩ Hoàn tác
              </button>
            )}
          </div>

          {!transactions.length && (
            <div className="mt-2 text-sm text-neutral-500">Chưa có giao dịch nào</div>
          )}

          <div className="mt-2 space-y-1">
            {transactions.map((tx, idx) => {
              const fromName = session.players.find((p) => p.id === tx.from)?.name;
              const toName = session.players.find((p) => p.id === tx.to)?.name;

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between rounded-lg bg-neutral-900/30 px-3 py-2"
                >
                  <span className="text-sm text-neutral-400">
                    <span className="text-neutral-500 mr-2 text-xs">#{idx + 1}</span>
                    {fromName} → {toName}
                  </span>
                  <span className="text-sm text-neutral-300">{formatVnd(tx.amount)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
