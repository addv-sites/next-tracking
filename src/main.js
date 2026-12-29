import './styles/main.css';
import { initScrollReveal } from './modules/scrollReveal.js';
import { initLoginModal } from './modules/loginModal.js';
import { initChatWidget } from './modules/chatWidget.js';
import { initLeadForm, initQuoteModal, initQuoteSuccessModal } from './modules/leadForm.js';
import { initMobileNav } from './modules/mobileNav.js';
import { initCurrencySwitcher } from './modules/currencySwitcher.js';

document.documentElement.classList.remove('no-js');
document.body.classList.remove('no-js');

initScrollReveal();
initLoginModal();
initChatWidget();
initLeadForm();
initQuoteModal();
initQuoteSuccessModal();
initMobileNav();
initCurrencySwitcher();
