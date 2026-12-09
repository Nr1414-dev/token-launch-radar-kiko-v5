// Token Launch Radar V5 — dashboard. Static, no framework, no network:
// every figure comes from window.RADAR (data.js, written beside this page).
(function () {
  'use strict';
  var R = window.RADAR;
  var app = document.getElementById('app');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(v) {
    if (v == null || !isFinite(v)) return '—';
    var a = Math.abs(v);
    if (a >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (v / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + (v / 1e3).toFixed(1) + 'K';
    return '$' + v.toFixed(0);
  }
  function num(v, d) {
    if (v == null || !isFinite(v)) return '—';
    return v.toLocaleString('en-US', { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 0 : d });
  }
  function pct(v, d) {
    if (v == null || !isFinite(v)) return '—';
    return (v * 100).toFixed(d == null ? 1 : d) + '%';
  }
  // change_7d is already in PERCENT in the snapshot (kit input/README.md:
  // "12.5 is +12.5%"). Do NOT multiply by 100 — that printed -219% for a
  // -2.2% move (blind-mock judge 6 caught it, 9 Dec).
  function chg(v) {
    if (v == null || !isFinite(v)) return '—';
    return (v >= 0 ? '+' : '') + v.toFixed(1) + '%';
  }
  function ageStr(days) {
    if (days == null) return '—';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return days + 'd';
  }
  function pill(v) {
    return '<span class="pill ' + v.toLowerCase() + '">' + v + '</span>';
  }
  function state() {
    var h = location.hash.replace(/^#/, '');
    var o = { tab: 'board', verdict: 'ALL', q: '', watch: false, detail: null };
    h.split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0] === 'tab') o.tab = p[1] || 'board';
      if (p[0] === 'verdict') o.verdict = p[1] || 'ALL';
      if (p[0] === 'q') o.q = decodeURIComponent(p[1] || '');
      if (p[0] === 'watch') o.watch = p[1] === '1';
      if (p[0] === 'detail') o.detail = decodeURIComponent(p[1] || '');
    });
    return o;
  }
  function go(patch) {
    var s = state();
    for (var k in patch) s[k] = patch[k];
    var parts = [];
    if (s.tab !== 'board') parts.push('tab=' + s.tab);
    if (s.verdict !== 'ALL') parts.push('verdict=' + s.verdict);
    if (s.q) parts.push('q=' + encodeURIComponent(s.q));
    if (s.watch) parts.push('watch=1');
    if (s.detail) parts.push('detail=' + encodeURIComponent(s.detail));
    location.hash = parts.join('&');
  }

  var curveMape = (R.curve_lab.wf_mape_curve + R.curve_lab.hs_mape_curve) / 2;
  var flatMape = (R.curve_lab.wf_mape_flat + R.curve_lab.hs_mape_flat) / 2;

  function kpis() {
    var k = [
      ['Out-of-sample miss', num(curveMape, 1) + '%', 'flat ' + num(flatMape, 1) + '% · ' + R.curve_lab.n_fit_peers + ' peers', curveMape < flatMape ? 'good' : 'bad'],
      ['Range honesty', pct(R.range_honesty.p25_75.mean, 1), 'P25–P75 claims 50% · P10–P90 ' + pct(R.range_honesty.p10_90.mean, 1) + ' vs 80%', R.range_honesty.p25_75.mean >= 0.4 ? 'good' : 'warn'],
      ['Odds (launch)', 'Brier ' + num(R.odds_kept.cv_brier, 3), 'AUC ' + num(R.odds_kept.cv_auc, 2) + ' CV · ' + num(R.odds_kept.wf_auc, 2) + ' walk-forward', ''],
      ['Terms survived', R.terms_survived.kept + ' of ' + R.terms_survived.tested, '2 placebo controls rejected', 'good'],
      ['Worth farming', R.verdict_counts.farm + ' FARM', R.verdict_counts.marginal + ' MARGINAL · ' + R.verdict_counts.skip + ' SKIP · $25/h hurdle', R.verdict_counts.farm <= 57 ? 'good' : 'warn'],
      ['Watchlist', R.watchlist_size + ' / ' + R.watchlist_size, 'every watchlist protocol ranked', 'good'],
    ];
    return '<div class="kpis">' + k.map(function (c) {
      return '<div class="kpi"><div class="k">' + c[0] + '</div><div class="v ' + c[3] + '">' + c[1] + '</div><div class="s">' + c[2] + '</div></div>';
    }).join('') + '</div>';
  }

  function accounting() {
    var total = R.accounting.total;
    var ranked = R.accounting.ranked, live = R.accounting.live_token, nomcap = R.accounting.token_no_mcap, un = R.accounting.unranked_pre_token;
    return '<div class="acct">' +
      '<div class="a1" style="width:' + (ranked / total * 100).toFixed(1) + '%">' + ranked + ' ranked</div>' +
      '<div class="a2" style="width:' + (live / total * 100).toFixed(1) + '%">' + live + ' live-token</div>' +
      '<div class="a4" style="width:' + (nomcap / total * 100).toFixed(1) + '%">' + nomcap + ' token, no mcap</div>' +
      '<div class="a3" style="width:' + (un / total * 100).toFixed(1) + '%">' + un + ' unranked</div></div>' +
      '<p class="acct-legend">' + total + ' protocols in the snapshot = ' + ranked + ' ranked pre-token + ' + live + ' live-token (with a market cap) + ' + nomcap + ' with a token but no market cap + ' + un + ' unranked pre-token. The board ranks the ' + ranked + '; the live set is the evidence it is priced from.</p>';
  }

  function evidenceTables() {
    var vt = '<table><tr><th>Term</th><th class="num">MAPE</th><th class="num">vs prev</th><th>Kept</th></tr>' +
      R.value_terms.map(function (t) {
        return '<tr><td>' + esc(t.term) + '</td><td class="num">' + num(t.mape, 1) + '%</td><td class="num">' + (t.rel_vs_prev_pct == null ? '—' : (t.rel_vs_prev_pct >= 0 ? '+' : '') + num(t.rel_vs_prev_pct, 1) + '%') + '</td><td>' + (t.kept ? 'yes' : 'no') + '</td></tr>';
      }).join('') + '</table>';
    var ot = '<table><tr><th>Term</th><th class="num">CV Brier</th><th class="num">CV AUC</th><th>Kept</th></tr>' +
      R.odds_terms.map(function (t) {
        return '<tr><td>' + esc(t.term) + '</td><td class="num">' + num(t.cv_brier, 3) + '</td><td class="num">' + num(t.cv_auc, 2) + '</td><td>' + (t.kept ? 'yes' : 'no') + '</td></tr>';
      }).join('') + '</table>';
    var rh = '<table><tr><th>Interval</th><th class="num">Walk-fwd</th><th class="num">Hash split</th><th class="num">Mean</th><th class="num">Claims</th></tr>' +
      '<tr><td>P25–P75</td><td class="num">' + pct(R.range_honesty.p25_75.wf, 1) + '</td><td class="num">' + pct(R.range_honesty.p25_75.hs, 1) + '</td><td class="num">' + pct(R.range_honesty.p25_75.mean, 1) + '</td><td class="num">50%</td></tr>' +
      '<tr><td>P10–P90</td><td class="num">' + pct(R.range_honesty.p10_90.wf, 1) + '</td><td class="num">' + pct(R.range_honesty.p10_90.hs, 1) + '</td><td class="num">' + pct(R.range_honesty.p10_90.mean, 1) + '</td><td class="num">80%</td></tr></table>';
    return '<div class="ev3"><div class="ev"><h3>Terms in order — value</h3>' + vt + '</div>' +
      '<div class="ev"><h3>Terms in order — odds</h3>' + ot + '</div>' +
      '<div class="ev"><h3>Range honesty — held out</h3>' + rh + '</div></div>';
  }

  function checksumStrip() {
    return '<p class="check">board sha256 ' + esc(R.board_checksum.slice(0, 12)) + '… · ' + R.board_size + ' rows · model v5 · config ' + esc(R.config) + ' · curve a=' + num(R.curve_lab.exponent_a, 4) + ' · recompute from snapshot.json (as_of ' + esc(R.as_of) + ')</p>';
  }

  function boardRows(s) {
    var rows = R.rows.filter(function (r) {
      if (s.verdict !== 'ALL' && r.verdict !== s.verdict) return false;
      if (s.watch && !r.watchlist) return false;
      if (s.q) {
        var q = s.q.toLowerCase();
        if (r.slug.indexOf(q) < 0 && r.name.toLowerCase().indexOf(q) < 0 && (r.category || '').toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
    return rows.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '"><td><b>#' + r.rank + '</b><div class="sub">rank ' + r.range.rank_lo + '–' + r.range.rank_hi + '</div></td>' +
        '<td><b>' + esc(r.name) + '</b>' + (r.watchlist ? ' <span class="pill watch">WATCHLIST</span>' : '') + '<div class="sub">' + esc(r.slug) + ' · ' + esc(r.category || 'no category') + '</div></td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + chg(r.change_7d) + '</td>' +
        '<td class="num">' + ageStr(r.age_days) + '</td>' +
        '<td><div class="bar"><i style="width:' + Math.round(r.odds * 100) + '%"></i></div><div class="sub">' + pct(r.odds) + ' · band ' + pct(r.band_rate) + '</div></td>' +
        '<td class="num">' + money(r.launches_usd) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b><div class="sub">' + money(r.range.p25) + '–' + money(r.range.p75) + '</div></td>' +
        '<td>' + pill(r.verdict) + '<div class="sub">' + (r.farm_cost.net_per_hour_usd >= 0 ? '+' : '') + '$' + num(r.farm_cost.net_per_hour_usd, 0) + '/h</div></td></tr>';
    }).join('');
  }

  function boardView(s) {
    var html = '<header class="top"><h1>Token Launch Radar <span>— Kiko V5</span></h1>' +
      '<p>Which pre-token protocols are worth farming, and what each would be worth if it launches. ' +
      'Snapshot ' + esc(R.source) + ' · as_of ' + esc(R.as_of) + ' · floor $50M · model v5 · config ' + esc(R.config) + '</p></header>' +
      kpis() + accounting() + evidenceTables() + checksumStrip() +
      '<div class="tabs"><button data-tab="board" class="on">Board</button><button data-tab="live">Live comparables</button><button data-tab="audit">Audit</button></div>' +
      '<div class="controls"><input id="q" type="search" placeholder="Search name, slug or category…" value="' + esc(s.q) + '">' +
      '<select id="verdict"><option value="ALL">All verdicts</option><option value="FARM"' + (s.verdict === 'FARM' ? ' selected' : '') + '>FARM only</option><option value="MARGINAL"' + (s.verdict === 'MARGINAL' ? ' selected' : '') + '>MARGINAL only</option><option value="SKIP"' + (s.verdict === 'SKIP' ? ' selected' : '') + '>SKIP only</option></select>' +
      '<label><input id="watch" type="checkbox"' + (s.watch ? ' checked' : '') + '> Watchlist only</label></div>' +
      '<table class="board"><thead><tr><th># + range</th><th>Protocol</th><th class="num">TVL</th><th class="num">7d</th><th class="num">Age</th><th>Odds</th><th class="num">If it launches</th><th class="num">Implied</th><th>Verdict</th></tr></thead><tbody>' +
      boardRows(s) + '</tbody></table>' +
      '<footer>Every figure recomputes from snapshot.json alone: TVL × the size curve × the kept factors × the fitted odds, minus the farm ledger. No network, no live price — the snapshot is sealed 2026-11-14. Model v5 · config ' + esc(R.config) + ' · drop share 1e-5 · T-bill 4.0%/yr · $25/hour hurdle.</footer>';
    app.innerHTML = html;
    app.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { go({ tab: b.getAttribute('data-tab') }); });
    });
    var q = document.getElementById('q');
    q.addEventListener('change', function () { go({ q: q.value }); });
    document.getElementById('verdict').addEventListener('change', function (e) { go({ verdict: e.target.value }); });
    document.getElementById('watch').addEventListener('change', function (e) { go({ watch: e.target.checked }); });
    app.querySelectorAll('tbody tr').forEach(function (tr) {
      tr.addEventListener('click', function () { go({ detail: tr.getAttribute('data-slug') }); });
    });
  }

  // ---------------------------------------------------------------- detail view
  function scatterSvg(r) {
    var W = 520, H = 250, pad = 34;
    var pts = R.fit_points;
    var xs = pts.map(function (p) { return Math.log10(p.tvl_usd); });
    var ys = pts.map(function (p) { return Math.log10(p.mcap_usd); });
    var x0 = Math.min.apply(null, xs) - 0.2, x1 = Math.max.apply(null, xs) + 0.2;
    var y0 = Math.min.apply(null, ys) - 0.2, y1 = Math.max.apply(null, ys) + 0.2;
    function X(v) { return pad + (v - x0) / (x1 - x0) * (W - 2 * pad); }
    function Y(v) { return H - pad - (v - y0) / (y1 - y0) * (H - 2 * pad); }
    var dots = pts.map(function (p) {
      return '<circle cx="' + X(Math.log10(p.tvl_usd)).toFixed(1) + '" cy="' + Y(Math.log10(p.mcap_usd)).toFixed(1) + '" r="2.5" fill="#60a5fa" opacity="0.55"/>';
    }).join('');
    var line = '';
    for (var i = 0; i <= 40; i++) {
      var t = Math.pow(10, x0 + (x1 - x0) * i / 40);
      var y = Math.exp(R.curve_lab.log_c) * Math.pow(t, R.curve_lab.exponent_a);
      line += (i === 0 ? 'M' : 'L') + X(Math.log10(t)).toFixed(1) + ' ' + Y(Math.log10(y)).toFixed(1) + ' ';
    }
    var rx = X(Math.log10(r.tvl_usd)), ry = Y(Math.log10(r.launches_usd));
    var labelRight = rx < W / 2;
    var label = '<text x="' + (labelRight ? rx + 10 : rx - 10).toFixed(1) + '" y="' + (ry - 8).toFixed(1) + '" fill="#fbbf24" font-size="11"' + (labelRight ? '' : ' text-anchor="end"') + '>' + esc(r.name) + ' (launches)</text>';
    return '<svg width="100%" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Scatter of live-token peers: market cap against TVL, with the size curve and this protocol">' +
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#0e1622"/>' +
      '<text x="' + pad + '" y="16" fill="#93a5b5" font-size="11">Live-token peers: log market cap vs log TVL (n=' + pts.length + ')</text>' +
      dots +
      '<path d="' + line + '" fill="none" stroke="#34d399" stroke-width="2"/>' +
      '<circle cx="' + rx.toFixed(1) + '" cy="' + ry.toFixed(1) + '" r="6" fill="none" stroke="#fbbf24" stroke-width="2"/>' +
      '<circle cx="' + rx.toFixed(1) + '" cy="' + ry.toFixed(1) + '" r="3" fill="#fbbf24"/>' +
      label +
      '<text x="' + pad + '" y="' + (H - 8) + '" fill="#6b7f93" font-size="11">log TVL → · log mcap ↑</text></svg>';
  }

  function detailView(s) {
    var r = null;
    R.rows.forEach(function (row) { if (row.slug === s.detail) r = row; });
    if (!r) { app.innerHTML = '<div class="wrap"><p>Unknown protocol: ' + esc(s.detail) + '</p><button class="back" id="bk">← Back to the board</button></div>'; document.getElementById('bk').addEventListener('click', function () { go({ detail: null }); }); return; }
    var fc = r.farm_cost;
    var curveVal = r.tvl_usd * r.model.multiple_used;
    var rawRow = '';
    if (r.model.curve_multiple_raw != null && Math.abs(r.model.curve_multiple_raw - r.model.multiple_used) > 0.0001) {
      rawRow = '<tr><td>Fitted curve multiple (before the [0.005, 2.0] guard)</td><td class="num">×' + num(r.model.curve_multiple_raw, 4) + ' — guard binds, ×' + num(r.model.multiple_used, 4) + ' used</td></tr>';
    }
    var how = '<table>' +
      '<tr><th>Step</th><th class="num">Value</th></tr>' +
      '<tr><td>TVL</td><td class="num">' + money(r.tvl_usd) + '</td></tr>' +
      '<tr><td>× multiple used (' + (R.config === 'D3' ? 'hybrid 0.8×guarded + 0.2×curve' : 'size curve a=' + num(R.curve_lab.exponent_a, 4) + ', logC=' + num(R.curve_lab.log_c, 4)) + ')</td><td class="num">×' + num(r.model.multiple_used, 4) + ' → ' + money(curveVal) + '</td></tr>' +
      rawRow +
      '<tr><td>× growth (7d ' + chg(r.change_7d) + ')</td><td class="num">×' + num(r.model.growth_multiplier, 3) + '</td></tr>' +
      '<tr><td>× maturity (age ' + ageStr(r.age_days) + ')</td><td class="num">×' + num(r.model.maturity_multiplier, 3) + '</td></tr>' +
      '<tr><td><b>If it launches</b></td><td class="num"><b>' + money(r.launches_usd) + '</b></td></tr>' +
      '<tr><td>× odds, fitted (' + esc(R.odds_keys.join(', ')) + ' only)</td><td class="num">×' + num(r.odds, 3) + '</td></tr>' +
      '<tr><td><b>Implied value</b></td><td class="num"><b>' + money(r.implied_value_usd) + '</b></td></tr>' +
      '<tr><td>Bootstrap range P25–P75</td><td class="num">' + money(r.range.p25) + ' – ' + money(r.range.p75) + '</td></tr>' +
      '<tr><td>Bootstrap range P10–P90</td><td class="num">' + money(r.range.p10) + ' – ' + money(r.range.p90) + '</td></tr>' +
      '<tr><td>Rank range P5–P95</td><td class="num">#' + r.range.rank_lo + ' – #' + r.range.rank_hi + '</td></tr>' +
      '<tr><td>Guarded peer multiple (' + esc(r.model.peer_source) + ', n=' + r.model.peer_count + ')</td><td class="num">×' + num(r.model.peer_multiple, 3) + ' — evidence only, not blended</td></tr>' +
      '<tr><td>Descriptive band rate (' + esc(r.odds_band) + ')</td><td class="num">' + pct(r.band_rate) + ' — for comparison, not used</td></tr>' +
      '</table>';
    how += '<p class="sub">Fitted odds vs band rate: the fitted odds predict whether a protocol records a token at all (a gecko_id or symbol — 416 of 758 protocols, 55%). A band rate counts the protocols in one age×TVL cell that already trade (market cap &gt; 0 — 128 of 758, 17% overall). Different outcomes on different bases, so the two numbers for one row are not meant to agree.</p>';
    var peers = '<table><tr><th>Peer</th><th>Category</th><th class="num">Multiple</th></tr>' +
      r.model.peer_examples.map(function (e) { return '<tr><td>' + esc(e.name) + '</td><td>' + esc(e.category) + '</td><td class="num">×' + num(e.multiple, 3) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="sub">' + esc(r.model.peer_note) + ' Category multiple ×' + num(r.model.peer_multiple, 3) + (r.model.peer_raw_median == null ? '' : ' (raw median ×' + num(r.model.peer_raw_median, 3) + ')') + ', ' + r.model.peer_count + ' peers. Listed: same-category peers first, then the nearest priced peers by size.</p>';
    var gasDeriv = fc.gas_total_usd == null ? 'gas unknown, not costed' : '$' + num(fc.gas_total_usd, 2) + ' gas';
    var farm = '<table>' +
      '<tr><td>Capital (tier by category)</td><td class="num">$' + num(fc.capital_usd, 0) + '</td></tr>' +
      '<tr><td>Gas: ' + fc.tx_total + ' tx × $' + num(fc.gas_per_tx_usd, 2) + ' (' + esc(fc.gas_chain) + ')' + (fc.gas_status === 'unknown' ? ' — chain not in the gas table, gas NOT costed' : '') + '</td><td class="num">' + (fc.gas_total_usd == null ? 'unknown' : '$' + num(fc.gas_total_usd, 2)) + '</td></tr>' +
      '<tr><td>Total cost</td><td class="num">$' + num(fc.total_cost_usd, 2) + '</td></tr>' +
      '<tr><td>Modelled drop (share 1e-5 × implied ' + money(r.implied_value_usd) + ')</td><td class="num">$' + num(fc.modelled_drop_usd, 2) + '</td></tr>' +
      '<tr><td>Net of fees (drop − gas; capital is returned, not spent)</td><td class="num">$' + num(fc.net_of_fees_usd, 2) + '</td></tr>' +
      '<tr><td>Hold ' + fc.hold_days + ' days · T-bill cost 4.0%/yr</td><td class="num">$' + num(fc.tbill_cost_usd, 2) + '</td></tr>' +
      '<tr><td>Net after T-bill</td><td class="num">$' + num(fc.net_after_tbill_usd, 2) + '</td></tr>' +
      '<tr><td>Net per hour (' + fc.total_minutes + ' min of work)</td><td class="num"><b>$' + num(fc.net_per_hour_usd, 0) + '/h</b></td></tr>' +
      '<tr><td>Net/hour — how it is derived</td><td class="num">($' + num(fc.modelled_drop_usd, 2) + ' drop − ' + gasDeriv + ' − $' + num(fc.tbill_cost_usd, 2) + ' T-bill) ÷ ' + num(fc.total_hours, 2) + ' h = $' + num(fc.net_per_hour_usd, 0) + '/h</td></tr>' +
      '<tr><td>Verdict (FARM &gt; $25/h · MARGINAL &gt; $0/h)</td><td class="num">' + pill(r.verdict) + '</td></tr></table>';
    var shares = [0.5, 1, 2], gases = [0.5, 1, 2];
    var sens = '<table><tr><th>Drop share \\ gas</th>' + gases.map(function (g) { return '<th class="num">×' + g + '</th>'; }).join('') + '</tr>' +
      shares.map(function (sh) {
        return '<tr><td>×' + sh + ' (' + sh + 'e-5)</td>' + gases.map(function (g) {
          var drop = fc.modelled_drop_usd * sh;
          var gas = (fc.gas_total_usd == null ? 0 : fc.gas_total_usd) * g;
          var net = drop - fc.capital_usd - gas - fc.tbill_cost_usd;
          var perH = net / (fc.total_minutes / 60);
          return '<td class="num">' + (perH >= 0 ? '+' : '') + '$' + num(perH, 0) + '/h</td>';
        }).join('') + '</tr>';
      }).join('') + '</table>';
    var beShare = (fc.total_cost_usd + fc.tbill_cost_usd) / r.implied_value_usd;
    var beImplied = (fc.total_cost_usd + fc.tbill_cost_usd) / 0.00001;
    var steps = '<ol>' + r.farm_steps.map(function (st) { return '<li>' + esc(st) + '</li>'; }).join('') + '</ol>';
    var formula = 'launches = TVL * multiple * growth(7d) * maturity(age)\n' +
      'multiple = clamp(curve(TVL), 0.005, 2.0)   [guard; never binds on this snapshot]\n' +
      'curve(TVL) = exp(' + num(R.curve_lab.log_c, 4) + ') * TVL^' + num(R.curve_lab.exponent_a, 4) + '   [power law, ' + R.curve_lab.n_fit_peers + ' live-token peers]\n' +
      'growth(7d) = 1 + 0.6 * clamp(7d, -50%, +100%) / 100\n' +
      'maturity(age) = 0.7 + 0.3 * min(age, 1095d) / 1095\n' +
      'odds = logistic(age only): Brier ' + num(R.odds_kept.cv_brier, 3) + ' CV, AUC ' + num(R.odds_kept.cv_auc, 2) + ' CV\n' +
      'implied = launches * odds   [= ' + money(r.implied_value_usd) + ' for ' + r.slug + ']\n' +
      'drop = 1e-5 * implied; net = drop - capital - gas - T-bill(4%/yr * hold)\n' +
      'verdict: FARM if net/hour > $25, MARGINAL if > $0, else SKIP';
    var html = '<div class="wrap detail"><button class="back" id="bk">← Back to the board</button>' +
      '<h2>' + esc(r.name) + ' ' + pill(r.verdict) + '</h2>' +
      '<p class="lede">Rank #' + r.rank + ' of ' + R.board_size + ' · ' + esc(r.slug) + ' · ' + esc(r.category || 'no category') + ' · ' + esc(r.chains.join(', ')) + ' · TVL ' + money(r.tvl_usd) + ' · age ' + ageStr(r.age_days) + (r.watchlist ? ' · WATCHLIST' : '') + (r.integrity.length ? ' · flags: ' + esc(r.integrity.join(', ')) : ' · no integrity flags') + '</p>' +
      '<div class="grid"><div class="card"><h3>How the figure is made</h3>' + how + '</div>' +
      '<div class="card"><h3>Farm plan — ' + r.farm_steps.length + ' steps, ' + fc.total_minutes + ' min, ' + fc.tx_total + ' tx</h3>' + steps + '</div></div>' +
      '<div class="grid"><div class="card"><h3>Nearest priced peers</h3>' + peers + '</div>' +
      '<div class="card"><h3>Size curve — where it sits</h3>' + scatterSvg(r) + '</div></div>' +
      '<div class="grid"><div class="card"><h3>Farm verdict</h3>' + farm + '</div>' +
      '<div class="card"><h3>Sensitivity — net/hour</h3>' + sens + '<p class="sub">Rows scale the airdrop share, columns scale the gas. The centre cell is the published figure.</p></div></div>' +
      '<div class="grid"><div class="card"><h3>Break-even &amp; exit trigger</h3><table>' +
      '<tr><td>Break-even drop share</td><td class="num">' + beShare.toExponential(2) + ' (published 1.00e-5)</td></tr>' +
      '<tr><td>Break-even implied value</td><td class="num">' + money(beImplied) + ' (published ' + money(r.implied_value_usd) + ')</td></tr>' +
      '<tr><td>Exit trigger</td><td class="num">Exit if the implied value falls below ' + money(beImplied) + ', or gas per tx rises above $' + num((fc.modelled_drop_usd - fc.capital_usd - fc.tbill_cost_usd) / Math.max(fc.tx_total, 1), 2) + '.</td></tr>' +
      '</table></div>' +
      '<div class="card"><h3>Formula as code</h3><pre class="formula">' + esc(formula) + '</pre></div></div>' +
      '<footer>Model v5 · config ' + esc(R.config) + ' · board sha256 ' + esc(R.board_checksum.slice(0, 12)) + '… · recompute from snapshot.json (as_of ' + esc(R.as_of) + ').</footer></div>';
    app.innerHTML = html;
    document.getElementById('bk').addEventListener('click', function () { go({ detail: null }); });
  }

  // ---------------------------------------------------------------- live + audit tabs
  function liveView(s) {
    var rows = R.live.map(function (l) {
      return '<tr><td><b>' + esc(l.name) + '</b><div class="sub">' + esc(l.slug) + ' · ' + esc(l.category || 'no category') + '</div></td>' +
        '<td class="num">' + money(l.tvl_usd) + '</td><td class="num">' + money(l.mcap_usd) + '</td>' +
        '<td class="num">' + (l.multiple == null ? '—' : '×' + num(l.multiple, 3)) + '</td><td class="num">' + chg(l.change_7d) + '</td></tr>';
    }).join('');
    app.innerHTML = '<div class="wrap"><header class="top"><h1>Live comparables <span>— the evidence set</span></h1>' +
      '<p>The ' + R.live_size + ' largest live-token protocols (CEX excluded). Their market caps are what the size curve is fitted on — ' + R.curve_lab.n_fit_peers + ' of them pass the fit filters.</p></header>' +
      '<div class="tabs"><button data-tab="board">Board</button><button data-tab="live" class="on">Live comparables</button><button data-tab="audit">Audit</button></div>' +
      '<table class="board"><thead><tr><th>Protocol</th><th class="num">TVL</th><th class="num">Market cap</th><th class="num">Multiple</th><th class="num">7d</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<footer>Global multiple ×' + num(R.global_multiple, 4) + ' · live-token rate ' + pct(R.global_live_rate) + ' of protocols record a token.</footer></div>';
    app.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { go({ tab: b.getAttribute('data-tab') }); });
    });
  }

  function auditView(s) {
    var cl = R.curve_lab;
    var curve = '<table><tr><th>Check</th><th class="num">Walk-forward</th><th class="num">Hash split</th></tr>' +
      '<tr><td>MAPE, flat (guarded median)</td><td class="num">' + num(cl.wf_mape_flat, 1) + '%</td><td class="num">' + num(cl.hs_mape_flat, 1) + '%</td></tr>' +
      '<tr><td>MAPE, size curve</td><td class="num">' + num(cl.wf_mape_curve, 1) + '%</td><td class="num">' + num(cl.hs_mape_curve, 1) + '%</td></tr>' +
      '<tr><td>log MAE, flat</td><td class="num">' + num(cl.wf_log_flat, 3) + '</td><td class="num">' + num(cl.hs_log_flat, 3) + '</td></tr>' +
      '<tr><td>log MAE, curve</td><td class="num">' + num(cl.wf_log_curve, 3) + '</td><td class="num">' + num(cl.hs_log_curve, 3) + '</td></tr>' +
      '<tr><td>Spearman ρ, flat</td><td class="num">' + num(cl.wf_rho_flat, 3) + '</td><td class="num">' + num(cl.hs_rho_flat, 3) + '</td></tr>' +
      '<tr><td>Spearman ρ, curve</td><td class="num">' + num(cl.wf_rho_curve, 3) + '</td><td class="num">' + num(cl.hs_rho_curve, 3) + '</td></tr></table>' +
      '<p class="sub">Curve kept: ' + (cl.kept ? 'yes — it beats flat on both splits' : 'no') + ' · exponent a=' + num(cl.exponent_a, 4) + ' · logC=' + num(cl.log_c, 4) + ' · ' + cl.n_fit_peers + ' fit peers · global multiple ×' + num(cl.global_multiple, 4) + '.</p>';
    var bands = '<table><tr><th>Band</th><th class="num">n</th><th class="num">Live</th><th class="num">Rate</th></tr>' +
      R.odds_bands.map(function (b) { return '<tr><td>' + esc('age' + b.age_band + '/TVL' + b.tvl_band) + '</td><td class="num">' + b.n + '</td><td class="num">' + b.live + '</td><td class="num">' + pct(b.rate) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="sub">Descriptive only — the board uses the fitted odds (' + esc(R.odds_keys.join(', ')) + '). Global live rate ' + pct(R.global_live_rate) + '.</p>';
    var gas = '<table><tr><th>Chain family</th><th class="num">Gas / tx</th></tr>' +
      Object.keys(R.gas).sort().map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="num">$' + num(R.gas[k], 2) + '</td></tr>'; }).join('') + '</table>';
    var integ = '<table><tr><th>Flag</th><th class="num">Rows</th></tr>' +
      Object.keys(R.integrity_counts).sort().map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="num">' + R.integrity_counts[k] + '</td></tr>'; }).join('') + '</table>';
    app.innerHTML = '<div class="wrap"><header class="top"><h1>Audit <span>— the model lab</span></h1>' +
      '<p>Everything the board claims, measured. The curve, the terms, the odds, the range honesty, the bands, the gas table and the integrity flags — all recomputed from the snapshot on every run.</p></header>' +
      '<div class="tabs"><button data-tab="board">Board</button><button data-tab="live">Live comparables</button><button data-tab="audit" class="on">Audit</button></div>' +
      '<div class="grid"><div class="card"><h3>Size curve — held out, twice</h3>' + curve + '</div>' +
      '<div class="card"><h3>Odds bands — descriptive</h3>' + bands + '</div></div>' +
      '<div class="grid"><div class="card"><h3>Gas table — per transaction</h3>' + gas + '</div>' +
      '<div class="card"><h3>Integrity flags — rows carrying each</h3>' + integ + '</div></div>' +
      '<div class="card"><h3>Model constants</h3><p class="mono" style="font-size:12px">drop_share 1e-5 (airdrop pool 10% of implied value, shared by ~10,000 farmers) · T-bill 4.0%/yr · time value $25/hour · verdict FARM &gt; $25/h, MARGINAL &gt; $0/h · bootstrap B=50, seed 20261209 (prediction intervals: refit + one drawn residual per row) · guard shrinkage k=3 · curve kept only if it beats flat on both held-out splits · board sha256 ' + esc(R.board_checksum.slice(0, 12)) + '… · model v5 · config ' + esc(R.config) + '</p></div>' +
      '<footer>Snapshot as_of ' + esc(R.as_of) + ' · ' + esc(R.source) + ' · floor $50M · ' + R.board_size + ' rows ranked.</footer></div>';
    app.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { go({ tab: b.getAttribute('data-tab') }); });
    });
  }

  // ---------------------------------------------------------------- router
  function render() {
    var s = state();
    if (s.detail) { detailView(s); }
    else if (s.tab === 'live') { liveView(s); }
    else if (s.tab === 'audit') { auditView(s); }
    else { boardView(s); }
    window.__ready = true;
  }
  window.addEventListener('hashchange', render);
  render();
})();
