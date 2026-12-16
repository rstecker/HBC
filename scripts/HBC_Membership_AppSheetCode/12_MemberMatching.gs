/* HBC GUIDE: Member matching and eligibility
 * Match orders and latest forms, then apply the same membership eligibility to both public lists and the private current-member status.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Prepare the eligible years, All Orders rows, and name-to-email index once for this refresh. Payment Info in Status Sheet is a year-specific cross-check.
 */
function HBCM_context_(spreadsheet, asOf) {
  const context = { ...HBCM_window_(asOf), orders: HBCM_orders_(spreadsheet),
    paymentInformation: HBCM_paymentInformation_(spreadsheet) };
  context.names = new Map();
  context.orders.forEach(order => {
    const name = HBCM_normalize_(HBCM_value_(order, 'billing name'));
    const email = HBCM_email_(HBCM_value_(order, 'email'));
    if (!name || !email) return;
    if (!context.names.has(name)) context.names.set(name, new Set());
    context.names.get(name).add(email);
  });
  return context;
}

/** HBC GUIDE
 * Keep the member's name and normalized email together for matching.
 */
function HBCM_identity_(name, email) {
  return { name: String(name || '').trim(), email: HBCM_email_(email) };
}

/** HBC GUIDE
 * Use the submitted email plus form/payment email pairs explicitly linked in Status Sheet.
 */
function HBCM_aliases_(context, identity) {
  const emails = new Set([HBCM_email_(identity.email)].filter(Boolean));
  // Status Sheet explicitly links form and payment emails for the same member.
  // Iterate until all linked aliases have been included.
  let changed = true;
  while (changed) {
    changed = false;
    context.paymentInformation.rules.forEach(rule => {
      if (!rule.emails.some(email => emails.has(email))) return;
      rule.emails.forEach(email => {
        if (!emails.has(email)) { emails.add(email); changed = true; }
      });
    });
  }
  return emails;
}

/** HBC GUIDE
 * Match by email first. If none match, use billing name only when that name belongs to exactly one customer email in All Orders.
 */
function HBCM_ordersFor_(context, identity) {
  const emails = HBCM_aliases_(context, identity);
  const exact = context.orders.filter(order => emails.has(HBCM_email_(HBCM_value_(order, 'email'))));
  if (exact.length) return exact;
  const name = HBCM_normalize_(identity.name);
  if (!name || context.names.get(name)?.size !== 1) return [];
  return context.orders.filter(order => HBCM_normalize_(HBCM_value_(order, 'billing name')) === name);
}

/** HBC GUIDE
 * Apply the shared payment rule. activeOnly=true requires an eligible SKU year. activeOnly=false also allows older membership history. Both public lists and the private current-member flag use the same active check.
 */
function HBCM_membershipsFor_(context, identity, activeOnly) {
  return HBCM_ordersFor_(context, identity).filter(order => {
    const year = activeOnly ? HBCM_membershipSkuYear_(order) : HBCM_membershipYear_(order);
    return year && HBCM_isPaid_(order) &&
      (!activeOnly || context.activeYears.includes(year)) &&
      HBCM_paymentInformationAllows_(context, identity, order, year);
  });
}

/** HBC GUIDE
 * Choose the newest Submitted On row for each email. Skip forms without an email. Keep the entire newest row, including fields that were cleared.
 */
function HBCM_latestForms_(forms) {
  const latest = new Map();
  forms.forEach(form => {
    const email = HBCM_email_(HBCM_value_(form, 'email'));
    if (!email) return;
    const previous = latest.get(email);
    if (!previous || HBCM_date_(HBCM_value_(form, 'submitted on')) >=
        HBCM_date_(HBCM_value_(previous, 'submitted on'))) latest.set(email, form);
  });
  return latest;
}

/** HBC GUIDE
 * Find a latest form by email, then by a unique matching name. Do not combine contact fields from different submissions.
 */
function HBCM_formFor_(latestForms, identity, context) {
  for (const email of HBCM_aliases_(context, identity)) {
    if (latestForms.has(email)) return latestForms.get(email);
  }
  const name = HBCM_normalize_(identity.name);
  const matching = Array.from(latestForms.values()).filter(form =>
    HBCM_normalize_(HBCM_value_(form, 'name')) === name);
  return name && matching.length === 1 ? matching[0] : null;
}
