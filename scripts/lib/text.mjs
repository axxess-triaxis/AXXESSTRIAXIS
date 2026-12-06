// Text helpers for repository scripts, written without backtracking regexes (Sonar S8786).

// The separators /\/\/.*$/gm stops at: \n, \r, U+2028 and U+2029 (CRLF counts as one).
const LINE_TERMINATOR = /(\r\n|[\n\r\u2028\u2029])/;

/**
 * Removes `//` line comments: everything from the first `//` up to the next line terminator, with the
 * terminators kept. Same result as source.replace(/\/\/.*$/gm, "").
 */
export function stripLineComments(source) {
  return source
    .split(LINE_TERMINATOR)
    .map((part, index) => {
      if (index % 2 === 1) return part; // a separator captured by the split
      const comment = part.indexOf("//");
      return comment === -1 ? part : part.slice(0, comment);
    })
    .join("");
}
