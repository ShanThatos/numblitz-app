-- Half of an odd number isn't whole, so 37 x 15 is 370 + 185 (the owner's wish, December 30, 2026).
-- Quizzes ask odd numbers too, up to 49. That is in the trick's code, which never stands here.
update public.trick_pages as page set lesson = new.lesson::jsonb
from public.mathgen_models as trick, (values
('multiplying_by_15', $lesson${"idea":"There are two quick ways to multiply by 15: one for even numbers and one for odd numbers.","sections":[{"label":"Even Numbers","steps":[{"do":"Divide by 2.","math":["$48 ÷ 2 = 24$"]},{"do":"Multiply by 3.","math":["$24 × 3 = 72$"]},{"do":"Multiply by 10.","math":["$72 × 10 = 720$"]}],"examples":[{"when":"Three digits","problem":"$162 × 15$","answer":"$2430$","steps":[{"math":["$162 ÷ 2 = 81$"]},{"math":["$81 × 3 = 243$"]},{"math":["$243 × 10 = 2430$"]}]},{"when":"Carry when you multiply by 3","problem":"$15 × 76$","answer":"$1140$","steps":[{"math":["$76 ÷ 2 = 38$"]},{"math":["$38 × 3 = 114$"]},{"math":["$114 × 10 = 1140$"]}]}],"formula":["$a × 15 = \\dfrac{a}{2} × 30$"],"problem":"$48 × 15$","answer":"$720$","why":["15 is half of 30, so half of the number times 30 gives the same answer."]},{"label":"Odd Numbers","steps":[{"do":"Multiply by 10.","math":["$37 × 10 = 370$"]},{"do":"Multiply by 5. That is half of what you just got.","math":["$37 × 5 = 185$"]},{"do":"Add.","math":["$370 + 185 = 555$"]}],"examples":[{"when":"A smaller number","problem":"$13 × 15$","answer":"$195$","steps":[{"math":["$13 × 10 = 130$"]},{"math":["$13 × 5 = 65$"]},{"math":["$130 + 65 = 195$"]}]},{"when":"Carry when you add","problem":"$15 × 39$","answer":"$585$","steps":[{"math":["$39 × 10 = 390$"]},{"math":["$39 × 5 = 195$"]},{"math":["$390 + 195 = 585$"]}]}],"formula":["$a × 15 = a × 10 + a × 5$"],"problem":"$37 × 15$","answer":"$555$","tip":"This works for even numbers too: $24 × 15 = 240 + 120 = 360$","why":["15 is $10 + 5$. An odd number has no whole half, so this way avoids decimals."]}],"find":["times 15"]}$lesson$)
) as new (name, lesson)
where trick.name = new.name and page.model_id = trick.id;

-- What app versions 1.0 and 1.1 show: an explanation made from the lesson, a name and a button.
create function pg_temp.inline(line text, more jsonb default '{}') returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object('insert', case when i % 2 = 1 then to_jsonb(x) else
    jsonb_build_object('formula', replace(replace(replace(replace(replace(x, '×', '\times '), '÷', '\div '), '−', '-'), '°', '^\circ '), 'π', '\pi ')) end) || more order by i), '[]')
  from unnest(string_to_array(replace(line, '**', ''), '$')) with ordinality z (x, i) where x <> '' $$;
create function pg_temp.lines(list jsonb, ending jsonb) returns jsonb language sql as $$
  select coalesce(jsonb_agg(op order by i, j), '[]') from jsonb_array_elements_text(list) with ordinality l (line, i),
    jsonb_array_elements(pg_temp.inline(line) || ending) with ordinality o (op, j) $$;
create function pg_temp.old_form(lesson jsonb) returns jsonb language plpgsql as $$
declare ops jsonb; s jsonb; x jsonb; nl jsonb := '[{"insert": "\n"}]'; bold jsonb := '{"attributes": {"bold": true}}';
  item jsonb := '[{"insert": "\n", "attributes": {"list": "ordered"}}]'; middle jsonb := '[{"insert": "\n", "attributes": {"align": "center"}}]';
begin
  ops := pg_temp.inline(lesson->>'idea') || nl || nl;
  for s in select * from jsonb_array_elements(lesson->'sections') loop
    if s ? 'label' then ops := ops || pg_temp.inline(s->>'label', bold) || nl; end if;
    ops := ops || pg_temp.lines(coalesce(s->'formula', '[]'), middle);
    for x in select * from jsonb_array_elements(coalesce(s->'learn', '[]')) loop
      ops := ops || pg_temp.inline(x->>'title', bold) || nl || pg_temp.lines(x->'text', nl) || pg_temp.lines(coalesce(x->'math', '[]'), middle) || pg_temp.lines(coalesce(x->'after', '[]'), nl);
    end loop;
    if jsonb_array_length(coalesce(s->'steps', '[]')) > 0 then
      ops := ops || pg_temp.inline('Example: ', bold) || pg_temp.inline(s->>'problem') || nl;
      for x in select * from jsonb_array_elements(s->'steps') loop
        ops := ops || pg_temp.lines(case when x ? 'do' then jsonb_build_array(x->'do') else '[]' end || coalesce(x->'math', '[]'), item);
      end loop;
      ops := ops || pg_temp.inline('Answer: ', bold) || pg_temp.inline(s->>'answer') || nl;
    end if;
    ops := ops || nl;
  end loop;
  return jsonb_build_object('ops', ops);
end $$;

update public.mathgen_models m set explanation = pg_temp.old_form(p.lesson)::text
from public.trick_pages p where p.model_id = m.id and m.name = 'multiplying_by_15';
