export const ELEVATE_SETUP_FEE_ZAR = 99;
export const ELEVATE_MODULE_MONTHLY_PRICE_ZAR = 49;
export const ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR = 199;

export const ELEVATE_MODULES = [
  {
    code: "marketing_content",
    name: "Marketing & Content",
    description: "AI Marketing Studio, Products & Services, and Content Calendar.",
    features: ["AI Marketing Studio", "Products & Services", "Content Calendar"],
    monthlyPrice: ELEVATE_MODULE_MONTHLY_PRICE_ZAR,
  },
  {
    code: "campaigns_customers",
    name: "Campaigns & Customers",
    description: "Campaign Manager, Customer Manager, and Marketing Automations.",
    features: ["Campaign Manager", "Customer Manager", "Marketing Automations"],
    monthlyPrice: ELEVATE_MODULE_MONTHLY_PRICE_ZAR,
  },
  {
    code: "intelligence_insights",
    name: "Intelligence & Insights",
    description: "Market Intelligence, Business Analytics, and Google Integrations.",
    features: ["Market Intelligence", "Business Analytics", "Google Integrations"],
    monthlyPrice: ELEVATE_MODULE_MONTHLY_PRICE_ZAR,
  },
] as const;

export type ElevateModuleCode = typeof ELEVATE_MODULES[number]["code"];

export function getElevatePackagePrice(moduleCodes: string[], complete = false) {
  if (complete) return ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR;
  const unique = [...new Set(moduleCodes)];
  return ELEVATE_MODULES.reduce((total, module) =>
    total + (unique.includes(module.code) ? module.monthlyPrice : 0), 0);
}
