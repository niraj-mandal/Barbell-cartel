const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Enquiry form: turns the answers into a WhatsApp message. The number is the one on Google Maps: confirm with the gym that it's on WhatsApp.
const message = (name, goal, time) => `Hi! I'm ${name.trim()}. I'm interested in ${goal === "Gym membership" ? "a gym membership" : goal.toLowerCase()} and would train in the ${time.toLowerCase()}. Please share prices and timings.`;
console.assert(message(" Asha ", "Calisthenics", "Evening") === "Hi! I'm Asha. I'm interested in calisthenics and would train in the evening. Please share prices and timings.", "enquiry message is wrong");
const ask = $(".ask"), nameBox = ask.elements.name;
nameBox.addEventListener("input", () => nameBox.setCustomValidity(nameBox.value.trim() ? "" : "Enter your name"));
ask.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = new FormData(ask);
  open(ask.action + "?text=" + encodeURIComponent(message(d.get("name"), d.get("goal"), d.get("time"))), "_blank", "noopener");
});

// Links that open the form with an answer already picked
$$("[data-goal]").forEach((a) => a.addEventListener("click", () => { ask.elements.goal.value = a.dataset.goal; }));

// Phone menu
const nav = $(".nav"), menuBtn = $(".menu-btn");
const menu = (on) => { nav.classList.toggle("menu-open", on); menuBtn.setAttribute("aria-expanded", on); menuBtn.textContent = on ? "Close" : "Menu"; };
menuBtn.addEventListener("click", () => menu(!nav.classList.contains("menu-open")));
nav.addEventListener("click", (e) => e.target.closest("a") && menu(false));
document.addEventListener("click", (e) => nav.contains(e.target) || menu(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("menu-open")) { menu(false); menuBtn.focus(); } });

// Phone bar: only while neither the hero buttons nor the join section are on screen.
const bar = $(".bar"), seen = new Set();
const barWatch = new IntersectionObserver((es) => {
  es.forEach((e) => seen[e.isIntersecting ? "add" : "delete"](e.target));
  bar.inert = seen.size > 0;
});
[$(".hero .actions"), $(".join")].forEach((el) => barWatch.observe(el));

// Programs: a line wipes the next program in. Pointing at a name shows it. Left alone, they play in order:
// the bar under the current name is the timer, and it stops for good once you pick one yourself.
const panels = $$(".panel"), line = $(".line"), list = $(".list"), names = $$("input", list);
let layer = 1, current = 0, hoverWait;
const show = (i) => {
  if (i === current) return;
  current = i;
  names[i].checked = true;
  panels.forEach((p, n) => p.classList.toggle("on", n === i));
  panels[i].style.zIndex = ++layer;
  if (still) return;
  const t = { duration: 750, easing: "cubic-bezier(.65,0,.2,1)" };
  panels[i].animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], t);
  line.animate([{ left: "0%", opacity: 1 }, { left: "100%", opacity: 1 }], t);
};
const stopAuto = () => { list.classList.remove("auto"); $(".screen").setAttribute("aria-live", "polite"); };
names.forEach((r, i) => {
  r.addEventListener("change", () => { stopAuto(); show(i); });
  r.addEventListener("click", stopAuto);
  // A short wait, so sweeping the mouse across the list doesn't set off every photo.
  r.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hoverWait = setTimeout(show, 90, i); });
  r.addEventListener("pointerleave", () => clearTimeout(hoverWait));
});
if (still) stopAuto();
else {
  list.classList.add("auto");
  list.addEventListener("animationend", () => show((current + 1) % names.length));
  new IntersectionObserver(([e]) => list.classList.toggle("seen", e.isIntersecting), { threshold: .5 }).observe($(".screen"));
}

// Lights that come on once, when you reach them.
const lights = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("lit"); lights.unobserve(e.target); }
}), { rootMargin: "0px 0px -25% 0px" });
$$(".day").forEach((el) => lights.observe(el));

