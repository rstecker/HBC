/* HBC GUIDE: Roster document rendering
 * Write the introductory pages and alphabetical member entries using the existing document layout.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Write the roster's introductory pages, board listing, contact information, and category key. Board information comes from Settings, not a live website fetch.
 */
function writeRosterFrontMatter_(body, membershipYear) {
  // Cover page based on the supplied 2025 roster.
  body.setText('HBC');
  const coverMark = body.getParagraphs()[0];
  coverMark
    .setAlignment(DocumentApp.HorizontalAlignment.CENTER)
    .setSpacingBefore(150)
    .setSpacingAfter(90);
  styleText_(coverMark.editAsText(), 48, true);

  const organization = body.appendParagraph('Hand Bookbinders of California');
  organization.setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingAfter(14);
  styleText_(organization.editAsText(), 18, true);

  const rosterTitle = body.appendParagraph('Membership Roster');
  rosterTitle.setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingAfter(4);
  styleText_(rosterTitle.editAsText(), 20, true);

  const year = body.appendParagraph(String(membershipYear));
  year.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
  styleText_(year.editAsText(), 16, true);
  body.appendPageBreak();

  // Board and reference page based on the supplied front matter, updated with
  // the current board listing from handbookbinders.org.
  addFrontHeading_(body, 'HBC Board Members');
  const boardTable = body.appendTable(HBC_BOARD_MEMBERS);
  boardTable.setBorderWidth(0);
  styleFrontTable_(boardTable, [95, 175, 185], 10);

  addFrontHeading_(body, 'HBC Contact Emails');
  const contactRows = [];
  for (let index = 0; index < HBC_CONTACT_EMAILS.length; index += 2) {
    contactRows.push([
      HBC_CONTACT_EMAILS[index] || '',
      HBC_CONTACT_EMAILS[index + 1] || ''
    ]);
  }
  const contactTable = body.appendTable(contactRows);
  contactTable.setBorderWidth(0);
  styleFrontTable_(contactTable, [225, 225], 10);

  addFrontHeading_(body, 'Roster Categories and Abbreviations');
  const categoryRows = [];
  for (let index = 0; index < HBC_ROSTER_CATEGORIES.length; index += 2) {
    const left = HBC_ROSTER_CATEGORIES[index] || ['', ''];
    const right = HBC_ROSTER_CATEGORIES[index + 1] || ['', ''];
    categoryRows.push([left[0], left[1], right[0], right[1]]);
  }
  const categoryTable = body.appendTable(categoryRows);
  categoryTable.setBorderWidth(0);
  styleFrontTable_(categoryTable, [35, 185, 35, 185], 10);

  addFrontHeading_(body, 'Specialty Designations');
  const specialtyTable = body.appendTable([
    ['Takes Commissions', 'Accepts commissions in the listed areas'],
    ['Teaches', 'Teaches classes or offers private lessons']
  ]);
  specialtyTable.setBorderWidth(0);
  styleFrontTable_(specialtyTable, [115, 325], 10);

  const mailing = body.appendParagraph('P.O. Box 410963   San Francisco, California 94141');
  mailing.setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingBefore(10);
  styleText_(mailing.editAsText(), 10, false);
  body.appendPageBreak();
}

/** HBC GUIDE
 * Format an introductory heading using the existing roster styling.
 */
function addFrontHeading_(body, text) {
  const heading = body.appendParagraph(text);
  heading
    .setAlignment(DocumentApp.HorizontalAlignment.CENTER)
    .setSpacingBefore(10)
    .setSpacingAfter(4);
  styleText_(heading.editAsText(), 13, true);
}

/** HBC GUIDE
 * Apply the existing widths and text style to introductory tables.
 */
function styleFrontTable_(table, widths, fontSize) {
  widths.forEach((width, column) => {
    try { table.setColumnWidth(column, width); } catch (error) {}
  });
  for (let row = 0; row < table.getNumRows(); row += 1) {
    const tableRow = table.getRow(row);
    for (let column = 0; column < tableRow.getNumCells(); column += 1) {
      const cell = tableRow.getCell(column);
      cell.setPaddingTop(1).setPaddingBottom(1).setPaddingLeft(4).setPaddingRight(4);
      styleText_(cell.editAsText(), fontSize, false);
    }
  }
}

/** HBC GUIDE
 * Render the alphabetical roster with the form-update link, permitted contact fields, interests, commissions, teaching, and last-updated date. Save the same document.
 */
function writeRosterDocument_(document, records, membershipYear) {
  const body = document.getBody();
  writeRosterFrontMatter_(body, membershipYear);

  const updateNote = body.appendParagraph('');
  updateNote.setSpacingAfter(18);
  appendStyledRun_(updateNote, 'To correct or update your information: ', 11, true);
  appendStyledRun_(updateNote, 'Please submit the ', 11, false);
  appendStyledRun_(
    updateNote, 'membership form', 11, false, DIRECTORY_CONFIG.membershipFormUrl
  );
  appendStyledRun_(
    updateNote,
    ' again. Your new submission will replace all information from your previous submission, ' +
    'so please re-enter every item you want us to keep. You do not need to place another order ' +
    'or make another payment.',
    11,
    false
  );

  if (!records.length) body.appendParagraph('No qualifying members are in the current report.');

  let currentLetter = '';
  records.forEach(record => {
    const letter = String(record.rosterSortName || record.sortName || record.name)
      .charAt(0).toUpperCase();
    if (letter !== currentLetter) {
      const heading = body.appendParagraph(letter);
      heading
        .setHeading(DocumentApp.ParagraphHeading.HEADING1)
        .setAlignment(DocumentApp.HorizontalAlignment.CENTER)
        .setSpacingBefore(14)
        .setSpacingAfter(3);
      styleText_(heading.editAsText(), 16, true);
      currentLetter = letter;
    }

    appendMemberNameLine_(body, record.name, record.location, 13);
    appendLabeledDetail_(body, 'Second Member', record.secondIndividual
      ? formatRosterName_(record.secondIndividual) : '');
    appendLabeledDetail_(body, 'Bindery/Press Name',
      repeatedDisplayValue_(record.binderyName, record.website) ? '' : record.binderyName);
    appendLabeledDetail_(body, 'Email', String(record.email || '').toLowerCase(),
      record.email ? 'mailto:' + String(record.email).toLowerCase() : '');
    appendLabeledDetail_(body, 'Website', formatRosterWebsite_(record.website),
      websiteLink_(record.website));
    appendLabeledDetail_(body, 'Social Media',
      repeatedDisplayValue_(record.socialMedia, record.website) ? '' : record.socialMedia,
      socialMediaLink_(record.socialMedia));
    appendLabeledDetail_(body, 'Address', record.address);
    appendLabeledDetail_(body, 'Phone', record.phone);
    appendLabeledDetail_(body, 'Interests', abbreviationList_(record.categories));
    appendLabeledDetail_(body, 'Takes Commissions', abbreviationList_(record.commissionAreas));
    appendLabeledDetail_(body, 'Teaches', abbreviationList_(record.teachingAreas));
  });

  const updated = body.appendParagraph(
    'Last updated: ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMMM d, yyyy')
  );
  updated.setAlignment(DocumentApp.HorizontalAlignment.RIGHT).setSpacingBefore(18);
  styleText_(updated.editAsText(), 9, false);

  document.saveAndClose();
}
