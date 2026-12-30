import { readFileSync, writeFileSync, readdirSync } from "fs";

// Count CSV fields per line with the brief's scanner, taken to the
// letter, on raw bytes:
//   - a double-quote toggles the inside-quotes flag, wherever it
//     stands, except that a doubled double-quote while inside quotes
//     is one literal quote and leaves the flag on;
//   - a comma while the flag is off ends a field, so a line's field
//     count is one more than its outside-quote commas (an empty line
//     has one field);
//   - a line ends at an LF and nowhere else, the flag resets each
//     line, and an unclosed quote keeps the flag on to the line end.
// Only the bytes 0x22 ("), 0x2C (,) and 0x0A (LF) mean anything.
// UTF-8 multi-byte sequences never contain those bytes, so scanning
// bytes is exact for text in any script, emoji, BOM and NUL included,
// and it stays fast on the largest files the rules allow.
const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inputDir).find((f) => f.endsWith(".in"));
if (!name) throw new Error("no .in file in " + inputDir);
const data = readFileSync(inputDir + "/" + name);

const counts: number[] = [];
let fields = 1;
let inQuotes = false;
let lineHasBytes = false;
for (let i = 0; i < data.length; i++) {
  const b = data[i];
  if (b === 10) {
    counts.push(fields);
    fields = 1;
    inQuotes = false;
    lineHasBytes = false;
  } else {
    lineHasBytes = true;
    if (b === 34) {
      if (inQuotes && data[i + 1] === 34) {
        i++; // doubled quote inside quotes: literal, flag stays on
      } else {
        inQuotes = !inQuotes;
      }
    } else if (b === 44 && !inQuotes) {
      fields++;
    }
  }
}
// The rules promise a trailing LF, so this only covers a final line
// with no LF: it still gets its count. An empty file gets no lines.
if (lineHasBytes) counts.push(fields);

writeFileSync(
  outputDir + "/" + name.replace(/\.in$/, ".out"),
  counts.length ? counts.join("\n") + "\n" : "",
);
