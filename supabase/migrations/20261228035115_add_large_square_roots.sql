-- A page of its own for the roots of large squares, such as √5776. The page Squares keeps those that
-- students know by heart, up to 36. The code of the new trick is secret and was added first, hidden.
-- To undo: hide large_square_roots again, and put back the rows of the private tables whose names
-- begin with before_large_roots. Drop those tables after January 31, 2027.
create table private.before_large_roots_pages as
select page.* from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'squares';

update public.trick_pages set "order" = "order" + 1 where family = 'squares' and "order" >= 4;
-- `page` is an older form that nothing reads.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page, timed)
select id, 'squares', 4, 'Large Square Roots', '√5776', '{}', '{"idea": "", "sections": []}', true
from public.mathgen_models where name = 'large_square_roots';

update public.trick_pages as page set lesson = new.lesson::jsonb
from public.mathgen_models as trick, (values
('squares', $lesson${"idea":"Squaring means multiplying a number by itself. A square root goes back.","sections":[{"label":"Squares","steps":[{"do":"Forgot one? Start from the square before it.","math":["$20^{2} = 400$"]},{"do":"Add that number and the next one.","math":["$400 + 20 + 21 = 441$"]}],"examples":[{"when":"Go up one","problem":"$31^{2}$","answer":"$961$","steps":[{"math":["$30^{2} = 900$"]},{"math":["$900 + 30 + 31 = 961$"]}]},{"when":"Go down one: subtract instead","problem":"$29^{2}$","answer":"$841$","steps":[{"math":["$30^{2} = 900$"]},{"math":["$900 − 30 − 29 = 841$"]}]}],"formula":["$a^{2} = a × a$"],"chart":"squares","problem":"$21^{2}$","answer":"$441$","tip":"Farther from a ten? 23 is 3 away from 20. Go 3 down and 3 up, multiply, and add $3^{2}$: $20 × 26 + 9 = 529$","why":["$(a + 1)^2 = a^2 + a + (a + 1)$"]},{"label":"Square roots","steps":[{"do":"Read the squares backwards. Which number was squared?","math":["$17^{2} = 289$"]},{"do":"Forgot it? The last digit leaves only a few numbers. Pick one by its size.","math":["It ends in $9$: $13$ or $17$","$13^{2} = 169$ is too small"]}],"examples":[{"when":"A larger square","problem":"$\\sqrt{1156}$","answer":"$34$","steps":[{"math":["$34^{2} = 1156$"]},{"math":["It ends in $6$: $34$ or $36$","$35^{2} = 1225$, and $1156$ is less"]}]},{"when":"It ends in 5","problem":"$\\sqrt{625}$","answer":"$25$","steps":[{"math":["$25^{2} = 625$"]},{"math":["It ends in $5$: $15$ or $25$","$15^{2} = 225$ is too small"]}]}],"find":["roots"],"formula":["$\\sqrt{a^2} = a$"],"problem":"$\\sqrt{289}$","answer":"$17$","tip":"Is the number larger than $36^{2} = 1296$? The page Large Square Roots shows how to find its root."}],"find":["perfect squares","square numbers","squaring"]}$lesson$),
('large_square_roots', $lesson${"idea":"Some square roots are too large to know by heart. Three clues lead you to the answer.","sections":[{"steps":[{"do":"Square the tens. Which two is it between?","math":["$70^{2} = 4900$","$80^{2} = 6400$"]},{"do":"Square the number in the middle. It ends in 5, so multiply what is before the 5 by the next number, and write 25. Is 5776 less or more?","math":["$7 × 8 = 56$, so $75^{2} = 5625$","$5776$ is more: $75$ to $80$"]},{"do":"Look at the last digit. Only one number between those two fits.","math":["It ends in $6$: $76$"]}],"examples":[{"when":"Less than the middle","problem":"$\\sqrt{2704}$","answer":"$52$","steps":[{"math":["$50^{2} = 2500$","$60^{2} = 3600$"]},{"math":["$5 × 6 = 30$, so $55^{2} = 3025$","$2704$ is less: $50$ to $55$"]},{"math":["It ends in $4$: $52$"]}]},{"when":"A root above 100","problem":"$\\sqrt{16129}$","answer":"$127$","steps":[{"math":["$120^{2} = 14400$","$130^{2} = 16900$"]},{"math":["$12 × 13 = 156$, so $125^{2} = 15625$","$16129$ is more: $125$ to $130$"]},{"math":["It ends in $9$: $127$"]}]},{"when":"It ends in 5: skip the middle","problem":"$\\sqrt{4225}$","answer":"$65$","steps":[{"math":["$60^{2} = 3600$","$70^{2} = 4900$"]},{"math":["$4225$ ends in $5$, so its root does too. Skip this step"]},{"math":["Between $60$ and $70$, and it ends in $5$: $65$"]}]}],"useWhen":["The question asks for the exact root, not for an estimate"],"problem":"$\\sqrt{5776}$","answer":"$76$","table":{"title":"The square ends in","rows":[["$1$","$1$ or $9$"],["$4$","$2$ or $8$"],["$9$","$3$ or $7$"],["$6$","$4$ or $6$"],["$5$","$5$"],["$0$","$0$"]]},"why":["Two digits can have squares that end alike, such as 4 and 6. One is below 5 and the other above it, so the number in the middle tells them apart."]}],"find":["square roots","roots","perfect squares"]}$lesson$)
) as new (name, lesson)
where trick.name = new.name and page.model_id = trick.id;

