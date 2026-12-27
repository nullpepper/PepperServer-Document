import './item-tooltip.css';
import { entryIcon, escape as e, icon } from './icons.js';
import { parseMinecraftText, renderTextRuns } from './minecraft-text.js';

const messageLines = lines => lines.map(line => renderTextRuns(parseMinecraftText(line))).join('<br>');

function itemDetails(entry, base, touch) {
  const { rarity, enchantments = [], lore = [], summary } = entry;
  const stats = Object.entries(entry.stats);
  return `<div class="item-tooltip-title">
      ${entryIcon(entry, base, { fallback: 'package' })}<strong>${e(entry.title)}</strong>
      ${rarity ? `<span>${e(rarity)}</span>` : ''}
    </div>
    ${enchantments.length ? `<p class="item-enchantments">${messageLines(enchantments)}</p>` : ''}
    ${lore.length ? `<p class="item-lore">${messageLines(lore)}</p>` : summary ? `<p>${e(summary)}</p>` : ''}
    ${stats.length ? `<dl>${stats.map(([key, value]) => `<div><dt>${e(key)}</dt><dd>${e(value)}</dd></div>`).join('')}</dl>` : ''}
    ${touch ? `<div class="item-tooltip-actions">
      <button type="button" aria-label="关闭物品预览">${icon('x', '', 17)}</button>
      <a href="${e(entry.url)}">查看词条${icon('arrow-right', '', 16)}</a>
    </div>` : ''}`;
}

function place(panel, link) {
  const { clientWidth, clientHeight } = document.documentElement;
  const rect = link.getBoundingClientRect();
  const margin = 12;
  const gap = 8;
  const above = rect.top - margin - gap;
  const below = clientHeight - rect.bottom - margin - gap;
  panel.style.maxHeight = `${Math.max(above, below)}px`;
  const x = rect.left + (rect.width - panel.offsetWidth) / 2;
  panel.style.left = `${Math.round(Math.max(margin, Math.min(x, clientWidth - margin - panel.offsetWidth)))}px`;
  panel.style.top = `${Math.round(above >= panel.offsetHeight ? rect.top - gap - panel.offsetHeight : rect.bottom + gap)}px`;
}

// Delegate to the app so prerendered articles and lazy-loaded bodies behave alike.
export function installItemTooltip({ app, entries, base }) {
  const panel = document.createElement('div');
  panel.id = 'lorely-item-tooltip';
  panel.className = 'item-tooltip';
  let active;
  let timer;
  let touch;

  function close() {
    clearTimeout(timer);
    active?.removeAttribute('aria-describedby');
    active = null;
    panel.remove();
  }
  function show(link, preview = false) {
    clearTimeout(timer);
    if (link === active) return;
    close();
    const entry = entries.find((item) => item.slug === link.dataset.item);
    if (!entry) return;
    active = link;
    panel.setAttribute('role', preview ? 'group' : 'tooltip');
    panel.innerHTML = itemDetails(entry, base, preview);
    app.append(panel);
    active.setAttribute('aria-describedby', panel.id);
    place(panel, link);
  }

  app.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    const link = event.target.closest('a[data-item]');
    if (link && !link.contains(event.relatedTarget)) show(link);
  });
  function delayClose() {
    if (active && !active.matches(':focus-visible')) timer = setTimeout(close, 140);
  }
  app.addEventListener('pointerout', (event) => {
    if (event.pointerType !== 'touch' && active?.contains(event.target) && !active.contains(event.relatedTarget)) delayClose();
  });
  // Allow the pointer to cross the small gap and scroll longer descriptions.
  panel.addEventListener('pointerenter', () => clearTimeout(timer));
  panel.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') delayClose();
  });
  app.addEventListener('focusin', (event) => {
    if (event.target.matches('a[data-item]:focus-visible')) show(event.target);
  });
  app.addEventListener('focusout', (event) => {
    if (!active || (touch && !event.relatedTarget)) return;
    if ((event.target === active || panel.contains(event.target)) && !panel.contains(event.relatedTarget)) close();
  });
  document.addEventListener('pointerdown', (event) => {
    touch = event.pointerType === 'touch';
    if (!panel.contains(event.target) && !active?.contains(event.target)) close();
  });
  app.addEventListener('click', (event) => {
    // Touch browsers may dispatch a MouseEvent for a tap. Keep keyboard activation native.
    if (!touch || !event.detail || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[data-item]');
    if (!link) return;
    event.preventDefault();
    if (link === active) close();
    else show(link, true);
  });
  panel.addEventListener('click', (event) => {
    if (event.target.closest('button')) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
  window.addEventListener('resize', close);
  window.addEventListener('scroll', (event) => {
    if (!active || event.target === panel) return;
    // Keyboard focus may itself scroll the trigger into view.
    const rect = active.getBoundingClientRect();
    if (!touch && rect.bottom > 0 && rect.top < window.innerHeight && active.matches(':focus-visible, :hover')) place(panel, active);
    else close();
  }, true);
  return close;
}
