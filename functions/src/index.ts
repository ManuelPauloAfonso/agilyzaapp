import { setGlobalOptions } from 'firebase-functions/v2';

import { REGION } from './config';

setGlobalOptions({ region: REGION, maxInstances: 10 });

export { requestEmailChange, sendPasswordResetEmail, sendVerificationEmail } from './auth-emails';
export { onBookingWritten } from './booking-emails';
export { sendUnreadDigest } from './unread-digest';
