/* Product page behaviour: photo gallery, light demo, order box, phone order bar.
   All product names, prices and text come from the page's own HTML. */
window.initProduct = (root, getImage) => {
  const BN = document.documentElement.lang === "bn";
  const L = (en, bn) => (BN ? bn : en);
  const phone = matchMedia("(max-width: 760px)");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = root) => el.querySelector(s);
  const $$ = (s, el = root) => [...el.querySelectorAll(s)];

  /* photos: loaded when they are close to the screen */
  const load = async (img) => {
    if (img.dataset.done) return;
    img.dataset.done = "1";
    const name = (phone.matches && img.dataset.imgM) || img.dataset.img;
    try { img.src = await getImage(name); } catch { delete img.dataset.done; }
  };
  const near = new IntersectionObserver((list) => list.forEach((e) => {
    if (e.isIntersecting) { near.unobserve(e.target); load(e.target); }
  }), { rootMargin: "900px 0px" });
  $$("img[data-img]").forEach((img) => { if (!img.closest("[data-slides]")) near.observe(img); });

  /* hero gallery */
  let showSlide = () => {};
  $$("[data-slides]").forEach(async (box) => {
    const track = $(".zl-slides__track", box);
    const count = track.children.length;
    const dots = $$("[data-go]", box);
    const imgs = $$("img", track);
    const current = () => Math.round(track.scrollLeft / track.clientWidth) || 0;
    const mark = () => dots.forEach((t, i) => (i === current() ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current")));
    const go = (i) => track.scrollTo({ left: ((i + count) % count) * track.clientWidth, behavior: still ? "auto" : "smooth" });
    /* moves on by itself; after a touch it waits a while, then carries on */
    let timer = null, wait = null, ready = false;
    const play = () => { clearInterval(timer); if (ready && !still) timer = setInterval(() => { if (!document.hidden) go(current() + 1); }, 4000); };
    const stop = () => { clearInterval(timer); clearTimeout(wait); wait = setTimeout(play, 9000); };
    showSlide = (i) => { stop(); go(i); };
    $$("[data-dir]", box).forEach((b) => b.addEventListener("click", () => { stop(); go(current() + Number(b.dataset.dir)); }));
    dots.forEach((t, i) => t.addEventListener("click", () => showSlide(i)));
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); stop(); go(current() + (e.key === "ArrowRight" ? 1 : -1)); }
    });
    track.addEventListener("scroll", mark, { passive: true });
    ["pointerdown", "wheel", "touchstart"].forEach((ev) => track.addEventListener(ev, stop, { passive: true }));
    mark();
    await load(imgs[0]);
    await load(imgs[1]);
    ready = true; play();
    for (const i of imgs.slice(2)) await load(i);
  });

  /* order box: shape, total and WhatsApp message */
  const buy = $("[data-buy]");
  const taka = (n) => "৳" + n.toLocaleString(BN ? "bn-BD-u-nu-beng" : "en-US");
  const price = Number(buy.dataset.price), ship = Number(buy.dataset.ship);
  const link = (name, count) => `https://wa.me/${buy.dataset.wa}?text=` + encodeURIComponent(
    L(`Hi Xenon, I want to order ${name}.\nTotal: ${taka(price * count + ship)}, cash on delivery.\nName: \nPhone: \nAddress: `,
      `হাই Xenon, আমি ${name.replace(" and ", " আর ")} অর্ডার করতে চাই।\nমোট: ${taka(price * count + ship)}, ক্যাশ অন ডেলিভারি।\nনাম: \nফোন: \nঠিকানা: `));
  const update = () => {
    const pick = $("input:checked", buy);
    const count = Number(pick.dataset.count), name = pick.value, label = pick.dataset.short || name;
    $("[data-price-out]").textContent = taka(price * count);
    $("[data-total-out]").textContent = L(`+ ${taka(ship)} delivery. You pay ${taka(price * count + ship)} when it arrives.`,
      `+ ${taka(ship)} ডেলিভারি। হাতে পেয়ে মোট ${taka(price * count + ship)} দেবেন।`);
    $$("[data-order]").forEach((a) => { a.href = link(name, count); a.textContent = L("Order " + label, (count > 1 ? "দুটোই" : name) + " অর্ডার করুন"); });
    $("[data-order-bar]").href = link(name, count);
    $("[data-bar-name]").textContent = count > 1 ? L("Both lamps", "দুটো ল্যাম্প") : name;
    $("[data-bar-price]").textContent = `${taka(price * count)}, ${L("pay on delivery", "হাতে পেয়ে টাকা")}`;
    $$("[data-choose]").forEach((b) => {
      const mine = b.dataset.choose === pick.id;
      b.setAttribute("aria-pressed", String(mine));
      b.dataset.label ??= b.textContent;
      b.textContent = mine ? L("Chosen", "বেছে নিয়েছেন") : b.dataset.label;
    });
    return pick;
  };
  buy.addEventListener("change", () => { const p = update(); if (p.dataset.slide) showSlide(Number(p.dataset.slide)); });
  /* the shape cards further down set the same choice */
  $$("[data-choose]").forEach((b) => b.addEventListener("click", () => {
    const r = $("#" + b.dataset.choose); r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true }));
  }));
  update();

  /* order bar: shows once the main order button has scrolled away */
  const bar = $("[data-bar]");
  const seen = new Map();
  const watch = new IntersectionObserver((list) => {
    list.forEach((e) => seen.set(e.target, e.isIntersecting || (e.target === buy && e.boundingClientRect.top > 0)));
    const show = ![...seen.values()].some(Boolean);
    bar.classList.toggle("is-on", show);
    bar.setAttribute("aria-hidden", String(!show));
    $("a", bar).tabIndex = show ? 0 : -1;
  });
  [buy].concat(document.querySelector(".footer") || []).forEach((el) => { seen.set(el, true); watch.observe(el); });

  /* light demo: the lamp's own four buttons */
  const lamp = $("[data-light]");
  const tones = $$("[data-tone]", lamp);
  const words = {
    warm: L(["warm light", "For the end of the day."], ["ওয়ার্ম আলো", "দিনশেষে আরাম করার জন্য।"]),
    mixed: L(["mixed light", "Warm and white together."], ["মিক্স আলো", "ওয়ার্ম আর সাদা একসাথে।"]),
    white: L(["white light", "A bit crisper, for when you're still working."], ["সাদা আলো", "একটু পরিষ্কার, কাজ করার সময়ের জন্য।"]),
  };
  let t = 0, level = 3, on = false, touched = false;
  const draw = () => {
    lamp.dataset.on = on; lamp.dataset.level = level;
    tones.forEach((i, n) => i.classList.toggle("is-on", n === t));
    const w = words[tones[t].dataset.tone];
    $("[data-now]").textContent = on ? w[0] : L("lights off", "আলো নেভানো");
    $("[data-now-sub]").textContent = !on ? L("Press on / off to bring it back.", "জ্বালাতে অন / অফ চাপুন।") : level === 0 ? L("As low as it goes.", "এটাই সবচেয়ে কম আলো।") : w[1];
  };
  $$("[data-press]").forEach((b) => b.addEventListener("click", () => {
    touched = true;
    const k = b.dataset.press;
    if (k === "power") on = !on;
    else if (!on) on = true;
    else if (k === "tone") t = (t + 1) % tones.length;
    else level = Math.min(3, Math.max(0, level + (k === "up" ? 1 : -1)));
    draw();
  }));
  if (still) { on = true; draw(); }
  else {
    const wake = new IntersectionObserver((l) => {
      if (l[0].isIntersecting) { wake.disconnect(); setTimeout(() => { if (!touched) { on = true; draw(); } }, 350); }
    }, { threshold: 0.45 });
    wake.observe(lamp);
  }

  /* tap a photo to see it large */
  const box = $("[data-lightbox]"), big = $("img", box), shots = $$("[data-shot]");
  let at = 0;
  const open = async (i) => {
    at = (i + shots.length) % shots.length;
    big.alt = $("img", shots[at]).alt;
    big.src = $("img", shots[at]).src;
    const mine = at, full = await getImage(shots[at].dataset.shot);
    if (mine === at) big.src = full;
  };
  shots.forEach((s, i) => s.addEventListener("click", () => { open(i); box.showModal(); document.body.style.overflow = "hidden"; }));
  $$("[data-lb]", box).forEach((b) => b.addEventListener("click", () => (b.dataset.lb === "close" ? box.close() : open(at + Number(b.dataset.lb)))));
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") open(at + 1); if (e.key === "ArrowLeft") open(at - 1); });
  box.addEventListener("close", () => { document.body.style.overflow = ""; });
};
