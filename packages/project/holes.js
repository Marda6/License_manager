/* Holes: the Hole tab of a drilling operation and its two windows — Holes recognition and Hole (creation /
   editing). CAM-1516 · IIPOLIT-665: ENCY's old forms (TO-DO names: Holes recognition, Hole creation) redrawn
   with Core's rules — a proposal for the developers.
   - the Hole tab (a drilling operation, app.js DRILL_RE) lists the operation's holes, the same ones grouped by
     size (Ø × depth · thread · how many), the centres under a group; its title row: Recognize (opens Holes
     recognition) and "+" (a new hole — the Hole window). A double-click on a hole edits it, Del removes it
   - Holes recognition: ENCY's "Search options" and "Filter options" become one block, Find — every criterion
     narrows the list at once (the model is recognized once, when the window opens): Type (Through · Blind ·
     Other — toggles with counts), Diameter from … to … and Tolerance, Thread (Any / With thread / Without
     thread / every thread found, with counts), Plane (a switch and the normal X Y Z). The results: one grid,
     the same holes in a group (Group by size, on by default), checkboxes; Add N holes adds the checked ones
     that match. No picture in the window: a column head's hover shows the hole's section with that size lit
   - Hole: the new inspector's rows (Center X Y Z, Diameter, Thread, Z max, Z min, H, Drill tip compensation,
     Inverse normal); H = Z max − Z min, typing one moves Z min. The same section shows on a row's hover — the
     picture explains the row under the pointer instead of standing in the window
   Data: the model's holes below (35, as on the ticket's screenshot); the operations' holes in memory. */
