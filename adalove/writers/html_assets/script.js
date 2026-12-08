const DATA = JSON.parse(document.getElementById('data').textContent);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const subjectColor = (name) => DATA.subjectColors[name] || null;

function badge(label, subject) {
  const b = el('span', 'badge', label);
  const color = subject ? subjectColor(subject) : null;
  if (color) { b.style.background = color; } else { b.classList.add('neutral'); }
  return b;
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
function makeExpandable(body) {
  requestAnimationFrame(() => {
    if (body.scrollHeight <= body.clientHeight + 4) return;
    body.classList.add('collapsible');
    const toggle = el('button', 'ver-mais-btn', 'Ver tudo');
    toggle.type = 'button';
    toggle.addEventListener('click', () => {
      const expanded = body.classList.toggle('expanded');
      toggle.textContent = expanded ? 'Ver menos' : 'Ver tudo';
    });
    body.after(toggle);
  });
}

// ── Componentes ──────────────────────────────────────────────────────────
// Small DOM factories shared by every tab, so each render function only
// describes *what* to show. Styling lives in style.css under the same names.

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

// "Hermano Peixoto de Oliveira Junior" → "HJ" (first + last name).
function initials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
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
  const color = subject ? subjectColor(subject) : null;
  if (color) {
    card.classList.add('has-subject');
    card.style.setProperty('--subject', color);
  }
  const head = el('div', 'content-card-head');
  head.appendChild(el('h3', null, sentenceCase(title)));
  const actions = el('div', 'content-card-actions');
  if (weight !== undefined && weight !== null) {
    const pill = el('span', 'weight-pill');
    pill.appendChild(el('strong', null, String(weight)));
    pill.appendChild(document.createTextNode(weight === 1 ? 'ponto' : 'pontos'));
    actions.appendChild(pill);
  }
  actions.appendChild(copyButton('Copiar', () => (html ? `${title}\n\n${plainText(html)}` : title)));
  head.appendChild(actions);
  card.appendChild(head);
  if (meta) card.appendChild(el('p', 'meta', meta));
  const body = el('div', 'content-card-body');
  richHtml(body, html);
  card.appendChild(body);
  root.appendChild(card);
  makeExpandable(body);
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
const UNAVAILABLE_TEXT = 'Dados indisponíveis — reinicie o `adalove serve` e gere o dashboard novamente.';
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
    const badgeSpan = el('span', 'badge neutral', DATA.turma);
    container.appendChild(badgeSpan);
    return;
  }

  const select = el('select', 'turma-select');
  select.title = 'Alternar turma';

  turmas.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.uuid || t.caption;
    opt.dataset.caption = t.caption;
    const statusLabel = t.status === 'open' ? ' (Aberta)' : '';
    opt.textContent = `${t.caption}${statusLabel} — ${t.projectCaption || ''}`;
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
});


// ── Resumo do módulo (transposto: semanas viram linhas) ───────────────────
const SUBJECT_ABBR = {
  'Programação': 'Prog', 'Matemática': 'Mat', 'Negócios': 'Neg',
  'Liderança': 'Lid', 'UX': 'UX', 'Orientação': 'Orient',
};
const subjectAbbr = (name) => SUBJECT_ABBR[name] || name;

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

safeRender(null, function renderModuleProgress() {
  const chip = document.getElementById('module-progress');
  const header = document.querySelector('header');
  let pct = 0;
  let text = '';
  if (MODULE.status === 'running' && TOTAL_WEEKS) {
    pct = Math.min(100, (MODULE.week / TOTAL_WEEKS) * 100);
    text = `Semana ${MODULE.week} de ${TOTAL_WEEKS}`;
  } else if (MODULE.status === 'done') {
    pct = 100;
    text = 'Módulo concluído';
  } else if (MODULE.status === 'before' && MODULE.next) {
    text = `Começa ${friendlyDate(MODULE.next.date)}`;
  }
  if (chip) chip.textContent = text;
  header.style.setProperty('--progress', `${pct}%`);
});

