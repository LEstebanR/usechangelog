import { isDisposableEmail, isSpamDomainEmail } from "./disposable-email";
import { authUserExists } from "./users";

// Who may get a magic link (#124). Disposable addresses can't sign up, but an account that
// already exists keeps signing in with its address, except on the domains of the confirmed
// spam accounts. Only a disposable address reaches the database, so a database error never
// blocks anyone else.
export async function mayGetMagicLink(email: string) {
  if (!isDisposableEmail(email)) return true;
  if (isSpamDomainEmail(email)) return false;
  return authUserExists(email);
}
