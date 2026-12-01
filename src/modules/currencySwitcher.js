const COUNTRIES = {
  MX: { flag: '🇲🇽', name: 'México', currency: 'MXN', locale: 'es-MX' },
  CO: { flag: '🇨🇴', name: 'Colombia', currency: 'COP', locale: 'es-CO' },
};

const FALLBACK_RATE = 177.1; // MXN -> COP, referencia usada solo si la API falla y no hay tasa en caché
const RATE_CACHE_KEY = 'ntx_fx_mxn_cop';
const COUNTRY_KEY = 'ntx_country';
const FX_ENDPOINT = 'https://open.er-api.com/v6/latest/MXN';

function readCachedRate() {
  try {
    const raw = localStorage.getItem(RATE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed.rate === 'number' ? parsed.rate : null;
  } catch {
    return null;
  }
}

function writeCachedRate(rate) {
  try {
    localStorage.setItem(RATE_CACHE_KEY, JSON.stringify({ rate, ts: Date.now() }));
  } catch {
    // localStorage no disponible (modo privado, cuota llena, etc.) — seguimos sin caché
  }
}

async function fetchLiveRate() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(FX_ENDPOINT, { signal: controller.signal });
    const data = await res.json();
    const rate = data && data.rates && data.rates.COP;
    if (typeof rate !== 'number') throw new Error('Respuesta sin tasa COP');
    return rate;
  } finally {
    clearTimeout(timeout);
  }
}

function formatPrice(mxnAmount, countryCode, rate) {
  if (countryCode === 'MX') {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(mxnAmount);
  }
  const cop = mxnAmount * (rate || FALLBACK_RATE);
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(cop);
}

export function initCurrencySwitcher() {
  const roots = document.querySelectorAll('[data-currency-switcher-root]');
  if (!roots.length) return;

  const priceEls = document.querySelectorAll('[data-price-mxn]');
  const currencyLabelEls = document.querySelectorAll('[data-currency-label]');
  const waLinks = document.querySelectorAll('[data-wa-plan]');
  const quickOptionBtn = document.querySelector('[data-quick-option*="Tractocamión"]');

  const state = {
    country: localStorage.getItem(COUNTRY_KEY) === 'CO' ? 'CO' : 'MX',
    rate: null,
  };

  function render() {
    const country = COUNTRIES[state.country];
    const pending = state.country === 'CO' && state.rate == null;

    priceEls.forEach((el) => {
      const mxn = Number(el.dataset.priceMxn);
      el.textContent = pending ? '…' : formatPrice(mxn, state.country, state.rate);
    });

    currencyLabelEls.forEach((el) => {
      el.textContent = `${country.currency} / pago único`;
    });

    waLinks.forEach((a) => {
      const mxn = Number(a.dataset.waAmountMxn);
      const price = pending ? '' : formatPrice(mxn, state.country, state.rate);
      const message = `Hola, me interesa el plan ${a.dataset.waPlan} de ${price}`;
      a.href = `https://wa.me/${a.dataset.waPhone}?text=${encodeURIComponent(message)}`;
    });

    if (quickOptionBtn) {
      const price = formatPrice(8500, state.country, state.rate || FALLBACK_RATE);
      quickOptionBtn.dataset.quickOption = `Cotizar para Tractocamión (${price})`;
    }

    roots.forEach((root) => {
      const flagEl = root.querySelector('[data-currency-flag]');
      const codeEl = root.querySelector('[data-currency-code]');
      if (flagEl) flagEl.textContent = country.flag;
      if (codeEl) codeEl.textContent = country.currency;
      root.querySelectorAll('[data-country]').forEach((btn) => {
        const checked = btn.dataset.country === state.country;
        btn.setAttribute('aria-checked', String(checked));
        const check = btn.querySelector('[data-currency-check]');
        if (check) check.classList.toggle('opacity-0', !checked);
      });
    });
  }

  function closeAllMenus() {
    document.querySelectorAll('[data-currency-menu]').forEach((m) => m.classList.add('hidden'));
    document.querySelectorAll('[data-currency-trigger]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }

  function setCountry(code) {
    if (code === state.country) return;
    state.country = code;
    localStorage.setItem(COUNTRY_KEY, code);
    render();
  }

  async function loadRate() {
    const cached = readCachedRate();
    if (cached) {
      state.rate = cached;
      render();
    }
    try {
      state.rate = await fetchLiveRate();
      writeCachedRate(state.rate);
    } catch {
      if (!state.rate) state.rate = FALLBACK_RATE;
    }
    render();
  }

  roots.forEach((root) => {
    const btn = root.querySelector('[data-currency-trigger]');
    const menu = root.querySelector('[data-currency-menu]');
    if (!btn || !menu) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      closeAllMenus();
      if (willOpen) {
        menu.classList.remove('hidden');
        btn.setAttribute('aria-expanded', 'true');
      }
    });

    menu.querySelectorAll('[data-country]').forEach((opt) => {
      opt.addEventListener('click', () => {
        setCountry(opt.dataset.country);
        closeAllMenus();
      });
    });
  });

  document.addEventListener('click', (e) => {
    const insideAnyRoot = Array.from(roots).some((root) => root.contains(e.target));
    if (!insideAnyRoot) closeAllMenus();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllMenus();
  });

  render();
  loadRate();
}
