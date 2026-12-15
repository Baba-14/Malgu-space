// Malgu Co-working Space — small, dependency-free interactions.
const WHATSAPP = '233543212835'; // backup channel if the sheet can't be reached
// Google Sheet: the Apps Script web-app URL (see google-sheet/SETUP.md).
// Registrations are saved here and the visitor stays on the page.
const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbySUo-qTs6WgN3uuREwdCkuxu3Ke4U9WGsQQONynNHRJtgZMnyJ50Ry0KyISZltPc22/exec';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Nav: dark glass over the hero, light glass over the page
const nav = $('#nav');
const hero = $('.hero-card');
if (nav && hero) {
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > 12);
    nav.classList.toggle('light', scrollY > hero.offsetHeight - 80);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// Hero: gentle parallax on the photo, copy fades as you scroll away
if (hero && !reduced) {
  const heroImg = $('.hero-img');
  const heroFade = [$('.hero-copy'), $('.hero-pills')].filter(Boolean);
  let ticking = false;
  const parallax = () => {
    const y = Math.min(scrollY, hero.offsetHeight);
    heroImg.style.translate = `0 ${y * 0.3}px`;
    heroFade.forEach((el) => { el.style.opacity = Math.max(0, 1 - y / (hero.offsetHeight * 0.6)); });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(parallax); } }, { passive: true });
}

// Mobile menu sheet
const toggle = $('#navToggle');
const sheet = $('#sheet');
if (toggle && sheet) {
  const setMenu = (open) => {
    sheet.hidden = !open;
    toggle.setAttribute('aria-expanded', open);
    toggle.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
    document.body.classList.toggle('locked', open);
  };
  toggle.addEventListener('click', () => setMenu(sheet.hidden));
  sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) setMenu(false); });
}

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
$$('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 70}ms`;
  io.observe(el);
});

// Active nav link: the section in view, or the current page when no section is
const page = document.body.dataset.page;
const links = $$('.nav-links a');
const here = (a) => new URL(a.href).pathname === location.pathname;
const sectionLinks = links.filter((a) => here(a) && a.hash && $(a.hash));
const pageLink = links.find((a) => a.dataset.page === page);
const visible = new Set();
const mark = () => {
  const id = [...visible].pop();
  links.forEach((a) => a.classList.toggle('active', id ? a.hash === `#${id}` : a === pageLink));
};
const spy = new IntersectionObserver((entries) => {
  entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
  mark();
}, { rootMargin: '-45% 0px -50% 0px' });
sectionLinks.forEach((a) => spy.observe($(a.hash)));
mark();

// Register page: a four-step survey → Google Sheet, WhatsApp as backup
const form = $('#registerForm');
if (form) {
  const params = new URLSearchParams(location.search);
  // Links like register.html?package=Daily or ?space=Desk preselect an answer
  params.forEach((v, k) => {
    const input = form.querySelector(`input[name="${CSS.escape(k)}"][value="${CSS.escape(v)}"]`);
    if (input) input.checked = true;
  });

  const steps = $$('.step', form);
  const err = $('#formError');
  const done = $('#formDone');
  const submit = $('#formSubmit');
  const label = submit.querySelector('span');
  const back = $('#formBack');
  const fill = $('#progressFill');
  const stepText = $('#progressText');
  let current = 0;

  const fail = (msg, field) => {
    err.textContent = msg;
    err.hidden = false;
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
  };
  const show = (i, dir = 1) => {
    steps[current].hidden = true;
    current = i;
    const step = steps[current];
    step.classList.toggle('back', dir < 0);
    step.hidden = false;
    err.hidden = true;
    back.hidden = current === 0;
    const last = current === steps.length - 1;
    label.textContent = last ? 'Claim my early offer' : 'Continue';
    fill.style.width = `${((current + 1) / steps.length) * 100}%`;
    stepText.textContent = `Step ${current + 1} of ${steps.length}`;
    step.querySelector('legend').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  };
  const busy = (on) => {
    submit.setAttribute('aria-busy', on);
    submit.disabled = on;
    label.textContent = on ? 'Sending…' : 'Claim my early offer';
  };
  // Where the visitor came from, for the sheet: ?ref=… or ?utm_source=…, else the referring site
  const source = () => {
    const tag = params.get('ref') || params.get('utm_source');
    if (tag) return tag;
    try {
      const ref = document.referrer && new URL(document.referrer);
      return ref ? (ref.host === location.host ? `Website: ${ref.pathname.split('/').pop() || 'home'}` : ref.host) : 'Direct';
    } catch { return 'Direct'; }
  };
  const answers = () => {
    const d = new FormData(form);
    const all = (k) => d.getAll(k).join(', ');
    return [
      ['Name', d.get('name')], ['Phone', d.get('phone')], ['Email', d.get('email')],
      ['I am a', d.get('category')], ['How often', d.get('frequency')],
      ['Spaces needed', all('space')], ['Must-haves', all('musthave')], ['Biggest challenge', d.get('challenge')],
      ['Package', d.get('package')], ['Budget per day', d.get('budget')], ['When to start', d.get('start')],
      ['Malgu updates', d.get('consent') ? 'Yes' : 'No'], ['Source', source()],
    ].filter(([, v]) => v && v.trim());
  };
  const whatsappUrl = (rows) => {
    const text = ["Hi Malgu! I'd like to register my interest.", '', ...rows.filter(([k]) => k !== 'Source').map(([k, v]) => `${k}: ${v.trim()}`)].join('\n');
    return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  };

  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
  back.addEventListener('click', () => show(current - 1, -1));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (current === 0 && !form.elements.category.value) return fail('Pick the one that fits you best.');
    if (current < steps.length - 1) return show(current + 1);

    const { name, email, phone } = form.elements;
    if (!name.value.trim()) return fail('Add your full name.', name);
    if (!phone.value.trim() && !email.value.trim()) return fail('Add your WhatsApp number so we can reach you.', phone);
    if (phone.value && phone.value.replace(/\D/g, '').length < 9) return fail('Check your WhatsApp number.', phone);
    if (email.value && !email.checkValidity()) return fail('Check your email address.', email);
    err.hidden = true;

    const rows = answers();
    busy(true);
    try {
      const body = new URLSearchParams(Object.fromEntries(rows));
      if (form.elements.website.value) body.set('website', form.elements.website.value);
      const res = await fetch(SHEET_ENDPOINT, { method: 'POST', body });
      if (!res.ok || (await res.text()).trim() !== 'ok') throw new Error('not saved');
      const share = `I just got early access to Malgu, a new co-working space in Tamale. Register here: ${location.origin}${location.pathname}?ref=friend`;
      $('#shareLink').href = `https://wa.me/?text=${encodeURIComponent(share)}`;
      form.hidden = true;
      done.hidden = false;
      done.focus();
      done.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    } catch {
      err.innerHTML = 'We couldn’t send that. Check your connection and try again, or <a target="_blank" rel="noopener">register on WhatsApp</a>.';
      err.querySelector('a').href = whatsappUrl(rows);
      err.hidden = false;
    } finally {
      busy(false);
    }
  });
}

const year = $('#year');
if (year) year.textContent = new Date().getFullYear();
