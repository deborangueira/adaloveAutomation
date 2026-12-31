const DATA = JSON.parse(document.getElementById('data').textContent);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const subjectColor = (name) => DATA.subjectColors[name] || null;

// Disciplinas are written as their sigla, as a paper abbreviates them; the full
// name stays in the <abbr> title (and is what screen readers get via it).
const SUBJECT_ABBR = {
  'Programação': 'PROG', 'Matemática': 'MAT', 'Negócios': 'NEG',
  'Liderança': 'LID', 'UX': 'UX', 'Orientação': 'ORI',
};
const subjectAbbr = (name) => SUBJECT_ABBR[name] || name;

// Tag — the one label component of the dashboard: the sigla in ink, with a
// small color square when it names a disciplina. Never a pill, never a stripe.
// `label` defaults to the disciplina; a label that is a known disciplina
// (Adalove sends "Programação" as an encontro label) is shown as its sigla.
function tag(label, subject, { swatch: withSwatch = true } = {}) {
  const t = el('span', 'tag');
  const name = subject || label;
  const color = withSwatch && name ? subjectColor(name) : null;
  if (color) {
    const swatch = el('span', 'tag-swatch');
    swatch.style.setProperty('--swatch', color);
    swatch.setAttribute('aria-hidden', 'true');
    t.appendChild(swatch);
  }
  if (SUBJECT_ABBR[label]) {
    const abbr = el('abbr', null, SUBJECT_ABBR[label]);
    abbr.title = label;
    t.appendChild(abbr);
  } else {
    t.appendChild(document.createTextNode(label));
  }
  return t;
}

function richHtml(container, html) {
  const wrap = el('div', 'rich');
  wrap.innerHTML = html || '';
  container.appendChild(wrap);
}

function plainText(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html || '';
  return (tmp.innerText || tmp.textContent || '').trim();
}

// Adalove descriptions are sometimes just "." or "-": text without a single
// letter or digit says nothing, so it counts as no description at all.
function hasContent(html) {
  return /[\p{L}\p{N}]/u.test(plainText(html));
}

function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand('copy'); } catch (e) { /* clipboard unavailable */ }
  document.body.removeChild(ta);
  done();
}

// The button holds both labels stacked in one grid cell (see copyButton),
// so its width never changes; .copied crossfades them. The timer lives on
// the button and restarts on every click, so a second click within 1.2s
// can't leave "Copiado!" stuck.
function copyText(text, btn) {
  const flag = (on) => {
    btn.classList.toggle('copied', on);
    const idle = btn.querySelector('.copy-label');
    const doneLabel = btn.querySelector('.copy-done');
    if (idle) idle.setAttribute('aria-hidden', String(on));
    if (doneLabel) doneLabel.setAttribute('aria-hidden', String(!on));
  };
  const done = () => {
    flag(true);
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => flag(false), 1200);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}

function downloadText(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = el('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Only adds the "Ver tudo" toggle (and the fade) when the collapsed body
// actually clips content — short items stay as-is, nothing to expand. Call
// this only once the containing tab is visible: a hidden (display:none)
// ancestor makes scrollHeight/clientHeight both read 0, so the overflow
// check would always come up empty.
// The collapsed height ends at a block boundary (the end of a paragraph or
// list that fits), so the fade always lands on running text and never on
// the next block's bold heading. A first block taller than the limit keeps
// the CSS limit, cutting inside its own text.
function collapsedHeight(body) {
  const limit = body.clientHeight;
  const top = body.getBoundingClientRect().top;
  const blocks = [...body.querySelectorAll('.rich > *')];
  let cut = 0;
  for (const b of blocks) {
    const bottom = b.getBoundingClientRect().bottom - top;
    if (bottom > limit) break;
    cut = bottom;
  }
  return cut >= 60 ? Math.ceil(cut) : limit;
}

function makeExpandable(body) {
  requestAnimationFrame(() => {
    if (body.scrollHeight <= body.clientHeight + 4) return;
    const collapsed = `${collapsedHeight(body)}px`;
    body.style.maxHeight = collapsed;
    body.classList.add('collapsible');
    const toggle = el('button', 'ver-mais-btn', 'Ver tudo');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    // The state lives in `expanded`; the .expanded class only drops the
    // fade mask, which stays on the edge that slides down while the text
    // unrolls and leaves when the height lands. The height follows a click
    // with the pointer (an accordion, the one place height animates), from
    // the height on screen, so a second click mid-way turns back smoothly.
    // After a key or with reduced motion it jumps, as before.
    let expanded = false;
    toggle.addEventListener('click', () => {
      expanded = !expanded;
      const startH = body.getBoundingClientRect().height; // read before cancelling
      body.getAnimations().forEach(a => a.cancel());
      toggle.textContent = expanded ? 'Ver menos' : 'Ver tudo';
      toggle.setAttribute('aria-expanded', String(expanded));
      body.style.maxHeight = expanded ? 'none' : collapsed;
      if (!expanded) body.classList.remove('expanded');
      if (!canAnimate() || reducedMotion()) {
        body.classList.toggle('expanded', expanded);
      } else {
        const endH = expanded ? body.scrollHeight : parseFloat(collapsed);
        const anim = body.animate([{ maxHeight: `${startH}px` }, { maxHeight: `${endH}px` }],
          { duration: T_MOVE, easing: EASE_OUT });
        // A cancelled animation never finishes, so the mask can't land wrong.
        if (expanded) anim.onfinish = () => body.classList.add('expanded');
      }
      // Folding a long text away with the page scrolled: bring the card
      // back under the header, at once.
      if (!expanded) {
        const card = body.closest('.content-card') || body;
        const top = card.getBoundingClientRect().top - headerHeight() - 16;
        if (top < 0) window.scrollBy(0, top);
      }
    });
    body.after(toggle);
  });
}

// A number written as data: its decimal comma gets its own span (styled in
// CSS), so the figure reads as one word and its text stays "4,90".
function numText(target, text) {
  String(text).split(/(,)/).forEach(part => {
    if (part === ',') target.appendChild(el('span', 'num-comma', ','));
    else if (part) target.appendChild(document.createTextNode(part));
  });
  return target;
}
const numEl = (cls, text) => numText(el('span', cls), text);

// ── Movimento ────────────────────────────────────────────────────────────
// Declared before any render: Prova renders at load and its content swap
// reads canAnimate, which would throw from the temporal dead zone if this
// block came later. All transform/opacity/clip-path (height only for the
// "Ver tudo" accordion) and under 300ms: the tab pill slides, a tab's
// content enters the first time and fades on later switches, the bars grow
// once, swapped content fades in. Nothing animates after a keyboard action,
// and with reduced motion only opacity is left.
let lastInput = 'pointer';
// The root carries the modality too, so CSS can drop its state transitions
// (tab colors, an edited grade's field) while the keyboard is in use.
document.addEventListener('pointerdown', () => {
  lastInput = 'pointer';
  document.documentElement.classList.remove('is-keyboard');
}, true);
document.addEventListener('keydown', () => {
  lastInput = 'keyboard';
  document.documentElement.classList.add('is-keyboard');
}, true);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canAnimate = () => lastInput === 'pointer' && typeof Element.prototype.animate === 'function';
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

const T_STATE = 180; // mirrors --t-state
const T_MOVE = 260;  // mirrors --t-move

// Shows new content with a fade on Apple's sheet curve (the --ease-drawer
// token), long enough to read as a transition and not a flicker. Fade only,
// never a bottom-up travel: tabs and swapped content stay in place. The fade
// starts from the opacity on screen: quick clicks in a row never blink down
// to empty, an interrupted swap resumes where it was. Nothing animates after
// a key. No fill: the end state is the element's own style, so cancelling
// never leaves it half-faded.
const EASE_SHEET = 'cubic-bezier(0.32, 0.72, 0, 1)'; // mirrors --ease-drawer
const T_SWAP = 280;
const T_SWAP_REDUCED = 240;
function fadeIn(node, from) {
  const running = node.getAnimations();
  // Read before cancelling: the value on screen, mid-fade included.
  const onScreen = running.length ? parseFloat(getComputedStyle(node).opacity) : null;
  running.forEach(a => a.cancel());
  if (!canAnimate()) return;
  const start = from ?? onScreen ?? 0;
  if (start >= 0.99) return;
  node.animate([{ opacity: start }, { opacity: 1 }], {
    duration: reducedMotion() ? T_SWAP_REDUCED : T_SWAP,
    easing: EASE_SHEET,
  });
}

// The sticky header's height, so a scroll lands the content below it.
const headerHeight = () => {
  const head = document.querySelector('.masthead');
  return head ? head.offsetHeight : 0;
};

// ── Componentes ──────────────────────────────────────────────────────────
// Small DOM factories shared by every tab, so each render function only
// describes *what* to show. Styling lives in style.css under the same names.

// Plus that turns into a minus when its <details> opens (CSS turns the
// vertical stroke 90° onto the horizontal one); same 2px round stroke as the
// other icons.
const ICON_DISCLOSURE = '<line class="disclosure-v" x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>';
const ICON_EXTERNAL = '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>';

function svgIcon(paths, cls, size = 13) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = paths;
  return svg;
}

// EmptyState — one look for "nothing here" across tabs. `compact` is the
// smaller italic variant used inside cards.
const ICON_EMPTY = '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>';

function emptyState(text, { compact = false } = {}) {
  if (compact) return el('p', 'empty-state compact', text);
  const box = el('div', 'empty-state');
  box.appendChild(svgIcon(ICON_EMPTY, 'empty-state-icon', 32));
  box.appendChild(el('p', null, text));
  return box;
}

// Adalove sends some captions in ALL CAPS; shown as a sentence they read
// calmer. Mixed-case captions are left exactly as written.
function sentenceCase(text) {
  if (!text || text !== text.toUpperCase() || !/[A-ZÀ-Ý]/.test(text)) return text;
  const lower = text.toLocaleLowerCase('pt-BR');
  return lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1);
}

// LinkItem — a row that opens in a new tab, with an icon saying so. Without
// a url it renders as plain text in the same box, keeping lists aligned.
function linkItem({ title, url, tooltip }) {
  const item = el(url ? 'a' : 'div', 'link-item');
  item.title = tooltip || title;
  item.appendChild(el('span', 'link-item-title', title));
  if (url) {
    item.href = url;
    item.target = '_blank';
    item.rel = 'noopener';
    item.appendChild(svgIcon(ICON_EXTERNAL, 'link-item-icon'));
    item.appendChild(el('span', 'sr-only', '(abre em nova aba)'));
  }
  return item;
}

function linkList(links) {
  const list = el('div', 'link-list');
  links.forEach(l => list.appendChild(linkItem(l)));
  return list;
}

// Raw URLs are hard to scan; show host + path and keep the full URL in the
// tooltip.
function prettyUrl(url) {
  try {
    const u = new URL(url);
    let path = decodeURIComponent(u.pathname).replace(/\/$/, '');
    // A short path (youtube.com/watch) means the query is what identifies it.
    if (path.length < 12 && u.search) path += u.search;
    const shortPath = path.length > 48 ? path.slice(0, 47) + '…' : path;
    return u.hostname.replace(/^www\./, '') + shortPath;
  } catch (e) {
    return url;
  }
}

function copyButton(label, getText) {
  const btn = el('button', 'copy-btn');
  btn.type = 'button';
  btn.setAttribute('aria-live', 'polite');
  const done = el('span', 'copy-done', 'Copiado!');
  done.setAttribute('aria-hidden', 'true');
  btn.append(el('span', 'copy-label', label), done);
  btn.addEventListener('click', () => copyText(getText(), btn));
  return btn;
}

// Swaps what a content pane shows (a sprint, a disciplina, a semana): the
// old content goes at once and the new one takes its place. `swap` is a
// user's pick (false for the first render): if the pane's top had scrolled
// above the header (a long sprint read to the end, then another picked in
// the sticky nav), the page jumps back to it. `fade` fades the new content
// in on the container, never per item; Prova and Projeto swap at once.
function swapContent(root, build, swap = true, { fade = true } = {}) {
  root.innerHTML = '';
  build();
  if (!swap) return;
  const top = root.getBoundingClientRect().top - headerHeight() - 16;
  if (top < 0) window.scrollBy(0, top);
  if (fade) fadeIn(root);
}

// ContentCard — title + copy button, optional meta line and a rich-text body
// that collapses when long. Appends to `root` itself because makeExpandable
// needs the card in the DOM to measure it.
// `subject` tints the card with that disciplina's color; `weight` shows the
// ponderada's points prominently. Copying keeps the caption as written.
function appendContentCard(root, { title, meta, html, subject, weight }) {
  const card = el('article', 'content-card');
  const body = hasContent(html) ? html : '';
  const head = el('div', 'content-card-head');
  head.appendChild(el('h3', null, sentenceCase(title)));
  const actions = el('div', 'content-card-actions');
  if (weight !== undefined && weight !== null) {
    const pts = el('span', 'weight-pill');
    pts.appendChild(el('strong', null, String(weight)));
    pts.appendChild(document.createTextNode(weight === 1 ? ' ponto' : ' pontos'));
    actions.appendChild(pts);
  }
  actions.appendChild(copyButton('Copiar', () => (body ? `${title}\n\n${plainText(body)}` : title)));
  head.appendChild(actions);
  card.appendChild(head);
  if (subject || meta) {
    const line = el('p', 'meta');
    if (subject) line.appendChild(tag(subject));
    if (meta) line.appendChild(el('span', null, meta));
    card.appendChild(line);
  }
  if (!body) {
    root.appendChild(card);
    return card;
  }
  const bodyEl = el('div', 'content-card-body');
  richHtml(bodyEl, body);
  card.appendChild(bodyEl);
  root.appendChild(card);
  makeExpandable(bodyEl);
  return card;
}

