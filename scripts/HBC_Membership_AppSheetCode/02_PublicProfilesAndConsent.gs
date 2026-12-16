/* HBC GUIDE: Public profiles and sharing choices
 * Use only the newest submitted information. Keep cleared fields blank and apply contact-sharing permissions.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Read the older publication-choice fields from the newest form row only.
 */
function latestFormPublicationOptions_(form) {
  return [value_(form, 'options for membership roster public commissions list'),
    value_(form, 'contact info')].filter(Boolean).join(', ');
}

/** HBC GUIDE
 * Build one public profile using only the newest form. Blank fields stay blank. Email, phone, and full address require sharing permission. No billing details are copied into public profiles.
 */
function publicMemberFromLatestForm_(form, list) {
  const name = value_(form, 'name');
  const options = latestFormPublicationOptions_(form);
  return {
    name, sortName: lastName_(name),
    secondIndividual: contains_(value_(form, 'membership'), 'double') ? value_(form, 'second individual') : '',
    location: commissionLocationFromAddress_(value_(form, 'address')),
    categories: categoryList_(value_(form, 'categories of interest')),
    website: value_(form, 'website'), socialMedia: value_(form, 'instagramfacebook'),
    // Aliases within THIS submitted row are allowed; earlier forms and legacy
    // profiles are never consulted for a field cleared by the member.
    binderyName: firstRecordValue_(form, ['press or bindery name', 'bindery name', 'bindery']),
    email: publicationAllowed_(form, options, 'email', list) ? value_(form, 'email') : '',
    phone: publicationAllowed_(form, options, 'phone', list) ? value_(form, 'phone number') : '',
    address: publicationAllowed_(form, options, 'address', list) ? value_(form, 'address') : '',
    commissionAreas: inclusionAllowed_(form, 'commissions') ? categoryList_(value_(form, 'commissions')) : '',
    teachingAreas: inclusionAllowed_(form, 'teaching') ? categoryList_(value_(form, 'teaching and private lessons')) : ''
  };
}

/** HBC GUIDE
 * Read the newest form's list-specific Yes/No field. The current field name
 * takes precedence over older field names that remain as spreadsheet columns.
 * Blank is not Yes. Roster, commissions, and teaching choices are independent.
 */
function inclusionAllowed_(form, list) {
  const keys = {
    roster: ['include me in the hbc membership roster', 'include me in the public hbc membership roster',
      'would you like to be added to the roster'],
    commissions: ['include me in the public hbc commissions list'],
    teaching: ['include me in the public hbc teaching list']
  };
  const answer = firstRecordValue_(form, keys[list] || []);
  if (answer) return isAffirmative_(answer);
  return list === 'roster' && DIRECTORY_CONFIG.includeLegacyBlankConsent &&
    !contains_(latestFormPublicationOptions_(form), 'do not include my information');
}

/** HBC GUIDE
 * Read only this list's contact-sharing field. A current list-specific checkbox
 * column takes priority even when empty, so unchecked boxes remove publication.
 * Older numbered duplicate headings cannot safely be assigned to a list and are
 * not combined. The original unnumbered generic field is supported for the roster
 * only; commissions and teaching require their own field or explicit old choices.
 */
function publicationAllowed_(form, oldOptions, field, list) {
  const target = list || 'roster';
  const columns = {
    roster: ['information i authorize hbc to publish in the roster'],
    commissions: ['information i authorize hbc to publish in commissions list',
      'information i authorize hbc to publish in the commissions list'],
    teaching: ['information i authorize hbc to publish in the teaching list',
      'information i authorize hbc to publish in teaching list']
  };
  const labels = {
    email: ['email', 'email address'], phone: ['phone', 'phone number'],
    address: ['address', 'mailing address']
  };
  const authorized = text => String(text || '').split(',').map(normalized_)
    .some(choice => (labels[field] || [field]).includes(choice));
  const keys = columns[target] || [];
  const current = keys.find(key => Object.prototype.hasOwnProperty.call(form, normalized_(key)));
  if (current) return authorized(value_(form, current));
  const dedicated = ['include ' + field, field === 'phone' ? 'include phone number' : '']
    .filter(Boolean).map(key => value_(form, key)).filter(Boolean);
  if (dedicated.some(value => ['no', 'false', 'exclude'].includes(normalized_(value)))) return false;
  if (dedicated.some(isAffirmative_)) return true;
  if (target === 'roster' && authorized(value_(form, 'information i authorize hbc to publish'))) return true;
  return contains_(oldOptions, 'include ' + field);
}

/** HBC GUIDE
 * Read alternative column names within the same row without consulting older forms.
 */
function firstRecordValue_(record, keys) {
  for (let index = 0; index < keys.length; index += 1) {
    const value = value_(record, keys[index]);
    if (value) return value;
  }
  return '';
}

/** HBC GUIDE
 * Recognize supported Yes, True, and Include answers from form fields.
 */
function isAffirmative_(value) {
  const answer = normalized_(value);
  return answer === 'yes' || answer === 'true' || answer === 'include' ||
    answer.startsWith('yes ') || answer.startsWith('include ');
}

/** HBC GUIDE
 * Keep the newest roster record for each identity.
 */
function dedupeRoster_(records) {
  const unique = new Map();
  records.forEach(record => {
    const key = record.dedupeKey || normalized_(record.name);
    const existing = unique.get(key);
    if (!existing || record.submittedAt >= existing.submittedAt) unique.set(key, record);
  });
  return Array.from(unique.values());
}

/** HBC GUIDE
 * Build the two lists from paid members and their newest forms. Delegate roster consent, new commission entries, and older directory checks to the separate functions below.
 */
function buildPublicMemberLists_(context, latestForms, existingDirectoryEntries) {
  const roster = [];
  const newDirectoryEntries = [];

  latestForms.forEach(form => {
    const name = HBCM_value_(form, 'name');
    const email = HBCM_email_(HBCM_value_(form, 'email'));
    if (!name) return;
    const identity = HBCM_identity_(name, email);
    const memberships = HBCM_membershipsFor_(context, identity, true);
    if (!memberships.length) {
      console.log('Public lists: no active paid membership for ' + name);
      return;
    }
    const member = publicMemberFromLatestForm_(form);
    member.identityKey = 'email:' + email;
    member.dedupeKey = member.identityKey;
    member.submittedAt = HBCM_date_(HBCM_value_(form, 'submitted on'));
    const choice = publicRosterChoice_(form);
    member.includeInRoster = choice.includeInRoster;
    roster.push(member);

    newDirectoryEntries.push(...newCommissionEntriesForMember_(form, member));
  });

  // A new submission replaces ALL public information and categories, even
  // when it is blank or its payment is invalid. Never revive a legacy record.
  const legacyEntries = eligibleLegacyCommissionEntries_(existingDirectoryEntries, latestForms, context);
  const rosterRecords = dedupeRoster_(roster).filter(record => record.includeInRoster);
  sortRoster_(rosterRecords);
  const commissions = mergeDirectoryEntries_(legacyEntries, newDirectoryEntries);
  commissions.sort((a, b) =>
    a.areaSort.localeCompare(b.areaSort, undefined, { sensitivity: 'base' }) ||
    a.sortName.localeCompare(b.sortName, undefined, { sensitivity: 'base' }) ||
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
  );
  return { rosterRecords, commissions };
}

/** HBC GUIDE
 * Use this newest form's roster Yes/No answer. Default blank consent to exclusion.
 */
function publicRosterChoice_(form) {
  const includeInRoster = inclusionAllowed_(form, 'roster');
  return { optedOut: !includeInRoster, includeInRoster };
}
