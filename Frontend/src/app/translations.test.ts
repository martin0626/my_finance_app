type Texts = { [key: string]: string | Texts };

const files = import.meta.glob<Texts>(
  ['/src/shared/i18n/*.json', '/src/modules/*/i18n/*.json'],
  { eager: true, import: 'default' },
);

const flatten = (texts: Texts, prefix = ''): [string, string][] =>
  Object.entries(texts).flatMap<[string, string]>(([key, value]) =>
    typeof value === 'string'
      ? [[prefix + key, value]]
      : flatten(value, `${prefix}${key}.`),
  );

const placeholders = (text: string) =>
  (text.match(/{{[^}]+}}/g) ?? []).toSorted();

const folders = [
  ...new Set(Object.keys(files).map((path) => path.replace(/[^/]+$/, ''))),
];

describe.each(folders)('texts in %s', (folder) => {
  const en = new Map(flatten(files[`${folder}en.json`] ?? {}));
  const bg = new Map(flatten(files[`${folder}bg.json`] ?? {}));

  it('has the same keys in both languages', () => {
    expect([...bg.keys()].toSorted()).toEqual([...en.keys()].toSorted());
  });

  it('has no empty text, and the same placeholders in both languages', () => {
    for (const [key, text] of en) {
      expect(text, key).not.toBe('');
      expect(bg.get(key), key).not.toBe('');
      expect(placeholders(bg.get(key) ?? ''), key).toEqual(placeholders(text));
    }
  });
});
