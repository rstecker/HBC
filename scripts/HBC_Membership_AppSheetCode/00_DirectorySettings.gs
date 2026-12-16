/* HBC GUIDE: Directory settings
 * The older commissions spreadsheet, form tab, publication defaults, board list, and roster category key.
 * These file numbers organize the code. They do not run the steps automatically.
 */

const DIRECTORY_CONFIG = {
  scriptVersion: '2026-11-09-payment-info-and-consent-v3',
  formSheet: 'Membership Information',
  existingDirectorySheet: 'Existing Commissions',
  existingDirectorySpreadsheetId: '1NT2yAY23CipwsKJkdNEwrPCfVJxealNZUURINj7jjio',
  membershipFormUrl: 'https://handbookbinders.org/membership-form',
  includeLegacyBlankConsent: false
};

// Board listing maintained here. The script does not fetch the website on each refresh.
const HBC_BOARD_MEMBERS = [
  ['President', 'Samantha Cairo-Toby', 'board@handbookbinders.org'],
  ['Vice President', 'Insiya Dhatt', 'vicepresident@handbookbinders.org'],
  ['Secretary', 'Laine Tammer', 'secretary@handbookbinders.org'],
  ['Treasurer', 'Sarah Cortes', 'board@handbookbinders.org'],
  ['Exhibitions', 'Beth Redmond', 'exhibitions@handbookbinders.org'],
  ['Membership', 'Michelle Sarjeant', 'membership@handbookbinders.org'],
  ['Workshops', 'Robin Brandes and Coleen Curry', 'workshops@handbookbinders.org'],
  ['Programs', 'Emily Patchin', 'programs@handbookbinders.org'],
  ['Newsletter Communications', 'Amanda Andonian', 'editor@handbookbinders.org'],
  ['Digital Projects', 'Rebecca Stecker', 'webmaster@handbookbinders.org']
];

const HBC_CONTACT_EMAILS = [
  'board@handbookbinders.org',
  'editor@handbookbinders.org',
  'exhibitions@handbookbinders.org',
  'membership@handbookbinders.org',
  'programs@handbookbinders.org',
  'secretary@handbookbinders.org',
  'vicepresident@handbookbinders.org',
  'webmaster@handbookbinders.org',
  'workshops@handbookbinders.org'
];

const HBC_ROSTER_CATEGORIES = [
  ['AB', 'Artists Books'], ['BB', 'Bookbinding'],
  ['BC', 'Book Conservation'], ['BS', 'Book Selling'],
  ['BX', 'Box Making'], ['C', 'Calligraphy'],
  ['CM', 'Collections Management'], ['CO', 'Collecting'],
  ['DB', 'Design Binding'], ['DP', 'Decorative Paper'],
  ['ES', 'Equipment Supplier'], ['L', 'Librarian'],
  ['MS', 'Materials and Supplies'], ['PC', 'Paper Conservation'],
  ['PM', 'Papermaking'], ['PhC', 'Photo Conservation'],
  ['PR', 'Printing'], ['RR', 'Restoration and Repair']
];
