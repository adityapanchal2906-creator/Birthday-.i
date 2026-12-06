const CONFIG = {name:"", from:"", age:"", photos:[], messages:[], letter:"", wish:"May this year bring you everything your heart wishes for."};

const $ = s => document.querySelector(s);
const colors = ["#f6578b", "#9660d6", "#3ecfae", "#f9b233", "#ff7a50"];
const rnd = (a, b) => a + Math.random() * (b - a);
let cur = 0, timers = [], popped = 0, raf = 0, shooting = false;

$("#fLetter").oninput = e => $("#cnt").textContent = e.target.value.length + "/2000";
const readFile = f => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });

$("#make").onclick = async () => {
  const name = $("#fName").value.trim(), from = $("#fFrom").value.trim(), age = $("#fAge").value.trim();
  const msgs = [...document.querySelectorAll(".fMsg")].map(i => i.value.trim()).filter(Boolean);
  const letter = $("#fLetter").value.trim();
  if (!name || !from || !age) return $("#err").textContent = "Naam, wish karne wale ka naam aur age zaroori hai";
  if (!msgs.length) return $("#err").textContent = "Kam se kam 1 balloon message likho";
  if (!letter) return $("#err").textContent = "Letter / message likho";
  $("#err").textContent = "";
  CONFIG.name = name; CONFIG.from = from; CONFIG.age = age;
  CONFIG.messages = msgs; CONFIG.letter = letter.slice(0, 2000);
  CONFIG.photos = (await Promise.all([...$("#fPhotos").files].slice(0, 4).map(thumb))).filter(Boolean);
  applyConfig();
  const link = location.href.split("#")[0] + "#d=" + await pack({ n: name, f: from, a: age, m: msgs, l: CONFIG.letter, p: CONFIG.photos });
  $("#linkBox").value = link;
  $("#linkNote").textContent = link.length > 9000 ? "⚠️ Link bahut lamba hai. Photos kam karo ya letter chhota karo." : "";
  go(8);
};

// photo ko gol-chhota (64px) banao taaki link me aa sake
function thumb(file) {
  return new Promise(res => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const S = 64, c = document.createElement("canvas"); c.width = c.height = S;
      const m = Math.min(img.width, img.height);
      c.getContext("2d").drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
      URL.revokeObjectURL(u);
      let d = c.toDataURL("image/webp", .45);
      if (!d.startsWith("data:image/webp")) d = c.toDataURL("image/jpeg", .45);
      res(d);
    };
    img.onerror = () => res(null);
    img.src = u;
  });
}

function applyConfig() {
  document.querySelectorAll("[data-name]").forEach(e => e.textContent = CONFIG.name);
  document.querySelectorAll("[data-from]").forEach(e => e.textContent = CONFIG.from);
  document.querySelectorAll("[data-age]").forEach(e => e.textContent = CONFIG.age);
  $("#wish").textContent = CONFIG.wish;
}

/* ---------- share link: data link ke andar hi rehta hai ---------- */
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function pack(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (window.CompressionStream) {
    const out = new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw")));
    return "1" + b64(new Uint8Array(await out.arrayBuffer()));
  }
  return "0" + b64(raw);
}
async function unpack(t) {
  let raw = unb64(t.slice(1));
  if (t[0] === "1") raw = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  return JSON.parse(new TextDecoder().decode(raw));
}
$("#cpy").onclick = async () => {
  const box = $("#linkBox");
  try { await navigator.clipboard.writeText(box.value); } catch (e) { box.select(); document.execCommand("copy"); }
  $("#cpy").textContent = "Copy ho gaya ✓";
  setTimeout(() => $("#cpy").textContent = "Link copy karo", 2000);
};
$("#wa").onclick = () => {
  const msg = `🎁 ${CONFIG.name} ke liye ek surprise hai! Kholo:\n${$("#linkBox").value}`;
  if (navigator.share) navigator.share({ text: msg }).catch(() => {});
  else window.open("https://wa.me/?text=" + encodeURIComponent(msg));
};
$("#prev").onclick = () => go(1);

