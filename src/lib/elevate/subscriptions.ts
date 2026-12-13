export const ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR = 199;

export const ELEVATE_MODULES = [
  { code: "ai_marketing", name: "AI Marketing Studio", description: "Create social posts, captions and promotions for your business.", monthlyPrice: 79 },
  { code: "products_services", name: "Products & Services", description: "Keep the business and product details Elevate uses in your marketing.", monthlyPrice: 29 },
  { code: "campaign_manager", name: "Campaign Manager", description: "Plan promotions, audiences, budgets and campaign dates.", monthlyPrice: 49 },
  { code: "content_calendar", name: "Content Calendar", description: "Organise and review your upcoming marketing content.", monthlyPrice: 39 },
  { code: "customer_manager", name: "Customer Manager", description: "Keep customer and enquiry details organised with consent controls.", monthlyPrice: 39 },
  { code: "market_intelligence", name: "Market Intelligence", description: "Research your market and explore competitor information.", monthlyPrice: 79 },
  { code: "marketing_automations", name: "Marketing Automations", description: "Set up approved reminders and repeatable marketing tasks.", monthlyPrice: 69 },
  { code: "business_analytics", name: "Business Analytics", description: "Understand recorded website and marketing activity.", monthlyPrice: 49 },
  { code: "google_integrations", name: "Google Integrations", description: "Connect supported Google business and website services.", monthlyPrice: 49 },
] as const;

export type ElevateModuleCode = typeof ELEVATE_MODULES[number]["code"];

export function getElevatePackagePrice(moduleCodes: string[], complete = false) {
  if (complete) return ELEVATE_COMPLETE_MONTHLY_PRICE_ZAR;
  const unique = [...new Set(moduleCodes)];
  return ELEVATE_MODULES.reduce((total, module) =>
    total + (unique.includes(module.code) ? module.monthlyPrice : 0), 0);
}
