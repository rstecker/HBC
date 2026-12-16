/* HBC GUIDE: Membership settings and years
 * Choose the active calendar years. Read current membership years from SKUs and keep older membership history separately.
 * These file numbers organize the code. They do not run the steps automatically.
 */

// Shared membership rules. This exact block is included in both standalone scripts.
const HBC_MEMBERSHIP_RULES = {
  version: '2026-11-09-payment-info-and-consent-v3',
  ordersSheet: 'All Orders',
  paymentSheet: 'Status Sheet',
  timeZone: 'America/Los_Angeles',
  earlyRenewalMonth: 10,
  historicalDateFallbackBeforeYear: 2027
};

/** HBC GUIDE
 * Choose eligible years using today's Pacific date. January through September includes this year. October through December includes this year and next year.
 */
function HBCM_window_(asOf) {
  const date = typeof asOf === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(asOf)
    ? asOf : Utilities.formatDate(asOf || new Date(), HBC_MEMBERSHIP_RULES.timeZone, 'yyyy-MM-dd');
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  return { date, year, activeYears: month >= HBC_MEMBERSHIP_RULES.earlyRenewalMonth
    ? [year, year + 1] : [year] };
}

/** HBC GUIDE
 * Find distinct four-digit years, including years attached to letters in a SKU.
 */
function HBCM_yearsIn_(text) {
  const years = [];
  const pattern = /(?:^|[^0-9])((?:19|20)\d{2})(?=$|[^0-9])/g;
  let match;
  while ((match = pattern.exec(String(text || ''))) !== null) years.push(Number(match[1]));
  return Array.from(new Set(years));
}

/** HBC GUIDE
 * CURRENT MEMBERSHIP: use the membership line item's SKU year. Accept known membership SKU formats or an item identified as membership. Return 0 for a missing or ambiguous year. Product name and purchase date cannot replace the SKU year.
 */
function HBCM_membershipSkuYear_(order) {
  const text = HBCM_lineText_(order);
  const sku = HBCM_first_(order, ['line item sku', 'lineitem sku', 'sku']);
  const knownMembershipSku = /^(?:(?:19|20)\d{2}(?:single|double|student|institution(?:al)?)(?:membership)?|010\dY(?:19|20)\d{2})$/i
    .test(sku.replace(/[\s_-]/g, ''));
  if (!/membership/i.test(text) && !knownMembershipSku) return 0;
  const years = HBCM_yearsIn_(sku);
  return years.length === 1 ? years[0] : 0;
}

/** HBC GUIDE
 * HISTORY ONLY: prefer the SKU year. For older memberships without a usable SKU year, retain pre-2027 product-name or purchase-date evidence. This fallback cannot grant current membership.
 */
function HBCM_membershipYear_(order) {
  const skuYear = HBCM_membershipSkuYear_(order);
  if (skuYear) return skuYear;
  const text = HBCM_lineText_(order);
  if (!/membership/i.test(text)) return 0;
  const sku = HBCM_first_(order, ['line item sku', 'lineitem sku', 'sku']);
  if (HBCM_yearsIn_(sku).length > 1) return 0;
  const primary = HBCM_first_(order, ['line item name', 'lineitem name', 'product name', 'product']);
  const variant = HBCM_first_(order, ['line item variant', 'lineitem variant', 'variant']);
  for (const field of [primary, variant]) {
    const years = HBCM_yearsIn_(field);
    if (years.length > 1) return 0; // Ambiguous line item: do not guess.
    if (years.length === 1) return years[0] < HBC_MEMBERSHIP_RULES.historicalDateFallbackBeforeYear ? years[0] : 0;
  }
  // Preserve historical evidence when old products omitted the year. Never
  // assign a modern October purchase to its purchase year just by its date.
  const date = HBCM_date_(HBCM_first_(order, ['paid at', 'created at', 'order date', 'date']));
  const year = date.getFullYear();
  return date.getTime() > 0 && year < HBC_MEMBERSHIP_RULES.historicalDateFallbackBeforeYear ? year : 0;
}

