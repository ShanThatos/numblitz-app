-- Small or round numbers don’t need the trick, and the pages say so. Only tips changed.
-- Source: content/lessons.

update public.trick_pages as page
set lesson = jsonb_set(page.lesson, array['sections', new.at, 'tip'], to_jsonb(new.tip))
from public.mathgen_models as trick, (values
('multiplying_fractions_same_number_numerator', '0', $tip$For small numbers, the regular way is just as quick: $5 × \frac{5}{3} = \frac{25}{3} = 8\frac{1}{3}$$tip$),
('squares', '0', $tip$Farther from a ten? 23 is 3 away from 20. Go 3 down and 3 up, multiply, and add $3^{2}$: $20 × 26 + 9 = 529$$tip$),
('adding_squares', '0', $tip$If you know both squares by heart, just add them: $5^{2} + 10^{2} = 25 + 100 = 125$$tip$),
('factorials', '1', $tip$If you know both factorials by heart, just add them: $5! + 3! = 120 + 6 = 126$$tip$),
('multiplying_by_25', '0', $tip$If the number ends in 0, multiply without it: $7 × 25 = 175$, so $70 × 25 = 1750$$tip$)
) as new (name, at, tip)
where trick.name = new.name and page.model_id = trick.id;