-- For app versions 1.0 and 1.1.
update public.mathgen_models
set display_name = 'Large Square Roots
Tens, Middle, Last Digit', display_image_equation = '\sqrt{5776} = 76',
  explanation = '{"ops":[{"insert":"Some square roots are too large to know by heart. Three clues lead you to the answer."},{"insert":"\n"},{"insert":"\n"},{"insert":"Use it when: ","attributes":{"bold":true}},{"insert":"The question asks for the exact root, not for an estimate"},{"insert":"\n"},{"insert":"\n"},{"insert":"Example: ","attributes":{"bold":true}},{"insert":{"formula":"\\sqrt{5776}"}},{"insert":"\n"},{"insert":"Square the tens. Which two is it between?"},{"insert":{"softbreak":true}},{"insert":"\t"},{"insert":{"formula":"70^{2} = 4900"}},{"insert":{"softbreak":true}},{"insert":"\t"},{"insert":{"formula":"80^{2} = 6400"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"Square the number in the middle. It ends in 5, so multiply what is before the 5 by the next number, and write 25. Is 5776 less or more?"},{"insert":{"softbreak":true}},{"insert":"\t"},{"insert":{"formula":"7 \\times 8 = 56"}},{"insert":", so "},{"insert":{"formula":"75^{2} = 5625"}},{"insert":{"softbreak":true}},{"insert":"\t"},{"insert":"5776 is more: 75 to 80"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"Look at the last digit. Only one number between those two fits."},{"insert":{"softbreak":true}},{"insert":"\t"},{"insert":"It ends in 6: 76"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"Answer: "},{"insert":"76","attributes":{"underline":true}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"\n"},{"insert":"The square ends in","attributes":{"bold":true}},{"insert":"\n"},{"insert":"1"},{"insert":"\n","attributes":{"align":"center","table":"row-1-1"}},{"insert":"1 or 9"},{"insert":"\n","attributes":{"align":"center","table":"row-1-1"}},{"insert":"4"},{"insert":"\n","attributes":{"align":"center","table":"row-1-2"}},{"insert":"2 or 8"},{"insert":"\n","attributes":{"align":"center","table":"row-1-2"}},{"insert":"9"},{"insert":"\n","attributes":{"align":"center","table":"row-1-3"}},{"insert":"3 or 7"},{"insert":"\n","attributes":{"align":"center","table":"row-1-3"}},{"insert":"6"},{"insert":"\n","attributes":{"align":"center","table":"row-1-4"}},{"insert":"4 or 6"},{"insert":"\n","attributes":{"align":"center","table":"row-1-4"}},{"insert":"5"},{"insert":"\n","attributes":{"align":"center","table":"row-1-5"}},{"insert":"5"},{"insert":"\n","attributes":{"align":"center","table":"row-1-5"}},{"insert":"0"},{"insert":"\n","attributes":{"align":"center","table":"row-1-6"}},{"insert":"0"},{"insert":"\n","attributes":{"align":"center","table":"row-1-6"}},{"insert":"\n"},{"insert":"Less than the middle: ","attributes":{"bold":true}},{"insert":{"formula":"\\sqrt{2704}"}},{"insert":"\n"},{"insert":{"formula":"50^{2} = 2500"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":{"formula":"60^{2} = 3600"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":{"formula":"5 \\times 6 = 30"}},{"insert":", so "},{"insert":{"formula":"55^{2} = 3025"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"2704 is less: 50 to 55"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"It ends in 4: 52"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"Answer: "},{"insert":"52","attributes":{"underline":true}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"\n"},{"insert":"A root above 100: ","attributes":{"bold":true}},{"insert":{"formula":"\\sqrt{16129}"}},{"insert":"\n"},{"insert":{"formula":"120^{2} = 14400"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":{"formula":"130^{2} = 16900"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":{"formula":"12 \\times 13 = 156"}},{"insert":", so "},{"insert":{"formula":"125^{2} = 15625"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"16129 is more: 125 to 130"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"It ends in 9: 127"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"Answer: "},{"insert":"127","attributes":{"underline":true}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"\n"},{"insert":"It ends in 5: skip the middle: ","attributes":{"bold":true}},{"insert":{"formula":"\\sqrt{4225}"}},{"insert":"\n"},{"insert":{"formula":"60^{2} = 3600"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":{"formula":"70^{2} = 4900"}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"4225 ends in 5, so its root does too. Skip this step"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"Between 60 and 70, and it ends in 5: 65"},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"Answer: "},{"insert":"65","attributes":{"underline":true}},{"insert":"\n","attributes":{"list":"ordered"}},{"insert":"\n"},{"insert":"Why does it work? ","attributes":{"bold":true}},{"insert":"Two digits can have squares that end alike, such as 4 and 6. One is below 5 and the other above it, so the number in the middle tells them apart."},{"insert":"\n"}]}',
  display_image = 'data:image/png;base64,' ||
