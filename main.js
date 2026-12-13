/* Shared functionality for all ResolveIt LU pages. */
document.addEventListener('DOMContentLoaded', () => {
  // Native anchor navigation already works; this adds smooth in-page scrolling.
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        target.focus?.({ preventScroll: true });
      }
    });
  });

  // Accessible accordion support for FAQ elements if they exist on a page.
  document.querySelectorAll('[data-faq-trigger]').forEach(trigger => {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', () => {
      const panel = document.getElementById(trigger.getAttribute('aria-controls'));
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!expanded));
      if (panel) panel.hidden = expanded;
    });
  });

  document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
    link.setAttribute('aria-label', link.getAttribute('aria-label') || `Email ${link.textContent.trim() || 'contact'}`);
  });
});
