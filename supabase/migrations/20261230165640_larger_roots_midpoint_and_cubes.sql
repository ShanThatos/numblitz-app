-- Three wishes of the owner, December 30, 2026:
-- 1. Cube roots that are too large to memorize move from Cubes & Higher Powers to Large Square Roots, now "Larger Roots".
-- 2. "Around a Middle Number" of Difference of Squares is its own topic, "Midpoint Trick", in the drawer for multiplying.
-- 3. Sum & Difference of Cubes is its own topic. UIL high school number sense tests ask for these formulas in the forms
--    on its page: one cube minus the next, a sum of cubes divided by the sum, and x^3 + y^3 from x + y and xy.
-- The problems, search rules and places on tests are secret and were changed directly.
-- To undo: hide midpoint_trick and sum_difference_of_cubes, and put back what the tables private.before_cubes_... have.
-- Drop those tables after January 31, 2027.

-- `page` is an older form that nothing reads.
insert into public.trick_pages (model_id, family, "order", title, example, page, timed, section, short, in_elementary, for_members, typing, lesson)
select trick.id, new.family, new.place, new.title, new.example, '{"idea": "", "sections": []}', true, new.section, null, false, new.for_members, '{}', '{}'
from public.mathgen_models as trick, (values
  ('midpoint_trick', 'multiplying', 16, 'Midpoint Trick', '47 × 53', 'Special Pairs', false),
  ('sum_difference_of_cubes', 'squares', 8, 'Sum & Difference of Cubes', '13^3 + 7^3', 'Sums and Differences', true)
) as new (name, family, place, title, example, section, for_members)
where trick.name = new.name;

update public.trick_pages as page set "order" = page."order" + 1
from public.mathgen_models as trick
where page.model_id = trick.id and page.family = 'multiplying' and page."order" >= 16 and trick.name <> 'midpoint_trick';

update public.trick_pages as page set section = 'Sums and Differences'
where page.family = 'squares' and page.section = 'Adding and Subtracting Squares';

update public.trick_pages as page set title = 'Larger Roots'
from public.mathgen_models as trick where page.model_id = trick.id and trick.name = 'large_square_roots';

update public.trick_families set about = 'Squaring, cubes, square and cube roots' where name = 'squares';