// Tablist — wires buttons as an ARIA tablist: only the selected tab is in
// the Tab order, arrow keys / Home / End move between tabs. `initial` is
// marked without calling onSelect, so callers can defer their first render.
function setupTablist(container, buttons, { label, orientation = 'horizontal', initial = 0, onSelect }) {
  container.setAttribute('role', 'tablist');
  container.setAttribute('aria-orientation', orientation);
  if (label) container.setAttribute('aria-label', label);

  const prevKeys = orientation === 'vertical' ? ['ArrowUp', 'ArrowLeft'] : ['ArrowLeft'];
  const nextKeys = orientation === 'vertical' ? ['ArrowDown', 'ArrowRight'] : ['ArrowRight'];

  const mark = (index) => buttons.forEach((b, i) => {
    const on = i === index;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  const select = (index) => { mark(index); onSelect(index); };

  buttons.forEach((b, i) => {
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.addEventListener('click', () => select(i));
    b.addEventListener('keydown', (e) => {
      const n = buttons.length;
      let target = null;
      if (prevKeys.includes(e.key)) target = (i - 1 + n) % n;
      else if (nextKeys.includes(e.key)) target = (i + 1) % n;
      else if (e.key === 'Home') target = 0;
      else if (e.key === 'End') target = n - 1;
      if (target === null) return;
      e.preventDefault();
      select(target);
      buttons[target].focus();
    });
  });

  mark(initial);
  return { select };
}

// SegmentPill — the tab pill's mechanism for the segmented controls
// (.kind-filter): a copy of the segments in the active style laid over the
// real ones and clipped to the chosen segment with clip-path: inset(…
// round 7px). On a pointer click the clip slides (260ms, ease-in-out), from
// the clip on screen when interrupted. It jumps after a key, with reduced
// motion and when the segments wrapped onto two rows. A control still in a
// hidden tab has no size: the ResizeObserver places the pill once it shows,
// and again on every resize. Call place() from onSelect (after the tablist
// marked the new segment).
function segmentPill(bar, buttons) {
  const indicator = el('div', 'seg-indicator');
  indicator.setAttribute('aria-hidden', 'true');
  indicator.inert = true;
  const highlight = el('div', 'seg-highlight');
  const items = buttons.map(b => highlight.appendChild(el('span', 'seg-highlight-item', b.textContent)));
  indicator.appendChild(highlight);
  bar.appendChild(indicator);
  bar.classList.add('has-pill');

  const clipFor = (b) => {
    const right = indicator.offsetWidth - b.offsetLeft - b.offsetWidth;
    const bottom = indicator.offsetHeight - b.offsetTop - b.offsetHeight;
    return `inset(${b.offsetTop}px ${right}px ${bottom}px ${b.offsetLeft}px round 7px)`;
  };

  function place(animate) {
    const target = buttons.find(b => b.classList.contains('active'));
    if (!target || !bar.offsetWidth) return;
    const placed = bar.classList.contains('pill-placed');
    // The value on screen right now, mid-flight included.
    const current = placed ? getComputedStyle(highlight).clipPath : null;
    highlight.getAnimations().forEach(a => a.cancel());
    items.forEach((item, i) => {
      const b = buttons[i];
      item.style.left = `${b.offsetLeft}px`;
      item.style.top = `${b.offsetTop}px`;
      item.style.width = `${b.offsetWidth}px`;
      item.style.height = `${b.offsetHeight}px`;
    });
    const to = clipFor(target);
    highlight.style.clipPath = to;
    bar.classList.add('pill-placed');
    const oneRow = buttons.every(b => b.offsetTop === buttons[0].offsetTop);
    if (!animate || !oneRow || !current || current === 'none' || current === to || reducedMotion()) return;
    highlight.animate([{ clipPath: current }, { clipPath: to }], { duration: T_MOVE, easing: EASE_IN_OUT });
  }

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => {
      if (!bar.isConnected) { observer.disconnect(); return; }
      place(false);
    });
    observer.observe(bar);
  } else {
    window.addEventListener('resize', () => place(false));
    requestAnimationFrame(() => place(false));
  }
  return { place };
}

// NavList — the vertical menu beside each split view (Sprints, disciplinas,
// semanas), built from data on top of Tablist. With reduced motion this plain
// source list is what the three tabs show (see wheelNav below). No visible
// label: the tablist carries its name for screen readers (aria-label).
function navList(root, items, { label, getLabel, initial = 0, onSelect }) {
  const list = el('div', 'nav-items');
  root.appendChild(list);
  const buttons = items.map(item => list.appendChild(el('button', null, getLabel(item))));
  return setupTablist(list, buttons, { label, orientation: 'vertical', initial, onSelect: i => onSelect(items[i]) });
}

// WheelPicker — the fine values of the drum, in one place. PROPOSED by @dev
// (Story 1.1, Open Question 2), still waiting for the user's approval.
// Lengths in px, times in ms, angles in degrees, positions in items.
const WHEEL = {
  itemHeight: 36,      // row pitch at the centre; the window shows 5 rows
  visible: 5,          // centre + 2 above + 2 below
  angle: 20,           // rotateX per item away from the centre
  perspective: 600,    // the drum's perspective (CSS perspective)
  scaleStep: 0.15,     // size per item away: 100% / 85% / 70%
  opacitySteps: [1, 0.6, 0.3], // centre, neighbours, second neighbours
  followTau: 40,       // the drum chasing a trackpad / wheel stream
  snapTau: 90,         // landing on the nearest item; click and key moves
  inertiaTau: 325,     // flick decay after a touch drag (kinetic scrolling)
  wheelIdle: 140,      // no wheel event for this long ends the gesture
  dragSlop: 6,         // px of travel before a press becomes a drag
  rubberMax: 0.6,      // furthest the drum stretches past an end
  rubberC: 0.55,       // stiffness of that stretch (iOS-like)
};

// Rubber band: past an end the drum follows less and less, never more than
// WHEEL.rubberMax items.
const rubber = (x) => (1 - 1 / ((x * WHEEL.rubberC / WHEEL.rubberMax) + 1)) * WHEEL.rubberMax;

// WheelNav — the three split views' menus (Projeto, Prova, Ponderadas) as a
// cylindrical drum, the way the iOS Clock picker works: the chosen item
// always sits in the middle row, the neighbours turn away on rotateX with
// perspective, smaller and fainter. Same ARIA as the source list (tablist /
// tab, aria-selected, roving tabindex, DOM order); it does not use
// setupTablist, so the other tablists keep their behaviour untouched.
// - Trackpad / wheel: the drum follows the stream (the OS momentum is the
//   inertia), stretches past the ends and snaps to the nearest item when
//   the events stop. The content changes at each item crossing the middle.
// - Touch / pointer drag: follows the finger, then flicks with inertia and
//   lands on an item.
// - Click on another item, ↑/↓, Home/End: the item is chosen at once and
//   the drum turns to it (keys animate too: the exception in DESIGN.md).
// Everything is one rAF loop over transform and opacity, interruptible by
// the next gesture. With reduced motion there is no drum: the plain list.
function wheelNav(root, items, { label, getLabel, onSelect }) {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let api = null;
  let current = 0;
  const track = (item) => { current = items.indexOf(item); onSelect(item); };

  function build() {
    if (api && api.stop) api.stop();
    root.innerHTML = '';
    root.classList.toggle('wheel', !motionQuery.matches);
    api = motionQuery.matches
      ? navList(root, items, { label, getLabel, initial: current, onSelect: track })
      : wheelPicker(root, items, { label, getLabel, initial: current, onSelect: track });
  }
  build();
  // The preference can change while the page is open: rebuild in place.
  if (motionQuery.addEventListener) motionQuery.addEventListener('change', build);
}

function wheelPicker(root, items, { label, getLabel, initial = 0, onSelect }) {
  const n = items.length;
  root.style.setProperty('--wheel-item-h', `${WHEEL.itemHeight}px`);
  root.style.setProperty('--wheel-visible', String(WHEEL.visible));
  root.style.setProperty('--wheel-perspective', `${WHEEL.perspective}px`);

  const list = el('div', 'nav-items');
  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-orientation', 'vertical');
  list.setAttribute('aria-label', label);
  root.appendChild(list);

  const buttons = items.map(item => {
    const b = el('button', null, getLabel(item));
    b.type = 'button';
    b.setAttribute('role', 'tab');
    list.appendChild(b);
    return b;
  });

  const clamp = (x) => Math.min(Math.max(x, 0), n - 1);
  // Past the ends the drum stretches by a rubber band, never beyond.
  const band = (x) => (x < 0 ? -rubber(-x) : x > n - 1 ? n - 1 + rubber(x - (n - 1)) : x);

  let selected = clamp(initial);
  let pos = selected;     // the item at the middle row, fractional while turning
  let target = selected;  // where pos is heading
  let tau = WHEEL.snapTau;
  let free = false;       // gestures: selection follows the drum; else locked
  let frame = 0;
  let last = 0;

  function mark(index) {
    buttons.forEach((b, i) => {
      const on = i === index;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }

  function choose(index) {
    if (index === selected) return;
    selected = index;
    mark(index);
    onSelect(items[index]);
  }

  function paint() {
    const radius = WHEEL.itemHeight / Math.sin(WHEEL.angle * Math.PI / 180);
    const reach = (WHEEL.visible - 1) / 2;
    const [o0, o1, o2] = WHEEL.opacitySteps;
    buttons.forEach((b, i) => {
      const d = i - pos;
      const a = Math.abs(d);
      const theta = Math.max(-90, Math.min(90, d * WHEEL.angle));
      const y = radius * Math.sin(theta * Math.PI / 180);
      const s = Math.max(0, 1 - WHEEL.scaleStep * Math.min(a, reach + 1));
      let o;
      if (a <= 1) o = o0 + (o1 - o0) * a;
      else if (a <= reach) o = o1 + (o2 - o1) * (a - 1);
      else o = Math.max(0, o2 * (1 - (a - reach) * 2));
      b.style.transform = `translateY(${y.toFixed(2)}px) rotateX(${(-theta).toFixed(2)}deg) scale(${s.toFixed(3)})`;
      b.style.opacity = o.toFixed(3);
      // Out of the window: kept in the accessibility tree, not clickable.
      b.style.pointerEvents = o < 0.05 ? 'none' : '';
    });
  }

  function step(now) {
    const dt = Math.min(now - last, 64);
    last = now;
    const k = 1 - Math.exp(-dt / tau);
    pos += (target - pos) * k;
    if (Math.abs(target - pos) < 0.001) pos = target;
    if (free) choose(Math.round(clamp(pos)));
    paint();
    if (pos === target && !dragging && !wheeling) {
      frame = 0;
      free = false;
      list.classList.remove('is-moving');
      return;
    }
    frame = requestAnimationFrame(step);
  }

  function run() {
    list.classList.add('is-moving');
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  // Click / key: the item is chosen at once, the drum turns to it.
  function goTo(index) {
    free = false;
    wheeling = false;
    clearTimeout(wheelTimer);
    choose(index);
    target = index;
    tau = WHEEL.snapTau;
    run();
  }

  // ── Trackpad / mouse wheel ──
  let wheeling = false;
  let wheelTimer = 0;
  let raw = pos; // the wheel's own target before the rubber band
  list.addEventListener('wheel', (e) => {
    if (dragging) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? WHEEL.itemHeight * WHEEL.visible : 1;
    // One item at most per event: a mouse notch turns exactly one item.
    const delta = Math.max(-1, Math.min(1, (e.deltaY * unit) / WHEEL.itemHeight));
    if (!delta) return;
    if (!wheeling) raw = clamp(target);
    wheeling = true;
    free = true;
    // Past an end, the stream stops pushing further out.
    raw = Math.max(-WHEEL.rubberMax * 4, Math.min(n - 1 + WHEEL.rubberMax * 4, raw + delta));
    target = band(raw);
    tau = WHEEL.followTau;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      wheeling = false;
      target = Math.round(clamp(target));
      tau = WHEEL.snapTau;
      run();
    }, WHEEL.wheelIdle);
    run();
  }, { passive: false });

  // ── Drag (finger on phones, also the mouse) ──
  let dragging = false;
  let pressed = null;
  let suppressClick = false;
  let samples = [];
  list.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    pressed = { id: e.pointerId, y: e.clientY, from: pos };
    samples = [{ t: e.timeStamp, p: pos }];
  });
  list.addEventListener('pointermove', (e) => {
    if (!pressed || e.pointerId !== pressed.id) return;
    const dy = e.clientY - pressed.y;
    if (!dragging) {
      if (Math.abs(dy) < WHEEL.dragSlop) return;
      dragging = true;
      free = true;
      wheeling = false;
      clearTimeout(wheelTimer);
      list.setPointerCapture(e.pointerId);
      list.classList.add('is-dragging');
    }
    pos = target = band(pressed.from - dy / WHEEL.itemHeight);
    samples.push({ t: e.timeStamp, p: pos });
    while (samples.length > 2 && e.timeStamp - samples[0].t > 100) samples.shift();
    choose(Math.round(clamp(pos)));
    paint();
  });
  const release = (e) => {
    if (!pressed || e.pointerId !== pressed.id) return;
    pressed = null;
    if (!dragging) return;
    dragging = false;
    // The click (if any) comes right after this pointerup; never later, so
    // a stale flag can't swallow the next real pick.
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    list.classList.remove('is-dragging');
    const first = samples[0];
    const dt = e.timeStamp - first.t;
    const velocity = dt > 0 ? (pos - first.p) / dt : 0; // items per ms
    // Kinetic scrolling: the flick travels velocity × τ, then lands on an item.
    target = Math.round(clamp(pos + velocity * WHEEL.inertiaTau));
    tau = Math.abs(velocity) > 0.002 ? WHEEL.inertiaTau : WHEEL.snapTau;
    free = true;
    run();
  };
  list.addEventListener('pointerup', release);
  list.addEventListener('pointercancel', release);
  // A drag ends with a click on whatever is under the finger: not a pick.
  list.addEventListener('click', (e) => {
    if (!suppressClick) return;
    suppressClick = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  // ── Click and keyboard ──
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => goTo(i));
    b.addEventListener('keydown', (e) => {
      let to = null;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = Math.max(selected - 1, 0);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = Math.min(selected + 1, n - 1);
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      if (to === null) return;
      e.preventDefault();
      goTo(to);
      buttons[to].focus({ preventScroll: true });
    });
  });

  mark(selected);
  paint();
  return { select: goTo, stop };
}

