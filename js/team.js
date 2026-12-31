/* Team preview: a page that isn't public yet, locked with a password.
   The files in team/ are encrypted (AES-256-GCM). The password itself is not stored anywhere on this site;
   it is turned into the key in the visitor's browser, and a wrong password simply can't open the files. */
(() => {
  const link = document.querySelector("[data-team]");
  if (!link) return;
  const bn = document.documentElement.lang === "bn";
  const T = (en, b) => (bn ? b : en);
  const base = link.dataset.src;
  const STORE = "xenon-team-key";
  const saved = { get: () => { try { return sessionStorage.getItem(STORE); } catch { return null; } },
                  set: (v) => { try { v ? sessionStorage.setItem(STORE, v) : sessionStorage.removeItem(STORE); } catch { /* private mode */ } } };
  const hex = (s) => Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16));
  const toHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const clean = (s) => s.trim().toLowerCase().replace(/[\s_-]+/g, "-");

  const useKey = (raw) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const keyFrom = async (password) => {
    const { salt, iter } = await (await fetch(base + "key.json")).json();
    const pw = await crypto.subtle.importKey("raw", new TextEncoder().encode(clean(password)), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: hex(salt), iterations: iter }, pw, 256);
  };
  const unlock = async (key, file, fresh) => {
    const r = await fetch(base + file, fresh ? { cache: "no-cache" } : {});
    if (!r.ok) throw new Error("network");
    const d = new Uint8Array(await r.arrayBuffer());
    try { return await crypto.subtle.decrypt({ name: "AES-GCM", iv: d.subarray(0, 12) }, key, d.subarray(12)); }
    catch { throw new Error("password"); }
  };

  const show = async (raw) => {
    const key = await useKey(raw);
    const page = JSON.parse(new TextDecoder().decode(await unlock(key, "page.bin", true)));
    saved.set(toHex(raw));
    const urls = {};
    const photo = (name) => (urls[name] ??= unlock(key, page.files[name]).then((b) => URL.createObjectURL(new Blob([b], { type: "image/webp" })))
      .catch((e) => { delete urls[name]; throw e; }));

    const css = document.createElement("style");
    css.textContent = page.css;
    document.head.append(css);
    const next = new DOMParser().parseFromString((bn && page.main_bn) || page.main, "text/html").querySelector("main");
    const main = document.getElementById("main");
    // keep the same hero element, because the menu bar follows it
    const hero = main.querySelector(".hero"), newHero = next.querySelector(".hero");
    hero.removeAttribute("style");
    hero.className = newHero.className;
    hero.replaceChildren(...newHero.childNodes);
    newHero.remove();
    main.append(...next.childNodes);
    main.className = next.className;

    const note = document.createElement("div");
    note.className = "tm-note";
    note.innerHTML = `${T("<p><strong>Team preview.</strong> Customers still see the coming soon page.</p>", "<p><strong>টিম প্রিভিউ।</strong> কাস্টমাররা এখনো \"শীঘ্রই আসছে\" পেজটাই দেখছে।</p>")}<button type="button">${T("Close preview", "প্রিভিউ বন্ধ করুন")}</button>`;
    note.querySelector("button").addEventListener("click", () => { saved.set(null); location.href = location.pathname; });
    document.body.prepend(note);
    document.title = "Zen Lamp (team preview) | Xenon Industries";
    window.initProduct(main, photo);
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("scroll"));
  };

  /* the password box */
  const box = document.createElement("dialog");
  box.className = "tm-box";
  box.setAttribute("aria-labelledby", "tmTitle");
  box.innerHTML = `<form method="dialog">
    <h2 class="display h3" id="tmTitle">${T("team preview", "টিম প্রিভিউ")}</h2>
    <p>${T("This page isn't public yet. Type the team password to see it.", "এই পেজটা এখনো সবার জন্য চালু হয়নি। দেখতে টিমের পাসওয়ার্ড লিখুন।")}</p>
    <label for="tmPass">${T("Password", "পাসওয়ার্ড")}</label>
    <input id="tmPass" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required />
    <label class="tm-show"><input type="checkbox" id="tmShow" /> ${T("Show password", "পাসওয়ার্ড দেখান")}</label>
    <p class="tm-err" role="alert"></p>
    <div class="tm-row"><button type="submit" class="btn btn--ink">${T("Open preview", "প্রিভিউ খুলুন")}</button><button type="button" class="tm-cancel">${T("Cancel", "বাতিল")}</button></div>
  </form>`;
  document.body.append(box);
  const input = box.querySelector("#tmPass"), err = box.querySelector(".tm-err"), go = box.querySelector("[type=submit]");
  const ask = () => { err.textContent = ""; box.showModal(); input.focus(); };
  link.addEventListener("click", (e) => { e.preventDefault(); ask(); });
  box.querySelector(".tm-cancel").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.querySelector("#tmShow").addEventListener("change", (e) => { input.type = e.target.checked ? "text" : "password"; });
  box.querySelector("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (go.disabled) return;
    const label = go.textContent;
    err.textContent = ""; go.disabled = true; go.textContent = T("Opening…", "খুলছে…");
    try { await show(await keyFrom(input.value)); box.close(); input.value = ""; }
    catch (x) {
      err.textContent = x.message === "password"
        ? T("That password isn't right. Check it and try again.", "পাসওয়ার্ডটা মিলছে না। আরেকবার দেখে লিখুন।")
        : T("Couldn't load the preview. Check your internet and try again.", "প্রিভিউ লোড হলো না। ইন্টারনেট দেখে আবার চেষ্টা করুন।");
      input.select();
    }
    go.disabled = false; go.textContent = label;
  });

  const key = saved.get();
  if (key) show(hex(key)).catch(() => { saved.set(null); });
  else if (location.hash === "#team") ask();
})();
