{
  const LIVE = /(^|\.)ballewparfum\.com$/.test(location.hostname);
  const SHIPPING = 10;
  const PRICE = { 50: 150, 30: 95 };

  // Photos: save files as images/<key>-1.jpg to images/<key>-3.jpg and they appear by themselves.
  const SHOTS = ['50mL bottle, straight on', 'bottle in a hand', 'both sizes with the box'];
  // Raise this to 3 once every scent has all three photos.
  const SHOTS_READY = 1;
  const SCENTS = {
    provocative: { name: 'Provocative', lean: 'Male-leaning', notes: 'Oxygen, metallic, chai, cacao', line: 'Designed to command attention.' },
    elusive: { name: 'Elusive', lean: 'Male-leaning', notes: 'Ozone, pine, leather, amber', line: 'Mysterious and compelling.' },
    apparition: { name: 'Apparition', lean: 'Unisex', notes: 'Lavender, citrus, musk, vanilla', line: 'Softness and intrigue.' },
    desert: { name: 'Desert Apparition', lean: 'Unisex', notes: 'Spice, sandalwood, amber, citrus', line: 'Warm, dry and unforgettable.' },
  };

  const $ = id => document.getElementById(id);
  const photo = (key, n) => `<div class="photo"><span>Photo to take: ${SHOTS[n - 1]}</span><img src="images/${key}-${n}.jpg" alt="${SCENTS[key].name}, ${SHOTS[n - 1]}" data-shot></div>`;
  const dropMissing = root => root.querySelectorAll('[data-shot]').forEach(img => {
    const gone = () => img.remove();
    if (img.complete && !img.naturalWidth) gone(); else img.addEventListener('error', gone);
  });

  // Cart
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('cart')) || []; } catch {}
  cart = cart.filter(i => Object.values(SCENTS).some(s => s.name === i.name) && PRICE[i.size] && i.quantity > 0);
  const save = () => { try { localStorage.setItem('cart', JSON.stringify(cart)); } catch {} drawCart(); };

  function drawCart() {
    const n = cart.reduce((t, i) => t + i.quantity, 0);
    const sum = cart.reduce((t, i) => t + i.quantity * PRICE[i.size], 0);
    $('count').textContent = n ? `(${n})` : '';
    $('lines').innerHTML = cart.map((i, k) => `<div class="item">
      <div>${i.name}<br><small>${Number(i.size)}mL</small></div><div>$${PRICE[i.size] * i.quantity}</div>
      <div class="qty"><button data-k="${k}" data-d="-1" aria-label="One fewer ${i.name}">−</button><output>${Number(i.quantity)}</output><button data-k="${k}" data-d="1" aria-label="One more ${i.name}">+</button></div>
      <button class="drop" data-k="${k}" data-d="0">Remove</button></div>`).join('');
    $('totals').innerHTML = n
      ? `<div class="sum"><span>Shipping, US only</span><span>$${SHIPPING}</span></div><div class="sum"><strong>Total</strong><strong>$${sum + SHIPPING}</strong></div><button class="btn" id="checkout">Checkout</button><p id="msg" role="status"></p>`
      : '<p>Your cart is empty.</p>';
  }
  $('lines').addEventListener('click', e => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const i = cart[b.dataset.k], d = Number(b.dataset.d);
    i.quantity = d ? Math.min(20, i.quantity + d) : 0;
    cart = cart.filter(x => x.quantity > 0);
    save();
  });
  $('totals').addEventListener('click', async e => {
    if (e.target.id !== 'checkout') return;
    if (!LIVE) { $('msg').textContent = 'This is a preview, so checkout is off.'; return; }
    e.target.disabled = true;
    try {
      const r = await fetch('/api/create-checkout-session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cart }) });
      const data = await r.json();
      if (!data.url) throw new Error(data.error);
      location.href = data.url;
    } catch {
      $('msg').textContent = 'Checkout did not open. Please try again, or write to info@ballewparfum.com.';
      e.target.disabled = false;
    }
  });
  $('cart-open').addEventListener('click', () => $('cart').showModal());
  $('cart-close').addEventListener('click', () => $('cart').close());
  $('cart').addEventListener('click', e => { if (e.target === $('cart')) $('cart').close(); });

  // Scents
  $('grid').innerHTML = Object.entries(SCENTS).map(([key, s]) => `<a class="card" href="#${key}">${photo(key, 1)}<h2>${s.name}</h2><p>${s.notes}</p><p class="price">$${PRICE[50]} for 50mL, $${PRICE[30]} for 30mL</p></a>`).join('');
  dropMissing($('grid'));

  function drawScent(key) {
    const s = SCENTS[key];
    $('scent').innerHTML = `<div class="shots">${SHOTS.slice(0, SHOTS_READY).map((_, i) => photo(key, i + 1)).join('')}</div>
      <form class="buy"><h1>${s.name}</h1><p class="notes">${s.notes}</p><p>${s.line}</p><p class="origin">From Breda, the Netherlands.</p>
        <fieldset><legend>Size</legend>${[50, 30].map((z, i) => `<label><input type="radio" name="size" value="${z}" id="size-${z}" ${i ? '' : 'checked'}><span>${z}mL</span><span>$${PRICE[z]}</span></label>`).join('')}</fieldset>
        <button class="btn">Add to cart</button>
        <dl><div><dt>Type</dt><dd>Eau de parfum. ${s.lean}.</dd></div>
        <div><dt>Shipping</dt><dd>$${SHIPPING} flat, within the US. Leaves in 2 to 5 business days.</dd></div>
        <div><dt>Returns</dt><dd>30 days, unopened.</dd></div></dl>
        <a class="back" href="#scents">All scents</a></form>`;
    dropMissing($('scent'));
    $('scent').querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const size = new FormData(e.target).get('size');
      const had = cart.find(i => i.name === s.name && String(i.size) === size);
      if (had) had.quantity = Math.min(20, had.quantity + 1); else cart.push({ name: s.name, size, quantity: 1 });
      save();
      $('cart').showModal();
    });
  }

  function route() {
    const key = location.hash.slice(1);
    const isScent = Object.hasOwn(SCENTS, key);
    $('scent').hidden = !isScent;
    $('home').hidden = isScent;
    if (isScent) { drawScent(key); scrollTo({ top: 0, behavior: 'instant' }); }
    else if (key && $(key)) $(key).scrollIntoView();
  }
  addEventListener('hashchange', route);

  // Links people already shared look like ?scent=provocative
  const shared = new URLSearchParams(location.search).get('scent');
  if (shared && Object.hasOwn(SCENTS, shared)) history.replaceState(null, '', `${location.pathname}#${shared}`);

  if (new URLSearchParams(location.search).get('success') === 'true') { cart = []; try { localStorage.removeItem('cart'); } catch {} }

  // Club form
  if (LIVE) {
    const f = document.createElement('script');
    f.async = true;
    f.src = 'https://eomail5.com/form/80588618-ee84-11f0-b7bd-7bac2826afd3.js';
    f.dataset.form = '80588618-ee84-11f0-b7bd-7bac2826afd3';
    $('club-form').append(f);
  } else {
    $('club-form').innerHTML = '<form><input id="email" type="email" required placeholder="Email address" aria-label="Email address"><button class="btn">Join</button></form><p id="club-msg" role="status"></p>';
    $('club-form').querySelector('form').addEventListener('submit', e => { e.preventDefault(); $('club-msg').textContent = 'This is a preview, so nothing was sent.'; });
  }

  // Top of the page: the film plays once with the logo fading in, slides to the photo, then starts over.
  const film = $('film'), track = $('track'), controls = $('controls'), toggle = $('film-toggle');
  const LOGO_AT = 2500, PHOTO_FOR = 6000, FILM_FOR = 12700;
  const scene = film.parentElement;
  let slide = 0, stopped = false, timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  // Some phones refuse to start any video by themselves (Low Power Mode, for one).
  // Then an animated picture of the same film plays instead.
  const STILL = 'images/hero-video.jpg', MOVING = 'images/hero-film.webp';
  let refused = false;
  const picture = src => { if (!$('still').src.endsWith(src)) $('still').src = src; };
  const roll = () => {
    if (refused) { picture(MOVING); return; }
    film.play().catch(e => {
      if (e.name === 'AbortError') return;
      refused = true;
      film.remove();
      if (!stopped) picture(MOVING);
    });
  };
  film.addEventListener('playing', () => scene.classList.add('rolling'));

  function show(n, restart = true) {
    timers.forEach(clearTimeout);
    timers = [];
    slide = n;
    track.style.transform = `translateX(${-100 * n}%)`;
    controls.classList.toggle('on-photo', n === 1);
    controls.querySelectorAll('[data-slide]').forEach((b, i) => i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    if (n === 0) {
      if (restart) { film.currentTime = 0; scene.classList.remove('named'); }
      later(() => scene.classList.add('named'), restart ? LOGO_AT : 0);
    }
    if (stopped) { film.pause(); if (refused) picture(STILL); return; }
    if (n === 0) { roll(); later(() => show(1), FILM_FOR - film.currentTime * 1000); }
    else later(() => show(0), PHOTO_FOR);
  }
  controls.addEventListener('click', e => { const b = e.target.closest('[data-slide]'); if (b) show(Number(b.dataset.slide)); });
  toggle.addEventListener('click', () => {
    stopped = !stopped;
    toggle.textContent = stopped ? 'Play' : 'Pause';
    toggle.setAttribute('aria-label', `${toggle.textContent} slides`);
    show(slide, false);
  });
  let from = null;
  track.addEventListener('touchstart', e => { from = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const moved = e.changedTouches[0].clientX - from;
    if (Math.abs(moved) > 40) show(moved < 0 ? 1 : 0, slide !== 0);
  });
  show(0);

  drawCart();
  route();
}
