/* HBC GUIDE: Run the public directory
 * Start with refreshHbcPublicDirectory. The calls inside it show the actual order of the steps.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Add the HBC Directory menu when the source membership spreadsheet opens. This does not refresh documents or create a schedule.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('HBC Directory')
    .addItem('Refresh all Google Docs', 'refreshHbcPublicDirectory')
    .addItem('Refresh roster by last name', 'refreshHbcDirectoryByLastName')
    .addItem('Refresh roster by first name', 'refreshHbcDirectoryByFirstName')
    .addItem('Show Google Doc links', 'showHbcDirectoryLinks')
    .addToUi();
}

/** HBC GUIDE
 * Save last-name sorting and run the normal directory refresh.
 */
function refreshHbcDirectoryByLastName() {
  PropertiesService.getScriptProperties().setProperty('hbcRosterSortOrder', 'last');
  refreshHbcPublicDirectory();
}

/** HBC GUIDE
 * Save first-name sorting and run the normal directory refresh.
 */
function refreshHbcDirectoryByFirstName() {
  PropertiesService.getScriptProperties().setProperty('hbcRosterSortOrder', 'first');
  refreshHbcPublicDirectory();
}

/** HBC GUIDE
 * RUN THIS to refresh both public documents. The steps below read All Orders, apply payment and privacy rules, build the two lists, and update the existing document IDs. A lock prevents overlapping runs.
 */
function refreshHbcPublicDirectory() {
  console.log('HBC directory version: ' + DIRECTORY_CONFIG.scriptVersion);
  const refreshLock = LockService.getScriptLock();
  if (!refreshLock.tryLock(30000)) {
    console.log('Directory refresh skipped because another refresh is still running.');
    return;
  }
  try {
    const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    // Step 1: Read order data and decide which membership years are eligible.
    const context = HBCM_context_(spreadsheet);
    // Step 2: Read membership forms and keep the newest row per email.
    const forms = HBCM_read_(requiredSheet_(spreadsheet, DIRECTORY_CONFIG.formSheet));
    const latestForms = HBCM_latestForms_(forms);
    // Step 3: Build the eligible public profiles and commission specialties.
    const { rosterRecords, commissions } = buildPublicMemberLists_(
      context, latestForms, readExistingDirectory_()
    );
    const titles = annualReportTitles_(context);
    // Step 4: Update the existing roster document and keep its public URL.
    const rosterDoc = getOrCreateDocument_(spreadsheet, 'hbcRosterDocumentId', titles.roster);
    renameDocument_(rosterDoc, titles.roster);
    makeLinkViewOnly_(rosterDoc);
    refreshDocumentWithRetry_(rosterDoc, 'membership roster', document =>
      writeRosterDocument_(document, rosterRecords, titles.period)
    );
    // Step 5: Update the existing commissions and teaching document.
    const commissionsDoc = getOrCreateDocument_(spreadsheet, 'hbcCommissionsDocumentId', titles.commissions);
    renameDocument_(commissionsDoc, titles.commissions);
    makeLinkViewOnly_(commissionsDoc);
    refreshDocumentWithRetry_(commissionsDoc, 'commissions and teaching directory', document =>
      writeCommissionsDocument_(document, commissions, titles.commissions)
    );
    console.log('Active membership years: ' + context.activeYears.join(', '));
    console.log('Roster: ' + rosterDoc.getUrl());
    console.log('Commissions and teaching: ' + commissionsDoc.getUrl());
  } finally {
    refreshLock.releaseLock();
  }
}

/** HBC GUIDE
 * Show the saved roster and commissions document links without creating replacement documents.
 */
function showHbcDirectoryLinks() {
  const properties = PropertiesService.getScriptProperties();
  const rosterId = properties.getProperty('hbcRosterDocumentId');
  const commissionsId = properties.getProperty('hbcCommissionsDocumentId');
  if (!rosterId || !commissionsId) {
    SpreadsheetApp.getUi().alert('Run “Refresh all Google Docs” once first.');
    return;
  }
  SpreadsheetApp.getUi().alert(
    'Membership roster\nhttps://docs.google.com/document/d/' + rosterId + '/edit\n\n' +
    'Commissions and teaching directory\n' +
    'https://docs.google.com/document/d/' + commissionsId + '/edit'
  );
}
