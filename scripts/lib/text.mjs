// Text helpers for repository scripts, written without backtracking regexes (Sonar S8786).

/** Removes `//` line comments: everything from the first `//` on each line. Same as /\/\/.*$/gm. */
export function stripLineComments(source) {
  return source
    .split("\n")
    .map((line) => {
      const index = line.indexOf("//");
      return index === -1 ? line : line.slice(0, index);
    })
    .join("\n");
}
