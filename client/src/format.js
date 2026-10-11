export const money = (n) =>
  n === null || n === undefined
    ? '—'
    : '$' + Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