(function(){
  var INSP = window.ENCY_INSP, MENU = window.ENCY_MENU;
  var hint = document.getElementById('hintPanel'), tree = document.getElementById('tree');
  if(!INSP || !MENU || !hint || !tree) return;
  var vp = hint.parentElement, A = INSP.A;

  var X = '<svg viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>';
  var PLUS = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 3.5v9M3.5 8h9"/></svg>';
  // Recognize: a hole's outline in a frame's corners (find on the model)
  var RECOG = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">' +
    '<path d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3"/><circle cx="8" cy="8" r="2.6"/></svg>';
  var CHEV = '<svg class="hl-chev" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 4.75L6 7.25l2.5-2.5"/></svg>';
  function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function n3(v){ return (Math.round(v * 1000) / 1000).toFixed(3).replace('-', '−'); }   // ENCY's three decimals
  function nS(v){ return String(Math.round(v * 1000) / 1000).replace('-', '−'); }          // as short as it is
  function num(s){ var v = parseFloat(String(s).replace('−', '-').replace(',', '.')); return isFinite(v) ? v : null; }

  /* ---------- the model's holes: a group = one size on one plane, at its centres. type: through / blind / other
     (a cone, a step, what is not a plain cylinder); n: the plane's normal; thread: the name found on the wall ---------- */
  var G = [
    {type:'through', d:13.918, h:14, zmax:14, zmin:0, thread:'M15x1', n:[0, 0, -1], at:[[91.667, 50, -17.5], [-58.333, 50, -17.5], [41.667, 14, -17.5], [-8.333, 14, -17.5], [91.667, -22, -17.5], [-58.333, -22, -17.5]]},
    {type:'through', d:13.918, h:14, zmax:14, zmin:0, thread:'M15x1-LH', n:[0, 0, -1], at:[[16.667, 50, -17.5], [16.667, -22, -17.5]]},
    {type:'blind', d:20, h:1, zmax:1, zmin:0, thread:'', n:[0, 0, -1], at:[[91.667, 50, -31.5], [-58.333, 50, -31.5], [41.667, 14, -31.5], [-8.333, 14, -31.5], [91.667, -22, -31.5], [-58.333, -22, -31.5], [16.667, 50, -31.5], [16.667, -22, -31.5]]},
    {type:'blind', d:8.5, h:22, zmax:22, zmin:0, thread:'', n:[0, 0, 1], at:[[-40, -40, 0], [40, -40, 0], [40, 40, 0], [-40, 40, 0], [-20, 0, 0], [20, 0, 0], [0, -20, 0], [0, 20, 0]]},
    {type:'blind', d:10.106, h:18, zmax:18, zmin:0, thread:'M12', n:[0, 0, 1], at:[[-60, 0, 0], [60, 0, 0], [0, -60, 0], [0, 60, 0]]},
    {type:'through', d:42.5, h:30, zmax:30, zmin:0, thread:'', n:[1, 0, 0], at:[[-75, 14, -10]]},
    {type:'other', d:12, h:6, zmax:6, zmin:0, thread:'', n:[0, 0, 1], at:[[-30, 30, 0], [30, -30, 0]]},
    {type:'blind', d:5, h:10, zmax:10, zmin:0, thread:'', n:[0, 0, 1], at:[[-70, -50, 0], [70, -50, 0], [70, 50, 0], [-70, 50, 0]]}
  ];
  var MODEL = [];
  G.forEach(function(g, gi){
    g.at.forEach(function(p){
      MODEL.push({id:MODEL.length, g:gi, type:g.type, x:p[0], y:p[1], z:p[2], d:g.d, h:g.h, zmax:g.zmax, zmin:g.zmin, thread:g.thread, n:g.n});
    });
  });
  // the same hole size: one group (diameter, depth, thread, plane, type)
  // the thread belongs to thread milling only: there the holes carry it (and group by it), for any other operation
  // it is hidden — as in ENCY (tm(), set by the operation the Hole tab shows)
  function sizeKey(o){ return [o.type || '', nS(o.d), nS(o.h), nS(o.zmax), nS(o.zmin), tm() ? o.thread || '' : '', (o.n || [0, 0, 1]).join(',')].join('|'); }
  // the plane by its normal: an axis reads as one ("−Z"), any other as its three numbers
  function planeTxt(n){
    var ax = ['X', 'Y', 'Z'], k = -1, c = 0;
    n.forEach(function(v, i){ if(v) { c++; k = i; } });
    if(c === 1) return (n[k] > 0 ? '+' : '−') + ax[k];
    return n.map(nS).join(', ');
  }

  /* ---------- the operations' holes, by the tree row: [{x, y, z, d, h, zmax, zmin, thread, n, tip, inv}] ---------- */
  var OPS = {};
  var cur = null;   // the drilling operation the Hole tab shows
  function holes(){ if(!cur) return []; var k = cur.dataset.id; return OPS[k] || (OPS[k] = []); }
  function opName(){ var n = cur && cur.querySelector('.rlabel span'); return n ? n.textContent.trim() : 'the operation'; }
  function tm(){ return /thread mill/i.test(opName()); }   // a thread milling operation

  /* ---------- a hole's thread (thread milling): ENCY's Thread section — the library record or the user's own.
     {name, lib, type ID / OD, p (step, mm), starts, d1 (minor = the hole's D), dmaj, dir Right / Left, taper, src} ---------- */
  function isoLib(){ return (window.ENCY_THREAD_LIBS || []).filter(function(l){ return l.id === 'iso-metric-screw-thread'; })[0]; }
  function thFrom(name, d){
    var left = /-LH$/i.test(name || ''), base = (name || '').replace(/-LH$/i, ''), L = isoLib();
    var r = L && L.rows.filter(function(x){ return x[0] === base; })[0];
    if(r) return {name:name, lib:L.name, type:'ID', p:r[3], starts:L.starts, d1:d, dmaj:r[1], dir:left ? 'Left' : 'Right', taper:false, src:'library'};
    return {name:'', lib:L ? L.name : '', type:'ID', p:1, starts:1, d1:d, dmaj:Math.round((d + 1.0825) * 1000) / 1000, dir:'Right', taper:false, src:'custom'};
  }

  /* ---------- the hole's section: one drawing for both windows. The part hatched, the hole cut in it, the plane's
     normal on top; the size asked for lit green (the tree's T#), the rest quiet. k: D, H, Zmax, Zmin, Center (Xc
     Yc Zc), Plane, Thread, Tip, Normal ---------- */
  var PIC = {
    D:{t:'D — diameter', d:'The hole\'s diameter. With a thread — its minor diameter, the tap drill\'s size.'},
    H:{t:'H — depth', d:'Z max − Z min, along the hole\'s axis.'},
    Zmax:{t:'Z max', d:'The hole\'s top, where it starts, along its axis.'},
    Zmin:{t:'Z min', d:'The hole\'s bottom along its axis.'},
    Center:{t:'Center — Xc, Yc, Zc', d:'The axis\'s point on the hole\'s top, in the part\'s coordinates.'},
    Plane:{t:'Plane', d:'The normal of the face the hole starts on. The drill comes along it, against the normal.'},
    Thread:{t:'Thread', d:'The thread found on the hole\'s wall. Without one, the cell is empty.'},
    Tip:{t:'Drill tip compensation', d:'On: the depth takes the drill\'s point in, so the full diameter reaches Z min.'},
    Normal:{t:'Inverse normal', d:'Drill from the other side: the hole\'s top and bottom change places.'},
    // the Find block's labels: what is searched for
    through:{t:'Through', d:'A plain cylinder open at both ends — the drill comes out the other side.'},
    blind:{t:'Blind', d:'A plain cylinder with a bottom: it ends inside the part, at Z min.'},
    other:{t:'Other', d:'Not a plain cylinder: a countersink, a counterbore step, a cone. Off by default — check before drilling these.'},
    Tol:{t:'± Tolerance', d:'How far a diameter may lie outside the range and still count (8.5 ± 0.02 takes 8.48). Question to the core: is it this, or the accuracy of recognition?'},
    PlaneF:{t:'Plane', d:'The face the holes start on, by its normal. One drilling operation drills along one axis — keep one plane per operation.'}
  };
  PIC.Xc = PIC.Yc = PIC.Zc = PIC.Center;
  function pic(k){
    var on = 'stroke:var(--st-green)', onF = 'fill:var(--st-green)', q = 'stroke:currentColor;stroke-opacity:.32', qT = 'fill:currentColor;fill-opacity:.56';
    function L(key){ return k === key || (key === 'Center' && /^[XYZ]c$/.test(k)); }
    function s(key){ return L(key) ? on : q; }
    function t(key){ return L(key) ? onF : qT; }
    var tip = k === 'Tip', inv = k === 'Normal', ty = k === 'through' || k === 'blind' || k === 'other';
    var tol = k === 'Tol'; if(tol) k = 'D';
    if(k === 'PlaneF') k = 'Plane';
    // the part: a blind hole (default), through — two blocks, other — a countersink on top; a type lights its outline
    var part = k === 'through' ? 'M28 34H72V118H28ZM112 34H156V118H112Z'
      : k === 'other' ? 'M28 34H62L72 46V104H112V46L122 34H156V118H28Z' : 'M28 34H72V104H112V34H156V118H28Z';
    var hole = k === 'through' ? 'M72 34V118M112 34V118' : k === 'other' ? 'M62 34L72 46V104H112V46L122 34' : 'M72 34V104H112V34';
    var h = '<svg class="hl-pic" viewBox="0 0 224 132" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif" font-size="10">' +
      '<defs><pattern id="hlHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<path d="M0 0v6" style="stroke:currentColor;stroke-opacity:.16"/></pattern></defs>' +
      // the part, cut: two blocks either side of the hole (x 72…112), top 34, the hole's bottom 104
      '<path d="' + part + '" fill="url(#hlHatch)" style="stroke:currentColor;stroke-opacity:.24"/>' +
      (ty ? '<path d="' + hole + '" fill="none" style="' + on + '" stroke-width="1.4"/>' : '') +
      (tol ? '<path d="M68 40V52M116 40V52" style="' + on + '" stroke-dasharray="2 2"/>' : '') +
      (tip ? '<path d="M72 104L92 116L112 104" fill="none" style="' + on + '" stroke-width="1.2"/>' +
             '<path d="M72 104H112" style="' + q + '" stroke-dasharray="2 2"/>' : '') +
      // the thread on the walls
      (k === 'Thread' ? [42, 50, 58, 66, 74, 82].map(function(y){ return '<path d="M72 ' + y + 'l4 4M112 ' + y + 'l-4 4" style="' + on + '"/>'; }).join('') : '') +
      // the axis
      '<path d="M92 24V124" style="stroke:currentColor;stroke-opacity:.24" stroke-dasharray="6 2 1 2"/>' +
      // Z max / Z min: levels on the left
      '<path d="M20 34H70" style="' + s('Zmax') + '" stroke-dasharray="' + (L('Zmax') ? '0' : '2 2') + '"/>' +
      '<text x="4" y="30" style="' + t('Zmax') + '">' + (inv ? 'Z min' : 'Z max') + '</text>' +
      '<path d="M20 104H70" style="' + s('Zmin') + '" stroke-dasharray="' + (L('Zmin') ? '0' : '2 2') + '"/>' +
      '<text x="4" y="100" style="' + t('Zmin') + '">' + (inv ? 'Z max' : 'Z min') + '</text>' +
      // D: over the hole
      '<path d="M72 46H112M72 43v6M112 43v6" style="' + s('D') + '"/>' +
      '<text x="92" y="58" text-anchor="middle" style="' + t('D') + '">D</text>' +
      // H: on the right
      '<path d="M170 34V104M166 34h8M166 104h8M158 34h14M158 104h14" style="' + s('H') + '"/>' +
      '<text x="178" y="72" style="' + t('H') + '">H</text>' +
      // the centre on top, the plane's normal from it
      '<circle cx="92" cy="34" r="2.5" style="' + (L('Center') ? onF : 'fill:currentColor;fill-opacity:.48') + '"/>' +
      '<text x="98" y="30" style="' + t('Center') + '">Xc, Yc, Zc</text>' +
      (inv ? '<path d="M92 104V122M88 118l4 4 4-4" fill="none" style="' + on + '"/>'
           : '<path d="M92 34V12M88 16l4-4 4 4" fill="none" style="' + s('Plane') + '"/>' +
             '<text x="98" y="16" style="' + t('Plane') + '">Plane</text>') +
      '</svg>';
    return h;
  }
  // the tip: the Function bar's tooltip (.etb-tip) with the section under the name
  var tipEl = document.createElement('div');
  tipEl.className = 'etb-tip hl-tip'; tipEl.hidden = true;
  document.body.appendChild(tipEl);
  var tipT = 0, tipFor = null;
  function tipShow(el, k, side){
    clearTimeout(tipT);
    if(tipFor === el && !tipEl.hidden) return;
    tipT = setTimeout(function(){
      var p = PIC[k]; if(!p || !document.body.contains(el)) return;
      tipFor = el;
      tipEl.innerHTML = '<b>' + p.t + '</b>' + pic(k) + '<span>' + p.d + '</span>';
      tipEl.hidden = false;
      var r = el.getBoundingClientRect(), w = tipEl.offsetWidth, hh = tipEl.offsetHeight, x, y;
      if(side === 'right'){   // beside the window
        var wr = el.closest('.stpanel').getBoundingClientRect();
        x = wr.right + 8; y = r.top - 8;
        if(x + w > innerWidth - 8) x = wr.left - w - 8;
      } else { x = r.left + r.width / 2 - w / 2; y = r.bottom + 6; }
      tipEl.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + 'px';
      tipEl.style.top = Math.max(8, Math.min(y, innerHeight - hh - 8)) + 'px';
    }, tipFor && !tipEl.hidden ? 0 : 350);
  }
  function tipHide(){ clearTimeout(tipT); tipEl.hidden = true; tipFor = null; }

  /* ---------- a window: the Links window's frame (.arw), its head drags it; ✕ / Esc close it ---------- */
  function makeWin(id, cls, title){
    var w = document.createElement('div');
    w.className = 'stpanel arw hl-win ' + cls; w.id = id;
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', title);
    w.innerHTML = '<div class="arw-head"><span class="arw-title">' + title + '</span>' +
      '<button class="arw-close" data-x title="Close (Esc)">' + X + '</button></div><div class="hl-body"></div>';
    vp.appendChild(w);
    var head = w.querySelector('.arw-head');
    head.addEventListener('pointerdown', function(e){
      if(e.button !== 0 || e.target.closest('button')) return;
      e.preventDefault();
      var x0 = e.clientX, y0 = e.clientY, l0 = w.offsetLeft, t0 = w.offsetTop, v = vp.getBoundingClientRect();
      document.body.classList.add('thr-moving');
      function mv(ev){
        w.style.left = Math.max(8, Math.min(l0 + ev.clientX - x0, v.width - w.offsetWidth - 8)) + 'px';
        w.style.top = Math.max(8, Math.min(t0 + ev.clientY - y0, v.height - w.offsetHeight - 8)) + 'px';
      }
      function up(){ document.body.classList.remove('thr-moving'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    head.addEventListener('dblclick', function(){ w.style.left = ''; w.style.top = ''; });
    return w;
  }
  function isOpen(w){ return w.classList.contains('open'); }
  function btn(cls, txt, attr){ return '<button class="tconf-btn ' + cls + '"' + (attr || '') + '>' + txt + '</button>'; }

  /* =====================================================================================
     Holes recognition
     ===================================================================================== */
  var rec = makeWin('hlRec', 'hl-rec', 'Holes recognition'), rb = rec.querySelector('.hl-body');
  // the criteria. Diameter empty = any (the model's smallest / largest stand in as placeholders); Plane — a normal
  // ('x,y,z') or '' for any: it starts on the model's most common plane, as one drilling operation drills along one axis
  var F = {types:{through:true, blind:true, other:false}, dmin:null, dmax:null, tol:0.02, thread:'', plane:'', group:true};
  var checked = {}, folded = {}, selRow = null, have = {}, keepPl = '';
  var TYPES = [['through', 'Through'], ['blind', 'Blind'], ['other', 'Other']];
  var DMIN = Math.min.apply(null, MODEL.map(function(o){ return o.d; })), DMAX = Math.max.apply(null, MODEL.map(function(o){ return o.d; }));
  function nKey(n){ return n.join(','); }
  function posKey(o){ return [nS(o.x), nS(o.y), nS(o.z), nS(o.d)].join(); }
  // a hole the operation has already: shown, marked, never added twice
  function inOp(o){ return !!have[posKey(o)]; }
  // a hole meets the criteria; skip — one criterion left out (a toggle's / a list's counts: what the rest let through)
  function meets(o, skip){
    if(skip !== 'type' && !F.types[o.type]) return false;
    if(skip !== 'd' && ((F.dmin != null && o.d < F.dmin - F.tol) || (F.dmax != null && o.d > F.dmax + F.tol))) return false;
    if(skip !== 'thread'){
      if(F.thread === '+' && !o.thread) return false;
      if(F.thread === '-' && o.thread) return false;
      if(F.thread && F.thread !== '+' && F.thread !== '-' && o.thread !== F.thread) return false;
    }
    if(skip !== 'plane' && F.plane && nKey(o.n) !== F.plane) return false;
    return true;
  }
  function addable(o){ return checked[o.id] && meets(o) && !inOp(o); }
  function threadTxt(){ return F.thread === '' ? 'Any' : F.thread === '+' ? 'With thread' : F.thread === '-' ? 'Without thread' : F.thread; }
  // the planes the model's holes start on, most holes first
  function planes(skip){
    var c = {}, order = [];
    MODEL.forEach(function(o){ if(skip && !meets(o, 'plane')) return; var k = nKey(o.n); if(!(k in c)){ c[k] = 0; order.push(k); } c[k]++; });
    return order.sort(function(a, b){ return c[b] - c[a]; }).map(function(k){ return {k:k, n:c[k]}; });
  }
  function planeName(k){ return planeTxt(k.split(',').map(Number)); }
  function normTxt(k){ return k.split(',').map(function(v){ return nS(+v); }).join(', '); }
  function inp(k, v, w, ph){ return '<input class="thr-in num hl-in" data-f="' + k + '" value="' + (v == null ? '' : nS(v)) + '"' + (ph != null ? ' placeholder="' + nS(ph) + '"' : '') + (w ? ' style="width:' + w + 'px"' : '') + ' spellcheck="false" autocomplete="off">'; }
  var COLS = [['Xc', 'Xc'], ['Yc', 'Yc'], ['Zc', 'Zc'], ['D', 'D'], ['H', 'H'], ['Zmax', 'Z max'], ['Zmin', 'Z min'], ['Plane', 'Plane'], ['Thread', 'Thread']];
  var TYPE_TXT = {through:'through', blind:'blind', other:'other'};
  function recBuild(){
    rb.innerHTML =
      // Find: one block — what used to be Search options and Filter options; two columns. A label's hover shows
      // what it means on the hole's section
      '<div class="hl-find"><div class="hl-vdiv"></div>' +
        '<div class="hl-f hl-at-type"><span class="hl-fl">Type</span><span class="hl-fc" id="hlTypes"></span></div>' +
        // Thread: thread milling only (any other operation does not see the thread)
        (!tm() ? '' : '<div class="hl-f hl-at-thr"><span class="hl-fl">Thread</span><span class="hl-fc"><button class="dropdown hl-dd" id="hlThr"><span class="v"></span><img class="i16" src="' + A.ddchev + '" alt=""></button></span></div>') +
        '<div class="hl-f hl-at-d"><span class="hl-fl" data-pic="D">Diameter</span><span class="hl-fc">' + inp('dmin', F.dmin, 0, DMIN) + '<span class="hl-dash">–</span>' + inp('dmax', F.dmax, 0, DMAX) +
          '<span class="hl-u">mm</span><span class="hl-fl hl-fl2" data-pic="Tol">±</span>' + inp('tol', F.tol, 44) + '</span></div>' +
        '<div class="hl-f hl-at-pl"><span class="hl-fl" data-pic="PlaneF">Plane</span><span class="hl-fc"><button class="dropdown hl-dd" id="hlPl"><span class="v"></span><img class="i16" src="' + A.ddchev + '" alt=""></button></span></div>' +
      '</div>' +
      '<div class="line arw-div"></div>' +
      // the results: how many found / shown, Group
      '<div class="hl-res"><span class="hl-found" id="hlFound"></span><button class="thr-fit hl-cbtn" id="hlGroup" role="checkbox" title="The same holes in one row — size, type, plane and thread; their centres under it"><i class="chk"></i><span>Group</span></button></div>' +
      '<div class="hl-hd">' + '<span class="hl-ck" data-all title="Check / uncheck every hole shown"><i class="chk"></i></span>' +
        COLS.filter(function(c){ return c[0] !== 'Thread' || tm(); }).map(function(c){ return '<span class="hl-c" data-pic="' + c[0] + '">' + c[1] + '</span>'; }).join('') + '</div>' +
      '<div class="hl-list" id="hlList"></div>' +
      // the foot: a warning while the checked holes lie on several planes, then where they go, Cancel / Add
      '<div class="hl-warn" id="hlWarn" hidden></div>' +
      '<div class="hl-foot"><span class="hl-note" id="hlNote"></span>' + btn('', 'Cancel', ' data-x') + btn('thr-ok', 'Add', ' id="hlAddRec"') + '</div>';
  }
  function chkCls(state){ return 'chk' + (state === 1 ? ' on' : state === 2 ? ' mixed' : ''); }
  // the checkbox of a hole; one the operation has already — a quiet tick instead, nothing to check
  var DONE = '<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5l2.5 2.5L11 4.5"/></svg>';
  function ck(o){ return inOp(o) ? '<span class="hl-ck hl-had" title="Already in ' + esc(opName()) + '">' + DONE + '</span>' : '<span class="hl-ck"><i class="' + chkCls(checked[o.id] ? 1 : 0) + '"></i></span>'; }
  function cells(o, part){   // part: 'pos' — the centre only, 'size' — the rest only, '' — all
    var s = part !== 'pos', pl = planeTxt(o.n);
    return (part === 'size' ? '' : '<span>' + n3(o.x) + '</span><span>' + n3(o.y) + '</span><span>' + n3(o.z) + '</span>') +
      (s ? '<span>' + n3(o.d) + '</span><span>' + n3(o.h) + '</span><span>' + n3(o.zmax) + '</span><span>' + n3(o.zmin) + '</span>' +
        '<span class="hl-pl" title="Normal ' + o.n.map(nS).join(', ') + '">' + pl + '</span>' + (tm() ? '<span class="hl-th">' + esc(o.thread) + '</span>' : '') : '');
  }
  function recSync(){
    have = {}; holes().forEach(function(o){ have[posKey(o)] = 1; });
    var shown = MODEL.filter(function(o){ return meets(o); });
    // Type: a toggle each, with how many holes of that type the other criteria let through
    rec.querySelector('#hlTypes').innerHTML = TYPES.map(function(t){
      var c = MODEL.filter(function(o){ return o.type === t[0] && meets(o, 'type'); }).length;
      return '<button class="thr-fit hl-cbtn hl-type' + (F.types[t[0]] ? ' on' : '') + '" data-type="' + t[0] + '" data-pic="' + t[0] + '" role="checkbox" aria-checked="' + !!F.types[t[0]] + '">' +
        '<i class="' + chkCls(F.types[t[0]] ? 1 : 0) + '"></i><span>' + t[1] + '</span><i class="hl-n">' + c + '</i></button>';
    }).join('');
    var thb = rec.querySelector('#hlThr .v'); if(thb) thb.textContent = threadTxt();
    rec.querySelector('#hlPl .v').textContent = F.plane ? planeName(F.plane) + '  ·  normal ' + normTxt(F.plane) : 'Any';
    var gb = rec.querySelector('#hlGroup'); gb.classList.toggle('on', F.group); gb.setAttribute('aria-checked', F.group); gb.querySelector('.chk').className = chkCls(F.group ? 1 : 0);
    // the list: groups — the size on the group's row with its type, the centres under it; a group of one hole is one
    // row; or every hole on its own. Holes the operation has already: a quiet tick, the row quiet
    var h = '';
    function one(o, extra){
      return '<div class="hl-row' + (extra || '') + (inOp(o) ? ' had' : '') + (selRow === o.id ? ' sel' : '') + '" data-id="' + o.id + '">' + ck(o);
    }
    if(F.group){
      var by = {}, order = [];
      shown.forEach(function(o){ var k = sizeKey(o); if(!by[k]){ by[k] = []; order.push(k); } by[k].push(o); });
      order.forEach(function(k){
        var a = by[k], f = folded[k], o0 = a[0];
        if(a.length === 1){ h += one(o0, ' hl-solo') + cells(o0, '') + '</div>'; return; }
        var free = a.filter(function(o){ return !inOp(o); }), c = free.filter(function(o){ return checked[o.id]; }).length;
        h += '<div class="hl-row hl-grp' + (f ? ' folded' : '') + (free.length ? '' : ' had') + (selRow === 'g' + k ? ' sel' : '') + '" data-g="' + esc(k) + '">' +
          (free.length ? '<span class="hl-ck"><i class="' + chkCls(c === free.length ? 1 : c ? 2 : 0) + '"></i></span>' : '<span class="hl-ck hl-had" title="Already in ' + esc(opName()) + '">' + DONE + '</span>') +
          '<span class="hl-gn">' + CHEV + '<b>' + a.length + '</b>&nbsp;' + TYPE_TXT[o0.type] + '</span>' + cells(o0, 'size') + '</div>';
        if(!f) a.forEach(function(o){ h += one(o, ' hl-one') + cells(o, 'pos') + '</div>'; });
      });
    } else shown.forEach(function(o){ h += one(o) + cells(o, '') + '</div>'; });
    var list = rec.querySelector('#hlList');
    // nothing left: say which criteria narrow it
    var why = [];
    if(F.dmin != null || F.dmax != null) why.push('the diameter');
    if(TYPES.some(function(t){ return !F.types[t[0]]; })) why.push('a type that is off');
    if(F.thread) why.push('the thread');
    if(F.plane) why.push('the plane');
    list.innerHTML = h || '<div class="thr-none">No holes match' + (why.length ? ' — check ' + why.join(', ') : '') + '</div>';
    // the counts: found on the model · shown by the criteria · already in the operation
    var nc = shown.filter(addable).length, had = shown.filter(inOp).length;
    rec.querySelector('#hlFound').innerHTML = '<b>' + MODEL.length + '</b> found · <b>' + shown.length + '</b> shown' +
      (had ? ' · <span class="hl-hadn">' + had + ' already in ' + esc(opName()) + '</span>' : '');
    var free = shown.filter(function(o){ return !inOp(o); }), fc = free.filter(function(o){ return checked[o.id]; }).length;
    rec.querySelector('.hl-hd [data-all] i').className = chkCls(fc && fc === free.length ? 1 : fc ? 2 : 0);
    var add = rec.querySelector('#hlAddRec');
    add.textContent = nc ? 'Add ' + nc + (nc === 1 ? ' hole' : ' holes') : 'Add';
    add.disabled = !nc;
    // only what is shown goes in: the button counts exactly that (holes the criteria hide keep their checks for later)
    rec.querySelector('#hlNote').innerHTML = nc ? 'To <b>' + esc(opName()) + '</b>' : 'Nothing to add';
    // several planes among the holes to add: one drilling operation drills along one axis
    // (the operation's own holes count: their plane is the one to keep)
    var pl = {}, mine = holes(); shown.forEach(function(o){ if(addable(o)) pl[nKey(o.n)] = 1; });
    var opPl = mine.length ? nKey(mine[0].n || [0, 0, 1]) : '';
    if(nc && opPl) pl[opPl] = 1;
    var pk = Object.keys(pl), w = rec.querySelector('#hlWarn');
    keepPl = opPl || (planes(true).filter(function(p){ return pl[p.k]; })[0] || {}).k || '';
    w.hidden = pk.length < 2;
    if(pk.length > 1) w.innerHTML = '<img class="i16" src="' + A['status-warn'] + '" alt=""><span>' +
      (opPl ? esc(opName()) + ' drills ' + planeName(opPl) + ', some holes to add lie on ' +
        pk.filter(function(k){ return k !== opPl; }).map(planeName).join(', ')
      : 'The holes to add lie on ' + pk.length + ' planes: ' + pk.map(planeName).join(', ')) + ' — one drilling operation drills along one axis</span><button class="hl-warn-b" id="hlOnePl">Keep ' + planeName(keepPl) + ' only</button>';
  }
  function recOpen(){
    if(isOpen(ed)) edClose();
    MODEL.forEach(function(o){ checked[o.id] = true; });
    selRow = null;
    // the plane to start on: the operation's own holes', else the model's most common one
    var mine = holes()[0];
    F.plane = mine ? nKey(mine.n || [0, 0, 1]) : planes(false)[0].k;
    // thread milling looks for threaded holes; any other operation does not filter by the thread
    F.thread = tm() ? '+' : '';
    rec.classList.toggle('no-thr', !tm());
    recBuild(); rec.classList.add('open'); recSync(); recFit(); btnSync();
  }
  function recClose(){ rec.classList.remove('open'); tipHide(); MENU.close(); btnSync(); }
  /* ---------- resized as the Thread library window: the edges and corners, only the resize cursors (.thr-g-*);
     n / s — the list's rows (10 by default, 4 at least), e / w — the width (640 by default, 600 at least: the
     Find block's room); a double-click on an edge returns its default. Kept in localStorage (ency.hlRecW,
     ency.hlRecRows); never past the view (8px); a short view takes rows off while it is short ---------- */
  var HR = 25, HN_DEF = 10, HN_MIN = 4, HW_MIN = 600, HW_DEF = 640;
  function hload(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(x){ return null; } }
  function hkeep(k, v){ try { if(v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch(x){} }
  function clamp(x, a, b){ return Math.max(a, Math.min(b, x)); }
  var rsz = {w:Math.max(HW_MIN, +hload('ency.hlRecW') || HW_DEF), n:Math.max(HN_MIN, +hload('ency.hlRecRows') || HN_DEF)};
  function recFit(){
    var v = vp.getBoundingClientRect();
    rec.style.width = clamp(rsz.w, HW_MIN, v.width - 16) + 'px';
    rec.style.setProperty('--hl-list-h', (rsz.n * HR - 1) + 'px');
    var over = rec.offsetHeight - (v.height - 16);
    if(over > 0) rec.style.setProperty('--hl-list-h', (Math.max(HN_MIN, rsz.n - Math.ceil(over / HR)) * HR - 1) + 'px');
    var x = rec.offsetLeft, y = rec.offsetTop;
    rec.style.left = clamp(x, 8, Math.max(8, v.width - rec.offsetWidth - 8)) + 'px';
    rec.style.top = clamp(y, 8, Math.max(8, v.height - rec.offsetHeight - 8)) + 'px';
  }
  var RCUR = {n:'ns', s:'ns', e:'ew', w:'ew', nw:'nwse', se:'nwse', ne:'nesw', sw:'nesw'};
  Object.keys(RCUR).forEach(function(d){
    var g = document.createElement('div'); g.className = 'thr-g thr-g-' + d; rec.appendChild(g);
    g.addEventListener('pointerdown', function(e){
      if(e.button !== 0) return;
      e.preventDefault(); e.stopPropagation(); tipHide();
      var v = vp.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      var l0 = rec.offsetLeft, t0 = rec.offsetTop, w0 = rec.offsetWidth, h0 = rec.offsetHeight;
      var list = rec.querySelector('#hlList'), n0 = Math.round((list.offsetHeight + 1) / HR);
      var up = Math.max(0, Math.floor((t0 - 8) / HR)), down = Math.max(0, Math.floor((v.height - 8 - t0 - h0) / HR));
      document.body.classList.add('thr-rs', 'thr-rs-' + RCUR[d]);
      function mv(ev){
        var dx = ev.clientX - x0, dy = ev.clientY - y0, x = l0, y = t0, w = w0, n = n0;
        if(/e/.test(d)) w = clamp(w0 + dx, HW_MIN, v.width - 8 - l0);
        if(/w/.test(d)){ w = clamp(w0 - dx, HW_MIN, l0 + w0 - 8); x = l0 + w0 - w; }
        if(/s/.test(d)) n = clamp(n0 + Math.round(dy / HR), HN_MIN, n0 + down);
        if(/n/.test(d)){ n = clamp(n0 - Math.round(dy / HR), HN_MIN, n0 + up); y = t0 - (n - n0) * HR; }
        rsz = {w:w, n:n};
        rec.style.width = w + 'px'; rec.style.setProperty('--hl-list-h', (n * HR - 1) + 'px');
        rec.style.left = x + 'px'; rec.style.top = y + 'px';
      }
      function end(){
        removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
        document.body.classList.remove('thr-rs', 'thr-rs-' + RCUR[d]);
        hkeep('ency.hlRecW', rsz.w); hkeep('ency.hlRecRows', rsz.n);
      }
      addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
    g.addEventListener('dblclick', function(e){
      e.stopPropagation();
      if(/[ns]/.test(d)){ rsz.n = HN_DEF; hkeep('ency.hlRecRows', null); }
      if(/[ew]/.test(d)){ rsz.w = HW_DEF; hkeep('ency.hlRecW', null); }
      recFit();
    });
    g.addEventListener('click', function(e){ e.stopPropagation(); });
  });
  addEventListener('resize', function(){ if(isOpen(rec)) recFit(); });
  function threadMenu(anchor){
    if(anchor.classList.contains('dd-open')){ MENU.close(); return; }
    var names = {}, list = [];
    MODEL.forEach(function(o){ if(meets(o, 'thread') && o.thread){ if(!names[o.thread]){ names[o.thread] = 0; list.push(o.thread); } names[o.thread]++; } });
    function c(f){ return String(MODEL.filter(function(o){ return meets(o, 'thread') && f(o); }).length); }
    function it(v, label, kbd){ return {label:label, kbd:kbd, cur:F.thread === v, onPick:function(){ F.thread = v; recSync(); }}; }
    var items = [it('', 'Any', c(function(){ return true; })), it('+', 'With thread', c(function(o){ return !!o.thread; })),
      it('-', 'Without thread', c(function(o){ return !o.thread; }))];
    if(list.length){ items.push({sep:true}); list.sort().forEach(function(t){ items.push(it(t, t, String(names[t]))); }); }
    MENU.show(anchor.getBoundingClientRect(), items, anchor, Math.max(160, anchor.offsetWidth));
  }
  // Plane: Any, then the planes the holes start on, with how many the other criteria let through
  function planeMenu(anchor){
    if(anchor.classList.contains('dd-open')){ MENU.close(); return; }
    var all = planes(true), sum = all.reduce(function(s, p){ return s + p.n; }, 0);
    var items = [{label:'Any', kbd:String(sum), cur:!F.plane, onPick:function(){ F.plane = ''; recSync(); }}, {sep:true}];
    all.forEach(function(p){
      items.push({label:planeName(p.k) + '   normal ' + normTxt(p.k), kbd:String(p.n), cur:F.plane === p.k, onPick:function(){ F.plane = p.k; recSync(); }});
    });
    MENU.show(anchor.getBoundingClientRect(), items, anchor, Math.max(180, anchor.offsetWidth));
  }
  function groupOf(k){ return MODEL.filter(function(o){ return meets(o) && !inOp(o) && sizeKey(o) === k; }); }
  rec.addEventListener('click', function(e){
    if(e.target.closest('[data-x]')){ recClose(); return; }
    var t = e.target.closest('.hl-type');
    if(t){ F.types[t.dataset.type] = !F.types[t.dataset.type]; recSync(); return; }
    var dd = e.target.closest('#hlThr');
    if(dd){ e.stopPropagation(); threadMenu(dd); return; }
    var pd = e.target.closest('#hlPl');
    if(pd){ e.stopPropagation(); planeMenu(pd); return; }
    if(e.target.closest('#hlOnePl')){ F.plane = keepPl; recSync(); return; }
    if(e.target.closest('#hlGroup')){ F.group = !F.group; recSync(); return; }
    if(e.target.closest('#hlAddRec')){ recAdd(); return; }
    var all = e.target.closest('[data-all]');
    if(all){
      var sh = MODEL.filter(function(o){ return meets(o) && !inOp(o); }), on = !sh.every(function(o){ return checked[o.id]; });
      sh.forEach(function(o){ checked[o.id] = on; }); recSync(); return;
    }
    var row = e.target.closest('.hl-row'); if(!row) return;
    var g = row.dataset.g;
    if(e.target.closest('.hl-ck:not(.hl-had)')){
      var a = g != null ? groupOf(g) : [MODEL[+row.dataset.id]], v = !a.every(function(o){ return checked[o.id]; });
      a.forEach(function(o){ checked[o.id] = v; }); recSync(); return;
    }
    if(g != null && e.target.closest('.hl-chev')){ folded[g] = !folded[g]; recSync(); return; }
    // a row: lit here, and in ENCY the view shows its holes on the model (a group — all of them); a pick on the
    // model lights its row — the prototype's view is a stand-in
    selRow = g != null ? 'g' + g : +row.dataset.id; recSync();
  });
  rec.addEventListener('dblclick', function(e){
    var row = e.target.closest('.hl-grp'); if(row && !e.target.closest('.hl-ck')){ folded[row.dataset.g] = !folded[row.dataset.g]; recSync(); }
  });
  // the numbers: applied while typing (a value that is not a number waits — the red ring; from above to — too)
  rec.addEventListener('input', function(e){
    var i = e.target.closest('.hl-in'); if(!i) return;
    var k = i.dataset.f, v = num(i.value), empty = !i.value.trim();
    var bad = !empty && (v == null || (k === 'tol' && v < 0) || v < 0);
    i.classList.toggle('bad', bad);
    if(bad) return;
    F[k] = empty ? (k === 'tol' ? 0 : null) : v;
    var lo = rec.querySelector('[data-f="dmin"]'), hi = rec.querySelector('[data-f="dmax"]');
    var cross = F.dmin != null && F.dmax != null && F.dmin > F.dmax;
    lo.classList.toggle('bad', cross); hi.classList.toggle('bad', cross);
    if(cross) return;
    recSync();
  });
  // the sections: a column head's or a Find label's hover
  rec.addEventListener('mouseover', function(e){
    var c = e.target.closest('[data-pic]');
    if(c) tipShow(c, c.dataset.pic, 'below'); else tipHide();
  });
  rec.addEventListener('mouseleave', tipHide);
  // Add: the checked holes the criteria show and the operation has not got; the Hole tab says what came in
  function recAdd(){
    var a = holes(), n = 0, skip = 0;
    MODEL.forEach(function(o){
      if(!checked[o.id] || !meets(o)) return;
      if(inOp(o)){ skip++; return; }
      have[posKey(o)] = 1; n++;
      a.push({x:o.x, y:o.y, z:o.z, d:o.d, h:o.h, zmax:o.zmax, zmin:o.zmin, thread:o.thread, n:o.n.slice(), type:o.type, tip:'Off', inv:false, src:'model', fresh:true,
        th:tm() && o.thread ? thFrom(o.thread, o.d) : null});
    });
    recClose();
    added = 'Added ' + n + (n === 1 ? ' hole' : ' holes') + (skip ? ' · ' + skip + ' already here' : '');
    render();
    flash();
  }

  /* =====================================================================================
     Hole (creation / editing) — the new inspector's rows
     ===================================================================================== */
  var ed = makeWin('hlEd', 'hl-ed', 'New hole'), eb = ed.querySelector('.hl-body');
  var E = null, editI = -1, centerOpen = true;   // the hole being made / edited (a copy), its index (−1: new)
  // threads that fit the diameter: ISO metric whose minor diameter or tap drill is within 0.1 mm of D
  function threadsFor(d){
    var L = isoLib();
    if(!L || d == null) return [];
    return L.rows.map(function(r){ return {name:r[0], off:Math.min(Math.abs(r[2] - d), r[4] != null ? Math.abs(r[4] - d) : 9)}; })
      .filter(function(x){ return x.off <= 0.1; }).sort(function(a, b){ return a.off - b.off; }).slice(0, 8);
  }
  // a row: k — the section's key for the hint picture, ind — 0 head, 1 under Hole / Thread, 2 under Center; fold — a head's chevron
  function row(k, label, ctl, ind, fold, bold){
    return '<div class="irow hl-r' + (fold === false ? ' collapsed' : '') + '" data-pic="' + k + '"><div class="ilbl"><div class="itl' + (ind === 1 ? ' i1' : ind === 2 ? ' i2' : '') + '">' +
      (fold != null ? '<img class="shev exp" data-fold="' + k + '" src="' + A['shev-open'] + '" alt="">' : '<i class="shev"></i>') +
      '<span class="rlabel"><span' + (bold ? ' class="hl-b"' : '') + '>' + label + '</span></span></div></div><div class="ictl' + (/tgl/.test(ctl) ? ' between' : '') + '">' + ctl + '</div></div>';
  }
  function fld(k, v, unit, ro){ return '<span class="input hl-iv' + (ro ? ' ro' : '') + '"><input data-e="' + k + '" value="' + (v == null ? '' : nS(v)) + '"' + (ro ? ' readonly tabindex="-1"' : '') + ' spellcheck="false" autocomplete="off">' + (unit ? '<i>' + unit + '</i>' : '') + '</span>'; }
  function dd(k, v){ return '<button class="dropdown hl-edd" data-e="' + k + '"><span class="v">' + esc(v) + '</span><img class="i16" src="' + A.ddchev + '" alt=""></button>'; }
  function tgl(k, on){ return '<img class="tgl' + (on ? ' on' : '') + '" data-e="' + k + '" src="' + A[on ? 'tgl-on' : 'tgl-off'] + '" alt="">'; }
  var holeOpen = true, thrOpen = true;
  function thHead(t){ return t.src === 'library' && t.name ? t.name + ' from library' : 'Custom'; }
  // the rows as ENCY's Hole editing: the Hole section (its source — from the CAD model or made by hand), then — for
  // thread milling only — the Thread section; any other operation has no thread rows at all
  function edBuild(){
    ed.querySelector('.arw-title').textContent = editI < 0 ? 'New hole' : 'Hole editing';
    var t = E.th, h = '<div class="hl-rows">' +
      row('Hole', 'Hole', dd('src', E.src === 'model' ? 'from CAD model' : 'Manually'), 0, holeOpen, true);
    if(holeOpen){
      h += row('Center', 'Center', '<span class="roval hl-cv">(' + [E.x, E.y, E.z].map(nS).join('; ') + ')</span>', 1, centerOpen) +
        (centerOpen ? row('Xc', 'X', fld('x', E.x, 'mm'), 2) + row('Yc', 'Y', fld('y', E.y, 'mm'), 2) + row('Zc', 'Z', fld('z', E.z, 'mm'), 2) : '') +
        row('D', 'Diameter', fld('d', E.d, 'mm'), 1) +
        row('Zmax', 'Z max', fld('zmax', E.zmax, 'mm'), 1) +
        row('Zmin', 'Z min', fld('zmin', E.zmin, 'mm'), 1) +
        row('H', 'H', fld('h', E.h, 'mm'), 1) +
        row('Tip', 'Drill tip compensation', dd('tip', E.tip), 1) +
        row('Normal', 'Inverse normal', tgl('inv', E.inv), 1);
    }
    if(tm() && t){
      h += '<div class="line arw-div"></div>' + row('Thread', 'Thread', dd('thr', thHead(t)), 0, thrOpen, true);
      if(thrOpen) h +=
        row('Thread', 'Thread library', dd('lib', t.lib || '—'), 1) +
        row('Thread', 'Thread type', dd('type', t.type), 1) +
        row('Thread', 'Thread step', fld('p', t.p, 'mm'), 1) +
        row('Thread', 'Start count', fld('starts', t.starts, '', true), 1) +
        row('D', 'Minor diameter', fld('d1', E.d, 'mm', true), 1) +
        row('Thread', 'Major diameter', fld('dmaj', t.dmaj, 'mm'), 1) +
        row('Thread', 'Thread direction', dd('dir', t.dir), 1) +
        row('Thread', 'Taper', tgl('taper', t.taper), 1);
    }
    eb.innerHTML = h + '</div>' +
      '<div class="hl-foot">' + (editI >= 0 ? btn('hl-del', 'Delete', ' id="hlDel"') : '') + '<span class="hl-note"></span>' +
        btn('', 'Cancel', ' data-x') + btn('thr-ok', editI < 0 ? 'Add' : 'Ok', ' id="hlOk"') + '</div>';
  }
  function edOpen(i){
    if(isOpen(rec)) recClose();
    editI = i;
    var a = holes();
    E = i >= 0 ? JSON.parse(JSON.stringify(a[i])) : {x:0, y:0, z:0, d:10.106, h:20, zmax:20, zmin:0, thread:'', n:[0, 0, 1], type:'blind', tip:'Off', inv:false, src:'manual'};
    if(!E.src) E.src = i >= 0 ? 'model' : 'manual';
    // thread milling: the hole has its thread — the one recognized, else the library thread that fits its diameter
    if(tm() && !E.th){ var f = threadsFor(E.d)[0]; E.th = thFrom(E.thread || (f ? f.name : ''), E.d); E.thread = E.th.name || 'Custom'; }
    edBuild(); ed.classList.add('open'); btnSync();
    var fi = ed.querySelector('input[data-e="' + (i >= 0 ? 'd' : 'x') + '"]'); if(fi){ fi.focus(); fi.select(); }
  }
  function edClose(){ ed.classList.remove('open'); tipHide(); MENU.close(); E = null; btnSync(); }
  function edOk(){
    if(ed.querySelector('.hl-iv.bad')) return;
    var a = holes();
    E.fresh = true;
    if(editI >= 0) a[editI] = E; else a.push(E);
    edClose(); render(); flash();
  }
  // a value of the thread typed in: the thread is the user's own from then on (the head reads Custom)
  function custom(){ var t = E.th; t.src = 'custom'; t.name = ''; E.thread = 'Custom'; var v = ed.querySelector('.hl-edd[data-e="thr"] .v'); if(v) v.textContent = thHead(t); }
  function pickThread(name){ E.th = thFrom(name, E.d); E.thread = E.th.name || 'Custom'; edBuild(); }
  ed.addEventListener('click', function(e){
    if(e.target.closest('[data-x]')){ edClose(); return; }
    if(e.target.closest('#hlOk')){ edOk(); return; }
    if(e.target.closest('#hlDel')){ holes().splice(editI, 1); edClose(); render(); return; }
    var fo = e.target.closest('.shev[data-fold]');
    if(fo){
      var fk = fo.dataset.fold;
      if(fk === 'Center') centerOpen = !centerOpen; else if(fk === 'Hole') holeOpen = !holeOpen; else thrOpen = !thrOpen;
      edBuild(); return;
    }
    var t = e.target.closest('.tgl[data-e]');
    if(t){
      var on;
      if(t.dataset.e === 'inv') on = E.inv = !E.inv; else { on = E.th.taper = !E.th.taper; custom(); }
      t.classList.toggle('on', on); t.src = A[on ? 'tgl-on' : 'tgl-off']; return;
    }
    var d = e.target.closest('.hl-edd');
    if(d){
      e.stopPropagation();
      if(d.classList.contains('dd-open')){ MENU.close(); return; }
      var k = d.dataset.e, items, th = E.th;
      function set(v, fn){ return {label:v, cur:d.querySelector('.v').textContent === v, onPick:function(){ fn(v); d.querySelector('.v').textContent = v; }}; }
      if(k === 'tip') items = ['Off', 'On'].map(function(v){ return set(v, function(){ E.tip = v; }); });
      else if(k === 'src') items = [set('from CAD model', function(){ E.src = 'model'; }), set('Manually', function(){ E.src = 'manual'; })];
      else if(k === 'type') items = ['ID', 'OD'].map(function(v){ return set(v, function(){ th.type = v; }); });
      else if(k === 'dir') items = ['Right', 'Left'].map(function(v){ return set(v, function(){ th.dir = v; custom(); }); });
      else if(k === 'lib') items = [{label:th.lib || 'ISO metric screw thread', cur:true, title:'The library the thread is taken from (the Thread library window picks from it)'}];
      else {   // the thread: the library's that fit the hole's diameter, or the user's own
        var fit = threadsFor(E.d);
        items = fit.length ? [{head:'Fit Ø ' + nS(E.d) + ' mm'}] : [{label:'No ISO thread for Ø ' + nS(E.d) + ' mm', dis:true}];
        fit.forEach(function(x){ items.push({label:x.name + ' from library', cur:th.src === 'library' && th.name === x.name, onPick:function(){ pickThread(x.name); }}); });
        items.push({sep:true}, {label:'Custom', cur:th.src !== 'library', title:'Your own step and diameters', onPick:function(){ custom(); }});
      }
      MENU.show(d.getBoundingClientRect(), items, d, d.offsetWidth);
      return;
    }
    var r = e.target.closest('.hl-r');
    if(r){ ed.querySelectorAll('.hl-r').forEach(function(x){ x.classList.toggle('sel', x === r); }); var i = r.querySelector('input:not([readonly])'); if(i && e.target.tagName !== 'INPUT') i.focus(); }
  });
  // typing: H = Z max − Z min — Z max or Z min changes H, H moves Z min; the centre's line follows X Y Z; the minor
  // diameter is the hole's; a thread value typed in makes the thread Custom
  ed.addEventListener('input', function(e){
    var i = e.target.closest('input[data-e]'); if(!i || i.readOnly) return;
    var k = i.dataset.e, v = num(i.value), bad = v == null || ((k === 'd' || k === 'p' || k === 'dmaj') && v <= 0) || (k === 'h' && v < 0);
    i.parentNode.classList.toggle('bad', bad);
    if(bad) return;
    function set(key, val){ var f = ed.querySelector('input[data-e="' + key + '"]'); if(f && f !== i){ f.value = nS(val); f.parentNode.classList.remove('bad'); } }
    if(k === 'p' || k === 'dmaj'){ E.th[k] = v; custom(); return; }
    E[k] = v;
    if(k === 'zmax' || k === 'zmin'){ E.h = Math.round((E.zmax - E.zmin) * 1000) / 1000; set('h', E.h); }
    if(k === 'h'){ E.zmin = Math.round((E.zmax - E.h) * 1000) / 1000; set('zmin', E.zmin); }
    if(/^[xyz]$/.test(k)) ed.querySelector('.hl-cv').textContent = '(' + [E.x, E.y, E.z].map(nS).join('; ') + ')';
    if(k === 'd' && E.th){
      E.th.d1 = v; set('d1', v);
      // a library thread that no longer fits the diameter: the thread becomes the user's own
      if(E.th.src === 'library' && !threadsFor(v).some(function(x){ return x.name === E.th.name.replace(/-LH$/i, ''); })) custom();
    }
  });
  ed.addEventListener('focusin', function(e){
    var r = e.target.closest('.hl-r'); if(r) ed.querySelectorAll('.hl-r').forEach(function(x){ x.classList.toggle('sel', x === r); });
  });
  ed.addEventListener('keydown', function(e){ if(e.key === 'Enter' && e.target.tagName === 'INPUT'){ e.preventDefault(); edOk(); } });
  ed.addEventListener('mouseover', function(e){
    var r = e.target.closest('.hl-r[data-pic]');
    if(r) tipShow(r, r.dataset.pic, 'right'); else tipHide();
  });
  ed.addEventListener('mouseleave', tipHide);

  /* =====================================================================================
     The Hole tab: the operation's holes, grouped by size
     ===================================================================================== */
  var gFold = {}, hSel = -1, added = '';   // added: what the last Add brought (the list's first line says it once)
  function btnSync(){
    var r = INSP.titleCtl.querySelector('[data-hl="rec"]'), p = INSP.titleCtl.querySelector('[data-hl="add"]');
    if(r) r.classList.toggle('on', isOpen(rec));
    if(p) p.classList.toggle('on', isOpen(ed) && editI < 0);
  }
  function render(){
    var ir = INSP.irows;
    INSP.titleCtl.innerHTML =
      '<button class="tact ticn" data-hl="rec" title="Recognize holes on the model">' + RECOG + '</button>' +
      '<button class="tact ticn" data-hl="add" title="Add a hole">' + PLUS + '</button>';
    btnSync();
    var a = holes(), by = {}, order = [];
    a.forEach(function(o, i){ var k = sizeKey(o); if(!by[k]){ by[k] = []; order.push(k); } by[k].push(i); });
    var h = '';
    if(!a.length) h = '<div class="hl-empty">No holes yet.<br><b>Recognize</b> finds them on the model, <b>+</b> adds one by its centre.</div>';
    else {
      // the first line: how many, of how many sizes; what the last Add brought (once); several planes — amber
      var pl = {}; a.forEach(function(o){ pl[(o.n || [0, 0, 1]).join(',')] = 1; });
      var np = Object.keys(pl).length;
      h += '<div class="hl-sum">' + (added ? '<span class="hl-added">' + added + '</span> · ' : '') +
        a.length + (a.length === 1 ? ' hole' : ' holes') + ' · ' + order.length + (order.length === 1 ? ' size' : ' sizes') +
        (np > 1 ? ' · <span class="hl-warnt" title="One drilling operation drills along one axis — move the holes of the other planes to their own operation">' + np + ' planes</span>' : '') + '</div>';
      added = '';
      order.forEach(function(k){
        var ii = by[k], o = a[ii[0]], f = gFold[k];
        h += '<div class="irow hl-tg' + (f ? ' collapsed' : '') + '" data-g="' + esc(k) + '"><div class="ilbl"><div class="itl">' +
          '<img class="shev exp" src="' + A['shev-open'] + '" alt=""><span class="rlabel"><span>Ø ' + nS(o.d) + ' × ' + nS(o.h) + '</span></span>' +
          (tm() && o.thread ? '<span class="hl-tchip">' + esc(o.thread) + '</span>' : '') + '<span class="hl-pln">' + planeTxt(o.n || [0, 0, 1]) + '</span></div></div>' +
          '<span class="hl-cnt">' + ii.length + '</span></div>';
        if(!f) ii.forEach(function(i){
          var p = a[i];
          h += '<div class="irow hl-th' + (i === hSel ? ' sel' : '') + (p.fresh ? ' fresh' : '') + '" data-i="' + i + '"><div class="ilbl"><div class="itl i1"><i class="shev"></i>' +
            '<span class="rlabel"><span class="hl-xyzv">' + [p.x, p.y, p.z].map(n3).join('<i>;</i> ') + '</span></span></div></div></div>';
        });
      });
    }
    ir.innerHTML = h;
  }
  function flash(){
    INSP.irows.querySelectorAll('.hl-th.fresh').forEach(function(r){ r.classList.add('nt-flash'); });
    holes().forEach(function(o){ delete o.fresh; });
    var f = INSP.irows.querySelector('.hl-th.nt-flash'); if(f) f.scrollIntoView({block:'nearest'});
  }
  // (capture: before app.js takes the rows for parameter rows)
  INSP.titleCtl.addEventListener('click', function(e){
    var b = e.target.closest('[data-hl]'); if(!b) return;
    e.stopPropagation();
    if(b.dataset.hl === 'rec'){ if(isOpen(rec)) recClose(); else recOpen(); }
    else { if(isOpen(ed) && editI < 0) edClose(); else edOpen(-1); }
  }, true);
  INSP.irows.addEventListener('click', function(e){
    if(!on) return;
    var g = e.target.closest('.hl-tg');
    if(g){ e.stopPropagation(); gFold[g.dataset.g] = !gFold[g.dataset.g]; render(); return; }
    var r = e.target.closest('.hl-th');
    if(r){ e.stopPropagation(); hSel = +r.dataset.i; INSP.irows.querySelectorAll('.hl-th').forEach(function(x){ x.classList.toggle('sel', x === r); }); if(isOpen(ed) && editI >= 0) edOpen(hSel); }
  }, true);
  INSP.irows.addEventListener('dblclick', function(e){
    if(!on) return;
    var r = e.target.closest('.hl-th'); if(r){ hSel = +r.dataset.i; edOpen(hSel); }
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){
      if(MENU && document.querySelector('.dd-menu')) return;
      if(isOpen(ed)){ edClose(); e.stopPropagation(); return; }
      if(isOpen(rec)){ recClose(); e.stopPropagation(); return; }
    }
    if(!on || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    if((e.key === 'Delete' || e.key === 'Backspace') && hSel >= 0 && hSel < holes().length && !isOpen(ed)){
      e.preventDefault(); holes().splice(hSel, 1); hSel = -1; render();
    }
    if(e.key === 'F2' && hSel >= 0){ e.preventDefault(); edOpen(hSel); }
  }, true);
  // a click outside the windows leaves them open (they are the work); the menus close
  document.addEventListener('click', function(e){ if(!e.target.closest('.hl-win') && !e.target.closest('.dd-menu')) tipHide(); });

  /* app.js: the Hole tab renders here; leaving it (another tab, another operation, Simulation) closes the windows */
  var on = false;
  window.ENCY_HOLES = {
    render:function(row){
      var was = cur; cur = row || null; on = true;
      if(was !== cur){ hSel = -1; if(isOpen(rec)) recClose(); if(isOpen(ed)) edClose(); }
      render();
    },
    rendered:function(isHole){ if(isHole) return; on = false; if(isOpen(rec)) recClose(); if(isOpen(ed)) edClose(); }
  };
  // ?holes=recognize | new (&hop=thread — of Thread milling) — opens the Hole tab of the Drilling operation with that window (for review links)
  var q = /[?&]holes=(recognize|new)/.exec(location.search);
  if(q) setTimeout(function(){
    var r = tree.querySelector('.trow[data-type="operation"]'), all = tree.querySelectorAll('.trow[data-type="operation"]');
    for(var i = 0; i < all.length; i++){ var n = all[i].querySelector('.rlabel span'); if(n && (/[?&]hop=thread/.test(location.search) ? /thread mill/i : /drill/i).test(n.textContent)){ r = all[i]; break; } }
    if(!r) return;
    r.click();
    setTimeout(function(){
      var t = document.querySelector('#railTabs .rbtn[data-tab="Hole"]'); if(t) t.click();
      setTimeout(function(){ if(q[1] === 'recognize') recOpen(); else edOpen(-1); }, 50);
    }, 50);
  }, 300);
})();
