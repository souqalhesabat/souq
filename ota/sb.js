'use strict';
/* طبقة الاتصال بـ Supabase — REST بدون مكتبات. المفتاح هنا هو الـ publishable (عام بطبيعته)، الحماية الحقيقية في سياسات RLS. */
const SB = (function () {
  const URL_ = 'https://dcacjzxkhcizjcuvawkf.supabase.co';
  const KEY_ = 'sb_publishable_8qiuarvCLLeUrTrDDBQ4tA_VTeBHRvK';
  const SK = 'souq_sb_session';
  let S = null;
  try { S = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) { }
  function keep(s) { S = s; try { s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK); } catch (e) { } }
  async function raw(path, o) {
    o = o || {};
    const h = Object.assign({ apikey: KEY_, 'Content-Type': 'application/json' }, o.headers || {});
    if (S && S.access_token) h.Authorization = 'Bearer ' + S.access_token;
    const r = await fetch(URL_ + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body).replace(/https?:\/\/[^"\\\s]*?\/storage\/v1\/object\/sign\/([a-z-]+)\/([^"\\\s?]+)\?token=[^"\\\s]*/g, function (m, bk, pa) { return URL_ + '/storage/v1/object/public/' + bk + '/' + pa; }) : undefined });
    let j = null; const t = await r.text(); try { j = t ? JSON.parse(t) : null; } catch (e) { j = t; }
    return { ok: r.ok, status: r.status, data: j };
  }
  async function req(path, o) {
    let r = await raw(path, o);
    if (r.status === 401 && S && S.refresh_token && !(o && o._retry)) {
      if (await refresh()) r = await raw(path, Object.assign({}, o, { _retry: 1 }));
    }
    return r;
  }
  async function refresh() {
    const r = await fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY_, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: S.refresh_token }) });
    if (!r.ok) { keep(null); return false; }
    keep(await r.json()); return true;
  }
  function errMsg(r) {
    const d = r.data || {}, c = d.error_code || d.code || '', m = String(d.msg || d.message || d.error_description || '');
    if (c === 'invalid_credentials') return 'البيانات غلط';
    if (c === 'email_not_confirmed') return 'لازم تأكد الإيميل الأول';
    if (c === 'user_already_exists' || /already/i.test(m)) return 'الإيميل ده مستخدم بالفعل';
    if (c === 'over_email_send_rate_limit' || r.status === 429) return 'محاولات كتير، جرّب بعد شوية';
    if (c === 'weak_password') return 'كلمة السر ضعيفة';
    return 'حصلت مشكلة في الاتصال بالسيرفر';
  }
  return {
    url: URL_,
    session: () => S, url: URL_, key: KEY_,
    uid: () => S && S.user && S.user.id,
    signedIn: () => !!(S && S.access_token),
    async signUp(email, pass, display, extra) {
      const r = await raw('/auth/v1/signup', { method: 'POST', body: { email: email, password: pass, data: Object.assign({ display_name: display || '' }, extra || {}) } });
      if (!r.ok) return { ok: false, error: errMsg(r) };
      if (r.data && r.data.access_token) { keep(r.data); return { ok: true, confirmed: true }; }
      return { ok: true, confirmed: false };
    },
    async signIn(email, pass) {
      const r = await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email, password: pass } });
      if (!r.ok) return { ok: false, error: errMsg(r) };
      keep(r.data); return { ok: true };
    },
    async signOut() { try { await req('/auth/v1/logout', { method: 'POST' }); } catch (e) { } keep(null); },
    async updatePassword(pw) { const r = await req('/auth/v1/user', { method: 'PUT', body: { password: pw } }); return { ok: r.ok, error: r.ok ? '' : (/weak|short|characters/i.test(JSON.stringify(r.data || '')) ? 'كلمة السر ضعيفة' : errMsg(r)) }; },
    async recoverAccount(identifier, code, pw) {
      try {
        const r = await fetch(URL_ + '/functions/v1/recover_account', { method: 'POST', headers: { apikey: KEY_, 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier: identifier, code: code, new_password: pw }) });
        let j = null; try { j = await r.json(); } catch (e) { }
        return j && j.ok ? { ok: true, code: j.new_recovery_code } : { ok: false, error: (j && j.error) || 'error' };
      } catch (e) { return { ok: false, error: 'network' }; }
    },
    async resetPassword(email) { const r = await raw('/auth/v1/recover', { method: 'POST', body: { email: email } }); return { ok: r.ok, error: r.ok ? '' : errMsg(r) }; },
    /* كود الإيميل: التحقق بكود 6 أرقام (تسجيل أو استرجاع) */
    async verifyOtp(email, token, type) {
      const r = await raw('/auth/v1/verify', { method: 'POST', body: { type: type || 'signup', token: String(token || '').trim(), email: String(email || '').trim().toLowerCase() } });
      if (!r.ok) return { ok: false, error: errMsg(r) };
      if (r.data && r.data.access_token) keep(r.data);
      return { ok: true };
    },
    /* جداول */
    async select(table, query) { const r = await req('/rest/v1/' + table + (query ? '?' + query : '')); return r.ok ? { ok: true, rows: r.data } : { ok: false, error: errMsg(r), status: r.status }; },
    async insert(table, row) { const r = await req('/rest/v1/' + table, { method: 'POST', headers: { Prefer: 'return=representation' }, body: row }); return r.ok ? { ok: true, row: Array.isArray(r.data) ? r.data[0] : r.data } : { ok: false, error: errMsg(r), status: r.status, data: r.data }; },
    async upsert(table, row, conflict) { const r = await req('/rest/v1/' + table + '?on_conflict=' + conflict, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: row }); return r.ok ? { ok: true } : { ok: false, error: errMsg(r), status: r.status }; },
    async insertQ(table, row) { const r = await req('/rest/v1/' + table, { method: 'POST', headers: { Prefer: 'return=minimal' }, body: row }); return { ok: r.ok, error: r.ok ? '' : errMsg(r), status: r.status }; },
    async update(table, match, patch) { const r = await req('/rest/v1/' + table + '?' + match, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: patch }); return r.ok ? { ok: true, rows: r.data } : { ok: false, error: errMsg(r), status: r.status }; },
    async del(table, match) { const r = await req('/rest/v1/' + table + '?' + match, { method: 'DELETE' }); return { ok: r.ok, error: r.ok ? '' : errMsg(r) }; },
    async rpc(fn, args) { const r = await req('/rest/v1/rpc/' + fn, { method: 'POST', body: args || {} }); return r.ok ? { ok: true, data: r.data } : { ok: false, error: errMsg(r), status: r.status }; },
    async sign(bucket, paths) {
      const r = await fetch(URL_ + '/storage/v1/object/sign/' + bucket, { method: 'POST', headers: { apikey: KEY_, Authorization: 'Bearer ' + (S && S.access_token), 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 3600, paths: paths }) });
      if (!r.ok) return null; const j = await r.json(); const out = {};
      (j || []).forEach(function (x) { if (x && x.path && x.signedURL && !x.error) out[x.path] = URL_ + '/storage/v1' + x.signedURL; });
      return out;
    },
    async upload(bucket, file, name) {
      const path = SB.uid() + '/' + Date.now() + '-' + (name || 'f');
      const r = await fetch(URL_ + '/storage/v1/object/' + bucket + '/' + path, { method: 'POST', headers: { apikey: KEY_, Authorization: 'Bearer ' + (S && S.access_token), 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' }, body: file });
      if (!r.ok) return { ok: false, error: 'فشل رفع الملف' };
      return { ok: true, url: URL_ + '/storage/v1/object/public/' + bucket + '/' + path };
    },
    async putObject(bucket, path, file) {
      const r = await fetch(URL_ + '/storage/v1/object/' + bucket + '/' + path, { method: 'POST', headers: { apikey: KEY_, Authorization: 'Bearer ' + (S && S.access_token), 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'true' }, body: file });
      return { ok: r.ok };
    },
    /* Realtime: تغييرات الجداول بتوصل فوراً. cb(table) */
    realtime(tables, cb) {
      let ws = null, ref = 1, hb = null, dead = false, retry = 1000;
      const send = (topic, event, payload) => { try { ws.send(JSON.stringify({ topic: topic, event: event, payload: payload || {}, ref: String(ref++) })); } catch (e) { } };
      function open() {
        if (dead) return;
        try { ws = new WebSocket(URL_.replace('https://', 'wss://') + '/realtime/v1/websocket?apikey=' + KEY_ + '&vsn=1.0.0'); } catch (e) { return; }
        ws.onopen = () => {
          retry = 1000;
          tables.forEach(t => send('realtime:db-' + t, 'phx_join', { config: { broadcast: { self: false }, presence: { key: '' }, postgres_changes: [{ event: '*', schema: 'public', table: t }] }, access_token: S && S.access_token }));
          hb = setInterval(() => send('phoenix', 'heartbeat', {}), 25000);
        };
        ws.onmessage = ev => { try { const m = JSON.parse(ev.data); if (m.event === 'postgres_changes') cb(m.payload && m.payload.data && m.payload.data.table); } catch (e) { } };
        ws.onclose = () => { clearInterval(hb); if (!dead) { setTimeout(open, retry); retry = Math.min(retry * 2, 30000); } };
        ws.onerror = () => { try { ws.close(); } catch (e) { } };
      }
      open();
      return { stop() { dead = true; clearInterval(hb); try { ws.close(); } catch (e) { } }, refreshToken() { tables.forEach(t => send('realtime:db-' + t, 'access_token', { access_token: S && S.access_token })); } };
    },
    ping: async () => { try { const r = await raw('/auth/v1/health'); return r.ok; } catch (e) { return false; } }
  };
})();
