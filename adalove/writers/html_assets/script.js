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
function tag(label, subject) {
  const t = el('span', 'tag');
  const name = subject || label;
  const color = name ? subjectColor(name) : null;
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

function copyText(text, btn) {
  const original = btn.textContent;
  const done = () => {
    btn.textContent = 'Copiado!';
    btn.classList.add('copied');
    setTimeout(() => { btn.textContent = original; btn.classList.remove('copied'); }, 1200);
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
    toggle.addEventListener('click', () => {
      const expanded = body.classList.toggle('expanded');
      body.style.maxHeight = expanded ? 'none' : collapsed;
      toggle.textContent = expanded ? 'Ver menos' : 'Ver tudo';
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
const countText = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// The linha fina under a story's title: one short factual line, or nothing.
// A story whose news is a count: the count becomes the title (the tab
// already names the section).
function setStoryTitle(id, text) {
  const node = document.getElementById(id);
  if (node && text) node.textContent = text;
}

function setDek(id, text) {
  const dek = document.getElementById(id);
  if (!dek || !text) return;
  dek.textContent = text;
  dek.hidden = false;
}

// ── Componentes ──────────────────────────────────────────────────────────
// Small DOM factories shared by every tab, so each render function only
// describes *what* to show. Styling lives in style.css under the same names.

// Plus that turns into a minus when its <details> opens (CSS hides the
// vertical stroke); same 2px round stroke as the other icons.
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
  const btn = el('button', 'copy-btn', label);
  btn.type = 'button';
  btn.setAttribute('aria-live', 'polite');
  btn.addEventListener('click', () => copyText(getText(), btn));
  return btn;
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

// NavList — the vertical menu beside each split view (Sprints, disciplinas,
// semanas), built from data on top of Tablist.
// The visible label sits outside the tablist element, since a tablist may
// only contain tabs.
function navList(root, items, { label, getLabel, getColor, onSelect }) {
  root.appendChild(el('p', 'nav-label', label));
  const list = el('div', 'nav-items');
  root.appendChild(list);
  const buttons = items.map(item => {
    const b = el('button', null, getLabel(item));
    const color = getColor ? getColor(item) : null;
    if (color) {
      b.classList.add('has-dot');
      b.style.setProperty('--subject', color);
    }
    list.appendChild(b);
    return b;
  });
  return setupTablist(list, buttons, { label, orientation: 'vertical', onSelect: i => onSelect(items[i]) });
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
      window.location.href = `/dashboard?section=${encodeURIComponent(selectedUuid)}`;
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
    w.ponderadasSubjects.forEach(s => pondCell.appendChild(tag(s)));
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

// The Calendário's headline is the news, not the section's name: today's
// encontro (or the next one) set as the story title, and under it a meta
// line with its sigla, its sprint and its date. With no encontro left the
// title stays "Calendário" and the line names the last sprint's dates.
safeRender('calendario', function renderCalendarioHead() {
  const title = document.getElementById('calendario-title');
  const today = ALL_ENCONTROS.find(e => e.date === TODAY_STR);
  const encontro = today || MODULE.next;
  const sprintOf = date => DATA.sprints.find(s => s.encontros.some(e => e.date === date));
  if (encontro && encontro.title) {
    title.textContent = encontro.title;
    title.classList.add('is-news');
    const dek = document.getElementById('calendario-dek');
    if (encontro.label) dek.appendChild(tag(encontro.label, encontro.subject));
    const sprint = sprintOf(encontro.date);
    const parts = [sprint ? `Sprint ${sprint.number}` : null, friendlyDate(encontro.date)].filter(Boolean);
    dek.appendChild(el('span', null, parts.join(' · ')));
    dek.hidden = false;
    return;
  }
  const dated = DATA.sprints.filter(s => s.encontros.length);
  const last = dated[dated.length - 1];
  if (!last) return;
  const a = last.encontros[0].date, b = last.encontros[last.encontros.length - 1].date;
  setDek('calendario-dek', `Sprint ${last.number} · ${a === b ? shortDate(a) : `${shortDate(a)} – ${shortDate(b)}`}`);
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

  // The encontro itself is the Calendário's headline; the card keeps what
  // to study for it. An encontro with no title still names itself here.
  if (!encontro.title && encontro.label) {
    const row = el('div', 'hoje-encontro-row');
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

  function renderContent(sprint) {
    contentRoot.innerHTML = '';
    sprint.artifacts.forEach(a => appendContentCard(contentRoot, { title: a.caption, html: a.html }));
  }

  const artifacts = DATA.projeto.reduce((n, s) => n + s.artifacts.length, 0);
  setStoryTitle('projeto-title', `${countText(artifacts, 'artefato', 'artefatos')} em ${countText(DATA.projeto.length, 'sprint', 'sprints')}`);

  navList(navRoot, DATA.projeto, {
    label: 'Sprints do projeto',
    getLabel: s => `Sprint ${s.sprint}`,
    onSelect: renderContent,
  });

  // The Projeto tab starts hidden (display:none), where scrollHeight reads
  // as 0 — makeExpandable's overflow check would always come up empty. Defer
  // the first render until the tab is actually visible, so the measurement
  // reflects real layout.
  onFirstShow('projeto', () => renderContent(DATA.projeto[0]));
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

  function renderContent() {
    contentRoot.innerHTML = '';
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
  }

  navList(navRoot, DATA.prova, {
    label: 'Disciplinas',
    getLabel: s => s.name,
    getColor: s => subjectColor(s.name),
    onSelect: subj => { currentSubject = subj; renderContent(); },
  });

  const kindFilter = document.getElementById('prova-kind-filter');
  const kindButtons = [...kindFilter.querySelectorAll('button')];
  setupTablist(kindFilter, kindButtons, {
    label: 'Tipo de conteúdo',
    onSelect: i => { currentKind = kindButtons[i].dataset.kind; renderContent(); },
  });

  renderContent();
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

  function renderContent(week) {
    contentRoot.innerHTML = '';
    week.items.forEach(item => {
      appendContentCard(contentRoot, {
        title: item.caption, meta: item.professor, html: item.html, subject: item.subject, weight: item.weight,
      });
    });
  }

  const count = DATA.ponderadas.reduce((n, w) => n + w.items.length, 0);
  setStoryTitle('ponderadas-title', `${countText(count, 'ponderada', 'ponderadas')} em ${countText(DATA.ponderadas.length, 'semana', 'semanas')}`);

  navList(navRoot, DATA.ponderadas, {
    label: 'Semanas',
    getLabel: w => `Semana ${String(w.week).padStart(2, '0')}`,
    onSelect: renderContent,
  });

  // Same reasoning as Projeto: defer the first render until the tab is
  // actually visible, since makeExpandable's overflow check needs real layout.
  onFirstShow('ponderadas', () => renderContent(DATA.ponderadas[0]));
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

// MetricCard — one written figure of the Notas line: a label, the number in
// display serif with an optional suffix ("/ 8,00 avaliados") and a detail line.
function metricCard({ label, value, suffix, detail, simulated }) {
  const card = el('div', 'metric-card');
  const title = el('p', 'metric-label', label);
  if (simulated) title.appendChild(el('span', 'simulated-tag', 'Com edições'));
  card.appendChild(title);
  const row = el('p', 'metric-value');
  row.appendChild(numEl(null, value));
  if (suffix) row.appendChild(numEl('metric-suffix', suffix));
  card.appendChild(row);
  if (detail) card.appendChild(el('p', 'meta', detail));
  return card;
}

// ── Notas: cards de topo ────────────────────────────────
if (NOTAS_STATE) NOTAS_STATE.subscribe(function renderNotasCards() {
  const st = NOTAS_STATE;
  const m = notasMetrics(st.effective());
  const summary = document.getElementById('notas-summary');
  summary.innerHTML = '';
  if (!m) return;
  const edited = st.editCount() > 0;
  const real = edited ? notasMetrics(st.items) : null;

  summary.appendChild(metricCard({
    label: 'Total acumulado',
    value: fmtNumber(m.accumulated),
    suffix: `/ ${fmtNumber(m.accumulatedMax)} avaliados`,
    detail: edited
      ? `Sem as edições: ${fmtNumber(real.accumulated)} / ${fmtNumber(real.accumulatedMax)}`
      : null,
    simulated: edited,
  }));
  summary.appendChild(metricCard({
    label: 'Média até o momento',
    value: fmtNumber(m.average),
    detail: edited
      ? `Sem as edições: ${fmtNumber(real.average)}`
      : `${m.gradedCount} de ${m.totalCount} atividades com nota`,
    simulated: edited,
  }));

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

function daysFromToday(dateStr) {
  const d = parseBrDate(dateStr), t = parseBrDate(TODAY_STR);
  return d && t ? Math.round((d - t) / 86400000) : null;
}

function whenText(days) {
  if (days === 0) return 'hoje';
  if (days === 1) return 'amanhã';
  return days > 1 ? `em ${days} dias` : null;
}

// "sex 11 dez": weekday and date, without the year.
function headlineDate(s) {
  const d = parseBrDate(s);
  return d ? `${WEEKDAYS[d.getDay()]} ${shortDate(s)}` : s;
}

// Notas headline: one sentence that answers "quanto preciso na prova?",
// the needed grade set heavier. Rewritten by the simulator on every change, so it always
// reflects the current meta, participação and edited grades.
function renderNotasHeadline(r, effective, settings) {
  const h = document.getElementById('notas-headline');
  if (!h) return;
  h.innerHTML = '';
  h.hidden = !r;
  h.classList.remove('is-risk', 'is-ok');
  if (!r) return;
  const main = el('span', 'headline-main');
  const add = (...parts) => parts.forEach(p => main.appendChild(typeof p === 'string' ? document.createTextNode(p) : p));
  const num = (text) => numEl('num', text);

  const exams = effective.filter(i => i.group === 'prova');
  const open = exams.filter(i => i.grade === null);
  const examTitle = open.length === 1 ? sentenceCase(open[0].title) : 'prova';
  const enc = open.length === 1 ? examEncontro(open[0].title) : null;
  const subs = [];

  if (r.examDone) {
    const doneTitle = exams.length === 1 ? sentenceCase(exams[0].title) : 'prova';
    add(`Com a nota da ${doneTitle}, a média final projetada é `, num(fmtNumber(r.projectedWithParticipation)), '.');
  } else if (!r.hasExam) {
    add('A média final projetada é ', num(fmtNumber(r.projectedWithParticipation)), '.');
  } else if (r.status === 'folga') {
    h.classList.add('is-ok');
    add('A meta de ', num(fmtNumber(settings.target)), ' já está garantida, mesmo com ', num('0'), ` na ${examTitle}.`);
  } else if (r.status === 'impossivel') {
    h.classList.add('is-risk');
    add('Nem ', num('10'), ` na ${examTitle} alcança a meta de `, num(fmtNumber(settings.target)), '.');
  } else {
    if (r.status === 'exigente') subs.push('acima de 7 na prova');
    add('Você precisa de ', num(fmtNumber(r.required)), ` na ${examTitle}`);
    if (enc) {
      add(', ', num(headlineDate(enc.date)));
      const when = whenText(daysFromToday(enc.date));
      if (when) subs.unshift(when);
    }
    add('.');
  }
  h.appendChild(main);
  if (subs.length) h.appendChild(el('span', 'headline-sub', subs.join(' · ')));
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

  const panel = el('div', 'panel simulator');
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
    setupTablist(bar, buttons, {
      label: labelText,
      initial: Math.max(0, options.findIndex(o => o.value === current)),
      onSelect: i => onChange(options[i].value),
    });
    return group;
  }

  function update() { save(); renderOutcome(); }

  function renderControls() {
    controls.innerHTML = '';
    controls.appendChild(field('Meta final', settingInput('Meta final', () => settings.target, v => { settings.target = v; })));
    controls.appendChild(choice('Participação',
      Object.keys(proj.participation).map(k => ({ value: k, label: k, title: `×${fmtNumber(proj.participation[k])}` })),
      settings.participation, v => { settings.participation = v; update(); }, 'participation-field'));
    controls.appendChild(choice('Nota para itens sem nota', [
      { value: 'manter', label: 'Até o momento', title: 'Manter a média até o momento' },
      { value: 'categoria', label: 'Por categoria', title: 'Uma nota assumida por categoria' },
    ], settings.mode, v => { settings.mode = v; renderControls(); update(); }));
    if (settings.mode === 'categoria') {
      const row = el('div', 'simulator-assumed');
      proj.assumedGroups.forEach(g => {
        const info = categoryInfo(g, st.groupLabel[g]);
        row.appendChild(field(info.label, settingInput(`Nota assumida — ${info.label}`, () => settings.assumed[g], v => { settings.assumed[g] = v; }), 'assumed-field'));
      });
      controls.appendChild(row);
    }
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
    'Edite uma nota para simular: os cards e a projeção usam a nota editada. Fica só neste navegador — nada é enviado à Adalove, e o export .md usa as notas reais.'));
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

// "Ainda dá para faltar 12 check-ins, ou 4 dias completos." The count is the headline's heavy figure;
// with periods of different weights, one option per weight ("5 check-ins de
// 1h ou 2 de 2h"). Past the limit the sentence says so, in red.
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
    add(el('span', 'num budget-number', String(b.remainingCalls)), ' ', el('span', 'nowrap', b.remainingCalls === 1 ? 'check-in' : 'check-ins'));
  } else {
    // Pesos diferentes: no single number — each weight is its own option.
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
      opt.appendChild(numEl('num budget-unit', `de ${fmtHours(x.weight)}`));
      options.appendChild(opt);
    });
    add(options);
  }

  const days = b.remainingFullDays;
  if (days !== null && days !== undefined) {
    // Mixed weights already read "N de 1h ou M de 2h": the days part says
    // "o equivalente a" so the two "ou" never chain.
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

// % de faltas on a ruler: 0 to 25%, a tick every 5%, the 20% limit drawn in
// red, and the current figure as an ink bar up to its place. Close to
// the limit (or past it) the bar and the number turn red.
function rulerBlock(s, b) {
  const block = el('section', 'faltas-percent');
  block.dataset.metric = 'percentual';

  // The API's absencesPercentage is the official figure; the local one only
  // stands in when the API didn't send it.
  const fromApi = s.absencesPercentage !== null && s.absencesPercentage !== undefined;
  const pct = fromApi ? s.absencesPercentage : (b ? b.localPercentage : null);
  const has = pct !== null && pct !== undefined;
  const over = has && pct >= s.limit;
  const scaleMax = s.limit * 1.25;
  const tone = !has ? 'none' : over ? 'over' : pct >= s.limit * 0.75 ? 'near' : 'ok';
  const at = f => `${Math.max(0, Math.min(1, f)) * 100}%`;

  const reading = el('p', 'ruler-reading');
  reading.appendChild(numEl('num ruler-number', fmtPercent(pct)));
  reading.appendChild(document.createTextNode(` de faltas, com limite de ${fmtPercent(s.limit)}`));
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
  const limit = el('span', 'ruler-limit');
  limit.style.left = at(s.limit / scaleMax);
  track.appendChild(limit);
  ruler.appendChild(track);

  const scale = el('div', 'ruler-scale');
  const steps = 5;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const value = scaleMax * f;
    const isLimit = Math.abs(value - s.limit) < 1e-9;
    const t = el('span', `ruler-tick${isLimit ? ' ruler-limit-label' : ''}`, fmtPercent(value));
    t.style.left = at(f);
    scale.appendChild(t);
  }
  ruler.appendChild(scale);
  block.appendChild(ruler);

  const detail = !has ? 'Percentual indisponível'
    : over ? 'Limite de faltas atingido'
    : fromApi ? null : 'Calculado pelas chamadas';
  if (detail) block.appendChild(el('p', `ruler-detail${over ? ' is-over' : ''}`, detail));
  // The headline counts dias completos; what one is goes here, in words.
  if (b && b.remainingHours > 0 && b.remainingFullDays !== null && b.remainingFullDays !== undefined) {
    const size = s.hasHours ? fmtHours(b.fullDayHours) : plural(b.fullDayHours, 'chamada', 'chamadas');
    block.appendChild(el('p', 'faltas-day-note', `Dia completo = faltar todas as chamadas de um encontro (${size}).`));
  }
  if (b && b.divergent) {
    const text = `Pelas chamadas: ${fmtPercent(b.localPercentage)}; a Adalove informa ${fmtPercent(b.apiPercentage)}. Confira na Adalove.`;
    block.appendChild(el('p', 'faltas-warning', text));
  }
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
  safeRender('faltas', () => summary.appendChild(rulerBlock(s, b)));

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
  // The module's description is the story's linha fina.
  setDek('turma-dek', info.moduloDescricao);

  const dl = document.getElementById('turma-details');
  [
    ['Módulo', info.moduloCaption],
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
// ── Movimento ────────────────────────────────────────────────────────────
// Three moments, all transform/opacity and under 300ms: the section rule
// slides, the story enters, the bars grow (the last two only the first time
// a tab opens). Nothing animates after a keyboard action, and with reduced
// motion only opacity is left.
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

// The story enters: on its first showing the opening (title, linha fina)
// leads and the body follows 50ms behind and travels less; afterwards the
// whole view arrives as one.
function enterView(view, first) {
  if (!canAnimate()) return;
  view.getAnimations({ subtree: true }).forEach(a => a.cancel());
  const reduce = reducedMotion();
  const parts = first ? [...view.children] : [view];
  parts.forEach((part, i) => {
    const lead = i === 0;
    const from = reduce ? { opacity: 0 } : { opacity: 0, transform: `translateY(${lead ? 8 : 6}px)` };
    const to = reduce ? { opacity: 1 } : { opacity: 1, transform: 'none' };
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
    bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: 220,
      delay: delays[Math.min(i, delays.length - 1)],
      easing: EASE_OUT,
      fill: 'backwards',
    });
  });
}

const shownViews = new Set();
function showView(name) {
  views.forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  exportLinks.forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  runFirstShow(name);
  const view = document.getElementById(`view-${name}`);
  const first = !shownViews.has(name);
  // The first tab is on screen at load: no entrance for the page itself.
  if (shownViews.size) {
    enterView(view, first);
    if (first) growBars(view);
  }
  shownViews.add(name);
}
const tabStrip = document.querySelector('.tabs');
const tabIndicator = tabStrip.querySelector('.tab-indicator');

// The amber rule under the active section: one element, moved with a
// transform (translateX + scaleX of a 100px bar) so it slides between
// sections instead of jumping. Placed without motion at load, on resize and
// after a keyboard move.
function placeIndicator(tab, animate) {
  if (!tabIndicator || !tab) return;
  const cs = getComputedStyle(tab);
  const left = tab.offsetLeft + parseFloat(cs.paddingLeft);
  const width = tab.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const move = animate && tabIndicator.classList.contains('is-placed');
  if (!move) tabIndicator.style.transition = 'none';
  tabIndicator.style.transform = `translateX(${left}px) scaleX(${width / 100})`;
  tabIndicator.classList.add('is-placed');
  if (!move) {
    void tabIndicator.offsetWidth;
    tabIndicator.style.transition = '';
  }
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
