import { DateTime } from "luxon";

import type { Membership } from "~/api/membership";

/** The date of the terms. Change it with every change of `app/terms.tsx`: we save who agreed to which. */
export const TERMS_VERSION = "2026-12-26";

/** "February 16", with the year if it isn't this one. */
export const membershipDay = (iso: string) => {
  const date = DateTime.fromISO(iso);
  return date.toFormat(
    date.hasSame(DateTime.now(), "year")
      ? "LLLL\u00A0d"
      : "LLLL\u00A0d,\u00A0yyyy",
  );
};

/** One line about the membership, or "" for someone who has nothing to see. */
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