// Some tabs can only render once visible (makeExpandable measures layout),
// so they register here and the top-level tab switcher calls them once.
const firstShowHooks = {};
function onFirstShow(view, fn) { firstShowHooks[view] = fn; }
function runFirstShow(view) {
  const fn = firstShowHooks[view];
  if (!fn) return;
  delete firstShowHooks[view];
  safeRender(view, fn);
}

// Each tab renders in isolation: an error in one (e.g. a DATA produced by
// an older Python, still in memory in a long-running `adalove serve`) is
// logged and flagged inside that tab, never blanks the others.
const UNAVAILABLE_TEXT = 'Dados indisponíveis. Abra o dashboard de novo pelo Adalove para gerar uma versão atualizada.';
function safeRender(view, fn) {
  try {
    fn();
  } catch (e) {
    console.error(`Erro ao renderizar ${view || 'dashboard'}:`, e);
    const root = view && document.getElementById(`view-${view}`);
    if (root && !root.querySelector('.render-error')) {
      const notice = emptyState(`Não foi possível exibir esta aba. ${UNAVAILABLE_TEXT}`);
      notice.classList.add('render-error');
      root.prepend(notice);
    }
  }
}

document.getElementById('turma-name').textContent = DATA.turma;
document.getElementById('generated-at').textContent = DATA.generatedAt;

safeRender(null, function renderTurmaSwitcher() {
  const container = document.getElementById('turma-header-container');
  if (!container) return;
  const turmas = DATA.availableTurmas || [];
  if (turmas.length === 0) {
    container.appendChild(el('span', 'turma-name', DATA.turma));
    return;
  }

  // A short visible label and only the turma code in each option: the
  // project caption goes to the option's tooltip, so the select never
  // truncates mid-word in the header.
  const label = el('label', 'turma-label', 'Turma');
  label.htmlFor = 'turma-select';
  container.appendChild(label);
  const select = el('select', 'turma-select');
  select.id = 'turma-select';

  turmas.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.uuid || t.caption;
    opt.dataset.caption = t.caption;
    opt.textContent = t.caption;
    if (t.projectCaption && t.projectCaption !== t.caption) opt.title = t.projectCaption;
    if (t.active || t.caption === DATA.turma) {
      opt.selected = true;
    }
    select.appendChild(opt);
  });

  select.addEventListener('change', () => {
    const selectedUuid = select.value;
    const selectedOpt = select.selectedOptions[0];
    const selectedCaption = selectedOpt ? selectedOpt.dataset.caption : '';

    if (window.location.protocol.startsWith('http')) {
      // Switching turma changes saved config, so it goes through POST /turma
      // (CSRF-guarded by the server's Origin check), never a GET link.
      const form = document.createElement('form');
      form.method = 'post';
      form.action = '/turma';
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = 'section_uuid';
      field.value = selectedUuid;
      form.appendChild(field);
      document.body.appendChild(form);
      form.submit();
    } else if (selectedCaption && selectedCaption !== DATA.turma) {
      window.location.href = `../${selectedCaption}/dashboard.html`;
    }
  });

  container.appendChild(select);

  // The select is as wide as its chosen code, not its longest option, so
  // the code always shows in full (the header has room for one code).
  function fitToChoice() {
    const opt = select.selectedOptions[0];
    if (!opt) return;
    const cs = getComputedStyle(select);
    const probe = el('span', null, opt.textContent);
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    document.body.appendChild(probe);
    const text = probe.getBoundingClientRect().width;
    probe.remove();
    const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
      + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
    // + a few px: the select keeps a small inner inset of its own.
    select.style.width = `${Math.ceil(text + pad + 10)}px`;
  }
  fitToChoice();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitToChoice);
});


// ── Resumo do módulo (transposto: semanas viram linhas) ───────────────────

const _now = new Date();
const _pad = (n) => String(n).padStart(2, '0');
const TODAY_STR = `${_pad(_now.getDate())}/${_pad(_now.getMonth() + 1)}/${_now.getFullYear()}`;
// "dd/mm/yyyy" → "yyyymmdd", so dates compare as plain strings.
const dateKey = (s) => (s || '').split('/').reverse().join('');
const TODAY_KEY = dateKey(TODAY_STR);

// Human dates: "02/02/2026" → "seg · 02 fev". The year repeats on every row
// and carries no information inside a module, so it's dropped from display
// (the full date stays in the tooltip).
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
function parseBrDate(s) {
  const [d, m, y] = (s || '').split('/').map(Number);
  return d && m && y ? new Date(y, m - 1, d) : null;
}
function shortDate(s) {
  const d = parseBrDate(s);
  return d ? `${_pad(d.getDate())} ${MONTHS[d.getMonth()]}` : (s || '');
}
function friendlyDate(s) {
  const d = parseBrDate(s);
  return d ? `${WEEKDAYS[d.getDay()]} · ${shortDate(s)}` : (s || '');
}

// Where today falls in the module, derived from the encontro dates:
// 'before' it starts, 'running' (with the current week), 'done', or
// 'unknown' when there's no calendar at all.
const ALL_ENCONTROS = DATA.sprints
  .flatMap(s => s.encontros)
  .filter(e => parseBrDate(e.date))
  .sort((a, b) => dateKey(a.date).localeCompare(dateKey(b.date)));
const TOTAL_WEEKS = DATA.resumo.reduce((max, w) => Math.max(max, w.week), 0);
const MODULE = (() => {
  if (!ALL_ENCONTROS.length) return { status: 'unknown', next: null };
  const next = ALL_ENCONTROS.find(e => dateKey(e.date) > TODAY_KEY) || null;
  if (TODAY_KEY < dateKey(ALL_ENCONTROS[0].date)) return { status: 'before', next };
  if (!next && TODAY_KEY > dateKey(ALL_ENCONTROS[ALL_ENCONTROS.length - 1].date)) return { status: 'done', next };
  const past = ALL_ENCONTROS.filter(e => dateKey(e.date) <= TODAY_KEY);
  return { status: 'running', week: past[past.length - 1].week, next };
})();
const currentWeek = MODULE.status === 'running' ? MODULE.week : null;

// Where the module is, as a ruler of one tick per week: the weeks already
// lived in ink, this week marked in amber, the rest faint. The
// text beside it says the same in words ("Semana 9 de 10").
safeRender(null, function renderModuleProgress() {
  const root = document.getElementById('module-progress');
  if (!root) return;
  let text = '';
  let short = '';
  if (MODULE.status === 'running' && TOTAL_WEEKS) {
    text = `Semana ${MODULE.week} de ${TOTAL_WEEKS}`;
    short = `${MODULE.week}/${TOTAL_WEEKS}`;
  } else if (MODULE.status === 'done') {
    text = 'Módulo concluído';
  } else if (MODULE.status === 'before' && MODULE.next) {
    text = `Começa ${friendlyDate(MODULE.next.date)}`;
  }
  if (!text) return;
  root.title = text;
  if (TOTAL_WEEKS && MODULE.status !== 'before') {
    const ruler = el('span', 'week-ruler');
    ruler.setAttribute('aria-hidden', 'true');
    for (let w = 1; w <= TOTAL_WEEKS; w++) {
      const tick = el('span', 'week-tick');
      if (MODULE.status === 'done' || w < MODULE.week) tick.classList.add('is-past');
      if (MODULE.status === 'running' && w === MODULE.week) tick.classList.add('is-now');
      ruler.appendChild(tick);
    }
    root.appendChild(ruler);
  }
  const label = el('span', 'week-label-text', text);
  root.appendChild(label);
  if (short) {
    // Phones show "9/10" next to the ruler; the full sentence stays for
    // screen readers through the visually hidden long label.
    label.classList.add('has-short');
    const compact = el('span', 'week-label-short', short);
    compact.setAttribute('aria-hidden', 'true');
    root.appendChild(compact);
  }
});

safeRender('calendario', function renderResumo() {
  const root = document.getElementById('resumo-table');

  const header = el('div', 'week-summary-header');
  ['', 'Composição', 'Ponderadas'].forEach(h => header.appendChild(el('span', null, h)));
  root.appendChild(header);

  const present = new Set();
  DATA.resumo.forEach(w => {
    const row = el('div', 'week-row');
    if (currentWeek !== null && w.week === currentWeek) {
      row.classList.add('current-week');
      row.title = 'Semana atual';
    }
    row.appendChild(el('span', 'week-pill', String(w.week)));

    const compCell = el('div');
    if (w.composicao.length) {
      const bar = el('div', 'bar');
      w.composicao.forEach(seg => {
        const s = el('span');
        s.style.width = (seg.fraction * 100) + '%';
        s.style.background = subjectColor(seg.subject) || 'var(--text-muted)';
        s.title = seg.subject;
        present.add(seg.subject);
        bar.appendChild(s);
      });
      compCell.appendChild(bar);
    }
    row.appendChild(compCell);

    const pondCell = el('div', 'ponderadas-cell');
    // Just the siglas here: the color squares belong to the composition
    // legend below.
    w.ponderadasSubjects.forEach(s => pondCell.appendChild(tag(s, null, { swatch: false })));
    row.appendChild(pondCell);

    root.appendChild(row);
  });

  // The composition bars are colors only: the legend names them.
  const known = Object.keys(SUBJECT_ABBR).filter(s => present.has(s) && subjectColor(s));
  if (known.length) {
    const legend = el('p', 'week-legend');
    legend.appendChild(el('span', 'sr-only', 'Legenda da composição: '));
    known.forEach(s => legend.appendChild(tag(s)));
    root.appendChild(legend);
  }
});

// ── Card de Hoje (Calendário) ──────────────────────────────────────────
safeRender('calendario', function renderHojeCard() {
  const card = document.getElementById('hoje-card');
  if (!card) return;

  // Today's encontro if there is one; otherwise the next one, so the card
  // always says something useful instead of "nothing today".
  const today = ALL_ENCONTROS.find(e => e.date === TODAY_STR);
  const encontro = today || MODULE.next;

  const head = el('div', 'hoje-card-head');

  if (!encontro) {
    head.appendChild(el('span', 'hoje-card-title', 'Hoje'));
    head.appendChild(el('span', 'hoje-date-muted', friendlyDate(TODAY_STR)));
    card.appendChild(head);
    card.appendChild(el('hr', 'hoje-divider'));
    if (MODULE.status === 'done') {
      const done = el('div', 'hoje-done', 'Módulo concluído');
      done.appendChild(el('small', null, 'Não há mais encontros no calendário.'));
      card.appendChild(done);
    } else {
      card.appendChild(emptyState('Nenhum encontro no calendário.', { compact: true }));
    }
    return;
  }

  if (!today) card.classList.add('is-next');
  head.appendChild(el('span', 'hoje-card-title', today ? 'Hoje' : 'Próximo encontro'));
  head.appendChild(el('span', 'hoje-date-muted', friendlyDate(encontro.date)));
  card.appendChild(head);

  // The encontro: its title first, the sigla under it as a meta line.
  if (encontro.title) card.appendChild(el('p', 'hoje-encontro-title', encontro.title));
  if (encontro.label) {
    const row = el('p', 'hoje-encontro-meta');
    row.appendChild(tag(encontro.label, encontro.subject));
    card.appendChild(row);
  }

  card.appendChild(el('hr', 'hoje-divider'));

  const autoestudos = encontro.autoestudos || [];
  const books = encontro.books || [];

  if (autoestudos.length === 0 && books.length === 0) {
    card.appendChild(emptyState('Nenhum autoestudo registrado.', { compact: true }));
    return;
  }

  if (autoestudos.length > 0) {
    card.appendChild(linkList(autoestudos));
  }

  if (books.length > 0) {
    const bookCount = books.length;
    const countLabel = bookCount === 1 ? "1 referência em livro" : (bookCount + " referências em livros");

    const details = el("details", "hoje-books-details");
    const summary = el("summary", "hoje-books-summary");
    summary.appendChild(svgIcon(ICON_DISCLOSURE, 'disclosure-icon', 12));
    summary.appendChild(document.createTextNode(countLabel));
    details.appendChild(summary);
    details.appendChild(linkList(books));
    card.appendChild(details);
  }
});

// ── Sprints (Calendário) ────────────────────────────────────────────────
safeRender('calendario', function renderSprints() {
  const root = document.getElementById('sprints');
  DATA.sprints.forEach(sprint => {
    const section = el('div', 'sprint-card');
    const enc = sprint.encontros;
    const head = el('div', 'sprint-card-head');
    head.appendChild(el('h3', null, `Sprint ${sprint.number}`));
    if (enc.length) {
      const first = enc[0].date, last = enc[enc.length - 1].date;
      head.appendChild(el('span', 'meta', first === last ? shortDate(first) : `${shortDate(first)} – ${shortDate(last)}`));
      if (dateKey(last) < TODAY_KEY) section.classList.add('done');
    }
    section.appendChild(head);

    const list = el('ul', 'encontros');
    let prevWeek = null;
    enc.forEach(item => {
      if (item.week && item.week !== prevWeek) {
        list.appendChild(el('li', 'week-label', `Semana ${item.week}`));
      }
      prevWeek = item.week;
      const li = el('li');
      const isToday = (item.date === TODAY_STR);
      if (isToday) {
        li.classList.add('today');
        li.setAttribute('aria-current', 'date');
      } else if (item.date && dateKey(item.date) < TODAY_KEY) {
        li.classList.add('past');
      }
      const dateSpan = el('span', 'date', friendlyDate(item.date));
      dateSpan.title = item.date;
      li.appendChild(dateSpan);
      if (item.label) li.appendChild(tag(item.label, item.subject));
      li.appendChild(el('span', 'title', item.title));
      list.appendChild(li);
    });
    section.appendChild(list);
    root.appendChild(section);
  });
});

