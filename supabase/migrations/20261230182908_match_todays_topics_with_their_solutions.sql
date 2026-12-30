-- Six topics that were new or changed on December 30, 2026 now show the same steps and words as their solutions,
-- after fresh readers compared them. New examples: borrowing twice when dividing by 111, a missing factor of 10101,
-- 276 × 99, and a midpoint whose square you don't know. The source is content/lessons (times.txt and squares.txt).
-- To undo: put back `lesson` from private.before_topic_check_20261230_pages (by model_id).
-- The solutions and places on tests are secret and were changed directly: private.before_topic_check_20261230_models
-- and private.before_topic_check_20261230_versions have the old ones. Drop all three after January 31, 2027.

update public.trick_pages as page set lesson = (replace(replace(replace(page.lesson::text,
  $t$], "idea": "Write the last digit first. Then each new digit is a digit of the number minus the one you just wrote$t$,
  $t$], "idea": "Go from right to left. Copy the end of the number. Then get each new digit by subtracting a digit you already wrote, or two of them for 111$t$),
  $t$s you wrote.$t$,
  $t$s you wrote. Too small? Borrow 10 or 20.$t$),
  $t$11$"}, {"when": "A 2-digit answer"$t$,
  $t$11$"}, {"when": "Borrow twice", "steps": [{"math": ["Write $\\underline{7}$"], "soFar": "__[7]"}, {"math": ["$16 − 7 = 9$", "Write $\\underline{9}$"], "soFar": "_[9]7"}, {"math": ["$1 − 1 = 0$ after borrowing", "borrow $20$ now", "$20 − 9 − 7 = 4$", "Write $\\underline{4}$"], "soFar": "[4]97"}], "answer": "$497$", "problem": "$55167 ÷ 111$"}, {"when": "A 2-digit answer"$t$))::jsonb
from public.mathgen_models as trick where trick.id = page.model_id and trick.name = 'dividing_by_11';

update public.trick_pages as page set lesson = (replace(replace(replace(replace(replace(replace(page.lesson::text,
  $t$["$15^{2} + 15 × 5 + 5^{2}$", "$225 + 75 + 25$t$,
  $t$["$15^{2} + 5^{2} + 15 × 5$", "$225 + 25 + 75$t$),
  $t$": ["$169 + 143 + 121$t$,
  $t$": ["$169 + 121 + 143$t$),
  $t$h": ["$49 + 35 + 25$t$,
  $t$h": ["$49 + 25 + 35$t$),
  $t$: ["$13^{2} − 13 × 7 + 7^{2}$", "$169 − 91 + 49$t$,
  $t$: ["$13^{2} + 7^{2} − 13 × 7$", "$169 + 49 − 91$t$),
  $t$th": ["$256 − 224 + 196$t$,
  $t$th": ["$256 + 196 − 224$t$),
  $t$math": ["$9 − 33 + 121$t$,
  $t$math": ["$9 + 121 − 33$t$))::jsonb
from public.mathgen_models as trick where trick.id = page.model_id and trick.name = 'sum_difference_of_cubes';

update public.trick_pages as page set lesson = (replace(replace(replace(replace(page.lesson::text,
  $t$": ["$999 = 1 × 999$"]}, {"math": ["$1 × 37 = $t$,
  $t$": ["$999 = 27 × 37$"]}, {"math": ["So the answer is $$t$),
  $t$tor repeat. Write 74 as$t$,
  $t$tor repeat. A shorter numerator gets a 0 in front: 74 is$t$),
  $t$verline{135}$"]}$t$,
  $t$verline{135}$, so write $135$"]}$t$),
  $t$erline{259}$$t$,
  $t$erline{259}$, so write $259$$t$))::jsonb
from public.mathgen_models as trick where trick.id = page.model_id and trick.name = 'dividing_by_27_37';

update public.trick_pages as page set lesson = (replace(replace(page.lesson::text,
  $t$: ["times 99$t$,
  $t$: ["times 99", "times 98$t$),
  $t$, {"when": "By 2$t$,
  $t$, {"when": "Three digits", "steps": [{"math": ["$276 × 100 = 27600$"]}, {"math": ["$27600 − 276 = 27324$"]}], "answer": "$27324$", "problem": "$276 × 99$"}, {"when": "By 2$t$))::jsonb
from public.mathgen_models as trick where trick.id = page.model_id and trick.name = 'multiplying_by_99';

update public.trick_pages as page set lesson = (replace(page.lesson::text,
  $t$× 13 × 37$"}$t$,
  $t$× 13 × 37$"}, {"when": "A factor is missing", "steps": [{"math": ["$39 = 3 × 13$"]}, {"math": ["$3$, $7$ and $13$ are there. Only $37$ is missing"]}], "answer": "$37$", "problem": "$10101 = 7 × 39 × k$. What is $k$?"}$t$))::jsonb
from public.mathgen_models as trick where trick.id = page.model_id and trick.name = 'multiplying_by_10101';

update public.trick_pages as page set lesson = (replace(page.lesson::text,
  $t$, {"when": "T$t$,
  $t$, {"when": "You don’t know the square of the midpoint? Go 1 down and 1 up", "steps": [{"math": ["$47 + 51 = 98$", "$98 ÷ 2 = 49$"]}, {"math": ["$51 − 49 = 2$"]}, {"math": ["$48 × 50 + 1 = 2401$, so $49^{2} = 2401$", "$2401 − 2^{2} = 2397$"]}], "answer": "$2397$", "problem": "$47 × 51$"}, {"when": "T$t$))::jsonb
from public.mathgen_models as trick where trick.id = page.model_id and trick.name = 'midpoint_trick';
