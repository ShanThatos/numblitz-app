-- Four has to divide the other number (the owner's wish, December 30, 2026), so no example has decimals.
-- That is also in the trick's code, search rules and places on tests, which never stand here.
update public.trick_pages as page set lesson = new.lesson::jsonb
from public.mathgen_models as trick, (values
('multiplying_by_75', $lesson${"idea":"Multiplying by 75 is the same as dividing by 4 and multiplying by 300.","sections":[{"steps":[{"do":"Divide by 4.","math":["$36 ÷ 4 = 9$"]},{"do":"Multiply by 3.","math":["$9 × 3 = 27$"]},{"do":"Multiply by 100.","math":["$27 × 100 = 2700$"]}],"examples":[{"when":"A bigger multiple of 4","problem":"$75 × 124$","answer":"$9300$","steps":[{"math":["$124 ÷ 4 = 31$"]},{"math":["$31 × 3 = 93$"]},{"math":["$93 × 100 = 9300$"]}]},{"when":"Carry when you multiply by 3","problem":"$196 × 75$","answer":"$14700$","steps":[{"math":["$196 ÷ 4 = 49$"]},{"math":["$49 × 3 = 147$"]},{"math":["$147 × 100 = 14700$"]}]}],"formula":["$a × 75 = \\dfrac{a}{4} × 300$"],"problem":"$36 × 75$","answer":"$2700$","tip":"Use this when 4 divides the number. If it doesn’t, use FOIL or Double & Half.","why":["75 is a quarter of 300, and it is $\\frac{3}{4}$ of 100. So divide by 4, multiply by 3, and multiply by 100."]}],"find":["times 75"]}$lesson$)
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
from public.trick_pages p where p.model_id = m.id and m.name = 'multiplying_by_75';
