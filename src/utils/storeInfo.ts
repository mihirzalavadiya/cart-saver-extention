export interface StoreInfo {
  name: string;
  badgeClass: string;
}

const KNOWN_STORES: { match: string; info: StoreInfo }[] = [
  {
    match: 'amazon.',
    info: {
      name: 'Amazon',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  },
  {
    match: 'flipkart.',
    info: {
      name: 'Flipkart',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    },
  },
  {
    match: 'myntra.',
    info: {
      name: 'Myntra',
      badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
    },
  },
  {
    match: 'ajio.',
    info: {
      name: 'Ajio',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    },
  },
  {
    match: 'nykaa.',
    info: {
      name: 'Nykaa',
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    },
  },
  {
    match: 'meesho.',
    info: {
      name: 'Meesho',
      badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    },
  },
  {
    match: 'croma.',
    info: {
      name: 'Croma',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    },
  },
  {
    match: 'reliancedigital.',
    info: {
      name: 'Reliance',
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
    },
  },
  {
    match: 'tatacliq.',
    info: {
      name: 'Tata CLiQ',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
  },
];

export function getStoreInfo(rawUrl: string): StoreInfo {
  try {
    const hostname = new URL(rawUrl).hostname.replace(/^www\./i, '');
    const lower = hostname.toLowerCase();
    const matched = KNOWN_STORES.find((store) => lower.includes(store.match));
    if (matched) return matched.info;

    const cleanName = hostname.split('.')[0];
    return {
      name: cleanName
        ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
        : hostname,
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    };
  } catch {
    return {
      name: 'Store',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    };
  }
}

export function formatPrice(rawPrice: string): string {
  const num = Number(rawPrice.replace(/[^\d.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return rawPrice || '—';
  const hasDecimals = rawPrice.includes('.') && num % 1 !== 0;
  return (
    '₹' +
    num.toLocaleString('en-IN', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    })
  );
}
