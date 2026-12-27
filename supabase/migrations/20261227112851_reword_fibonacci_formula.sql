-- "Next number but one" is hard to follow for students in Texas.
update public.trick_pages page set lesson = replace(lesson::text, 'next number but one', 'number two places later')::jsonb
from public.mathgen_models trick where trick.id = page.model_id and trick.name = 'fibonacci_sums';
