/**
 * @solid-helper/core — pure helpers for Solid pods.
 *
 * Organised by concern:
 *   - profile.js     Profile + preferences generators
 *   - type-index.js  Type index generate + parse + add/remove registration
 *   - acl.js         WAC ACL templates (owner, private, inbox, public folder)
 *   - discover.js    Find predicates on a WebID profile (handles compact/prefixed/expanded)
 */

export { generateProfile, generatePreferences } from './profile.js';
export {
  generateTypeIndex,
  parseRegistrations,
  findRegistrationsForClass,
  addRegistration,
  removeRegistration
} from './type-index.js';
export {
  generateOwnerAcl,
  generatePrivateAcl,
  generateInboxAcl,
  generatePublicFolderAcl
} from './acl.js';
export {
  findPublicTypeIndex,
  findPrivateTypeIndex,
  findStorage,
  findInbox,
  findPreferencesFile,
  findOidcIssuer
} from './discover.js';
