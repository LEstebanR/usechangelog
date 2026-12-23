import { isDisposableEmailDomain } from "disposable-email-domains-js";

// Spam sign-ups (#124) came from throwaway inboxes. The package bundles the
// disposable-email-domains list, so the check needs no network call. Subdomains match too.

// The domains of the confirmed spam accounts: refused even for an account that already
// exists, so those accounts can't get back in. Deleting them is #126.
const spamDomains = new Set(["ripelane.com", "sharklasers.com"]);

// Add a domain here when one gets through before the list picks it up.
const extraDomains = new Set<string>(spamDomains);

export function emailDomain(email: string) {
  const at = email.lastIndexOf("@");
  if (at < 0) return "";
  return email.slice(at + 1).trim().toLowerCase().replace(/\.+$/, "");
}

function inSet(email: string, domains: Set<string>) {
  const parts = emailDomain(email).split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    if (domains.has(parts.slice(i).join("."))) return true;
  }
  return false;
}

export function isDisposableEmail(email: string) {
  const domain = emailDomain(email);
  if (!domain) return false;
  return inSet(email, extraDomains) || isDisposableEmailDomain(domain);
}

export function isSpamDomainEmail(email: string) {
  return inSet(email, spamDomains);
}