// ── Projeto ──────────────────────────────────────────────────────────────
safeRender('projeto', function renderProjeto() {
  const navRoot = document.getElementById('projeto-nav');
  const contentRoot = document.getElementById('projeto-content');
  if (!DATA.projeto.length) {
    document.querySelector('#view-projeto .split-divider').style.display = 'none';
    contentRoot.appendChild(emptyState('Nenhum artefato de projeto encontrado.'));
    return;
  }

  // The sprint on screen: picking it again changes nothing (no blink).
  let shown = null;
  function renderContent(sprint, animate = true) {
    if (sprint === shown) return;
    shown = sprint;
    swapContent(contentRoot, () => {
      sprint.artifacts.forEach(a => appendContentCard(contentRoot, { title: a.caption, html: a.html }));
    }, animate, { fade: false });
  }


  wheelNav(navRoot, DATA.projeto, {
    label: 'Sprints do projeto',
    getLabel: s => `Sprint ${s.sprint}`,
    onSelect: renderContent,
  });

  // The Projeto tab starts hidden (display:none), where scrollHeight reads
  // as 0 — makeExpandable's overflow check would always come up empty. Defer
  // the first render until the tab is actually visible, so the measurement
  // reflects real layout.
  onFirstShow('projeto', () => renderContent(DATA.projeto[0], false));
});

// ── Prova ────────────────────────────────────────────────────────────────
safeRender('prova', function renderProva() {
  const navRoot = document.getElementById('prova-nav');
  const contentRoot = document.getElementById('prova-content');
  if (!DATA.prova.length) {
    document.querySelector('#view-prova .split-divider').style.display = 'none';
    document.querySelector('#view-prova .kind-filter').style.display = 'none';
    contentRoot.appendChild(emptyState('Nenhuma disciplina mapeada encontrada.'));
    document.getElementById('export-prova').style.display = 'none';
    return;
  }

  let currentSubject = DATA.prova[0];
  let currentKind = 'instrucoes';

  // Prova is browsed one subject at a time, so its export downloads just
  // the subject currently on screen — not the whole tab like the other
  // three buttons (one Markdown per discipline, see report/markdown.py).
  document.getElementById('export-prova').addEventListener('click', () => {
    const slug = currentSubject.name.toLowerCase().replace(/ /g, '-');
    downloadText(`prova-${slug}.md`, DATA.exports.prova[currentSubject.name]);
  });

  function renderContent(animate = true) {
    swapContent(contentRoot, () => {
      const subj = currentSubject;

      if (currentKind === 'instrucoes') {
        if (!subj.instrucoesBySprint.length) {
          contentRoot.appendChild(emptyState('Nenhuma instrução registrada.'));
        } else {
          subj.instrucoesBySprint.forEach(s => {
            contentRoot.appendChild(el('p', 'meta', `Sprint ${s.sprint}`));
            const ul = el('ul', 'plain');
            s.titles.forEach(t => ul.appendChild(el('li', null, t)));
            contentRoot.appendChild(ul);
          });
        }
      } else if (currentKind === 'autoestudo') {
        if (!subj.autoestudo.length) {
          contentRoot.appendChild(emptyState('Nenhum autoestudo registrado.'));
        } else {
          const ul = el('ul', 'plain');
          subj.autoestudo.forEach(t => ul.appendChild(el('li', null, t)));
          contentRoot.appendChild(ul);
        }
      } else if (currentKind === 'links') {
        if (subj.links.length) {
          const head = el('div', 'card-head');
          head.appendChild(el('h4', null, 'Links'));
          head.appendChild(copyButton('Copiar todos', () => subj.links.join('\n')));
          contentRoot.appendChild(head);
          contentRoot.appendChild(linkList(subj.links.map(u => ({ title: prettyUrl(u), url: u, tooltip: u }))));
        } else {
          contentRoot.appendChild(emptyState('Nenhum link registrado.'));
        }
        if (subj.books.length) {
          contentRoot.appendChild(el('h4', 'list-heading', 'Referências a livros'));
          contentRoot.appendChild(linkList(subj.books.map(u => ({ title: prettyUrl(u), url: u, tooltip: u }))));
        }
      }
    }, animate, { fade: false });
  }

  wheelNav(navRoot, DATA.prova, {
    label: 'Disciplinas',
    getLabel: s => s.name,
    // Picking the subject already on screen changes nothing: no re-render, no blink.
    onSelect: subj => { if (subj === currentSubject) return; currentSubject = subj; renderContent(); },
  });

  const kindFilter = document.getElementById('prova-kind-filter');
  const kindButtons = [...kindFilter.querySelectorAll('button')];
  const kindPill = segmentPill(kindFilter, kindButtons);
  setupTablist(kindFilter, kindButtons, {
    label: 'Tipo de conteúdo',
    onSelect: i => {
      // The pill slides in the same frame the content changes: one moment.
      kindPill.place(canAnimate());
      if (kindButtons[i].dataset.kind === currentKind) return;
      currentKind = kindButtons[i].dataset.kind;
      renderContent();
    },
  });

  renderContent(false);
});

// ── Ponderadas ───────────────────────────────────────────────────────────
safeRender('ponderadas', function renderPonderadas() {
  const navRoot = document.getElementById('ponderadas-nav');
  const contentRoot = document.getElementById('ponderadas-content');
  if (!DATA.ponderadas.length) {
    document.querySelector('#view-ponderadas .split-divider').style.display = 'none';
    contentRoot.appendChild(emptyState('Nenhuma ponderada encontrada.'));
    return;
  }

  // The semana on screen: picking it again changes nothing (no blink).
  let shown = null;
  function renderContent(week, animate = true) {
    if (week === shown) return;
    shown = week;
    swapContent(contentRoot, () => {
      week.items.forEach(item => {
        appendContentCard(contentRoot, {
          title: item.caption, meta: item.professor, html: item.html, subject: item.subject, weight: item.weight,
        });
      });
    }, animate);
  }


  wheelNav(navRoot, DATA.ponderadas, {
    label: 'Semanas',
    getLabel: w => `Semana ${String(w.week).padStart(2, '0')}`,
    onSelect: renderContent,
  });

  // Same reasoning as Projeto: defer the first render until the tab is
  // actually visible, since makeExpandable's overflow check needs real layout.
  onFirstShow('ponderadas', () => renderContent(DATA.ponderadas[0], false));
});

// ── Notas / Faltas: helpers ────────────────────────────────────────────
// pt-BR decimal comma; "—" when the API didn't send the value.
function fmtNumber(value, decimals = 2) {
  return value === null || value === undefined ? '—' : value.toFixed(decimals).replace('.', ',');
}
function fmtPercent(fraction) {
  if (fraction === null || fraction === undefined) return '—';
  return `${(fraction * 100).toFixed(1).replace(/\.0$/, '').replace('.', ',')}%`;
}
function fmtHours(hours) {
  return `${String(Math.round(hours * 100) / 100).replace('.', ',')}h`;
}

// A view whose turma hides this data on Adalove: only the notice is shown.
function showHiddenNotice(view, text) {
  const root = document.getElementById(`view-${view}`);
  root.innerHTML = '';
  root.appendChild(emptyState(text));
}

// ── Notas: projeção (pure functions) ───────────────────────────────────
// Mirror of adalove/report/projection.py (project_grades and helpers): kept
// as small pure functions so tests/test_projection.py can run them in node
// and compare with Python. Items are {group, weight, grade|null}; averages
// are Σ peso × nota / Σ peso, so everything stays in the 0..10 scale.
// <projection>
const PROJ_DEFAULT_GRADE = 7;
const PROJ_DEMANDING_GRADE = 7;

function participationMultiplier(table, letter) {
  return table[letter] !== undefined ? table[letter] : table.B;
}

function currentAverage(items) {
  const graded = items.filter(i => i.grade !== null);
  const weight = graded.reduce((acc, i) => acc + i.weight, 0);
  return weight ? graded.reduce((acc, i) => acc + i.weight * i.grade, 0) / weight : null;
}

function assumedGrade(group, settings, average) {
  if (settings.mode === 'categoria') {
    const v = settings.assumed[group];
    return v === undefined ? PROJ_DEFAULT_GRADE : v;
  }
  return average === null ? PROJ_DEFAULT_GRADE : average;
}

function examStatus(raw) {
  if (raw < 0) return 'folga';
  if (raw > 10) return 'impossivel';
  if (raw > PROJ_DEMANDING_GRADE) return 'exigente';
  return 'alcancavel';
}

function projectGrades(items, settings, multipliers) {
  const totalWeight = items.reduce((acc, i) => acc + i.weight, 0);
  if (totalWeight <= 0) return null;
  const multiplier = participationMultiplier(multipliers, settings.participation);
  const effectiveTarget = settings.target / multiplier;
  const average = currentAverage(items);
  const isOpenExam = i => i.group === 'prova' && i.grade === null;
  const examWeight = items.filter(i => i.group === 'prova').reduce((acc, i) => acc + i.weight, 0);
  const openExamWeight = items.filter(isOpenExam).reduce((acc, i) => acc + i.weight, 0);
  const fixedPoints = items.filter(i => !isOpenExam(i)).reduce((acc, i) =>
    acc + i.weight * (i.grade !== null ? i.grade : assumedGrade(i.group, settings, average)), 0);

  let requiredRaw = null, required = null, status = null, projected;
  if (openExamWeight > 0) {
    requiredRaw = (effectiveTarget * totalWeight - fixedPoints) / openExamWeight;
    required = Math.min(10, Math.max(0, requiredRaw));
    status = examStatus(requiredRaw);
    projected = (fixedPoints + openExamWeight * required) / totalWeight;
  } else {
    projected = fixedPoints / totalWeight;
  }
  return {
    totalWeight, examWeight,
    hasExam: examWeight > 0,
    examDone: examWeight > 0 && openExamWeight === 0,
    currentAverage: average, multiplier, effectiveTarget,
    requiredRaw, required, status,
    projectedFinal: projected,
    projectedWithParticipation: projected * multiplier,
  };
}

// Mirror of projection.notas_metrics: the Notas cards. "Acumulado" is in
// module points (0..10): Σ peso × nota ÷ peso total do módulo, also per
// category (same denominator, so they add up); "até o momento" is
// Σ peso × nota ÷ Σ peso avaliado.
function notasMetrics(items) {
  const totalWeight = items.reduce((acc, i) => acc + i.weight, 0);
  if (totalWeight <= 0) return null;
  const stats = (list) => {
    const graded = list.filter(i => i.grade !== null);
    const gradedWeight = graded.reduce((acc, i) => acc + i.weight, 0);
    const points = graded.reduce((acc, i) => acc + i.weight * i.grade, 0);
    return {
      totalWeight: list.reduce((acc, i) => acc + i.weight, 0),
      gradedWeight,
      gradedCount: graded.length,
      totalCount: list.length,
      accumulated: points / totalWeight,
      average: gradedWeight ? points / gradedWeight : null,
    };
  };
  const keys = [...new Set(items.map(i => i.group))];
  const overall = stats(items);
  return {
    ...overall,
    accumulatedMax: 10 * overall.gradedWeight / totalWeight,
    categories: keys.map(k => {
      const list = items.filter(i => i.group === k);
      return { key: k, ...stats(list), share: list.reduce((acc, i) => acc + i.weight, 0) / totalWeight };
    }),
  };
}

// Locally edited grades (Notas table): a what-if layered over the real
// grades, never sent anywhere. These three stay pure so tests can run them.

// "7,5" / "7.5" / " 10 " → number in 0..10 (rounded to 2 decimals, the
// API's precision); anything else → null (rejected).
function parseGrade(text) {
  const s = String(text === undefined || text === null ? '' : text).trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 10) return null;
  return Math.round(n * 100) / 100;
}

// Stored edits restricted to ids that still exist and to valid grades.
function sanitizeEdits(raw, validIds) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const valid = new Set(validIds);
  Object.keys(raw).forEach(id => {
    const v = raw[id];
    if (!valid.has(id) || typeof v !== 'number') return;
    const g = parseGrade(String(v));
    if (g !== null) out[id] = g;
  });
  return out;
}

// Items with the effective grade (edit over the real one), flagging which
// were edited and keeping the original.
function applyEdits(items, edits) {
  return items.map(i => {
    const has = Object.prototype.hasOwnProperty.call(edits, i.id);
    return { ...i, originalGrade: i.grade, grade: has ? edits[i.id] : i.grade, edited: has };
  });
}
// Mirror of projection.simulate_absences: the Faltas simulator. Each
// check-in is one chamada; with mixed weights the student picks the weight
// (the lightest by default). `used` is clamped to what still fits; the
// projected % adds the simulated hours over the total to the ruler's figure.
function simulateAbsences(budget, used, weight, basePercentage) {
  const weights = budget.weights || [];
  const w = budget.weight || (weights.includes(weight) ? weight : (weights.length ? Math.min(...weights) : null));
  const remaining = budget.remainingHours || 0;
  const maxCalls = w ? Math.floor(remaining / w + 1e-9) : 0;
  const n = Math.max(0, Math.min(Math.trunc(Number(used) || 0), maxCalls));
  const usedHours = w ? n * w : 0;
  const left = Math.max(0, remaining - usedHours);
  const fullDay = budget.fullDayHours;
  const base = basePercentage !== null && basePercentage !== undefined ? basePercentage : budget.localPercentage;
  const total = budget.totalHours || 0;
  return {
    weight: w,
    used: n,
    maxCalls,
    usedHours,
    remainingHours: left,
    remainingCalls: w ? Math.floor(left / w + 1e-9) : 0,
    remainingByWeight: budget.weight ? null
      : [...weights].sort((a, b) => a - b).map(x => ({ weight: x, calls: Math.floor(left / x + 1e-9) })),
    remainingFullDays: fullDay ? Math.floor(left / fullDay + 1e-9) : null,
    projectedPercentage: base !== null && base !== undefined && total ? base + usedHours / total : null,
  };
}
// </projection>

// ── Notas ────────────────────────────────────────────────────────────────
// Two columns: cards, charts and the simulator on the left; the sortable,
// filterable activities table (with locally editable grades) on the right.
// Every block renders on its own (safeRender) from a shared state, and
// re-renders whenever an edited grade changes the effective grades.

