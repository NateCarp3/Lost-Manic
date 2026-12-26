/* C2, the Lost Maniac intro-page assistant.
   It answers from the store's own catalogue (data.js) with simple keyword matching. Nothing is
   sent anywhere: the whole conversation stays in the visitor's browser. */
const pieces = PIECES;
const shop = document.querySelector(".cta").getAttribute("href");
const CONTACT = "https://www.lostmaniac.com/pages/contact";
const money = (n) => `$${n}`;
const link = (label, href) => ({ label, href });
const pieceLink = (p) => link(p.short, `${shop}#${p.id}`);

const WORDS = [
  ["nj-sunfade-pullover", ["pullover", "pull-over", "pull over"]],
  ["nj-sunfade-zip", ["zip", "zipper"]],
  ["last-good-year-ringer", ["ringer", "last good year", "1999"]],
  ["slub-cotton-tee", ["slub", "white tee", "cotton tee"]],
  ["girls-club-raglan", ["raglan", "girls club", "girl", "women", "apricot"]],
  ["nj-washed-sweatpants", ["sweatpants", "sweats", "pants", "joggers"]],
  ["raw-edge-shorts", ["shorts", "raw edge", "raw-edge"]],
];
const GROUPS = [
  [["hoodie", "hoody", "hoodies"], ["nj-sunfade-pullover", "nj-sunfade-zip"]],
  [["tee", "tees", "t-shirt", "tshirt", "shirt", "shirts"], ["last-good-year-ringer", "slub-cotton-tee", "girls-club-raglan"]],
  [["top", "tops"], pieces.filter((p) => p.kind === "Tops").map((p) => p.id)],
  [["bottom", "bottoms"], pieces.filter((p) => p.kind === "Bottoms").map((p) => p.id)],
];
const byId = Object.fromEntries(pieces.map((p) => [p.id, p]));
const has = (q, words) => words.some((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}([^a-z0-9]|$)`).test(q));

const find = (q) => {
  const exact = WORDS.filter(([, words]) => has(q, words)).map(([id]) => byId[id]);
  if (exact.length) return exact;
  const group = GROUPS.find(([words]) => has(q, words));
  return group ? group[1].map((id) => byId[id]) : [];
};

const describe = (p) => ({
  text: `${p.name} is ${money(p.price)}. ${p.text} It is ${p.gsm}, ${p.fit.toLowerCase()} fit, in ${p.color.toLowerCase()}, sizes ${p.sizes[0]} to ${p.sizes[p.sizes.length - 1]}.`,
  links: [link(`See the ${p.short}`, `${shop}#${p.id}`)],
});
const listing = (list, line) => ({ text: list.map(line).join("\n"), links: list.map(pieceLink) });

let last = null; // the piece the conversation is about

