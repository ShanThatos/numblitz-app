-- Multiplying by 37 had three ideas on one page. 10101 is its own topic now, and dividing by 27 and 37 stands
-- in the drawer for dividing (the owner's wish, December 30, 2026). The problems themselves, the search rules and the
-- places on tests are secret and were added first.
-- To undo: hide the two new names, and put back what the tables private.before_10101_... have. Drop those tables
-- after January 31, 2027.

-- `page` is an older form that nothing reads.
insert into public.trick_pages (model_id, family, "order", title, example, page, timed, section, short, in_elementary, for_members, typing, lesson)
select trick.id, new.family, new.place, new.title, new.example, '{"idea": "", "sections": []}', true, new.section, new.short, false, true, '{}', '{}'
from public.mathgen_models as trick, (values
  ('multiplying_by_10101', 'multiplying', 10, 'Multiplying by 10101', '24 × 10101', 'Multiplying by X', '10101'),
  ('dividing_by_27_37', 'dividing', 1, 'Dividing by 27 & 37', '444 ÷ 37', 'Dividing by X', '27 & 37')
) as new (name, family, place, title, example, section, short)
where trick.name = new.name;

-- 99 moves to the pages about numbers near 100 on the same day, which leaves its place free.
update public.trick_pages as page set "order" = new.place
from public.mathgen_models as trick, (values
  ('multiplying_by_101', 7), ('multiplying_by_125', 8), ('multiplying_by_143', 9)
) as new (name, place)
where trick.name = new.name and page.model_id = trick.id;

-- Elementary school sees only the first page there.
update public.trick_families set about = 'By 11, 27, 37 and 111', elementary_about = 'By 11 and 111' where name = 'dividing';

update public.trick_pages as page set lesson = new.lesson::jsonb
from public.mathgen_models as trick, (values
('multiplying_by_37', $lesson${"idea":"$3 × 37 = 111$. So divide the other number by 3, and multiply by 111.","sections":[{"label":"By $37$","steps":[{"do":"Triple the 37.","math":["$37 × 3 = 111$"]},{"do":"Divide the other number by 3.","math":["$24 ÷ 3 = 8$"]},{"do":"Multiply by 111. For one digit, write it three times.","math":["$8 × 111 = 888$"]}],"examples":[{"when":"Two digits: add three copies, each one place over","problem":"$37 × 54$","answer":"$1998$","steps":[{"math":["$37 × 3 = 111$"]},{"math":["$54 ÷ 3 = 18$"]},{"math":["$18 × 111 = 1800 + 180 + 18 = 1998$"]}]},{"when":"74 makes 222, which is $2 × 111$","problem":"$74 × 36$","answer":"$2664$","steps":[{"math":["$74 × 3 = 222$"]},{"math":["$36 ÷ 3 = 12$","$12 × 2 = 24$"]},{"math":["$24 × 111 = 2400 + 240 + 24 = 2664$"]}]}],"formula":["$a × 37 = \\dfrac{a}{3} × 111$"],"useWhen":["One number is 37, and 3 divides the other"],"problem":"$24 × 37$","answer":"$888$","why":["$3 × 37 = 111$, so three times as much of one number and a third of the other give the same answer. Memorize it."]}],"find":["times 37","times 74","111"]}$lesson$),
('multiplying_by_10101', $lesson${"idea":"10101 writes a 2-digit number three times. Watch for it when 3, 7, 13 and 37 are multiplied.","sections":[{"label":"By $10101$","steps":[{"do":"Write the number.","math":["Write $\\underline{24}$"],"soFar":"[24]____"},{"do":"Write it two more times.","math":["Write $\\underline{2424}$"],"soFar":"24[2424]"}],"examples":[{"when":"A digit is 0","problem":"$10101 × 50$","answer":"$505050$","steps":[{"math":["Write $\\underline{50}$"],"soFar":"[50]____"},{"math":["Write $\\underline{5050}$"],"soFar":"50[5050]"}]},{"when":"One digit: think of 7 as 07","problem":"$7 × 10101$","answer":"$70707$","steps":[{"math":["Write $\\underline{7}$"],"soFar":"[7]____"},{"math":["Write $\\underline{0707}$"],"soFar":"7[0707]"}]}],"formula":["$ab \\times 10101 = ababab$"],"useWhen":["One number is 10101"],"problem":"$24 × 10101$","answer":"$242424$","why":["10101 is $10000 + 100 + 1$, so three copies are added, each two places over: $240000 + 2400 + 24 = 242424$"]},{"label":"Making $10101$","steps":[{"do":"Factor the numbers. Look for 3, 7, 13 and 37.","math":["$91 = 7 × 13$","$111 = 3 × 37$"]},{"do":"Multiplied together, those four make 10101. Then multiply by what is left.","math":["$91 × 111 = 10101$"]}],"examples":[{"when":"A 2 is left","problem":"$74 × 273$","answer":"$20202$","steps":[{"math":["$74 = 2 × 37$","$273 = 3 × 7 × 13$"]},{"math":["$2 × 10101 = 20202$"]}]},{"when":"A 3 is left","problem":"$39 × 777$","answer":"$30303$","steps":[{"math":["$39 = 3 × 13$","$777 = 3 × 7 × 37$"]},{"math":["$3 × 10101 = 30303$"]}]},{"when":"Three numbers","problem":"$42 × 13 × 37$","answer":"$20202$","steps":[{"math":["$42 = 2 × 3 × 7$"]},{"math":["$2 × 10101 = 20202$"]}]}],"formula":["$3 × 7 × 13 × 37 = 10101$"],"useWhen":["The numbers together have the factors 3, 7, 13 and 37"],"problem":"$91 × 111$","answer":"$10101$","table":{"title":"Memorize These","rows":[["$3 × 37$","$111$"],["$7 × 13$","$91$"],["$91 × 111$","$10101$"]]}}],"find":["times 10101","3 × 7 × 13 × 37","91 × 111","3367","1443","777","481","273","259"]}$lesson$),
('dividing_by_27_37', $lesson${"idea":"37 goes into 111, and 27 goes into 999. So look for those numbers.","sections":[{"label":"Whole Numbers","steps":[{"do":"Write the number as a multiple of 111. For 27, use 999.","math":["$444 = 4 × 111$"]},{"do":"Multiply by 3, because $111 ÷ 37 = 3$. For 27, multiply by 37.","math":["$4 × 3 = 12$"]}],"examples":[{"when":"By 27","problem":"$999 ÷ 27$","answer":"$37$","steps":[{"math":["$999 = 1 × 999$"]},{"math":["$1 × 37 = 37$"]}]},{"when":"A larger multiple of 999","problem":"$1998 ÷ 27$","answer":"$74$","steps":[{"math":["$1998 = 2000 − 2 = 2 × 999$"]},{"math":["$2 × 37 = 74$"]}]}],"formula":["$111 ÷ 37 = 3$","$999 ÷ 27 = 37$"],"useWhen":["You divide a multiple of 111 by 37, or a multiple of 999 by 27"],"problem":"$444 ÷ 37$","answer":"$12$","why":["$3 × 37 = 111$ and $27 × 37 = 999$. Memorize both."]},{"label":"Fractions","steps":[{"do":"Divide the whole number by the denominator.","math":["$444 ÷ 37 = 12$"]},{"do":"Multiply by the numerator.","math":["$12 × 5 = 60$"]}],"examples":[{"when":"Over 27","problem":"$999 × \\frac{2}{27}$","answer":"$74$","steps":[{"math":["$999 ÷ 27 = 37$"]},{"math":["$37 × 2 = 74$"]}]},{"when":"999 over 37","problem":"$\\frac{4}{37} × 999$","answer":"$108$","steps":[{"math":["$999 ÷ 37 = 27$"]},{"math":["$27 × 4 = 108$"]}]}],"formula":["$\\dfrac{a}{37} \\times 111 = 3a$","$\\dfrac{a}{27} \\times 999 = 37a$"],"useWhen":["You multiply a fraction over 37 by a multiple of 111, or a fraction over 27 by 999"],"problem":"$\\frac{5}{37} × 444$","answer":"$60$"},{"label":"Repeating Decimals","steps":[{"do":"Multiply the numerator and the denominator, to make 999.","math":["$37 × 27 = 999$","$5 × 27 = 135$"]},{"do":"With 999 as the denominator, the 3 digits of the numerator repeat. Write 74 as 074.","math":["$\\frac{135}{999} = .\\overline{135}$"]}],"examples":[{"when":"Over 27","problem":"What are the first three digits after the decimal point in $\\frac{7}{27}$?","answer":"$259$","steps":[{"math":["$27 × 37 = 999$","$7 × 37 = 259$"]},{"math":["$\\frac{259}{999} = .\\overline{259}$"]}]},{"when":"The whole decimal","problem":"Write $\\frac{2}{27}$ as a decimal.","answer":"$.\\overline{074}$","steps":[{"math":["$27 × 37 = 999$","$2 × 37 = 74$"]},{"math":["$\\frac{74}{999} = .\\overline{074}$"]}]}],"find":["three digits repeat","first three digits"],"formula":["$27 × 37 = 999$"],"useWhen":["A smaller number is divided by 37 or 27, so the decimal never ends"],"problem":"What are the first three digits after the decimal point in $\\frac{5}{37}$?","answer":"$135$","why":["$\\frac{1}{999} = .\\overline{001}$, so $\\frac{135}{999}$ is 135 times that: $.\\overline{135}$"]}],"find":["divide by 27","divide by 37","over 27","over 37","denominator 27","denominator 37","27 × 37","999"]}$lesson$),
('repeating_decimals', $lesson${"idea":"Put 9s under the digits that repeat.","sections":[{"label":"Which Decimals Repeat","steps":[],"learn":[{"title":"What Is a Repeating Decimal?","text":["Some decimals never end, but the same digits come again and again. The bar goes over the digits that repeat."],"math":["$.\\overline{57} = .575757…$","$.8\\overline{1} = .81111…$"]},{"title":"Fraction to Decimal: Divide","text":["For $\\frac{5}{11}$, divide 5 by 11. The remainders are 6, 5, 6, 5, $…$ When a remainder comes back, the digits start to repeat."],"math":["$\\frac{5}{11} = 5 ÷ 11 = .\\overline{45}$"]},{"title":"Which Fractions Repeat?","text":["Put the fraction in lowest terms. If 2 and 5 are the only primes in the denominator, the decimal ends. If any other prime is in it, the decimal repeats."],"math":["$\\frac{3}{20} = .15$","$\\frac{1}{6} = .1\\overline{6}$"]},{"title":"Decimal to Fraction: Use x","text":["Call the decimal $x$. Two digits repeat, so $100x$ has the same digits after the point. Subtract, and they cancel. That is why the 9s work."],"math":["$x = .5757\\ldots$","$100x = 57.5757\\ldots$","$100x - x = 57$","$99x = 57$","$x = \\frac{57}{99}$"]}],"table":{"title":"Memorize These","rows":[["$\\frac{1}{3}$","$.\\overline{3}$"],["$\\frac{2}{3}$","$.\\overline{6}$"],["$\\frac{1}{6}$","$.1\\overline{6}$"],["$\\frac{5}{6}$","$.8\\overline{3}$"],["$\\frac{1}{9}$","$.\\overline{1}$"],["$\\frac{1}{11}$","$.\\overline{09}$"]]},"why":["**What Is a Repeating Decimal?**","Some decimals never end, but the same digits come again and again. The bar goes over the digits that repeat.","$.\\overline{57} = .575757…$","$.8\\overline{1} = .81111…$","**Fraction to Decimal: Divide**","For $\\frac{5}{11}$, divide 5 by 11. The remainders are 6, 5, 6, 5, $…$ When a remainder comes back, the digits start to repeat.","$\\frac{5}{11} = 5 ÷ 11 = .\\overline{45}$","**Which Fractions Repeat?**","Put the fraction in lowest terms. If 2 and 5 are the only primes in the denominator, the decimal ends. If any other prime is in it, the decimal repeats.","$\\frac{3}{20} = .15$","$\\frac{1}{6} = .1\\overline{6}$","**Decimal to Fraction: Use x**","Call the decimal $x$. Two digits repeat, so $100x$ has the same digits after the point. Subtract, and they cancel. That is why the 9s work.","$x = .5757\\ldots$","$100x = 57.5757\\ldots$","$100x - x = 57$","$99x = 57$","$x = \\frac{57}{99}$"]},{"label":"All Digits Repeat","steps":[{"do":"Write the repeating digits as the numerator.","math":["$57$"]},{"do":"Write a 9 in the denominator for each of them.","math":["$\\frac{57}{99}$"]},{"do":"Simplify.","math":["$57 ÷ 3 = 19$","$99 ÷ 3 = 33$"]}],"examples":[{"when":"One digit","problem":"$.\\overline{6}$","answer":"$\\frac{2}{3}$","steps":[{"math":["$6$"]},{"math":["$\\frac{6}{9}$"]},{"math":["$6 ÷ 3 = 2$","$9 ÷ 3 = 3$"]}]},{"when":"A zero in front counts too","problem":"$.\\overline{08}$","answer":"$\\frac{8}{99}$","steps":[{"math":["$08$"]},{"math":["$\\frac{8}{99}$"]},{"math":["$\\frac{8}{99}$ is in simplest form"]}]},{"when":"Three digits","problem":"$.\\overline{259}$","answer":"$\\frac{7}{27}$","steps":[{"math":["$259$"]},{"math":["$\\frac{259}{999}$"]},{"math":["$259 ÷ 37 = 7$","$999 ÷ 37 = 27$"]}]}],"formula":["$.\\overline{ab} = \\dfrac{ab}{99}$"],"letters":["$ab$ $=$ the digits $a$ and $b$ side by side, not $a \\times b$"],"useWhen":["The bar is over every digit"],"problem":"$.\\overline{57}$","answer":"$\\frac{19}{33}$","tip":"To simplify, add the digits of the numerator. If you get a multiple of 9, divide both numbers by 9. If you get a multiple of 3, divide both by 3. For 999, try 37 too, because $999 = 27 × 37$."},{"label":"Some Digits Repeat","steps":[{"do":"Write all the digits. Subtract the ones that don’t repeat. This is the numerator.","math":["$81 − 8 = 73$"]},{"do":"Write a 9 for each digit that repeats, then a 0 for each one that doesn’t.","math":["$\\frac{73}{90}$"]},{"do":"Simplify.","math":["$\\frac{73}{90}$ is in simplest form"]}],"examples":[{"when":"Simplify at the end","problem":"$.1\\overline{6}$","answer":"$\\frac{1}{6}$","steps":[{"math":["$16 − 1 = 15$"]},{"math":["$\\frac{15}{90}$"]},{"math":["$15 ÷ 15 = 1$","$90 ÷ 15 = 6$"]}]},{"when":"Two digits repeat","problem":"$.1\\overline{36}$","answer":"$\\frac{3}{22}$","steps":[{"math":["$136 − 1 = 135$"]},{"math":["$\\frac{135}{990}$"]},{"math":["$135 ÷ 45 = 3$","$990 ÷ 45 = 22$"]}]},{"when":"Two digits don’t repeat","problem":"$.41\\overline{6}$","answer":"$\\frac{5}{12}$","steps":[{"math":["$416 − 41 = 375$"]},{"math":["$\\frac{375}{900}$"]},{"math":["$375 ÷ 75 = 5$","$900 ÷ 75 = 12$"]}]}],"formula":["$.a\\overline{b} = \\dfrac{ab - a}{90}$"],"letters":["$ab$ $=$ the digits $a$ and $b$ side by side, not $a \\times b$"],"useWhen":["One or more digits before the bar do not repeat"],"problem":"$.8\\overline{1}$","answer":"$\\frac{73}{90}$","why":["$100x = 81.111\\ldots$ and $10x = 8.111\\ldots$ Subtract: $90x = 73$."]},{"label":"First Four Digits","steps":[{"do":"Make the denominator 9, 90, 99, 990 or 999.","math":["$\\frac{23}{45} = \\frac{46}{90}$"]},{"do":"Divide by the 9s.","math":["$\\frac{46}{9} = 5\\frac{1}{9} = 5.111…$"]},{"do":"Move the point for each 0, and write as many digits as they want.","math":["One $0$, so $.5111…$: write $.5111$"]}],"examples":[{"when":"Over 99","problem":"Write $\\frac{14}{33}$ as a decimal. Stop after four decimal places, and don’t round.","answer":"$.4242$","steps":[{"math":["$\\frac{14}{33} = \\frac{42}{99}$"]},{"math":["$\\frac{42}{99} = .\\overline{42}$"]},{"math":["$.4242$"]}]},{"when":"Over 999","problem":"Write $\\frac{41}{333}$ as a decimal. Stop after four decimal places, and don’t round.","answer":"$.1231$","steps":[{"math":["$\\frac{41}{333} = \\frac{123}{999}$"]},{"math":["$\\frac{123}{999} = .\\overline{123}$"]},{"math":["$.1231$"]}]}],"find":["first digits","round","decimal places","stop after four decimal places"],"useWhen":["They ask for only the first digits of a decimal"],"problem":"Write $\\frac{23}{45}$ as a decimal. Stop after four decimal places, and don’t round.","answer":"$.5111$"}],"inside":"To and from fractions","find":["recurring decimals","bar over digits","decimal to fraction"]}$lesson$)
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

update public.mathgen_models m set display_name = v.t || E'\n' || v.s, display_image_equation = v.e, display_image = 'data:image/png;base64,' || replace(v.i, E'\n', '')
from (values
('multiplying_by_10101', 'Multiplying by 10101', '3 × 7 × 13 × 37', '91 \times 111',
'iVBORw0KGgoAAAANSUhEUgAAAJ4AAAAnBAMAAAAMbuz1AAAAGFBMVEUAAAAA
AAAAAAAAAAAAAAAAAAAAAAAAAABWNxwqAAAACHRSTlMAJEltkrbb/1y0/6IA
AAJOSURBVHja7ZZBTxNBFMd/O11SY2KYLVazJ1YqNaYxKRj1wMGamHpt0car
CIS70S+BRD6BiVfApL16MZw12F6lKnszFtHhpNG262F3B5Ut7cYePPAu8zJv
9pf/vH1vZuDY/sUS/pBKfh8OTwCYS4tLt/XUrXy/j04/0HIWNeiu5hnz8n39
/P0gcLUvzpzXkAUZeEbF8WNAVr6tYeSlAsje6JsijTMqshu4Redgv4VODV5S
AkiXVb8MLYyGbnEcvSmleabsAG3GAHPu1ebROKPy+WkIubQeeNnrawHPhAQ7
gKdGAdbdC398bn31KZ6e2a4HNUF7JZw79ZhrWp9EAbiGA233bzV+wtP3whmv
roNvtLf1e72EPGTU9soAYk4NXn8BRuEcDnvVtAQmu7U49RzwovTt7pdBlJox
+iMAeZE8r5qWMeT5vKNsd78cQ57PCxJnECnwzJXB5SGgw5i/32hrqUIz1vnS
VqYDomffNmjEO6+qVG4WH031WlFgNh6v1RCXp96t9lgx6VVHnIF5JsCL1+f2
3GR0BkXpU1PNPol1PvNlyw3b7rC8Z3EEHvRHNE+UtmFXlePzogt7slsDrzoi
Y/Mc3Ch5Td3FMXl5L4LX/VDzm2Rn8P9rjLuAoBMV3wiapDW4PlH2L/a9Yd3n
AmCazWHyEoWf7pDeL2Lmohq7k3yuADGdm5Apy/rW8zljZDIzlnHSSioymZyN
baNI5XL2Cdu2PmKAWJTQ3XABzgb32FpPsYmH/vhjlSW/KDsr4ZPHW/bP0Amr
Wz9+av4X9gu5raJBO4INPwAAAABJRU5ErkJggg=='),
('dividing_by_27_37', 'Dividing by 27 & 37', 'Make 111 or 999', '444 \div 37',
'iVBORw0KGgoAAAANSUhEUgAAAKMAAAAnBAMAAACRY+V9AAAAGFBMVEUAAAAA
AAAAAAAAAAAAAAAAAAAAAAAAAABWNxwqAAAACHRSTlMAJEltkrbb/1y0/6IA
AAJpSURBVHja7Za/btNQGMV/dtwRcCrKiJKGHSe0sDCkf8ScIvECSH0CxGPw
ACDxBJFQVlBFuqKo1EsnSGIWljSJYYPEMcN17r0hX60ShMTQMx1/uTn6fL5z
7zVc4T9B0V+uOZo9ePginy7B3avB+FMb8A6y2qSFp7Xr03y6jEKN0bfy/fQY
3M2s9gMjuWaWylTArBmx8XT72CqFluSOKctUQBLBICoFISRtAGfPknQDY5FI
lQ+H7yK7S4BQSZ4AeDsxuNmvXqIXylT5UKzbjzFAhA+MlbtTjOTBR71Qplk+
7NBMWwApzlydet9IFm5rj2WamUdoPaWxkgR+tgAIQrSXN01WZJr11ewJyU51
C2lkumy09RKZZuhJmyXW1k/Rkt51/UIyzUFgzAhGRrIy0CtkejGcYGYkQyNZ
N2OQ6cX7/JHf0VbeCJmPZ+2aDrBMATZ0JJM32ppnpB0TEJViD6B2rv8oU7BO
BiYmRuMijj8fT3WoJZ36S3PySFQF6GhhH6p+Xzlbu8H8+As+aElvasVAogAM
h5KXaed7o6FyXvDVnFxgt6tXyDQXn6ksWIkL7l1tsEzzkcSFzMpM0gMvrQAO
7r3ZmUhP8zWjQA0oONWSRXdf9bU/+SpSS3JT2JExfmxZqQ+3y8F7UpfKPkBh
FusuZz0Ap5z2E5laFxiB5XClmwnGANX5seXBoAngPk+aIFPrZrCDdWdBMuiz
yotPTlr2YwnAKaULVpob8nI4WvbQY6qsjFbq8rdRVwHnMe/tVP5xl4u4ddj9
slU6D83x+7eSo3h9fZvktdrgb5c/s1aAUy4y6l99v/47/ALJkeUvqKGjGQAA
AABJRU5ErkJggg==')
) v (n, t, s, e, i) where m.name = v.n;

update public.mathgen_models m set explanation = pg_temp.old_form(p.lesson)::text
from public.trick_pages p where p.model_id = m.id and m.name in ('multiplying_by_37', 'multiplying_by_10101', 'dividing_by_27_37', 'repeating_decimals');

-- Questions of prepared competitions link to the page that teaches them now. Nothing else in them changes.
update public.contests set questions = (
  select jsonb_agg(case q->'made'->>'by'
    when 'test_10101' then q || '{"name": "multiplying_by_10101"}'
    when 'test_37_and_27' then q || '{"name": "dividing_by_27_37"}'
    else q end order by place)
  from jsonb_array_elements(questions) with ordinality as list (q, place)
)
where opens_at > now() and questions @> any (array['[{"made": {"by": "test_10101"}}]', '[{"made": {"by": "test_37_and_27"}}]']::jsonb[]);

update public.mathgen_models set hidden = false where name in ('multiplying_by_10101', 'dividing_by_27_37');