update public.trick_pages as page set lesson = new.lesson::jsonb
from public.mathgen_models as trick, (values
('cubes_higher_powers', $lesson${"idea":"A cube uses a number three times: $7 × 7 × 7$. A cube root goes back.","sections":[{"steps":[{"do":"Forgot one? Square the number first.","math":["$7^{2} = 49$"]},{"do":"Multiply by the number once more.","math":["$49 × 7 = 343$"]}],"examples":[{"when":"A 2-digit number","problem":"$12^{3}$","answer":"$1728$","steps":[{"math":["$12^{2} = 144$"]},{"math":["$144 × 12 = 1728$"]}]},{"when":"A larger number","problem":"$18^{3}$","answer":"$5832$","steps":[{"math":["$18^{2} = 324$"]},{"math":["$324 × 18 = 5832$"]}]}],"formula":["$a^{3} = a × a × a$"],"chart":"cubes","learn":[{"title":"Memorize These","text":["Memorize the cubes up to $12^{3} = 1728$ and the powers of 2 up to $2^{10} = 1024$. They are in the table below. They come up often, and cube roots need them too."]}],"problem":"$7^{3}$","answer":"$343$","tip":"Each power of 2 is double the one before: $2^{11} = 1024 × 2 = 2048$. A cube root goes back: the cube root of 343 is 7, because $7^{3} = 343$. For larger ones, see the page Larger Roots."}],"find":["perfect cubes","powers of 2","powers of 3","powers","small cube roots"]}$lesson$),
('large_square_roots', $lesson${"idea":"Some roots are too large to memorize. The last digit and the nearest tens lead you to the answer.","sections":[{"label":"Square Roots","steps":[{"do":"Square the tens. Which two is it between?","math":["$70^{2} = 4900$","$80^{2} = 6400$"]},{"do":"Square the number in the middle. It ends in 5, so multiply what is before the 5 by the next number, and write 25. Is 5776 less or more?","math":["$7 × 8 = 56$, so $75^{2} = 5625$","$5776$ is more: $75$ to $80$"]},{"do":"Look at the last digit. Only one number between those two fits.","math":["$5776$ ends in $6$, so the root ends in $4$ or $6$","Between $75$ and $80$: $76$"]}],"examples":[{"when":"Less than the middle","problem":"$\\sqrt{2704}$","answer":"$52$","steps":[{"math":["$50^{2} = 2500$","$60^{2} = 3600$"]},{"math":["$5 × 6 = 30$, so $55^{2} = 3025$","$2704$ is less: $50$ to $55$"]},{"math":["$2704$ ends in $4$, so the root ends in $2$ or $8$","Between $50$ and $55$: $52$"]}]},{"when":"A root above 100","problem":"$\\sqrt{16129}$","answer":"$127$","steps":[{"math":["$120^{2} = 14400$","$130^{2} = 16900$"]},{"math":["$12 × 13 = 156$, so $125^{2} = 15625$","$16129$ is more: $125$ to $130$"]},{"math":["$16129$ ends in $9$, so the root ends in $3$ or $7$","Between $125$ and $130$: $127$"]}]},{"when":"It ends in 5: skip the middle","problem":"$\\sqrt{4225}$","answer":"$65$","steps":[{"math":["$60^{2} = 3600$","$70^{2} = 4900$"]},{"math":["$4225$ ends in $5$, so its root does too. Skip this step"]},{"math":["Between $60$ and $70$, and it ends in $5$: $65$"]}]}],"find":["perfect squares"],"useWhen":["The root is a whole number, and the question asks for it exactly"],"problem":"$\\sqrt{5776}$","answer":"$76$","table":{"title":"The Square Ends In","rows":[["$1$","$1$ or $9$"],["$4$","$2$ or $8$"],["$9$","$3$ or $7$"],["$6$","$4$ or $6$"],["$5$","$5$"],["$0$","$0$"]]},"why":["Two digits can have squares that end alike, such as 4 and 6. One is below 5 and the other above it, so the number in the middle tells them apart."]},{"label":"Cube Roots","steps":[{"do":"The last digit gives the last digit of the root. Look it up in the table.","math":["$4$ comes from $4$, because $4^{3} = 64$"]},{"do":"Cube the tens. Which two cubes is the number between?","math":["$20^{3} = 8000$","$30^{3} = 27000$"]},{"do":"Put both together.","math":["Between $20$ and $30$, and it ends in $4$"]}],"examples":[{"when":"3 and 7 trade places, like 2 and 8","problem":"What is the cube root of $50,653$?","answer":"$37$","steps":[{"math":["$3$ comes from $7$, because $7^{3} = 343$"]},{"math":["$30^{3} = 27000$","$40^{3} = 64000$"]},{"math":["Between $30$ and $40$, and it ends in $7$"]}]},{"when":"It ends in 5","problem":"What is the cube root of $91,125$?","answer":"$45$","steps":[{"math":["$5$ comes from $5$, because $5^{3} = 125$"]},{"math":["$40^{3} = 64000$","$50^{3} = 125000$"]},{"math":["Between $40$ and $50$, and it ends in $5$"]}]}],"find":["perfect cubes","large cube roots"],"useWhen":["The number is the cube of a whole number"],"problem":"What is the cube root of $13,824$?","answer":"$24$","table":{"title":"The Cube Ends In","rows":[["$1$","$1$"],["$2$","$8$"],["$3$","$7$"],["$4$","$4$"],["$5$","$5$"],["$6$","$6$"],["$7$","$3$"],["$8$","$2$"],["$9$","$9$"],["$0$","$0$"]]},"why":["Every last digit comes from only one digit, so there is nothing to compare. With square roots there are two."]}],"find":["large square roots","roots","square roots","cube roots"]}$lesson$),
('sum_difference_of_cubes', $lesson${"idea":"Memorize two formulas. Then you never need the cubes themselves.","sections":[{"label":"Difference of Cubes","steps":[{"do":"Subtract the two numbers.","math":["$15 − 5 = 10$"]},{"do":"Square both numbers, multiply them, and add all three.","math":["$15^{2} + 15 × 5 + 5^{2}$","$225 + 75 + 25 = 325$"]},{"do":"Multiply the two results.","math":["$10 × 325 = 3250$"]}],"examples":[{"when":"The numbers are 2 apart","problem":"$13^{3} − 11^{3}$","answer":"$866$","steps":[{"math":["$13 − 11 = 2$"]},{"math":["$169 + 143 + 121 = 433$"]},{"math":["$2 × 433 = 866$"]}]},{"when":"Divided by the difference: skip the last step","problem":"$(7^{3} − 5^{3}) ÷ (7 − 5)$","answer":"$109$","steps":[{"math":["You divide by $7 − 5$, so that part is gone"]},{"math":["$49 + 35 + 25 = 109$"]},{"math":["Nothing left to multiply"]}]}],"formula":["$a^3 - b^3 = (a - b)(a^2 + ab + b^2)$"],"useWhen":["The difference of the numbers is easy to multiply by, such as 2, 5 or 10"],"problem":"$15^{3} − 5^{3}$","answer":"$3250$","tip":"The sign between the cubes comes first. The next sign is the other one, and the last is always plus.","why":["Multiply $(a - b)(a^2 + ab + b^2)$ out: $a^2b$ and $ab^2$ come once with plus and once with minus. Only $a^3 - b^3$ is left."]},{"label":"Sum of Cubes","steps":[{"do":"Add the two numbers.","math":["$13 + 7 = 20$"]},{"do":"Square both numbers. Add the squares, and subtract the product.","math":["$13^{2} − 13 × 7 + 7^{2}$","$169 − 91 + 49 = 127$"]},{"do":"Multiply the two results.","math":["$20 × 127 = 2540$"]}],"examples":[{"when":"The sum is 30","problem":"$16^{3} + 14^{3}$","answer":"$6840$","steps":[{"math":["$16 + 14 = 30$"]},{"math":["$256 − 224 + 196 = 228$"]},{"math":["$30 × 228 = 6840$"]}]},{"when":"Divided by the sum: skip the last step","problem":"$(3^{3} + 11^{3}) ÷ (3 + 11)$","answer":"$97$","steps":[{"math":["You divide by $3 + 11$, so that part is gone"]},{"math":["$9 − 33 + 121 = 97$"]},{"math":["Nothing left to multiply"]}]}],"formula":["$a^3 + b^3 = (a + b)(a^2 - ab + b^2)$"],"useWhen":["The sum of the numbers is easy to multiply by, such as 10 or 20"],"problem":"$13^{3} + 7^{3}$","answer":"$2540$","tip":"It is the other formula with both signs swapped: plus first, then minus.","why":["Multiply $(a + b)(a^2 - ab + b^2)$ out: $a^2b$ and $ab^2$ come once with plus and once with minus. Only $a^3 + b^3$ is left."]},{"label":"$1$ Apart","steps":[{"do":"Multiply the two numbers.","math":["$13 × 12 = 156$"]},{"do":"Multiply by 3, and add 1.","math":["$156 × 3 + 1 = 469$"]}],"examples":[{"when":"Small ones","problem":"$8^{3} − 7^{3}$","answer":"$169$","steps":[{"math":["$8 × 7 = 56$"]},{"math":["$56 × 3 + 1 = 169$"]}]},{"when":"Easy tens","problem":"$21^{3} − 20^{3}$","answer":"$1261$","steps":[{"math":["$21 × 20 = 420$"]},{"math":["$420 × 3 + 1 = 1261$"]}]}],"find":["neighbor cubes","consecutive cubes"],"formula":["$a^3 - b^3 = 3ab + 1$ if $a - b = 1$"],"problem":"$13^{3} − 12^{3}$","answer":"$469$","why":["In the formula for a difference of cubes, $a - b$ is 1. So only $a^2 + ab + b^2$ is left.","$a^2 + b^2 = (a - b)^2 + 2ab = 1 + 2ab$, so together it is $3ab + 1$."]},{"label":"From $x + y$ and $xy$","steps":[{"do":"Square the sum or the difference that you know.","math":["$7^{2} = 49$"]},{"do":"From a sum, subtract 3 times the product $xy$. To a difference, add it.","math":["$3 × 5 = 15$","$49 − 15 = 34$"]},{"do":"Multiply by the sum or the difference.","math":["$7 × 34 = 238$"]}],"examples":[{"when":"You know the difference: add instead","problem":"If $x - y = 4$ and $xy = 3$, what is $x^3 - y^3$?","answer":"$100$","steps":[{"math":["$4^{2} = 16$"]},{"math":["$3 × 3 = 9$","$16 + 9 = 25$"]},{"math":["$4 × 25 = 100$"]}]},{"when":"A larger sum","problem":"If $x + y = 10$ and $xy = 8$, what is $x^3 + y^3$?","answer":"$760$","steps":[{"math":["$10^{2} = 100$"]},{"math":["$3 × 8 = 24$","$100 − 24 = 76$"]},{"math":["$10 × 76 = 760$"]}]}],"find":["x cubed plus y cubed","x cubed minus y cubed","sum and product"],"formula":["$x^3 + y^3 = (x + y)\\left((x + y)^2 - 3xy\\right)$","$x^3 - y^3 = (x - y)\\left((x - y)^2 + 3xy\\right)$"],"useWhen":["They give you the sum or the difference, and the product. You never need $x$ or $y$ itself"],"problem":"If $x + y = 7$ and $xy = 5$, what is $x^3 + y^3$?","answer":"$238$","why":["$(x + y)^2 = x^2 + 2xy + y^2$. The formula for $x^3 + y^3$ needs $x^2 - xy + y^2$, which is $3xy$ less.","$(x - y)^2 = x^2 - 2xy + y^2$. The formula for $x^3 - y^3$ needs $x^2 + xy + y^2$, which is $3xy$ more."]}],"find":["sum of cubes","difference of cubes","adding cubes","subtracting cubes","factoring cubes"]}$lesson$),
('midpoint_trick', $lesson${"idea":"Two numbers with an easy number halfway between them: turn their product into two squares.","sections":[{"steps":[{"do":"Find the midpoint. Can’t see it? Add both numbers, and take half.","math":["$47 + 53 = 100$","$100 ÷ 2 = 50$"]},{"do":"Find how far both numbers are from it.","math":["$53 − 50 = 3$"]},{"do":"Square both, and subtract.","math":["$50^{2} − 3^{2} = 2500 − 9 = 2491$"]}],"examples":[{"when":"The bigger number comes first","problem":"$89 × 71$","answer":"$6319$","steps":[{"math":["$89 + 71 = 160$","$160 ÷ 2 = 80$"]},{"math":["$89 − 80 = 9$"]},{"math":["$80^{2} − 9^{2} = 6400 − 81 = 6319$"]}]},{"when":"You memorized the square of the midpoint","problem":"$19 × 23$","answer":"$437$","steps":[{"math":["$19 + 23 = 42$","$42 ÷ 2 = 21$"]},{"math":["$23 − 21 = 2$"]},{"math":["$21^{2} − 2^{2} = 441 − 4 = 437$"]}]},{"when":"The small square is added back: only the big one is left","problem":"$17 × 21 + 4$","answer":"$361$","steps":[{"math":["$17 + 21 = 38$","$38 ÷ 2 = 19$"]},{"math":["$21 − 19 = 2$"]},{"math":["$19^{2} − 2^{2} + 4 = 19^{2} = 361$"]}]}],"formula":["$(a − b)(a + b) = a^{2} − b^{2}$"],"letters":["$a$ $=$ the midpoint, the number halfway between them","$b$ $=$ how far both are from it"],"useWhen":["The square of the midpoint is easy, such as $50^{2}$, $25^{2}$ or $21^{2}$"],"problem":"$47 × 53$","answer":"$2491$","tip":"Is one number even and the other odd? Then the midpoint isn’t a whole number, so use another way.","why":["$47 × 53 = (50 − 3) × (50 + 3) = 50^{2} − 3^{2}$"]}],"find":["around a middle number","sum times difference","numbers equally far from the middle","47 × 53","difference of squares"]}$lesson$)
) as new (name, lesson)
where trick.name = new.name and page.model_id = trick.id;

