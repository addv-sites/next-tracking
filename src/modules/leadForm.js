/**
 * Posts quote-request forms (the inline #quote-form and the #quote-modal-form
 * popup) to a Google Apps Script Web App, which appends the row to a Google
 * Sheet and emails the sales inbox. Same backend, same sheet columns for
 * both forms — see apps-script/leads-webapp.gs + apps-script/README.md.
 *
 * Apps Script Web Apps don't return CORS headers for `fetch`, so the
 * request is sent with mode: 'no-cors' (fire-and-forget: the browser
 * can't read the response body, but the POST still reaches the script).
 */
const WEBAPP_URL = import.meta.env.VITE_LEADS_WEBAPP_URL || '';

function wireQuoteForm(form) {
  if (!form) return;

  const submitBtn = form.querySelector('[type="submit"]');
  const submitLabel = form.querySelector('[data-submit-label]');
  const status = form.querySelector('[data-form-status]');
  const defaultLabel = submitLabel ? submitLabel.textContent : '';

  function setError(message) {
    if (!status) return;
    status.textContent = message;
    status.classList.remove('hidden');
    status.classList.add('text-error');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (!WEBAPP_URL) {
      setError('El envío a Sheets aún no está configurado (falta VITE_LEADS_WEBAPP_URL). Llámanos al 55 8649 1565 mientras tanto.');
      return;
    }

    const data = new FormData(form);
    const payload = Object.fromEntries(data.entries());
    payload.origen = form.dataset.origen || 'landing-nextracking';
    payload.pagina = window.location.href;
    payload.fecha = new Date().toISOString();

    submitBtn?.setAttribute('disabled', 'true');
    if (submitLabel) submitLabel.textContent = 'Enviando...';

    try {
      await fetch(WEBAPP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
      form.reset();
      form.dispatchEvent(new CustomEvent('quote-sent', { bubbles: true }));
    } catch (err) {
      setError('No pudimos enviar tu solicitud en línea. Llámanos directo al 55 8649 1565.');
    } finally {
      submitBtn?.removeAttribute('disabled');
      if (submitLabel) submitLabel.textContent = defaultLabel;
    }
  });
}

export function initLeadForm() {
  wireQuoteForm(document.getElementById('quote-form'));
}

export function initQuoteModal() {
  const modal = document.getElementById('quote-modal');
  if (!modal) return;

  const form = document.getElementById('quote-modal-form');
  wireQuoteForm(form);

  const openTriggers = document.querySelectorAll('[data-open-quote]');
  const closeTriggers = modal.querySelectorAll('[data-close-quote]');
  const messageField = form?.querySelector('[name="mensaje"]');
  const planLabel = document.getElementById('quote-modal-plan-label');
  let lastFocused = null;

  function slugify(text) {
    return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  function open(plan) {
    lastFocused = document.activeElement;

    if (plan) {
      if (planLabel) planLabel.textContent = plan;
      if (form) form.dataset.origen = `landing-nextracking-paquete-${slugify(plan)}`;
      if (messageField && !messageField.value) messageField.value = `Interesado en el paquete: ${plan}.`;
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
    form?.querySelector('input,select,textarea')?.focus();
  }

  function close() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
  }

  openTriggers.forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    open(btn.dataset.plan);
  }));

  closeTriggers.forEach((btn) => btn.addEventListener('click', close));

  form?.addEventListener('quote-sent', close);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
  });
}

const SUCCESS_AUTO_CLOSE_MS = 6000;

export function initQuoteSuccessModal() {
  const modal = document.getElementById('quote-success-modal');
  if (!modal) return;

  const closeTriggers = modal.querySelectorAll('[data-close-success]');
  let lastFocused = null;
  let autoCloseTimer = null;

  function open() {
    lastFocused = document.activeElement;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
    modal.querySelector('[data-close-success]')?.focus();
    clearTimeout(autoCloseTimer);
    autoCloseTimer = setTimeout(close, SUCCESS_AUTO_CLOSE_MS);
  }

  function close() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    clearTimeout(autoCloseTimer);
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
  }

  closeTriggers.forEach((btn) => btn.addEventListener('click', close));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
  });

  document.addEventListener('quote-sent', open);
}