safeRender('calendario', function renderResumo() {
  const root = document.getElementById('resumo-table');

  const header = el('div', 'week-summary-header');
  ['', 'Composição', 'Ponderadas'].forEach(h => header.appendChild(el('span', null, h)));
  root.appendChild(header);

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
        bar.appendChild(s);
      });
      compCell.appendChild(bar);
    }
    row.appendChild(compCell);

    const pondCell = el('div', 'ponderadas-cell');
    w.ponderadasSubjects.forEach(s => pondCell.appendChild(badge(subjectAbbr(s), s)));
    row.appendChild(pondCell);

    root.appendChild(row);
  });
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
      const done = el('div', 'hoje-done');
      done.appendChild(el('span', null, '🎓'));
      const text = el('div', null, 'Módulo concluído');
      text.appendChild(el('small', null, 'Não há mais encontros no calendário.'));
      done.appendChild(text);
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

  if (encontro.label || encontro.title) {
    const row = el('div', 'hoje-encontro-row');
    if (encontro.label) row.appendChild(badge(encontro.label, encontro.subject));
    if (encontro.title) {
      const subtitle = el('span', 'hoje-encontro-title', encontro.title);
      subtitle.title = encontro.title;
      row.appendChild(subtitle);
    }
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
    summary.textContent = "\uD83D\uDCD6 " + countLabel;
    details.appendChild(summary);
    details.appendChild(linkList(books));
    card.appendChild(details);
  }
});

