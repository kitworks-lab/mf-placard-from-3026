export const MAX_CHARS = 280;

const WINKS = [
  /!/,
  /\?/,
  /\.\.\.|\u2026/,
  /\p{Extended_Pictographic}/u,
  /\b(lol|lmao|haha|joke|funny|hilarious|ironic(ally)?|of course|obviously|apparently|literally|basically|spoiler|plot twist|imagine|yes, really|we think|bless)\b/i,
];

export function validate(text: unknown): string[] {
  if (typeof text !== "string") return ["not a string"];
  const errors: string[] = [];
  const bytes = Buffer.from(text, "utf8");
  if (bytes.toString("utf8") !== text || /[\uD800-\uDFFF]/u.test(text)) {
    errors.push("not valid UTF-8");
  }
  const chars = [...text].length;
  if (chars < 1 || chars > MAX_CHARS) errors.push(`length ${chars} outside 1..${MAX_CHARS}`);
  if (text.trim() === "") errors.push("only whitespace");
  if (text !== text.trim()) errors.push("leading or trailing whitespace");
  if (/[\r\n\t\u0000-\u001F\u007F]/.test(text)) errors.push("control characters");
  if (!/[.]$/.test(text)) errors.push("must end with a single full stop");
  if (/[.!?;]\s/.test(text) || /[.!?]{2,}$/.test(text)) errors.push("more than one sentence");
  if (/^[^\p{Lu}\d]/u.test(text)) errors.push("must start with a capital or digit");
  for (const pattern of WINKS) {
    if (pattern.test(text)) errors.push(`winking: ${pattern}`);
  }
  return errors;
}

export function assertValid(text: string): string {
  const errors = validate(text);
  if (errors.length > 0) throw new Error(`invalid placard: ${errors.join("; ")}`);
  return text;
}
