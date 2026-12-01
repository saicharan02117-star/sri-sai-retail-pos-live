export const formatRupees = (paise: number): string =>
  (paise < 0 ? '−₹' : '₹') + (Math.abs(paise) / 100).toLocaleString('en-IN', {
    minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2,
  });
