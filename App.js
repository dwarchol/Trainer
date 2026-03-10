// ─── ALGORITHM DATA ──────────────────────────────────────────
// Buffer: UF (edges), UFR (corners) — Speffz lettering
// label format: "T1 T2" where T1/T2 are the two target stickers

// ─── SETS DEFINITION ─────────────────────────────────────────
// Each set = { key, label, type:'edges'|'corners', filter: fn }
// 'all-edges' and 'all-corners' are the catch-all sets.
// Letter sets filter by the first letter of the Speffz pair (target group).

function makeSets(allAlgs, type) {
    // collect unique first-letters that actually have algs
    const letters = [...new Set(allAlgs.map(a => a.id[1].toUpperCase()))].sort();
    const sets = [{ key: `all-${type}`, label: 'All', type, filter: () => true }];
    letters.forEach(l => {
        const count = allAlgs.filter(a => a.id[1].toUpperCase() === l).length;
        sets.push({ key: `${type[0]}${l}`, label: l, type, filter: a => a.id[1].toUpperCase() === l, count });
    });
    return sets;
}

// Built lazily after data is defined — see window.onload
let EDGE_SETS = [];
let CORNER_SETS = [];
let ALL_SETS = [];

// ─── STATE ───────────────────────────────────────────────────

let tab = 'edges';   // which alg-list tab is active: 'edges' | 'corners'
let drawerView = 'edges';   // which drawer panel: 'edges' | 'corners' | 'sets'
let activeSetKey = 'all-edges';
let filteredAlgs = [];
let currentIdx = 0;
let revealed = false;
let moveIdx = 0;
let drilling = false;
let learned = new Set(JSON.parse(localStorage.getItem('bld_l') || '[]'));
let stats = JSON.parse(localStorage.getItem('bld_s') || '{"a":0,"c":0}');

// ─── INIT ────────────────────────────────────────────────────

window.onload = () => {
    EDGE_SETS = makeSets(EDGES, 'edges');
    CORNER_SETS = makeSets(CORNERS, 'corners');
    ALL_SETS = [...EDGE_SETS, ...CORNER_SETS];

    buildFiltered();
    pickIdx(0);

    document.addEventListener('keydown', e => {
        if (e.code === 'Space') { e.preventDefault(); onCardTap(); }
        if (e.code === 'ArrowRight' || e.code === 'Enter') { e.preventDefault(); nextAlg(); }
    });

    document.querySelector('.header').addEventListener('click', openDrawer);
};

function activeSetObj() {
    return ALL_SETS.find(s => s.key === activeSetKey) || ALL_SETS[0];
}

function buildFiltered() {
    const s = activeSetObj();
    const base = s.type === 'corners' ? CORNERS : EDGES;
    filteredAlgs = base.filter(s.filter);
    // sync tab to match set type
    tab = s.type;
}

function pickIdx(idx) {
    if (!filteredAlgs.length) return;
    currentIdx = ((idx % filteredAlgs.length) + filteredAlgs.length) % filteredAlgs.length;
    revealed = false;
    drilling = false;
    moveIdx = 0;
    render();
    renderDrawerAlgs();
}

function current() { return filteredAlgs[currentIdx] || null; }
function nextAlgObj() { return filteredAlgs[(currentIdx + 1) % filteredAlgs.length] || null; }

// ─── RENDER ──────────────────────────────────────────────────

function render() {
    const cur = current();
    const nxt = nextAlgObj();
    if (!cur) return;

    document.getElementById('lettersNow').textContent = cur.label;
    document.getElementById('lettersNext').textContent = nxt ? nxt.label : '—';

    renderAlgLine(cur);

    const badge = document.getElementById('caseBadge');
    badge.textContent = `${currentIdx + 1}/${filteredAlgs.length}`;
    badge.className = 'case-badge' + (learned.has(cur.id) ? ' learned-mark' : '');

    const learnedInSet = filteredAlgs.filter(a => learned.has(a.id)).length;
    document.getElementById('counterPill').innerHTML =
        `<span>${learnedInSet}</span> / ${filteredAlgs.length}`;
    document.getElementById('topFill').style.width =
        (learnedInSet / filteredAlgs.length * 100) + '%';

    const s = activeSetObj();
    document.getElementById('setNamePill').textContent =
        (s.type === 'edges' ? 'Edges' : 'Corners') +
        (s.label === 'All' ? ' · All cases' : ` · Set ${s.label}`);
}

function renderAlgLine(alg) {
    const el = document.getElementById('algLine');

    if (!revealed) {
        el.className = 'alg-line';
        el.textContent = 'tap to reveal';
        return;
    }

    el.className = 'alg-line revealed';
    el.innerHTML = '';

    const moves = alg.full.split(' ');
    const aLen = alg.A ? alg.A.split(' ').length : 0;
    const bLen = alg.B ? alg.B.split(' ').length : 0;

    moves.forEach((m, i) => {
        const sp = document.createElement('span');
        if (drilling && i < moveIdx) sp.className = 'mv-done';
        else if (drilling && i === moveIdx) sp.className = 'mv-cur';
        if (!drilling) {
            if (i < aLen) sp.style.color = '#93c5fd';
            else if (i < aLen + bLen) sp.style.color = '#c4b5fd';
            else if (i < aLen * 2 + bLen) sp.style.color = 'rgba(147,197,253,.45)';
            else sp.style.color = 'rgba(196,181,253,.45)';
        }
        sp.textContent = m + ' ';
        el.appendChild(sp);
    });
}