// Scrolling pulls the two words apart, then opens the photo of the room to full width.
if (!still) {
  const hero = $(".hero"), room = $(".room");
  const draw = () => {
    hero.style.setProperty("--go", Math.min(1, scrollY / hero.offsetHeight));
    const seen = 1 - room.getBoundingClientRect().top / innerHeight;
    room.style.setProperty("--in", Math.min(1, Math.max(0, seen)));
  };
  addEventListener("scroll", () => requestAnimationFrame(draw), { passive: true });
  draw();
}

// Open or closed, always in Bengaluru time. shortcut: weekly hours only, add a holiday list if the gym closes on some days.
const HOURS = [[7, 19], [5, 23], [5, 23], [5, 23], [5, 23], [5, 23], [5, 23]]; // Sunday first
const clock = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const status = (day, m) => {
  const [from, to] = HOURS[day];
  if (m < from * 60) return [false, "Closed, opens " + clock(from)];
  if (m >= to * 60) return [false, "Closed, opens " + clock(HOURS[(day + 1) % 7][0])];
  return [true, m >= to * 60 - 60 ? "Open now, closing soon" : "Open now, until " + clock(to)];
};
console.assert(!status(1, 299)[0] && status(1, 300)[0] && !status(0, 1140)[0] && status(0, 1140)[1].endsWith("5 AM") && status(6, 1380)[1].endsWith("7 AM"), "opening hours are wrong");
function tick() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday), h = +parts.hour, m = +parts.minute;
  const mins = h * 60 + m, [open, text] = status(day, mins), now = $(".now"), box = $(".day");
  HOURS[day].forEach((hour, i) => {
    box.style.setProperty(i ? "--to" : "--from", (hour / 24) * 100 + "%");
    $(i ? "[data-to]" : "[data-from]").textContent = clock(hour);
  });
  document.body.classList.toggle("is-open", open);
  $$("[data-status]").forEach((el) => (el.textContent = text));
  $(".nav-status .short").textContent = text.split(",")[0];
  now.hidden = false;
  now.style.left = (mins / 1440) * 100 + "%";
  $("b", now).textContent = `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}
tick();
setInterval(tick, 30000);

// Photo tour cards: the set shows four times, so even a very wide screen never reaches the end.
const tour = $(".tour"), row = $(".tour-row");
if (!still) {
  const cards = [...row.children];
  for (const card of [...cards, ...cards, ...cards]) {
    const copy = card.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    row.append(copy);
  }
  tour.classList.add("go");

  // Hold and slide: dragging moves the drift's own clock, so it carries on from wherever you let go.
  const [drift] = row.getAnimations(), lap = drift.effect.getTiming().duration;
  const slide = (px) => {
    drift.currentTime = (((drift.currentTime - (px / (row.offsetWidth / 4)) * lap) % lap) + lap) % lap;
  };
  let held = false, lastX = 0, lastT = 0, speed = 0; // speed in px per ms
  row.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || held) return;
    held = true;
    lastX = e.clientX;
    lastT = e.timeStamp;
    speed = 0;
    row.setPointerCapture(e.pointerId);
    row.classList.add("held");
  });
  row.addEventListener("pointermove", (e) => {
    if (!held || !row.hasPointerCapture(e.pointerId)) return;
    const px = e.clientX - lastX;
    slide(px);
    speed = 0.6 * (px / Math.max(1, e.timeStamp - lastT)) + 0.4 * speed;
    lastX = e.clientX;
    lastT = e.timeStamp;
  });
  // A flick glides to a stop, then the drift takes over again.
  row.addEventListener("lostpointercapture", (e) => {
    held = false;
    row.classList.remove("held");
    if (e.timeStamp - lastT > 80) return;
    let before = performance.now();
    speed = Math.max(-1.5, Math.min(1.5, speed));
    requestAnimationFrame(function glide(now) {
      if (held || Math.abs(speed) < 0.03) return;
      const ms = Math.max(0, now - before);
      before = now;
      slide(speed * ms);
      speed *= Math.exp(-ms / 325);
      requestAnimationFrame(glide);
    });
  });
  row.addEventListener("dragstart", (e) => e.preventDefault());
}
// Lazy photos outside the row's edges would pop in late, so the first one to load brings the rest.
row.querySelector("img").addEventListener("load", () => row.querySelectorAll("img").forEach((img) => { img.loading = "eager"; }), { once: true });
