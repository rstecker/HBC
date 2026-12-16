/* HBC GUIDE: Commissions document rendering
 * Write the specialty sections, all specialties for each member, and internal table-of-contents links.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Render one commissions and teaching document grouped by specialty. Add internal bookmark links and show all of each person's specialties. Do not include interests.
 */
function writeCommissionsDocument_(document, records, title) {
  const body = document.getBody();
  configurePrintableCommissionsPage_(body);
  addDocumentHeading_(body, title);

  if (!records.length) body.appendParagraph('No commission listings are in the current report.');
  const specialtiesByPerson = new Map();
  records.forEach(record => {
    const key = record.identityKey || email_(record.email) || normalized_(record.name);
    if (!specialtiesByPerson.has(key)) specialtiesByPerson.set(key, new Set());
    specialtiesByPerson.get(key).add(fullCategoryName_(record.area));
  });
  const grouped = groupByArea_(records);
  const specialties = Object.keys(grouped).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' })
  );

  if (specialties.length) {
    const tocHeading = body.appendParagraph('Commission Specialties');
    tocHeading.setSpacingBefore(4).setSpacingAfter(4);
    styleText_(tocHeading.editAsText(), 12, true);
  }
  const tocLinks = new Map();
  specialties.forEach(area => {
    const tocItem = body.appendParagraph('');
    tocItem.setIndentStart(14).setSpacingAfter(2);
    const tocText = tocItem.appendText(area);
    styleText_(tocText, 10, false);
    tocLinks.set(area, tocText);
  });

  specialties.forEach(area => {
    const heading = body.appendParagraph(commissionSectionTitle_(area));
    heading
      .setHeading(DocumentApp.ParagraphHeading.HEADING1)
      .setSpacingBefore(20)
      .setSpacingAfter(6);
    styleText_(heading.editAsText(), 15, true);
    const bookmark = document.addBookmark(document.newPosition(heading.getChild(0), 0));
    // A fragment-only URL keeps navigation inside the current Google Doc.
    tocLinks.get(area).setUnderline(false).setLinkUrl('#bookmark=' + bookmark.getId());

    grouped[area].forEach(record => {
      appendMemberNameLine_(body, record.name, record.location, 13);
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
      const key = record.identityKey || email_(record.email) || normalized_(record.name);
      const memberSpecialties = Array.from(specialtiesByPerson.get(key) || [])
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
      const teaches = memberSpecialties.some(specialty =>
        contains_(specialty, 'teaching and private lessons')
      );
      const allCommissionSpecialties = memberSpecialties.filter(specialty =>
        !contains_(specialty, 'teaching and private lessons')
      );
      appendLabeledDetail_(body, 'Takes Commissions', allCommissionSpecialties.join(', '));
      appendLabeledDetail_(body, 'Teaches', teaches ? 'Yes' : '');
    });
  });

  const updated = body.appendParagraph(
    'Last updated: ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMMM d, yyyy')
  );
  updated.setAlignment(DocumentApp.HorizontalAlignment.RIGHT).setSpacingBefore(18);
  styleText_(updated.editAsText(), 9, false);

  document.saveAndClose();
}

/** HBC GUIDE
 * Clear and size the commissions document for printing using the existing page margins.
 */
function configurePrintableCommissionsPage_(body) {
  // US Letter portrait with half-inch margins keeps directory entries printable.
  body
    .setPageWidth(612)
    .setPageHeight(792)
    .setMarginTop(36)
    .setMarginBottom(36)
    .setMarginLeft(36)
    .setMarginRight(36);
}

/** HBC GUIDE
 * Create the specialty section title, with a separate title for teaching and private lessons.
 */
function commissionSectionTitle_(area) {
  area = fullCategoryName_(area);
  return contains_(area, 'teaching and private lessons')
    ? 'Members Offering Teaching and Private Lessons'
    : 'Members Taking Commissions for ' + area;
}
