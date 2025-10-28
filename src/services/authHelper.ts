import { auth, googleProvider } from '../lib/firebaseClient';
import { signInWithPopup } from 'firebase/auth';

export async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  await signInWithPopup(auth, googleProvider);
  return auth.currentUser;
}

export default { ensureSignedIn };