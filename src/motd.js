import { parseMinecraftText, textStyles } from './minecraft-text.js';

export function parseMotd(text, edition) {
  // Keep standalone HTML-like short tags such as <b> literal in legacy server messages.
  const miniMessage = /<(?:[a-z_]{2,}|[#!]|[a-z]:)/i.test(text);
  return parseMinecraftText(text, edition, miniMessage);
}

export function renderMotd(element, text, edition) {
  const runs = parseMotd(text, edition);
  element.hidden = !runs.some(run => run.text.trim());
  element.classList.toggle('is-colored', runs.some(run => run.color));
  // The server controls the message. Only emit text nodes and known styles.
  const fragment = document.createDocumentFragment();
  for (const run of runs) {
    const span = document.createElement('span');
    span.textContent = run.text;
    for (const [key, value] of textStyles(run)) span.style.setProperty(key, value);
    fragment.append(span);
  }
  element.replaceChildren(fragment);
}
