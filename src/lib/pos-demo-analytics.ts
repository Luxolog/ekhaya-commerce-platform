export type PosDailySales = { date: string; label: string; revenueZar: number; transactions: number };
export type PosTopProduct = { name: string; unitsSold: number; revenueZar: number };
export type PosPaymentMix = { method: "cash" | "card" | "eft" | "other"; transactions: number; revenueZar: number };
export type PosAnalyticsReport = {
  mode: "demo";
  currency: "ZAR";
  periodLabel: string;
  businesses: number;
  activeSubscriptions: number;
  monthlyRecurringRevenueZar: number;
  paidTransactions: number;
  grossSalesZar: number;
  averageSaleZar: number;
  unitsSold: number;
  activeProducts: number;
  lowStockProducts: number;
  dailySales: PosDailySales[];
  topProducts: PosTopProduct[];
  paymentMix: PosPaymentMix[];
  recentSales: Array<{ invoice: string; business: string; date: string; paymentMethod: string; totalZar: number }>;
};

// Illustrative fixture only. No rows are inserted into Neon or Supabase.
// Keep this shape stable so a future authenticated POS reporting API can replace it.
export const DEMO_POS_ANALYTICS: PosAnalyticsReport = {
  mode: "demo",
  currency: "ZAR",
  periodLabel: "Last 7 days",
  businesses: 12,
  activeSubscriptions: 8,
  monthlyRecurringRevenueZar: 232,
  paidTransactions: 186,
  grossSalesZar: 42865.5,
  averageSaleZar: 230.46,
  unitsSold: 412,
  activeProducts: 238,
  lowStockProducts: 17,
  dailySales: [
    { date: "2026-12-05", label: "Sat", revenueZar: 4820, transactions: 21 },
    { date: "2026-12-06", label: "Sun", revenueZar: 3910.5, transactions: 18 },
    { date: "2026-12-07", label: "Mon", revenueZar: 5260, transactions: 24 },
    { date: "2026-12-08", label: "Tue", revenueZar: 6145, transactions: 27 },
    { date: "2026-12-09", label: "Wed", revenueZar: 5780, transactions: 25 },
    { date: "2026-12-10", label: "Thu", revenueZar: 8230, transactions: 35 },
    { date: "2026-12-11", label: "Fri", revenueZar: 8720, transactions: 36 }
  ],
  topProducts: [
    { name: "Everyday T-shirt", unitsSold: 74, revenueZar: 8880 },
    { name: "Laundry Liquid 2L", unitsSold: 61, revenueZar: 5490 },
    { name: "Wireless Earphones", unitsSold: 43, revenueZar: 10750 },
    { name: "Airtime Voucher", unitsSold: 39, revenueZar: 1950 },
    { name: "Storage Container Set", unitsSold: 31, revenueZar: 4650 }
  ],
  paymentMix: [
    { method: "cash", transactions: 91, revenueZar: 18120.5 },
    { method: "card", transactions: 48, revenueZar: 13560 },
    { method: "eft", transactions: 39, revenueZar: 10185 },
    { method: "other", transactions: 8, revenueZar: 1000 }
  ],
  recentSales: [
    { invoice: "POS-DEMO-1048", business: "Mandla's General Store", date: "2026-12-11T13:42:00+02:00", paymentMethod: "Cash", totalZar: 485 },
    { invoice: "POS-DEMO-1047", business: "Lerato Home Essentials", date: "2026-12-11T13:18:00+02:00", paymentMethod: "Card", totalZar: 1299 },
    { invoice: "POS-DEMO-1046", business: "Khanyisa Fashion", date: "2026-12-11T12:56:00+02:00", paymentMethod: "EFT", totalZar: 760 },
    { invoice: "POS-DEMO-1045", business: "Siyanda Tech Corner", date: "2026-12-11T12:31:00+02:00", paymentMethod: "Cash", totalZar: 2199 },
    { invoice: "POS-DEMO-1044", business: "Noluthando Traders", date: "2026-12-11T11:58:00+02:00", paymentMethod: "Card", totalZar: 350 }
  ]
};
