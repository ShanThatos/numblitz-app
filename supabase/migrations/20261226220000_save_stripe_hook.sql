-- Where Stripe sends its messages, and the secret it signs them with: {"id": "we_...", "secret": "..."}.
-- The Edge Function `membership` in numblitz-server makes and saves it, and takes only signed messages.
-- Only that function can read the table.
--
-- To undo: deploy the function of before, then drop the column.

alter table public.stripe_setup add column hook jsonb;
