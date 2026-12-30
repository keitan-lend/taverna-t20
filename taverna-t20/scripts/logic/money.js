// Pure rules. Every amount is an integer in copper (TC).
const VALUE = { tl: 1000, to: 100, tp: 10, tc: 1 };

export function wealthToCopper(wealth = {}) {
  return Object.entries(VALUE).reduce((sum, [k, v]) => sum + Math.round((Number(wealth[k]) || 0) * v), 0);
}

/** Tormenta20 item prices (system.preco) are in silver (TP). */
export function silverToCopper(price) {
  return Math.round((Number(price) || 0) * 10);
}

export function formatCopper(amount) {
  const to = Math.floor(amount / 100), tp = Math.floor((amount % 100) / 10), tc = amount % 10;
  return [to && `${to} TO`, tp && `${tp} TP`, tc && `${tc} TC`].filter(Boolean).join(" ") || "0 TC";
}

/** Returns the new wallet, or null if funds are short. Platinum is only broken when needed. */
export function planDebit(wealth, cost) {
  if (!Number.isInteger(cost) || cost < 0) throw new Error("invalid cost");
  if (wealthToCopper(wealth) < cost) return null;
  let tl = Number(wealth.tl) || 0;
  let rest = wealthToCopper({ ...wealth, tl: 0 });
  if (rest < cost) {
    const broken = Math.ceil((cost - rest) / VALUE.tl);
    tl -= broken;
    rest += broken * VALUE.tl;
  }
  rest -= cost;
  return { tl, to: Math.floor(rest / 100), tp: Math.floor((rest % 100) / 10), tc: rest % 10 };
}
