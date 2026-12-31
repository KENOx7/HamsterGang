import { strings } from './common.js';
import './footer.js';

document.querySelectorAll('[data-copy]').forEach((button) => {
  const label = button.textContent;
  button.addEventListener('click', async () => {
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
      button.textContent = strings.copied;
      setTimeout(() => { button.textContent = label; }, 2000);
    } catch {
      // Clipboard blocked: leave the text selected so Ctrl+C still works.
      getSelection().selectAllChildren(source);
    }
  });
});
