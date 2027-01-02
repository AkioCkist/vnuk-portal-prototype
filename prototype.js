// Bản web prototype: app giữ nguyên, mọi lời gọi /api được trả bằng dữ liệu có sẵn trong trang
// (prototype-data.js). Không gửi gì ra ngoài; thao tác (đánh dấu đã đọc, ghim, đổi theme...) chỉ
// giữ trong tab đang mở.
(() => {
  'use strict';
  const DATA = window.PROTOTYPE_DATA;
  const portal = DATA.portal;
  const copy = (v) => JSON.parse(JSON.stringify(v));

  // ---------------------------------------------------------------- đồng hồ cố định
  const RealDate = Date;
  const shift = DATA.now - RealDate.now();
  window.Date = class extends RealDate {
    constructor(...args) {
      if (args.length) super(...args); else super(RealDate.now() + shift);
    }
    static now() { return RealDate.now() + shift; }
  };

  // ---------------------------------------------------------------- phiên
  const memory = {};
  const keep = {
    get(key) { try { return sessionStorage.getItem('prototype.' + key); } catch (_) { return memory[key] || null; } },
    set(key, value) {
      memory[key] = value;
      try {
        if (value === null) sessionStorage.removeItem('prototype.' + key);
        else sessionStorage.setItem('prototype.' + key, value);
      } catch (_) {}
    },
  };
  try {
    if (!localStorage.getItem('flutter.auth.last_student_id')) {
      localStorage.setItem('flutter.auth.last_student_id', JSON.stringify(DATA.student));
    }
  } catch (_) {}
  const signedIn = () => keep.get('signed_in') === '1';
  const setSignedIn = (on) => { keep.set('signed_in', on ? '1' : null); showBadge(); };
  const tokens = () => ({
    access_token: 'prototype', token_type: 'bearer', role: 'student', user_id: DATA.student,
    display_name: DATA.name, account_key: 'prototype',
    session_expires_at: new Date(Date.now() + 30 * 60e3).toISOString(),
  });

  // ---------------------------------------------------------------- nhãn "Prototype"
  let badge;
  function showBadge() {
    if (!document.body) return;
    badge ||= document.body.appendChild(document.createElement('div'));
    // Màn hẹp hoặc menu ngang: thanh trên đã kín, nên nhãn nằm ở mép phải. Chưa đăng nhập trên màn
    // hẹp thì nằm ở đáy.
    const narrow = innerWidth < 700;
    const edge = signedIn() && (narrow || settings().menu_layout === 'top');
    badge.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:none;white-space:nowrap;'
      + 'background:#891635;color:#fff;font:600 11.5px/1.35 system-ui,sans-serif;'
      + (edge
        ? 'right:0;top:50%;transform:translateY(-50%) rotate(180deg);writing-mode:vertical-rl;'
          + 'font-size:10px;padding:8px 2px;border-radius:0 6px 6px 0;'
        : 'left:50%;transform:translateX(-50%);padding:3px 10px 4px;'
          + (narrow ? 'bottom:0;border-radius:8px 8px 0 0;' : 'top:0;border-radius:0 0 8px 8px;'));
    badge.textContent = signedIn() ? 'Prototype' : `Prototype · ${DATA.student} / ${DATA.password}`;
  }
  addEventListener('resize', showBadge);
  document.addEventListener('DOMContentLoaded', showBadge);

  // ---------------------------------------------------------------- trả lời
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { 'content-type': 'application/json; charset=utf-8' },
  });
  const empty = () => new Response('', { status: 200 });
  const fail = (status, detail) => json({ detail }, status);
  const fold = (s) => s.normalize('NFC').toLowerCase().replace(/đ/g, 'd')
    .replace(/[^\x00-\x7f]/g, (c) => c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));

  // ---------------------------------------------------------------- VIA
  const chats = copy(DATA.chat.conversations);
  const ratings = {};
  const running = {};
  let nextId = 1;

  function answerFor(text) {
    const q = fold(text);
    let best = null;
    let score = 0;
    for (const a of DATA.chat.answers) {
      if (fold(a.q) === q.trim()) return a;
      for (const k of a.keys) if (q.includes(k) && k.length > score) { best = a; score = k.length; }
    }
    if (best) return best;
    const en = !/[^\x00-\x7f]/.test(text) && /\b(what|which|when|how|who|where|is|are|do|can|the|my)\b/i.test(text);
    const some = DATA.chat.answers.filter((a) => /[^\x00-\x7f]/.test(a.q) !== en).slice(0, 6);
    return {
      a: (en ? 'This prototype only has answers to a few sample questions. Try:\n\n'
        : 'Bản prototype chỉ có sẵn câu trả lời cho một số câu hỏi mẫu. Bạn thử:\n\n')
        + some.map((a) => `- ${a.q}`).join('\n'),
      sources: [],
    };
  }

  function chat(body) {
    let talk = chats.find((c) => c.id === body.conversation_id);
    if (!talk) {
      talk = { id: `proto-new-${nextId++}`, title: body.message.slice(0, 60), pinned: false, messages: [] };
      chats.push(talk);
    }
    if (body.history_len != null) talk.messages.length = Math.min(talk.messages.length, body.history_len);
    const found = answerFor(body.message);
    const job = `job-${nextId++}`;
    running[job] = true;
    const encoder = new TextEncoder();
    let id = 0;
    const stream = new ReadableStream({
      async start(out) {
        const send = (event, data) => {
          if (running[job]) out.enqueue(encoder.encode(`id: ${++id}\nevent: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        };
        try {
          send('meta', { job, conversation: talk.id });
          send('start', {});
          await wait(450);
          if (found.tool) { send('tool_call', { name: found.tool }); await wait(700); }
          for (const part of found.a.match(/\s*\S+\s{0,1}/g)) { send('delta', { t: part }); await wait(22); }
          if (running[job]) {
            talk.messages.push({ role: 'user', content: body.message },
              { role: 'assistant', content: found.a, sources: found.sources });
            talk.updated = Date.now() / 1000;
          }
          send('message', { sources: found.sources });
          send('done', {});
        } finally {
          delete running[job];
          try { out.close(); } catch (_) {}
        }
      },
      cancel() { delete running[job]; },
    });
    return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  }

  function conversations(method, path, body) {
    if (path === '/conversations') {
      return json(chats.filter((c) => c.messages.length)
        .map(({ id, title, updated, pinned }) => ({ id, title, updated, pinned })));
    }
    const [, , id, feedback] = path.split('/');
    const i = chats.findIndex((c) => c.id === id);
    if (feedback) {
      const mine = ratings[id] || (ratings[id] = {});
      if (method === 'GET') return json(mine);
      if (body.rating) mine[body.message_index] = body.rating; else delete mine[body.message_index];
      return empty();
    }
    if (i < 0) return fail(404, 'not_found');
    if (method === 'DELETE') { chats.splice(i, 1); return empty(); }
    if (method === 'PATCH') {
      for (const k of ['title', 'pinned']) if (body[k] != null) chats[i][k] = body[k];
      return json(chats[i]);
    }
    return json({ id, offset: 0, messages: chats[i].messages });
  }

  // ---------------------------------------------------------------- bảng tin, thông báo, phòng
  const NEWS_PAGE = 10;
  function news(query) {
    const cat = Number(query.get('cat') || 1);
    const page = Number(query.get('page') || 0);
    const all = portal['/news'].filter((n) => n.category_id === cat);
    const data = all.slice(page * NEWS_PAGE, (page + 1) * NEWS_PAGE).map((n) => ({ ...n, content: null }));
    return json({ data, total: all.length, page, source: 'school', has_more: (page + 1) * NEWS_PAGE < all.length });
  }

  function notifications(method, path, query, body) {
    const all = portal['/notifications'];
    if (path.endsWith('/read')) {
      for (const n of all) if (!body || !body.ids || body.ids.includes(n.id)) n.read = true;
      return empty();
    }
    if (path.endsWith('/feedback')) {
      const n = all.find((x) => x.id === decodeURIComponent(path.split('/')[2]));
      if (n) { n.useful = body.useful == null ? null : body.useful ? 1 : -1; n.read = true; }
      return empty();
    }
    const shown = query.get('unread_only') === 'true' ? all.filter((n) => !n.read) : all;
    const page = Number(query.get('page') || 0);
    const per = Number(query.get('per_page') || 20);
    return json({
      data: shown.slice(page * per, (page + 1) * per), total: shown.length,
      unread: all.filter((n) => !n.read).length, page, has_more: (page + 1) * per < shown.length,
      configured: true,
    });
  }

  const inWeek = (r, week) => !week || (typeof r.week === 'number' ? r.week === Number(week)
    : r.week.includes(`,${week},`));

  function timetable(query) {
    const rows = portal['/timetable'][`${query.get('year_id')}-${query.get('semester_id')}`] || [];
    const room = Number(query.get('room_id')) || null;
    const id = Number(query.get('class_id')) || null;
    return json({ data: rows.filter((r) => inWeek(r, query.get('week'))
      && (!room || r.room_id === room) && (!id || r.class_id === id)) });
  }

  function freeRooms(query) {
    const today = new Date();
    const day = query.get('day') || [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')].join('-');
    return json({ data: portal['/utilities/rooms'][day] || { day, week: null, covered: false, rooms: [] } });
  }

  // ---------------------------------------------------------------- xếp lịch
  // Bản rút gọn của services/api/app/domain/planner.py và plan_changes.py. Lịch một lớp: mỗi (tuần, thứ) là một ô 16 bit.
  const PERIODS = 14;
  const DAYS = 54 * 7;
  const ORDERS = {
    fewest_days: (s) => [s.days, s.gaps, s.load],
    fewest_gaps: (s) => [s.gaps, s.days, s.load],
    lightest_days: (s) => [s.load, s.gaps, s.days],
  };
  const span = (a, b) => ((1 << (b - a + 1)) - 1) << (a - 1);
  const bitCount = (x) => { let n = 0; for (; x; x &= x - 1) n++; return n; };
  const scoreOf = (used) => {
    const score = { days: 0, gaps: 0, load: 0 };
    for (const bits of used) {
      if (!bits) continue;
      const n = bitCount(bits);
      score.days++;
      score.gaps += 32 - Math.clz32(bits) - Math.log2(bits & -bits) - n;
      score.load += (n >= 4 ? 1 : 0) + (n >= 7 ? 3 : 0) + (n >= 10 ? 5 : 0);
    }
    return score;
  };
  const merged = (chosen) => {
    const used = new Uint16Array(DAYS);
    for (const o of chosen) o.all.forEach((bits, i) => { used[i] |= bits; });
    return used;
  };
  const less = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };

  function catalogue(year, semester) {
    const got = portal['/utilities/plan/courses'][`${year}-${semester}`];
    return got && got.data;
  }

  function grid(items) {
    const lanes = new Uint16Array(DAYS);
    for (const x of items) {
      for (const [a, b] of x.weeks) for (let w = a; w <= b; w++) lanes[w * 7 + x.day] |= span(x.first, x.last);
    }
    return lanes;
  }

  class Planner {
    constructor(courses, wishes) {
      this.courses = courses;
      this.wishes = wishes;
      this.options = new Map(courses.map((c) => {
        const byTime = new Map();
        for (const s of c.sections) {
          if (!s.lessons.length) continue;
          const all = grid(s.lessons);
          const key = all.join();
          if (byTime.has(key)) byTime.get(key).sections.push(s);
          else byTime.set(key, { course: c.name, sections: [s], all, regular: grid(s.lessons.filter((x) => !x.one_off)) });
        }
        return [c.name, [...byTime.values()]];
      }));
    }

    rules() {
      const w = this.wishes;
      const out = [...w.days_off].sort().map((d) => ({ kind: 'day_off', value: d }));
      if (w.first > 1) out.push({ kind: 'first', value: w.first });
      if (w.last < PERIODS) out.push({ kind: 'last', value: w.last });
      for (const b of w.busy) out.push({ kind: 'busy', value: b });
      if (w.max_per_day != null) out.push({ kind: 'max_per_day', value: w.max_per_day });
      return out;
    }

    /// Lấy mỗi phần của choices (các lựa chọn của một môn) một cái; visit trả true thì dừng.
    search(choices, rules, visit, loose = false) {
      const banned = new Uint16Array(7);
      let cap = null;
      for (const { kind, value: v } of rules) {
        for (let d = 0; d < 7; d++) {
          if (kind === 'day_off' && d === v) banned[d] |= span(1, PERIODS);
          if (kind === 'first') banned[d] |= span(1, v - 1);
          if (kind === 'last') banned[d] |= span(v + 1, PERIODS);
          if (kind === 'busy' && (v.day == null || v.day === d)) banned[d] |= span(v.first, v.last);
        }
        if (kind === 'max_per_day') cap = v;
      }
      const pools = choices.map((options) => options
        .filter((o) => !o.regular.some((bits, i) => bits & banned[i % 7])));
      if (pools.some((p) => !p.length)) return;
      pools.sort((a, b) => a.length - b.length);
      const chosen = [];
      let steps = 0;
      const walk = (i, used, regular) => {
        if (i === pools.length) return visit(chosen, used);
        for (const o of pools[i]) {
          if (++steps > 60000) return true;
          const [mine, others] = loose ? [o.regular, regular] : [o.all, used];
          if (mine.some((bits, k) => bits & others[k])) continue;
          const now = regular.map((bits, k) => bits | o.regular[k]);
          if (cap != null && now.some((bits) => bitCount(bits) > cap)) continue;
          chosen.push(o);
          const stop = walk(i + 1, used.map((bits, k) => bits | o.all[k]), now);
          chosen.pop();
          if (stop) return true;
        }
        return false;
      };
      walk(0, new Uint16Array(DAYS), new Uint16Array(DAYS));
    }

    possible(rules) {
      let found = false;
      this.search(rules.filter((r) => r.kind === 'course').map((r) => this.options.get(r.value)),
        rules.filter((r) => r.kind !== 'course'), () => (found = true));
      return found;
    }

    best(loose) {
      const top = { fewest_days: [], fewest_gaps: [], lightest_days: [] };
      let found = 0;
      this.search(this.courses.map((c) => this.options.get(c.name)), this.rules(), (chosen, used) => {
        found++;
        const score = scoreOf(used);
        for (const [name, order] of Object.entries(ORDERS)) {
          const rank = loose ? [this.overlap(chosen), ...order(score)] : order(score);
          const kept = top[name];
          if (kept.length < 3 || less(rank, kept[kept.length - 1].rank)) {
            kept.push({ rank, found, score, chosen: [...chosen] });
            kept.sort((a, b) => (less(a.rank, b.rank) ? -1 : less(b.rank, a.rank) ? 1 : a.found - b.found));
            kept.length = Math.min(kept.length, 3);
          }
        }
        return false;
      }, loose);
      const picked = new Map();
      for (let rank = 0; rank < 3; rank++) {
        for (const [name, kept] of Object.entries(top)) {
          const k = kept[rank];
          if (!k) continue;
          if (!picked.has(k.found) && picked.size < 3) picked.set(k.found, { ...k, best_at: [] });
          if (rank === 0 && picked.has(k.found)) picked.get(k.found).best_at.push(name);
        }
      }
      return { plans: [...picked.values()], found };
    }

    overlap(chosen) {
      const used = new Uint16Array(DAYS);
      let n = 0;
      for (const o of chosen) o.all.forEach((bits, i) => { n += bitCount(bits & used[i]); used[i] |= bits; });
      return n;
    }

    clashes(a, b) {
      const out = [];
      a.all.forEach((bits, i) => {
        let both = bits & b.all[i];
        for (let p = 1; both; p++, both >>= 1) {
          if (!(both & 1)) continue;
          const first = p;
          while (both & 2) { both >>= 1; p++; }
          out.push({ week: Math.floor(i / 7), day: i % 7, first, last: p });
        }
      });
      return out;
    }

    show(plan, order) {
      const byName = new Map(plan.chosen.map((o) => [o.course, o]));
      const names = this.courses.map((c) => c.name).filter((n) => byName.has(n));
      const regular = [];
      const weeks = new Set();
      for (const n of names) {
        for (const x of byName.get(n).sections[0].lessons) {
          if (!x.one_off) regular.push(x);
          for (const [a, b] of x.weeks) for (let w = a; w <= b; w++) weeks.add(w);
        }
      }
      const keys = Object.keys(ORDERS);
      const clashes = [];
      names.forEach((a, i) => names.slice(i + 1).forEach((b) => {
        for (const spot of this.clashes(byName.get(a), byName.get(b))) clashes.push({ a, b, ...spot });
      }));
      const perWeek = (n) => (weeks.size ? Math.round((10 * n) / weeks.size) / 10 : 0);
      return {
        picks: names.map((n) => ({ course: n, sections: byName.get(n).sections })),
        best_at: plan.best_at.sort((a, b) => (b === order) - (a === order) || keys.indexOf(a) - keys.indexOf(b)),
        days: [...new Set(regular.map((x) => x.day))].sort(),
        days_per_week: perWeek(plan.score.days), gaps_per_week: perWeek(plan.score.gaps),
        earliest: regular.length ? Math.min(...regular.map((x) => x.first)) : null, clashes,
      };
    }

    explain() {
      const every = [...this.rules(), ...this.courses.map((c) => ({ kind: 'course', value: c.name }))];
      let core = [...every];
      for (const rule of every) {
        const rest = core.filter((r) => r !== rule);
        if (!this.possible(rest)) core = rest;
      }
      const tooMuch = (first) => {
        const kept = [];
        const rank = (r) => ((r.kind === 'course') === (first === 'course') ? 0 : 1);
        for (const rule of [...every].sort((a, b) => rank(a) - rank(b))) {
          if (this.possible([...kept, rule])) kept.push(rule);
        }
        return every.filter((r) => !kept.includes(r));
      };
      const names = core.filter((r) => r.kind === 'course').map((r) => r.value);
      const pairs = [];
      if (names.length === 2 && core.length === 2) {
        for (const x of this.options.get(names[0])) {
          for (const y of this.options.get(names[1])) {
            const [spot] = this.clashes(x, y);
            const label = (o) => o.sections[0].number || o.sections[0].id;
            if (spot) pairs.push({ a: label(x), b: label(y), ...spot });
          }
        }
      }
      return {
        because: core, minimal: true,
        fixes: core.filter((r) => this.possible(every.filter((x) => x !== r))),
        drop: tooMuch('course'), drop_courses: tooMuch('wish'), pairs: pairs.slice(0, 12),
      };
    }

    solve(order) {
      let { plans, found } = this.best(false);
      let blocked = null;
      if (!plans.length && this.courses.length) {
        blocked = this.explain();
        plans = this.best(true).plans;
        found = 0;
      }
      const shown = plans.map((p) => this.show(p, order));
      if (order) shown.sort((a, b) => b.best_at.includes(order) - a.best_at.includes(order));
      // Bỏ cách trông y như cách đứng trước: cùng các ngày, giờ bắt đầu và giờ trống.
      const looks = new Set();
      const distinct = shown.filter((p) => {
        const look = JSON.stringify([p.days, p.earliest, p.gaps_per_week, p.clashes.length]);
        return !looks.has(look) && looks.add(look);
      });
      return { plans: distinct, found, exhaustive: true, blocked };
    }
  }

  function* combinations(items, count, from = 0) {
    if (!count) { yield []; return; }
    for (let i = from; i <= items.length - count; i++) {
      for (const rest of combinations(items, count - 1, i + 1)) yield [items[i], ...rest];
    }
  }

  /// Sửa lịch đang xem mà động tới ít môn nhất. Một cách xếp là Map: tên môn -> lựa chọn.
  class Changes {
    constructor(planner, keys, keep, shown, focus) {
      this.planner = planner;
      this.keys = keys;
      this.order = ORDERS[focus || 'fewest_days'];
      this.rules = planner.rules();
      const has = (o, ids) => o.sections.some((s) => ids.has(s.id));
      this.kept = new Map(keys.map((k) => {
        const all = planner.options.get(k);
        const mine = all.filter((o) => has(o, keep));
        return [k, mine.length ? mine : all];
      }));
      this.shown = new Map();
      for (const k of keys) for (const o of planner.options.get(k)) if (has(o, shown)) this.shown.set(k, o);
      this.now = null;
      this.loose = false;
    }

    rank(picked) { return this.order(scoreOf(merged(picked.values()))); }

    walk(pools, rules, visit, loose) {
      this.planner.search([...pools.values()], rules, (chosen) => {
        const byCourse = new Map(chosen.map((o) => [o.course, o]));
        return visit(new Map([...pools.keys()].map((k) => [k, byCourse.get(k)])));
      }, loose);
    }

    first(pools, loose = false) {
      let got = null;
      this.walk(pools, this.rules, (picked) => { got = picked; return true; }, loose);
      return got;
    }

    best(pools, rules, loose) {
      let best = null;
      let rank = null;
      this.walk(pools, rules, (picked) => {
        const mine = this.rank(picked);
        if (!best || less(mine, rank)) { best = picked; rank = mine; }
        return false;
      }, loose);
      return best;
    }

    nearest(pools, loose = false) {
      if (!this.first(pools, loose)) return null;
      const fixed = new Map([...this.shown].filter(([k, o]) => pools.get(k).includes(o)));
      for (let count = 0; count <= fixed.size; count++) {
        let best = null;
        let rank = null;
        for (const moved of combinations([...fixed.keys()], count)) {
          const got = this.best(new Map([...pools].map(([k, pool]) => [k, !fixed.has(k) ? pool
            : moved.includes(k) ? pool.filter((o) => o !== fixed.get(k)) : [fixed.get(k)]])), this.rules, loose);
          if (!got) continue;
          const mine = this.rank(got);
          if (!best || less(mine, rank)) { best = got; rank = mine; }
        }
        if (best) return best;
      }
      return null;
    }

    current() {
      const asShown = this.shown.size < this.keys.length ? null : this.best(
        new Map(this.keys.map((k) => [k, this.kept.get(k).filter((o) => o === this.shown.get(k))])), this.rules, true);
      this.now = asShown || this.nearest(this.kept) || this.nearest(this.kept, true);
      if (!this.now) return null;
      const chosen = [...this.now.values()];
      const plan = this.planner.show({ chosen, score: scoreOf(merged(chosen)), best_at: [] }, null);
      this.loose = plan.clashes.length > 0;
      this.shown = this.now;
      return plan;
    }

    choice(key, option) {
      const out = (state, moves = []) => ({
        classes: option.sections.map((s) => s.id), on: state === 'on', state: state === 'on' ? 'fit' : state,
        moves: moves.map(([course, o]) => ({ course, classes: o.sections.map((s) => s.id) })),
      });
      if (this.now && this.now.get(key) === option) return out('on');
      const pools = new Map(this.kept).set(key, [option]);
      const got = this.nearest(pools, this.loose);
      if (!got) return out(this.best(pools, [], this.loose) ? 'wish' : 'clash');
      const moves = [...got].filter(([k, o]) => k !== key && this.now && this.now.get(k) !== o);
      return out(moves.length ? 'move' : 'fit', moves);
    }

    unfit(others) {
      if (!this.now || this.loose) return [];
      return others.filter((key) => {
        const options = this.planner.options.get(key);
        const asShown = new Map([...this.now].map(([k, o]) => [k, [o]])).set(key, options);
        return !this.first(asShown) && !this.first(new Map(this.kept).set(key, options));
      });
    }
  }

  function plan(query, body) {
    const got = catalogue(body.year_id, body.semester_id);
    if (!got) return fail(404, 'term_not_offered');
    const keep = new Set(body.keep);
    const skip = new Set((body.skip || []).filter((id) => !keep.has(id)));
    const names = [...new Set(body.courses)];
    const missing = names.filter((n) => !got.courses.some((c) => c.name === n));
    if (missing.length) return fail(409, { code: 'course_not_offered', courses: missing });
    const all = got.courses.map((c) => ({ name: c.name, sections: c.sections.filter((s) => !skip.has(s.id)) }));
    const wanted = names.map((n) => all.find((c) => c.name === n));
    const others = all.filter((c) => !names.includes(c.name));
    const chosen = wanted.map(({ name, sections }) => {
      const kept = sections.filter((s) => keep.has(s.id));
      return { name, sections: kept.length ? kept : sections };
    });
    const w = body.wishes || {};
    const wishes = {
      days_off: w.days_off || [], first: w.first || 1, last: w.last || PERIODS,
      max_per_day: w.max_per_day == null ? null : w.max_per_day,
      busy: (w.busy || []).map((b) => ({ day: b.day == null ? null : b.day, first: b.first, last: b.last })),
    };
    const focus = query.get('focus');
    const out = new Planner(chosen, wishes).solve(focus);
    const shown = new Set(body.shown && body.shown.length ? body.shown
      : out.plans.length ? out.plans[0].picks.map((p) => p.sections[0].id) : []);
    const planner = new Planner([...wanted, ...others], wishes);
    const changes = new Changes(planner, names, keep, shown, focus);
    const current = changes.current();
    return json({ data: { ...out, current,
      choices: names.map((n) => ({ course: n, options: planner.options.get(n).map((o) => changes.choice(n, o)) })),
      unfit: changes.unfit(others.map((c) => c.name)) } });
  }

  // Đọc mong muốn: các mẫu câu thường gặp của app/domain/plan_wishes.py.
  const minutes = (t) => { const [h, m] = t.split(':'); return h * 60 + Number(m); };
  const TIMES = Array.from({ length: PERIODS }, (_, i) => {
    const p = portal['/periods'].data[i];
    return p ? [minutes(p.start_time), minutes(p.end_time)] : [1440, 1440];
  });
  const DAY_WORDS = { hai: 0, ba: 1, tu: 2, nam: 3, sau: 4, bay: 5, mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };
  function readWishes(text) {
    const src = text.normalize('NFC');
    const words = fold(src.toLowerCase().replace(/(^|[^\p{L}])tối(?!\s*đa)(?!\p{L})/gu, '$1dem'));
    const clauses = [];
    const cut = /[;\n.!?]+|,(?!\s*[2-7]\s*(?:,|va\b|and\b|&|$))|\bnhung\b|\bbut\b|\bva\b(?=\s+(?:khong|nghi|ban|chi|toi da|tranh|ve|it|muon))|\band\b(?=\s+(?:no|not|only|at most|finish|start))/g;
    let at = 0;
    for (const m of words.matchAll(cut)) { clauses.push([words.slice(at, m.index), src.slice(at, m.index)]); at = m.index + m[0].length; }
    clauses.push([words.slice(at), src.slice(at)]);
    const rules = [];
    const unclear = [];
    let focus = null;
    let avoiding = false;
    const add = (kind, value) => rules.push({ kind, value });
    const clock = (m) => {
      let h = Number(m[2]);
      if (/pm|chieu|dem/.test(m[4] || '') && h < 12) h += 12;
      else if (!m[4] && h >= 1 && h <= 5) h += 12;
      return h * 60 + Number(m[3] || 0);
    };
    for (const [raw, original] of clauses) {
      const c = raw.trim();
      if (!c) continue;
      if (/\b(it|giam) (ngay|buoi)|don (lich|vao it ngay)|few(er|est) days/.test(c)) { focus = 'fewest_days'; continue; }
      if (/\b(it|khong|dung) (co )?(tiet trong|gio trong|cho lau|lung)|lien (tiet|nhau|mach)|\b(no|fewer|fewest) gaps/.test(c)) { focus = 'fewest_gaps'; continue; }
      if (/\bdan (deu|trai)|moi ngay it|\bspread\b/.test(c)) { focus = 'lightest_days'; continue; }
      const most = c.match(/\b(?:toi da|khong qua|nhieu nhat|at most|max(?:imum)?|no more than)\s*(\d{1,2}|mot|hai|ba|bon)\s*(tiet|buoi|mon|ca|periods?|classes|class)/);
      if (most) {
        const n = ({ mot: 1, hai: 2, ba: 3, bon: 4 }[most[1]] || Number(most[1])) * (/^(tiet|period)/.test(most[2]) ? 1 : 3);
        add('max_per_day', Math.min(n, PERIODS));
        continue;
      }
      const days = [];
      let rest = c.replace(/\b(?:thu\s*([2-7]|hai|ba|tu|nam|sau|bay)|t([2-7])|(chu nhat|cn)|(mon|tue|wed|thu|fri|sat|sun)(?:day|s|sday|nesday|rsday|urday|days)?)\b((?:\s*(?:,|va|and|&)\s*[2-7]\b(?!\s*(?:h|gio|tiet|:)))*)/g,
        (_, a, b, sun, en, more) => {
          const word = a || b;
          days.push(sun ? 6 : word ? (/\d/.test(word) ? word - 2 : DAY_WORDS[word]) : DAY_WORDS[en]);
          for (const d of more.match(/[2-7]/g) || []) days.push(d - 2);
          return ' ';
        });
      let hours = null;
      const side = rest.match(/\b(truoc|before|som hon|sau|after|tre hon|muon hon|qua|tu|from)\s*(?:luc\s*)?(\d{1,2})\s*(?:h|gio|g|:|(?=\s*[ap]m))\s*(\d{2})?\s*(am|pm|sang|chieu|dem)?/);
      const lessons = rest.match(/\b(?:tiet|periods?)\s*(\d{1,2})(?:\s*(?:den|toi|-|–|to)\s*(?:tiet\s*)?(\d{1,2}))?/);
      if (side) {
        const t = clock(side);
        const early = /truoc|before|som hon/.test(side[1]);
        const from = TIMES.findIndex((p) => p[0] >= t) + 1 || PERIODS + 1;
        const until = TIMES.filter((p) => p[1] <= t).length;
        if (early && /\b(ve|xong|ket thuc|tan|finish|done|end|home)\b/.test(rest)) { add('last', Math.max(until, 1)); avoiding = false; continue; }
        if (!early && /\b(bat dau|vao hoc|start|begin)\b/.test(rest)) { add('first', Math.min(from, PERIODS)); avoiding = false; continue; }
        hours = early ? [1, from - 1] : [until + 1, PERIODS];
      } else if (lessons) hours = [Number(lessons[1]), Number(lessons[2] || lessons[1])];
      else if (/\b(sang|mornings?)\b/.test(rest)) hours = [1, 6];
      else if (/\b(chieu|afternoons?)\b/.test(rest)) hours = [7, 10];
      else if (/\b(dem|evenings?|nights?)\b/.test(rest)) hours = [11, PERIODS];
      const only = /\bchi\b|\bonly\b/.test(c);
      if (/\b(nghi|khong|tranh|ban|off|di lam|lam them|co viec|tru|no|not|avoid|free|busy|work|don'?t)\b/.test(c)) avoiding = true;
      if ((!days.length && !hours) || (!only && !avoiding) || (hours && (hours[0] < 1 || hours[0] > hours[1] || hours[1] > PERIODS))
        || (only && days.length && hours)) { unclear.push(original.trim()); continue; }
      if (only && days.length) for (let d = 0; d < 7; d++) { if (!days.includes(d)) add('day_off', d); }
      else if (only) { if (hours[0] > 1) add('first', hours[0]); if (hours[1] < PERIODS) add('last', hours[1]); }
      else if (days.length && !hours) days.forEach((d) => add('day_off', d));
      else if (days.length) days.forEach((d) => add('busy', { day: d, first: hours[0], last: hours[1] }));
      else if (hours[0] === 1) add('first', Math.min(hours[1] + 1, PERIODS));
      else if (hours[1] === PERIODS) add('last', hours[0] - 1);
      else add('busy', { day: null, first: hours[0], last: hours[1] });
    }
    const seen = new Set();
    const once = rules.filter((r) => { const k = JSON.stringify(r); return seen.has(k) ? false : seen.add(k); });
    return json({ data: { rules: once, guessed: [], focus, unclear } });
  }

  // ---------------------------------------------------------------- tệp tải về
  let calendarText = '';
  const stamp = (t) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, '');
  function examCalendar() {
    const { exams } = portal['/exams'].data;
    calendarText = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VIA//Prototype//VI',
      ...exams.flatMap((e) => {
        const start = Date.parse(e.starts_at);
        return ['BEGIN:VEVENT', `UID:exam-${e.class_id}@prototype`, `DTSTAMP:${stamp(Date.now())}`,
          `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + e.minutes * 6e4)}`,
          `SUMMARY:Thi ${e.module_name}`, `LOCATION:Phòng ${e.room}`, `DESCRIPTION:Số báo danh ${e.seat}`, 'END:VEVENT'];
      }), 'END:VCALENDAR', ''].join('\r\n');
    return json({ data: { path: '/portal/calendar/prototype.ics', events: exams.length } });
  }
  // Lịch học cả kỳ (của mình, hoặc của một phòng): mỗi tuần một sự kiện, giờ Việt Nam.
  function classCalendar(rows, yearId) {
    const term = portal['/term'].data;
    const year = portal['/academic-years'].data.find((y) => y.id === yearId);
    const first = Date.parse(`${(year && year.start_date) || term.year_start_date}T00:00:00+07:00`);
    const periods = Object.fromEntries(portal['/periods'].data.map((p) => [p.period, p]));
    const clock = (text) => { const [h, m] = text.split(':').map(Number); return (h * 60 + m) * 6e4; };
    const events = rows.flatMap((r) => (String(r.week).match(/\d+/g) || []).map((week) => {
      const day = first + ((week - 1) * 7 + r.day - 2) * 864e5;
      return ['BEGIN:VEVENT', `UID:${r.class_id || r.class_code}-${r.day}-${r.start_period}-${week}@prototype`,
        `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(day + clock(periods[r.start_period].start_time))}`,
        `DTEND:${stamp(day + clock(periods[r.end_period].end_time))}`, `SUMMARY:${r.module_name}`,
        `LOCATION:${r.room_name || ''}`, 'END:VEVENT'];
    }));
    if (!events.length) return fail(404, 'no_classes');
    calendarText = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VIA//Prototype//VI', ...events.flat(),
      'END:VCALENDAR', ''].join('\r\n');
    return json({ data: { path: '/portal/calendar/prototype.ics', events: events.length } });
  }
  const realOpen = window.open.bind(window);
  window.open = (url, ...rest) => {
    const transcript = String(url).includes('/api/portal/transcript/files/');
    if (!transcript && !String(url).includes('/api/portal/calendar/')) return realOpen(url, ...rest);
    const a = document.createElement('a');
    a.href = transcript ? 'prototype-transcript.pdf'
      : URL.createObjectURL(new Blob([calendarText], { type: 'text/calendar' }));
    a.download = transcript ? 'bang-diem-mau.pdf' : 'lich-via.ics';
    a.click();
    return window;
  };

  // ---------------------------------------------------------------- đường dẫn
  const settings = () => ({ ...DATA.settings, ...JSON.parse(keep.get('settings') || '{}') });

  // ---------------------------------------------------------------- trang đang chờ API của trường
  const clash = (a, b) => a.lessons.some((x) => b.lessons.some((y) => x.day === y.day
    && x.first <= y.last && y.first <= x.last
    && x.weeks.some(([p, q]) => y.weeks.some(([r, s]) => p <= s && r <= q))));

  function register({ add = [], drop = [] }) {
    const data = portal['/registration'].data;
    const mine = new Set(data.registered);
    const find = (id) => {
      for (const course of data.courses) {
        const section = course.sections.find((s) => s.id === id);
        if (section) return { course, section };
      }
      return null;
    };
    const leave = (id) => { if (mine.delete(id)) find(id).section.enrolled -= 1; };
    drop.forEach(leave);
    const failed = [];
    for (const id of add) {
      if (mine.has(id)) continue;
      const got = find(id);
      const no = (reason) => failed.push({ class_id: id, reason });
      if (!got) { no('not_offered'); continue; }
      const { course, section } = got;
      const old = course.sections.find((s) => mine.has(s.id));
      const others = [...mine].filter((x) => !old || x !== old.id).map(find);
      const credits = others.reduce((n, o) => n + o.course.credits, 0) + course.credits;
      if (section.enrolled >= section.capacity) no('section_full');
      else if (others.some((o) => clash(o.section, section))) no('clash');
      else if (credits > data.max_credits) no('over_credits');
      else {
        if (old) leave(old.id);
        mine.add(id);
        section.enrolled += 1;
      }
    }
    data.registered = [...mine];
    return json({ data: { failed } });
  }

  async function payTuition() {
    await wait(900);
    const notice = portal['/tuition'].data.notice;
    const { due, fee } = notice.current;
    if (due > 0) {
      const paid = { ...notice.current, af: fee, due: 0, status: 'paid' };
      notice.current = paid;
      const same = portal['/tuition-notices'].data.find((n) => n.notification_id === notice.notification_id);
      if (same) same.current = paid;
      const payments = portal['/tuition/payments'].data;
      payments.unshift({ ...payments[0], id: 99, date: '2026-12-28', amount: due });
    }
    return json({ data: { received: true } });
  }

  function portalRoute(method, path, query, body) {
    if (path === '/registration' && method === 'POST') return register(body);
    if (path === '/exams/calendar') return examCalendar();
    if (path === '/schedule/calendar') return classCalendar(portal['/schedule'].data, portal['/term'].data.year_id);
    if (path === '/timetable/calendar') {
      const rows = portal['/timetable'][`${body.year_id}-${body.semester_id}`] || [];
      return classCalendar(rows.filter((r) => r.room_id === body.room_id), body.year_id);
    }
    if (path === '/transcript/export') return json({ data: { path: '/portal/transcript/files/prototype.pdf' } });
    if (path === '/tuition/transfer/check') return payTuition();
    if (path.startsWith('/evaluations/') && method === 'POST') {
      const [, , period, id] = path.split('/').map(Number);
      const item = portal['/evaluations'].data.periods.find((p) => p.period_id === period)
        ?.classes.find((c) => c.class_id === id);
      if (!item) return fail(404, 'evaluation_closed');
      for (const a of body.answers) {
        const q = portal[path].data.questions.find((x) => x.id === a.question_id);
        if (q) { q.option_id = a.option_id ?? null; q.answer = a.text || null; }
      }
      item.submitted = true;
      return empty();
    }
    if (path === '/refresh') return empty();
    if (path === '/news') return news(query);
    if (path.startsWith('/notifications')) return notifications(method, path, query, body);
    if (path === '/timetable') return timetable(query);
    if (path === '/utilities/rooms') return freeRooms(query);
    if (path === '/utilities/plan') return plan(query, body);
    if (path === '/utilities/plan/wishes') return readWishes(body.text);
    if (path === '/utilities/plan/courses') {
      const key = query.get('year_id') ? `${query.get('year_id')}-${query.get('semester_id')}` : '';
      return json(portal[path][key] || { detail: 'term_not_offered' }, portal[path][key] ? 200 : 404);
    }
    if (path === '/utilities/deadlines/remind') {
      const item = portal['/utilities/deadlines'].data.items.find((i) => i.id === body.id);
      if (item) item.picked_on = body.on ? new Date().toISOString().slice(0, 10) : null;
      return empty();
    }
    if (path === '/schedule') return json({ data: portal[path].data.filter((r) => inWeek(r, query.get('week'))) });
    if (path === '/rooms') {
      const q = fold(query.get('q') || '');
      return json({ data: portal[path].data.filter((r) => fold(r.name).includes(q)) });
    }
    if (path.startsWith('/news/') && path !== '/news/categories') {
      const item = portal['/news'].find((n) => n.id === path.slice(6));
      return item ? json({ data: item }) : fail(404, 'news_not_found');
    }
    return portal[path] ? json(portal[path]) : fail(404, 'not_found');
  }

  // Robot mẫu: ngừng ghép thì mất các câu đã hỏi, mã 6 số nào cũng ghép lại được.
  function robots(method, body) {
    const mine = DATA.robot;
    if (method === 'DELETE') { mine.robots = []; mine.turns = []; return empty(); }
    if (method === 'POST') {
      if (!/^\d{6}$/.test(body.code)) return fail(404, 'wrong_code');
      mine.robots = [{ id: 'mau00001', connected: true }];
    }
    return json(mine);
  }

  async function respond(method, path, query, body) {
    if (path === '/updates/current') return json({ update: null });
    if (path === '/updates/stream') {
      let timer;
      return new Response(new ReadableStream({
        start(out) {
          const ping = () => out.enqueue(new TextEncoder().encode(': ping\n\n'));
          ping();
          timer = setInterval(ping, 15000);
        },
        cancel() { clearInterval(timer); },
      }), { headers: { 'content-type': 'text/event-stream' } });
    }
    await wait(140);
    if (path === '/auth/login') {
      await wait(350);
      if (body.username.trim() !== DATA.student || body.password !== DATA.password) return fail(401, 'invalid_credentials');
      setSignedIn(true);
      return json(tokens());
    }
    if (path === '/auth/refresh') return signedIn() ? json(tokens()) : fail(401, 'no_session');
    if (path === '/auth/logout') { setSignedIn(false); return empty(); }
    if (path === '/me/photo') return realFetch('prototype-photo.png');
    if (path === '/me/settings') {
      if (method !== 'GET') {
        const next = settings();
        for (const [k, v] of Object.entries(body)) if (v != null) next[k] = v;
        keep.set('settings', JSON.stringify(next));
        showBadge();
      }
      return json(settings());
    }
    if (path === '/me/password') {
      if (body.current !== DATA.password) return fail(400, 'wrong_password');
      DATA.password = body.new;
      return empty();
    }
    if (path === '/me/robots') return robots(method, body);
    if (path === '/me/push') return json({ public_key: null });
    if (path.startsWith('/me/push/')) return empty();
    if (path === '/me/study-data/export') return json({ ...DATA.study, items: portal['/transcript'].data.semesters });
    if (path.startsWith('/me/study-data')) {
      if (method === 'DELETE') Object.assign(DATA.study, { consented: false, kinds: [], synced_at: null });
      if (method === 'PUT') Object.assign(DATA.study, copy(firstStudy));
      return json(DATA.study);
    }
    if (path === '/chat') return chat(body);
    if (path.startsWith('/chat/jobs/')) { delete running[path.split('/')[3]]; return empty(); }
    if (path.startsWith('/conversations')) return conversations(method, path, body);
    if (path.startsWith('/portal/')) return portalRoute(method, path.slice(7), query, body);
    return fail(404, 'not_found');
  }
  const firstStudy = copy(DATA.study);

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url || String(input), location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, init);
    let body = null;
    try { if (init.body) body = JSON.parse(await new Response(init.body).text()); } catch (_) {}
    return respond((init.method || 'GET').toUpperCase(), url.pathname.slice(4), url.searchParams, body);
  };
})();
