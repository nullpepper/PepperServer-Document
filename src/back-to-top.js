import './back-to-top.css';
import { site } from './config.js';
import { icon } from './icons.js';

if (site.backToTop !== false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'back-to-top';
  button.title = '返回顶部';
  button.setAttribute('aria-label', button.title);
  button.innerHTML = icon('arrow-up', '', 21);

  const updateVisibility = () => button.toggleAttribute('hidden', window.scrollY < 300);
  updateVisibility();
  document.body.append(button);
  window.addEventListener('scroll', updateVisibility, { passive: true });

  button.addEventListener('click', () => {
    const main = document.getElementById('main-content');
    if (main) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
    const motion = getComputedStyle(button).getPropertyValue('--motion').trim();
    window.scrollTo({ top: 0, behavior: motion === 'none' ? 'instant' : 'smooth' });
  });
}
