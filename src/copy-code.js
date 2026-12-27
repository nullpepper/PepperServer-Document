export function installCodeCopy({ app, toast }) {
  app.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-copy]');
    if (!button) return;
    const code = button.parentElement.querySelector('code');
    const label = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(code.textContent);
    } catch {
      if (!code.isConnected) return;
      window.getSelection()?.selectAllChildren(code);
      toast('无法访问剪贴板，请手动复制' + label);
      return;
    }
    if (code.isConnected) toast('已复制' + label);
  });
}
