-- Only members, including those with free access, can make new tests to print (the owner's wish,
-- December 27, 2026). Everyone else can print the samples on /teachers, and tests they made before.
-- Release the website with those samples first.
-- To undo: update private.membership_switch set prints_locked = false;
update private.membership_switch set prints_locked = true;
