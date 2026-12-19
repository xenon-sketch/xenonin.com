/* Xenon Industries site script */
const BN = document.documentElement.lang === "bn";
const L = (en, bn) => (BN ? bn : en);   // English text, Bangla text

/* ---- Stock + order buttons: edit here when stock changes ----
   status: "buy"      -> "Order now" button, opens the order form (cash on delivery)
   status: "preorder" -> "Pre-order" button, opens the same order form
   status: "soon"     -> "Coming soon" + a "Get notified" link to Instagram       */
const NOTIFY_URL = "https://www.instagram.com/xenon.industries";
// Each PikoBot has its own order form link (taken from the old site)
const PRODUCTS = {
  classic: { status: "preorder", formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfCW9DRiWOvLXy0NVFJLAx4bVV4eMl2Oq83eg4WDIAkjex2NQ/viewform?usp=pp_url&entry.550752312=PikoBot+Classic&entry.1019478409=Cash+on+Delivery" },
  bruno:   { status: "preorder", formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfCW9DRiWOvLXy0NVFJLAx4bVV4eMl2Oq83eg4WDIAkjex2NQ/viewform?usp=pp_url&entry.550752312=PikoBot+Transparent+(Limited+Version)&entry.1019478409=Cash+on+Delivery" },
  bw:      { status: "preorder", formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfCW9DRiWOvLXy0NVFJLAx4bVV4eMl2Oq83eg4WDIAkjex2NQ/viewform?usp=pp_url&entry.550752312=PikoBot+Black+%26+White&entry.1019478409=Cash+on+Delivery" },
  tofubot: { status: "soon", formUrl: "https://tally.so/r/lay046", note: L("Pre-order now, ships after launch in January", "এখনই প্রি-অর্ডার করুন, জানুয়ারিতে লঞ্চের পর পাঠানো হবে") },
  zenlamp: { status: "soon" },
  clock:   { status: "soon" },
};

document.querySelectorAll("[data-action]").forEach((slot) => {
  const p = PRODUCTS[slot.dataset.action];
  if (!p) return;
  const style = slot.dataset.style || "btn--ink";
  if (p.status === "buy") {
    slot.innerHTML = `<a class="btn ${style}" href="${p.formUrl}" target="_blank" rel="noopener">${L("Order now", "অর্ডার করুন")}</a><span class="stock">${L("In stock, cash on delivery", "স্টকে আছে, ক্যাশ অন ডেলিভারি")}</span>`;
  } else if (p.status === "preorder") {
    slot.innerHTML = `<a class="btn ${style}" href="${p.formUrl}" target="_blank" rel="noopener">${L("Pre-order", "প্রি-অর্ডার")}</a><span class="stock stock--out">${p.note || L("Pre-order now, delivered in 10–12 days", "এখনই প্রি-অর্ডার করুন, ১০–১২ দিনে ডেলিভারি")}</span>`;
  } else {
    slot.innerHTML = `<span class="stock stock--out">${L("Coming soon", "শীঘ্রই আসছে")}</span><a class="btn ${style}" href="${NOTIFY_URL}" target="_blank" rel="noopener">${L("Get notified", "আপডেট পান")}</a>`;
  }
});

document.querySelectorAll("[data-pill]").forEach((el) => {
  const p = PRODUCTS[el.dataset.pill];
  if (p) el.textContent = { buy: L("Order now", "অর্ডার করুন"), preorder: L("Pre-order", "প্রি-অর্ডার"), soon: L("Soon", "শীঘ্রই") }[p.status];
});

/* ---- Nav ---- */
const nav = document.getElementById("nav");
const toggle = document.getElementById("navToggle");
const hero = document.querySelector(".hero");
const onScroll = () => {
  const limit = hero ? hero.offsetTop + hero.offsetHeight - 80 : 40;
  nav.classList.toggle("is-scrolled", window.scrollY > limit || nav.classList.contains("is-open"));
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
toggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? L("Close", "বন্ধ") : L("Menu", "মেনু");
  onScroll();
});
document.querySelectorAll(".nav__links a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle?.setAttribute("aria-expanded", "false");
    if (toggle) toggle.textContent = L("Menu", "মেনু");
    onScroll();
  })
);

