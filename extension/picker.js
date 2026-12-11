// Symbol picker, shared by the popup, the settings page and the button on GitHub pages: a search box and a grid of
// emoji, in a shadow root so no page style reaches it. With a tab icon also Lucide icons and monograms in colour.
// Needs shared.js (suggestSymbol, TAB_COLORS, tabIconNode) and lucide.js.

// Symbols with search words (English and German), for the picker.
const PICK = [
  ['⭐','star stern favorite favorit'],['🔥','fire flame feuer hot'],['💧','water drop wasser tropfen'],['🌿','leaf plant blatt pflanze green grün'],
  ['🌀','cyclone spiral wirbel'],['⚡','lightning bolt blitz energy strom'],['🔷','diamond blue blau'],['🔶','diamond orange'],
  ['🐙','octopus krake github'],['🦊','fox fuchs'],['🐳','whale docker wal container'],['🐝','bee biene'],['🦉','owl eule'],['🐢','turtle schildkröte'],
  ['🦋','butterfly schmetterling'],['🐞','bug beetle käfer ladybug fehler'],['🌙','moon mond night nacht'],['☀️','sun sonne'],['❄️','snow schnee ice eis'],
  ['🌈','rainbow regenbogen'],['🪐','planet saturn'],['🌵','cactus kaktus'],['🍄','mushroom pilz'],['🌸','flower blume blossom blüte'],
  ['🔴','red circle rot'],['🟠','orange circle'],['🟡','yellow circle gelb'],['🟢','green circle grün'],['🔵','blue circle blau'],['🟣','purple circle lila'],
  ['🟤','brown circle braun'],['⚫','black circle schwarz'],['🏠','home house haus'],['🏢','office building büro gebäude firma'],['🏗️','construction build bau'],
  ['🔧','wrench tool werkzeug schraubenschlüssel'],['🛠️','tools werkzeuge hammer wrench'],['🔨','hammer'],['🪛','screwdriver schraubendreher'],['🧰','toolbox werkzeugkasten'],
  ['⚙️','gear settings config zahnrad einstellungen'],['🧩','puzzle plugin extension baustein'],['🔌','plug api stecker'],['🔒','lock security schloss sicher'],
  ['🔑','key schlüssel auth'],['🛡️','shield schild security'],['🛒','cart shop warenkorb einkauf'],['💼','briefcase business aktentasche'],['🧾','receipt invoice rechnung beleg'],
  ['📜','scroll certificate urkunde ausweis'],['📚','books docs wiki bücher dokumentation'],['📝','memo note notiz'],['📁','folder ordner'],['📌','pin pinned merken'],
  ['🏷️','label tag'],['📊','chart statistik diagramm report bericht'],['📈','growth wachstum chart'],['📱','phone mobile handy app'],['🖥️','desktop computer monitor server'],
  ['💻','laptop code computer'],['🌐','globe web internet welt'],['🌍','earth world erde'],['🗺️','map karte geo'],['🤖','robot ai agent roboter ki'],
  ['🧪','test tube prototype labor versuch'],['🧮','abacus calculation berechnung rechnen'],['🎨','art design palette farbe'],['🎧','headphones support kopfhörer'],
  ['🎮','game spiel controller'],['🚀','rocket launch release start'],['📦','package paket box'],['🗄️','cabinet database datenbank archiv'],['✉️','mail letter brief'],
  ['🔔','bell notification glocke alarm'],['🔍','search magnifier lupe suche find'],['🔊','speaker sound lautsprecher ton'],['🧱','brick bausteine wall'],['🧊','ice cube würfel 3d'],
  ['🐘','elephant elefant php laravel'],['✅','check done test erledigt haken'],['⚖️','scales law compliance recht waage'],['🔄','refresh update sync aktualisieren'],
  ['🌡️','thermometer heizung temperatur'],['🧹','broom sweep clean besen fegen aufräumen kehren'],['🗑️','trash wastebasket bin delete papierkorb müll löschen'],
  ['🎯','target goal ziel'],['💡','idea bulb idee glühbirne'],['🕒','clock time uhr zeit'],['🚦','traffic light ampel'],['☕','coffee kaffee'],['🍎','apple apfel'],
  ['🐍','snake python schlange'],['🦀','crab rust krabbe'],['🐧','penguin linux pinguin'],['🦄','unicorn einhorn'],['👀','eyes review augen'],['🧠','brain gehirn'],
  ['📅','calendar kalender termin date datum'],['⏰','alarm clock wecker timer'],['💰','money geld finance finanzen'],
  ['👥','team users people leute kunden customer'],['🛰️','satellite satellit gps'],['🏥','hospital health gesundheit'],
];