// Category order and labels (plural for the progress rows and filter,
// singular for one activity's type). Categories are written in ink, not
// colored: the only signal colors on the page are the amber highlighter and red.
// A key the dashboard doesn't know still shows, with the group's own label.
const NOTAS_CATEGORIES = {
  ponderadas: { label: 'Ponderadas', one: 'Ponderada' },
  projeto: { label: 'Artefatos', one: 'Artefato' },
  outras: { label: 'Outras', one: 'Outra' },
  prova: { label: 'Prova', one: 'Prova' },
};
const NOTAS_ORDER = Object.keys(NOTAS_CATEGORIES);
const categoryInfo = (key, fallback) => NOTAS_CATEGORIES[key] || { label: fallback || key, one: fallback || key };
const byCategoryOrder = (a, b) => {
  const ia = NOTAS_ORDER.indexOf(a.key), ib = NOTAS_ORDER.indexOf(b.key);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
};

// Shared by the Notas blocks: the flat item list, the edits and listeners.
// null when the tab has nothing to show (hidden turma / old DATA).
let NOTAS_STATE = null;

safeRender('notas', function setupNotas() {
  const notas = DATA.notas;
  if (!notas) {
    showHiddenNotice('notas', UNAVAILABLE_TEXT);
    return;
  }
  if (notas.hidden) {
    showHiddenNotice('notas', 'Esta turma oculta as notas na Adalove.');
    return;
  }

  // An older Python sent no item ids; derive one so editing still works.
  const seen = {};
  const items = notas.groups.flatMap(g => g.items.map(i => {
    let id = i.id;
    if (!id) {
      const base = `s${String(i.week).padStart(2, '0')}:${i.title}`;
      seen[base] = (seen[base] || 0) + 1;
      id = seen[base] === 1 ? base : `${base}#${seen[base]}`;
    }
    return { ...i, id, group: g.key, groupLabel: g.label };
  }));
  items.forEach((i, idx) => { i.index = idx; });

  const storageKey = `adalove:notas-editadas:${DATA.turma}`;
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(storageKey)); } catch (e) { /* storage blocked / bad JSON */ }
  const edits = sanitizeEdits(stored, items.map(i => i.id));

  const listeners = [];
  NOTAS_STATE = {
    items,
    edits,
    groupLabel: Object.fromEntries(notas.groups.map(g => [g.key, g.label])),
    effective: () => applyEdits(items, NOTAS_STATE.edits),
    editCount: () => Object.keys(NOTAS_STATE.edits).length,
    subscribe: (fn) => { listeners.push(fn); safeRender('notas', fn); },
    save() {
      try {
        if (this.editCount()) localStorage.setItem(storageKey, JSON.stringify(this.edits));
        else localStorage.removeItem(storageKey);
      } catch (e) { /* storage blocked */ }
    },
    // Sets (or, with null, removes) one edit; an edit equal to the real
    // grade is no edit at all.
    setEdit(id, grade) {
      const item = items.find(i => i.id === id);
      if (grade === null || (item && item.grade === grade)) delete this.edits[id];
      else this.edits[id] = grade;
      this.save();
      this.changed();
    },
    clearEdits() {
      this.edits = {};
      this.save();
      this.changed();
    },
    changed: () => listeners.forEach(fn => safeRender('notas', fn)),
  };
  // Drop edits whose activity is gone (cleaned on load, as stored).
  if (stored && JSON.stringify(stored) !== JSON.stringify(edits)) NOTAS_STATE.save();

  if (!items.length) {
    document.getElementById('notas-layout').replaceWith(emptyState('Nenhuma atividade avaliativa encontrada.'));
    NOTAS_STATE = null;
  }
});

// ── Notas: Total acumulado | Até o momento ─────────────────────────────
// One small line under the headline: "Total acumulado 4,37 / 5,80 | Até o
// momento 7,53", the labels secondary, the values primary. With edited
// grades the line says so and keeps the real values beside them.
function notasStat(key, label, value, real) {
  const item = el('span', 'notas-stat');
  item.dataset.stat = key;
  item.appendChild(el('span', 'stat-label', label));
  item.appendChild(document.createTextNode(' '));
  item.appendChild(numEl('stat-value', value));
  if (real) {
    item.appendChild(document.createTextNode(' '));
    item.appendChild(numEl('meta', `(Sem as edições: ${real})`));
  }
  return item;
}

if (NOTAS_STATE) NOTAS_STATE.subscribe(function renderNotasStats() {
  const st = NOTAS_STATE;
  const m = notasMetrics(st.effective());
  const summary = document.getElementById('notas-summary');
  summary.innerHTML = '';
  if (!m) return;
  const edited = st.editCount() > 0;
  const real = edited ? notasMetrics(st.items) : null;

  const line = el('p', 'notas-stats');
  line.appendChild(notasStat('acumulado', 'Total acumulado',
    `${fmtNumber(m.accumulated)} / ${fmtNumber(m.accumulatedMax)}`,
    edited ? `${fmtNumber(real.accumulated)} / ${fmtNumber(real.accumulatedMax)}` : null));
  const sep = el('span', 'stat-sep', '|');
  sep.setAttribute('aria-hidden', 'true');
  line.appendChild(sep);
  line.appendChild(notasStat('media', 'Até o momento', fmtNumber(m.average),
    edited ? fmtNumber(real.average) : null));
  if (edited) line.appendChild(el('span', 'simulated-tag', 'Com edições'));
  summary.appendChild(line);
});

// ── Notas: progresso por categoria ──────────────────────────
if (NOTAS_STATE) NOTAS_STATE.subscribe(function renderNotasCharts() {
  const st = NOTAS_STATE;
  const m = notasMetrics(st.effective());
  const root = document.getElementById('notas-chart');
  root.innerHTML = '';
  if (!m) return;
  const cats = m.categories.filter(c => c.totalWeight > 0).sort(byCategoryOrder);

  // How much of each category's weight is graded, with the category's share
  // of the module next to its name.
  const prog = root;
  prog.appendChild(el('h3', 'panel-title', 'Progresso por categoria'));
  const bars = el('div', 'progress-bars');
  cats.forEach(c => {
    const info = categoryInfo(c.key, st.groupLabel[c.key]);
    const row = el('div', 'progress-row');
    const label = el('span', 'progress-label', info.label);
    label.appendChild(el('span', 'progress-share', fmtPercent(c.share)));
    row.appendChild(label);
    const track = el('div', 'progress-bar');
    const pct = c.totalWeight ? (c.gradedWeight / c.totalWeight) * 100 : 0;
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', `${info.label}: peso avaliado`);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', String(c.totalWeight));
    track.setAttribute('aria-valuenow', String(c.gradedWeight));
    track.setAttribute('aria-valuetext', `${c.gradedWeight} de ${c.totalWeight} pontos avaliados (${c.gradedCount} de ${c.totalCount} atividades)`);
    const fill = el('span');
    fill.style.width = `${pct}%`;
    track.appendChild(fill);
    row.appendChild(track);
    const value = el('span', 'progress-value', `${c.gradedWeight}/${c.totalWeight}`);
    value.title = `${c.gradedCount} de ${c.totalCount} atividades · pontos de peso avaliados`;
    row.appendChild(value);
    bars.appendChild(row);
  });
  prog.appendChild(bars);
});

// ── Notas: simulador ─────────────────────────────────────────────────────
// Recomputes the projection live as the user changes meta, participação,
// mode and assumed grades — and with the effective grades, so edits in the
// table count. Choices persist per turma in localStorage. A DATA from an
// older Python (no `projection`) simply shows no simulator.

// The exam's date comes only from the calendar: the encontro whose title is
// the exam's own title (Adalove lists "Prova do Módulo" in both). No match,
// no date — never a guess.
function examEncontro(title) {
  const norm = t => (t || '').trim().toLocaleLowerCase('pt-BR');
  return ALL_ENCONTROS.find(e => norm(e.title) === norm(title)) || null;
}

// "sex 11 dez": weekday and date, without the year.
function headlineDate(s) {
  const d = parseBrDate(s);
  return d ? `${WEEKDAYS[d.getDay()]} ${shortDate(s)}` : s;
}

// Notas lead figure: the grade needed on the exam as one big number with a
// short label ("Nota necessária na Prova do Módulo · sex 11 dez"). No
// sentence, no conclusion: past 10 the number is shown as is, in red; with
// the goal already covered it reads 0,00. With the exam graded (or no exam)
// the figure is the projected final average. Rewritten by the simulator on
// every change, so it follows meta, participação and edited grades.
function renderNotasHeadline(r, effective, settings) {
  const h = document.getElementById('notas-headline');
  if (!h) return;
  h.innerHTML = '';
  h.hidden = !r;
  h.classList.remove('is-risk', 'is-ok');
  if (!r) return;

  const exams = effective.filter(i => i.group === 'prova');
  const open = exams.filter(i => i.grade === null);
  const examTitle = open.length === 1 ? sentenceCase(open[0].title) : 'prova';
  const enc = open.length === 1 ? examEncontro(open[0].title) : null;

  const label = el('h2', 'lead-label');
  let value;
  if (r.examDone || !r.hasExam) {
    label.textContent = 'Média final projetada';
    value = fmtNumber(r.projectedWithParticipation);
  } else {
    label.textContent = `Nota necessária na ${examTitle}`;
    if (enc) label.appendChild(el('span', 'lead-date', ` · ${headlineDate(enc.date)}`));
    const raw = r.status === 'impossivel' ? r.requiredRaw : r.required;
    value = fmtNumber(raw);
    if (r.status === 'impossivel') h.classList.add('is-risk');
    if (r.status === 'folga') h.classList.add('is-ok');
  }
  h.appendChild(label);
  const fig = el('p', 'lead-value');
  fig.appendChild(numEl('num', value));
  h.appendChild(fig);
}

function clampGrade(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : fallback;
}

// Stored settings merged over the defaults, discarding anything invalid.
function sanitizeSettings(raw, defaults, multipliers) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const assumed = {};
  Object.keys(defaults.assumed).forEach(g => {
    assumed[g] = clampGrade(r.assumed && r.assumed[g], defaults.assumed[g]);
  });
  return {
    target: clampGrade(r.target, defaults.target),
    participation: multipliers[r.participation] !== undefined ? r.participation : defaults.participation,
    mode: r.mode === 'categoria' || r.mode === 'manter' ? r.mode : defaults.mode,
    assumed,
  };
}

// "7" / "7,5" / "7,38": no trailing zeros in an editable field.
function fmtGradeInput(v) {
  return fmtNumber(v, Number.isInteger(v) ? 0 : Number.isInteger(Math.round(v * 100) / 10) ? 1 : 2);
}

// A 0..10 text input accepting "7,5" or "7.5"; ↑/↓ step by 0,1. Invalid
// text is flagged and not applied; leaving the field restores the value.
// The error is written next to the field (`error`, placed by the caller)
// and tied to it with aria-describedby, not hidden in a tooltip.
let gradeFieldCount = 0;
const GRADE_ERROR_TEXT = 'Use um número de 0 a 10, como 7,5';
function gradeField(input, { getValue, onValid, allowEmpty = false, onEmpty, label }) {
  input.type = 'text';
  input.inputMode = 'decimal';
  input.autocomplete = 'off';
  if (label) input.setAttribute('aria-label', label);
  const error = el('span', 'field-error', GRADE_ERROR_TEXT);
  error.id = `grade-error-${++gradeFieldCount}`;
  error.hidden = true;
  const show = () => {
    const v = getValue();
    input.value = v === null || v === undefined ? '' : fmtGradeInput(v);
    setInvalid(false);
  };
  const setInvalid = (on) => {
    input.classList.toggle('is-invalid', on);
    error.hidden = !on;
    if (on) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  };
  const apply = () => {
    if (input.value.trim() === '' && allowEmpty) { setInvalid(false); return; }
    const g = parseGrade(input.value);
    setInvalid(g === null);
    if (g !== null) onValid(g);
  };
  input.addEventListener('input', apply);
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const base = parseGrade(input.value);
    const current = base === null ? (getValue() ?? 0) : base;
    const next = Math.min(10, Math.max(0, Math.round((current + (e.key === 'ArrowUp' ? 0.1 : -0.1)) * 10) / 10));
    input.value = fmtGradeInput(next);
    apply();
  });
  input.addEventListener('blur', () => {
    if (input.value.trim() === '' && allowEmpty && onEmpty) onEmpty();
    show();
  });
  show();
  return { show, error };
}

