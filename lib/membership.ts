import { dateOf, monthDay } from "~/lib/dates";

import type { Membership } from "~/api/membership";

/** The date of the terms. Change it with every change of `app/terms.tsx`: we save who agreed to which. */
export const TERMS_VERSION = "2026-12-27";

export const membershipDay = (iso: string) => {
  const date = dateOf(iso);
  const year = date.getFullYear() !== new Date().getFullYear();
  return monthDay(date, { year }).replaceAll(" ", "\u00A0");
};

export const membershipNote = ({
  is_on: isOn,
  free_until: freeUntil,
  payment,
}: Membership) => {
  if (payment?.failed) return "The last payment didn’t go through";
  if (payment?.ends_at) return `Ends ${membershipDay(payment.ends_at)}`;
  if (payment) return `Renews ${membershipDay(payment.renews_at)}`;
  if (freeUntil) return `Free until ${membershipDay(freeUntil)}`;
  return isOn ? "Not a member yet" : "";
};
