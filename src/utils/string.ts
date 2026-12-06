export function compactLabel(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

// Linear-time replacements for trimming regexes such as /\/+$/ and /^-+|-+$/g. Those regexes are
// quadratic on a long run of the trimmed character that is not at the end (Sonar S8786), and
// several of them run on text from outside this app (crawled pages, imported leads, env URLs).

/** Removes every trailing occurrence of `char` (one UTF-16 unit). */
export function trimCharEnd(value: string, char: string) {
  let end = value.length;
  while (end > 0 && value[end - 1] === char) end -= 1;
  return value.slice(0, end);
}

/** Removes every leading and trailing occurrence of `char` (one UTF-16 unit). */
export function trimCharBoth(value: string, char: string) {
  let start = 0;
  while (start < value.length && value[start] === char) start += 1;
  return trimCharEnd(value.slice(start), char);
}

/** Removes trailing characters while each one is in `chars`. */
export function trimCharsEnd(value: string, chars: ReadonlySet<string>) {
  return trimEndWhile(value, (char) => chars.has(char));
}

/** Removes trailing characters while `matches` returns true for each one. */
export function trimEndWhile(value: string, matches: (char: string) => boolean) {
  let end = value.length;
  while (end > 0 && matches(value[end - 1])) end -= 1;
  return value.slice(0, end);
}

/** Returns the part of `value` before the first of `stops`, or all of it if none occurs. */
export function cutAtFirst(value: string, stops: readonly string[]) {
  let cut = value.length;
  for (const stop of stops) {
    const index = value.indexOf(stop);
    if (index !== -1 && index < cut) cut = index;
  }
  return value.slice(0, cut);
}

/** Removes spaces and tabs at the end of every line; keeps the line breaks. */
export function trimTrailingBlanksPerLine(value: string) {
  return value
    .split("\n")
    .map((line) => {
      let end = line.length;
      while (end > 0 && (line[end - 1] === " " || line[end - 1] === "\t")) end -= 1;
      return line.slice(0, end);
    })
    .join("\n");
}

/** Same result as `value.split(/<[^>]+>/)`, in linear time. */
export function splitOnTags(value: string) {
  const parts: string[] = [];
  let textStart = 0;
  let cursor = 0;
  while (cursor < value.length) {
    const open = value.indexOf("<", cursor);
    if (open === -1) break;
    const close = value.indexOf(">", open + 1);
    if (close === -1) break; // no tag can close after this point
    if (close === open + 1) {
      cursor = open + 1; // "<>" is not a tag
      continue;
    }
    parts.push(value.slice(textStart, open));
    textStart = close + 1;
    cursor = close + 1;
  }
  parts.push(value.slice(textStart));
  return parts;
}
