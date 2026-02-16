export function toVnd(amountK: number): number {
  // 5 => 5000 (VND)
  if (!Number.isFinite(amountK)) return 0;
  return Math.round(amountK * 1000);
}

export function formatVnd(vnd: number): string {
  // 5000 => "5.000"
  return new Intl.NumberFormat('vi-VN').format(vnd);
}