function answer(raw) {
  const q = raw.toLowerCase().replace(/[’']/g, "'").trim();
  const found = find(q);
  const wantsAll = has(q, ["everything", "all", "catalogue", "catalog", "sell", "pieces", "products", "collection", "line-up", "lineup", "what do you have"]);
  const about = found.length === 1 ? found[0] : found.length === 0 && !wantsAll && /\b(it|that|this one)\b/.test(q) ? last : null;
  if (about) last = about;
  const list = found.length > 1 ? found : pieces;

  if (has(q, ["size", "sizes", "sizing", "measurements", "size guide", "size chart"]) || /\b(xs|s|m|l|xl|2xl|xxl)\b/.test(q) && has(q, ["fit", "fits", "have", "come"])) {
    if (about) {
      const chart = about.cm ? " Its page has a size guide in inches and centimetres." : "";
      return { text: `The ${about.short} comes in ${about.sizes.join(", ")} and has a ${about.fit.toLowerCase()} fit.${chart}`, links: [link(`See the ${about.short}`, `${shop}#${about.id}`)] };
    }
    return listing(list, (p) => `${p.short}: ${p.sizes.join(", ")} (${p.fit.toLowerCase()} fit)`);
  }
  if (has(q, ["ship", "shipping", "delivery", "deliver", "postage"])) {
    return { text: "Shipping rates vary by product. You see the full shipping total at checkout before you pay.", links: [link("Go to the store", shop)] };
  }
  if (has(q, ["return", "returns", "refund", "refunds", "exchange", "exchanges"])) {
    return { text: "I don't have the returns policy, so I won't guess. The team can tell you through the contact page.", links: [link("Contact Lost Maniac", CONTACT)] };
  }
  if (has(q, ["contact", "email", "phone", "human", "person", "support", "help me"])) {
    return { text: "You can reach the team through the contact page.", links: [link("Contact Lost Maniac", CONTACT)] };
  }
  if (has(q, ["outfit", "fit together", "goes with", "go with", "wear with", "match", "pair", "build the fit", "build", "together", "wear"])) {
    const top = about && about.kind === "Tops" ? about : byId["nj-sunfade-pullover"];
    const bottom = about && about.kind === "Bottoms" ? about : byId["nj-washed-sweatpants"];
    return {
      text: `Try the ${top.short} with the ${bottom.short}. Together they are ${money(top.price + bottom.price)}. Build the fit in the store lets you swap either piece and adds both to your bag.`,
      links: [link("Build the fit", `${shop}#fit`), pieceLink(top), pieceLink(bottom)],
    };
  }
  if (has(q, ["heavy", "heaviest", "weight", "gsm", "thick", "warm", "warmest", "fabric", "material", "cotton", "made of"])) {
    if (about) return describe(about);
    const sorted = [...list].sort((a, b) => parseInt(b.gsm) - parseInt(a.gsm));
    return listing(sorted, (p) => `${p.short}: ${p.gsm}`);
  }
  if (has(q, ["cheap", "cheapest", "lowest", "under", "budget", "affordable"])) {
    const sorted = [...list].sort((a, b) => a.price - b.price);
    const under = q.match(/under \$?(\d+)/);
    const pick = under ? sorted.filter((p) => p.price < +under[1]) : sorted.slice(0, 3);
    if (!pick.length) return { text: `Nothing is under ${money(+under[1])}. The lowest price is the ${sorted[0].short} at ${money(sorted[0].price)}.`, links: [pieceLink(sorted[0])] };
    return listing(pick, (p) => `${p.short}: ${money(p.price)}`);
  }
  if (about) return describe(about);
  if (found.length > 1 || wantsAll || has(q, ["price", "prices", "cost", "how much"])) {
    return listing(list, (p) => `${p.short}: ${money(p.price)}`);
  }
  if (has(q, ["pay", "payment", "checkout", "check out", "buy", "order"])) {
    return { text: "Add pieces to your bag in the store. Checkout then runs through the Lost Maniac store, where you pay.", links: [link("Go to the store", shop)] };
  }
  if (has(q, ["who", "brand", "about", "where", "jersey", "lost maniac", "story"])) {
    return { text: "Lost Maniac is streetwear out of New Jersey. There are seven pieces right now: two hoodies, three tees, sweatpants and shorts.", links: [link("Go to the store", shop)] };
  }
  if (has(q, ["hi", "hey", "hello", "yo", "sup", "thanks", "thank you"])) {
    return { text: "Hey. Ask me about a piece, prices, sizes, fabric weight, shipping or what to wear together." };
  }
  return { text: "I can only answer from the catalogue: pieces, prices, sizes, fabric weight, shipping and outfits. For anything else, the team is on the contact page.", links: [link("Contact Lost Maniac", CONTACT)] };
}

/* ------------------------------------------------------------ the panel */
const panel = document.getElementById("c2");
const log = document.getElementById("c2-log");
const form = document.getElementById("c2-form");
const input = document.getElementById("c2-input");
const openBtn = document.getElementById("c2-open");
const closeBtn = document.getElementById("c2-close");

const say = (who, { text, links = [] }) => {
  const msg = document.createElement("div");
  msg.className = `c2-msg ${who}`;
  const p = document.createElement("p");
  p.textContent = text;
  msg.appendChild(p);
  if (links.length) {
    const row = document.createElement("div");
    row.className = "c2-links";
    links.forEach(({ label, href }) => {
      const a = document.createElement("a");
      a.textContent = label;
      a.href = href;
      if (/^https:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
      row.appendChild(a);
    });
    msg.appendChild(row);
  }
  log.appendChild(msg);
  log.scrollTop = log.scrollHeight;
};

const ask = (text) => {
  const q = text.trim();
  if (!q) return;
  say("you", { text: q });
  setTimeout(() => say("c2", answer(q)), 260);
};

const setOpen = (open) => {
  panel.classList.toggle("open", open);
  panel.inert = !open;
  panel.setAttribute("aria-hidden", String(!open));
  openBtn.setAttribute("aria-expanded", String(open));
  if (open) {
    if (!log.childElementCount) say("c2", { text: "I'm C2, the Lost Maniac assistant. Ask me about a piece, prices, sizes, fabric weight, shipping or what to wear together." });
    if (window.matchMedia("(pointer:fine)").matches) input.focus({ preventScroll: true });
  } else openBtn.focus({ preventScroll: true });
};

openBtn.addEventListener("click", () => setOpen(!panel.classList.contains("open")));
closeBtn.addEventListener("click", () => setOpen(false));
panel.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
form.addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); input.value = ""; });
panel.querySelectorAll("[data-ask]").forEach((b) => b.addEventListener("click", () => ask(b.dataset.ask)));