// ─── INTERACTIONS ────────────────────────────────────────────

function onCardTap() {
    if (!revealed) { revealed = true; render(); }
    else { markLearnedAndNext(); }
}

function markLearnedAndNext() {
    const cur = current();
    if (!cur) return;
    if (!learned.has(cur.id)) { learned.add(cur.id); stats.c++; save(); }
    nextAlg();
}

function nextAlg() { stats.a++; save(); pickIdx(currentIdx + 1); }

function resetCube() {
    const pf = document.getElementById('topFill');
    pf.style.background = '#f87171';
    setTimeout(() => { pf.style.background = ''; }, 400);
    drilling = false; moveIdx = 0; revealed = false;
    render();
}

// ─── DRAWER ──────────────────────────────────────────────────

function openDrawer() {
    renderDrawerAlgs();
    renderSetsGrid();
    document.getElementById('overlay').classList.add('open');
}

function closeDrawer(e) {
    if (e.target === document.getElementById('overlay')) closeDrawerDirect();
}

function closeDrawerDirect() {
    document.getElementById('overlay').classList.remove('open');
}

// Switch between Edges / Corners / Sets tabs inside the drawer
function drawerTab(view, btn) {
    drawerView = view;
    document.querySelectorAll('.dtab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    document.getElementById('panelAlgs').classList.toggle('hidden', view === 'sets');
    document.getElementById('panelSets').classList.toggle('hidden', view !== 'sets');

    if (view === 'sets') {
        renderSetsGrid();
    } else {
        // switching alg tab also changes the active set to "all" for that type
        selectSet(view === 'edges' ? 'all-edges' : 'all-corners');
    }
}

// Called when user picks a set cell in the Sets grid
function selectSet(key) {
    activeSetKey = key;
    buildFiltered();
    pickIdx(0);
    renderDrawerAlgs();
    renderSetsGrid();
    // switch alg panel tab to match
    const s = activeSetObj();
    const targetView = s.type;
    if (drawerView !== 'sets') {
        document.querySelectorAll('.dtab').forEach(b => b.classList.remove('active'));
        const tabId = targetView === 'edges' ? 'dtab-E' : 'dtab-C';
        document.getElementById(tabId).classList.add('active');
        drawerView = targetView;
        document.getElementById('panelAlgs').classList.remove('hidden');
        document.getElementById('panelSets').classList.add('hidden');
    }
}

function renderDrawerAlgs() {
    const list = document.getElementById('drawerList');
    list.innerHTML = '';
    filteredAlgs.forEach((alg, i) => {
        const d = document.createElement('div');
        d.className = `drow${i === currentIdx ? ' active' : ''}${learned.has(alg.id) ? ' done' : ''}`;
        d.onclick = () => { pickIdx(i); closeDrawerDirect(); };
        d.innerHTML = `
      <div>
        <div class="drow-label">${alg.label}</div>
        <div class="drow-sub">${alg.type}</div>
      </div>
      ${learned.has(alg.id) ? '<span class="drow-check">✓</span>' : ''}`;
        list.appendChild(d);
    });
}

function renderSetsGrid() {
    renderSetGridFor('setsGridEdges', EDGE_SETS);
    renderSetGridFor('setsGridCorners', CORNER_SETS);
}

function renderSetGridFor(elId, sets) {
    const base = sets[0].type === 'edges' ? EDGES : CORNERS;
    const el = document.getElementById(elId);
    el.innerHTML = '';

    sets.forEach(s => {
        const algsInSet = base.filter(s.filter);
        const learnedCount = algsInSet.filter(a => learned.has(a.id)).length;
        const total = algsInSet.length;
        const pct = total ? (learnedCount / total * 100) : 0;
        const isActive = s.key === activeSetKey;

        const cell = document.createElement('div');
        cell.className = 'set-cell' + (isActive ? ' active' : '');
        cell.onclick = () => selectSet(s.key);
        cell.innerHTML = `
      <div class="set-cell-letters">${s.label}</div>
      <div class="set-cell-count">${learnedCount}/${total}</div>
      <div class="set-cell-bar">
        <div class="set-cell-bar-fill" style="width:${pct}%"></div>
      </div>`;
        el.appendChild(cell);
    });
}

// ─── MOVE PROCESSING (bluetooth) ─────────────────────────────

function processMove(move) {
    if (!revealed) { revealed = true; render(); return; }
    if (!drilling) { drilling = true; moveIdx = 0; render(); }

    const cur = current();
    if (!cur) return;

    const moves = cur.full.split(' ');

    if (norm(move) === norm(moves[moveIdx])) {
        moveIdx++;
        if (moveIdx >= moves.length) {
            drilling = false;
            markLearnedAndNext();
        } else {
            render();
        }
    } else {
        const el = document.getElementById('algLine');
        const spans = el.querySelectorAll('span');
        if (spans[moveIdx]) {
            spans[moveIdx].className = 'mv-wrong';
            setTimeout(() => { if (spans[moveIdx]) spans[moveIdx].className = 'mv-cur'; }, 350);
        }
    }
}

function norm(m) { return m.replace(/\u2019/g, "'").trim(); }

function save() {
    localStorage.setItem('bld_l', JSON.stringify([...learned]));
    localStorage.setItem('bld_s', JSON.stringify(stats));
}