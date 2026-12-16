/* HBC GUIDE: Directory reading and sorting helpers
 * Read checkbox choices, normalize specialty names, and sort members.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Read spreadsheet rows using the shared heading-normalization helper.
 */
function readObjects_(sheet) { return HBCM_read_(sheet); }

/** HBC GUIDE
 * Read a trimmed field using normalized headings. Missing values stay blank.
 */
function value_(record, key) {
  const value = record[normalized_(key)];
  return value === null || value === undefined ? '' : String(value).trim();
}

/** HBC GUIDE
 * Read comma-separated checkbox choices as text for later specialty formatting.
 */
function categoryList_(value) {
  return String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(item => item && normalized_(item) !== 'my options have not changed')
    .join(', ');
}

/** HBC GUIDE
 * Convert selected specialties to the roster's short category codes.
 */
function abbreviationList_(value) {
  const abbreviations = String(value || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)
    .map(item => {
      const match = item.match(/\(([^)]+)\)\s*$/);
      return match ? match[1].trim() : item;
    });
  return Array.from(new Set(abbreviations.map(item => item.toUpperCase()))).join(', ');
}

/** HBC GUIDE
 * Normalize specialty spelling and abbreviations. Restoration and Repair variants share one heading.
 */
function fullCategoryName_(value) {
  const label = String(value || '').trim()
    .replace(/\s*\([^)]+\)\s*$/, '').replace(/\s+/g, ' ').trim();
  // Some source sheets omit spaces around ampersands. Preserve the word
  // boundary before normalization, then compare compact canonical keys.
  const key = normalized_(label.replace(/&/g, ' and '));
  const compactKey = key.replace(/\s+/g, '');
  // Legacy labels pluralize either word: Restoration(s) and Repair(s).
  if (/^restorations?(?:and)?repairs?$/.test(compactKey)) {
    return 'Restoration and Repair';
  }
  if (compactKey === 'teachingandprivatelessons' || compactKey === 'teachingprivatelessons') {
    return 'Teaching and Private Lessons';
  }
  // The same reference labels are used for legacy sheet names, form choices,
  // merge keys, displayed headings, TOC entries, and bookmark destinations.
  const category = HBC_ROSTER_CATEGORIES.find(([abbreviation, name]) =>
    normalized_(name).replace(/\s+/g, '') === compactKey ||
    normalized_(abbreviation) === compactKey
  );
  return category ? category[1] : label;
}

/** HBC GUIDE
 * Split checkbox choices and remove repeated selections.
 */
function selectionList_(value) {
  return Array.from(new Set(
    String(value || '').split(',').map(item => item.trim()).filter(Boolean)
  ));
}

/** HBC GUIDE
 * Sort using the saved first-name or last-name preference. Default to last name.
 */
function sortRoster_(records) {
  const order = PropertiesService.getScriptProperties()
    .getProperty('hbcRosterSortOrder') || 'last';
  records.forEach(record => {
    record.rosterSortName = order === 'first'
      ? firstName_(record.name)
      : lastName_(record.name);
  });
  records.sort((a, b) =>
    a.rosterSortName.localeCompare(b.rosterSortName, undefined, { sensitivity: 'base' }) ||
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  );
}

/** HBC GUIDE
 * Use the first word of the submitted full name for first-name sorting.
 */
function firstName_(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts[0] : '';
}

/** HBC GUIDE
 * Extract a shortened location from a submitted address.
 */
function locationFromAddress_(address) {
  const parts = String(address || '').split(/[\n,]+/).map(part => part.trim()).filter(Boolean);
  if (parts.length < 2) return '';
  const city = parts.length >= 3 ? parts[parts.length - 3] : parts[0];
  const region = parts[parts.length - 2].replace(/\s+\d[\d\s-]*$/, '').trim();
  return [city, region].filter(Boolean).join(', ');
}

/** HBC GUIDE
 * Extract city, state, and country for display without publishing the street address.
 */
function commissionLocationFromAddress_(address) {
  const parts = String(address || '').split(/[\n,]+/).map(part => part.trim()).filter(Boolean);
  if (parts.length < 2) return '';
  const lastPart = parts[parts.length - 1];
  const knownCountry = /^(usa|us|u s a|united states|united states of america|canada|mexico|uk|u k|united kingdom|australia|new zealand)$/i.test(lastPart);
  const country = parts.length >= 4 || knownCountry ? lastPart : '';
  const regionIndex = country ? parts.length - 2 : parts.length - 1;
  const cityIndex = country ? parts.length - 3 : parts.length - 2;
  const city = parts[cityIndex] || '';
  const region = String(parts[regionIndex] || '').replace(/\s+\d[\d\s-]*$/, '').trim();
  return [city, region, country].filter(Boolean).join(', ');
}

/** HBC GUIDE
 * Use the last word of the submitted full name for last-name sorting.
 */
function lastName_(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : '';
}

/** HBC GUIDE
 * Find a required source tab and report a clear error if it is missing.
 */
function requiredSheet_(spreadsheet, name) {
  const sheet = spreadsheet.getSheetByName(name);
  if (!sheet) throw new Error('Required sheet not found: ' + name);
  return sheet;
}

/** HBC GUIDE
 * Normalize text for comparisons without changing the displayed original value.
 */
function normalized_(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** HBC GUIDE
 * Check whether normalized text includes a phrase.
 */
function contains_(value, phrase) {
  return normalized_(value).includes(normalized_(phrase));
}

/** HBC GUIDE
 * Normalize an email for public-directory matching.
 */
function email_(value) {
  return String(value || '').trim().toLowerCase();
}

/** HBC GUIDE
 * Read a numeric value from an exported field.
 */
function number_(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** HBC GUIDE
 * Read a submitted date for choosing the newest record.
 */
function date_(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}