// Suggestion for a repository: the name rules from shared.js, then the search words of the picker
// (words of three letters or more, "alarm" finds 🔔). null when nothing fits.
function suggest(repo) {
  const bySuffix = suggestSymbol(repo);
  if (bySuffix) return bySuffix;
  const tokens = repo.split('/')[1].toLowerCase().split(/[^a-zäöüß0-9]+/).filter(t => t.length >= 3);
  for (const t of tokens) {
    const hit = PICK.find(([, k]) => k.split(' ').some(w => w === t || w.startsWith(t)));
    if (hit) return hit[0];
  }
  return null;
}

const SymbolPicker = (() => {
  let host = null, anchorEl = null, closed = null;

  const CSS = `
    :host { all: initial; }
    .box { --bg: #ffffff; --fg: #1f2328; --line: #d0d7de; --chip: #eaeef2; --muted: #656d76; --accent: #0969da;
      font: 13px/1.4 system-ui, sans-serif; color: var(--fg); background: var(--bg); width: 316px; box-sizing: border-box;
      padding: 6px; border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
    .box.dark { --bg: #1f1f23; --fg: #e6e6ea; --line: #3a3a42; --chip: #2f2f36; --muted: #8b8b95; --accent: #2f81f7; }
    input { width: 100%; box-sizing: border-box; margin-bottom: 6px; padding: 6px 10px; font: inherit; color: var(--fg);
      background: var(--chip); border: 1px solid var(--line); border-radius: 6px; }
    .grid { display: grid; grid-template-columns: repeat(9, 1fr); gap: 2px; max-height: 232px; overflow-y: auto; color: var(--muted); }
    button { background: none; border: 0; padding: 3px 0; font-size: 18px; line-height: 1.3; border-radius: 6px; cursor: pointer; color: inherit; }
    button:hover { background: var(--chip); }
    .grid svg { width: 20px; height: 20px; display: block; margin: 2px auto; }
    .remove { grid-column: 1 / -1; font-size: 12.5px; padding: 6px; margin-top: 4px; color: var(--fg); border: 1px solid var(--line); }
    .tabs { display: flex; gap: 2px; margin-bottom: 6px; border-bottom: 1px solid var(--line); }
    .tabs button { font-size: 12.5px; padding: 4px 10px; border-radius: 6px 6px 0 0; color: var(--muted); border-bottom: 2px solid transparent; }
    .tabs button.on { color: var(--fg); border-bottom-color: var(--accent); font-weight: 600; }
    .colors { display: flex; justify-content: space-between; margin: 0 2px 8px; }
    .colors button { width: 18px; height: 18px; padding: 0; border-radius: 50%; background: var(--c); }
    .colors button:hover { background: var(--c); filter: brightness(1.15); }
    .colors button.on { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--c); }
    .mono { display: flex; align-items: center; gap: 8px; }
    .mono input { margin: 0; flex: 1; text-align: center; font-weight: 700; }
    .mono svg { width: 32px; height: 32px; flex: none; }
    .mono .use { font-size: 12.5px; padding: 6px 12px; color: #fff; background: var(--accent); }
    .mono .use:disabled { opacity: .45; cursor: default; }
    .note { color: var(--muted); font-size: 12px; margin: 6px 2px 0; }
    .mono-wrap .remove { width: 100%; margin-top: 8px; }
  `;

  function close() {
    host?.remove(); host = null; anchorEl = null;
    const f = closed; closed = null; f?.();
  }

  // open(anchor, onPick, suggestion, { dark, onRemove, onClose, tabIcon, onPickTabIcon, onRemoveTabIcon, startTab }): under the
  // anchor, or above it when there is no room. A second click on the anchor closes it again.
  // Emoji: paste or type any emoji into the search box to use one that is not in the grid.
  // With onPickTabIcon there are three tabs: Icons and Monogram choose the tab icon (a value for repoTabIcons, see
  // shared.js), Emoji the symbol in the title. It starts on startTab ('icons', 'emoji', 'monogram'), else on the tab of
  // the current tab icon, else on Emoji.
  function open(anchor, onPick, suggestion, opts = {}) {
    const same = anchorEl === anchor;
    close();
    if (same) return;
    anchorEl = anchor; closed = opts.onClose || null;
    host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;';
    const root = host.attachShadow({ mode: 'open' });
    const box = document.createElement('div');
    box.className = 'box' + ((opts.dark ?? matchMedia('(prefers-color-scheme: dark)').matches) ? ' dark' : '');
    root.append(Object.assign(document.createElement('style'), { textContent: CSS }), box);
    const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

    const place = () => {
      const r = anchor.getBoundingClientRect(), h = box.offsetHeight, w = box.offsetWidth;
      const below = window.innerHeight - r.bottom >= 300 || r.top < 300;
      host.style.top = `${Math.max(4, below ? r.bottom + 4 : r.top - h - 4)}px`;
      host.style.left = `${Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8))}px`;
    };

    // Emoji: the picker as it always was.
    const emojiPanel = () => {
      const search = el('input', { type: 'text', placeholder: 'Search, or paste any emoji' });
      const grid = el('div', { className: 'grid' });
      const pick = sym => { close(); onPick(sym); };
      const segs = s => [...new Intl.Segmenter().segment(s)].map(g => g.segment);
      const isEmoji = g => /\p{Extended_Pictographic}/u.test(g);
      const fill = () => {
        const q = segs(search.value);
        const typed = [...new Set(q.filter(isEmoji))];
        const words = q.filter(g => !isEmoji(g)).join('').toLowerCase().split(/\s+/).filter(Boolean);
        const found = PICK.filter(([, k]) => words.every(w => k.includes(w))).map(([s]) => s);
        const list = [...typed, ...(suggestion && !q.length ? [suggestion] : []), ...found.filter(s => !typed.includes(s))];
        grid.replaceChildren(...list.map(s => {
          const b = el('button', { type: 'button', textContent: s });
          if (s === suggestion && !q.length) b.title = 'Suggestion from the name';
          b.onclick = () => pick(s);
          return b;
        }));
        if (!list.length) grid.textContent = 'No match.';
        if (opts.onRemove && !q.length) {
          const rm = el('button', { type: 'button', className: 'remove', textContent: 'Remove symbol' });
          rm.onclick = () => { close(); opts.onRemove(); };
          grid.append(rm);
        }
        if (host?.isConnected) place();
      };
      search.oninput = fill;
      search.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); grid.querySelector('button:not(.remove)')?.click(); } };
      fill();
      return { nodes: [search, grid], focus: search };
    };

    if (!opts.onPickTabIcon) {
      const p = emojiPanel();
      box.append(...p.nodes);
      (document.body || document.documentElement).append(host);
      place();
      p.focus.focus();
      return;
    }

    const current = parseTabIcon(opts.tabIcon);
    let color = current?.color || Object.keys(TAB_COLORS)[0];
    const pickTab = value => { close(); opts.onPickTabIcon(value); };
    const removeTab = () => {
      if (!opts.onRemoveTabIcon) return null;
      const rm = el('button', { type: 'button', className: 'remove', textContent: 'Remove tab icon' });
      rm.onclick = () => { close(); opts.onRemoveTabIcon(); };
      return rm;
    };
    let redraw = () => {};
    const colorRow = () => {
      const row = el('div', { className: 'colors' });
      for (const [key, hex] of Object.entries(TAB_COLORS)) {
        const b = el('button', { type: 'button', title: key, className: key === color ? 'on' : '' });
        b.style.setProperty('--c', hex);
        b.setAttribute('aria-label', key);
        b.onclick = () => { color = key; row.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); redraw(); };
        row.append(b);
      }
      return row;
    };

    const iconPanel = () => {
      const search = el('input', { type: 'text', placeholder: 'Search icons' });
      const grid = el('div', { className: 'grid' });
      const fill = () => {
        const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
        const names = Object.keys(LUCIDE).filter(n => words.every(w => n.includes(w) || LUCIDE[n].t.includes(w)));
        grid.replaceChildren(...names.map(n => {
          const b = el('button', { type: 'button', title: n });
          b.append(tabIconNode({ kind: 'icon', name: n, color }));
          b.onclick = () => pickTab(tabIconValue({ kind: 'icon', name: n, color }));
          return b;
        }));
        if (!names.length) grid.textContent = 'No match.';
        const rm = !words.length && current ? removeTab() : null;
        if (rm) grid.append(rm);
        if (host?.isConnected) place();
      };
      search.oninput = fill;
      search.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); grid.querySelector('button:not(.remove)')?.click(); } };
      redraw = fill;
      fill();
      return { nodes: [colorRow(), search, grid], focus: search };
    };

    const monoPanel = () => {
      const wrap = el('div', { className: 'mono-wrap' });
      const row = el('div', { className: 'mono' });
      const input = el('input', { type: 'text', placeholder: 'e.g. TS', value: current?.kind === 'monogram' ? current.text : '' });
      input.setAttribute('aria-label', 'One or two characters');
      const preview = el('span');
      const use = el('button', { type: 'button', className: 'use', textContent: 'Use' });
      const note = el('p', { className: 'note' });
      const spec = () => parseTabIcon(`m:${input.value.trim()}:${color}`);
      const fill = () => {
        const s = spec();
        preview.replaceChildren(...(s ? [tabIconNode(s)] : []));
        use.disabled = !s;
        note.textContent = input.value.trim() && !s ? 'One or two letters, digits or signs, no emoji.' : 'One or two characters, shown in the tab in this colour.';
      };
      input.oninput = fill;
      input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (spec()) use.click(); } };
      use.onclick = () => { const s = spec(); if (s) pickTab(tabIconValue(s)); };
      redraw = fill;
      row.append(preview, input, use);
      wrap.append(row, note);
      const rm = current ? removeTab() : null;
      if (rm) wrap.append(rm);
      fill();
      return { nodes: [colorRow(), wrap], focus: input };
    };

    const TABS = [['icons', 'Icons', iconPanel], ['emoji', 'Emoji', emojiPanel], ['monogram', 'Monogram', monoPanel]];
    const tabs = el('div', { className: 'tabs' });
    const body = el('div');
    const show = key => {
      redraw = () => {};
      const [, , make] = TABS.find(([k]) => k === key);
      tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === key));
      const p = make();
      body.replaceChildren(...p.nodes);
      if (host?.isConnected) { place(); p.focus.focus(); }
      return p;
    };
    for (const [key, label] of TABS) {
      const b = el('button', { type: 'button', textContent: label });
      b.dataset.tab = key;
      b.onclick = () => show(key);
      tabs.append(b);
    }
    box.append(tabs, body);
    const first = show(opts.startTab || (current ? (current.kind === 'monogram' ? 'monogram' : 'icons') : 'emoji'));
    (document.body || document.documentElement).append(host);
    place();
    first.focus.focus();
  }

  const inside = e => host && (e.composedPath().includes(host) || e.composedPath().includes(anchorEl));
  document.addEventListener('mousedown', e => { if (host && !inside(e)) close(); }, true);
  document.addEventListener('keydown', e => { if (host && e.key === 'Escape') close(); }, true);
  window.addEventListener('scroll', e => { if (host && !e.composedPath().includes(host)) close(); }, true);
  window.addEventListener('resize', () => close());

  return { open, close, get anchor() { return anchorEl; } };
})();
