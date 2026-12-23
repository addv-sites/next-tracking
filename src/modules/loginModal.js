/**
 * Login launcher: opens the real Wialon console in a near-fullscreen popup
 * (~95% of the screen) instead of collecting credentials in a form we can't
 * submit anywhere (static site, no backend/API). If the browser's popup
 * blocker kills it, falls back to same-tab navigation so the user is never
 * stuck. Browsers refuse to fully hide the address bar for a cross-origin
 * popup (anti-phishing protection) — this only minimizes it.
 */
const WIALON_LOGIN_URL = 'https://wialontest.com/?lang=es';
const POPUP_NAME = 'wialonConsole';

function openWialonPopup() {
  const width = Math.round(screen.width * 0.95);
  const height = Math.round(screen.height * 0.9);
  const left = Math.round(screen.width * 0.025);
  const top = Math.round(screen.height * 0.03);

  const features = [
    `width=${width}`,
    `height=${height}`,
    `left=${left}`,
    `top=${top}`,
    'popup=1',
    'toolbar=no',
    'location=no',
    'menubar=no',
    'status=no',
    'scrollbars=yes',
    'resizable=yes',
  ].join(',');

  return window.open(WIALON_LOGIN_URL, POPUP_NAME, features);
}

export function initLoginModal() {
  const modal = document.getElementById('login-modal');
  if (!modal) return;

  const openTriggers = document.querySelectorAll('[data-open-login]');
  const closeTriggers = modal.querySelectorAll('[data-close-login]');
  const launchBtn = document.getElementById('login-launch-btn');
  const status = document.getElementById('login-form-status');
  let lastFocused = null;

  function open() {
    lastFocused = document.activeElement;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
    if (launchBtn) launchBtn.focus();
  }

  function close() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
  }

  openTriggers.forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    open();
  }));
  closeTriggers.forEach((btn) => btn.addEventListener('click', close));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
  });

  function launch() {
    // Must run synchronously inside the click handler or popup blockers kill it.
    const consoleWindow = openWialonPopup();

    if (!consoleWindow || consoleWindow.closed || typeof consoleWindow.closed === 'undefined') {
      // Blocked by the browser's popup blocker: fall back to same-tab navigation.
      window.location.href = WIALON_LOGIN_URL;
      return;
    }

    consoleWindow.focus();
    close();
  }

  if (launchBtn) launchBtn.addEventListener('click', launch);
}
