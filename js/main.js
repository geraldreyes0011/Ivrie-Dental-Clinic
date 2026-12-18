const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const EMAIL = 'ivriedentalclinic@gmail.com';
const MESSENGER = 'https://m.me/ivriedentalclinic';

/* Header: shadow on scroll, mobile menu, active link */
const header = $('.site-header'), nav = $('#nav'), menuBtn = $('.menu-btn');
const mobileBook = $('.mobile-book');
const onScroll = () => {
  header.classList.toggle('scrolled', scrollY > 8);
  // hide the floating mobile button at the top and over the contact section
  const c = $('#contact').getBoundingClientRect();
  mobileBook.classList.toggle('hide', scrollY < 400 || c.top < innerHeight * .8);
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();

const setMenu = open => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
addEventListener('resize', () => { if (innerWidth > 900) setMenu(false); });

const links = $$('.nav ul a');
const spy = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
['about', 'services', 'gallery', 'contact'].forEach(id => spy.observe(document.getElementById(id)));

/* Reveal on scroll */
const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { threshold: .12 });
$$('.reveal').forEach(el => rv.observe(el));

/* Service tabs (WAI-ARIA tabs pattern) */
const tabs = $$('[role=tab]');
const select = t => {
  tabs.forEach(x => {
    const on = x === t;
    x.setAttribute('aria-selected', on);
    x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
  });
  t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(t));
  t.addEventListener('keydown', e => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let n = null;
    if (k) n = tabs[(i + k + tabs.length) % tabs.length];
    if (e.key === 'Home') n = tabs[0];
    if (e.key === 'End') n = tabs[tabs.length - 1];
    if (n) { e.preventDefault(); select(n); n.focus(); }
  });
});

/* Gallery filter */
const tiles = $$('.tile');
$$('.gal-filter button').forEach(b => b.addEventListener('click', () => {
  $$('.gal-filter button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const f = b.dataset.filter;
  tiles.forEach(t => { t.hidden = f !== 'all' && t.dataset.cat !== f; });
}));

/* Gallery lightbox (steps through the tiles currently shown) */
const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
let list = [], at = 0, lastFocus = null;
const show = i => {
  at = (i + list.length) % list.length;
  const t = list[at];
  lbImg.src = t.dataset.full; lbImg.alt = $('img', t).alt; lbCap.textContent = t.dataset.cap;
};
const openLb = t => {
  list = tiles.filter(x => !x.hidden);
  lastFocus = document.activeElement; show(list.indexOf(t));
  lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus();
};
const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; lastFocus?.focus(); };
tiles.forEach(t => t.addEventListener('click', () => openLb(t)));
$('.lb-close', lb).addEventListener('click', closeLb);
$('.lb-prev', lb).addEventListener('click', () => show(at - 1));
$('.lb-next', lb).addEventListener('click', () => show(at + 1));
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
lb.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowRight') show(at + 1);
  if (e.key === 'ArrowLeft') show(at - 1);
  if (e.key === 'Tab') { // keep focus inside the dialog
    const f = $$('button', lb), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* Highlight today's hours (Manila time) */
const manilaNow = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
const day = String(manilaNow().getDay());
$$('.hours tr').forEach(tr => tr.classList.toggle('today', tr.dataset.days.split(',').includes(day)));

/* Appointment request: builds a message and hands it to email or Messenger.
   Nothing is stored or sent by this website itself. */
const form = $('#book'), status = $('#status');
const pad = n => String(n).padStart(2, '0');
const today = (() => { const d = manilaNow(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
form.date.min = today;
const isSunday = v => new Date(v + 'T00:00:00Z').getUTCDay() === 0;

const checks = {
  name: v => v.trim().length > 1 ? '' : 'Please enter your name.',
  phone: v => {
    const digits = v.replace(/\D/g, '');
    return /^[\d\s()+.-]+$/.test(v.trim()) && digits.length >= 7 && digits.length <= 15
      ? '' : 'Please enter a mobile number the clinic can reach you on.';
  },
  service: v => v ? '' : 'Please choose what you need.',
  date: v => !v ? 'Please choose a date.'
    : v < today ? 'Please choose today or a later date.'
    : isSunday(v) ? 'The clinic is closed on Sundays. Please choose Monday to Saturday.' : ''
};
const validate = key => {
  const el = form.elements[key], msg = checks[key](el.value);
  $('#e-' + key).textContent = msg;
  el.setAttribute('aria-invalid', !!msg);
  el.setAttribute('aria-describedby', 'e-' + key);
  return !msg;
};
Object.keys(checks).forEach(k => form.elements[k].addEventListener('change', () => validate(k)));

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = Object.keys(checks).filter(k => !validate(k));
  if (bad.length) { status.hidden = true; form.elements[bad[0]].focus(); return; }

  const f = form.elements;
  const date = new Date(f.date.value + 'T00:00:00Z').toLocaleDateString('en-PH',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  const text = [
    'Hello Ivrie Dental Clinic, I would like to request an appointment.', '',
    `Name: ${f.name.value.trim()}`,
    `Mobile: ${f.phone.value.trim()}`,
    `For: ${f.service.value}`,
    `Preferred date: ${date}, ${f.time.value.toLowerCase()}`,
    f.message.value.trim() ? `Notes: ${f.message.value.trim()}` : ''
  ].filter((l, i) => l || i === 1).join('\n').trim();

  const viaMessenger = e.submitter?.value === 'messenger';
  const url = viaMessenger
    ? MESSENGER
    : `mailto:${EMAIL}?subject=${encodeURIComponent('Appointment request: ' + f.name.value.trim())}&body=${encodeURIComponent(text)}`;

  let copied = false;
  if (viaMessenger) {
    try { await navigator.clipboard.writeText(text); copied = true; } catch { /* shown below to copy by hand */ }
    window.open(url, '_blank', 'noopener');
  } else {
    location.href = url;
  }

  const p = document.createElement('p'), a = document.createElement('a'), pre = document.createElement('pre');
  p.textContent = viaMessenger
    ? (copied ? 'Your message is copied. Paste it into Messenger and press send. ' : 'Copy the message below, paste it into Messenger and press send. ')
    : 'Your email app should open with the message ready. Press send there to reach the clinic. ';
  a.href = url;
  if (viaMessenger) { a.target = '_blank'; a.rel = 'noopener'; }
  a.textContent = viaMessenger ? 'Open Messenger again' : 'Open email again';
  p.append(a); pre.textContent = text;
  status.replaceChildren(p, pre);
  status.hidden = false;
});

$('#yr').textContent = manilaNow().getFullYear();
