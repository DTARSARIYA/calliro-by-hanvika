const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInrFromPaise(paise: number | null | undefined): string {
  if (paise === null || paise === undefined) {
    return 'Awaiting confirmation';
  }
  return inrFormatter.format(Math.round(paise) / 100);
}

export function formatMetalType(metalType: string): string {
  const labels: Record<string, string> = {
    yellow_gold: 'Yellow Gold',
    white_gold: 'White Gold',
    rose_gold: 'Rose Gold',
    platinum: 'Platinum',
  };
  return labels[metalType] || metalType;
}

export function formatBpsAsPercent(bps: number | null | undefined): string {
  if (bps === null || bps === undefined) return '—';
  return `${(bps / 100).toFixed(2)}%`;
}