// link se khula to seedha surprise shuru
if (location.hash.startsWith("#d=")) {
  $("#s0").classList.remove("on");
  unpack(location.hash.slice(3)).then(d => {
    Object.assign(CONFIG, { name: d.n, from: d.f, age: d.a, messages: d.m, letter: d.l, photos: d.p || [] });
    applyConfig(); go(1);
  }).catch(() => $("#s0").classList.add("on"));
}

// stars
for (let i = 0; i < 40; i++) {
  const s = document.createElement("i");
  s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${Math.random() * 3}s`;
  $("#stars").appendChild(s);
}

/* ---------- helpers ---------- */
// particles: items = emojis or "#color" dots
function burst(x, y, items, n = 12, dist = 110, up = 0) {
  for (let i = 0; i < n; i++) {
    const e = document.createElement("b"), it = items[i % items.length];
    if (it[0] === "#") { e.className = "dot"; e.style.background = it; } else e.textContent = it;
    e.style.left = x + "px"; e.style.top = y + "px";
    $("#fx").appendChild(e);
    const a = rnd(0, 6.28), d = dist * rnd(.5, 1.2);
    e.animate([
      { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d + 40 - up}px)) scale(.2) rotate(${rnd(-300, 300)}deg)`, opacity: 0 }
    ], { duration: rnd(900, 1500), easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = () => e.remove();
  }
}
// split text into animated letters
function split(el) {
  let i = 0; const out = [];
  el.childNodes.forEach(n => {
    if (n.nodeType === 3) [...n.textContent].forEach(c => {
      const s = document.createElement("span"); s.className = "ch"; s.textContent = c;
      const d = i++ * 70; s.style.animationDelay = `${d}ms,${d + 900}ms`; out.push(s);
    }); else out.push(n.cloneNode());
  });
  el.replaceChildren(...out);
}
split($("#s2 h1")); split($("#s7 h1"));

// floating hearts in background
setInterval(() => {
  if (![0, 4, 5, 6, 7].includes(cur)) return;
  const h = document.createElement("u");
  h.textContent = ["💗", "💖", "💕", "✨"][Math.floor(rnd(0, 4))];
  h.style.cssText = `left:${rnd(0, 100)}%;font-size:${rnd(12, 26)}px;--dx:${rnd(-40, 40)}px;animation-duration:${rnd(6, 10)}s`;
  $("#bg").appendChild(h);
  setTimeout(() => h.remove(), 10500);
}, 600);

function go(n) {
  document.querySelectorAll(".s").forEach(e => e.classList.remove("on"));
  $("#s" + n).classList.add("on");
  cur = n;
  timers.forEach(clearInterval); timers = [];
  if (n === 3) buildTree();
  if (n === 5) buildBalloons();
  if (n === 7) finale();
}

/* ---------- 1: bow & arrow ---------- */
function resetS1() {
  shooting = false;
  $("#archer").classList.remove("pull", "shot");
  const ar = $("#arrow"); ar.style.transition = ""; ar.style.transform = ""; ar.style.opacity = "";
  $("#heart").classList.remove("broke", "hit");
}
$("#s1").onclick = () => {
  startSong();
  if (shooting) return; shooting = true;
  const a = $("#archer"), arrow = $("#arrow"), heart = $("#heart");
  const ar = arrow.getBoundingClientRect(), hr = heart.getBoundingClientRect();
  const dy = hr.top + hr.height / 2 - ar.top;
  a.classList.add("pull");
  setTimeout(() => {
    a.classList.remove("pull"); a.classList.add("shot");
    arrow.style.transition = "transform .35s cubic-bezier(.5,0,.9,.5)";
    arrow.style.transform = `translateY(${dy}px)`;
  }, 900);
  setTimeout(() => {
    heart.classList.add("hit");
    if (navigator.vibrate) navigator.vibrate(40);
    burst(hr.left + hr.width / 2, hr.top + hr.height / 2, ["💗", "💔", "#ff3d7f", "#ff9ec0", "#ffd1e0"], 22, 150);
  }, 1280);
  setTimeout(() => { heart.classList.add("broke"); arrow.style.transition = "opacity .5s"; arrow.style.opacity = 0; }, 1500);
  setTimeout(() => go(2), 2800);
};
/* 2, 3 */
$("#s2").onclick = () => go(3);
$("#s3").onclick = () => go(4);