-- The tab "Around a Middle Number" was the second one.
update public.trick_pages as page set lesson = jsonb_set(page.lesson #- '{sections,1}', '{idea}', '"Turn two squares into one product."')
from public.mathgen_models as trick where page.model_id = trick.id and trick.name = 'difference_of_squares';
update public.trick_pages as page set lesson = replace(page.lesson::text, 'The page Large Square Roots', 'The page Larger Roots')::jsonb
from public.mathgen_models as trick where page.model_id = trick.id and trick.name = 'squares';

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

update public.mathgen_models m set display_name = v.t || E'\n' || v.s, display_image_equation = v.e, display_image = 'data:image/png;base64,' || replace(v.i, E'\n', '')
from (values
('midpoint_trick', 'Midpoint Trick', 'Two Squares', '47 \times 53',
'iVBORw0KGgoAAAANSUhEUgAAAJ0AAABEBAMAAABpOSoCAAAAJFBMVEUAAAAA
AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACmWAJHAAAADHRSTlMA
/HFOsCyP0gAAAACxq9RFAAADhElEQVR42u2WwYscRRTGf901vdGQrFO7EwdX
g70klywk9mj0YBBn2MWDytJjkIAQMkHIKYdsDsm/4Z8w6FGQAcMeZXMQRAQH
LwaEtcOiGHaTnY0kM+7MdHuo7p6q7mGSgzf7Xbrq9euvv/fVq1cFhRVWWGGF
/bdmLQBYJ54v+iIAwlWzN095sV+kEY0HfaC5ff3o6dU3DmTl0Uy8QenM0ivH
x4MBwNUf+gfvbStWSYCYtx4BtSCe2w9n4i33AHi9Cyw/PbZ4of1SYPJ7weoD
Lw4S/Kcz8Zr3AOzfARG99usfPzvhEwA7CagbD3h1tn5bAOIhQChcGDH0dX5i
H6sPyL+49hZL1d3t2XhyAM6FewC1/Z0+pTnKgb66FbkAIH0lz41nrO9y/VM/
GcoKIGUZoBQ7W9/vAjDXAXB6wTMr5uup3lg/sakAnEh5rU4aIbx06E6F8IjA
AU/DK4XqGY4AeHd9Eh7uJKNLT6bi3bl4EkLzb1fdOaWfolTVXgkZBzrS1fUz
QUtSKa/4OZuGXuuhNhmXH6vBJ7YpquPrUSiJFJ4dGpHuR/rsfuQBOEsnjaDz
x+6uTmZ11vV0W2j52tI3vqwtAjQXjHpZkx80ZFpV56X+1qmi41kVUxshvYx6
sCxdaMQ6lxqy4mv1kk03MvHG7g58bJnq2QFsHSqCoovoanifGXrRu5ypiF9C
z9maN1zl44DDlwD8s7+2cuAa6Wr52rKVLbHaoqleKoSc1Esl5ZdJ11HNwySY
oZcml2yeEeNWgpdJd4Vy9sNxWUzb0EPoJWOfb+N+4Gw+MKWhm0ushzu9Q6Tu
rmr1JYhYA8SPzlr4nXqTs3P3379ranLlJxXmbWlbJN16sVXUNq3mdXcz5deU
iwBS1uGdVeWRfsxPAkQ9MW/tab8x6AXUDYLd5CBzEb/hBpCV40hSL3OykqPX
yu6PmnxZ8fMoqc5cU7Vj58/1PD2nDcP6Y30ZiNThk/6kp46iPN5hTr3gQ4A7
VzSCHXsXEIgONvhAnWg6np/1nXPaAMM//9bW11L1N4IIpw10uGzgrWCrWg9y
9I6qwTfhhODhuA7cwIWhPwKOwBeGvmm9NJXUmXsSwCXtrtSsvi0aqmhK8qZn
b8gTuvq14NpYHH61B1hly7gKibPd3GYA53obxN7kLhOPpzSNjdbzXNjs29XP
kzZ+eqN6yy9uvIUVVlhh/yf7F3SU1WgFPiGTAAAAAElFTkSuQmCC'),
('sum_difference_of_cubes', 'Sum & Difference of Cubes', 'Two Formulas', '13^3 + 7^3',
'iVBORw0KGgoAAAANSUhEUgAAAKoAAABEBAMAAADjFrNDAAAAJFBMVEUAAAAA
AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACmWAJHAAAADHRSTlMA
/HbRMEyMsAAAAAD7sN1vAAADQ0lEQVR42u2XzWsTURTFfzOZpIIU81ptsaCM
0SIuhMSKG4tMLSj4gcGKLkSpWLsTWj/+CVf+BxakCIIQRJdKinalaNwJljr4
tVBLZ2OFJJ1x8V6aZGbSydCCm5zNzJvcnDnvvnvuewMddNDBOjh/IV68kclH
B13rFT2xSHNDYioqqKuHVHRUA0buMCIsAL110KmrlM3ZGKzOAnM4Eazph2Dp
MVjteXS+R7G6QDVGWlmt3a7DamtQTLTPWh3fjUaljUixPV5tqeVd0zpYr9JB
qz6TM5Hl11QlFUoAmhqefLuksnNzBs7NyMGePz+jWKdnJvGcahHXBuPg198N
iR4TvbV39w9eFCIPoOdEtFdyQiELCdFfXy3jdvfLtcQ8PfDpcZZ5gMSf8S/R
5VS7yYJ3cWCirlSIIzWtI31ASgj1zoC3jHH/eirI/yfULIGqGH1XCzIraaiC
CYCbf+QjcZ83j5NAJjM5acoFWuV1o4Sa1mnRA4aoadzjz6y+wzdWmcyZ6trb
0gWa8gqYpCMM5cpO9MMGC7DcMNYCMszB6J4Colg16aWBndD1IQ8OVgjrtxtZ
0MBBZ1bS+8zus6l86qShjA1piiFRlXtABb2gOoyf1Y9VB8AzigBWiWKqZV4t
NPDYCuka/fq4ehlIpUpguy1ZHYahkrdIFrR2SJOF+8BqNU2C02GVBTAmO5Uu
hnJ9gaa0I2zJZHmNiiFxV5pBlV2X9leFXEq9T/4C8Mpnd77yEyS2rIT0rY8r
AJ+PHbWfEa51TIj+1k0lVKvI+h4E8/pk+fDAXD5Oq9aVv4MWacwridbngDCt
mghuYaGO9Uzbv8675MXJSH0L9Z9Mpy3WqmkHAt1ldVNe61Vrm/FKW6xk7UC+
daG0bpXD+tZj2MmWrG6wbzZbeVHmddtiYBbBQ4Nf0/4JgGKc00WSRARr6ucT
K0z6uqeLsFprnidkAYsY56tjeES6QDbAGCehdKRWXW7FRVU/m8TqoRUgaZPf
BFbjOOwDcM29wDD6TJxGEF5ZovsNLIk+oGfhlnWixJWNfaYoF2SMKosAL6Yf
AMn7cQ7u7bzmeq73EHH6a0pYG/0EC+3atFevG0VcVu9y55O5gw466OD/4R9S
fLl9psjI/wAAAABJRU5ErkJggg==')
) v (n, t, s, e, i) where m.name = v.n;
update public.mathgen_models set display_name = 'Difference of Squares' where name = 'difference_of_squares';
update public.mathgen_models set display_name = E'Larger Roots\nSquare and Cube Roots' where name = 'large_square_roots';

update public.mathgen_models m set explanation = pg_temp.old_form(p.lesson)::text
from public.trick_pages p where p.model_id = m.id
  and m.name in ('cubes_higher_powers', 'large_square_roots', 'difference_of_squares', 'sum_difference_of_cubes', 'midpoint_trick');

-- Questions of prepared competitions link to the page that teaches them now. Nothing else in them changes.
update public.contests set questions = (
  select jsonb_agg(case
    when q->'made'->>'by' in ('products_around_middle_number', 'difference_of_squares_close') then q || '{"name": "midpoint_trick"}'
    when q->'made'->>'by' = 'test_neighbor_cubes' then q || '{"name": "sum_difference_of_cubes"}'
    when q->'made'->>'by' = 'large_square_roots' then q || jsonb_build_object('made', (q->'made') || '{"by": "large_square_roots_usual"}')
    when q->'made'->>'by' = 'cubes_higher_powers_roots' and (q->'made'->'numbers'->>'n')::numeric > 1728
      then q || jsonb_build_object('name', 'large_square_roots', 'made', (q->'made') || '{"by": "large_cube_roots"}')
    else q end order by place)
  from jsonb_array_elements(questions) with ordinality as list (q, place)
)
where opens_at > now() and questions @> any (array[
  '[{"made": {"by": "products_around_middle_number"}}]', '[{"made": {"by": "difference_of_squares_close"}}]',
  '[{"made": {"by": "test_neighbor_cubes"}}]', '[{"made": {"by": "large_square_roots"}}]',
  '[{"made": {"by": "cubes_higher_powers_roots"}}]']::jsonb[]);

update public.mathgen_models set hidden = false where name in ('midpoint_trick', 'sum_difference_of_cubes');
