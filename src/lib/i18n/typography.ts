/**
 * French typography: a space before ? ! : ; and inside « » must not break across lines, otherwise a headline can start
 * a line with a lone "?". Replaces those ordinary spaces with no-break spaces. Other languages pass through unchanged
 * because they never contain the patterns.
 */
export function keepPunctuationTogether(text: string): string {
  return text.replace(/ ([?!:;»])/g, " $1").replace(/(«) /g, "$1 ");
}
