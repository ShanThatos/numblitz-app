-- Multiplying by 111 uses the same method as Multiplying by 11, and multiplying around a middle
-- number is Difference of Squares backwards. Each becomes a second part of the older trick,
-- which keeps its id, link and scores. The two separate entries are hidden, not deleted.
-- The older tricks' problem code was changed directly, because it is private.
do $$
declare
  part record;
  old_text text;
  new_text text;
  edit text[];
begin
  for part in
    select * from (values
      ('multiplying_by_11', 'multiplying_by_111', 'Multiplying by 111', E'Multiplying by 11\nand 111',
        array[
          array[$t$This works just like "},{"insert":"Multiplying by 11","attributes":{"italic":true}},{"insert":", but$t$, 'This works the same way, but'],
          array['"Ex [2]"', '"Ex [4]"'],
          array['"Ex [1]"', '"Ex [3]"']
        ]),
      ('difference_of_squares', 'products_around_middle_number', 'Multiplying around a middle number',
        E'Difference of Squares\nand Multiplying Around a Middle Number',
        array[
          array[$t$This is the "},{"insert":"Difference of Squares","attributes":{"italic":true}},{"insert":" trick used$t$, 'It is the same rule as before, used'],
          array['"Ex [3]"', '"Ex [5]"'],
          array['"Ex [2]"', '"Ex [4]"'],
          array['"Ex [1]"', '"Ex [3]"']
        ])
    ) as parts (name, added, heading, display_name, edits)
  loop
    select explanation into strict old_text from public.mathgen_models where name = part.name for update;
    select explanation into strict new_text from public.mathgen_models where name = part.added for update;
    foreach edit slice 1 in array part.edits loop
      if strpos(new_text, edit[1]) = 0 then
        raise exception 'Not found in %: %', part.added, edit[1];
      end if;
      new_text := replace(new_text, edit[1], edit[2]);
    end loop;
    if right(old_text, 2) <> ']}' or left(new_text, 8) <> '{"ops":[' then
      raise exception 'Unexpected explanation format in % or %', part.name, part.added;
    end if;
    old_text := left(old_text, -2)
      || format(',{"insert":"\n"},{"insert":"%s","attributes":{"bold":true,"size":"large"}},{"insert":"\n"},', part.heading)
      || substr(new_text, 9);
    perform old_text::json;
    update public.mathgen_models
    set explanation = old_text, display_name = part.display_name
    where name = part.name;
    update public.mathgen_models set hidden = true where name = part.added;
  end loop;

  update public.mathgen_models set "order" = "order" - 1
  where not hidden and (
    (category_name = 'multiplying' and "order" > 7)
    or (category_name = 'strategies' and "order" > 6));
end
$$;