'iVBORw0KGgoAAAANSUhEUgAAAPEAAAA3BAMAAAAvVLGTAAAAGFBMVEUAAAAA'
'AAAAAAAAAAAAAAAAAAAAAAAAAABWNxwqAAAACHRSTlMAJEltkrbb/1y0/6IA'
'AAUeSURBVHja7ZfPbxRVHMA/b2Z6AbFvd1s1QegUWI2nDj808bb1gEdbGuyZ'
'H8Jdov8DEhKv1gR6lWDpQQ+IoXvwIBLbOSpSGD3ZNu0+EjHC7szz8ObXdqd0'
'akh7kHfZycx7389+f38fvFj/hyUK3lnuViREwX8jOwXvTm6J/OTz50a2hn7e'
'ioQOz41sh99vh5+t3lfV1Z0KukmXndFZDAU7RHZCdoi8XW7uJXv+TpFHfBAm'
'yA4CTHrpp74L3VtrR8sE4/uN7jg6eKQ4n+0QsCZ/86kMeBcBebxOC61YDYTz'
'kdKKFnoeEMc9oi/VpmQ5NGgEhD5gn5V4VzYkQ70OtAEkB8yXO4GgWgUgnAfe'
'8RYXjo1Nb04WsYBffbDO9t/9Y8INCqx9uJn1kZmulhIg0y4BOI3l64tzA5tb'
'Oz2lgLfltdv3g0aRnz0f0AD8FOQ3hAGpV+eBiegq1imrfDfUTbAbywGvuJUC'
'a9t70o135+KnFi2oPgHQSiuE2wTHXQKrsMv2kFtoRXUXcIgbMIwoIhs3h1f6'
'WyZ2rM5lAPHpF+De9AFe3QvUaJacAKJLAJyfAxqhIrbpemsNL5jftYcqOWgS'
'qqNAmro6Ngc0dACham9ONrr0veyDIyNgnoUCnRtfrT/YAmB8EehXqQzLDQE9'
'pTcnmy1HVgCbNaA91erV2dqzPj+lArCHZrtlWCYKdQlrtwBEYxZwCUzg9JLt'
'nnaxNAsw0Ab0pUyGVQYKwNNpgL62AlzURjPJgYX0sdLKvR+by0poRwEVtDg2'
'en+mbJUefQDggT3Rf9cv0DltF9bkuU+youz0Z21kdBXAhfroo/p42fbgxQXq'
'0VlZPe6mZPFe4pN9SUSf3D9vfZhWn4NhToZvCpP4YGoqqMuS416kDHnw6dRl'
'cSK19htHbycbEvmvX8I/PX41MUVGtonVd+4pZj7O6vZgd0ta6Ur30TAuKt41'
'Os2GGxiyMxZHMNUHydavYUUNpqP/nSwSwrgYiyZ0yOq2daCLvLvbi0vxw0sK'
'FhqNaXBATEBj1mRzQugEQODFbk/1zKsfKdBKyiRaly5ubGzbFDwBa0BEzfh5'
'cF+TYePd/fHwF142zSkeCqo6TQbhtnL9CoVXxs22yWNt+pXGNmTvuh+H+Lps'
'VlRjPXVOhoq/afNTakQ+rLNWCxohwYFb2sE2081aYYcTuQCrpbUgFlYpQ47/'
'us5XRgs0IcID8JrrdBbxrJYdcVOdt3JhlSlZpdOCBaB9PECMJDP+wAmz0dqQ'
'nCogytSRolJrZPvUADu5FoozdQ8Q8QGRN1NMDhJkmfKdCNCq5y65hpV3swWu'
'n4mtZOJFQm71iH9zrLvTTBeM1oEn05HMvAyxZPeMrwAZE90CGVGicyt/YoNV'
'yUc2CFCJzpGSjVkx8lmWqj4gTc6mFs4bPibLrMY8o5IkKqTja5TqjM9wLps1'
'35lu+nAznSVlLp5udsoFBFEmagGbWnaV84cA4epnDHm+BQgZlkmvtKGFVAGL'
'xYwcYsucm+fqQJ/sqO6D+RyaE2MwyP0t3eIi35Ewrpt5Mt5IRu5YZ+ShU/pZ'
'E0db1d3aeDS7tQvkbXGiUndXVG4a8r1DuaIdXT11Hu7FPgxclTkqSTA9c3oS'
'7pTiqTQD2r53juiG6QBm/eXtWskl1eOnlcc/JLPX8sjMPwlv78ov8ePfy2/p'
'Wz+WIv/+7rfJf3+w+7XVb/7MO865wM1turKvS5MQvb3glKyDkJ0h4283OWsd'
'Li/Wi/X8178sobsznQqqigAAAABJRU5ErkJggg=='
where name = 'large_square_roots';
do $$ begin
  if not exists (select 1 from public.mathgen_models where name = 'large_square_roots'
    and md5(explanation) = '6b2ad4269afd7d4242a8722436ec4189' and md5(display_image) = '893264b53861e74616636f95f84785fd')
  then raise exception 'something was damaged on the way'; end if;
end $$;
-- Shows the page for large square roots.
update public.mathgen_models set hidden = false where name = 'large_square_roots';