if (NOTAS_STATE && DATA.notas.projection) safeRender('notas', function renderSimulador() {
  const st = NOTAS_STATE;
  const proj = DATA.notas.projection;
  const root = document.getElementById('notas-projection');
  const storageKey = `adalove:simulador:${DATA.turma}`;

  let settings;
  try {
    settings = sanitizeSettings(JSON.parse(localStorage.getItem(storageKey)), proj.defaults, proj.participation);
  } catch (e) {
    settings = sanitizeSettings(null, proj.defaults, proj.participation);
  }
  const save = () => {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch (e) { /* storage blocked */ }
  };

  const panel = el('div', 'panel grouped simulator');
  const head = el('div', 'simulator-head');
  head.appendChild(el('h3', null, 'Simulação da nota final'));
  const reset = el('button', 'simulator-reset', 'Restaurar padrões');
  reset.type = 'button';
  head.appendChild(reset);
  panel.appendChild(head);
  const body = el('div', 'simulator-body');
  const controls = el('div', 'simulator-controls');
  const outcome = el('div', 'simulator-outcome');
  outcome.setAttribute('aria-live', 'polite');
  body.appendChild(controls);
  body.appendChild(el('div', 'simulator-divider'));
  body.appendChild(outcome);
  panel.appendChild(body);
  const how = el('details', 'scope-details');
  const howSummary = el('summary');
  howSummary.appendChild(svgIcon(ICON_DISCLOSURE, 'disclosure-icon', 12));
  howSummary.appendChild(document.createTextNode('Como a simulação calcula'));
  how.appendChild(howSummary);
  how.appendChild(el('p', 'scope-note',
    'Itens com nota usam a nota (real ou editada na tabela); os sem nota (fora a prova) usam a nota assumida. A participação multiplica a média final ('
    + Object.entries(proj.participation).map(([k, v]) => `${k} ×${fmtNumber(v)}`).join(', ')
    + '), então a meta efetiva é meta ÷ multiplicador. Simulação local: nada é enviado à Adalove.'));
  panel.appendChild(how);
  root.appendChild(panel);

  const projItems = () => st.effective().map(i => ({ group: i.group, weight: i.weight, grade: i.grade }));

  function renderOutcome() {
    const effective = st.effective();
    const r = projectGrades(projItems(), settings, proj.participation);
    outcome.innerHTML = '';
    renderNotasHeadline(r, effective, settings);
    if (!r) return;

    // The note needed on the exam is the tab's headline; here only what
    // the headline doesn't say, and no row that would repeat another one.
    const final = el('div', 'outcome-final');
    const row = (label, value, strong) => {
      const line = el('div', 'outcome-row');
      line.appendChild(el('span', null, label));
      line.appendChild(el(strong ? 'strong' : 'span', null, value));
      return line;
    };
    final.appendChild(row('Média final projetada', fmtNumber(r.projectedFinal), true));
    if (r.multiplier !== 1) {
      final.appendChild(row(`Com participação ${settings.participation} (×${fmtNumber(r.multiplier)})`, fmtNumber(r.projectedWithParticipation), true));
      final.appendChild(row('Meta efetiva', fmtNumber(r.effectiveTarget)));
    }
    const m = notasMetrics(effective);
    if (m) final.appendChild(row('Peso ainda sem nota', fmtPercent(1 - m.gradedWeight / m.totalWeight)));
    outcome.appendChild(final);
  }

  function field(labelText, control, cls) {
    const wrap = el('label', `simulator-field${cls ? ` ${cls}` : ''}`);
    wrap.appendChild(el('span', 'field-label', labelText));
    wrap.appendChild(control);
    if (control.gradeError) wrap.appendChild(control.gradeError);
    return wrap;
  }

  function settingInput(label, get, set) {
    const input = el('input', 'simulator-input');
    input.gradeError = gradeField(input, { getValue: get, onValid: v => { set(v); update(); }, label }).error;
    return input;
  }

  function choice(labelText, options, current, onChange, cls) {
    const group = el('div', `simulator-field${cls ? ` ${cls}` : ''}`);
    group.appendChild(el('span', 'field-label', labelText));
    const bar = el('div', 'kind-filter');
    const buttons = options.map(o => {
      const b = el('button', null, o.label);
      b.type = 'button';
      if (o.title) b.title = o.title;
      bar.appendChild(b);
      return b;
    });
    group.appendChild(bar);
    const pill = segmentPill(bar, buttons);
    setupTablist(bar, buttons, {
      label: labelText,
      initial: Math.max(0, options.findIndex(o => o.value === current)),
      onSelect: i => { pill.place(canAnimate()); onChange(options[i].value); },
    });
    return group;
  }

  function update() { save(); renderOutcome(); }

  // "Por categoria" adds a row of assumed grades; switching mode only adds
  // or removes that row, so the segment just clicked (and its focus) stays.
  // Added by a click, the row fades in; removed, it goes at once.
  let assumedRow = null;
  function syncAssumed(animate) {
    const wanted = settings.mode === 'categoria';
    if (!wanted && assumedRow) {
      assumedRow.remove();
      assumedRow = null;
    } else if (wanted && !assumedRow) {
      assumedRow = el('div', 'simulator-assumed');
      proj.assumedGroups.forEach(g => {
        const info = categoryInfo(g, st.groupLabel[g]);
        assumedRow.appendChild(field(info.label, settingInput(`Nota assumida — ${info.label}`, () => settings.assumed[g], v => { settings.assumed[g] = v; }), 'assumed-field'));
      });
      controls.appendChild(assumedRow);
      if (animate) fadeIn(assumedRow);
    }
  }

  // Built at load and again by "Restaurar padrões" (which re-syncs every
  // value, without any fade).
  function renderControls() {
    controls.innerHTML = '';
    assumedRow = null;
    controls.appendChild(field('Meta final', settingInput('Meta final', () => settings.target, v => { settings.target = v; })));
    controls.appendChild(choice('Participação',
      Object.keys(proj.participation).map(k => ({ value: k, label: k, title: `×${fmtNumber(proj.participation[k])}` })),
      settings.participation, v => { settings.participation = v; update(); }, 'participation-field'));
    controls.appendChild(choice('Nota para itens sem nota', [
      { value: 'manter', label: 'Até o momento', title: 'Manter a média até o momento' },
      { value: 'categoria', label: 'Por categoria', title: 'Uma nota assumida por categoria' },
    ], settings.mode, v => { settings.mode = v; syncAssumed(true); update(); }));
    syncAssumed(false);
  }

  reset.addEventListener('click', () => {
    settings = sanitizeSettings(null, proj.defaults, proj.participation);
    try { localStorage.removeItem(storageKey); } catch (e) { /* storage blocked */ }
    renderControls();
    renderOutcome();
  });

  renderControls();
  st.subscribe(renderOutcome);
});

