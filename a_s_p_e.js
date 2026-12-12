// ==UserScript==
// @name         AtCoder Standings Perf Estimator
// @namespace    https://atcoder.jp/
// @version      1.0.0
// @description  順位表に推定パフォーマンス列と「n完(inf:00=最下位)」の表を追加する
// @match        https://atcoder.jp/contests/*/standings
// @match        https://atcoder.jp/contests/*/standings?*
// @exclude      https://atcoder.jp/contests/*/standings/virtual*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  // ===== CORE_START (DOM非依存の計算部分) =====
  const OFF = 3000, LEN = 9000, LO = -2500, HI = 5000;
  const toInt = r => (r >= 400 ? r : 400 - 400 * Math.log(400 / r));
  const fk = k => (k <= 0 ? 0 : (Math.sqrt(1 - Math.pow(0.81, k)) / (1 - Math.pow(0.9, k)) - 1) / (Math.sqrt(19) - 1) * 1200);

  function buildGrid(rs) {
    const h = new Float64Array(LEN);
    rs.forEach(r => { h[Math.max(0, Math.min(LEN - 1, Math.round(r) + OFF))]++; });
    const bk = [];
    h.forEach((c, k) => { if (c) bk.push([k - OFF, c]); });
    const g = new Float64Array(HI - LO + 1);
    for (let p = LO; p <= HI; p++) {
      let s = 0;
      for (const [R, c] of bk) s += c / (1 + Math.pow(6, (p - R) / 400));
      g[p - LO] = s;
    }
    return g;
  }
  function perfFromGrid(g, rank) {
    const t = rank - 0.5;
    let a = 0, b = g.length - 1;
    if (t >= g[0]) return LO;
    if (t <= g[b]) return HI;
    while (b - a > 1) { const m = (a + b) >> 1; if (g[m] > t) a = m; else b = m; }
    return Math.round(LO + a + (g[a] - t) / (g[a] - g[b]));
  }

  // d: standings JSON, o: {nb, ro}
  function compute(d, o) {
    const S = (d.StandingsData || []).slice().sort((a, b) => a.Rank - b.Rank);
    const tasks = (d.TaskInfo || []).length || 7;
    const fixed = !!d.Fixed;
    const anyRated = S.some(x => x.IsRated);
    const inPool = x => !o.ro || !anyRated || x.IsRated;
    const rat = x => {
      let r = x.OldRating > 0 ? x.OldRating : (!fixed && x.Rating > 0 ? x.Rating : 0);
      if (r <= 0) return inPool(x) ? o.nb : NaN;
      const k = fixed ? x.Competitions - (x.IsRated ? 1 : 0) : x.Competitions;
      return toInt(r) + fk(k);
    };
    const rs = S.filter(inPool).map(rat).filter(Number.isFinite);
    const grid = buildGrid(rs);
    const key = x => x.TotalResult.Score + '_' + x.TotalResult.Elapsed;
    const byName = new Map();
    let i = 0, before = 0;
    while (i < S.length) {
      let j = i;
      const k = key(S[i]);
      while (j + 1 < S.length && key(S[j + 1]) === k) j++;
      let tied = 0;
      for (let x = i; x <= j; x++) if (inPool(S[x])) tied++;
      for (let x = i; x <= j; x++) {
        const m = inPool(S[x]) ? tied : tied + 1;
        S[x]._avg = before + (m + 1) / 2;
        byName.set(S[x].UserScreenName, { perf: perfFromGrid(grid, S[x]._avg), rated: inPool(S[x]) && (!anyRated || S[x].IsRated) });
      }
      before += tied;
      i = j + 1;
    }
    // n完(時間 inf:00 = そのAC数の最下位)
    const cnt = Array(tasks + 2).fill(0), last = {};
    S.forEach(x => {
      if (!inPool(x)) return;
      const a = Math.min(x.TotalResult.Accepted, tasks);
      cnt[a]++; last[a] = x;
    });
    const ge = n => { let t = 0; for (let a = n; a <= tasks; a++) t += cnt[a]; return t; };
    const rows = [];
    for (let n = tasks; n >= 0; n--) {
      const r = cnt[n] > 0 ? ge(n) : ge(n + 1) + 1;
      rows.push({ n, count: cnt[n], rank: r, perf: perfFromGrid(grid, r), who: last[n] ? last[n].UserScreenName : null });
    }
    // 自分が未解決の問題を簡単な順(得点の小さい順)に1,2問解いた場合
    const info = d.TaskInfo || [];
    const tscore = {};
    S.forEach(x => {
      const tr = x.TaskResults || {};
      for (const t in tr) if (tr[t].Status === 1 && tscore[t] == null) tscore[t] = tr[t].Score;
    });
    const hypo = (name, Tns) => {
      const me = S.find(x => x.UserScreenName === name);
      if (!me) return null;
      const tr = me.TaskResults || {};
      const solved = t => tr[t] && tr[t].Status === 1;
      let maxAc = 0;
      for (const t in tr) if (tr[t].Status === 1) maxAc = Math.max(maxAc, tr[t].Elapsed);
      const cand = info.map((o, i) => ({ t: o.TaskScreenName, a: o.Assignment, i, sc: tscore[o.TaskScreenName] }))
        .filter(o => !solved(o.t) && o.sc != null).sort((a, b) => a.sc - b.sc || a.i - b.i);
      const rankOf = (score, el) => {
        let b = 0, tie = 0;
        for (const x of S) {
          if (x === me || !inPool(x)) continue;
          const q = x.TotalResult;
          if (q.Score > score || (q.Score === score && q.Elapsed < el)) b++;
          else if (q.Score === score && q.Elapsed === el) tie++;
        }
        return b + (tie + 2) / 2;
      };
      const pen = me.TotalResult.Penalty || 0;
      const out = [{ label: '現在', score: me.TotalResult.Score, rank: me._avg, perf: byName.get(name).perf }];
      let sc = me.TotalResult.Score;
      const added = [];
      for (let k = 0; k < 2 && k < cand.length; k++) {
        added.push(cand[k].a);
        sc += cand[k].sc;
        const r = rankOf(sc, Math.max(maxAc, Tns) + pen * 300e9);
        out.push({ label: '+' + added.join('+') + '(' + (k + 1) + '問)', score: sc, rank: r, perf: perfFromGrid(grid, r) });
      }
      return out;
    };
    return {
      byName, rows, poolSize: before, total: S.length, fixed, hypo,
      perfAtRank: place => {
        const pr = S.filter(x => inPool(x) && x.Rank < place).length + 1;
        return perfFromGrid(grid, pr);
      },
    };
  }
  // ===== CORE_END =====

  if (typeof document === 'undefined') return;

  const contest = location.pathname.split('/')[2];
  const API = `/contests/${contest}/standings/json`;
  const LSKEY = 'ap-est-settings';
  let cfg = { nb: 950, ro: true };
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(LSKEY) || '{}')); } catch (e) {}
  let raw = null, R = null, timer = null;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function fetchData() {
    const msg = document.getElementById('ap-est-msg');
    if (msg) msg.textContent = '取得中…';
    try {
      const res = await fetch(API, { credentials: 'same-origin' });
      raw = await res.json();
      recalc();
      if (raw.Fixed && timer) { clearInterval(timer); timer = null; }
    } catch (e) {
      if (msg) msg.textContent = '取得に失敗: ' + e.message;
    }
  }
  function recalc() {
    if (!raw) return;
    R = compute(raw, cfg);
    renderPanel();
    apply();
  }

  // ----- パネル -----
  function ensurePanel() {
    let p = document.getElementById('ap-est-panel');
    if (p) return p;
    const host = document.getElementById('vue-standings');
    if (!host) return null;
    p = document.createElement('div');
    p.id = 'ap-est-panel';
    p.className = 'panel panel-default';
    p.innerHTML = `
      <div class="panel-heading" id="ap-est-head" style="cursor:pointer"><b>推定パフォーマンス / n完(inf:00)の表</b>
        <small id="ap-est-msg" style="margin-left:8px;color:#777"></small> <b id="ap-est-me" style="margin-left:10px"></b>
        <span class="glyphicon glyphicon-chevron-down pull-right"></span></div>
      <div class="panel-body" id="ap-est-body" style="display:none">
        <div class="form-inline" style="margin-bottom:8px">
          <label>初参加の仮レート <input type="number" id="ap-nb" class="form-control input-sm" style="width:80px"></label>
          <label style="margin-left:10px"><input type="checkbox" id="ap-ro"> Ratedのみで順位・対戦相手を数える</label>
          <button id="ap-refresh" class="btn btn-default btn-sm" style="margin-left:10px">再取得</button>
          <label style="margin-left:10px">順位 <input type="number" id="ap-rank" min="1" value="100" class="form-control input-sm" style="width:90px"></label>
          <span id="ap-rank-res"></span>
          <label style="margin-left:10px">想定提出時刻(分) <input type="number" id="ap-t" min="0" placeholder="自動" class="form-control input-sm" style="width:80px"></label>
        </div>
        <div id="ap-me" style="margin-bottom:8px"></div>
        <div class="table-responsive"><table class="table table-bordered table-condensed" id="ap-tbl" style="width:auto"></table></div>
        <small class="text-muted">最下位順位 = 「AC数がn以上の人数」。推定は対戦相手のレート(参加回数補正込み)から求めたもので、公式値とずれることがあります。</small>
      </div>`;
    host.parentNode.insertBefore(p, host);
    p.querySelector('#ap-est-head').onclick = () => {
      const b = p.querySelector('#ap-est-body');
      b.style.display = b.style.display === 'none' ? '' : 'none';
    };
    const nb = p.querySelector('#ap-nb'), ro = p.querySelector('#ap-ro');
    nb.value = cfg.nb; ro.checked = cfg.ro;
    const save = () => {
      cfg.nb = +nb.value || 950; cfg.ro = ro.checked;
      try { localStorage.setItem(LSKEY, JSON.stringify(cfg)); } catch (e) {}
      recalc();
    };
    nb.onchange = save; ro.onchange = save;
    p.querySelector('#ap-refresh').onclick = fetchData;
    p.querySelector('#ap-rank').oninput = rankCalc;
    p.querySelector('#ap-t').oninput = renderMe;
    return p;
  }
  function rankCalc() {
    const el = document.getElementById('ap-rank-res');
    if (!el || !R) return;
    const r = +document.getElementById('ap-rank').value;
    el.textContent = r > 0 ? '→ 推定 ' + R.perfAtRank(r) : '';
  }
  function myName() {
    if (window.userScreenName) return window.userScreenName;
    const a = document.querySelector('.navbar .dropdown-menu a[href^="/users/"]');
    return a ? a.getAttribute('href').split('/')[2] : null;
  }
  function autoT() { // 想定提出時刻(ns): 現在時刻(終了後は終了時刻)
    try {
      const st = +window.startTime, en = +window.endTime;
      return (Math.min(Date.now(), en) - st) * 1e6;
    } catch (e) { return 100 * 60e9; }
  }
  function renderMe() {
    const el = document.getElementById('ap-me');
    if (!el || !R) return;
    const name = myName();
    const tv = document.getElementById('ap-t').value;
    const T = tv !== '' ? +tv * 60e9 : autoT();
    const h = name ? R.hypo(name, T) : null;
    const hd = document.getElementById('ap-est-me');
    if (!h) { el.innerHTML = '<span class="text-muted">あなた(' + esc(name || '不明') + ')は順位表に見つかりません。</span>'; if (hd) hd.textContent = ''; return; }
    if (hd) hd.textContent = 'あなた: 推定perf ' + h[0].perf;
    let t = '<table class="table table-bordered table-condensed" style="width:auto"><tr><th>' + esc(name) + '</th><th>得点</th><th>順位(順位に数える人の中)</th><th>推定perf</th></tr>';
    h.forEach(r => { t += '<tr><td>' + esc(r.label) + '</td><td>' + r.score / 100 + '</td><td>' + (Number.isInteger(r.rank) ? r.rank : r.rank.toFixed(1)) + '</td><td><b>' + r.perf + '</b></td></tr>'; });
    el.innerHTML = t + '</table><small class="text-muted">未解決の問題を得点の小さい順に解く想定。提出時刻は上の欄(空欄=現在時刻、終了後は終了時刻)、ペナルティは現状のまま。</small>';
  }
  function renderPanel() {
    const p = ensurePanel();
    if (!p || !R) return;
    p.querySelector('#ap-est-msg').textContent =
      `${R.total}人 / 順位に数える人 ${R.poolSize}人 / ${R.fixed ? '確定' : '暫定(コンテスト中)'}`;
    let h = '<tr><th>n完</th><th>最下位の人</th><th>人数</th><th>最下位順位</th><th>推定perf</th></tr>';
    R.rows.forEach(r => {
      h += `<tr><td>${r.n}</td><td>${r.who ? esc(r.who) : '(該当者なし)'}</td><td>${r.count}</td><td>${r.rank}</td><td><b>${r.perf}</b></td></tr>`;
    });
    p.querySelector('#ap-tbl').innerHTML = h;
    rankCalc();
    renderMe();
  }

  // ----- 順位表への列挿入 -----
  let obs = null, busy = false;
  function apply() {
    const tbl = document.querySelector('#vue-standings table');
    if (!tbl || !R) return;
    busy = true;
    if (obs) obs.disconnect();
    try {
      const hr = tbl.querySelector('thead tr');
      if (hr && !hr.querySelector('.ap-est')) {
        const th = document.createElement('th');
        th.className = 'ap-est no-break';
        th.style.minWidth = '70px';
        th.textContent = '推定perf';
        hr.appendChild(th);
      }
      tbl.querySelectorAll('tbody tr').forEach(tr => {
        let td = tr.querySelector(':scope > td.ap-est');
        if (!td) { td = document.createElement('td'); td.className = 'ap-est standings-result'; tr.appendChild(td); }
        else if (td !== tr.lastElementChild) tr.appendChild(td);
        const a = tr.querySelector('a.username[href^="/users/"]') || tr.querySelector('td.standings-username a[href^="/users/"]');
        let txt = '', title = '', style = '';
        if (a && tr.querySelector('.standings-rank')) {
          const name = decodeURIComponent(a.getAttribute('href').split('/')[2].split('?')[0]);
          const v = R.byName.get(name);
          if (v) {
            txt = String(v.perf);
            if (!v.rated) { style = 'color:#999'; title = 'Rated対象外(参考値)'; txt += '*'; }
            if (v.perf > 2400) title = (title ? title + ' / ' : '') + '公式は上限2400で頭打ち';
          } else txt = '-';
        }
        if (td.textContent !== txt) td.textContent = txt;
        if (td.title !== title) td.title = title;
        if (td.getAttribute('style') !== style) td.setAttribute('style', style);
      });
    } finally {
      busy = false;
      if (obs) obs.observe(document.getElementById('vue-standings'), { childList: true, subtree: true });
    }
  }
  let deb = null;
  function startObserver() {
    const host = document.getElementById('vue-standings');
    obs = new MutationObserver(() => {
      if (busy) return;
      clearTimeout(deb);
      deb = setTimeout(apply, 60);
    });
    obs.observe(host, { childList: true, subtree: true });
  }

  function boot() {
    if (!document.getElementById('standings-tbody')) { setTimeout(boot, 300); return; }
    ensurePanel();
    startObserver();
    fetchData();
    timer = setInterval(() => { if (!document.hidden) fetchData(); }, 90 * 1000);
  }
  boot();
})();
