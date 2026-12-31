-- Order of Operations, Negative Numbers: -2^2 is -4, but (-2)^2 is 4 (the owner's wish, December 30, 2026).
-- The topic's new part, its search rules and its place on tests are private and went in directly.
--
-- Undo: put code, lesson and rules back from private.before_minus_power_20261231, and its versions in
-- place of those in trick_versions. The table can go after January 31, 2027.

update public.trick_pages as page set lesson =
  jsonb_set(jsonb_set(jsonb_set(jsonb_set(page.lesson,
    '{sections,2,steps,0,do}',
    '"Do exponents first, then $×$ and $÷$. The same signs give $+$, and different signs give $−$."'),
    '{sections,2,examples}', page.lesson #> '{sections,2,examples}' || $j$[
      {"when": "No parentheses: only the 2 is squared", "problem": "$-2^2$", "answer": "$−4$",
       "steps": [{"math": ["$2^{2} = 4$"]}, {"math": ["Put the minus in front: $−4$"]}]},
      {"when": "Parentheses: the minus is squared too", "problem": "$(-2)^2$", "answer": "$4$",
       "steps": [{"math": ["$(−2) × (−2) = 4$"]}, {"math": ["None here"]}]}]$j$::jsonb),
    '{sections,2,find}', page.lesson #> '{sections,2,find}' || '["negative squared", "squaring a negative"]'::jsonb),
    '{sections,2,tip}', '"$-2^2$ means $−(2 × 2)$. The exponent belongs only to what is right before it."')
from public.mathgen_models as trick where trick.id = page.model_id and trick.name = 'order_of_operations';