/* ---- The eyes in "big mood" ---- */
const pupils = [...document.querySelectorAll(".eye__pupil")];
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (pupils.length && !reduce) {
  const look = (x, y) => {
    pupils.forEach((p) => {
      const r = p.parentElement.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const max = r.width * 0.22;
      const k = Math.min(1, d / 400);
      p.style.setProperty("--px", `${(dx / d) * max * k}px`);
      p.style.setProperty("--py", `${(dy / d) * max * 0.9 * k}px`);
    });
  };
  window.addEventListener("pointermove", (e) => look(e.clientX, e.clientY), { passive: true });

  // touch screens have no cursor: glance around on their own
  if (!window.matchMedia("(hover: hover)").matches) {
    const spots = [[0, 0], [-1, 0], [1, -0.4], [0, 0.6], [1, 0]];
    let i = 0;
    setInterval(() => {
      const [sx, sy] = spots[i++ % spots.length];
      pupils.forEach((p) => {
        const w = p.parentElement.offsetWidth * 0.22;
        p.style.setProperty("--px", `${sx * w}px`);
        p.style.setProperty("--py", `${sy * w}px`);
      });
    }, 1600);
  }

  const blink = () => {
    pupils.forEach((p) => p.style.setProperty("--blink", "0.08"));
    setTimeout(() => pupils.forEach((p) => p.style.setProperty("--blink", "1")), 130);
    setTimeout(blink, 2400 + Math.random() * 3200);
  };
  setTimeout(blink, 1800);
}

const y = document.getElementById("year");
if (y) y.textContent = new Date().getFullYear();

/* ---- Reels: muted autoplay in view, tap for sound, chapter buttons ---- */
const reels = [...document.querySelectorAll(".reel__video")];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const userStarted = new WeakSet();   // videos the visitor started or unmuted themselves

const setSoundState = (video) => {
  const btn = document.querySelector(`[data-play="${video.id}"]`);
  if (btn) btn.hidden = !video.muted;
};
const startReel = (video, from) => {
  if (!video) return;
  reels.forEach((v) => { if (v !== video) { v.pause(); v.muted = true; setSoundState(v); } });
  if (typeof from === "number") video.currentTime = from;
  video.muted = false;
  userStarted.add(video);
  video.play().catch(() => {});
  setSoundState(video);
};
document.querySelectorAll("[data-play]").forEach((btn) =>
  btn.addEventListener("click", () => startReel(document.getElementById(btn.dataset.play)))
);
document.querySelectorAll("[data-seek]").forEach((btn) =>
  btn.addEventListener("click", () => startReel(document.getElementById(btn.dataset.target), Number(btn.dataset.seek)))
);
reels.forEach((v) => {
  v.muted = true;
  v.loop = true;
  v.addEventListener("volumechange", () => { if (!v.muted) userStarted.add(v); setSoundState(v); });
});

// play muted while on screen, pause when scrolled away
if (!reduceMotion && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        if (v.paused && (v.muted || !userStarted.has(v))) v.play().catch(() => {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }, { threshold: 0.5 });
  reels.forEach((v) => io.observe(v));
}

/* ---- Pay first: prefilled WhatsApp message (we reply with the Bangla QR) ---- */
const payCalc = document.querySelector(".pay__calc");
if (payCalc) {
  const update = () => {
    const shell = payCalc.querySelector('input[name="payShell"]:checked').value;
    const who = payCalc.querySelector('input[name="payFor"]:checked').value;
    const msg = BN
      ? `হাই Xenon, আমি একটা ${shell} আগে পেমেন্ট করে নিতে চাই।\nনাম: \nফোন: \nকার জন্য: ${who === "myself" ? "নিজের জন্য" : "উপহার হিসেবে"}`
      : `Hi Xenon, I wanna pay first for a ${shell}.\nName: \nPhone: \nIt's for: ${who}`;
    document.getElementById("payWhatsApp").href = "https://wa.me/8801410975319?text=" + encodeURIComponent(msg);
  };
  payCalc.addEventListener("change", update);
  update();
}
/* ---- TofuBot countdown: set the launch time here, e.g. "2027-01-15T20:00:00+06:00". Empty = shows "--" ---- */
const TOFUBOT_LAUNCH = "2027-01-01T00:00:00+06:00";
const cd = document.getElementById("countdown");
if (cd && TOFUBOT_LAUNCH) {
  const end = new Date(TOFUBOT_LAUNCH).getTime();
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    const left = Math.max(0, end - Date.now());
    const s = Math.floor(left / 1000);
    const v = { d: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
    cd.querySelectorAll("[data-cd]").forEach((el) => { el.textContent = pad(v[el.dataset.cd]); });
    if (left > 0) setTimeout(tick, 1000);
  };
  tick();
}

/* ---- TofuBot pre-order pop-up: keeps people on the site ---- */
const po = document.getElementById("preorder");
if (po && typeof po.showModal === "function") {
  const frame = po.querySelector("iframe");
  document.querySelectorAll("[data-preorder]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (!frame.src) frame.src = frame.dataset.src;
      po.showModal();
      document.body.style.overflow = "hidden";
    })
  );
  const close = () => po.close();
  po.querySelectorAll("[data-po-close]").forEach((b) => b.addEventListener("click", close));
  po.addEventListener("click", (e) => { if (e.target === po) close(); });
  po.addEventListener("close", () => { document.body.style.overflow = ""; });
}