function buildTree() {
  const t0 = performance.now();
  const c = $("#canopy");
  if (!c.children.length) {
    const hearts = ["💗", "💖", "💛", "🧡", "🩷"];
    for (let i = 0; i < 90; i++) {
      const t = rnd(0, 6.28), r = Math.sqrt(Math.random());
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const el = document.createElement("span");
      el.textContent = hearts[i % 5];
      el.style.left = 130 + x * 8 * r + "px";
      el.style.top = 105 + y * 7 * r + "px";
      const d = 1000 + i * 15;
      el.style.animationDelay = `${d}ms,${d + 600}ms`;
      c.appendChild(el);
    }
    CONFIG.photos.forEach((p, i) => {
      const im = document.createElement("img"); im.src = p; im.onerror = () => im.remove();
      const a = (i / CONFIG.photos.length) * 6.28;
      im.style.left = 125 + Math.cos(a) * 70 + "px";
      im.style.top = 90 + Math.sin(a) * 55 + "px";
      im.style.animationDelay = 2.4 + i * 0.3 + "s";
      c.appendChild(im);
    });
  }
  // falling hearts from the tree
  timers.push(setInterval(() => {
    if (cur !== 3 || performance.now() - t0 < 2600) return;
    const r = c.getBoundingClientRect(), e = document.createElement("b");
    e.textContent = "💗"; e.style.left = r.left + rnd(40, 240) + "px"; e.style.top = r.top + rnd(60, 160) + "px";
    $("#fx").appendChild(e);
    e.animate([{ transform: "translateY(0) rotate(0)", opacity: 1 }, { transform: `translate(${rnd(-40, 40)}px,${rnd(160, 260)}px) rotate(${rnd(-120, 120)}deg)`, opacity: 0 }], { duration: 3500, easing: "ease-in" }).onfinish = () => e.remove();
  }, 600));
}

/* ---------- 4: cake ---------- */
$("#s4").onclick = () => {
  const f = $("#flame");
  if (f.classList.contains("off")) return;
  f.classList.add("off"); $("#cake").classList.add("out");
  const r = f.getBoundingClientRect();
  burst(r.left + 8, r.top + 8, ["#ffffff66", "#ffffff33"], 8, 25, 90);
  $("#cakeTxt").textContent = "wish maangi? 🤫";
  setTimeout(() => { confetti(true); burst(innerWidth / 2, r.top, ["✨", "🎉", "💖", "#f9b233", "#f94d85"], 26, 170); }, 600);
  setTimeout(() => go(5), 2800);
};

/* ---------- 5: balloons ---------- */
function buildBalloons() {
  const box = $("#balloons");
  if (box.children.length) return;
  $("#balTxt").textContent = `${CONFIG.messages.length} balloons. Tap to pop, each holds a reason you're loved.`;
  CONFIG.messages.forEach((m, i) => {
    const b = document.createElement("div");
    b.className = "bal";
    b.style.background = colors[i % 5];
    b.style.animationDelay = `${i * .25}s,${1.3 + i * .25}s`;
    b.onclick = e => {
      e.stopPropagation();
      if (b.classList.contains("pop")) return;
      const r = b.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, [colors[i % 5], "#fff", "💗", colors[i % 5]], 16, 90);
      b.classList.add("pop");
      setTimeout(() => b.remove(), 300);
      const it = document.createElement("div");
      it.className = "item";
      it.innerHTML = `<small>REASON NO. ${++popped} 💗</small>`;
      it.append(m);
      $("#list").appendChild(it);
      it.scrollIntoView({ behavior: "smooth", block: "nearest" });
      if (popped === CONFIG.messages.length) $("#balNext").hidden = false;
    };
    box.appendChild(b);
  });
}
$("#balNext").onclick = () => go(6);

