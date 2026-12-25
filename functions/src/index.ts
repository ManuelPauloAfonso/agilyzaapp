import './timezone';

import { setGlobalOptions } from 'firebase-functions/v2';

import { REGION } from './config';

setGlobalOptions({ region: REGION, maxInstances: 10 });

export { onAnnouncementCreated } from './announcements';
export { requestEmailChange, sendPasswordResetEmail, sendVerificationEmail } from './auth-emails';
export { onBookingWritten } from './booking-emails';
export { lookupCompany } from './company';
export {
  findCompatibleStudents,
  inviteStudent,
  onRoomDeleted,
  onUserDeleted,
  setRoomInterest,
} from './match';
export { onBookingContact, userProfile } from './profiles';
export { onMessageCreated } from './push';
export {
  addResident,
  answerResidency,
  compareRoommates,
  onResidenceDeleted,
  onRoommateDeleted,
  onRoommateProfileWritten,
  onStudentProfileWritten,
  removeResident,
  searchStudents,
} from './roommates';
export { onAvatarChanged, onRoomPhotosChanged } from './storage-cleanup';
export { sendUnreadDigest } from './unread-digest';
export { scheduleVisit } from './visits';
