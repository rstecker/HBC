/* HBC GUIDE: Source reading helpers
 * Read sheet headings and simple field values consistently.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Make headings and matching text comparable by ignoring case, punctuation, and ampersand differences.
 */
function HBCM_normalize_(value) {
  return String(value == null ? '' : value).toLowerCase().replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

/** HBC GUIDE
 * Read one named field from a row. Missing values stay blank.
 */
function HBCM_value_(record, key) {
  const value = record && record[HBCM_normalize_(key)];
  return value == null ? '' : String(value).trim();
}

/** HBC GUIDE
 * Return the first filled field from a list of alternative headings in this same row.
 */
function HBCM_first_(record, keys) {
  for (const key of keys) {
    const value = HBCM_value_(record, key);
    if (value) return value;
  }
  return '';
}

/** HBC GUIDE
 * Trim and lowercase an email address for matching.
 */
function HBCM_email_(value) { return String(value || '').trim().toLowerCase(); }

/** HBC GUIDE
 * Read an exported currency amount as a number.
 */
function HBCM_amount_(value) {
  const number = Number(String(value || '').replace(/[$,\s]/g, ''));
  return Number.isFinite(number) ? number : 0;
}

/** HBC GUIDE
 * Read a date for ordering records. Invalid dates sort as the oldest possible record.
 */
function HBCM_date_(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

/** HBC GUIDE
 * Turn a sheet into row records using its first row as headings. Ignore completely empty rows.
 */
function HBCM_read_(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(HBCM_normalize_);
  return values.slice(1).filter(row => row.some(value => value !== '' && value != null))
    .map(row => {
      const record = {};
      headers.forEach((header, index) => { if (header) record[header] = row[index]; });
      return record;
    });
}
