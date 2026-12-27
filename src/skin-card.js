import { escape as e, icon, isPackedImage } from './icons.js';

function control(action, glyph, label, pressed = false) {
  return `<button type="button" class="icon-button" data-view="${action}" title="${label}" aria-label="${label}"${pressed ? ' aria-pressed="true"' : ''}>${icon(glyph, '', 18)}</button>`;
}

// Both the pre-rendered Markdown block and the team dialog use the same controls.
export function skinCard(url, name, model = 'auto') {
  return `<figure class="mc-skin" data-skin="${e(url)}" data-model="${e(model)}">
    <div class="skin-stage">
      ${isPackedImage(url) ? '<span class="skin-file">启用 JavaScript 后可查看皮肤。</span>' : `<a class="skin-file" href="${e(url)}">查看皮肤文件</a>`}
      <span class="skin-status" role="status">正在加载皮肤…</span>
      <canvas width="448" height="608" aria-label="${e(name)} 的 3D 模型，方向键旋转，Home 重置视角" tabindex="0"></canvas>
      <span class="skin-hint" aria-hidden="true">${icon('move-3d', '', 16)}拖动旋转</span>
    </div>
    <figcaption>
      <strong>${e(name)}</strong><span class="skin-model"></span>
      <div class="skin-controls" role="group" aria-label="皮肤视图">
        ${control('layer', 'layers', '显示外层', true)}
        ${control('left', 'rotate-ccw', '向左旋转')}
        ${control('right', 'rotate-cw', '向右旋转')}
        ${control('reset', 'focus', '重置视角')}
      </div>
    </figcaption>
  </figure>\n`;
}
