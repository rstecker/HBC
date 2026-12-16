/* HBC GUIDE: Text styling and links
 * Keep the existing font, contact formatting, website display, and clickable link destinations.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Add the document title using the existing font and appearance.
 */
function addDocumentHeading_(body, title) {
  // setText replaces the old document body and always creates the first
  // paragraph, avoiding Google Docs' last-paragraph and null-element errors.
  body.setText(title);
  const paragraphs = body.getParagraphs();
  if (!paragraphs.length) throw new Error('Google Docs did not create the title paragraph.');
  const titleParagraph = paragraphs[0];
  titleParagraph
    .setHeading(DocumentApp.ParagraphHeading.TITLE)
    .setAlignment(DocumentApp.HorizontalAlignment.CENTER)
    .setSpacingAfter(10);
  styleText_(titleParagraph.editAsText(), 20, true);

  const subtitle = body.appendParagraph('Hand Bookbinders of California');
  subtitle.setAlignment(DocumentApp.HorizontalAlignment.CENTER).setSpacingAfter(18);
  styleText_(subtitle.editAsText(), 13, true);
}

/** HBC GUIDE
 * Write the uppercase member name and location in the existing name style.
 */
function appendMemberNameLine_(body, name, location, fontSize) {
  const paragraph = body.appendParagraph('');
  paragraph
    .setHeading(DocumentApp.ParagraphHeading.HEADING3)
    .setSpacingBefore(10)
    .setSpacingAfter(0)
    .setLineSpacing(1.0);
  appendStyledRun_(paragraph, formatRosterName_(name), fontSize, true);
  if (location) appendStyledRun_(paragraph, ', ' + location, 11, false);
  return paragraph;
}

/** HBC GUIDE
 * Add a nonempty detail, its green label, and an optional link. Skip blank details and invalid phone placeholders.
 */
function appendLabeledDetail_(body, label, value, linkUrl) {
  // Both public documents use this helper. Validate here so legacy commission
  // entries and new form submissions receive the same phone-number check.
  if (label === 'Phone') value = publishablePhone_(value);
  if (!value) return null;
  const paragraph = body.appendParagraph('');
  paragraph.setSpacingBefore(0).setSpacingAfter(0).setLineSpacing(1.0);
  appendStyledRun_(paragraph, label + ': ', 11, false, '', '#24753F');
  appendStyledRun_(paragraph, String(value), 11, false, linkUrl);
  return paragraph;
}

/** HBC GUIDE
 * Reject incomplete phone placeholders such as +1(. Validate digit counts while preserving a usable submitted number.
 */
function publishablePhone_(value) {
  const display = String(value || '').trim();
  // An extension is not part of the main phone number's digit count.
  const mainNumber = display.replace(/\s*(?:ext\.?|extension|x|#)\s*\d+\s*$/i, '').trim();
  if (!mainNumber || !/^[+\d\s().-]+$/.test(mainNumber)) return '';
  const digits = mainNumber.replace(/\D/g, '');
  if (mainNumber.startsWith('+1')) {
    return digits.length === 11 ? display : '';
  }
  if (mainNumber.startsWith('+')) {
    return /^[1-9]/.test(digits) && digits.length >= 7 && digits.length <= 15
      ? display : '';
  }
  // Numbers without an international prefix use the US/Canada format.
  return digits.length === 10 || (digits.length === 11 && digits.startsWith('1'))
    ? display : '';
}

/** HBC GUIDE
 * Append one piece of text with the existing font, color, and optional link. Keep link underlining disabled.
 */
function appendStyledRun_(paragraph, value, size, bold, linkUrl, color) {
  const text = paragraph.editAsText();
  const start = text.getText().length;
  text.appendText(String(value));
  const end = text.getText().length - 1;
  if (end < start) return;
  text
    .setFontFamily(start, end, 'Garamond')
    .setFontSize(start, end, size)
    .setBold(start, end, false)
    .setForegroundColor(start, end, color || '#000000');
  text.setUnderline(start, end, false);
  // Assign the link last so no later text styling can replace its attributes.
  if (linkUrl) text.setLinkUrl(start, end, linkUrl);
}

/** HBC GUIDE
 * Build the clickable website destination while preserving case-sensitive paths.
 */
function websiteLink_(value) {
  const display = formatRosterWebsite_(value);
  if (!display) return '';
  return /^https?:\/\//i.test(String(value || '').trim())
    ? String(value).trim()
    : 'https://' + display;
}

/** HBC GUIDE
 * Build a clickable social-media destination when the submitted value is a usable URL or handle.
 */
function socialMediaLink_(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (/^https?:\/\//i.test(text)) return text;
  if (/^www\./i.test(text)) return 'https://' + text;
  return '';
}

/** HBC GUIDE
 * Apply the existing Garamond font and text styling.
 */
function styleText_(text, size, bold) {
  text
    .setFontFamily('Garamond')
    .setFontSize(size)
    .setBold(false)
    .setForegroundColor('#000000');
}

/** HBC GUIDE
 * Display member names in uppercase without changing the matching identity.
 */
function formatRosterName_(value) {
  return String(value || '').trim().toUpperCase();
}

/** HBC GUIDE
 * Display websites in lowercase without https:// or www. The clickable destination is handled separately.
 */
function formatRosterWebsite_(value) {
  return String(value || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '')
    .toLowerCase();
}

/** HBC GUIDE
 * Detect equivalent website-like values so a website is not repeated as a bindery or social-media detail.
 */
function repeatedDisplayValue_(first, second) {
  const firstValue = formatRosterWebsite_(first).replace(/[^a-z0-9]/g, '');
  const secondValue = formatRosterWebsite_(second).replace(/[^a-z0-9]/g, '');
  return Boolean(firstValue && secondValue && firstValue === secondValue);
}

/** HBC GUIDE
 * Distinguish a website from a bindery name in older combined spreadsheet columns.
 */
function looksLikeWebsite_(value) {
  const text = String(value || '').trim();
  return /^https?:\/\//i.test(text) ||
    /^www\./i.test(text) ||
    /^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(text);
}
