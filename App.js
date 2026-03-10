// ─── ALGORITHM DATA ──────────────────────────────────────────

const EDGES = [
    { id: 'e01', label: 'UR UB', type: 'pure', full: "U R U R' U' R U' R'", A: 'U', B: "R U R'", setup: '', t1: 'UR', t2: 'UB' },
    { id: 'e02', label: 'DF DB', type: 'pure', full: "M' U2 M U2", A: "M'", B: 'U2', setup: '', t1: 'DF', t2: 'DB' },
    { id: 'e03', label: 'UL UB', type: 'pure', full: "U' L U L' U L U' L'", A: "U'", B: "L U L'", setup: '', t1: 'UL', t2: 'UB' },
    { id: 'e04', label: 'FR RD', type: 'setup', full: "R U R U R' U' R U' R' R'", A: 'U', B: "R U R'", setup: 'R', t1: 'FR', t2: 'RD' },
    { id: 'e05', label: 'FL LD', type: 'setup', full: "L' U' L U L' U L U L", A: "U'", B: "L U L'", setup: "L'", t1: 'FL', t2: 'LD' },
    { id: 'e06', label: 'RF DR', type: 'A9', full: "R U R' U R U' R' U'", A: "R U R'", B: 'U', setup: '', t1: 'RF', t2: 'DR' },
    { id: 'e07', label: 'BU BD', type: 'pure', full: "U2 M' U2 M", A: 'U2', B: "M'", setup: '', t1: 'BU', t2: 'BD' },
    { id: 'e08', label: 'LU LB', type: 'pure', full: "M U2 M' U2", A: 'M', B: 'U2', setup: '', t1: 'LU', t2: 'LB' },
    { id: 'e09', label: 'RB BD', type: 'A9', full: "U R U' R' U' R U R'", A: 'U', B: "R U' R'", setup: '', t1: 'RB', t2: 'BD' },
    { id: 'e10', label: 'FD DB', type: 'setup', full: "F M' U2 M U2 F'", A: "M'", B: 'U2', setup: 'F', t1: 'FD', t2: 'DB' },
];

const CORNERS = [
    { id: 'c01', label: 'UBL UBR', type: 'pure', full: "R U R' U R U' R' U'", A: "R U R'", B: 'U', setup: '', t1: 'UBL', t2: 'UBR' },
    { id: 'c02', label: 'UFL UBL', type: 'pure', full: "L' U L U' L' U' L U", A: "L'", B: "U L U'", setup: '', t1: 'UFL', t2: 'UBL' },
    { id: 'c03', label: 'DFR DRB', type: 'pure', full: "R' D R D' R' D' R D", A: "R'", B: "D R D'", setup: '', t1: 'DFR', t2: 'DRB' },
    { id: 'c04', label: 'DBL DFL', type: 'A9', full: "R U' R' U R U R' U'", A: "R U' R'", B: 'U', setup: '', t1: 'DBL', t2: 'DFL' },
    { id: 'c05', label: 'DFL DBR', type: 'pure', full: "R' D' R D R' D R D'", A: "R' D' R", B: 'D', setup: '', t1: 'DFL', t2: 'DBR' },
    { id: 'c06', label: 'UBR DBR', type: 'setup', full: "U R U' R' D R D' U R' U'", A: "R'", B: "D R D'", setup: "U R U'", t1: 'UBR', t2: 'DBR' },
    { id: 'c07', label: 'UFL DFL', type: 'A9', full: "U' L U L' U' L' U L", A: "U' L U", B: "L'", setup: '', t1: 'UFL', t2: 'DFL' },
    { id: 'c08', label: 'DBR DRF', type: 'pure', full: "D R' D' R D' R' D R", A: 'D', B: "R' D' R", setup: '', t1: 'DBR', t2: 'DRF' },
];

// ─── STATE ───────────────────────────────────────────────────

let tab = 'edges';
let filteredAlgs = [];
let currentIdx = 0;
let revealed = false;
let moveIdx = 0;
let drilling = false;
let learned = new Set(JSON.parse(localStorage.getItem('bld_l') || '[]'));
let stats = JSON.parse(localStorage.getItem('bld_s') || '{"a":0,"c":0}');

// ─── INIT ────────────────────────────────────────────────────

window.onload = () => {
    buildFiltered();
    pickIdx(0);

    document.addEventListener('keydown', e => {
        if (e.code === 'Space') { e.preventDefault(); onCardTap(); }
        if (e.code === 'ArrowRight' || e.code === 'Enter') { e.preventDefault(); nextAlg(); }
    });

    document.querySelector('.header').addEventListener('click', openDrawer);
};

function buildFiltered() {
    filteredAlgs = tab === 'edges' ? [...EDGES] : [...CORNERS];
}

function pickIdx(idx) {
    if (!filteredAlgs.length) return;
    currentIdx = ((idx % filteredAlgs.length) + filteredAlgs.length) % filteredAlgs.length;
    revealed = false;
    drilling = false;
    moveIdx = 0;
    render();
    renderDrawer();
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

    document.getElementById('counterPill').innerHTML =
        `<span>${learned.size}</span> / ${filteredAlgs.length}`;

    document.getElementById('topFill').style.width =
        (learned.size / filteredAlgs.length * 100) + '%';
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
    if (!revealed) {
        revealed = true;
        render();
    } else {
        markLearnedAndNext();
    }
}

function markLearnedAndNext() {
    const cur = current();
    if (!cur) return;
    if (!learned.has(cur.id)) {
        learned.add(cur.id);
        stats.c++;
        save();
    }
    nextAlg();
}

function nextAlg() {
    stats.a++;
    save();
    pickIdx(currentIdx + 1);
}

function resetCube() {
    const pf = document.getElementById('topFill');
    pf.style.background = '#f87171';
    setTimeout(() => { pf.style.background = ''; }, 400);
    drilling = false;
    moveIdx = 0;
    revealed = false;
    render();
}

// ─── DRAWER ──────────────────────────────────────────────────

function openDrawer() {
    renderDrawer();
    document.getElementById('overlay').classList.add('open');
}

function closeDrawer(e) {
    if (e.target === document.getElementById('overlay')) closeDrawerDirect();
}

function closeDrawerDirect() {
    document.getElementById('overlay').classList.remove('open');
}

function setType(t, btn) {
    tab = t;
    document.querySelectorAll('.dtab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    buildFiltered();
    pickIdx(0);
    renderDrawer();
}

function renderDrawer() {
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