const fs = require("fs");

let file = fs.readFileSync("./lib/database.types.ts").toString();

function fixFieldsForInstance(instance) {
  const instanceIndex = file.indexOf(instance);

  const start = file.indexOf("{", instanceIndex);
  let current = start;
  let bracketCount = 1;
  while (bracketCount > 0) {
    current++;
    if (file[current] === "{") {
      bracketCount++;
    } else if (file[current] === "}") {
      bracketCount--;
    }
  }
  let end = current;

  const fields = [
    "category_name",
    "example",
    "family",
    "name",
    "order",
    "id",
    "lesson",
    "title",
    "typing",
  ];

  for (const field of fields) {
    let replacing = true;
    while (replacing) {
      replacing = false;
      for (const variation of [
        `${field}: string | null`,
        `${field}: number | null`,
        `${field}: Json | null`,
        `${field}?: string | null`,
        `${field}?: number | null`,
      ]) {
        const index = file.indexOf(variation, start);
        if (index > end || index === -1) continue;

        console.log(
          `Replacing '${file.substring(index, index + variation.length)}' with '${variation.split(" |")[0]}'`,
        );

        const oldFileLength = file.length;
        file =
          file.substring(0, index) +
          variation.split(" |")[0] +
          file.substring(index + variation.length);
        const newFileLength = file.length;

        end -= oldFileLength - newFileLength;
        replacing = true;
      }
    }
  }
}

fixFieldsForInstance("tricks_view:");

fs.writeFileSync("./lib/database.types.ts", file);