// ── Notas: tabela de atividades (sidebar) ───────────────────────────────
if (NOTAS_STATE) safeRender('notas', function renderNotasTable() {
  const st = NOTAS_STATE;
  const root = document.getElementById('notas-activities');
  const panel = el('div', 'panel sidebar-panel activities-panel');

  const head = el('div', 'sidebar-head activities-head');
  head.appendChild(el('h2', 'panel-title', 'Atividades avaliativas'));
  const discard = el('button', 'activities-discard', 'Descartar edições');
  discard.type = 'button';
  head.appendChild(discard);
  panel.appendChild(head);

  const filters = el('div', 'activities-filters');
  const select = (label, options) => {
    const s = el('select', 'activities-select');
    s.setAttribute('aria-label', label);
    options.forEach(([value, text]) => {
      const o = el('option', null, text);
      o.value = value;
      s.appendChild(o);
    });
    filters.appendChild(s);
    return s;
  };
  const groupsPresent = [...new Set(st.items.map(i => i.group))]
    .map(key => ({ key })).sort(byCategoryOrder).map(g => g.key);
  const catSelect = select('Filtrar por categoria', [['', 'Todas as categorias'],
    ...groupsPresent.map(k => [k, categoryInfo(k, st.groupLabel[k]).label])]);
  const statusSelect = select('Filtrar por nota', [['', 'Com e sem nota'], ['com', 'Com nota'], ['sem', 'Sem nota']]);
  panel.appendChild(filters);

  const scroll = el('div', 'sidebar-scroll activities-scroll');
  const table = el('table', 'activities-table');
  const caption = el('caption', 'sr-only', 'Atividades avaliativas — clique no cabeçalho para ordenar; a nota pode ser editada como simulação local');
  table.appendChild(caption);
  const colgroup = el('colgroup');
  ['col-week', 'col-type', 'col-title', 'col-weight', 'col-grade'].forEach(c => colgroup.appendChild(el('col', c)));
  table.appendChild(colgroup);
  const thead = el('thead');
  const headRow = el('tr');
  const COLUMNS = [
    { key: 'week', label: 'Sem.' },
    { key: 'group', label: 'Tipo' },
    { key: 'title', label: 'Atividade' },
    { key: 'weight', label: 'Peso', numeric: true },
    { key: 'grade', label: 'Nota', numeric: true },
  ];
  let sortKey = 'week';
  let sortDir = 'asc';
  const headers = COLUMNS.map(col => {
    const th = el('th');
    th.scope = 'col';
    if (col.numeric) th.classList.add('num');
    th.classList.add(`th-${col.key}`);
    const b = el('button', 'sort-btn');
    b.type = 'button';
    b.appendChild(el('span', null, col.label));
    b.appendChild(el('span', 'sort-indicator'));
    b.addEventListener('click', () => {
      if (sortKey === col.key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else { sortKey = col.key; sortDir = 'asc'; }
      renderRows();
    });
    th.appendChild(b);
    headRow.appendChild(th);
    return { col, th };
  });
  thead.appendChild(headRow);
  table.appendChild(thead);
  const tbody = el('tbody');
  table.appendChild(tbody);
  scroll.appendChild(table);
  panel.appendChild(scroll);
  const count = el('p', 'meta activities-count');
  panel.appendChild(count);
  panel.appendChild(el('p', 'meta activities-note',
    'Notas editadas são só simulação e ficam neste navegador.'));
  root.appendChild(panel);

  const sortValue = (i, key) => (key === 'group' ? categoryInfo(i.group, i.groupLabel).label
    : key === 'title' ? sentenceCase(i.title) : i[key]);

  function compare(a, b) {
    const va = sortValue(a, sortKey), vb = sortValue(b, sortKey);
    // Sem nota always sorts last, whatever the direction.
    if (va === null && vb === null) return a.index - b.index;
    if (va === null) return 1;
    if (vb === null) return -1;
    const dir = sortDir === 'asc' ? 1 : -1;
    const c = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'pt-BR');
    return c * dir || a.index - b.index;
  }

  function updateRowState(tr, item) {
    tr.classList.toggle('is-edited', item.edited);
    tr.classList.toggle('pending', item.grade === null);
    const tag = tr.querySelector('.simulated-tag');
    const undo = tr.querySelector('.grade-undo');
    tag.hidden = !item.edited;
    undo.hidden = !item.edited;
    const original = item.originalGrade === null ? 'sem nota' : fmtNumber(item.originalGrade);
    tag.textContent = `Simulada · original: ${original}`;
    tag.title = `Nota editada só neste navegador — a nota na Adalove é: ${original}`;
  }

  function renderDiscard() {
    const n = st.editCount();
    discard.hidden = n === 0;
    discard.textContent = n === 1 ? 'Descartar 1 edição' : `Descartar ${n} edições`;
  }

  function renderRows() {
    headers.forEach(({ col, th }) => {
      const on = col.key === sortKey;
      th.setAttribute('aria-sort', on ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
      th.querySelector('.sort-indicator').textContent = on ? (sortDir === 'asc' ? '↑' : '↓') : '';
    });
    const all = st.effective();
    const shown = all
      .filter(i => !catSelect.value || i.group === catSelect.value)
      .filter(i => !statusSelect.value || (statusSelect.value === 'com') === (i.grade !== null))
      .sort(compare);
    tbody.innerHTML = '';
    shown.forEach(item => {
      const tr = el('tr');
      tr.dataset.id = item.id;
      const info = categoryInfo(item.group, item.groupLabel);
      tr.appendChild(el('td', 'num week-cell', String(item.week).padStart(2, '0')));
      tr.appendChild(el('td', 'type-cell', info.one));
      const titleCell = el('td', 'activity-cell');
      const title = el('span', 'activity-title', sentenceCase(item.title));
      title.title = item.title;
      titleCell.appendChild(title);
      // On phones the Tipo column is hidden and the type moves into this
      // line, as text (never as a color only).
      const metaLine = el('span', 'activity-meta');
      metaLine.appendChild(el('span', 'activity-type', info.one));
      const meta = [item.subject ? subjectAbbr(item.subject) : item.axis, item.makeup ? 'Substitutiva' : null].filter(Boolean).join(' · ');
      if (meta) metaLine.appendChild(el('span', 'activity-meta-text', meta));
      titleCell.appendChild(metaLine);
      tr.appendChild(titleCell);
      const tag = el('span', 'simulated-tag', 'Nota simulada');
      titleCell.appendChild(tag);
      tr.appendChild(el('td', 'num weight-cell', String(item.weight)));

      const gradeCell = el('td', 'num grade-cell');
      const wrap = el('div', 'grade-edit');
      const input = el('input', 'grade-input');
      input.placeholder = '—';
      const undo = el('button', 'grade-undo');
      undo.type = 'button';
      undo.setAttribute('aria-label', `Desfazer edição — ${sentenceCase(item.title)}`);
      undo.title = 'Desfazer edição';
      undo.appendChild(svgIcon('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>', 'grade-undo-icon', 12));
      let current = item;
      const field = gradeField(input, {
        label: `Nota de ${sentenceCase(item.title)}`,
        getValue: () => current.grade,
        allowEmpty: true,
        onValid: g => {
          st.setEdit(item.id, g);
          current = st.effective().find(i => i.id === item.id);
          updateRowState(tr, current);
          renderDiscard();
        },
      });
      undo.addEventListener('click', () => {
        st.setEdit(item.id, null);
        current = st.effective().find(i => i.id === item.id);
        field.show();
        updateRowState(tr, current);
        renderDiscard();
        input.focus();
      });
      wrap.appendChild(input);
      wrap.appendChild(undo);
      gradeCell.appendChild(wrap);
      titleCell.appendChild(field.error);
      tr.appendChild(gradeCell);
      updateRowState(tr, item);
      tbody.appendChild(tr);
    });
    if (!shown.length) {
      const tr = el('tr');
      const td = el('td', 'activities-empty', 'Nenhuma atividade com esses filtros.');
      td.colSpan = COLUMNS.length;
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
    count.textContent = `${shown.length} de ${all.length} atividades`;
    renderDiscard();
  }

  discard.addEventListener('click', () => {
    st.clearEdits();
    renderRows();
  });
  catSelect.addEventListener('change', renderRows);
  statusSelect.addEventListener('change', renderRows);
  renderRows();
});

// ── Faltas ───────────────────────────────────────────────────────────────
// A "check-in" is one chamada: one period (attendance1..3) of one encontro.
// Main column: the headline sentence with the check-ins still available
// (and how many full days that is), then the % de faltas on a ruler from 0
// to 25% with the 20% limit marked. Sidebar: the folha de chamada, a
// week × weekday calendar with one letter per chamada. Each block renders on
// its own (safeRender): a missing budget only drops the headline.
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const CHECK_STATUS = {
  presente: { mark: 'P', text: 'Presente' },
  falta: { mark: 'F', text: 'Falta' },
  pendente: { mark: '–', text: 'Não lançado' },
  futuro: { mark: '–', text: 'Ainda não aconteceu' },
};

function fullDaysText(n) {
  if (n <= 0) return 'nenhum dia completo';
  return n === 1 ? '1 dia completo' : `${n} dias completos`;
}

// Faltas headline: one sentence with the numbers heavier.
// "Ainda dá para faltar 12 check-ins, ou 4 dias completos." With periods of
// different weights, one option per weight ("5 check-ins de 1h ou 2 de 2h")
// and the days part reads "o equivalente a", so two "ou" never chain. Past
// the limit, the sentence says so, in red.
function budgetBlock(b, s) {
  const block = el('section', 'faltas-budget');
  block.dataset.metric = 'restantes';
  const h = el('h2', 'faltas-headline');
  block.appendChild(h);
  const add = (...parts) => parts.forEach(p => h.appendChild(typeof p === 'string' ? document.createTextNode(p) : p));

  if (b.remainingHours <= 0) {
    block.classList.add('is-over');
    add('Você atingiu o limite de faltas.');
    return block;
  }

  const mixed = b.unit !== 'chamadas';
  // No check-in left (time left is smaller than one chamada): a risk.
  if (!mixed && b.remainingCalls === 0) block.classList.add('is-risk');
  add('Ainda dá para faltar ');
  if (!mixed) {
    // The number and its unit never part.
    const amount = el('span', 'nowrap');
    amount.append(el('span', 'num budget-number', String(b.remainingCalls)), ' ',
      b.remainingCalls === 1 ? 'check-in' : 'check-ins');
    add(amount);
  } else {
    block.classList.add('is-mixed');
    const options = el('span', 'budget-options');
    [...b.remainingByWeight].sort((x, y) => x.weight - y.weight).forEach((x, i) => {
      const opt = el('span', 'budget-option');
      if (i) options.appendChild(el('span', 'budget-or', ' ou '));
      opt.appendChild(el('span', 'num budget-number', String(x.calls)));
      opt.appendChild(document.createTextNode(' '));
      if (!i) {
        opt.appendChild(el('span', 'nowrap', x.calls === 1 ? 'check-in' : 'check-ins'));
        opt.appendChild(document.createTextNode(' '));
      }
      opt.appendChild(numEl('budget-unit', `de ${fmtHours(x.weight)}`));
      options.appendChild(opt);
    });
    add(options);
  }

  const days = b.remainingFullDays;
  if (days !== null && days !== undefined) {
    add(', ');
    const daysEl = el('span', 'budget-days');
    const words = fullDaysText(days);
    daysEl.appendChild(document.createTextNode(mixed ? 'o equivalente a ' : 'ou '));
    if (days > 0) {
      daysEl.appendChild(el('span', 'num', String(days)));
      daysEl.appendChild(document.createTextNode(words.slice(String(days).length)));
    } else {
      daysEl.appendChild(document.createTextNode(words));
    }
    add(daysEl);
  }
  add('.');
  return block;
}

// The ruler's figure: the API's absencesPercentage is the official one; the
// local one only stands in when the API didn't send it.
function faltasPercentage(s, b) {
  const fromApi = s.absencesPercentage !== null && s.absencesPercentage !== undefined;
  return { fromApi, pct: fromApi ? s.absencesPercentage : (b ? b.localPercentage : null) };
}

// % de faltas on a ruler that ends at the limit: 0 to 20%, a notch every
// point, labels every 5%, the last one being the limit. The current figure
// is an ink bar up to its place; close to the limit (or past it, when the
// bar is full) the bar, the number and the limit label turn red.
function rulerBlock(s, b) {
  const block = el('section', 'faltas-percent');
  block.dataset.metric = 'percentual';

  const { fromApi, pct } = faltasPercentage(s, b);
  const has = pct !== null && pct !== undefined;
  const over = has && pct >= s.limit;
  const scaleMax = s.limit;
  const tone = !has ? 'none' : over ? 'over' : pct >= s.limit * 0.75 ? 'near' : 'ok';
  const at = f => `${Math.max(0, Math.min(1, f)) * 100}%`;

  const reading = el('p', 'ruler-reading');
  reading.appendChild(numEl('num ruler-number', fmtPercent(pct)));
  reading.appendChild(document.createTextNode(' de faltas'));
  block.appendChild(reading);

  const ruler = el('div', `ruler ruler--${tone}`);
  const label = has
    ? `${fmtPercent(pct)} de faltas, limite de ${fmtPercent(s.limit)}${over ? ' — limite atingido' : ''}`
    : `Percentual de faltas indisponível, limite de ${fmtPercent(s.limit)}`;
  ruler.setAttribute('role', 'img');
  ruler.setAttribute('aria-label', label);
  ruler.title = label;
  const track = el('div', 'ruler-track');
  const points = Math.round(scaleMax * 100);
  for (let i = 1; i < points; i++) {
    const mark = el('span', `ruler-mark${i % 5 === 0 ? ' is-major' : ''}`);
    mark.style.left = at(i / points);
    track.appendChild(mark);
  }
  if (has && pct > 0) {
    const fill = el('span', 'ruler-value');
    fill.style.width = at(pct / scaleMax);
    track.appendChild(fill);
  }
  ruler.appendChild(track);

  const scale = el('div', 'ruler-scale');
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const t = el('span', `ruler-tick${i === steps ? ' ruler-limit-label' : ''}`, fmtPercent(scaleMax * f));
    t.style.left = at(f);
    scale.appendChild(t);
  }
  ruler.appendChild(scale);
  block.appendChild(ruler);

  const detail = !has ? 'Percentual indisponível'
    : over ? 'Limite de faltas atingido'
    : fromApi ? null : 'Calculado pelas chamadas';
  if (detail) block.appendChild(el('p', `ruler-detail${over ? ' is-over' : ''}`, detail));
  if (b && b.divergent) {
    const text = `Pelas chamadas: ${fmtPercent(b.localPercentage)}; a Adalove informa ${fmtPercent(b.apiPercentage)}. Confira na Adalove.`;
    block.appendChild(el('p', 'faltas-warning', text));
  }
  return block;
}

// Simulação de faltas: "Check-ins que vou usar" and what that leaves. The
// headline keeps the real numbers; the simulated part shows on the ruler as
// a hatched segment after the real bar. With mixed weights the student picks
// the weight of the check-ins. Kept per turma in localStorage; nothing is
// sent anywhere and the export keeps the real data. No motion while typing.
function absenceSimulator(b, s, ruler) {
  const block = el('section', 'grouped faltas-sim');
  block.dataset.metric = 'simulacao';
  block.appendChild(el('h2', 'panel-title', 'Simulação de faltas'));

  const storageKey = `adalove:simulador-faltas:${DATA.turma}`;
  let state = { used: 0, weight: null };
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey));
    if (raw && typeof raw === 'object') {
      state.used = Number.isFinite(raw.used) ? raw.used : 0;
      state.weight = typeof raw.weight === 'number' ? raw.weight : null;
    }
  } catch (e) { /* storage blocked / bad JSON */ }
  const save = () => {
    try {
      if (state.used) localStorage.setItem(storageKey, JSON.stringify(state));
      else localStorage.removeItem(storageKey);
    } catch (e) { /* storage blocked */ }
  };

  const { pct } = faltasPercentage(s, b);
  const mixed = b.unit !== 'chamadas';
  const controls = el('div', 'faltas-sim-controls');
  block.appendChild(controls);

  if (mixed) {
    const weights = [...b.weights].sort((x, y) => x - y);
    if (!weights.includes(state.weight)) state.weight = weights[0];
    const group = el('div', 'simulator-field');
    group.appendChild(el('span', 'field-label', 'Peso de cada check-in'));
    const bar = el('div', 'kind-filter');
    const buttons = weights.map(w => {
      const btn = el('button', null, fmtHours(w));
      btn.type = 'button';
      bar.appendChild(btn);
      return btn;
    });
    group.appendChild(bar);
    controls.appendChild(group);
    const pill = segmentPill(bar, buttons);
    setupTablist(bar, buttons, {
      label: 'Peso de cada check-in',
      initial: weights.indexOf(state.weight),
      onSelect: i => { pill.place(canAnimate()); state.weight = weights[i]; update(); },
    });
  }

  const field = el('div', 'simulator-field');
  const inputId = 'faltas-sim-input';
  const lbl = el('label', 'field-label', 'Check-ins que vou usar');
  lbl.htmlFor = inputId;
  field.appendChild(lbl);
  const stepper = el('div', 'stepper');
  const minus = el('button', 'stepper-btn', '−');
  minus.type = 'button';
  minus.setAttribute('aria-label', 'Um check-in a menos');
  const input = el('input', 'simulator-input faltas-sim-input');
  input.id = inputId;
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = '0';
  input.step = '1';
  const plus = el('button', 'stepper-btn', '+');
  plus.type = 'button';
  plus.setAttribute('aria-label', 'Um check-in a mais');
  stepper.append(minus, input, plus);
  field.appendChild(stepper);
  controls.appendChild(field);

  const outcome = el('div', 'faltas-sim-outcome');
  outcome.setAttribute('aria-live', 'polite');
  block.appendChild(outcome);

  // The simulated stretch on the ruler: after the real bar, hatched.
  const track = ruler.querySelector('.ruler-track');
  const sim = el('span', 'ruler-sim');
  sim.setAttribute('aria-hidden', 'true');
  track.appendChild(sim);

  const row = (label, value, cls) => {
    const line = el('div', `outcome-row${cls ? ` ${cls}` : ''}`);
    line.appendChild(el('span', null, label));
    line.appendChild(el('strong', null, value));
    return line;
  };

  function render(typing) {
    const r = simulateAbsences(b, state.used, state.weight, pct);
    input.max = String(r.maxCalls);
    if (!typing) input.value = String(r.used);
    minus.disabled = r.used <= 0;
    plus.disabled = r.used >= r.maxCalls;

    outcome.innerHTML = '';
    const left = mixed
      ? r.remainingByWeight.map((x, i) => `${x.calls}${i ? '' : x.calls === 1 ? ' check-in' : ' check-ins'} de ${fmtHours(x.weight)}`).join(' ou ')
      : plural(r.remainingCalls, 'check-in', 'check-ins');
    outcome.appendChild(row('Sobram', left, 'sim-left'));
    if (r.remainingFullDays !== null) outcome.appendChild(row('Dias completos que sobram', String(r.remainingFullDays), 'sim-days'));
    if (r.projectedPercentage !== null) {
      const near = r.projectedPercentage >= s.limit * 0.75;
      outcome.appendChild(row('Faltas projetadas', fmtPercent(r.projectedPercentage), `sim-percent${near ? ' is-risk' : ''}`));
    }

    const base = pct || 0;
    if (r.usedHours > 0 && r.projectedPercentage !== null) {
      const from = Math.min(1, base / s.limit);
      const to = Math.min(1, r.projectedPercentage / s.limit);
      sim.style.left = `${from * 100}%`;
      sim.style.width = `${Math.max(0, to - from) * 100}%`;
      sim.hidden = false;
    } else {
      sim.hidden = true;
    }
    return r;
  }

  function update(typing) {
    const r = render(typing);
    state.used = r.used;
    save();
  }

  input.addEventListener('input', () => {
    const n = input.value.trim() === '' ? 0 : Math.trunc(Number(input.value));
    state.used = Number.isFinite(n) ? n : 0;
    update(true);
  });
  input.addEventListener('change', () => render(false));
  minus.addEventListener('click', () => { state.used = Math.max(0, state.used - 1); update(); });
  plus.addEventListener('click', () => { state.used += 1; update(); });

  update();
  return block;
}

