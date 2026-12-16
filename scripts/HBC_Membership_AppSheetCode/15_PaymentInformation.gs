/* HBC GUIDE: Payment information in Status Sheet
 * Use Payment Info as the year-specific payment cross-check requested by HBC.
 * Read this source without changing its existing formulas or adding another tab.
 */

/** HBC GUIDE
 * Read Status Sheet and identify which membership year each payment result covers.
 * Prefer an explicit Membership Year column or a year-bearing Membership SKU.
 * Older formulas naming a yearly Memberships tab also establish the year.
 * Never use the payment DATE as the membership year: October purchases can be
 * for the following year. Undated results do not veto unrelated future years.
 */
function HBCM_paymentInformation_(spreadsheet) {
  const sheet = spreadsheet.getSheets().find(item =>
    HBCM_normalize_(item.getName()) === HBCM_normalize_(HBC_MEMBERSHIP_RULES.paymentSheet));
  if (!sheet) throw new Error('Missing Status Sheet. This script checks its Payment Info column.');
  const range = sheet.getDataRange();
  const values = range.getValues();
  const headers = (values[0] || []).map(HBCM_normalize_);
  if (!headers.length) return { rules: [], years: new Set() };
  if (!headers.includes('payment info') || !headers.includes('name')) {
    throw new Error('Status Sheet needs Name and Payment Info headings.');
  }
  const formulas = range.getFormulas();
  const referencedYears = text => HBCM_yearsIn_(
    String(text || '').match(/(?:19|20)\d{2}\s+Memberships/gi)?.join(' ') || '');
  const formulaYears = referencedYears(formulas.flat().join(' '));
  const sheetYears = HBCM_yearsIn_(sheet.getName());
  const counts = new Map();
  values.slice(1).forEach(row => {
    const name = HBCM_normalize_(row[headers.indexOf('name')]);
    if (name) counts.set(name, (counts.get(name) || 0) + 1);
  });
  const rules = [];
  values.slice(1).forEach((row, index) => {
    if (!row.some(value => value !== '' && value != null)) return;
    const record = {};
    headers.forEach((header, column) => { if (header) record[header] = row[column]; });
    const explicit = HBCM_yearsIn_(HBCM_first_(record, ['membership year', 'year']));
    const skuYears = HBCM_yearsIn_(HBCM_value_(record, 'membership'));
    const rowYears = referencedYears((formulas[index + 1] || []).join(' '));
    const years = explicit.length ? explicit : skuYears.length ? skuYears
      : rowYears.length ? rowYears : sheetYears.length ? sheetYears : formulaYears;
    if (years.length !== 1) {
      console.log('Status Sheet row ' + (index + 2) + ': payment year is unclear. Add Membership Year.');
      return;
    }
    const name = HBCM_normalize_(HBCM_value_(record, 'name'));
    const emails = ['email survey', 'email payment', 'email'].map(key =>
      HBCM_email_(HBCM_value_(record, key))).filter(Boolean);
    rules.push({ year: years[0], emails, name: counts.get(name) === 1 ? name : '',
      paid: HBCM_paymentInfoIsPaid_(record['payment info']) });
  });
  return { rules, years: new Set(rules.map(rule => rule.year)) };
}

/** HBC GUIDE
 * Payment Info normally contains a payment timestamp or MISSING PAYMENT.
 * Accept an actual date, spreadsheet date serial, or explicit paid answer.
 * Blank, missing, refunded, cancelled, and unknown answers do not confirm payment.
 */
function HBCM_paymentInfoIsPaid_(value) {
  const text = HBCM_normalize_(value);
  if (!text || /missing|unpaid|not paid|refund|cancel|void|pending|failed|no payment/.test(text)) return false;
  if (['paid', 'payment received', 'yes', 'complete', 'completed'].includes(text)) return true;
  if (typeof value === 'number') return value > 20000 && value < 100000;
  if (!/\d{4}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2}/.test(String(value))) return false;
  return HBCM_date_(value).getTime() > 0;
}

/** HBC GUIDE
 * Apply Payment Info only to its stated membership year. A missing/negative
 * result rejects that year's membership even if the automatic export says Paid.
 * For years not represented in Status Sheet, retain the All Orders payment check.
 * A Status Sheet date never overrides an actual full refund/cancellation in orders.
 */
function HBCM_paymentInformationAllows_(context, identity, order, year) {
  const payment = context.paymentInformation;
  if (!payment.years.has(year)) return true;
  const emails = HBCM_aliases_(context, identity);
  const orderEmail = HBCM_email_(HBCM_value_(order, 'email'));
  if (orderEmail) emails.add(orderEmail);
  const names = new Set([HBCM_normalize_(identity.name),
    HBCM_normalize_(HBCM_value_(order, 'billing name'))].filter(Boolean));
  const matching = payment.rules.filter(rule => rule.year === year &&
    (rule.emails.some(email => emails.has(email)) ||
     (rule.name && names.has(rule.name) && (context.names.get(rule.name)?.size || 0) <= 1)));
  return matching.length > 0 && matching.every(rule => rule.paid);
}
