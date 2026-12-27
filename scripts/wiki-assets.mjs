// Keys are paths on disk. Only the public URLs encode the slug.
export function wikiAssets(entries, about) {
  const files = new Map();
  const index = [];
  const search = Object.create(null);
  for (const { html, text, links, ...entry } of entries) {
    index.push(entry);
    search[entry.slug] = text;
    files.set(`wiki/${entry.slug}/body.json`, { html });
  }
  files.set('wiki-data.json', index);
  files.set('wiki-search.json', search);
  if (about) files.set('about/body.json', { html: about.html });
  return files;
}
