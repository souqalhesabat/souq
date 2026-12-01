'use strict';
/* مزامنة التطبيق مع Supabase: الحساب، البروفايلات، البوستات، التعليقات، اللايكات، الإشعارات.
   النسخة المحلية (DB) بتفضل كاش، والسيرفر هو المصدر. الدردشات في مرحلة لاحقة. */
const SYNC = (function () {
  const UU = /^[0-9a-f]{8}-[0-9a-f]{4}-/;
  const isU = id => UU.test(String(id || ''));
  const jt = s => { const t = Date.parse(s); return isNaN(t) ? Date.now() : t; };
  let lastReject = false, timer = null, busy = false, again = false, poll = null, lastPull = 0, st = { prof: '', myLikes: null, myPosts: null, myComments: null, sync: 0 };
  const K2 = { sell: 'account_sale', buy: 'request', service: 'service', request: 'request', social: 'service', general: 'service' };
  const T2 = { account_sale: 'sell', request: 'buy', service: 'service' };
  function pseudo(ident) {
    ident = String(ident || '').trim().toLowerCase();
    if (ident.indexOf('@') > 0) return ident;
    return 'p' + normPhone(ident) + '@souqalhesabat.app';
  }
  function enabled() { return typeof SB !== 'undefined' && navigator.onLine !== false; }
  function active() { return typeof SB !== 'undefined' && SB.signedIn() && DB && DB.session && DB.session === SB.uid(); }
  function isRemote(id) { return isU(id); }
  function dataToBlob(u) {
    try { const m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(u); if (!m) return null; const bin = m[2] ? atob(m[3]) : decodeURIComponent(m[3]); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: m[1] }); } catch (e) { return null; }
  }
  async function ensureUrl(v, bucket) {
    if (!v || /^https?:/.test(v)) return v || null;
    let b = null;
    if (/^idbv:/.test(v)) { try { b = await MDB.get(v.slice(5)); } catch (e) { b = null; } }
    else if (/^data:/.test(v)) b = dataToBlob(v);
    if (!b) return null;
    const ext = ((b.type || 'application/octet-stream').split('/')[1] || 'bin').split(';')[0].replace(/[^a-z0-9]/gi, '').slice(0, 5);
    const r = await SB.upload(bucket, b, 'm.' + ext);
    if (!r.ok) return null;
    if (/^image\//.test(b.type || '')) {
      await new Promise(z => setTimeout(z, 1800));
      try {
        const pm = r.url.match(/object\/public\/([a-z-]+)\/(.+)$/); const sg = pm ? await SB.sign(pm[1], [pm[2]]) : null;
        if (sg && !sg[pm[2]]) { lastReject = true; return null; }
        if (sg) { const h = await fetch(sg[pm[2]], { method: 'HEAD', cache: 'no-store' }); if (h.status === 404 || h.status === 400) { lastReject = true; return null; } }
      } catch (e) { }
    }
    return r.url;
  }
  /* ---------- فريمات الفيديو: 4 صور من الفيديو للفحص والمعاينة ---------- */
  function isVidSync(v) { return /^idbv:/.test(v || '') || /^data:video/.test(v || ''); }
  async function blobOfRef(v) {
    if (/^idbv:/.test(v || '')) { try { return await MDB.get(String(v).slice(5)); } catch (e) { return null; } }
    if (/^data:/.test(v || '')) return dataToBlob(v);
    return null;
  }
  function sampleFrames(file, n) {
    n = n || 4;
    return new Promise(resolve => {
      const out = []; let url = '';
      try { url = URL.createObjectURL(file); } catch (e) { resolve(out); return; }
      const v = document.createElement('video');
      v.preload = 'auto'; v.muted = true; v.playsInline = true; v.src = url;
      let fin = false;
      const finish = () => { if (fin) return; fin = true; try { URL.revokeObjectURL(url); } catch (e) { } resolve(out); };
      const grab = () => new Promise(res => {
        try {
          const w = v.videoWidth || 360, h = v.videoHeight || 640;
          const sc = Math.min(1, 720 / Math.max(w, h));
          const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
          c.toBlob(b => { if (b) out.push(b); res(); }, 'image/jpeg', 0.72);
        } catch (e) { res(); }
      });
      v.onloadedmetadata = async () => {
        const d = v.duration || 0;
        if (!d || !isFinite(d)) { finish(); return; }
        for (let i = 0; i < n; i++) {
          const t = Math.min(Math.max(d - 0.15, 0), Math.max(0.05, d * ((i + 0.5) / n)));
          await new Promise(res => {
            let done = false; const go = () => { if (done) return; done = true; res(); };
            v.addEventListener('seeked', go, { once: true });
            try { v.currentTime = t; } catch (e) { go(); }
            setTimeout(go, 1600);
          });
          await grab();
        }
        finish();
      };
      v.onerror = finish;
      setTimeout(finish, 12000);
    });
  }
  /* بيرفع الفيديو + 4 فريمات على <uid>/vf/<videoId>_<n>.jpg ويرجّع {url, path, frames} */
  async function uploadVideoFrames(file, bucket) {
    if (!file) return null;
    const ext = ((file.type || '').split('/')[1] || 'mp4').split(';')[0].replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'mp4';
    const up = await SB.upload(bucket, file, 'v.' + ext);
    if (!up.ok || !up.url) return null;
    const pm = up.url.match(/object\/public\/([a-z-]+)\/(.+)$/);
    const path = pm ? decodeURIComponent(pm[2]) : '';
    const vid = (path.split('/').pop() || '').replace(/\.[a-z0-9]+$/i, '') || ('v' + Date.now().toString(36));
    const frames = [];
    try {
      const fr = await sampleFrames(file, 4);
      for (let i = 0; i < fr.length; i++) {
        const fp = SB.uid() + '/vf/' + vid + '_' + (i + 1) + '.jpg';
        const r2 = await SB.putObject(bucket, fp, fr[i]);
        if (r2.ok) frames.push(fp);
      }
    } catch (e) { }
    return { url: up.url, path: path, frames: frames };
  }
  /* ---------- خرائط ---------- */
  function mapProfile(p) {
    const meta = p.meta || {};
    const old = DB.users.find(u => u.id === p.id);
    const u = old || { id: p.id, pass: '', stickers: [], msgPolicy: 'requests', services: '', links: [] };
    Object.assign(u, meta.u || {});
    Object.assign(u, { name: p.display_name || 'مستخدم', username: p.username, bio: p.bio || '', photo: p.avatar_url || (old && /^data:/.test(old.photo || '') ? old.photo : ''), banner: p.banner_url || (old && /^data:/.test(old.banner || '') ? old.banner : ''),
      verified: !!p.is_verified, banned: !!p.is_banned, isAdmin: !!p.is_admin, trusted: !!p.is_trusted, strikes: p.strikes || 0, warns: p.strikes || 0, banReason: p.banned_reason || '', createdAt: jt(p.created_at), page: p.account_type === 'page', cat: p.category || u.cat || '', nameAt: p.name_changed_at ? jt(p.name_changed_at) : u.nameAt, remote: true });
    if (!old) DB.users.push(u);
    return u;
  }
  function mapPost(r) {
    const meta = r.meta || {};
    return { id: r.id, authorId: r.author_id, type: meta.type || T2[r.kind] || 'general', platform: meta.platform || '', followers: meta.followers || '', country: meta.country || '',
      price: meta.price != null ? String(meta.price) : (r.price != null ? String(Number(r.price)) : ''), wa: '', fb: '', title: r.title, body: r.body || '', specs: meta.specs || null,
      media: (r.images || []).slice(), status: r.rejection_reason === 'media_violation' ? 'removed' : (r.status === 'live' ? 'approved' : r.status), pinnedAt: r.pinned_at ? Date.parse(r.pinned_at) : null, rej: r.rejection_reason || '', createdAt: jt(r.created_at), demo: false, sensitive: !!meta.sensitive,
      privacy: meta.privacy || 'public', flagged: !!r.is_flagged, zone: meta.zone || (meta.type === 'social' ? 'social' : undefined), repostOf: meta.repostOf || undefined, remote: true };
  }
  function priceNum(s) { const n = parseFloat(String(s || '').replace(/[^\d.]/g, '')); return isFinite(n) ? n : null; }
  /* ---------- سحب ---------- */
  async function pull(force) {
    if (!active() || (!force && Date.now() - lastPull < 4000)) return false; lastPull = Date.now();
    const me = SB.uid(); let changed = false;
    const [pr, po] = await Promise.all([SB.select('profiles', 'select=*&limit=2000'), SB.select('posts', 'select=*&order=created_at.desc&limit=400')]);
    if (!pr.ok || !po.ok) return false;
    pr.rows.forEach(p => { mapProfile(p); });
    if (pr.rows.length) { const pids = new Set(pr.rows.map(p => p.id)); const nb = (DB.users || []).length; DB.users = (DB.users || []).filter(u => pids.has(u.id)); if (DB.users.length !== nb) changed = true; }
    loadConfig();
    /* قصصي كلها (حية ومنتهية) عشان الهايلايتس */
    try {
      const ms2 = await SB.select('stories', 'author_id=eq.' + me + '&order=created_at.desc&limit=120');
      if (ms2.ok) { DB.myStoriesAll = (ms2.rows || []).map(r => { const med = r.media_url || ''; const k = (r.meta && r.meta.kind) || (r.meta && r.meta.x && r.meta.x.kind) || (med ? (/\.(mp4|mov|webm)(\?|$)/i.test(med) ? 'video' : 'image') : 'text'); return { id: r.id, userId: r.author_id, kind: k, media: med, text: r.text_content || '', createdAt: jt(r.created_at), audience: (r.meta && r.meta.audience) || 'public' }; }); }
    } catch (e) { }
    /* هايلايتس القصص */
    try {
      const h1 = await SB.select('profile_highlights', 'select=*&order=position.asc&limit=300');
      if (h1.ok) { DB.highlights = (h1.rows || []).map(r => ({ id: r.id, userId: r.user_id, title: r.title, cover: r.cover_url, pos: r.position, at: jt(r.created_at) })); changed = true; }
      const h2 = await SB.select('highlight_items', 'select=*&order=position.asc&limit=800');
      if (h2.ok) { DB.hlItems = (h2.rows || []).map(r => ({ id: r.id, hlId: r.highlight_id, userId: r.user_id, storyId: r.story_id, media: r.media_url, text: r.text_content, at: jt(r.story_created_at || r.created_at) })); changed = true; }
    } catch (e) { }
    /* سجل المخالفات (لو الجدول موجود) */
    try {
      const mu = pr.rows.find(p => p.id === me);
      if (mu && (mu.strikes || 0) > 0) {
        const sr = await SB.select('account_strikes', 'user_id=eq.' + me + '&select=id,source,created_at&order=created_at.desc&limit=20');
        if (sr.ok) { DB.strikeLog = (sr.rows || []).map(x => ({ userId: me, at: Date.parse(x.created_at) || Date.now() })); changed = true; }
      } else if (DB.strikeLog) { DB.strikeLog = []; }
    } catch (e) { }
    const rposts = po.rows, ids = rposts.map(p => p.id);
    const keep = new Set(rposts.map(p => p.id));
    const mineBefore = (DB.posts || []).filter(p => isU(p.id) && p.authorId === me).map(p => p.id);
    DB.posts = DB.posts.filter(p => !isU(p.id) || keep.has(p.id));
    rposts.forEach(r => { const m = mapPost(r), i = DB.posts.findIndex(p => p.id === r.id); if (i >= 0) { const o = DB.posts[i]; if (o.status === 'removed' && m.status === 'approved') m.status = 'removed'; if (m.status === 'removed' && o.status !== 'removed' && o.authorId === me) toast('بوستك اتشال: صورة مخالفة لمعايير المجتمع'); DB.posts[i] = Object.assign(o, m); } else DB.posts.push(m); });
    st.myPosts = new Set(rposts.filter(p => p.author_id === me).map(p => p.id));
    if (ids.length) {
      const q = 'post_id=in.(' + ids.join(',') + ')';
      const [cm, lk] = await Promise.all([SB.select('comments', 'select=*&' + q + '&order=created_at.asc&limit=3000'), SB.select('likes', 'select=*&' + q + '&limit=10000')]);
      if (cm.ok) {
        const set = new Set(cm.rows.map(c => c.id));
        DB.comments = DB.comments.filter(c => !(isU(c.id)) || set.has(c.id));
        cm.rows.forEach(c => { const mt = c.meta || {}, o = DB.comments.find(x => x.id === c.id); const n = { id: c.id, postId: c.post_id, userId: c.author_id, body: c.body, at: jt(c.created_at), parentId: mt.parentId || null, likes: o ? o.likes || [] : [] }; if (o) Object.assign(o, n); else DB.comments.push(n); });
        st.myComments = new Set(cm.rows.filter(c => c.author_id === me).map(c => c.id));
      }
      if (lk.ok) {
        const mine = new Set(), idset = new Set(ids);
        DB.likes = DB.likes.filter(l => !(idset.has(l.postId)) || !isU(l.userId));
        lk.rows.forEach(l => { DB.likes.push({ postId: l.post_id, userId: l.user_id, r: 'love' }); if (l.user_id === me) mine.add(l.post_id); });
        st.myLikes = mine;
      }
    }
    const nf = await SB.select('notifications', 'select=*&order=created_at.desc&limit=100');
    if (nf.ok) {
      DB.notifs = (DB.notifs || []).filter(n => !isU(n.id));
      st.nread = st.nread || new Set(); nf.rows.forEach(n => { if (n.read_at) st.nread.add(n.id); });
      nf.rows.forEach(n => { const pl = n.payload || {}; DB.notifs.push({ id: n.id, to: me, from: pl.actor_id || '', kind: n.kind === 'comment' ? 'comment' : n.kind, postId: pl.post_id || '', at: jt(n.created_at), read: !!n.read_at, title: n.title || '', body: n.body || '' }); });
    }
    try { await pullStories(); } catch (e) { console.warn('stories', e); }
    try { await pullRel(); } catch (e) { console.warn('rel', e); }
    try { await pullChats(); await pullPrefs(); } catch (e) { console.warn('chats', e); }
    try { await pullReacts(['story', 'comment']); } catch (e) { console.warn('reacts', e); }
    try { const pp = await SB.select('profile_private', 'select=phone&user_id=eq.' + me); const mu = DB.users.find(u => u.id === me); if (pp.ok && pp.rows[0] && mu && /^\d{8,15}$/.test(pp.rows[0].phone || '')) mu.phone = pp.rows[0].phone; } catch (e) { }
    try { purgeDemo(); } catch (e) { console.warn('purge', e); }
    try { await signDB(); } catch (e) { console.warn('sign', e); }
    st.sync = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { }
    return true;
  }
  /* حساب حقيقي = بيانات حقيقية بس: شيل أي بيانات تجريبية محلية */
  function purgeDemo() {
    const dead = new Set(DB.users.filter(u => u.demo && !isU(u.id)).map(u => u.id));
    const bad = (id) => dead.has(id);
    const n0 = DB.users.length + DB.posts.length + (DB.stories || []).length + DB.comments.length;
    DB.users = DB.users.filter(u => !(u.demo && !isU(u.id)));
    const meId = SB.uid();
    DB.posts = DB.posts.filter(p => !(p.demo || bad(p.authorId) || (!isU(p.id) && p.authorId !== meId && !isU(p.authorId))));
    DB.stories = (DB.stories || []).filter(x => !(x.demo || bad(x.userId)));
    DB.comments = DB.comments.filter(c => !(c.demo || bad(c.userId)));
    const pids = new Set(DB.posts.map(p => p.id));
    DB.comments = DB.comments.filter(c => pids.has(c.postId));
    DB.likes = DB.likes.filter(l => pids.has(l.postId) && !bad(l.userId));
    DB.saves = (DB.saves || []).filter(x => pids.has(x.postId));
    DB.follows = (DB.follows || []).filter(f => !bad(f.userId) && !bad(f.followerId));
    DB.blocks = (DB.blocks || []).filter(b => !bad(b.by) && !bad(b.userId));
    DB.notifs = (DB.notifs || []).filter(n => !bad(n.from));
    DB.chats = DB.chats.filter(c => !(isU(c.id) === false && ((c.a && bad(c.a)) || (c.b && bad(c.b)))));
    if (DB.groups) DB.groups = DB.groups.filter(g => isU(g.id) || !g.demo);
    DB.demo = false;
    return n0 !== DB.users.length + DB.posts.length + (DB.stories || []).length + DB.comments.length;
  }
  /* ---------- دفع ---------- */
  function rename(oldId, newId) {
    DB.posts.forEach(p => { if (p.id === oldId) p.id = newId; if (p.repostOf === oldId) p.repostOf = newId; });
    DB.comments.forEach(c => { if (c.postId === oldId) c.postId = newId; });
    DB.likes.forEach(l => { if (l.postId === oldId) l.postId = newId; });
    (DB.notifs || []).forEach(n => { if (n.postId === oldId) n.postId = newId; });
    (DB.saves || []).forEach(s => { if (s.postId === oldId) s.postId = newId; });
  }
  async function pushAll() {
    if (busy) { again = true; return; } if (!active()) return; busy = true;
    try {
      const me = SB.uid(), m = DB.users.find(u => u.id === me); let ch = false;
      if (m) {
        const sig = JSON.stringify([m.name, m.username, m.bio, m.cat, m.photo && m.photo.length, m.banner && m.banner.length, m.services, m.links, m.page, m.stickers && m.stickers.length, m.groupAdd, m.hideFollowers, m.hideFollowing, m.friendReqOn, m.followOn, m.showActivity, m.showFollowers, m.commentPolicy, m.mentionPolicy, m.msgPolicy, !!m.private]);
        if (sig !== st.prof) {
          const av = await ensureUrl(m.photo, 'avatars'), bn = await ensureUrl(m.banner, 'avatars');
          const patch = { display_name: m.name, bio: m.bio || '', category: m.cat || null, avatar_url: av, banner_url: bn, meta: { u: { services: m.services || '', links: m.links || [], dob: m.dob || '', gender: m.gender || '', city: m.city || '', country: m.country || '', showPhone: !!m.showPhone, showEmail: !!m.showEmail, groupAdd: m.groupAdd || 'all', hideFollowers: !!m.hideFollowers, hideFollowing: !!m.hideFollowing, friendReqOn: m.friendReqOn !== false, followOn: m.followOn !== false, showActivity: m.showActivity !== false, showFollowers: m.showFollowers !== false, commentPolicy: m.commentPolicy || 'all', mentionPolicy: m.mentionPolicy || 'all', msgPolicy: m.msgPolicy || 'requests', private: !!m.private } } };
          if (m.username) patch.username = m.username;
          if (m.nameAt) patch.name_changed_at = new Date(m.nameAt).toISOString();
          const r = await SB.update('profiles', 'id=eq.' + me, patch);
          if (r.ok) { st.prof = sig; if (av && av !== m.photo) { m.photo = av; ch = true; } if (bn && bn !== m.banner) { m.banner = bn; ch = true; } }
          else if (r.status === 409) { toast('اسم المستخدم محجوز على السيرفر، اختار غيره'); st.prof = sig; }
        }
      }
      for (const p of DB.posts.slice()) {
        if (p.authorId !== me || isU(p.id) || p.demo) continue;
        const imgs = []; lastReject = false; let metaVid = null;
        for (const x of (p.media || [])) {
          const ref = typeof x === 'string' ? x : (x && (x.src || x.url));
          if (isVidSync(ref)) {
            const vb = await blobOfRef(ref);
            const vup = vb ? await uploadVideoFrames(vb, 'post-media') : null;
            if (vup) { imgs.push(vup.url); metaVid = { path: vup.path, frames: vup.frames }; }
            else { const u2 = await ensureUrl(ref, 'post-media'); if (u2) imgs.push(u2); }
            continue;
          }
          const u = await ensureUrl(ref, 'post-media'); if (u) imgs.push(u);
        }
        if (lastReject) { p.status = 'removed'; ch = true; toast('خالفت الإرشادات — المحتوى اترفض'); continue; }
        const row = { author_id: me, kind: K2[p.type] || 'service', title: p.title || '—', body: p.body || '', price: priceNum(p.price), category: p.type, images: imgs, status: p.status === 'pending' ? 'pending' : 'live', is_flagged: !!p.flagged,
          meta: { type: p.type, price: p.price || '', sensitive: !!p.sensitive, privacy: p.privacy || 'public', specs: p.specs || null, zone: p.zone || '', repostOf: p.repostOf && isU(p.repostOf) ? p.repostOf : '', video: metaVid || undefined } };
        const r = await SB.insert('posts', row);
        if (r.ok) { rename(p.id, r.row.id); if (st.myPosts) st.myPosts.add(r.row.id); ch = true; }
        else if (r.status === 403 && /text_violation/.test(r.error || '')) {
          const lp0 = DB.posts.find(p => p.id === id); if (lp0) { lp0.status = 'removed'; lp0.rejected = 'text'; try { toast('خالفت الإرشادات — المحتوى اترفض'); } catch (e) { } }
        }
        else if (r.status === 403 || r.status === 401) { setTimeout(() => { pull(true).then(() => { try { render(); } catch (e) { } }); }, 600); }
      }
      for (const c of DB.comments.slice()) {
        if (c.userId !== me || isU(c.id) || !isU(c.postId)) continue;
        const r = await SB.insert('comments', { post_id: c.postId, author_id: me, body: c.body, meta: { parentId: c.parentId && isU(c.parentId) ? c.parentId : '', reply_to: c.parentId && isU(c.parentId) ? c.parentId : '' } });
        if (r.ok) { DB.comments.forEach(x => { if (x.parentId === c.id) x.parentId = r.row.id; }); c.id = r.row.id; if (st.myComments) st.myComments.add(c.id); ch = true; }
      }
      if (st.myLikes) {
        const nowL = new Set(DB.likes.filter(l => l.userId === me && isU(l.postId)).map(l => l.postId));
        for (const id of nowL) if (!st.myLikes.has(id)) { const r = await SB.insert('likes', { post_id: id, user_id: me }); if (r.ok || r.status === 409) st.myLikes.add(id); }
        for (const id of Array.from(st.myLikes)) if (!nowL.has(id) && DB.posts.some(p => p.id === id)) { const r = await SB.del('likes', 'post_id=eq.' + id + '&user_id=eq.' + me); if (r.ok) st.myLikes.delete(id); }
      }
      st.psig = st.psig || {};
      for (const p of DB.posts) {
        if (p.authorId !== me || !isU(p.id) || p.demo || p.status === 'removed') continue;
        const sg = JSON.stringify([p.title, p.body, p.price, p.sensitive, p.privacy, p.specs, p.zone, p.status]);
        if (st.psig[p.id] === undefined) { st.psig[p.id] = sg; continue; }
        if (st.psig[p.id] === sg) continue;
        const r = await SB.update('posts', 'id=eq.' + p.id, { title: p.title || '—', body: p.body || '', price: priceNum(p.price), status: p.status === 'pending' ? 'pending' : 'live', meta: { type: p.type, price: p.price || '', sensitive: !!p.sensitive, privacy: p.privacy || 'public', specs: p.specs || null, zone: p.zone || '', repostOf: p.repostOf && isU(p.repostOf) ? p.repostOf : '' } });
        if (r.ok) st.psig[p.id] = sg;
      }
      if (st.myPosts) for (const id of Array.from(st.myPosts)) { const lp = DB.posts.find(p => p.id === id); if (!lp || lp.status === 'removed') { const r = await SB.del('posts', 'id=eq.' + id); if (r.ok) st.myPosts.delete(id); } }
      if (st.myComments) for (const id of Array.from(st.myComments)) { if (!DB.comments.some(c => c.id === id)) { const r = await SB.del('comments', 'id=eq.' + id); if (r.ok) st.myComments.delete(id); } }
      if (await pushStories(me)) ch = true;
      await pushRel(me); await pushReacts(me);
      st.nread = st.nread || new Set();
      for (const n of (DB.notifs || [])) { if (isU(n.id) && n.read && !st.nread.has(n.id)) { const r = await SB.update('notifications', 'id=eq.' + n.id, { read_at: new Date().toISOString() }); if (r.ok) st.nread.add(n.id); } }
      if (await pushChats(me)) ch = true;
      try { await pushPrefs(me); } catch (e) { console.warn('prefs', e); }
      if (await pushGroups(me)) ch = true;
      if (ch) { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } }
    } catch (e) { console.warn('sync push', e); }
    busy = false; if (again) { again = false; sched(); }
  }
  function sched() { if (!active()) return; clearTimeout(timer); timer = setTimeout(pushAll, 700); }

  /* ---------- الدردشات الخاصة ---------- */
  const MSG_SKIP = { id: 1, from: 1, body: 1, at: 1, postId: 1 };
  function localOnlyMsg(g) { return !!g.call; }
  async function injectCalls() {
    const me = SB.uid(); st.cl = st.cl || { at: 0, rows: [] };
    if (Date.now() - st.cl.at > 15000) { const r = await SB.select('calls', 'select=id,conversation_id,caller_id,callee_id,status,created_at,answered_at,ended_at&order=created_at.desc&limit=60'); if (r.ok) { st.cl = { at: Date.now(), rows: r.rows }; } }
    let ch = false;
    DB.chats.forEach(c => { if (!isU(c.id)) return; c.messages = (c.messages || []).filter(x => !x.call); });
    st.cl.rows.forEach(r => {
      if (!/^(missed|declined|ended)$/.test(r.status)) return;
      if (r.status === 'ended' && !r.answered_at) return;
      const c = DB.chats.find(x => x.id === r.conversation_id); if (!c) return;
      const dur = r.answered_at && r.ended_at ? Math.max(0, Math.round((new Date(r.ended_at) - new Date(r.answered_at)) / 1000)) : 0;
      c.messages.push({ id: 'call-' + r.id, from: r.caller_id, at: jt(r.ended_at || r.created_at), call: { st: r.status, mine: r.caller_id === me, dur: dur } });
      ch = true;
    });
    if (ch) DB.chats.forEach(c => { if (isU(c.id) && (c.messages || []).some(x => x.call)) c.messages.sort((a, b) => (a.at || 0) - (b.at || 0)); });
  }
  async function pullChats() {
    if (busy) return false;
    const me = SB.uid();
    const cm = await SB.select('conversation_members', 'select=conversation_id,user_id,request_state&limit=5000');
    if (!cm.ok) return false;
    const rc = {}; try { const rr = await SB.select('conversation_members', 'select=conversation_id,user_id,last_delivered_at,last_read_at&limit=5000'); if (rr.ok) rr.rows.forEach(x => { rc[x.conversation_id + '|' + x.user_id] = { d: x.last_delivered_at ? Date.parse(x.last_delivered_at) : 0, r: x.last_read_at ? Date.parse(x.last_read_at) : 0 }; }); } catch (e) { }
    const cv = await SB.select('conversations', 'select=id,is_group,group_id,title,last_message_at&order=last_message_at.desc&limit=300');
    if (!cv.ok) return false;
    const dmIds = cv.rows.map(c => c.id);
    let msgs = [];
    if (dmIds.length) { const mr = await SB.select('messages', 'select=*&conversation_id=in.(' + dmIds.join(',') + ')&order=created_at.desc&limit=2500'); if (mr.ok) msgs = mr.rows.reverse(); else return false; }
    const byConv = {}; cm.rows.forEach(r => { (byConv[r.conversation_id] = byConv[r.conversation_id] || []).push(r); });
    const keep = new Set();
    cv.rows.filter(c => !c.is_group).forEach(c => {
      const mem = byConv[c.id] || [], mineM = mem.find(x => x.user_id === me), other = mem.find(x => x.user_id !== me); if (!mineM || !other) return;
      keep.add(c.id);
      const cms = msgs.filter(x => x.conversation_id === c.id);
      let status = 'accepted', a = me, b = other.user_id;
      if (other.request_state === 'pending') { status = 'request'; a = me; b = other.user_id; }
      else if (mineM.request_state === 'pending') { status = 'request'; a = other.user_id; b = me; }
      else if (mineM.request_state === 'declined' || other.request_state === 'declined') { status = 'declined'; if (cms[0] && cms[0].sender_id !== me) { a = other.user_id; b = me; } }
      else if (cms[0] && cms[0].sender_id !== me) { a = other.user_id; b = me; }
      let lc = DB.chats.find(x => x.id === c.id);
      if (!lc) { lc = { id: c.id, createdAt: jt(c.last_message_at), postId: null, messages: [] }; DB.chats.push(lc); }
      lc.a = a; lc.b = b; lc.status = status; lc.remote = true;
      { const po = rc[c.id + '|' + other.user_id] || {}, pm = rc[c.id + '|' + me] || {}; lc.peerDel = po.d || 0; lc.peerRead = po.r || 0;
        const lastIn = cms.filter(x => x.sender_id !== me).map(x => Date.parse(x.created_at)).reduce((p, v) => Math.max(p, v), 0);
        if (lastIn && lastIn > (pm.d || 0) && !(st.delSent && st.delSent[c.id] >= lastIn)) { st.delSent = st.delSent || {}; st.delSent[c.id] = lastIn; SB.rpc('mark_conversation_delivered', { p_conversation: c.id }); } }
      const have = new Set(cms.map(x => x.id)), pending = (lc.messages || []).filter(x => !isU(x.id));
      lc.messages = cms.map(x => { const ex = x.meta && x.meta.x || {}; const g = Object.assign({}, ex, { id: x.id, from: x.sender_id, at: jt(x.created_at) }); if (x.body) g.body = x.body; if (x.shared_post_id) g.postId = x.shared_post_id; if (x.is_flagged && !x.media_url && (x.kind === 'image' || x.kind === 'video')) g.removed = true; if (x.media_url) { if (x.kind === 'image') g.img = x.media_url; else if (x.kind === 'video') g.vid = x.media_url; else if (x.kind === 'sticker') g.sticker = x.media_url; else if (x.kind === 'voice') g.audio = x.media_url; } return g; }).concat(pending);
    });
    st.msig = st.msig || {}; msgs.forEach(x => { const ex = x.meta && x.meta.x || {}; if (st.msig[x.id] === undefined) st.msig[x.id] = JSON.stringify([!!ex.gone, x.body || '']); });
    DB.chats = DB.chats.filter(c => !isU(c.id) || keep.has(c.id));
    const gcv = cv.rows.filter(c => c.is_group && c.group_id);
    if (gcv.length) {
      const gr = await SB.select('groups', 'select=*&id=in.(' + gcv.map(c => c.group_id).join(',') + ')');
      if (gr.ok) {
        const gkeep = new Set();
        gr.rows.forEach(r => {
          const c = gcv.find(x => x.group_id === r.id); if (!c) return; gkeep.add(r.id);
          const meta = r.meta || {}, mem = (byConv[c.id] || []).map(x => x.user_id), gm = msgs.filter(x => x.conversation_id === c.id);
          let g = groupsAll().find(x => x.id === r.id);
          if (!g) { g = { id: r.id, messages: [], photo: '', admins: [], mute: {}, closed: false, pinned: null, code: '', bios: {} }; groupsAll().push(g); }
          Object.assign(g, { name: r.name, photo: r.avatar_url || (/^data:/.test(g.photo || '') ? g.photo : ''), owner: r.owner_id, members: mem, createdAt: jt(r.created_at), convId: c.id, remote: true }, { admins: meta.admins || [], closed: !!meta.closed, pinned: meta.pinned || null, code: meta.code || g.code || '', bios: meta.bios || {} });
          const pend = (g.messages || []).filter(x => !isU(x.id));
          g.messages = gm.map(x => { const ex = x.meta && x.meta.x || {}; const o = Object.assign({}, ex, { id: x.id, from: x.sender_id, at: jt(x.created_at) }); if (x.body) o.body = x.body; if (x.shared_post_id) o.postId = x.shared_post_id; if (x.is_flagged && !x.media_url && (x.kind === 'image' || x.kind === 'video')) o.removed = true; if (x.media_url) { if (x.kind === 'image') o.img = x.media_url; else if (x.kind === 'video') o.vid = x.media_url; else if (x.kind === 'sticker') o.sticker = x.media_url; else if (x.kind === 'voice') o.audio = x.media_url; } return o; }).concat(pend);
          st.gsig = st.gsig || {}; if (!st.gsig[r.id]) st.gsig[r.id] = gsig(g);
        });
        DB.groups = groupsAll().filter(g => !isU(g.id) || gkeep.has(g.id));
      }
    }
    try { await pullReacts(['msg']); } catch (e) { }
    try { await injectCalls(); } catch (e) { console.warn('calls', e); }
    try { await signDB(); } catch (e) { console.warn('sign', e); }
    return true;
  }
  function msgRow(g, convId, me) {
    const x = {}; Object.keys(g).forEach(k => { if (!MSG_SKIP[k] && k !== 'img' && k !== 'vid' && k !== 'sticker' && k !== 'audio') x[k] = g[k]; });
    let kind = 'text', media = null;
    if (g.img) { kind = 'image'; media = g.img; } else if (g.vid) { kind = 'video'; media = g.vid; } else if (g.sticker) { kind = 'sticker'; media = g.sticker; } else if (g.audio) { kind = 'voice'; media = g.audio; } else if (g.postId) kind = 'share';
    return { kind: kind, media: media, row: { conversation_id: convId, sender_id: me, kind: kind, body: g.body || null, shared_post_id: g.postId && isU(g.postId) ? g.postId : null, meta: { x: x } } };
  }
  async function pushMsgState(arr, me) {
    st.msig = st.msig || {}; let ch = false;
    for (const g of arr) {
      if (!isU(g.id) || g.from !== me) continue;
      const sig = JSON.stringify([!!g.gone, g.body || '']);
      if (st.msig[g.id] === undefined) { st.msig[g.id] = sig; continue; }
      if (st.msig[g.id] === sig) continue;
      const x = {}; Object.keys(g).forEach(k => { if (!MSG_SKIP[k] && k !== 'img' && k !== 'vid' && k !== 'sticker' && k !== 'audio') x[k] = g[k]; });
      const r = await SB.update('messages', 'id=eq.' + g.id, { body: g.gone ? null : (g.body || null), meta: { x: x } });
      if (r.ok) st.msig[g.id] = sig;
    }
    return ch;
  }
  function gsig(g) { return JSON.stringify([g.name, g.photo && g.photo.length, g.admins, g.closed, g.pinned, g.code, g.bios]); }
  async function pushGroups(me) {
    let ch = false; st.gsig = st.gsig || {};
    for (const g of groupsAll().slice()) {
      if (g.owner !== me) continue;
      if (!isU(g.id)) {
        const av = await ensureUrl(g.photo, 'avatars');
        const r = await SB.insert('groups', { name: g.name, owner_id: me, avatar_url: av, meta: { admins: g.admins || [], closed: !!g.closed, pinned: g.pinned || null, code: g.code || '', bios: g.bios || {} } });
        if (!r.ok) continue;
        const mem = (g.members || []).filter(x => isU(x) && x !== me);
        const rc = await SB.rpc('create_group_conversation', { p_title: g.name, p_member_ids: mem, p_group_id: r.row.id });
        if (!rc.ok) { await SB.del('groups', 'id=eq.' + r.row.id); continue; }
        g.id = r.row.id; g.convId = rc.data; g.remote = true; if (av) g.photo = av; st.gsig[g.id] = gsig(g); ch = true;
      } else if (st.gsig[g.id] !== gsig(g)) {
        const av = await ensureUrl(g.photo, 'avatars');
        const r = await SB.update('groups', 'id=eq.' + g.id, { name: g.name, avatar_url: av, meta: { admins: g.admins || [], closed: !!g.closed, pinned: g.pinned || null, code: g.code || '', bios: g.bios || {} } });
        if (r.ok) { st.gsig[g.id] = gsig(g); if (av && av !== g.photo) { g.photo = av; ch = true; } }
      }
    }
    for (const g of groupsAll().slice()) { if (isU(g.id)) await pushMsgState(g.messages || [], me); }
    for (const g of groupsAll().slice()) {
      if (!isU(g.id) || !g.convId) continue;
      for (const x of (g.messages || []).slice()) {
        if (x.from !== me || isU(x.id) || localOnlyMsg(x)) continue;
        const mr = msgRow(x, g.convId, me); let url = mr.media; lastReject = false;
        if (url && !/^https?:/.test(url)) { url = await ensureUrl(url, 'chat-media'); if (!url) { if (lastReject) { x.removed = true; delete x.img; ch = true; toast('الصورة اترفضت: مخالفة لمعايير المجتمع'); } continue; } }
        mr.row.media_url = url || null;
        const r = await SB.insert('messages', mr.row);
        if (r.ok) { st.msig = st.msig || {}; st.msig[r.row.id] = JSON.stringify([!!x.gone, x.body || '']); x.id = r.row.id; ch = true; }
      }
    }
    return ch;
  }
  /* ---------- روابط موقّعة للميديا الخاصة ---------- */
  const SGN = {}; /* bucket/path -> {url, exp} */
  const URE = /https?:\/\/[^\s"']*?\/storage\/v1\/object\/(public|sign)\/(chat-media|stories|post-media)\/([^\s"'?]+)(\?token=[^\s"']*)?/;
  function tokExp(u) { try { const t = u.split('token=')[1]; return JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; } catch (e) { return 0; } }
  async function signDB() {
    const holders = []; /* [obj, key] */
    const add = (o, k) => { if (o && typeof o[k] === 'string' && URE.test(o[k])) holders.push([o, k]); };
    DB.posts.forEach(p => { (p.media || []).forEach((x, i, arr) => { if (typeof x === 'string') add(arr, i); else if (x) { add(x, 'src'); add(x, 'url'); } }); });
    (DB.stories || []).forEach(x => add(x, 'media'));
    const msgs = c => (c.messages || []).forEach(m => { add(m, 'img'); add(m, 'vid'); add(m, 'sticker'); add(m, 'audio'); });
    DB.chats.forEach(msgs); (typeof groupsAll === 'function' ? groupsAll() : []).forEach(msgs);
    const need = {}; const now = Date.now();
    holders.forEach(h => { const m = h[0][h[1]].match(URE), key = m[2] + '/' + m[3], c = SGN[key]; if (!c || c.exp - now < 600000) { (need[m[2]] = need[m[2]] || {})[decodeURIComponent(m[3])] = key; } });
    for (const bk of Object.keys(need)) {
      const paths = Object.keys(need[bk]); const out = await SB.sign(bk, paths); if (!out) continue;
      paths.forEach(pa => { const u = out[pa]; if (u) SGN[need[bk][pa]] = { url: u, exp: tokExp(u) || (now + 3000000) }; else SGN[need[bk][pa]] = { url: '', exp: now + 60000, denied: true }; });
    }
    let ch = false;
    holders.forEach(h => { const m = h[0][h[1]].match(URE), c = SGN[m[2] + '/' + m[3]]; if (c && c.url && h[0][h[1]] !== c.url) { h[0][h[1]] = c.url; ch = true; } });
    return ch;
  }
  /* ---------- تفضيلات المحادثات الخاصة (مجلدات) ---------- */
  function foldSig(c, me) { const fid = (c.fold || {})[me]; if (!fid) return ''; const fo = (DB.folders || []).find(x => x.id === fid); return fo ? JSON.stringify([fo.id, fo.name, fo.color]) : ''; }
  async function pushPrefs(me) {
    st.pfsig = st.pfsig || {};
    for (const c of DB.chats) {
      if (!isU(c.id) || !(c.a === me || c.b === me || (c.members || []).indexOf(me) >= 0 || (c.participants || []).indexOf(me) >= 0)) continue;
      const sg = foldSig(c, me);
      if (st.pfsig[c.id] === undefined) { st.pfsig[c.id] = sg; continue; }
      if (st.pfsig[c.id] === sg) continue;
      const fo = sg ? (DB.folders || []).find(x => x.id === (c.fold || {})[me]) : null;
      const r = await SB.upsert('conversation_prefs', { user_id: me, conversation_id: c.id, meta: { fold: fo ? { id: fo.id, name: fo.name, color: fo.color || 0 } : null } }, 'user_id,conversation_id');
      if (r.ok) st.pfsig[c.id] = sg;
    }
  }
  async function pullPrefs() {
    const me = SB.uid(); const r = await SB.select('conversation_prefs', 'select=conversation_id,meta&limit=2000'); if (!r.ok) return;
    st.pfsig = st.pfsig || {};
    for (const row of r.rows) {
      const c = DB.chats.find(x => x.id === row.conversation_id); if (!c) continue;
      const fo = row.meta && row.meta.fold, serverSig = fo ? JSON.stringify([fo.id, fo.name, fo.color || 0]) : '';
      const local = foldSig(c, me);
      if (st.pfsig[c.id] !== undefined && st.pfsig[c.id] !== local) continue; /* تغيير محلي لسه ما اترفعش */
      if (local === serverSig) { st.pfsig[c.id] = serverSig; continue; }
      c.fold = c.fold || {};
      if (fo) { DB.folders = DB.folders || []; if (!DB.folders.some(x => x.id === fo.id)) DB.folders.push({ id: fo.id, by: me, name: fo.name, color: fo.color || 0 }); c.fold[me] = fo.id; } else delete c.fold[me];
      st.pfsig[c.id] = foldSig(c, me);
    }
  }
  async function pushChats(me) {
    let ch = false;
    for (const c of DB.chats.slice()) {
      const other = c.a === me ? c.b : (c.b === me ? c.a : null);
      if (!other || !isU(other)) continue;
      if (!isU(c.id)) {
        if (!(c.messages || []).some(g => g.from === me) && c.status !== 'accepted') continue;
        const r = await SB.rpc('start_dm', { other_user: other });
        if (!r.ok) { continue; }
        const real = DB.chats.find(x => x.id === r.data);
        const oldId = c.id;
        if (real && real !== c) { real.messages = (real.messages || []).concat(c.messages || []); DB.chats = DB.chats.filter(x => x !== c); }
        else { c.id = r.data; c.remote = true; }
        if (location.hash === '#/chat/' + oldId) { try { history.replaceState(null, '', '#/chat/' + r.data); render._keepScroll = true; render(); } catch (e) { } }
        ch = true;
      }
    }
    for (const c of DB.chats.slice()) { if (isU(c.id)) await pushMsgState(c.messages || [], me); }
    for (const c of DB.chats.slice()) {
      if (!isU(c.id)) continue;
      for (const g of (c.messages || []).slice()) {
        if (g.from !== me || isU(g.id) || localOnlyMsg(g)) continue;
        const mr = msgRow(g, c.id, me); let url = mr.media; lastReject = false;
        if (url && !/^https?:/.test(url)) { url = await ensureUrl(url, 'chat-media'); if (!url) { if (lastReject) { g.removed = true; delete g.img; ch = true; toast('الصورة اترفضت: مخالفة لمعايير المجتمع'); } continue; } }
        mr.row.media_url = url || null;
        const r = await SB.insert('messages', mr.row);
        if (r.ok) { st.msig = st.msig || {}; st.msig[r.row.id] = JSON.stringify([!!g.gone, g.body || '']); g.id = r.row.id; ch = true; } else if (r.status === 403 || r.status === 400) { g.failed = true; }
      }
    }
    return ch;
  }
  async function setRequestState(convId, state) {
    if (!active() || !isU(convId)) return;
    await SB.update('conversation_members', 'conversation_id=eq.' + convId + '&user_id=eq.' + SB.uid(), { request_state: state });
  }
  let chatPoll = null;
  function chatTick() { if (document.hidden || !active() || !/^#\/(chat|chats|group)/.test(location.hash)) return; pullChats().then(ok => { if (ok) { try { if (typeof save === 'function') save(); } catch (e) { } if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { render._keepScroll = true; render(); } } }); }


  /* ---------- متابعة / بلوك / محفوظات ---------- */
  async function pullRel() {
    const me = SB.uid();
    try { const cf = await SB.select('close_friends', 'select=friend_id&limit=2000'); if (cf.ok) { const mu = DB.users.find(u => u.id === me); const srv = cf.rows.map(r => r.friend_id); if (mu) { const loc = (mu.cf || []).filter(i => !isU(i)); if (st.myCf === undefined || (mu.cf || []).filter(isU).sort().join() === Array.from(st.myCf || []).sort().join()) mu.cf = srv.concat(loc); } st.myCf = new Set(srv); } } catch (e) { }
    const [f, b, sv, frq] = await Promise.all([SB.select('follows', 'select=follower_id,followed_id&limit=20000'), SB.select('blocks', 'select=blocked_id,blocker_id&limit=5000'), SB.select('saved_posts', 'select=post_id,created_at&limit=5000'), SB.select('friend_requests', 'select=id,from_id,to_id,status,created_at&or=(from_id.eq.' + me + ',to_id.eq.' + me + ')&limit=2000')]);
    if (frq && frq.ok) {
      const keep = (DB.freqs || []).filter(x => !isU(x.from) && !isU(x.to));
      DB.freqs = keep.concat((frq.rows || []).map(r => ({ id: r.id, from: r.from_id, to: r.to_id, st: r.status === 'accepted' ? 'accepted' : (r.status === 'declined' ? 'declined' : 'pending'), at: jt(r.created_at) })));
    }
    if (f.ok) { DB.follows = (DB.follows || []).filter(x => !(isU(x.userId) && isU(x.followerId))); f.rows.forEach(r => DB.follows.push({ userId: r.followed_id, followerId: r.follower_id })); st.myFollows = new Set(f.rows.filter(r => r.follower_id === me).map(r => r.followed_id)); }
    if (b.ok) { DB.blocks = (DB.blocks || []).filter(x => !(isU(x.by) && isU(x.userId))); b.rows.forEach(r => DB.blocks.push({ by: r.blocker_id, userId: r.blocked_id, at: Date.now() })); st.myBlocks = new Set(b.rows.filter(r => r.blocker_id === me).map(r => r.blocked_id)); }
    if (sv.ok) { DB.saves = (DB.saves || []).filter(x => !(x.userId === me && isU(x.postId))); sv.rows.forEach(r => DB.saves.push({ postId: r.post_id, userId: me, at: jt(r.created_at) })); st.mySaves = new Set(sv.rows.map(r => r.post_id)); }
  }
  async function diffSet(table, cur, want, mk, delMatch) {
    if (!cur) return;
    for (const id of want) if (!cur.has(id)) { const r = await SB.insert(table, mk(id)); if (r.ok || r.status === 409) cur.add(id); }
    for (const id of Array.from(cur)) if (!want.has(id)) { const r = await SB.del(table, delMatch(id)); if (r.ok) cur.delete(id); }
  }
  async function pushRel(me) {
    await diffSet('follows', st.myFollows, new Set((DB.follows || []).filter(x => x.followerId === me && isU(x.userId)).map(x => x.userId)), id => ({ follower_id: me, followed_id: id }), id => 'follower_id=eq.' + me + '&followed_id=eq.' + id);
    await diffSet('blocks', st.myBlocks, new Set((DB.blocks || []).filter(x => x.by === me && isU(x.userId)).map(x => x.userId)), id => ({ blocker_id: me, blocked_id: id }), id => 'blocker_id=eq.' + me + '&blocked_id=eq.' + id);
    { const mu = DB.users.find(u => u.id === me); if (mu && st.myCf) await diffSet('close_friends', st.myCf, new Set((mu.cf || []).filter(isU)), id => ({ owner_id: me, friend_id: id }), id => 'owner_id=eq.' + me + '&friend_id=eq.' + id); }
    await diffSet('saved_posts', st.mySaves, new Set((DB.saves || []).filter(x => x.userId === me && isU(x.postId)).map(x => x.postId)), id => ({ user_id: me, post_id: id }), id => 'user_id=eq.' + me + '&post_id=eq.' + id);
  }


  /* ---------- القصص ---------- */
  const SKIP_ST = { id: 1, userId: 1, media: 1, text: 1, createdAt: 1, likes: 1, views: 1, draw: 1, demo: 1, remote: 1 };
  async function pullStories() {
    const me = SB.uid();
    const r = await SB.select('stories', 'select=*&order=created_at.desc&limit=400');
    if (!r.ok) return false;
    const sv = await SB.select('story_views', 'select=*&limit=5000');
    const keep = new Set(r.rows.map(x => x.id));
    DB.stories = (DB.stories || []).filter(x => !isU(x.id) || keep.has(x.id));
    r.rows.forEach(x => {
      const ex = (x.meta && x.meta.x) || {};
      const n = Object.assign({}, ex, { id: x.id, userId: x.author_id, media: x.media_url || '', text: x.text_content || ex.text || '', createdAt: jt(x.created_at), likes: [], remote: true });
      if (!n.kind) n.kind = x.media_url ? 'image' : 'text';
      if (x.background_color && n.bg == null) n.bg = 0;
      if (ex.draw) n.draw = ex.draw;
      const au2 = x.meta && x.meta.audio;
      if (au2 && au2.path) { n.music = { title: au2.title || (x.music_title || ''), path: au2.path, duration: au2.duration_s || 0, src: '' }; }
      const o = DB.stories.find(y => y.id === x.id);
      if (o) { n.likes = o.likes || []; n.views = o.views || []; Object.assign(o, n); } else { n.views = []; DB.stories.push(n); }
    });
    try {
      const needA = DB.stories.filter(x => x.music && x.music.path && !x.music.src);
      if (needA.length) { const sg = await SB.sign('stories', needA.map(x => x.music.path)); if (sg) needA.forEach(x => { if (sg[x.music.path]) x.music.src = sg[x.music.path]; }); }
    } catch (e) { }
    if (sv.ok) sv.rows.forEach(v => { const o = DB.stories.find(y => y.id === v.story_id); if (o && o.userId === me) { o.views = o.views || []; if (!o.views.some(z => z.u === v.viewer_id)) o.views.push({ u: v.viewer_id, at: jt(v.created_at) }); } });
    st.myStories = new Set(r.rows.filter(x => x.author_id === me).map(x => x.id));
    return true;
  }
  async function pushStories(me) {
    let ch = false;
    for (const s of (DB.stories || []).slice()) {
      if (s.userId !== me || isU(s.id) || s.demo) continue;
      lastReject = false;
      let media = null, metaVid = null;
      if (s.kind === 'video' && isVidSync(s.media)) {
        const vb = await blobOfRef(s.media);
        const vup = vb ? await uploadVideoFrames(vb, 'stories') : null;
        if (vup) { media = vup.url; metaVid = { path: vup.path, frames: vup.frames }; }
        else media = await ensureUrl(s.media, 'stories');
      } else media = await ensureUrl(s.media, 'stories');
      if (s.media && !media) {
        if (lastReject) { DB.stories = DB.stories.filter(z => z !== s); ch = true; toast('القصة اترفضت: صورة مخالفة لمعايير المجتمع'); }
        else if (s.pending) { s.pending = 0; s.failed = 1; ch = true; }
        continue;
      }
      const draw = await ensureUrl(s.draw, 'stories');
      const x = {}; Object.keys(s).forEach(k => { if (!SKIP_ST[k]) x[k] = s[k]; }); if (draw) x.draw = draw; x.text = s.text || '';
      const row = { author_id: me, media_url: media || null, text_content: s.text || null, music_title: s.music && s.music.title || null, meta_audio: s.music && s.music.path ? { path: s.music.path, title: s.music.title || '', duration_s: s.music.duration || 0 } : null, meta: { x: x, video: metaVid || undefined, audio: s.music && s.music.path ? { path: s.music.path, title: s.music.title || '', duration_s: s.music.duration || 0 } : undefined, audience: s.aud === 'cf' ? 'close' : (s.audience === 'public' ? 'public' : 'followers') } };
      let r = await SB.insert('stories', row);
      if (!r.ok && r.status === 400) { delete row.meta; r = await SB.insert('stories', row); }
      if (r.ok) { s.id = r.row.id; s.media = media || ''; s.remote = true; s.pending = 0; s.failed = 0; if (st.myStories) st.myStories.add(s.id); ch = true; }
    }
    if (st.myStories) for (const id of Array.from(st.myStories)) { if (!(DB.stories || []).some(x => x.id === id)) { const r = await SB.del('stories', 'id=eq.' + id); if (r.ok) st.myStories.delete(id); } }
    st.sviewed = st.sviewed || new Set();
    for (const s of (DB.stories || [])) { if (!isU(s.id) || s.userId === me || st.sviewed.has(s.id)) continue; if ((s.views || []).some(v => v.u === me)) { const r = await SB.insert('story_views', { story_id: s.id, viewer_id: me }); if (r.ok || r.status === 409) st.sviewed.add(s.id); } }
    return ch;
  }

  let rt = null, rtTimer = null, rtRestart = null;
  function rtStart() {
    rtStop(); if (!active() || typeof WebSocket === 'undefined') return;
    rt = SB.realtime(['messages', 'notifications', 'conversation_members', 'message_reactions', 'calls', 'call_signals'], (tb) => {
      if (tb === 'calls' || tb === 'call_signals') { try { if (typeof CALL !== 'undefined') CALL.poll(); } catch (e) { } return; }
      clearTimeout(rtTimer);
      rtTimer = setTimeout(async () => {
        if (!active() || busy) return;
        try { await pullChats(); try { const hm = /^#\/chat\/(.+)$/.exec(location.hash || ''); if (hm && !document.hidden && typeof markChatRead === 'function') markChatRead(hm[1]); } catch (e) { } const nf = await SB.select('notifications', 'select=*&order=created_at.desc&limit=100'); if (nf.ok) { const me = SB.uid(); DB.notifs = (DB.notifs || []).filter(n => !isU(n.id)); nf.rows.forEach(n => { const pl = n.payload || {}; DB.notifs.push({ id: n.id, to: me, from: pl.actor_id || '', kind: n.kind, postId: pl.post_id || '', at: jt(n.created_at), read: !!n.read_at, title: n.title || '', body: n.body || '' }); }); } localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { }
        if (typeof UI !== 'undefined' && (UI.storyUser || UI.hlView)) return;
        if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { try { render._keepScroll = true; render(); } catch (e) { } }
      }, 350);
    });
    clearTimeout(rtRestart); rtRestart = setTimeout(rtStart, 50 * 60 * 1000);
  }
  function rtStop() { if (rt) { rt.stop(); rt = null; } clearTimeout(rtRestart); }


  /* ---------- ريأكشن القلب: قصص / تعليقات / رسايل ---------- */
  function allMsgs() { const out = []; DB.chats.forEach(c => { if (isU(c.id)) (c.messages || []).forEach(g => out.push(g)); }); groupsAll().forEach(g => { if (isU(g.id)) (g.messages || []).forEach(x => out.push(x)); }); return out; }
  async function pullReacts(kinds) {
    const me = SB.uid();
    if (kinds.indexOf('story') >= 0) { const r = await SB.select('story_likes', 'select=story_id,user_id&limit=20000'); if (r.ok) { (DB.stories || []).forEach(x => { if (isU(x.id)) x.likes = []; }); r.rows.forEach(l => { const o = (DB.stories || []).find(x => x.id === l.story_id); if (o) o.likes.push(l.user_id); }); st.myStoryLikes = new Set(r.rows.filter(l => l.user_id === me).map(l => l.story_id)); } }
    if (kinds.indexOf('comment') >= 0) { const r = await SB.select('comment_likes', 'select=comment_id,user_id&limit=20000'); if (r.ok) { DB.comments.forEach(x => { if (isU(x.id)) x.likes = []; }); const mp = {}; DB.comments.forEach(x => { mp[x.id] = x; }); r.rows.forEach(l => { const o = mp[l.comment_id]; if (o) o.likes.push(l.user_id); }); st.myCommentLikes = new Set(r.rows.filter(l => l.user_id === me).map(l => l.comment_id)); } }
    if (kinds.indexOf('msg') >= 0) { const r = await SB.select('message_reactions', 'select=message_id,user_id&limit=20000'); if (r.ok) { const ms = allMsgs(), mp = {}; ms.forEach(x => { x.hearts = []; mp[x.id] = x; }); r.rows.forEach(l => { const o = mp[l.message_id]; if (o) o.hearts.push(l.user_id); }); st.myHearts = new Set(r.rows.filter(l => l.user_id === me).map(l => l.message_id)); } }
  }
  async function pushReacts(me) {
    const mine = arr => new Set(arr.filter(x => (x.likes || x.hearts || []).indexOf(me) >= 0 && isU(x.id)).map(x => x.id));
    await diffSet('story_likes', st.myStoryLikes, mine((DB.stories || []).map(x => ({ id: x.id, likes: x.likes }))), id => ({ story_id: id, user_id: me }), id => 'story_id=eq.' + id + '&user_id=eq.' + me);
    await diffSet('comment_likes', st.myCommentLikes, mine(DB.comments.map(x => ({ id: x.id, likes: x.likes }))), id => ({ comment_id: id, user_id: me }), id => 'comment_id=eq.' + id + '&user_id=eq.' + me);
    await diffSet('message_reactions', st.myHearts, mine(allMsgs().map(x => ({ id: x.id, hearts: x.hearts }))), id => ({ message_id: id, user_id: me }), id => 'message_id=eq.' + id + '&user_id=eq.' + me);
  }

  /* فحص نص قبل النشر: الباكند بيسجّل المخالفة ويرجّع الحكم. لو الدالة مش موجودة بنرجع للـrpc القديم */
  /* إدارة: البحث عن مستخدم وتغيير علامة التحقق */
  async function adminFindUser(q) {
    const r = await SB.rpc('admin_find_user', { p_q: String(q || '').trim() });
    if (!r.ok) return { ok: false, error: r.error || 'find', users: [] };
    const d = r.data || {};
    const list = Array.isArray(d) ? d : (Array.isArray(d.users) ? d.users : []);
    return { ok: d.ok !== false, error: d.error || '', users: list.map(function (x) {
      return { id: x.id, name: x.name || x.display_name || '', username: x.username || '', phone: x.phone || '', verified: x.is_verified === true || x.verified === true, banned: x.is_banned === true, admin: x.is_admin === true };
    }) };
  }
  async function adminSetVerified(userId, v) {
    const r = await SB.rpc('admin_set_verified', { p_user_id: userId, p_verified: !!v });
    if (!r.ok) return { ok: false, error: r.error || 'set' };
    const d = r.data || {};
    return { ok: d.ok !== false, error: d.error || '' };
  }
  /* أكواد الإيميل — على Supabase Auth نفسه (التحقق والتخزين والصلاحية عندهم) */
  async function sendEmailCode(email, purpose, password) {
    const em = String(email || '').trim().toLowerCase();
    if (!em) return { ok: false, error: 'email' };
    if (purpose === 'reset') { const r = await SB.resetPassword(em); return { ok: r.ok, error: r.error || '' }; }
    const r = await SB.signUp(em, String(password || ''));
    if (!r.ok) return { ok: false, error: r.error || 'signup' };
    if (r.confirmed) return { ok: false, error: 'confirmed' };
    return { ok: true };
  }
  async function verifyEmailCode(email, code, purpose) {
    const r = await SB.verifyOtp(email, code, purpose === 'reset' ? 'recovery' : 'signup');
    return { ok: r.ok, error: r.error || '' };
  }
  async function resetPasswordWithCode(email, code, newPass) {
    const v = await SB.verifyOtp(email, code, 'recovery');
    if (!v.ok) return { ok: false, error: v.error || 'code' };
    const u = await SB.updatePassword(String(newPass || ''));
    return { ok: u.ok, error: u.error || '' };
  }
  async function checkText(text, kind) {
    const r = await SB.rpc('check_text', { p_text: String(text || ''), p_kind: kind || 'insult' });
    if (!r.ok) return await reportViolation(kind);
    const d = r.data || {};
    return d.verdict || (Array.isArray(d) ? (d[0] && d[0].verdict) : 'severe');
  }
  async function reviewQueue() {
    const r = await SB.rpc('admin_review_queue', {});
    if (!r.ok) return { ok: false, error: r.error || '', rows: [] };
    const rows = Array.isArray(r.data) ? r.data : (r.data && r.data.rows) || [];
    return { ok: true, rows };
  }
  async function resolvePost(id, approve, reason, strike) {
    const r = await SB.rpc('admin_resolve_post', { p_post: id, p_approve: !!approve, p_reason: reason || null, p_strike: !!strike });
    return { ok: r.ok, error: r.error || '' };
  }
  async function uploadAudio(file) {
    const uid2 = SB.uid();
    const ext = ((file.name || '').split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp3';
    const path = uid2 + '/audio/' + 'a' + Date.now().toString(36) + '.' + ext;
    const up = await SB.putObject('stories', path, file);
    if (!up.ok) return { ok: false };
    let dur = 0;
    try { dur = await new Promise(res => { const au = new Audio(URL.createObjectURL(file)); au.onloadedmetadata = () => res(Math.round(au.duration || 0)); au.onerror = () => res(0); setTimeout(() => res(0), 3000); }); } catch (e) { }
    return { ok: true, path: path, duration: dur };
  }
  async function createHighlight(title, cover) {
    const r = await SB.rpc('create_highlight', { p_title: title, p_cover_url: cover || null });
    if (r.ok) return { ok: true, row: (Array.isArray(r.data) ? r.data[0] : r.data) };
    /* لو الدالة مش متاحة: إدخال مباشر (سياسة المالك على profile_highlights) */
    try {
      const me = SB.uid() || (typeof DB !== 'undefined' ? DB.session : null);
      if (!me) return { ok: false, error: r.error || '' };
      const q = await SB.select('profile_highlights', 'select=position&user_id=eq.' + me + '&order=position.desc&limit=1');
      const pos = q.ok && q.rows && q.rows[0] ? (+q.rows[0].position || 0) + 1 : 0;
      const ins = await SB.insert('profile_highlights', { user_id: me, title: String(title || '').slice(0, 30), cover_url: cover || null, position: pos });
      if (!ins.ok) return { ok: false, error: ins.error || r.error || '' };
      let row = ins.row;
      if (!row || !row.id) {
        try {
          const q3 = await SB.select('profile_highlights', 'select=id,title&user_id=eq.' + me + '&order=created_at.desc&limit=1');
          row = q3.ok && q3.rows && q3.rows[0] ? q3.rows[0] : null;
        } catch (e) { }
      }
      if (!row || !row.id) return { ok: false, error: 'no_row_back' };
      return { ok: true, row: row };
    } catch (e) { return { ok: false, error: r.error || '' }; }
  }
  /* ميديا القصص من السيرفر — القصة بتفضل موجودة في الجدول حتى بعد انتهاء صلاحيتها */
  async function storyMediaMap(ids) {
    const out = {}; const uniq = Array.from(new Set((ids || []).filter(Boolean)));
    for (let k = 0; k < uniq.length; k += 40) {
      const chunk = uniq.slice(k, k + 40);
      try {
        const r = await SB.select('stories', 'select=id,media_url,text_content,meta&id=in.(' + chunk.join(',') + ')');
        if (r.ok) (r.rows || []).forEach(x => {
          const med = x.media_url || '';
          const kind = (x.meta && x.meta.kind) || (x.meta && x.meta.x && x.meta.x.kind) || (med ? (/\.(mp4|mov|webm)(\?|$)/i.test(med) ? 'video' : 'image') : 'text');
          out[x.id] = { media: med, text: x.text_content || '', kind: kind };
        });
      } catch (e) { }
    }
    return out;
  }
  function isHttp(u) { return /^https?:\/\//.test(String(u || '')); }
  /* الهايلايت لازم يحمل الميديا معاه — مش يعتمد على القصة */
  async function fixHlRow(rowId, media, caption, hid) {
    if (!rowId || !isHttp(media)) return false;
    const patch = { media_url: media };
    if (caption) patch.text_content = String(caption).slice(0, 200);
    try { const u = await SB.update('highlight_items', 'id=eq.' + rowId, patch); if (!u.ok) return false; } catch (e) { return false; }
    try {
      if (hid) {
        const c = await SB.select('profile_highlights', 'select=id,cover_url&id=eq.' + hid + '&limit=1');
        if (c.ok && c.rows && c.rows[0] && !isHttp(c.rows[0].cover_url)) await SB.update('profile_highlights', 'id=eq.' + hid, { cover_url: media });
      }
    } catch (e) { }
    return true;
  }
  /* ترميم الهايلايتس القديمة اللي اتحفظت من غير ميديا */
  async function repairHighlightMedia() {
    const me = SB.uid(); if (!me) return { ok: false, fixed: 0, lost: 0, removed: 0 };
    let fixed = 0, lost = 0, removed = 0;
    try {
      const r = await SB.select('highlight_items', 'select=id,story_id,media_url,highlight_id&user_id=eq.' + me + '&limit=500');
      if (!r.ok) return { ok: false, fixed: 0, lost: 0 };
      const bad = (r.rows || []).filter(x => !isHttp(x.media_url));
      if (!bad.length) return { ok: true, fixed: 0, lost: 0, removed: 0 };
      const map = await storyMediaMap(bad.map(x => x.story_id));
      for (const b of bad) {
        const m = b.story_id && map[b.story_id] ? map[b.story_id].media : '';
        if (isHttp(m) && await fixHlRow(b.id, m, '', b.highlight_id)) { fixed++; continue; }
        /* مفيش ميديا ومفيش قصة نرجّعها: نشيل الصف الميت عشان الهايلايت يفضل نضيف */
        lost++;
        try { const d = await SB.del('highlight_items', 'id=eq.' + b.id); if (d.ok) removed++; } catch (e) { }
      }
      /* هايلايت فضل فاضي بعد التنضيف */
      try {
        const hl2 = await SB.select('profile_highlights', 'select=id&user_id=eq.' + me + '&limit=50');
        for (const h of (hl2.ok ? hl2.rows || [] : [])) {
          const it = await SB.select('highlight_items', 'select=id&highlight_id=eq.' + h.id + '&limit=1');
          if (it.ok && !(it.rows || []).length) { const d2 = await SB.del('profile_highlights', 'id=eq.' + h.id); if (d2.ok) removed++; }
        }
      } catch (e) { }
      /* غلاف ناقص لبقية الهايلايتس */
      try {
        const hl = await SB.select('profile_highlights', 'select=id,cover_url&user_id=eq.' + me + '&limit=50');
        if (hl.ok) {
          const byH = {};
          (r.rows || []).forEach(x => { const m = isHttp(x.media_url) ? x.media_url : (x.story_id && map[x.story_id] ? map[x.story_id].media : ''); if (m && !byH[x.highlight_id]) byH[x.highlight_id] = m; });
          for (const h of (hl.rows || [])) {
            if (isHttp(h.cover_url)) continue;
            const m = byH[h.id];
            if (isHttp(m)) { const u = await SB.update('profile_highlights', 'id=eq.' + h.id, { cover_url: m }); if (u.ok) fixed++; }
          }
        }
      } catch (e) { }
      if (fixed || removed) { try { await pull(true); } catch (e) { } }
    } catch (e) { }
    return { ok: true, fixed: fixed, lost: lost, removed: removed };
  }
  async function addStoryToHighlight(hid, sid, mediaUrl, caption) {
    const me = SB.uid() || (typeof DB !== 'undefined' ? DB.session : null);
    /* بنحفظ لينك سيرفر حقيقي بس — مفيش blob ولا idbv محلي */
    if (!isHttp(mediaUrl)) mediaUrl = '';
    let rpcErr = '';
    try {
      const r = await SB.rpc('add_story_to_highlight', { p_highlight: hid, p_story: sid });
      if (!r.ok) rpcErr = r.error || '';
    } catch (e) { rpcErr = String((e && e.message) || e); }
    /* نتأكد إن الصف اتحفظ فعلًا، مش بس إن النداء رجع ok */
    let rowId = '', rowMed = '';
    try {
      const chk = await SB.select('highlight_items', 'select=id,media_url&highlight_id=eq.' + hid + '&story_id=eq.' + sid + '&limit=1');
      if (chk.ok && chk.rows && chk.rows.length) { rowId = chk.rows[0].id; rowMed = chk.rows[0].media_url || ''; }
    } catch (e) { }
    if (rowId) {
      if (!isHttp(rowMed)) {
        let med = mediaUrl;
        if (!isHttp(med)) { try { const mp = await storyMediaMap([sid]); med = mp[sid] ? mp[sid].media : ''; } catch (e) { } }
        await fixHlRow(rowId, med, caption, hid);
      } else if (caption) { await fixHlRow(rowId, rowMed, caption, hid); }
      return { ok: true, error: '' };
    }
    if (!me) return { ok: false, error: rpcErr || 'not_signed_in' };
    if (!isHttp(mediaUrl)) { try { const mp2 = await storyMediaMap([sid]); mediaUrl = mp2[sid] ? mp2[sid].media : ''; } catch (e) { } }
    try {
      let pos = 0;
      try {
        const q2 = await SB.select('highlight_items', 'select=position&highlight_id=eq.' + hid + '&order=position.desc&limit=1');
        pos = q2.ok && q2.rows && q2.rows[0] ? (+q2.rows[0].position || 0) + 1 : 0;
      } catch (e) { }
      const tries = [
        { highlight_id: hid, user_id: me, story_id: sid, media_url: mediaUrl || null, text_content: String(caption || '') || null, position: pos },
        { highlight_id: hid, user_id: me, story_id: sid, media_url: mediaUrl || null, text_content: String(caption || '') || null },
        { highlight_id: hid, user_id: me, story_id: sid, media_url: mediaUrl || null },
        { highlight_id: hid, user_id: me, media_url: mediaUrl || null },
        { highlight_id: hid, user_id: me }
      ];
      let last = rpcErr;
      for (let i = 0; i < tries.length; i++) {
        const ins = await SB.insert('highlight_items', tries[i]);
        if (ins.ok) {
          const nid = ins.row && ins.row.id;
          if (nid && isHttp(mediaUrl)) await fixHlRow(nid, mediaUrl, caption, hid);
          return { ok: true, error: '' };
        }
        last = ins.error || last;
      }
      return { ok: false, error: last || 'insert_failed' };
    } catch (e) { return { ok: false, error: rpcErr || String((e && e.message) || e) }; }
  }
  async function renameHighlight(hid, title) {
    const r = await SB.update('profile_highlights', 'id=eq.' + hid, { title: String(title || '').slice(0, 30) });
    return { ok: r.ok, error: r.error || '' };
  }
  async function removeHighlight(hid) {
    const a = await SB.del('highlight_items', 'highlight_id=eq.' + hid);
    const b = await SB.del('profile_highlights', 'id=eq.' + hid);
    return { ok: b.ok, error: b.error || a.error || '' };
  }
  async function removeHighlightItem(id) {
    const r = await SB.del('highlight_items', 'id=eq.' + id);
    return { ok: r.ok, error: r.error || '' };
  }
  async function pinPost(id, on) {
    const r = await SB.rpc('pin_post', { p_post: id, p_pin: !!on });
    return { ok: r.ok, error: r.error || '' };
  }
  /* ---------- الجروبات (fix29) ---------- */
  /* ---------- بحث عن الناس ---------- */
  async function searchUsers(q) {
    q = String(q || '').trim(); if (q.length < 2) return { ok: true, rows: [] };
    let r = await SB.rpc('search_users', { q: q });
    if (!r.ok) r = await SB.rpc('search_users', { p_q: q });
    if (!r.ok) return { ok: false, rows: [] };
    const rows = Array.isArray(r.data) ? r.data : (r.data && r.data.rows) || [];
    return { ok: true, rows: rows };
  }
  async function groupSettings(gid, st2) {
    const r = await SB.rpc('update_group_settings', { p_group_id: gid, p_settings: st2 || {} });
    return { ok: r.ok, error: r.error || '' };
  }
  async function groupJoinRequests(gid) {
    const r = await SB.rpc('list_group_join_requests', { p_group_id: gid });
    if (!r.ok) return { ok: false, error: r.error || '', rows: [] };
    return { ok: true, rows: Array.isArray(r.data) ? r.data : [] };
  }
  async function groupResolveRequest(rid, approve) {
    const r = await SB.rpc('resolve_group_join_request', { p_request_id: rid, p_approve: !!approve });
    return { ok: r.ok, error: r.error || '', status: r.data };
  }
  async function adminBan(userId, v) {
    const r = await SB.rpc('admin_set_banned', { p_user_id: userId, p_banned: !!v });
    if (!r.ok) return { ok: false }; const d = r.data || {}; return { ok: d.ok !== false };
  }
  async function adminSetAdmin(uid, on) {
    const r = await SB.rpc('admin_set_admin', { p_user_id: uid, p_admin: !!on });
    if (!r.ok) return { ok: false, error: r.error || '' }; const d = r.data || {}; return { ok: d.ok !== false, is_admin: !!d.is_admin, error: d.error || '' };
  }
  async function adminSetConfig(k, v) {
    const r = await SB.rpc('admin_set_config', { p_key: k, p_value: String(v == null ? '' : v) });
    if (!r.ok) return { ok: false }; const d = r.data || {}; return { ok: d.ok !== false };
  }
  async function adminExport() {
    const r = await SB.rpc('admin_export_users', {});
    if (!r.ok) return { ok: false, error: r.error || '' };
    const d = r.data; const rows = Array.isArray(d) ? d : (d && Array.isArray(d.rows) ? d.rows : (d && Array.isArray(d.users) ? d.users : null));
    if (!rows) return { ok: false, error: (d && d.error) || '' };
    return { ok: true, rows: rows };
  }
  async function pullUsers() {
    if (!active()) return false;
    const pr = await SB.select('profiles', 'select=*&limit=2000'); if (!pr.ok) return false;
    const sig = () => (DB.users || []).length + ':' + (DB.users || []).filter(u => u.verified).length + ':' + (DB.users || []).filter(u => u.banned).length + ':' + (DB.users || []).filter(u => u.isAdmin).length;
    const b = sig(); pr.rows.forEach(p => { mapProfile(p); });
    const ids = new Set(pr.rows.map(p => p.id));
    if (pr.rows.length) DB.users = (DB.users || []).filter(u => ids.has(u.id));
    return sig() !== b;
  }
  async function markRead(convId) {
    if (!active() || !isU(convId)) return;
    st.rdSent = st.rdSent || {}; if (Date.now() - (st.rdSent[convId] || 0) < 3000) return; st.rdSent[convId] = Date.now();
    SB.rpc('mark_conversation_read', { p_conversation: convId });
  }
  async function loadConfig() {
    try { const r = await SB.select('app_config', 'select=key,value'); if (r.ok) { const c = {}; (r.rows || []).forEach(x => { c[x.key] = x.value; }); DB.cfg = c; if (typeof applyCfg === 'function') applyCfg(); } } catch (e) { }
  }
  async function adminDeletePost(id) {
    const r = await SB.rpc('admin_delete_post', { p_post: id });
    if (!r.ok) return { ok: false }; const d = r.data || {}; return { ok: d.ok !== false };
  }
  async function adminDeleteStory(id) {
    const r = await SB.del('stories', 'id=eq.' + id);
    return { ok: !!r.ok };
  }
  async function adminDeleteComment(id) {
    const r = await SB.rpc('admin_delete_comment', { p_comment: id });
    if (!r.ok) return { ok: false }; const d = r.data || {}; return { ok: d.ok !== false };
  }
  async function adminDeleteUser(userId) {
    const r = await SB.rpc('admin_delete_user', { p_user_id: userId });
    if (!r.ok) return { ok: false }; const d = r.data || {}; return { ok: d.ok !== false };
  }
  async function adminSetFlag(k, v) {
    const r = await SB.rpc('admin_set_flag', { p_key: k, p_value: !!v });
    if (!r.ok) return { ok: false }; const d = r.data || {}; return { ok: d.ok !== false };
  }
  async function adminBroadcast(text) {
    const r = await SB.rpc('admin_broadcast', { p_text: text });
    if (!r.ok) return { ok: false }; const d = r.data || {}; return { ok: d.ok !== false };
  }
  async function pullFlags() {
    const r = await SB.select('app_settings', 'select=key,value');
    if (r.ok) { DB.appFlags = DB.appFlags || {}; (r.rows || []).forEach(x => { DB.appFlags[x.key] = x.value === true || x.value === 'true'; }); }
    return r.ok;
  }
  async function friendSend(rq) {
    return await SB.rpc('send_friend_request', { p_to: rq.to });
  }
  async function friendResolve(rq) {
    return await SB.rpc('resolve_friend_request', { p_id: rq.id, p_accept: rq.st === 'accepted' });
  }
  async function addGroupMembers(gid, ids) {
    const r = await SB.rpc('add_group_members', { p_group_id: gid, p_user_ids: ids || [] });
    return r;
  }
  async function groupJoin(gid) {
    const r = await SB.rpc('join_group', { p_group_id: gid });
    return r.ok ? { ok: true, data: r.data || {} } : { ok: false, error: r.error || '' };
  }
  async function groupMyJoinState(gid) {
    const r = await SB.rpc('my_group_join_state', { p_group_id: gid });
    return r.ok ? (r.data || 'none') : 'none';
  }
  async function groupInvite(gid) {
    const r = await SB.rpc('get_group_invite', { p_group_id: gid });
    return r.ok ? { ok: true, data: r.data || {} } : { ok: false, error: r.error || '' };
  }
  async function groupInviteRegen(gid) {
    const r = await SB.rpc('regenerate_group_invite', { p_group_id: gid });
    return r.ok ? { ok: true, code: r.data } : { ok: false, error: r.error || '' };
  }
  async function groupInvitePreview(code) {
    const r = await SB.rpc('group_invite_preview', { p_code: code });
    return r.ok ? { ok: true, data: r.data } : { ok: false, error: r.error || '' };
  }
  async function groupJoinLink(code) {
    const r = await SB.rpc('join_group_via_link', { p_code: code });
    return r.ok ? { ok: true, data: r.data || {} } : { ok: false, error: r.error || '' };
  }
  async function reportViolation(kind, refType, refId) {
    const r = await SB.rpc('report_my_violation', { p_kind: kind || 'other', p_ref_type: refType || null, p_ref_id: refId || null });
    return r.ok;
  }
  /* ---------- كلمة السر وكود الاسترجاع على السيرفر ---------- */
  function fmtCode(raw) { return raw.match(/.{4}/g).join('-'); }
  async function freshCode(u) {
    const raw = rndStr(16, RC_ALPHA);
    const r = await SB.rpc('set_recovery_code', { p_code: raw });
    if (!r.ok) { toast('كود الاسترجاع محفظش على السيرفر، جرّب تعمله تاني من الأمان'); }
    return fmtCode(raw);
  }
  async function verifyPass(pass) {
    const ss = SB.session(); const em = (ss && ss.user && ss.user.email) || '';
    if (!em) return false;
    const s0 = SB.session(); const r = await SB.signIn(em, pass); return !!r.ok;
  }
  async function changePassword(cur, np) {
    if (!(await verifyPass(cur))) return { ok: false, error: 'كلمة السر الحالية غلط' };
    return await SB.updatePassword(np);
  }
  async function recover(ident, code, np) {
    const idn = ident.indexOf('@') > 0 ? ident.toLowerCase() : (/^[a-z0-9._@]{3,}$/i.test(ident) && /[a-z]/i.test(ident) ? ident.replace(/^@/, '').toLowerCase() : normPhone(ident));
    const r = await SB.recoverAccount(idn, String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), np);
    return r;
  }

  /* ---------- حساب ---------- */
  async function register(d) {
    if (!enabled()) { toast('التسجيل محتاج إنترنت'); return; }
    const ident = String(d.id || '').trim(), email = pseudo(ident), isPage = d.page === 'on';
    const r = await SB.signUp(email, d.pass, String(d.name || '').trim(), { account_type: isPage ? 'page' : 'personal', category: d.cat });
    if (!r.ok) { toast(r.error === 'الإيميل ده مستخدم بالفعل' ? (ident.indexOf('@') > 0 ? 'الإيميل ده مستخدم بالفعل، ادخل بحسابك' : 'الرقم ده مستخدم بالفعل، ادخل بحسابك') : r.error); return; }
    if (!SB.signedIn()) { toast('الحساب اتعمل. جرّب تدخل دلوقتي'); nav('#/auth?login=1'); return; }
    DB.session = SB.uid(); await pull(true); rtStart();
    const me = DB.users.find(u => u.id === DB.session);
    const rn = String(d.username || '').trim().replace(/^@/, '').toLowerCase();
    const ur = await SB.update('profiles', 'id=eq.' + DB.session, { username: rn, display_name: String(d.name || '').trim(), category: d.cat, account_type: isPage ? 'page' : 'personal' });
    if (me) { me.name = String(d.name || '').trim(); me.cat = d.cat; me.page = isPage; me.phone = ident.indexOf('@') > 0 ? '' : ident.replace(/\D/g, ''); me.email = ident.indexOf('@') > 0 ? ident.toLowerCase() : ''; if (ur.ok) me.username = rn; }
    try { localStorage.setItem('souq_dev_acct', DB.session); } catch (x) { }
    if (ident.indexOf('@') < 0) { const ph = normPhone(ident); const pr = await SB.insert('profile_private', { user_id: DB.session, phone: ph }); if (!pr.ok) await SB.update('profile_private', 'user_id=eq.' + DB.session, { phone: ph }); }
    save();
    if (!ur.ok) { toast('الحساب اتعمل، بس @' + rn + ' محجوز. اختار اسم مستخدم تاني'); nav('#/settings/edit'); return; }
    if (me) { const rc = await freshCode(me); save(); UI.afterRc = '#/feed'; showRecovery(rc, 'تمام، حسابك اتعمل. ده كود الاسترجاع'); }
    else nav('#/feed');
  }
  async function login(ident, pass) {
    const r = await SB.signIn(pseudo(ident), pass);
    if (!r.ok) return r;
    DB.session = SB.uid(); await pull(true); rtStart();
    return { ok: true };
  }
  async function logout() { rtStop(); try { await SB.signOut(); } catch (e) { } st = { prof: '', myLikes: null, myPosts: null, myComments: null, sync: 0 }; }
  function start() {
    if (poll) return; if (typeof SB === 'undefined') return;
    const tick = () => { if (document.hidden || !active()) return; if (typeof UI !== 'undefined' && (UI.storyUser || UI.hlView)) return; pull().then(ch => { if (ch && !busy) { try { if (typeof UI !== 'undefined' && (UI.storyUser || UI.hlView)) return; render._keepScroll = true; if (!document.activeElement || !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) render(); } catch (e) { } } }); };
    poll = setInterval(tick, 45000); chatPoll = setInterval(chatTick, 6000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
    window.addEventListener('online', () => { tick(); sched(); });
    if (active()) { rtStart(); pull(true).then(() => { st.myLikes = st.myLikes || new Set(); try { render._keepScroll = true; render(); } catch (e) { } }); }
  }
  return { markRead, pullUsers, adminSetAdmin, adminSetConfig, adminExport, loadConfig, adminDeletePost, adminDeleteStory, adminDeleteComment, friendSend, friendResolve, adminBan, adminDeleteUser, adminSetFlag, adminBroadcast, pullFlags, adminFindUser, adminSetVerified, sendEmailCode, verifyEmailCode, resetPasswordWithCode, checkText, uploadAudio, sampleFrames, uploadVideoFrames, searchUsers, groupSettings, addGroupMembers, groupJoinRequests, groupResolveRequest, groupJoin, groupMyJoinState, groupInvite, groupInviteRegen, groupInvitePreview, groupJoinLink, reviewQueue, resolvePost, createHighlight, addStoryToHighlight, repairHighlightMedia, storyMediaMap, renameHighlight, removeHighlightItem, removeHighlight, pinPost, reportViolation, purgeDemo, signDB, freshCode, verifyPass, changePassword, recover, fmtCode, dbg: () => st, setRequestState, pullChats, enabled, active, isRemote, register, login, logout, pull, sched, start, pseudo, pushAll, ensureUrl };
})();
SYNC.start();
setInterval(function () { try { if (SYNC.active() && !document.hidden) SYNC.signDB().then(function (ch) { if (ch) { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } } }); } catch (e) { } }, 240000);
/* صورة سيرفر اتمسحت (فحص الميديا) بدل الأيقونة المكسورة */
document.addEventListener('error', function (e) {
  const t = e.target; if (!t || t.tagName !== 'IMG' || t.dataset.gone || !/\/storage\/v1\/object\/(public|sign)\//.test(String(t.src))) return;
  if (t.dataset.fbvid) {
    /* الفريم المصغّر مش موجود: نرجع للفيديو نفسه بدل علامة المحتوى المحذوف */
    try { if (typeof _vfBad !== 'undefined') _vfBad[String(t.src)] = 1; } catch (e0) { }
    try {
      const v = document.createElement('video');
      v.className = t.className || ''; v.muted = true; v.playsInline = true; v.preload = 'metadata';
      v.setAttribute('data-mid', t.dataset.fbvid);
      if (t.parentNode) t.parentNode.replaceChild(v, t);
      try { hydrateMedia(); } catch (e2) { }
      return;
    } catch (e2) { }
  }
  t.dataset.gone = '1';
  t.src = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="#0e1218"/><text x="50%" y="50%" fill="#6b7686" font-size="20" text-anchor="middle" font-family="sans-serif">محتوى محذوف</text></svg>');
}, true);