// ── Sprints (Calendário) ────────────────────────────────────────────────
safeRender('calendario', function renderSprints() {
  const root = document.getElementById('sprints');
  DATA.sprints.forEach(sprint => {
    const section = el('div', 'panel sprint-card');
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
      const color = subjectColor(item.subject);
      if (color) li.style.setProperty('--subject', color);
      const isToday = (item.date === TODAY_STR);
      if (isToday) {
        li.classList.add('today');
      } else if (item.date && dateKey(item.date) < TODAY_KEY) {
        li.classList.add('past');
      }
      const dateSpan = el('span', 'date', friendlyDate(item.date));
      dateSpan.title = item.date;
      li.appendChild(dateSpan);
      if (item.label) li.appendChild(badge(item.label, item.subject));
      const titleSpan = el('span', 'title', item.title);
      titleSpan.title = item.title;
      li.appendChild(titleSpan);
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

  // The content panel takes the selected disciplina's color.
  const panel = contentRoot.closest('.panel');
  function tintPanel() {
    const color = subjectColor(currentSubject.name);
    panel.classList.toggle('subject-accent', !!color);
    if (color) panel.style.setProperty('--subject', color);
  }

  navList(navRoot, DATA.prova, {
    label: 'Disciplinas',
    getLabel: s => s.name,
    getColor: s => subjectColor(s.name),
    onSelect: subj => { currentSubject = subj; tintPanel(); renderContent(); },
  });
  tintPanel();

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
      const meta = [item.subject, item.professor].filter(Boolean).join(' · ');
      appendContentCard(contentRoot, {
        title: item.caption, meta, html: item.html, subject: item.subject, weight: item.weight,
      });
    });
  }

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

// Category order, short labels and colors (--cat-* in style.css). A key the
// dashboard doesn't know still gets a card, with the group's own label.
const NOTAS_CATEGORIES = {
  ponderadas: { label: 'Ponderadas', color: 'var(--cat-ponderadas)' },
  projeto: { label: 'Artefatos', color: 'var(--cat-projeto)' },
  outras: { label: 'Outras', color: 'var(--cat-outras)' },
  prova: { label: 'Prova', color: 'var(--cat-prova)' },
};
const NOTAS_ORDER = Object.keys(NOTAS_CATEGORIES);
const categoryInfo = (key, fallback) => NOTAS_CATEGORIES[key] || { label: fallback || key, color: 'var(--cat-outras)' };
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

// MetricCard — a big figure with an optional suffix ("/ 5,80 avaliados").
function metricCard({ label, value, suffix, detail, simulated }) {
  const card = el('div', 'panel metric-card');
  const title = el('p', 'panel-title', label);
  if (simulated) title.appendChild(el('span', 'simulated-tag', 'Com edições'));
  card.appendChild(title);
  const row = el('p', 'metric-value');
  row.appendChild(el('span', null, value));
  if (suffix) row.appendChild(el('span', 'metric-suffix', suffix));
  card.appendChild(row);
  if (detail) card.appendChild(el('p', 'meta', detail));
  return card;
}

// ── Notas: cards de topo e por categoria ────────────────────────────────
if (NOTAS_STATE) NOTAS_STATE.subscribe(function renderNotasCards() {
  const st = NOTAS_STATE;
  const m = notasMetrics(st.effective());
  const summary = document.getElementById('notas-summary');
  const cats = document.getElementById('notas-categories');
  summary.innerHTML = '';
  cats.innerHTML = '';
  if (!m) return;
  const edited = st.editCount() > 0;
  const real = edited ? notasMetrics(st.items) : null;

  summary.appendChild(metricCard({
    label: 'Total acumulado',
    value: fmtNumber(m.accumulated),
    suffix: `/ ${fmtNumber(m.accumulatedMax)} avaliados`,
    detail: edited
      ? `Sem as edições: ${fmtNumber(real.accumulated)} / ${fmtNumber(real.accumulatedMax)}`
      : `Pontos do módulo (0–10) · ${m.gradedWeight} de ${m.totalWeight} pontos de peso avaliados`,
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

  m.categories.filter(c => c.totalWeight > 0).sort(byCategoryOrder).forEach(c => {
    const info = categoryInfo(c.key, st.groupLabel[c.key]);
    const card = el('div', 'panel category-card');
    card.dataset.category = c.key;
    card.style.setProperty('--cat', info.color);
    const head = el('div', 'category-card-head');
    head.appendChild(el('p', 'panel-title', info.label));
    head.appendChild(el('span', 'meta', `${fmtPercent(c.share)} do módulo`));
    card.appendChild(head);
    const body = el('div', 'category-card-body');
    [['Acumulado', fmtNumber(c.accumulated)], ['Até o momento', fmtNumber(c.average)]].forEach(([label, value]) => {
      const col = el('div', 'category-card-col');
      col.appendChild(el('span', 'category-card-label', label));
      col.appendChild(el('span', 'category-card-value', value));
      body.appendChild(col);
    });
    card.appendChild(body);
    card.appendChild(el('p', 'meta', `${c.gradedCount} de ${c.totalCount} avaliadas`));
    cats.appendChild(card);
  });
});

// ── Notas: gráficos (distribuição + progresso) ──────────────────────────
if (NOTAS_STATE) NOTAS_STATE.subscribe(function renderNotasCharts() {
  const st = NOTAS_STATE;
  const m = notasMetrics(st.effective());
  const root = document.getElementById('notas-chart');
  root.innerHTML = '';
  if (!m) return;
  const cats = m.categories.filter(c => c.totalWeight > 0).sort(byCategoryOrder);

  // Distribuição do peso: a CSS conic-gradient ring.
  const dist = el('div', 'notas-chart-col');
  dist.appendChild(el('h3', 'panel-title', 'Distribuição do peso'));
  const distBody = el('div', 'distribution');
  let start = 0;
  const stops = cats.map(c => {
    const end = start + c.share * 100;
    const stop = `${categoryInfo(c.key).color} ${start}% ${end}%`;
    start = end;
    return stop;
  });
  const ring = el('div', 'distribution-ring');
  ring.style.background = `conic-gradient(${stops.join(', ')})`;
  ring.setAttribute('role', 'img');
  ring.setAttribute('aria-label', 'Peso do módulo por categoria: '
    + cats.map(c => `${categoryInfo(c.key, st.groupLabel[c.key]).label} ${fmtPercent(c.share)}`).join(', '));
  const center = el('span', 'distribution-center');
  center.appendChild(el('strong', null, String(m.totalWeight)));
  center.appendChild(el('span', null, 'pontos'));
  ring.appendChild(center);
  distBody.appendChild(ring);
  const legend = el('ul', 'distribution-legend');
  cats.forEach(c => {
    const li = el('li');
    li.style.setProperty('--cat', categoryInfo(c.key).color);
    li.appendChild(el('span', 'legend-dot'));
    li.appendChild(el('span', 'legend-label', categoryInfo(c.key, st.groupLabel[c.key]).label));
    li.appendChild(el('span', 'legend-value', `${c.totalWeight} pts · ${fmtPercent(c.share)}`));
    legend.appendChild(li);
  });
  distBody.appendChild(legend);
  dist.appendChild(distBody);
  root.appendChild(dist);

  root.appendChild(el('div', 'notas-chart-divider'));

  // Progresso por categoria: how much of each category's weight is graded.
  const prog = el('div', 'notas-chart-col');
  prog.appendChild(el('h3', 'panel-title', 'Progresso por categoria'));
  const bars = el('div', 'progress-bars');
  cats.forEach(c => {
    const info = categoryInfo(c.key, st.groupLabel[c.key]);
    const row = el('div', 'progress-row');
    row.style.setProperty('--cat', info.color);
    row.appendChild(el('span', 'progress-label', info.label));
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
  prog.appendChild(el('p', 'meta progress-note', 'Pontos de peso já avaliados / total da categoria.'));
  root.appendChild(prog);
});

// ── Notas: simulador ─────────────────────────────────────────────────────
// Recomputes the projection live as the user changes meta, participação,
// mode and assumed grades — and with the effective grades, so edits in the
// table count. Choices persist per turma in localStorage. A DATA from an
// older Python (no `projection`) simply shows no simulator.
const EXAM_STATUS = {
  folga: { label: 'Folga', detail: 'A meta já está garantida, mesmo com 0 na prova', tone: 'success' },
  alcancavel: { label: 'Alcançável', detail: 'Para chegar à meta', tone: null },
  exigente: { label: 'Exigente', detail: 'Acima de 7 na prova', tone: 'warning' },
  impossivel: { label: 'Impossível', detail: 'Nem 10 na prova alcança a meta', tone: 'danger' },
};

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
function gradeField(input, { getValue, onValid, allowEmpty = false, onEmpty, label }) {
  input.type = 'text';
  input.inputMode = 'decimal';
  input.autocomplete = 'off';
  if (label) input.setAttribute('aria-label', label);
  const show = () => {
    const v = getValue();
    input.value = v === null || v === undefined ? '' : fmtGradeInput(v);
    setInvalid(false);
  };
  const setInvalid = (on) => {
    input.classList.toggle('is-invalid', on);
    if (on) {
      input.setAttribute('aria-invalid', 'true');
      input.title = 'Use um número de 0 a 10 (ex.: 7,5)';
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('title');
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
  return { show };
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
  panel.appendChild(el('p', 'scope-note',
    'Itens com nota usam a nota (real ou editada na tabela); os sem nota (fora a prova) usam a nota assumida. A participação multiplica a média final ('
    + Object.entries(proj.participation).map(([k, v]) => `${k} ×${fmtNumber(v)}`).join(', ')
    + '), então a meta efetiva é meta ÷ multiplicador. Simulação local: nada é enviado à Adalove.'));
  root.appendChild(panel);

  const projItems = () => st.effective().map(i => ({ group: i.group, weight: i.weight, grade: i.grade }));

  function renderOutcome() {
    const effective = st.effective();
    const r = projectGrades(projItems(), settings, proj.participation);
    outcome.innerHTML = '';
    if (!r) return;
    const exam = el('div', 'outcome-exam');
    exam.appendChild(el('span', 'panel-title', 'Nota necessária na prova'));
    if (r.examDone) {
      const examEdited = effective.some(i => i.group === 'prova' && i.edited);
      exam.appendChild(el('span', 'outcome-value is-success', 'Feita'));
      exam.appendChild(el('span', 'meta', examEdited ? 'A média final usa a nota editada da prova' : 'A média final usa a nota real'));
    } else if (r.hasExam) {
      const info = EXAM_STATUS[r.status];
      exam.appendChild(el('span', `outcome-value${info.tone ? ` is-${info.tone}` : ''}`, fmtNumber(r.required)));
      const status = el('span', 'outcome-status');
      status.appendChild(el('span', `status-tag status-tag--${r.status}`, info.label));
      status.appendChild(el('span', 'meta', info.detail));
      exam.appendChild(status);
    } else {
      exam.appendChild(el('span', 'outcome-value', '—'));
      exam.appendChild(el('span', 'meta', 'Nenhuma prova com peso neste módulo'));
    }
    outcome.appendChild(exam);

    const final = el('div', 'outcome-final');
    const row = (label, value, strong) => {
      const line = el('div', 'outcome-row');
      line.appendChild(el('span', null, label));
      line.appendChild(el(strong ? 'strong' : 'span', null, value));
      return line;
    };
    final.appendChild(row('Média final projetada', fmtNumber(r.projectedFinal), true));
    final.appendChild(row(`Com participação ${settings.participation} (×${fmtNumber(r.multiplier)})`, fmtNumber(r.projectedWithParticipation), true));
    final.appendChild(row('Meta efetiva', fmtNumber(r.effectiveTarget)));
    const m = notasMetrics(effective);
    if (m) final.appendChild(row('Peso ainda sem nota', fmtPercent(1 - m.gradedWeight / m.totalWeight)));
    outcome.appendChild(final);
  }

  function field(labelText, control, cls) {
    const wrap = el('label', `simulator-field${cls ? ` ${cls}` : ''}`);
    wrap.appendChild(el('span', 'panel-title', labelText));
    wrap.appendChild(control);
    return wrap;
  }

  function settingInput(label, get, set) {
    const input = el('input', 'simulator-input');
    gradeField(input, { getValue: get, onValid: v => { set(v); update(); }, label });
    return input;
  }

  function choice(labelText, options, current, onChange, cls) {
    const group = el('div', `simulator-field${cls ? ` ${cls}` : ''}`);
    group.appendChild(el('span', 'panel-title', labelText));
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
        const f = field(info.label, settingInput(`Nota assumida — ${info.label}`, () => settings.assumed[g], v => { settings.assumed[g] = v; }), 'assumed-field');
        f.style.setProperty('--cat', info.color);
        row.appendChild(f);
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
      tr.style.setProperty('--cat', info.color);
      tr.appendChild(el('td', 'num week-cell', String(item.week).padStart(2, '0')));
      const typeCell = el('td', 'type-cell');
      typeCell.appendChild(el('span', 'category-badge', info.label));
      tr.appendChild(typeCell);
      const titleCell = el('td', 'activity-cell');
      const title = el('span', 'activity-title', sentenceCase(item.title));
      title.title = item.title;
      titleCell.appendChild(title);
      const meta = [item.subject || item.axis, item.makeup ? 'Substitutiva' : null].filter(Boolean).join(' · ');
      if (meta) titleCell.appendChild(el('span', 'activity-meta', meta));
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
// Main column: one hero panel with the check-ins still available (number +
// one block per full day) and a semicircular gauge of % de faltas with the
// 20% mark. Sidebar: presence per day as a week × weekday calendar, one
// lettered mark per chamada. Each block renders on its own (safeRender): a
// missing budget only drops the "restantes" half.
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const SVG_NS = 'http://www.w3.org/2000/svg';
const CHECK_STATUS = {
  presente: { mark: 'P', text: 'Presente' },
  falta: { mark: 'F', text: 'Falta' },
  pendente: { mark: '–', text: 'Não lançado' },
  futuro: { mark: '–', text: 'Ainda não aconteceu' },
};
const MAX_DAY_BLOCKS = 12;

function svgEl(tag, attrs, cls) {
  const n = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v)));
  if (cls) n.setAttribute('class', cls);
  return n;
}

function fullDaysText(n) {
  if (n <= 0) return 'nenhum dia completo';
  return n === 1 ? '1 dia completo' : `${n} dias completos`;
}

// The periods of one encontro, as weights (hours, or 1 each without hours):
// the shape of a "full day" in the day blocks.
function dayShape(encontros, hasHours) {
  const first = encontros.find(e => e.periods && e.periods.length);
  return first ? first.periods.map(p => (hasHours ? p.hours : 1)) : [];
}

function dayBlock(shape, cls) {
  const block = el('span', cls);
  shape.forEach(w => {
    const slot = el('span', 'day-slot');
    slot.style.flexGrow = String(w);
    block.appendChild(slot);
  });
  return block;
}

// Check-ins restantes: the number (or one option per weight) and, below it,
// one block per full day still available — each split into its chamadas,
// proportional to their hours. The blocks are decoration; the caption says it.
function budgetBlock(b, s, encontros) {
  const block = el('section', 'faltas-budget');
  block.dataset.metric = 'restantes';
  const over = b.remainingHours <= 0;
  if (over) block.classList.add('is-over');
  block.appendChild(el('h2', 'panel-title', 'Check-ins restantes'));

  const mixed = b.unit !== 'chamadas';
  if (!mixed) {
    block.appendChild(el('p', 'budget-number', String(b.remainingCalls)));
  } else {
    // Pesos diferentes: no single number — each weight is its own option.
    const options = el('ul', 'budget-options');
    options.setAttribute('aria-label', 'Alternativas (uma ou outra)');
    [...b.remainingByWeight].sort((x, y) => x.weight - y.weight).forEach((x, i) => {
      const li = el('li', 'budget-option');
      if (i) li.appendChild(el('span', 'budget-or', 'ou'));
      li.appendChild(el('span', 'budget-number', String(x.calls)));
      li.appendChild(el('span', 'budget-unit', `de ${fmtHours(x.weight)}`));
      options.appendChild(li);
    });
    block.appendChild(options);
  }

  const days = b.remainingFullDays;
  if (days !== null && days !== undefined) {
    const shape = dayShape(encontros, s.hasHours);
    if (shape.length) {
      const strip = el('div', 'day-blocks');
      strip.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < Math.min(days, MAX_DAY_BLOCKS); i++) strip.appendChild(dayBlock(shape, 'day-block'));
      if (days > MAX_DAY_BLOCKS) strip.appendChild(el('span', 'day-more', `+${days - MAX_DAY_BLOCKS}`));
      // Uniform weights: check-ins left over after the full days, as a partial day.
      const loose = mixed ? 0 : b.remainingCalls - days * shape.length;
      if (loose > 0 && days <= MAX_DAY_BLOCKS) strip.appendChild(dayBlock(shape.slice(0, loose), 'day-block is-partial'));
      if (strip.childNodes.length) block.appendChild(strip);
    }
    // Mixed weights already read "N de 1h ou M de 2h": the days line says
    // "equivale a" so the two "ou" never chain.
    const caption = el('p', 'budget-days', `${mixed ? 'equivale a' : 'ou'} ${fullDaysText(days)}`);
    const size = s.hasHours ? fmtHours(b.fullDayHours) : plural(b.fullDayHours, 'chamada', 'chamadas');
    caption.title = `Dia completo = faltar todas as chamadas de um encontro (${size})`;
    block.appendChild(caption);
  }
  return block;
}

// % de faltas: semicircle from 0 to 25%, with the 20% limit marked and the
// stretch past it tinted. Value text sits inside the arc.
function gaugeBlock(s, b) {
  const block = el('section', 'faltas-gauge');
  block.dataset.metric = 'percentual';
  block.appendChild(el('h2', 'panel-title', '% de faltas'));

  // The API's absencesPercentage is the official figure; the local one only
  // stands in when the API didn't send it.
  const fromApi = s.absencesPercentage !== null && s.absencesPercentage !== undefined;
  const pct = fromApi ? s.absencesPercentage : (b ? b.localPercentage : null);
  const has = pct !== null && pct !== undefined;
  const over = has && pct >= s.limit;
  const scaleMax = s.limit * 1.25;
  const tone = !has ? 'none' : over ? 'over' : pct >= s.limit * 0.75 ? 'near' : 'ok';

  const cx = 100, cy = 100, r = 78;
  const point = f => {
    const a = Math.PI * (1 - Math.max(0, Math.min(1, f)));
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };
  const arc = (f0, f1) => {
    const [x0, y0] = point(f0), [x1, y1] = point(f1);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const limitF = s.limit / scaleMax;

  const svg = svgEl('svg', { viewBox: '0 0 200 122', role: 'img' }, `gauge gauge--${tone}`);
  const label = has
    ? `${fmtPercent(pct)} de faltas, limite de ${fmtPercent(s.limit)}${over ? ' — limite atingido' : ''}`
    : `Percentual de faltas indisponível, limite de ${fmtPercent(s.limit)}`;
  svg.setAttribute('aria-label', label);
  const title = svgEl('title', {});
  title.textContent = label;
  svg.appendChild(title);
  svg.appendChild(svgEl('path', { d: arc(0, limitF) }, 'gauge-track'));
  svg.appendChild(svgEl('path', { d: arc(limitF, 1) }, 'gauge-zone'));
  if (has && pct > 0) svg.appendChild(svgEl('path', { d: arc(0, pct / scaleMax) }, 'gauge-value'));
  // The limit mark: a tick across the arc plus its label outside.
  const a = Math.PI * (1 - limitF);
  const tick = (rr) => [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
  const [tx0, ty0] = tick(r - 15), [tx1, ty1] = tick(r + 13), [lx, ly] = tick(r + 22);
  svg.appendChild(svgEl('line', { x1: tx0, y1: ty0, x2: tx1, y2: ty1 }, 'gauge-limit'));
  const limitText = svgEl('text', { x: lx, y: ly, 'text-anchor': 'middle' }, 'gauge-limit-label');
  limitText.textContent = fmtPercent(s.limit);
  svg.appendChild(limitText);
  const zero = svgEl('text', { x: cx - r, y: cy + 18, 'text-anchor': 'middle' }, 'gauge-scale');
  zero.textContent = '0%';
  svg.appendChild(zero);
  const value = svgEl('text', { x: cx, y: cy - 8, 'text-anchor': 'middle' }, 'gauge-number');
  value.textContent = fmtPercent(pct);
  svg.appendChild(value);
  const of = svgEl('text', { x: cx, y: cy + 14, 'text-anchor': 'middle' }, 'gauge-of');
  of.textContent = `de ${fmtPercent(s.limit)}`;
  svg.appendChild(of);
  block.appendChild(svg);

  const detail = !has ? 'Percentual indisponível'
    : over ? 'Limite de faltas atingido'
    : fromApi ? null : 'Calculado pelas chamadas';
  if (detail) block.appendChild(el('p', `gauge-detail${over ? ' is-over' : ''}`, detail));
  if (b && b.divergent) {
    const text = `Pelas chamadas: ${fmtPercent(b.localPercentage)}; a Adalove informa ${fmtPercent(b.apiPercentage)}. Confira na Adalove.`;
    const warn = el('p', 'faltas-warning', text);
    warn.title = text;
    block.appendChild(warn);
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
  const color = subjectColor(e.subject);
  if (color) day.style.setProperty('--subject', color);
  if (e.missedPeriods) day.classList.add('has-absence');
  if (future) day.classList.add('is-future');
  if (key === TODAY_KEY) {
    day.classList.add('is-today');
    day.setAttribute('aria-current', 'date');
  }
  const what = [e.label, sentenceCase(e.title)].filter(Boolean).join(': ');
  day.title = `${friendlyDate(e.date)}${key === TODAY_KEY ? ' (hoje)' : ''} — ${what}`;

  const head = el('span', 'cal-date');
  head.appendChild(el('span', null, shortDate(e.date)));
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
  day.appendChild(el('span', 'sr-only', what));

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

  const hero = document.getElementById('faltas-summary');
  if (b) safeRender('faltas', () => hero.appendChild(budgetBlock(b, s, encontros)));
  safeRender('faltas', () => hero.appendChild(gaugeBlock(s, b)));

  safeRender('faltas', function renderAbonoNote() {
    if (!s.encontrosComAbono) return;
    let text = `Abono em ${plural(s.encontrosComAbono, 'dia', 'dias')} (marcado com A no calendário).`;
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
      li.appendChild(badge(d.subject, d.subject));
      const people = el('div', 'people');
      const color = subjectColor(d.subject);
      if (color) people.style.setProperty('--subject', color);
      d.professors.forEach(name => {
        const person = el('span', 'person');
        const avatar = el('span', 'avatar', initials(name));
        avatar.setAttribute('aria-hidden', 'true');
        person.appendChild(avatar);
        person.appendChild(el('span', null, name));
        people.appendChild(person);
      });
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
function showView(name) {
  views.forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  exportLinks.forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  runFirstShow(name);
}
setupTablist(document.querySelector('.tabs'), tabs, {
  label: 'Seções do dashboard',
  onSelect: i => showView(tabs[i].dataset.view),
}).select(0);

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
