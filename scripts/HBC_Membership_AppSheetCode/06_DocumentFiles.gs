/* HBC GUIDE: Document IDs and safe refreshes
 * Keep existing Google Doc IDs and retry temporary service failures on those same documents.
 * These file numbers organize the code. They do not run the steps automatically.
 */

/** HBC GUIDE
 * Reuse the saved Google Doc ID to preserve the website URL. If no ID is saved, try recovering an existing matching file before creating one.
 */
function getOrCreateDocument_(spreadsheet, propertyName, title) {
  const properties = PropertiesService.getScriptProperties();
  const existingId = properties.getProperty(propertyName);
  if (existingId) {
    // Never discard a stored document ID because of a temporary Google
    // service failure. That could select or create another same-named file and
    // break the public URL already used on the website.
    const existingFile = DriveApp.getFileById(existingId);
    if (existingFile.isTrashed()) existingFile.setTrashed(false);
    return openDocumentWithRetry_(existingId, title);
  }

  const titlePrefix = propertyName === 'hbcCommissionsDocumentId'
    ? 'hbc commissions'
    : 'hbc membership roster';
  // Recover an earlier public file before considering a new file. This keeps
  // its established URL if a previous script version moved it to Trash.
  const trashedCandidates = DriveApp.searchFiles(
    "trashed = true and mimeType = 'application/vnd.google-apps.document'"
  );
  let trashedMatch = null;
  while (trashedCandidates.hasNext()) {
    const candidate = trashedCandidates.next();
    if (normalized_(candidate.getName()).startsWith(titlePrefix) &&
        (!trashedMatch || candidate.getDateCreated() < trashedMatch.getDateCreated())) {
      trashedMatch = candidate;
    }
  }
  if (trashedMatch) {
    trashedMatch.setTrashed(false);
    properties.setProperty(propertyName, trashedMatch.getId());
    return openDocumentWithRetry_(trashedMatch.getId(), title);
  }

  const sourceParents = DriveApp.getFileById(spreadsheet.getId()).getParents();
  if (sourceParents.hasNext()) {
    const folder = sourceParents.next();
    const candidates = folder.getFilesByType(MimeType.GOOGLE_DOCS);
    let matchingFile = null;
    while (candidates.hasNext()) {
      const candidate = candidates.next();
      if (normalized_(candidate.getName()).startsWith(titlePrefix)) {
        // Prefer the oldest matching file because it is most likely the
        // long-standing public document whose URL has already been shared.
        if (!matchingFile || candidate.getDateCreated() < matchingFile.getDateCreated()) {
          matchingFile = candidate;
        }
      }
    }
    if (matchingFile) {
      properties.setProperty(propertyName, matchingFile.getId());
      return openDocumentWithRetry_(matchingFile.getId(), title);
    }
  }

  const document = DocumentApp.create(title);
  properties.setProperty(propertyName, document.getId());
  const parents = DriveApp.getFileById(spreadsheet.getId()).getParents();
  if (parents.hasNext()) DriveApp.getFileById(document.getId()).moveTo(parents.next());
  return document;
}

/** HBC GUIDE
 * Try opening the same document up to three times when Google Docs fails. Never replace a stored document ID because an open attempt failed.
 */
function openDocumentWithRetry_(documentId, description) {
  const maximumAttempts = 3;
  let lastError;

  for (let attempt = 1; attempt <= maximumAttempts; attempt++) {
    try {
      return DocumentApp.openById(documentId);
    } catch (error) {
      lastError = error;
      console.log(
        'Google Docs open attempt ' + attempt + ' of ' + maximumAttempts +
        ' failed for ' + description + ': ' + error.message
      );
      if (attempt < maximumAttempts) Utilities.sleep(attempt * 2000);
    }
  }

  throw lastError;
}

/** HBC GUIDE
 * Set the document's general link-sharing access to view only. This does not remove individual editors already assigned in Drive.
 */
function makeLinkViewOnly_(document) {
  const file = DriveApp.getFileById(document.getId());
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (error) {
    console.log('Could not change link sharing for ' + file.getName() + ': ' + error.message);
  }
}

/** HBC GUIDE
 * Update the title of the existing document while keeping its ID and URL.
 */
function renameDocument_(document, title) {
  DriveApp.getFileById(document.getId()).setName(title);
}

/** HBC GUIDE
 * Build document titles from the eligible membership years for this refresh.
 */
function annualReportTitles_(context) {
  const period = context.activeYears.join('–');
  return { period, roster: 'HBC Membership Roster ' + period,
    commissions: 'HBC Commissions and Teaching Directory for ' + period };
}

/** HBC GUIDE
 * On a temporary Docs service failure, reopen the same document ID and rebuild its contents, up to three attempts. Other errors are reported without retrying.
 */
function refreshDocumentWithRetry_(document, description, writeDocument) {
  const maximumAttempts = 3;
  const documentId = document.getId();

  for (let attempt = 1; attempt <= maximumAttempts; attempt++) {
    try {
      // A failed save can leave the previous handle unusable. Obtain a new
      // handle and rebuild the whole body, including fresh TOC bookmarks.
      if (attempt > 1) document = openDocumentWithRetry_(documentId, description);
      console.log('Writing ' + description + ' (' + documentId + '), attempt ' + attempt);
      writeDocument(document);
      return;
    } catch (error) {
      const message = String(error && error.message || error);
      console.log(
        'Google Docs write/save attempt ' + attempt + ' of ' + maximumAttempts +
        ' failed for ' + description + ' (' + documentId + '): ' + message
      );
      const temporaryServiceError = /service documents failed|internal error|server error|temporarily unavailable|try again later/i.test(message);
      // Do not retry syntax, permission, or formatting errors as service errors.
      if (!temporaryServiceError || attempt === maximumAttempts) throw error;
      Utilities.sleep(attempt * 2000);
    }
  }
}
