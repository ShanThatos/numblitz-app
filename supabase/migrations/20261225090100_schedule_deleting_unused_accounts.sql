-- Every day at 10:15 UTC, at night in Texas.
-- To undo: select cron.unschedule('delete-unused-accounts');
select cron.schedule('delete-unused-accounts', '15 10 * * *', 'select private.delete_unused_accounts()');
