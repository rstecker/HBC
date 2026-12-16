/* HBC GUIDE: Commission records and specialties
 * Read the older commissions file and combine only eligible entries with current submissions. Group spelling variants together.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Read Existing Commissions in the main source if present, using its Specialty column. Otherwise read the configured older commissions spreadsheet's specialty tabs. Payment and replacement-form checks happen in the main refresh.
 */
function readExistingDirectory_() {
  // Use a consolidated source tab when supplied. Otherwise keep the existing
  // commissions spreadsheet connection until its data has been moved.
  const membershipSource = SpreadsheetApp.getActiveSpreadsheet();
  const local = membershipSource.getSheets().find(sheet =>
    normalized_(sheet.getName()) === normalized_(DIRECTORY_CONFIG.existingDirectorySheet));
  const sheets = local ? [local] : SpreadsheetApp.openById(
    DIRECTORY_CONFIG.existingDirectorySpreadsheetId
  ).getSheets();
  const entries = [];

  sheets.forEach(sheet => {
    const sheetName = sheet.getName();
    if (contains_(sheetName, 'old 2022 file')) return;

    const values = sheet.getDataRange().getDisplayValues();
    const headerIndex = values.findIndex(row => {
      const headers = row.map(value => normalized_(value));
      return headers.includes('name') &&
        headers.includes('email') &&
        headers.some(header => header.includes('website')) &&
        headers.includes('location');
    });
    if (headerIndex < 0) {
      if (local) throw new Error('Existing Commissions needs Name, Email, Website, and Location headings.');
      return;
    }

    const headers = values[headerIndex].map(value => normalized_(value));
    const nameIndex = headers.indexOf('name');
    const emailIndex = headers.indexOf('email');
    const websiteIndex = headers.findIndex(header => header.includes('website'));
    const binderyIndex = headers.findIndex(header => header.includes('bindery'));
    const locationIndex = headers.indexOf('location');
    const areaIndex = headers.findIndex(header =>
      ['specialty', 'specialties', 'area', 'commissions'].includes(header));
    if (local && areaIndex < 0) {
      throw new Error('Existing Commissions also needs a Specialty column. Use a full specialty name for each listing.');
    }

    const area = directoryAreaFromSheetName_(sheetName);
    console.log('Commission category: ' + JSON.stringify(sheetName) + ' -> ' + JSON.stringify(area));
    values.slice(headerIndex + 1).forEach(row => {
      const name = String(row[nameIndex] || '').trim();
      const email = String(row[emailIndex] || '').trim();
      const combinedWebsiteOrBindery = String(row[websiteIndex] || '').trim();
      const hasSeparateBinderyColumn = binderyIndex >= 0 && binderyIndex !== websiteIndex;
      const binderyName = hasSeparateBinderyColumn
        ? String(row[binderyIndex] || '').trim()
        : looksLikeWebsite_(combinedWebsiteOrBindery) ? '' : combinedWebsiteOrBindery;
      const website = hasSeparateBinderyColumn || looksLikeWebsite_(combinedWebsiteOrBindery)
        ? combinedWebsiteOrBindery
        : '';
      const location = String(row[locationIndex] || '').trim();
      if (!name && !email && !binderyName && !website && !location) return;
      const areas = areaIndex >= 0
        ? selectionList_(row[areaIndex]).map(fullCategoryName_) : [area];
      areas.filter(Boolean).forEach(selectedArea => entries.push({
        area: selectedArea,
        areaSort: normalized_(selectedArea),
        sortName: lastName_(name),
        name,
        email,
        binderyName,
        website,
        location
      }));
    });
  });

  return entries;
}

/** HBC GUIDE
 * Remove an old abbreviation prefix from a specialty tab name and normalize its full title.
 */
function directoryAreaFromSheetName_(sheetName) {
  const area = String(sheetName || '')
    .replace(/^[A-Za-z]{1,3}\s*-\s*/, '')
    .trim();
  return fullCategoryName_(area);
}