/* ---------- 6: letter ---------- */
$("#seal").onclick = () => {
  const env = $("#env");
  if (env.classList.contains("open")) return;
  env.classList.add("open"); $("#envHint").textContent = "";
  const r = env.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + 50, ["✨", "💖", "#e9b04d"], 16, 100);
  setTimeout(() => { $("#letter").hidden = false; typeLetter(); }, 1700);
};
function typeLetter() {
  const el = $("#letterText"), txt = CONFIG.letter; let i = 0;
  const step = Math.max(1, Math.ceil(txt.length / 350));
  el.textContent = "";
  const t = setInterval(() => {
    i += step; el.textContent = txt.slice(0, i); el.scrollTop = el.scrollHeight;
    if (i >= txt.length) clearInterval(t);
  }, 30);
  timers.push(t);
  el.onclick = () => { clearInterval(t); el.textContent = txt; };
}
$("#lh").onclick = () => { $("#letter").hidden = true; go(7); };

/* ---------- 7: finale ---------- */
function finale() {
  confetti();
  [[.25, .3], [.75, .25], [.5, .45]].forEach(([x, y], i) => setTimeout(() => {
    if (cur === 7) burst(innerWidth * x, innerHeight * y, ["#f94d85", "#e9b04d", "#fff", "#b86fd6", "#22c3d6"], 26, 150);
  }, 500 + i * 500));
  timers.push(setInterval(() => burst(rnd(40, innerWidth - 40), rnd(80, innerHeight * .6), ["✨", "💖", "⭐"], 6, 70), 1100));
}
$("#again").onclick = () => {
  cancelAnimationFrame(raf);
  $("#conf").getContext("2d").clearRect(0, 0, 9999, 9999);
  resetS1();
  $("#flame").classList.remove("off"); $("#cake").classList.remove("out");
  $("#cakeTxt").textContent = "tap the candle to blow it out…";
  $("#balloons").innerHTML = ""; $("#list").innerHTML = ""; $("#balNext").hidden = true; popped = 0;
  $("#env").classList.remove("open"); $("#envHint").textContent = "TAP THE SEAL TO OPEN"; $("#letter").hidden = true;
  go(1);
};

function confetti(short) {
  cancelAnimationFrame(raf);
  const cv = $("#conf"), cx = cv.getContext("2d");
  cv.width = innerWidth; cv.height = innerHeight;
  const cols = ["#f94d85", "#fff", "#b86fd6", "#e9b04d", "#22c3d6"];
  const ps = Array.from({ length: 100 }, () => ({
    x: rnd(0, cv.width), y: -rnd(0, cv.height),
    w: rnd(6, 14), h: rnd(4, 8), v: rnd(2, 5), c: cols[Math.floor(rnd(0, 5))], r: rnd(0, 6)
  }));
  let f = 0;
  (function draw() {
    cx.clearRect(0, 0, cv.width, cv.height);
    ps.forEach(p => {
      p.y += p.v; p.r += 0.1; p.x += Math.sin(p.y / 30 + p.r) * 1.2;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
      cx.fillStyle = p.c; cx.fillRect(0, 0, p.w, p.h); cx.restore();
      if (p.y > cv.height && !short) p.y = -10;
    });
    if (++f < (short ? 160 : 1e6)) raf = requestAnimationFrame(draw);
    else cx.clearRect(0, 0, cv.width, cv.height);
  })();
}

/* ---------- song: pehli tap par shuru, 🔊 se band/chalu ---------- */
const song = new Audio(encodeURI("blue (instrumental) - yung kai.m4a"));
song.loop = true; song.volume = 0.7;
let songOn = false;
function startSong() {
  if (songOn) return; songOn = true;
  song.play().then(() => { $("#snd").hidden = false; }).catch(() => { songOn = false; });
}
$("#snd").onclick = () => {
  if (song.paused) { song.play(); $("#snd").textContent = "🔊"; }
  else { song.pause(); $("#snd").textContent = "🔇"; }
};
