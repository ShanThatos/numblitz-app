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

update public.mathgen_models as model
set display_name = v.d, display_image_equation = v.e, explanation = pg_temp.old_form(page.lesson)::text,
  display_image = 'data:image/png;base64,' || v.i
from (values
('multiplying_by_37', 'Multiplying by 37' || E'\n' || 'Make 111', '24 \times 37',
'iVBORw0KGgoAAAANSUhEUgAAAGgAAAAbAgMAAADtxCJdAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAWJJREFUeNql0iGPE2EQ'
'xvHfviy3dy2khYArNDlVEo46HOkKJKKCgEGcwBwhoYKEYJqVfAJ0NQhOYHu3'
'fIMNn6CGBMeKExuu3CJ24RqCgtdM3vln8sw8M/zHi/74x4h1viVsvc7O80ef'
'Z7dGTpl/yOhtkORtZVzXpajorhhvoJvmJnW9isNhdY3phs6V3U/p9/fR9RDP'
'6pj9zR5S7j56kgVxHQuHbSr+zbdyF8poLellWLCHiyb2jYim0drlXoYRH5vu'
'tRKhMupl6AgFRBVRIRBVHoAq35nBs6+EUmB75Tk4K3dzuF8S5zBMQ964cbuR'
'sqSbwj1J2qBu0aBJakjglSRvhynbkOoRhIH+u8UBXF21aKpPsDMbrNuix2/g'
'TusMAwOGGaKiA8fpsLAkeOjSL9tmVbObfqMZ1XXVVt1ggblx6geSuj4RvfiC'
'l4yw58g5SuozZGyje3rC8u/ndZDy9F9v8ydEKWR/XfE7FgAAAABJRU5ErkJg'
'gg=='),
('dividing_by_11', 'Dividing by 11 & 111' || E'\n' || 'Subtract Neighbors', '4587 \div 11',
'iVBORw0KGgoAAAANSUhEUgAAAIcAAAAcAgMAAAA2KEQZAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAYpJREFUeNqt0jFrVEEU'
'xfHfDPuSxSbBSpPgphAUv4Ipnl3KNFkCiqyFYKHYWAQsfIVFsBILsdwmQhLR'
'FBZi9QTBdj9CBCOGiKwgC8aQsXhushtXq5xquPznnntnDielycNT/i+k66Zb'
'4h7bi4sD9VAQc5HIVFo2c6MTptbXBxpdxx0iGbQ1Vz8NN59o03hMpI7twm0P'
'w+7Gy/IQ6S3QaxGZ5vuMQM3T5n0Y68Cvkt2SyPzRXqUVyGYHDSMtkOrmCJNQ'
'qw0jcbNq8SFfPihjAfv7w0hWMPYtVz7vUC+phhxExlCfb2ufzTldmW4OI9PY'
'e3vGFx0aIx4/mscz710ozzM3AqlpPaEreHTtI/kK2QLSiyMkVr7vwsXPQZhD'
'toi9PpKXtXBp7VQx2xK20hVhH73msVkS4hKBrdFZiQfNpV7RD1MYiUD6KiGp'
'/Q+5fDBrol8cP2559Wd+L3a98dp4twrTD8ju7uTZg50cKRXnXhUaG53+9QqZ'
'SKlopPQnqWGVsEb10X8bjVDuxPUbNChxClJsrBAAAAAASUVORK5CYII='),
('digit_by_digit', 'Multiplying Digit by Digit' || E'\n' || 'One Long Number', '8453 \times 15',
'iVBORw0KGgoAAAANSUhEUgAAAIcAAAAbAgMAAAArLXShAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAdhJREFUeNqtk72LE1EU'
'xX/v5mWyfuCmiLBsQFMsCCu4KQQRZTNYW0xlPYWKokgKiy2f/8GAgoJNiohG'
'i00niuhEsBHLaGOKgBIW12KahTW+nWeRmc1oYbWvPeeee+5598IBPvUfTPB+'
'AZ6RByri9Pci5sF5fwnh1HUDC3ArTdTHx35BeQO8dyOgo8awZsTtUTKL8ZzS'
'SqHlDKKabggBuPvo0DbmlC8+MDGISoghhPdtdLVoZRvYqYNQxUf6ANgZ5oP+'
'a6IVLGUDwDTQCagIzhYp7rBq4s2KXVztg+vCsxyvgbjBJKQO1F8BjRjoUerk'
'CtsGWEvh7qKRnZOG5V2Ain8MgHVYv5QgjJXhNvB1K8hKp9Fq3id9+wnhDKGM'
'wbVtg8k5H3DdfStDBmj1svG5bMDFomH0oQm8OJpTEhSiRt8WKvuxz9JN4uIO'
'SLmfDqrPOzfFoMkyW41ywlViRMcYCxwKsUeM1QBPu7nEI3wESCZX2g81UAu0'
'BUqd3ryRQ6yPA7AdlX0RFfMjX5stHGIDLgNYo8dJX/8ETjDNzLg3XEDSFXUD'
'FVz7bZb6u9TGwAauCxy/94ShXATubBoqLuX1HipNAQzUgJZLqW9GgJfZ9yJY'
'jv69jN5B3dgfYe6bfsyAu5AAAAAASUVORK5CYII='),
('fractions_close_to_1', 'Fractions Close to 1' || E'\n' || 'Take Away What Is Missing', '14 \times \frac{17}{19}',
'iVBORw0KGgoAAAANSUhEUgAAAGIAAAArAgMAAAD+nLU5AAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAXBJREFUeNqtlKFOw1AU'
'hr9zKevCxAaCEFhYFZkhQaEI6TAYBALCAggsJHgMpLwBAoWamAE1DaaPsEcY'
'hAcoBMJgoxdxbxPatIbwu3u+/Kd/zj238D8Sv7S7k0sOfFd/o/IsOKOHXE/F'
'L7OS5wEcjhLipMmbRABXwGK6GxOgWPABL9POBeU+AwQZMgEqbpugaTVAjXqA'
'ynpq2GxuCIipJDJkBkAC6NryWkLmAGIPVbfEB3D70FkHaFLxAdFjziyR/jpA'
'heVfCRwA1QPgI3zbsiSy3ymb0PFrPTVVYObdHM6nSaWusZCcQoCq1lpr023j'
'7rILsBkAvIiIiCGRveb99MjdAXAB4PpNstMxmg2fkhU5TpM9hgHAPnIaoKQ9'
'v81k6xrkkNgzltLJEbha92noobF7Zg+q9HA+BXgUIAYGdmwvTsG+QTGhgESF'
'ZNjyC8jXbVhA9NK4gEi0ln0EVlOrUVFq6eRW9bh0Q143LXD/t7/CD/RmUqmf'
'eenxAAAAAElFTkSuQmCC'),
('look_alike_fractions', 'Subtracting Look-Alike Fractions' || E'\n' || 'Almost Doubled', '\frac{5}{9} - \frac{11}{17}',
'iVBORw0KGgoAAAANSUhEUgAAAFMAAAArAgMAAAB5rVw/AAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAQJJREFUeNqtkqFOA0EU'
'Rc+8ThMSSLYCCOELEDRUIlbMByDWVGFQJHxAJQGBRGDwSIIgaNT0D0ZVozCY'
'CuTShyFkZ/aZBq57J5P7ZuZeWEdhOxsbXACnn124mzgNCNz2j+JuMgNJbAaE'
'1tglOJNevPWp5/3RoDoZWw6WxF0b60QatRxeLKrxxHJ+Td3pSp22wA5/089l'
'hw3wEX9fXC2ZB4ZTYBEZtABz/kH7IU/e3U+B2UOevFMNuHTcpedJVs8wiId5'
'8sIW4suQHXsIJf2iNnM7Q/rVkYisRk35YRHRp0lBNyLgx0UnK/DUrdWHu7pA'
'FQgcFHQEoousqZdHLLGS9+sl8Q1wtzpfv2rJbAAAAABJRU5ErkJggg=='),
('place_value_rounding', 'Place Value & Rounding' || E'\n' || 'Digits and Places', '8362 \approx 8400',
'iVBORw0KGgoAAAANSUhEUgAAAKoAAAAbAgMAAACRjvzBAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAlJJREFUeNrFkj9oFEEU'
'xn9vdu72vC1yYFAwmEsRJYjmIlhYRN0ypYX4h4uYThCNlilEtre5ysIqRSxE'
'MFdccSm8bCQQy6kCisWCGhKwGOEIZzK5sbhDVrAU/Jo38P1m5uO9B/9Lce5c'
'/AljeyCdmLHdPKU6MYihuAbFPYAL9xLWHidEL4wcrOfZ8bqB0DBdT5iux8Cy'
'ZGIiwxWVBUktzbGXacGIoS0ZLWVADK2gG1p6gY2IshzbZBZqRixdybAosaRo'
'p6UH2rhKjp3hB8whlk0FGkWF2DvtlD26TsVpQIbs6OCCgNaWTRSTuP48VltS'
'LACLPSgAx4hQE2jYADTKl2WGpraaG+w/0YA834rRwPvkKYUEAA2C9hs7d2Cy'
'qcv172kaOlDbcx8njn+FJ1ufCFJyqWp9KB8xshsaiAyE0JE2EPmY86EJM55F'
'hncoMknAQemwAqNN8HC3PwU4GpTyc2SaBfbPJlhGoZqAh53mAnAymeRhfpDS'
'rXYhtCNGetDOW0vRkaT5DPL5Swnc4C+ZAjjVGPRsaV9Uks9QaPY3wOvBzi0D'
'vHo0aFLmL5YerJyLwTsApVOSogEHcCK5BOrMeAMNYrGH6IEDHgXYwsSQvQUg'
'8ztTjAEV7MHN29vrcM2BQ7kYr8E5xMk8sxCk/v7LD8O3AF/B+QqzEBiWIhN0'
'VRZkgfcWCqB8AmI5DaGhS1esWJCuZIGJDK0wjbwf7q8GWKKN1L/RVhntwACL'
'qwmdTszVt1R/swBU3xiU93FtNaa2GgPFFSg3BvVPyetBLaz8zf13+gUsK99i'
't1UMXgAAAABJRU5ErkJggg=='),
('multiply_divide_decimals', 'Multiplying & Dividing Decimals' || E'\n' || 'Move the Point', '.4 \times .07',
'iVBORw0KGgoAAAANSUhEUgAAAGkAAAAbAgMAAAACBkljAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAUVJREFUeNql0r1uE0EU'
'BeBvx443BJBXSCARW3IUUdCgdLRMSUFBQURLi4QUF5RBbJeUEU/gOmnS0u0j'
'uKNBxEKi39Igy04xa+IVoso0M+eeOWfuz3CLlf0T6UKAXtkiBhP54eGbBPot'
'Lvv9SX+1mifdXkvW+/YlYpGMX7ffupzHHxeeJ3TV8uzHznQoVALCJcQmOwXF'
'PVvpft4vMeEZONCZPXE/1dADp5ysbYvvBokbgJ/CcO2Jl4l7BebVnfFGRuPE'
'fQDLer+6aVmoCYRZChyfbDYncU22roZ/mYXtikC+tqo3tm6aQ3E+eQ8PZhue'
'RdItGvj2tDlEdVMIRiWy6U6DYmfqIBLC2Xo043mJnVjrJl3Yetdwj6rlHh6W'
'i6iiQl7Ljn7hI08xqjrTEZ8hzOSrJUq2cbfM/nzlxX++3e4Zj2/xba8BTwVJ'
'Zv/Q9ecAAAAASUVORK5CYII='),
('counting_in_a_range', 'Counting Numbers in a Range' || E'\n' || 'Add 1', '17, 18, \dots, 64',
'iVBORw0KGgoAAAANSUhEUgAAALQAAAAgAgMAAADGVLr0AAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAelJREFUeNq9k7Fv00AU'
'h7872bHktI0XJKARjgQjtGsHpF6ZMnYgVVUYMnRgYOiCxAQeEHMH/gAWGMhS'
'JIYOUeuR0QMLmyWWDkhNpUoYauUYfI5tfAML3PLkd5/fvfd778E/PuLvsAAJ'
'h/ij0UMA+tD5aQO7GfAEWE3oap0DuFO49yi20C/2gAw8ndDTOgPQOXwSszYs'
'01AhM+R8F/RkkgGMYujrV23aTQOFC+Al9BEJAFNEwkab7kXriuUMxzx1UBWu'
'PrfoQeResQoSIMdblHad+zbtrmBo6DNWSr/2tu626U1XwdjQ8HhxEb1/a1Hw'
'2THyyFQJRrUphHOb3PEanspM7JrG30XUpreiC+XFtOnb8dgSPJ6pW2AUdCv6'
'9firdaTU5ReQEICzEFD2v7lt9BSCp5SZONXwzuaRfar9D51DadQvjxPz0T7d'
'8SJqUJ/Scyt5viN+HMjS0TEJKAL2wVewD53CXBShAS+FTUUvBabIhA2RQxgj'
'cgiTwqgQRIYUuze3y9x3HryZ3xHPyz2tzFm0Atc623haJ6wrvBmc6py1ScQJ'
'dCM4LswJyF+X8FKnxe83ADPh8h34jRJ9YE/9UXet4cuNi9qXrFpbW6zmmllo'
'MaicSw16yUbXGj5s0EML7dTaOWiuMP/l/AYfiX6bi3WOMwAAAABJRU5ErkJg'
'gg=='),
('palindromes', 'Palindromes' || E'\n' || 'Mirror the Front', '48\,|\,84',
'iVBORw0KGgoAAAANSUhEUgAAAFYAAAAkAgMAAABu0iWuAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAVFJREFUeNrF0jFrFHEQ'
'BfDfzSV7kEVORFCIsFdYWHmWKQ78lymt9UOkkytEzm+QwtbOxqTIFhYWYg7x'
'AxxWgs22gsVfCIFIjrXYOyOaRhunGt7MMG/eG/4xer/kcZFu/gZfvXwsi3eJ'
'AltnGCRBcOvFftex9zhxEwyyHa+77iYW3E8wzGoTCmIuc5wE29zzrVs290Fv'
'RLDL9TWJB10NPmZLOxT0TzTKKglR8372BLRbkV3riEQ2Pl10TI4/J3eqhCuR'
'le3qnPGSukrCNs6tzsmRjBB2cWN2u4Mf2o8aLCKblksKes34ZKBKImpMTzvV'
'ovm0UYD+weH3ZwtjCgbJ27sHR19Ei16Wwcbc/OtK/36OhSEFZTKhSj9Na9eq'
'nF942Y4MO2xmsq4/OktTb1YEo7G59xzadlYdrjR5epSU7XLt9SsdXLz8432K'
'y9/H/4X/Ln4AMYVYq7kKG58AAAAASUVORK5CYII='),
('multiply_divide_fractions', 'Multiplying & Dividing Fractions' || E'\n' || 'Cancel First', '\frac{4}{9} \times \frac{3}{8}',
'iVBORw0KGgoAAAANSUhEUgAAAEgAAAArAgMAAACm4yYgAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAUxJREFUeNqN0z9rFGEQ'
'x/HPjns5vQgb/FekOe1OULC0SLGVRYpwvc1VVhYWAcFq34Bwvb6CxCLIFZbX'
'ChZbWe8bEDYQUPJvLRIu+yRNnm6+w/xm5sc83PK96gejuaDqo/EfZG0fLcZC'
'tuyjXBmGifA3y1Ak6Gsh3E1Q9kb4kKDBe5E2dLxDOEhYUca9ve10mTKO9zso'
'yeHoVJzs/4UZz5FdJmDCApoxig5GooZPP1aisVwvYTC9anTw8oaRLxY30Hq9'
'0ii67sKwFu50XZsfZhe5Bw2cZb3C3cl1qaweXQWbJQzLqGBtLrydwZPl+VN4'
'+Iusfg27TGC2JqI9gvs0UJ6JXAYV/+BRLuiP4meIa8N8/yJOU9RMxfnGtI82'
'R6LbS+7r47OSPPGuHla5rb5a1p6ImG/1ULdBXC6yKhxU0f1u+ujzOzxOfZve'
'8h/8B7XRS5l9sO0tAAAAAElFTkSuQmCC'),
('fractions_with_x', 'Fractions with x' || E'\n' || 'Factor and Cancel', '\frac{x^2 - 49}{x - 7}',
'iVBORw0KGgoAAAANSUhEUgAAAEEAAAAxAgMAAAD4uywXAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAVlJREFUeNqdkr9OAkEQ'
'xn87XMSA4U6hMErAVhOIlRWJF58A38AYE+MD2F/hA2hhrEws7DBKaXmPQCys'
'tVQMgaAhBry1uL3juIowze7Mft/82W9gTislnQygroZvsxA58JMeoPaddB7p'
'pDCodhqTM+cl9wZTMHg3OzJvR82wk05FvLDW+S4AWWzdRADZcQEo4+Bgsf2+'
'p0JyAwCLs+JmCGELcBB5qket+fQBRF4MZEk6BekjAT0fqlpPBH5v+kDGM6xK'
'64PVNwTLN6xRa2IN+kj2QplI96G7odoIlvKmMy97yHjtNHJrta9jADfxLarJ'
'ombrGZssmCaTaOY6/zr7qLR2U1oHj2n1WYl1NyzW4225OwH4M/IAufptePGj'
'6sVx5xNAqr6JlILhN4DoeB1r5LUOyBuVAZsfFd3D6hMrtYeNRhixpxG3DIAT'
'z97rHj4DZAcR0zIbZc39h//6yVn0wqpHOQAAAABJRU5ErkJggg=='),
('matrices', 'Matrices' || E'\n' || 'Add, Multiply, Determinant', 'ad - bc',
'iVBORw0KGgoAAAANSUhEUgAAAGYAAAAbAgMAAADzDRLuAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAATFJREFUeNqlkjFKA0EU'
'hr83eRAloAum0iKFB9ADiLtiY5lGK8Eb5ATGBO3FztZSJFgJKgGzdp7AOo2V'
'hROwWOSZtdBkdhUbnWb+mY95M/PNwH/a4tk0ykUZdfw0VvIyqg5DXv/s3NfQ'
'/I89JkgLc/E35H9HaUBWLjyfhPw6WSXnQKsZiMgtLJ0AtdN9qo8vhZON9xJ5'
'ugHaYjS4K6Csmta6bSAjo81BQJVhZbjCO85lGDEFOerhmD4qXpA14iPYBvIe'
'6pWYLVS9mBgGsg2Me5AiBqiCFyOBfGfiTEcLgFMvHi8FA1GqIwMcqUoXscKd'
'0ygFcIaO8OKDKE/UgVmcUb8fRDOsBrvJXA7LOGvubg6ihgvmbeM6f5AroH+Y'
'0Rq+FfQ+d2lcJoASIaUHqgPNv37ND5PNW5soAuAnAAAAAElFTkSuQmCC'),
('equation_of_a_circle', 'Equation of a Circle' || E'\n' || 'Center and Radius', 'x^2 + y^2 = 25',
'iVBORw0KGgoAAAANSUhEUgAAAK0AAAAlAgMAAABNIoFlAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAgpJREFUeNq9lDFrFEEU'
'x39vd+72zHqegociekGxSGOuEit1sLW5JtgI3ieQdKJgspZ2QVLYBPIBAl4R'
'BCXoQhrLPcE0WmwhKAhmxYPsHUvG4i53u2MOkkKne//9zZv3/rPz4N+u8rol'
'zKwchjkAXL1kyYtz0zO3a5YQzU+HN/2gEEtSm16GynRRVuip8EsVFlRzv9hu'
'H1mVsQk1O9FsPlh6FYgx40ob9ok38x1Efixm/6AMLgBQnQA38qV20rPwYhyv'
'W7BEOdhLnFTCcYNObNVcXix4Y1S+XYJi5qqT2+0mko0yl6OH+lQpt7MZoM/l'
'vdxvA0PjH7/ZCZeNnmR+Hbvxe1O8jVQ+90HJvQfnn+cvW06ifmkDlFqA2QAk'
'pXElCJR0+IDk4Wdr7ApAaQEYbACVmG/f2wEet7yDxFUAz4v80L5PjXYS1ADT'
'H8ILnNjjRziYSZQNN0JCR6EMenuo1LXK2AmNCk/b8KNtGHq9NXF3dOas/WtG'
'OIGkCKSVMfwboNltdiHvhn/9y+6ny3sVJbczWS68E8PomYzdOBNeBAG8bs/V'
'hTLmeWo/X+a8FacH/sfEx4K3iqwYk7rajcG/u3nNavBOVoQ9Y3oS+SG4afNr'
'EfZ+pn/DPHkH0BLLOuq9w4bWqiUM4ZaTHGXkKQBJvWjKdycfZACSqc6RJ6oT'
'Lx1j/r7tHQOua/77+gOKAJcPPCbuPAAAAABJRU5ErkJggg=='),
('exponential_growth', 'Exponential Growth & Decay' || E'\n' || 'Multiply Again and Again', 'a \times b^x',
'iVBORw0KGgoAAAANSUhEUgAAAFMAAAAbAgMAAAB911uSAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAARtJREFUeNqd0r1KHVEU'
'xfHfOZ7MBQfDLYKFaB5ASBFfIINPkE6QFLZ2tqISOwuLpA7BwupahKRIYXmS'
'IvU8QQhil8IJXJlbjB/F3AQ0acyC3fxZrL1ZbP5bxcm/aHnN5qx0l16+Zvn9'
'QrxnfiF+fP5XxKkifq3u0zEz+34nDAn6SfkPnaOoCJ3+gDCCkqeIZ+eDN6GK'
'Zi920dbWERYPU/0osxc6+BxqDMblwfEIExN4NqhQ1mWuiHGig+9rGT6RiaEJ'
'oH0HiSFiavrcmw6GOTWIiQaK7Z7KU28D80cVbgwhyinsY619a+omdtIvhFfX'
'52g8ntInXzLFlm2wA2bqnW9YokS5+gPi1c/BClraivbDRt9h6tdO9fLBb3EL'
'ywpLE0yrVjoAAAAASUVORK5CYII='),
('powers_of_i', 'Powers of i' || E'\n' || 'Groups of 4', 'i^{47} = -i',
'iVBORw0KGgoAAAANSUhEUgAAAHMAAAAfAgMAAACpGxpUAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAARRJREFUeNqlk7FKA0EU'
'Rc/MPt0YA26jEAnsVmIh8QcEF/yBFK5YBvFDFn9CK39gRSwsLWat7EwllukU'
'bKIEBQmu1Qpr5lWZbjjceffex8Cix3WzgQqti6upDwjAEtHbp1cGEPC+MVZp'
'j8jmytRTThzLHtDFwgUJXrqFhZl10PPQCgvH4qDjoU8AtKzjRi2jX7wyQUv0'
'cjVTlXFO4IynjHCM5XwIkfEFekZMB/Z2KgBzCFDU9ADE5JeUwhAwWYMmQBiM'
'/H6MmyLf7fkw6ylQnF0jlbh5mgFFOQHiVIkajhCiP+0/zzJBWFv5qmnTs9yn'
'wv5jff05arwclcDdtjJ3t03AZvKguGp9QF9pg9VbwKjbSxf6X7+ynj0VqUXj'
'rQAAAABJRU5ErkJggg=='),
('clock_times', 'Clock Times' || E'\n' || 'Hours and Minutes', '9{:}45 \to 12{:}10',
'iVBORw0KGgoAAAANSUhEUgAAALMAAAAbAgMAAABKNVbjAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAe1JREFUeNq9lDFoE2EU'
'x3/v5ZKcdbCg7dChDdLBSdxVem51c7AS1EEwo4OD4KTJ4OCYVRTJ0EA1SwaF'
'UgevoOB4UzchDgEF0QwBj+QuzyH3XTwQcdGbftz3/z5+772PD/7HF/xVaikG'
'QCK63CouHYPKxJEcgLJ5OwCowJrdLYTlFZx5HWW0/jECYo0ATkSYFW2aKfSr'
'44weMMbT2GoANQiHYSF91EJqU39OnOcRWh6ZB7ANn24WtXsgmzOZExd4j3rg'
'AZwrGLcceBxmBIIyT2vtt+20xQEJoABcodwClt2SOZrV2eKU24AConuUQqh+'
'y3vScdAHvmQmoAmAx2lg9XLbhfZzA53KQlATBEvwgR9vcvnhwvez5fKBzpYF'
'q3MHeGa++z9xTcHv5N7g2Qff6EsN6OMBOwByz8VPthi5cOhx/zmg+VmyA0DZ'
'VXb98ZwyHQkSOP6yN7nUJs3LiQAeggyYk47YQrHDBKZ4aGNRvO9GW+ksOWcM'
'pU0Mk2v1o/CX0a07qLZK+VQN1YaO2AXgqyQutO1gFWhk6S0UvIFeBbCOxC6U'
'37Gn9p0nALwjARlsBJogN4YMqlHeK4AV66pZIikr1uWijICDFBmjZsHZt+6e'
'SAjQtLRkFrNP01I2em1gLb8c5d0/PQDy4t++OT8B84ya9B8r6NsAAAAASUVO'
'RK5CYII='),
('triangle_centers', 'Triangle Centers' || E'\n' || 'Medians, Altitudes, Circles', '\frac{2}{3} \times 18',
'iVBORw0KGgoAAAANSUhEUgAAAFgAAAArAgMAAACBTafIAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAWpJREFUeNqlkj1LA0EU'
'Rc+83SRoogZFo2ISEYUofrQpFOZf2FgIWolCCrsETKeFRf6BvY1NipSLWFim'
'ESwEVxvJVkmlQpK1cHejMiDiVI8zb+67zLvwtzOrjfiybYCWeO6NiTe3DFSg'
'Y2rmPvFknPlNRDRc1RAof8VHkHjZB5T7heZ9zShrWFhjzgDH7zrukvf+DiPf'
'BuU1RZJayMQBNNjBTQwQDicAdmE5MmM5iN8DKEA9ENlw1xCFD/CMzAXdD9lT'
'pKdsgDdnqBTgV5lDgrrfXgh9+iwOnK3WQ4OJi17UzWMoTWZPtIz5/ufrYEma'
'XL+qpaOUBhiPvqbIuY5Ets/CapNupK12nkNs00VY0QDx0lt1YMsRynWAKac/'
'H7BbbAdpVgCOoQDETlo6xzo2aQWQAheYrULLG06hapWfOz/QAA1jfGLTxvjM'
'JB1jfBr8nqpBNJUJW01T7MUmbXSSyV4buPJco5FJzX/PB7u5U26vuCGGAAAA'
'AElFTkSuQmCC'),
('sine_cosine_tangent', 'Sine, Cosine & Tangent' || E'\n' || 'Sides of a Right Triangle', '\sin A = \frac{3}{5}',
'iVBORw0KGgoAAAANSUhEUgAAAH8AAAArAgMAAAAszL9hAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAbpJREFUeNq1lD9IG1EY'
'wH/veYna0ERBaHRoaqeCSHVXPHDskoJxcbFQuiaD0JYWua1rkE5ODoWKfzCD'
'g4vmHFwlQ1chIoWiDi01ou0lz+Fq7r0L3i31Wz6+7/3e9+e++x7crwyVkZHA'
'i2cxEeqj0RHEgOgABnRDbXRemjTNCV/tBJ5dM8eKr5qBq2kAqVq4hpDZWPX1'
'67ane88kntMFcBjEzO4bQM94KGbaTFjvSJo1zT5cSXE5uSm2HlwB8FEYH6qe'
'RnYNf0vkZT73FoAnrgGcfsLqqRw23Gbp65TjgKwAiBmAdWBuBMvCw8Xt9wAS'
'zpTtIgq3wJmLhX0A4IdOXgO0ZvVOrhY/BEBfYSw8PflXLATW07WyfphRypWt'
'Um/geTNbsjXglxC2xVI+mO7IXO6V3gVgPfw9374kKr4q6IDg/Pj2N0o4mF3k'
'tz0pbKud4hGg10DxAjK10WTrZfVL8QfJqiOq33WgWob03kVKnahr1SSlat2q'
'pQOfwbqcVvwbYUOAMU08kJ6K2hw7ZjcHF2KAy/dx+/84JkKo5k4pZ6LPZT0X'
'nUL9VP5m3SnZo9PoIv+8iykyYf+Hp/IG3gVxvgSJDLwAAAAASUVORK5CYII='),
('parts_of_a_circle', 'Parts of a Circle' || E'\n' || 'Chord, Secant, Tangent', '\bigcirc',
'iVBORw0KGgoAAAANSUhEUgAAACEAAAAiAgMAAACsHlhSAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAALBJREFUeNp10DFOQlEQ'
'heHvDhIKCbE0BKMljYYFWLxFQGxYBAULYB1WLMLWhLiCV1gbCywhlGoIz+Je'
'QwNT/TMnOXNmOF3tMSTS6+ZrRtB/m3xkcU6nhqjxApdwD4PShmv4rrCEtBJG'
'0NQi7UAt0qpQK5pP6G618qKhuPhPFE7QvgJd0RzVPHsUTaaRYpzuhPeShSF0'
'oAc3hJ8FniCty308VG6zVfw+r3OCw+BqeuZ3f2qQJD75Rx5MAAAAAElFTkSu'
'QmCC'),
('arcs_central_angles', 'Arcs & Central Angles' || E'\n' || 'Degrees and Lengths', '\frac{72}{360}',
'iVBORw0KGgoAAAANSUhEUgAAACUAAAArAgMAAACC+qngAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAPdJREFUeNqNz6FLBEEU'
'x/Hve7fuyaHsIqyIICZBRMxadKNxgyaL/4QgYliDXavpiiBYNhiME/wDJpvW'
'YNEywgbD4hhmjksH90sfHr83zIMZ2Tqt1u8Cj7y76gAFnj/SgzA915t2M7BK'
'1UWyTDXhNuzFtUXI4nQML5EtaoPEkkroCqxMeVyEwsCK/4uPIZNPSsmcyXxI'
'P095p2RUyhPAY8fFeHgGqL0W021ojZJLavrMV6hvfGLypbD3mhVcSouysJbf'
'W4CE1Yb3EYDyuY9JArmdUhwGQAfWQfmGQxPynt6JQ/vm8Lfe/RED8tXKdz18'
'AChKCjiZdcM/DSJFJbEwhcUAAAAASUVORK5CYII='),
('inscribed_angles', 'Inscribed Angles' || E'\n' || 'Half the Arc', '84^\circ \div 2',
'iVBORw0KGgoAAAANSUhEUgAAAGQAAAAcAgMAAADq/fJrAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAUNJREFUeNql0bFqFGEU'
'xfHf9zE7mxhhh7RC3EKITdx9AhmsLbaxEYSpBKs0VrFwHkHfYAsrCZrOShzf'
'YAW1shgQBbstVsE4+tlEsslY6SnP/95zL/fyzwp9K8q/I6/dW7f356LduzUb'
'4l6zVv/gDuahZVJvqk7JlodlFqbpLTPJ4pRsfz16HMNSQ6WwgnwB22VbRIVS'
'PLJ0EQZjKMquiK7oDGrBFLIMlsjShTCVc3xjDF0H79+MljG9/ly5xM/dGr5V'
'8ANMfnF/VJ+7wKRmlGptj1wXXVPFtne1A1l4MX43+NMxmCEdEq7KwoePG8Nm'
'dEJu4fiQfM6w9nLn6fMvZ8N2iFmj7npjbpvbKu1x+dxurUXsSqn/z4rYzdxc'
'84YtbL5KS2EVWmH/0wkZrWCSUpOlg2dz+aOziQUN+RO9tL+q9B/6DQbhWu5R'
'LvZZAAAAAElFTkSuQmCC'),
('circle_line_angles', 'Two Lines & a Circle: Angles' || E'\n' || 'Add or Subtract the Arcs', '\frac{80 + 50}{2}',
'iVBORw0KGgoAAAANSUhEUgAAAEEAAAAqAgMAAACRqt5PAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAShJREFUeNqlkqFLQ0Ec'
'xz93771NBdkxFMQghgXDkAVtA395yWC0CkMMZotvwb6orMygf8cJJpNBBrZ1'
'yxu84OS2M7gH7lYcfssdH37f7+/4cvAXbQvnACgxtAHOLtXAAkT+tdwTUOlW'
'WfogRFNZVxatyGP7BgJVazBojk00S8yoeIP2tRVDDECCwaD9y0Wx9cECaDpS'
'kEEDIKa9NwPT9ABA6/cb4MhfTzzPAFrZe+BJdaLSz2gc27UEB5BcfWZkaCc4'
'mgDeNkcqQ3upOmkAOFsfqQw9Pbz9euwDuI/++C4FEmETSGEDTn7VlLKMKn5O'
'jv+p1C1uenbW6uFMdyckeUUCFy4kp/Hi2yUk++F2WguuYQiihZhVVZRY/JTd'
'fDKcT+6NQ5f3yzT1DU3DWyMIaznUAAAAAElFTkSuQmCC'),
('circle_line_lengths', 'Two Lines & a Circle: Lengths' || E'\n' || 'Equal Products', '4 \times 9 = 6 \times 6',
'iVBORw0KGgoAAAANSUhEUgAAALkAAAAbAgMAAABdF8YqAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAeVJREFUeNq11DFrFEEY'
'xvHfTi63mkUSxEQxhhMrESR+At0vIKTIgSiIdmohQSwMGFiwUKysLEXsDBYW'
'Fgoa1sJ+KxGrQ1KpyBYBEziyFmt0zlQWmWbn5f3Pzvs8886w92PqP/k6ms+u'
'j6TmB1EQtttPzL+5GePJ1rUo6j0uII34MMjyiMiKlSh6nVYwGfFpNVbFf7QW'
'bVZnA4HZCNhXj6jvaaK961bprbr1KEGvHFHz1qG/uaxMcoErcIBuW3kn4nPf'
'cYSJnI6mFISX8IPD5b9GJ8Np+MKJkqn3CwTjBfysXNx9MsnHATYL92HuJkEX'
'bK8nF1BLOiT9fr+/iDD9CdtnwjE4eL7QMfsZLHeXMATjfTQvJMEHuLt/CVPH'
'hwsFS60j2eXW/2wjcnDoLGSnYb4cG6Bq+bAJycbRUf4chI3ffC209tAMoXn4'
'IJLbDMntlFmXOkJy6vlEge4yuHd1uNum8Tt/pp2dA595kpdo1CSLrd6dMfMs'
'Xj1Ww+1QIRRpRXd1dXX1OTbb+m+HApNFS47VSCqvkA6ycqR/zra5p8haf1o+'
'zZ1GOujF/b/ibps7ibRKS7i0lTNHhnTkguh5hTkm2v7PoWkKDhFywteNmM++'
'VThOgLV3u627kY/02/U4mnm092/VL+imiodB461TAAAAAElFTkSuQmCC'),
('multiply_divide_bases', 'Multiplication & Division with Bases' || E'\n' || 'Carry at the Base', '23_5 \times 4_5',
'iVBORw0KGgoAAAANSUhEUgAAAHAAAAAgAgMAAAC3ABQvAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAaBJREFUeNqt07FrU1EU'
'x/HPu+81r81TEWlBaWyDBNQi6Oj43HTr4Kjg4G6HgjgE4uLcv0AcBA06ZBIH'
'KcG/IGMHh06inYJkSOtLn8NLqMko3uUezvf8zj3c+7v875VAUD9m/ecivAKx'
'F6Ob/Y+vH/Tn4bOvEA2yw2iQDRaUEwihN14NraI5z0K1pcMwjsfxaB6m7aok'
'KZOySIoqeZGoGgVCUXD6yLCCTzkP1yp4+gS9ZAq7bMH9Cpa9qKDVq+BR7j3c'
'mh0eD9Un0zgaxB2EfnuayAbqx7PK3QsQ5zO4mbPZWbINV+9CXdtqJLDR58dO'
'KO/A0Xu4hPWJwHMUy046UAzhMnyXCA2USZlWA7yFV8O16y8bgpWdRu3s2re6'
'0JMroaGRDUNRS8BhmoO21rbgoXMJhXcdhDcne9MetcdEZTnOBvEojQaosztV'
'3sjyUKMYW/52XDaxQRfW7m0fFLm0LEf293NGaLIEt8uRdOqc+p4VC+/dis9s'
'tbkIP6f9MItLxTz84ky5HBYM2Mz+stSHfB5udKdOwqT8NA9//T7499/0B/hn'
'eBytbrQUAAAAAElFTkSuQmCC'),
('whats_left', 'What’s Left?' || E'\n' || 'Look at the Rest', '1 - \frac{3}{8}',
'iVBORw0KGgoAAAANSUhEUgAAAEcAAAArAgMAAABX6H2tAAAADFBMVEUAAAAA'
'AAAAAAAAAAA16TeWAAAABHRSTlMAVar/oA4xLwAAAOdJREFUeNqdkr1qAlEQ'
'Rs+9URYkstsIITaWQgpfIMV2aW0EwcLXSCU+gpW1jWi6FEFLN2+wj3CLWNlY'
'WPiDXpsI3hkhkikPzDdnmIH/1HNTofGXJCZ/xQpWMxL5zxv57wCDIMxhqaaB'
'xBob/QR9yyn21A6zZtiDmKEkbI5EJvFK1cUSnfZzCkK+8wJEuaBWb/nbWEmB'
'VXZBCVBsAUOI13xD5P7OugOV+gp1NmC6++trZo8QeX+lb7IyhZ0JGhM1zWzr'
'ii1GCjWcknh7UllZTy3Tj3kQyLujzEq9/sKyuuPHRHkV0ztf/wwDGTIiCKM2'
'SwAAAABJRU5ErkJggg==')
) as v (n, d, e, i), public.trick_pages page
where model.name = v.n and page.model_id = model.id;
do $$ begin
  if (select md5(string_agg(display_image, ' ' order by name collate "C")) from public.mathgen_models where name in ('multiplying_by_37', 'dividing_by_11', 'digit_by_digit', 'fractions_close_to_1', 'look_alike_fractions', 'place_value_rounding', 'multiply_divide_decimals', 'counting_in_a_range', 'palindromes', 'multiply_divide_fractions', 'fractions_with_x', 'matrices', 'equation_of_a_circle', 'exponential_growth', 'powers_of_i', 'clock_times', 'triangle_centers', 'sine_cosine_tangent', 'parts_of_a_circle', 'arcs_central_angles', 'inscribed_angles', 'circle_line_angles', 'circle_line_lengths', 'multiply_divide_bases', 'whats_left')) <> '1f5dcf29068ec3cb2f5743d37542f53f'
    then raise exception 'a picture was damaged on the way'; end if;
end $$;
