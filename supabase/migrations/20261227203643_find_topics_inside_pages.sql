-- What the search finds a page or one of its tabs by, besides its title: the
-- tabs' names, and the words from the "find" lines in content/lessons, such as
-- GCF. It adds only these words to the explanations and changes nothing else.
-- To undo: recreate tricks_view without topics. Older apps ignore the words.
update public.trick_pages as page
set lesson = page.lesson
  || case when new.find = 'null'::jsonb then '{}'::jsonb else jsonb_build_object('find', new.find) end
  || jsonb_build_object('sections', (
    select jsonb_agg(
      case when new.tabs ? coalesce(section ->> 'label', '')
        then section || jsonb_build_object('find', new.tabs -> (section ->> 'label'))
        else section end
      order by place)
    from jsonb_array_elements(page.lesson -> 'sections') with ordinality as parts (section, place)
  ))
from public.mathgen_models as trick, (
  select name, find::jsonb, tabs::jsonb from (values
('order_of_operations', '["PEMDAS","GEMDAS","parentheses"]', '{"Parentheses & powers":["brackets","exponents first"],"Negative numbers":["negatives","integers","subtracting a negative","signed numbers"]}'),
('solving_for_x', '["algebra","equations","solve for x","unknown","variables"]', '{"Proportions":["cross multiply"],"Inequalities":["inequality","greater than","less than"],"Between two numbers":["compound inequality","how many integers"],"Functions":["f(x)","function notation"]}'),
('two_equations', '["systems of equations","simultaneous equations"]', '{"Coins & tickets":["word problems","money"],"Sum & difference":["word problems"],"Squares":["a squared plus b squared"]}'),
('slope_midpoint_distance', '["coordinate plane","coordinates","graphs","points on a graph"]', '{"Slope":["rise over run","steepness"],"Lines":["y = mx + b","slope intercept form","y-intercept","x-intercept","linear equations","parallel","perpendicular"],"Distance":["distance formula","distance between points"]}'),
('quadratic_roots', '["quadratic equations","parabola"]', '{"Sum & product":["sum of the roots","product of the roots","Vieta"],"Discriminant":["quadratic formula","number of solutions"],"Vertex":["axis of symmetry","minimum","maximum"]}'),
('factoring_expanding', '["polynomials","binomials","FOIL with letters"]', '{"Expand":["multiplying binomials","FOIL"],"Factor":["factoring trinomials"],"Perfect squares":["completing the square"],"Remainder":["remainder theorem","polynomial division"]}'),
('absolute_value', '["absolute value bars"]', '{}'),
('converting_between_bases', '["number bases","base 2","base 3","base 4","base 5","base 6","base 7","base 8","base 9","base 12","binary","base ten"]', '{}'),
('special_base_conversions', '["binary","octal","base 2","base 4","base 8","base 3","base 9"]', '{}'),
('addition_subtraction_bases', '["adding in other bases","subtracting in other bases","base arithmetic"]', '{}'),
('factorials', '["exclamation mark"]', '{"Small factorials":["5!"]}'),
('counting_probability', '["combinatorics"]', '{"Subsets":["sets","power set"],"Choosing":["combinations","n choose k"],"In order":["permutations","arrangements"],"Probability":["chance","dice","coins","odds","likely"]}'),
('averages', '["average"]', '{"Mean":["average","arithmetic mean"],"A missing number":["missing score"]}'),
('median_quartiles_spread', '["statistics","data"]', '{"Median & range":["middle number"],"Quartiles":["IQR","interquartile range","box plot"],"Mean absolute deviation":["MAD","spread"]}'),
('fractions_decimals_percents', '["fraction to decimal","decimal to fraction","fraction to percent","percent to fraction","decimal to percent","percent to decimal","conversions","eighths","sixths","twelfths","sixteenths"]', '{}'),
('adding_subtracting_fractions', '["common denominator","unlike denominators"]', '{"Mixed numbers":["adding mixed numbers","subtracting mixed numbers","improper fractions"]}'),
('comparing_fractions', '["larger fraction","smaller fraction","greater than","less than","cross multiply","ordering fractions"]', '{}'),
('sum_of_reciprocals', '["fraction plus its reciprocal","flipped fractions"]', '{}'),
('multiplying_fractions_same_number_numerator', '["whole number times a fraction","multiplying fractions"]', '{}'),
('multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1', '["mixed numbers","multiplying fractions"]', '{}'),
('foil_multiplying_mixed_numbers_easy', '["multiplying fractions"]', '{}'),
('percent_of_number', '["percentage","percentages"]', '{"Backwards":["percent of what"],"Discounts & tax":["discount","sale","tax","tip","percent off","sale price","markup"],"Find the percent":["percent increase","percent decrease","percent change","percent more","percent less"],"Simple interest":["interest","bank","savings"]}'),
('repeating_decimals', '["recurring decimals","bar over digits","decimal to fraction"]', '{}'),
('ratios_rates', '["ratio","rate"]', '{"Sharing":["split in a ratio","proportion"],"Two speeds":["speed","miles per hour","distance rate time","travel","trains"],"Working together":["work problems","pipes","hoses"],"More workers":["work problems","inverse proportion"]}'),
('roman_numerals', '["XIV"]', '{}'),
('prime_numbers', '["primes","composite numbers"]', '{}'),
('divisibility_rules', '["divisible by 3","divisible by 4","divisible by 6","divisible by 8","divisible by 9","divisible by 11","remainder"]', '{}'),
('divisors', '["factors","factors of a number"]', '{"How many":["number of divisors","number of factors"],"Sum of divisors":["sum of factors"],"Relatively prime":["coprime","totient","phi"],"Prime factors":["prime factorization","factor tree"],"Zeros at the end":["trailing zeros"]}'),
('greatest_common_divisor', '["GCD","GCF","greatest common factor","highest common factor","HCF"]', '{"Quick way":["Euclidean algorithm"]}'),
('least_common_multiple', '["LCM","lowest common multiple","common multiples","LCD","least common denominator"]', '{}'),
('remainders', '["mod","modulo","modular arithmetic"]', '{"Powers":["remainder of a power"]}'),
('area_perimeter_volume', '["geometry","shapes"]', '{"Rectangles":["square","rectangle","area of a rectangle"],"Triangles & more":["area of a triangle","trapezoid","parallelogram","rhombus"],"Cubes & boxes":["surface area","cube","rectangular prism","volume of a box"],"Circles":["circumference","radius","diameter","pi","area of a circle"],"Cylinders, cones & spheres":["volume of a cylinder","sphere","cone"]}'),
('unit_conversions', '["measurement","measurements","converting units"]', '{"Everyday":["feet","inches","yards","miles","pounds","ounces","cups","pints","quarts","gallons","length","weight","capacity"],"Two units":["hours","minutes","seconds","time","feet and inches"],"Metric":["centimeters","meters","millimeters","kilometers","grams","kilograms","liters","milliliters"],"Temperature":["Celsius","Fahrenheit","degrees"],"Speed, area & volume":["miles per hour","feet per second","square feet","cubic feet"],"Coins":["money","cents","quarters","dimes","nickels","pennies"]}'),
('right_triangles', '["Pythagorean theorem","Pythagorean triples","hypotenuse","legs","special right triangles"]', '{"3-4-5 and friends":["3 4 5 triangle","5 12 13"],"Equilateral triangles":["area of an equilateral triangle"],"Diagonal of a box":["space diagonal"]}'),
('angles_polygons', '["geometry","angle"]', '{"Pairs & triangles":["complementary","supplementary","complement","supplement","angles of a triangle"],"Polygons":["interior angle","exterior angle","pentagon","hexagon","octagon","sum of the angles"],"Clock hands":["time","clock angle"],"Radians":["degrees","pi"]}'),
('solids', '["polyhedron","3D shapes","faces","edges","vertices"]', '{"Prisms & pyramids":["prism","pyramid"]}'),
('squares', '["perfect squares","square numbers","squaring"]', '{"Square roots":["roots"]}'),
('cubes_higher_powers', '["perfect cubes","powers of 2","powers of 3","powers"]', '{}'),
('exponent_rules', '["exponents","powers","laws of exponents"]', '{"Last digit":["units digit","ones digit","last digit of a power"],"With letters":["monomials"]}'),
('simplifying_square_roots', '["radicals","roots"]', '{"Divide by a root":["rationalize the denominator"]}'),
('squaring_ending_in_5', '["squaring"]', '{}'),
('squaring_40_to_50', '["squaring"]', '{}'),
('squaring_50_to_60', '["squaring"]', '{}'),
('difference_of_squares', 'null', '{"$a^2 - b^2$":["subtracting squares"]}'),
('adding_squares', '["sum of two squares"]', '{}'),
('sum_1_to_n', '["consecutive numbers","adding consecutive numbers","triangular numbers","Gauss"]', '{}'),
('sum_odds_1_to_n', '["odd numbers","consecutive odd numbers"]', '{}'),
('sum_evens_2_to_n', '["even numbers","consecutive even numbers"]', '{}'),
('sum_arithmetic_sequence', '["arithmetic series","adding a sequence"]', '{}'),
('sum_squares_cubes_1_to_n', 'null', '{"Squares":["sum of squares"],"Cubes":["sum of cubes"]}'),
('arithmetic_sequence_nth_term', '["sequences","next term","number patterns"]', '{}'),
('polygonal_numbers', '["triangular numbers","pentagonal numbers","hexagonal numbers","octagonal numbers"]', '{}'),
('telescoping_infinite_sums', '["series"]', '{"Infinite":["geometric series","infinite geometric series"],"Plus & minus":["alternating sum"]}'),
('fibonacci_sums', '["Fibonacci numbers","Lucas numbers"]', '{}'),
('multiplying_by_5', '["times 5"]', '{}'),
('multiplying_by_11', '["times 11"]', '{"By $111$":["times 111"]}'),
('multiplying_by_15', '["times 15"]', '{}'),
('multiplying_by_25', '["times 25"]', '{"By $250$":["times 250"]}'),
('multiplying_by_50', '["times 50"]', '{}'),
('multiplying_by_75', '["times 75"]', '{}'),
('multiplying_by_101', '["times 101"]', '{"By $1001$":["times 1001"]}'),
('multiplying_by_125', '["times 125"]', '{}'),
('multiplying_by_143', '["times 143"]', '{}'),
('2_digit_multiplication_foil', '["multiplying","multiplication","2-digit times 2-digit"]', '{}'),
('double_and_half', 'null', '{"Make $100$":["times 33 1/3","times 16 2/3"],"Make $111$":["times 37"]}'),
('multiplying_same_tens_units_sum_to_10', '["ones add up to 10","units add up to 10"]', '{}'),
('multiplying_tens_sum_to_10_same_units', '["tens add up to 10","same ones"]', '{}'),
('multiplying_slightly_smaller_than_100', '["multiplying by 99","multiplying by 98","times 99","just under 100"]', '{}'),
('multiplying_slightly_greater_than_100', '["just over 100"]', '{}'),
('multiplying_one_smaller_one_greater_than_100', '["above and below 100"]', '{}'),
('distributive_property', '["common factor","factoring out"]', '{}')
  ) as words (name, find, tabs)
) as new
where trick.name = new.name and page.model_id = trick.id;

create or replace view public.tricks_view as
select
  models.id,
  models.name,
  models.category_name,
  pages.title,
  pages.family,
  pages."order",
  pages.example,
  pages.typing,
  pages.page,
  pages.lesson,
  (
    select case when min(versions.elementary[1]) <= 40 then 'main'
                when min(versions.elementary[1]) > 40 then 'harder' end
    from public.trick_versions versions
    where versions.trick = models.name
  ) as elementary,
  jsonb_build_object(
    'find', pages.lesson -> 'find',
    'tabs', (
      select jsonb_agg(jsonb_build_object(
        'label', section -> 'label',
        'find', section -> 'find',
        'problem', section -> 'problem'
      ) order by place)
      from jsonb_array_elements(pages.lesson -> 'sections') with ordinality as parts (section, place)
    )
  ) as topics
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden;