// Presença por dia: a calendar — one row per week (Monday first), one column
// per weekday that has encontros; each day shows its date and one lettered
// mark per chamada. Title and disciplina go to the tooltip / screen reader.
function attendanceCalendar(encontros) {
  const days = encontros.map(e => ({ e, d: parseBrDate(e.date) })).filter(x => x.d);
  const weekdays = [1, 2, 3, 4, 5];
  if (days.some(x => x.d.getDay() === 6)) weekdays.push(6);
  if (days.some(x => x.d.getDay() === 0)) weekdays.push(0);
  const mondayKey = d => {
    const m = new Date(d);
    m.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return `${m.getFullYear()}${_pad(m.getMonth() + 1)}${_pad(m.getDate())}`;
  };
  const weeks = [];
  days.forEach(x => {
    const key = mondayKey(x.d);
    let w = weeks[weeks.length - 1];
    if (!w || w.key !== key) { w = { key, week: x.e.week, byDay: {} }; weeks.push(w); }
    (w.byDay[x.d.getDay()] = w.byDay[x.d.getDay()] || []).push(x);
  });

  const table = el('table', 'cal');
  table.appendChild(el('caption', 'sr-only', 'Presença por dia: uma linha por semana; em cada dia, uma marca por chamada (P presente, F falta, – não lançado)'));
  const thead = el('thead');
  const hr = el('tr');
  const corner = el('th', 'cal-week');
  corner.appendChild(el('span', 'sr-only', 'Semana'));
  hr.appendChild(corner);
  weekdays.forEach(wd => {
    const th = el('th', null, WEEKDAYS[wd]);
    th.scope = 'col';
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = el('tbody');
  weeks.forEach(w => {
    const tr = el('tr');
    const th = el('th', 'cal-week', w.week ? `S${w.week}` : '');
    th.scope = 'row';
    if (w.week) th.setAttribute('aria-label', `Semana ${w.week}`);
    tr.appendChild(th);
    weekdays.forEach(wd => {
      const td = el('td');
      (w.byDay[wd] || []).forEach(x => td.appendChild(calendarDay(x.e)));
      if (!td.childNodes.length) td.classList.add('cal-empty');
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  return table;
}

function calendarDay(e) {
  const key = dateKey(e.date);
  const future = key > TODAY_KEY;
  const day = el('div', 'cal-day');
  day.dataset.date = e.date;
  if (e.missedPeriods) day.classList.add('has-absence');
  if (future) day.classList.add('is-future');
  if (key === TODAY_KEY) {
    day.classList.add('is-today');
    day.setAttribute('aria-current', 'date');
  }
  const what = [e.label, sentenceCase(e.title)].filter(Boolean).join(': ');
  day.title = `${friendlyDate(e.date)}${key === TODAY_KEY ? ' (hoje)' : ''} — ${what}`;

  const head = el('span', 'cal-date');
  const d = parseBrDate(e.date);
  if (d) {
    // The month drops on phones, where seven columns leave room only for
    // the day; the full date stays in the tooltip and screen-reader text.
    head.appendChild(el('span', 'cal-dd', _pad(d.getDate())));
    head.appendChild(el('span', 'cal-mm', ` ${MONTHS[d.getMonth()]}`));
  } else {
    head.appendChild(el('span', null, e.date));
  }
  if (e.allowance) {
    const tag = el('span', 'cal-allowance', 'A');
    const detail = [e.allowance.type, e.allowance.period && `Período: ${e.allowance.period}`, e.allowance.reason,
      e.allowance.ticket && `Chamado ${e.allowance.ticket}`].filter(Boolean).join(' — ');
    tag.title = detail ? `Abono: ${detail}` : 'Abono';
    tag.setAttribute('role', 'img');
    tag.setAttribute('aria-label', tag.title);
    head.appendChild(tag);
  }
  day.appendChild(head);
  day.appendChild(el('span', 'sr-only', `${friendlyDate(e.date)}: ${what}`));

  const marks = el('span', 'cal-marks');
  e.periods.forEach(p => {
    const statusKey = p.status === 'pendente' && future ? 'futuro' : p.status;
    const info = CHECK_STATUS[statusKey] || { mark: '?', text: `Registro ${p.code}` };
    const mark = el('span', `check-mark ${p.status}`, info.mark);
    const label = `Período ${p.index}${p.hours ? ` (${fmtHours(p.hours)})` : ''}: ${info.text}`
      + (p.status === 'falta' && e.allowance ? ' (dia com abono)' : '');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', label);
    mark.title = label;
    marks.appendChild(mark);
  });
  day.appendChild(marks);
  return day;
}

safeRender('faltas', function renderFaltas() {
  const faltas = DATA.faltas;
  if (!faltas) {
    showHiddenNotice('faltas', UNAVAILABLE_TEXT);
    return;
  }
  if (faltas.hidden) {
    showHiddenNotice('faltas', 'Esta turma oculta a frequência na Adalove.');
    return;
  }
  const s = faltas.summary;
  const b = faltas.budget || null;
  const encontros = faltas.encontros || [];

  const summary = document.getElementById('faltas-summary');
  if (b) safeRender('faltas', () => summary.appendChild(budgetBlock(b, s)));
  let ruler = null;
  safeRender('faltas', () => { ruler = summary.appendChild(rulerBlock(s, b)); });
  if (b && b.remainingHours > 0 && ruler) safeRender('faltas', () => summary.appendChild(absenceSimulator(b, s, ruler)));

  safeRender('faltas', function renderAbonoNote() {
    if (!s.encontrosComAbono) return;
    // The abono itself is written out (date and type), not only in the
    // tooltip of the "A" on the calendar.
    const days = encontros.filter(e => e.allowance).map(e =>
      [headlineDate(e.date), e.allowance.type].filter(Boolean).join(', '));
    let text = `Abono em ${plural(s.encontrosComAbono, 'dia', 'dias')}`
      + (days.length ? `: ${days.join('; ')}` : '') + ' (A no calendário).';
    if (b && b.missedWithAllowanceHours) {
      const amount = b.unit === 'chamadas'
        ? plural(Math.floor(b.remainingIfAllowanceExcused / b.weight + 1e-9), 'check-in', 'check-ins')
        : fmtHours(b.remainingIfAllowanceExcused);
      text += ` Se o abono retirar essas faltas, restariam ${amount}.`;
    }
    const note = document.getElementById('faltas-note');
    note.textContent = text;
    note.hidden = false;
  });

  safeRender('faltas', function renderFaltasDays() {
    const root = document.getElementById('faltas-days');
    const panel = el('div', 'panel sidebar-panel days-panel');
    const head = el('div', 'sidebar-head');
    head.appendChild(el('h2', 'panel-title', 'Presença por dia'));
    panel.appendChild(head);
    root.appendChild(panel);
    if (!encontros.length) {
      panel.appendChild(el('p', 'days-empty', 'Nenhum encontro encontrado.'));
      return;
    }
    const scroll = el('div', 'sidebar-scroll days-scroll');
    scroll.tabIndex = 0;
    scroll.setAttribute('aria-label', 'Calendário de presença do módulo');
    scroll.appendChild(attendanceCalendar(encontros));
    panel.appendChild(scroll);

    // When the tab first opens, bring today's week (or the next encontro's)
    // into view inside the calendar — the page itself doesn't move.
    onFirstShow('faltas', function scrollToToday() {
      const cells = [...scroll.querySelectorAll('.cal-day')];
      const target = cells.find(c => dateKey(c.dataset.date) >= TODAY_KEY) || cells[cells.length - 1];
      const row = target && target.closest('tr');
      const firstRow = scroll.querySelector('tbody tr');
      if (!row || row === firstRow) return;
      // A third of the list stays above it, so the latest weeks keep context.
      scroll.scrollTop += row.getBoundingClientRect().top - scroll.getBoundingClientRect().top - scroll.clientHeight / 3;
    });
  });
});

// ── Turma ────────────────────────────────────────────────────────────────
safeRender('turma', function renderTurma() {
  const info = DATA.turmaInfo;
  document.getElementById('turma-caption').textContent = info.caption || DATA.turma;

  const dl = document.getElementById('turma-details');
  [
    ['Módulo', info.moduloCaption],
    ['Descrição', info.moduloDescricao],
    ['Orientador(a)', info.orientador],
    ['Grupo', info.grupo],
    ['Data da sessão', /^\d{4}-\d{2}-\d{2}$/.test(info.dataSessao || '')
      ? friendlyDate(info.dataSessao.split('-').reverse().join('/')) + ` de ${info.dataSessao.slice(0, 4)}`
      : info.dataSessao],
  ].forEach(([label, value]) => {
    if (!value) return;
    dl.appendChild(el('dt', null, label));
    dl.appendChild(el('dd', null, value));
  });

  const list = document.getElementById('turma-disciplinas');
  if (!info.disciplinas.length) {
    list.replaceWith(emptyState('Nenhuma disciplina mapeada encontrada.'));
  } else {
    info.disciplinas.forEach(d => {
      const li = el('li');
      const subject = el('span', 'disciplina-name');
      subject.appendChild(tag(d.subject));
      if (subjectAbbr(d.subject) !== d.subject) subject.appendChild(el('span', 'disciplina-full', d.subject));
      li.appendChild(subject);
      const people = el('ul', 'people');
      d.professors.forEach(name => people.appendChild(el('li', 'person', name)));
      li.appendChild(people);
      list.appendChild(li);
    });
  }
});

// ── Tabs ─────────────────────────────────────────────────────────────────
const tabs = [...document.querySelectorAll('.tab')];
const views = document.querySelectorAll('.view');
const exportLinks = document.querySelectorAll('.export-link');
tabs.forEach(t => {
  t.id = `tab-${t.dataset.view}`;
  t.setAttribute('aria-controls', `view-${t.dataset.view}`);
});
views.forEach(v => {
  v.setAttribute('role', 'tabpanel');
  v.setAttribute('aria-labelledby', `tab-${v.id.replace(/^view-/, '')}`);
});

// The content enters once, the first time a tab opens: the first block
// leads and the body follows 50ms behind and travels less. Later switches
// (dozens a day) only fade (see showView).
function enterView(view) {
  if (!canAnimate()) return;
  view.getAnimations({ subtree: true }).forEach(a => a.cancel());
  const reduce = reducedMotion();
  [...view.children].forEach((part, i) => {
    const lead = i === 0;
    // Fade only: a page that changes stays in place (no bottom-up travel).
    const from = { opacity: 0 };
    const to = { opacity: 1 };
    part.animate([from, to], {
      duration: reduce ? 160 : 200,
      delay: reduce || lead ? 0 : 50,
      easing: EASE_OUT,
      fill: 'backwards',
    });
  });
}

// The bars of a tab grow from their start, once, the first time it opens.
function growBars(view) {
  if (!canAnimate() || reducedMotion()) return;
  // Short, shrinking gaps so the group reads as one wave and lands near 300ms.
  const delays = [30, 55, 75, 90];
  view.querySelectorAll('.progress-bar > span, .ruler-value').forEach((bar, i) => {
    // Revealed by a clip with round corners, so the capsule's ends never
    // squash the way a scaleX would.
    bar.animate([{ clipPath: 'inset(0 100% 0 0 round 4px)' }, { clipPath: 'inset(0 0 0 0 round 4px)' }], {
      duration: 220,
      delay: delays[Math.min(i, delays.length - 1)],
      easing: EASE_OUT,
      fill: 'backwards',
    });
  });
}

// Later switches (dozens a day) bring the tab in with fadeIn, fade only,
// 280ms (240ms with reduced motion): no stagger, nothing after a key. The
// tab leaving goes at once (no crossfade). Quick clicks A→B→C start C from the opacity B was at, and
// whatever was still running in the tab leaving (its fade, its first
// entrance, its bars) is cancelled to its end state.
const shownViews = new Set();
let currentView = null;
function showView(name) {
  // setupTablist calls onSelect for the active tab too: re-clicking it must not blink.
  if (name === currentView) return;
  const prev = currentView && document.getElementById(`view-${currentView}`);
  let carry = null;
  if (prev) {
    // Read before cancelling: the opacity on screen if it was mid-fade.
    if (prev.getAnimations().length) carry = parseFloat(getComputedStyle(prev).opacity);
    prev.getAnimations({ subtree: true }).forEach(a => a.cancel());
  }
  views.forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  exportLinks.forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  runFirstShow(name);
  const view = document.getElementById(`view-${name}`);
  const first = !shownViews.has(name);
  // The first tab is on screen at load: no entrance for the page itself.
  // One entrance per container: the first opening keeps enterView + growBars.
  if (shownViews.size && first) {
    enterView(view);
    growBars(view);
  } else if (shownViews.size) {
    fadeIn(view, carry ?? 0);
  }
  shownViews.add(name);
  currentView = name;
}
const tabStrip = document.querySelector('.tabs');
const tabIndicator = tabStrip.querySelector('.tab-indicator');

// The selection pill: a copy of the tab row in the active style, clipped to
// the chosen tab with clip-path: inset(… round 999px) (see .tab-indicator).
// The clip slides between tabs and its round ends stay round all the way. A
// new click starts from the clip on screen, read before the running
// animation is cancelled. Placed without motion at load, on resize, after a
// keyboard move and with reduced motion.
const tabHighlight = tabIndicator && tabIndicator.querySelector('.tab-highlight');
const highlightItems = tabHighlight ? tabs.map(t => tabHighlight.appendChild(el('span', 'tab-highlight-item', t.textContent))) : [];

function syncHighlight() {
  tabIndicator.style.width = tabStrip.scrollWidth + 'px';
  highlightItems.forEach((item, i) => {
    const t = tabs[i];
    item.style.left = t.offsetLeft + 'px';
    item.style.top = t.offsetTop + 'px';
    item.style.width = t.offsetWidth + 'px';
    item.style.height = t.offsetHeight + 'px';
  });
}

function clipFor(tab) {
  const w = tabIndicator.offsetWidth;
  const h = tabIndicator.offsetHeight;
  const right = w - tab.offsetLeft - tab.offsetWidth;
  const bottom = h - tab.offsetTop - tab.offsetHeight;
  return `inset(${tab.offsetTop}px ${right}px ${bottom}px ${tab.offsetLeft}px round 999px)`;
}

function placeIndicator(tab, animate) {
  if (!tabHighlight || !tab) return;
  const placed = tabIndicator.classList.contains('is-placed');
  // The value on screen right now, mid-flight included.
  const current = placed ? getComputedStyle(tabHighlight).clipPath : null;
  tabHighlight.getAnimations().forEach(a => a.cancel());
  syncHighlight();
  const to = clipFor(tab);
  tabHighlight.style.clipPath = to;
  tabIndicator.classList.add('is-placed');
  if (!animate || !current || current === 'none' || reducedMotion()) return;
  tabHighlight.animate([{ clipPath: current }, { clipPath: to }], { duration: 260, easing: EASE_IN_OUT });
}

setupTablist(tabStrip, tabs, {
  label: 'Seções do dashboard',
  onSelect: i => {
    showView(tabs[i].dataset.view);
    placeIndicator(tabs[i], canAnimate());
    // Phones scroll the tab strip sideways: keep the chosen tab in view.
    if (tabStrip.scrollWidth > tabStrip.clientWidth) tabs[i].scrollIntoView({ block: 'nearest', inline: 'center' });
  },
}).select(0);

safeRender(null, function wireTabIndicator() {
  const replace = () => placeIndicator(tabs.find(t => t.classList.contains('active')), false);
  window.addEventListener('resize', replace);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(replace);
});

// On phones the tab strip scrolls sideways; a fade on the side that still
// has tabs says there is more to see.
safeRender(null, function wireTabOverflow() {
  const update = () => {
    const max = tabStrip.scrollWidth - tabStrip.clientWidth;
    tabStrip.classList.toggle('more-left', max > 1 && tabStrip.scrollLeft > 1);
    tabStrip.classList.toggle('more-right', max > 1 && tabStrip.scrollLeft < max - 1);
  };
  tabStrip.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

// ── Exportar dados ───────────────────────────────────────────────────────
// The Markdown is rendered in Python (adalove/report/markdown.py) and
// embedded in DATA.exports; the page only hands it to the browser.
// An export missing from DATA (older Python generating the page) disables
// its button instead of downloading "undefined".
function wireExport(tab, filename) {
  const btn = document.getElementById(`export-${tab}`);
  if (!btn) return;
  const content = (DATA.exports || {})[tab];
  if (typeof content !== 'string') {
    btn.disabled = true;
    btn.title = UNAVAILABLE_TEXT;
    return;
  }
  btn.addEventListener('click', () => downloadText(filename, content));
}
['calendario', 'projeto', 'ponderadas', 'notas', 'faltas'].forEach(tab => wireExport(tab, `${tab}.md`));
