-- One topic for 99, 199, 299 and so on to 999, beside the other numbers near 100 instead of among
-- the keys of "Multiplying by X" (the owner's wish, December 30, 2026). Its address and scores stay.
-- Its problems and search rules are private, so they aren't here.
update public.trick_pages p set "order" = p."order" + 1
where p.family = 'multiplying' and p.section = 'Near 100';

update public.trick_pages p
set title = 'Multiplying by Numbers Ending in 99', short = 'Ending in 99', section = 'Near 100', example = '23 × 199',
  "order" = (select min("order") - 1 from public.trick_pages where family = 'multiplying' and section = 'Near 100')
from public.mathgen_models m where m.id = p.model_id and m.name = 'multiplying_by_99';

update public.mathgen_models set display_name = E'Multiplying by\nNumbers Ending in 99' where name = 'multiplying_by_99';

update public.trick_pages as page set lesson = new.lesson::jsonb
from public.mathgen_models as trick, (values
('multiplying_by_99', $lesson${"idea":"Numbers such as 99, 199, 299 and 999 are 1 less than a round number. Multiply by the round number, then subtract the other number once.","sections":[{"steps":[{"do":"Multiply by the round number, which is 1 more.","math":["$23 × 200 = 4600$"]},{"do":"That is one 23 too many. Subtract it.","math":["$4600 − 23 = 4577$"]}],"examples":[{"when":"By 99","problem":"$46 × 99$","answer":"$4554$","steps":[{"math":["$46 × 100 = 4600$"]},{"math":["$4600 − 46 = 4554$"]}]},{"when":"By 299","problem":"$299 × 34$","answer":"$10166$","steps":[{"math":["$34 × 3 = 102$","$34 × 300 = 10200$"]},{"math":["$10200 − 34 = 10166$"]}]},{"when":"By 999","problem":"$999 × 27$","answer":"$26973$","steps":[{"math":["$27 × 1000 = 27000$"]},{"math":["$27000 − 27 = 26973$"]}]},{"when":"By 98: two too many","problem":"$35 × 98$","answer":"$3430$","steps":[{"math":["$35 × 100 = 3500$"]},{"math":["$35 × 2 = 70$","$3500 − 70 = 3430$"]}]}],"formula":["$n \\times 99 = n \\times 100 - n$","$n \\times 299 = n \\times 300 - n$"],"problem":"$23 × 199$","answer":"$4577$","tip":"For a 2-digit number times 99, there is a faster way: $46 − 1 = 45$ and $100 − 46 = 54$ make 4554. Write the second part as 2 digits. For two numbers near 100, as in $97 × 99$, see Near 100: Both Smaller.","why":["199 is $200 − 1$, so 199 times a number is 200 times the number, minus the number once."]}],"find":["times 99","times 199","times 299","times 399","times 499","times 599","times 699","times 799","times 899","times 999","multiplying by 99","one less than 100"]}$lesson$)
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
from public.trick_pages p where p.model_id = m.id and m.name = 'multiplying_by_99';
