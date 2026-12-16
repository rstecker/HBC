/* HBC GUIDE: All Orders and payment checks
 * Read All Orders for purchased items and financial information. Status Sheet supplies the separate Payment Info cross-check.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Read order rows from All Orders only. Validate headings, fill continuation fields, and reconcile refunds. Payment Info is read separately in 15_PaymentInformation.gs.
 */
function HBCM_orders_(spreadsheet) {
  // Read purchased items from All Orders. Do not mix in copies from yearly
  // exports. The separate Payment Info check is applied during eligibility.
  const matches = spreadsheet.getSheets().filter(sheet =>
    HBCM_normalize_(sheet.getName()) === HBCM_normalize_(HBC_MEMBERSHIP_RULES.ordersSheet));
  if (matches.length !== 1) throw new Error('Keep exactly one All Orders tab in the membership source spreadsheet.');
  const sheet = matches[0];
  const values = sheet.getDataRange().getValues();
  const headers = (values[0] || []).map(HBCM_normalize_);
  if (!headers.includes('email') || !headers.includes('financial status') ||
      !['lineitem sku', 'line item sku', 'sku'].some(key => headers.includes(key))) {
    throw new Error('All Orders needs Email, Financial Status, and Lineitem SKU columns.');
  }
  const orders = [];
  let previous = null;
  HBCM_read_(sheet).forEach(raw => {
    const order = { ...raw, __hbcSourceSheet: sheet.getName() };
    // Squarespace continuation lines may omit order-level fields. Inherit
    // only for the same ID, or an adjacent line with neither ID nor email.
    const id = HBCM_orderId_(order);
    const continuation = previous && ((id && id === HBCM_orderId_(previous)) ||
      (!id && !HBCM_value_(order, 'email')));
    if (continuation) {
      Object.keys(previous).forEach(key => {
        if (key.startsWith('__')) return;
        if (/^(?:lineitem|line item|product|variant|sku)/.test(key)) return;
        if (!HBCM_value_(order, key)) order[key] = previous[key];
      });
    }
    previous = order;
    orders.push(order);
  });
  return HBCM_reconcile_(orders);
}

/** HBC GUIDE
 * Read and normalize the order number or order ID so duplicate exports can be checked together.
 */
function HBCM_orderId_(order) {
  const id = HBCM_first_(order, ['order number', 'order id']).replace(/^#/, '').trim().toLowerCase();
  // CSV IDs such as 02953 and Sheets numbers such as 2953 identify the same order.
  return /^\d+$/.test(id) ? id.replace(/^0+(?=\d)/, '') : id;
}

/** HBC GUIDE
 * Collect descriptive fields from this line item only. Do not include price, quantity, shipping, or other order items.
 */
function HBCM_lineText_(order) {
  return Object.keys(order).filter(key =>
    /^(?:lineitem|line item|product|variant|sku)/.test(key) &&
    !/price|quantity|tax|shipping|fulfillment/.test(key)
  ).map(key => HBCM_value_(order, key)).join(' ');
}

/** HBC GUIDE
 * Check copies of the same order within All Orders. A cancellation or full refund invalidates every line of that order. Separate later purchases remain separate orders.
 */
function HBCM_reconcile_(orders) {
  const groups = new Map();
  orders.forEach(order => {
    const id = HBCM_orderId_(order);
    const key = id ? 'id:' + id : JSON.stringify([
      HBCM_email_(HBCM_value_(order, 'email')), HBCM_value_(order, 'paid at'),
      HBCM_lineText_(order), HBCM_value_(order, 'total')
    ]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(order);
  });
  const reconciled = [];
  groups.forEach(rows => {
    const total = Math.max(...rows.map(row => HBCM_amount_(HBCM_value_(row, 'total'))));
    const refunded = Math.max(...rows.map(row => HBCM_amount_(HBCM_value_(row, 'amount refunded'))));
    const invalid = rows.some(row => row.__hbcIneligibleOrder || HBCM_value_(row, 'cancelled at') ||
      ['refunded', 'fully refunded', 'cancelled', 'canceled', 'voided'].includes(
        HBCM_normalize_(HBCM_value_(row, 'financial status'))
      )) || (refunded > 0 && (total <= 0 || refunded >= total));
    rows.forEach(row => reconciled.push({ ...row, __hbcIneligibleOrder: Boolean(invalid) }));
  });
  return reconciled;
}

/** HBC GUIDE
 * Accept Paid or Partially Refunded orders unless cancelled or fully refunded. This is an order-level check, so mixed-item partial refunds may need review.
 */
function HBCM_isPaid_(order) {
  if (order.__hbcIneligibleOrder || HBCM_value_(order, 'cancelled at')) return false;
  const status = HBCM_normalize_(HBCM_value_(order, 'financial status'));
  const total = HBCM_amount_(HBCM_value_(order, 'total'));
  const refunded = HBCM_amount_(HBCM_value_(order, 'amount refunded'));
  return ['paid', 'partially refunded'].includes(status) &&
    !(refunded > 0 && (total <= 0 || refunded >= total));
}
