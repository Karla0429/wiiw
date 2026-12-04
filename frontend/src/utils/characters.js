export function parseCharacters(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return [];

  const separator = /\r?\n/.test(text) ? /\r?\n/ : /,/;
  return text.split(separator).map((character) => character.trim()).filter(Boolean);
}

export function serializeCharacters(characters) {
  return characters.map((character) => character.trim()).filter(Boolean).join('\n');
}
