import { isDisposableEmailDomain } from "disposable-email-domains-js";

// Spam sign-ups (#124) came from throwaway inboxes. The package bundles the
// disposable-email-domains list, so the check needs no network call. Add a domain here
// when one gets through before the list picks it up; subdomains match too.
const extraDomains = new Set(["ripelane.com", "sharklasers.com"]);

export function emailDomain(email: string) {
  const at = email.lastIndexOf("@");
  if (at < 0) return "";
  return email.slice(at + 1).trim().toLowerCase().replace(/\.+$/, "");
}

export function isDisposableEmail(email: string) {
  const domain = emailDomain(email);
  if (!domain) return false;
  const parts = domain.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    if (extraDomains.has(parts.slice(i).join("."))) return true;
  }
  return isDisposableEmailDomain(domain);
}
