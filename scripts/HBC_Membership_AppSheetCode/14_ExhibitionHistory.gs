/* HBC GUIDE: Exhibition history
 * Identify paid intent-to-enter exhibition line items for the private report.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Recognize intent-to-enter purchases, including compact HBC54intentoenter SKUs. HBC54 corresponds to 2026. A catalog purchase is not an exhibition entry.
 */
function HBCM_exhibition_(order) {
  const text = HBCM_lineText_(order);
  if (!HBCM_normalize_(text).replace(/\s/g, '').includes('intent')) return null;
  const match = text.match(/hbc\s*0*(\d{1,3})/i);
  if (!match) return null;
  const number = Number(match[1]);
  return number > 0 ? { year: number + 1972, sku: 'HBC' + number } : null;
}