/** HBC GUIDE
 * Combine eligible legacy and new commission records by person and specialty. A replacement record replaces all fields, including blanks.
 */
function mergeDirectoryEntries_(existingEntries, newEntries) {
  const merged = [];
  existingEntries.concat(newEntries).forEach(entry => {
    const area = fullCategoryName_(entry.area);
    const normalizedEntry = {
      ...entry, area, areaSort: normalized_(area),
      sortName: lastName_(entry.name),
      email: entry.email || '', binderyName: entry.binderyName || '', website: entry.website || '',
      socialMedia: entry.socialMedia || '', address: entry.address || '', phone: entry.phone || ''
    };
    const areaKey = normalized_(area);
    const emailKey = email_(entry.email);
    const nameKey = normalized_(entry.name);
    if (!areaKey || (!emailKey && !nameKey)) return;
    const index = merged.findIndex(previous => normalized_(previous.area) === areaKey &&
      ((entry.identityKey && previous.identityKey === entry.identityKey) ||
       (emailKey && email_(previous.email) === emailKey) ||
       (nameKey && normalized_(previous.name) === nameKey)));
    // A replacement is authoritative. Empty new fields must remain empty.
    if (index < 0) merged.push(normalizedEntry);
    else merged[index] = normalizedEntry;
  });
  return merged;
}

/** HBC GUIDE
 * Group commission records under the same normalized full specialty name.
 */
function groupByArea_(records) {
  const grouped = {};
  records.forEach(record => {
    const area = fullCategoryName_(record.area);
    if (!grouped[area]) grouped[area] = [];
    grouped[area].push(record);
  });
  return grouped;
}

/** HBC GUIDE
 * Build comparable email and name keys for an older directory record.
 */
function directoryIdentityKeys_(email, name) {
  return [
    email_(email) ? 'email:' + email_(email) : '',
    normalized_(name) ? 'name:' + normalized_(name) : ''
  ].filter(Boolean);
}

/** HBC GUIDE
 * Add a directory record's matching keys to a set.
 */
function addDirectoryIdentity_(set, email, name) {
  directoryIdentityKeys_(email, name).forEach(key => set.add(key));
}

/** HBC GUIDE
 * Use independent commissions/teaching Yes answers and each list's own contact-sharing choices.
 */
function newCommissionEntriesForMember_(form, member) {
  const entries = [];
  const addEntry = (area, list) => {
    // Permission to share in one list does not authorize sharing in another.
    const profile = publicMemberFromLatestForm_(form, list);
    entries.push({
      area: fullCategoryName_(area), areaSort: normalized_(fullCategoryName_(area)),
      sortName: member.sortName, name: member.name, identityKey: member.identityKey,
      email: profile.email, binderyName: profile.binderyName, website: profile.website,
      socialMedia: profile.socialMedia, address: profile.address, phone: profile.phone,
      categories: '', location: profile.location, listingType: list
    });
  };
  if (inclusionAllowed_(form, 'commissions')) {
    selectionList_(value_(form, 'commissions')).forEach(area => addEntry(area, 'commissions'));
  }
  if (inclusionAllowed_(form, 'teaching') &&
      selectionList_(value_(form, 'teaching and private lessons')).length) {
    addEntry('Teaching and Private Lessons', 'teaching');
  }
  return entries;
}

/** HBC GUIDE
 * Keep an older commissions entry only when payment qualifies and no replacement form was found. Any new form replaces the old record, even when the new fields are blank.
 */
function eligibleLegacyCommissionEntries_(existingDirectoryEntries, latestForms, context) {
  return existingDirectoryEntries.filter(entry => {
    const identity = HBCM_identity_(entry.name, entry.email);
    if (HBCM_formFor_(latestForms, identity, context)) return false;
    return HBCM_membershipsFor_(context, identity, true).length > 0;
  }).map(entry => ({
    ...entry,
    identityKey: entry.identityKey || (entry.email ? 'email:' + email_(entry.email) : 'name:' + normalized_(entry.name))
  }));
}
