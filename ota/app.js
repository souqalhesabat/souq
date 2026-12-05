'use strict';
/* سوق الحسابات — النسخة الأولى (PWA) */

const APP = {
  name: 'سوق الحسابات',
  tag: 'سوق حسابات وخدمات السوشيال ميديا',
  ownerPhone: '201067406934',
  supportPhone: '201063464878', /* واتساب الدعم — قيمة واحدة للتغيير */
  /* رابط المشاركة: الدومين اللي التطبيق مستضاف عليه (بدون سلاش في الآخر).
     فاضي = اللينكات بتستخدم دومين الصفحة الحالية لو موجود، وإلا مفيش لينك. */
  shareBase: 'https://souqalhesabat.github.io/souq',
  /* مكان التحميل اللي زرار «نزّل التطبيق» بيفتحه — قيمة واحدة للتغيير */
  storeUrl: 'https://souqalhesabat.github.io/souq/app.apk',
  ownerUsername: 'adhamhamdy1',
  /* تسجيل/استرجاع بكود إيميل — مقفول لحد ما الباك إند يأكد إن الإرسال شغّال. يتفتح بسطر واحد: otp: true */
  otp: false,
  version: '5.99.76'
};

const TYPES = {
  sell:    { label: 'حساب للبيع',  short: 'للبيع',  color: 'cyan'  },
  buy:     { label: 'مطلوب حساب',  short: 'مطلوب',  color: 'gold'  },
  service: { label: 'خدمة',        short: 'خدمة',   color: 'teal'  },
  request: { label: 'طلب خدمة',    short: 'طلب',    color: 'blue'  },
  social:  { label: 'منشور',       short: 'منشور',  color: 'teal'  },
  general: { label: 'بوست',       short: 'بوست',  color: 'blue'  }
};
const PLATFORMS = ['تيك توك', 'إنستجرام', 'فيسبوك', 'يوتيوب', 'سناب شات', 'منصة تانية'];
const COUNTRIES = ['مصر', 'السعودية', 'الإمارات', 'الكويت', 'قطر', 'الأردن', 'المغرب', 'الجزائر', 'تونس', 'العراق', 'أمريكا', 'فرنسا', 'ألمانيا', 'بريطانيا', 'تانية'];
const SAFETY = [
  ['احترس من النصب', 'اتعامل عن طريق وسيط.'],
  ['وسيط أدهم حمدي', 'متاح للوساطة في الصفقات.']
];

/* ---------------- storage ---------------- */
const KEY = 'souq_v2';
let DB = null;
const UI = { mf: { platform: '', country: '', sort: 'new', verified: false, min: '', max: '', lvl: '', open: false }, reportFor: null, revealed: {}, tour: null, tab: 'all', q: '', sheetFor: null, adminTab: 'pending', authTab: 'phone', composeType: 'general', chatId: null, installSeen: false, composeMedia: [], menuFor: null, composeZone: 'market', profileTab: 'market', socialTab: 'posts', expQ: '', shareFor: null, shareQ: '', otp: { email: '', step: '', ok: false, purpose: 'signup', busy: false, pass: '' }, admQ: '', admRes: null, admBusy: false, stickerTray: false, voiceChat: null, replyTo: null, storyUser: null, storyIdx: 0, storySheet: false, stMenu: 0, updForce: false, musicPick: false, musicQ: '', storyMusic: null };
let deferredPrompt = null;

function isU2(id) { return /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(String(id || '')); }
function uid(p) { return (p || 'id') + Math.random().toString(36).slice(2, 9); }
function now() { return Date.now(); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function hash(p) { let h = 5381; const s = 'souq::' + p; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'h' + Math.abs(h).toString(36); }

function seed() {
  return { users: [], posts: [], likes: [], comments: [], chats: [], ratings: [], follows: [], freqs: [], stories: [], notifs: [], saves: [], blocks: [], mutes: [], searches: [], session: null, v: 13 };
}
function migrate() {
  DB.follows = DB.follows || [];
  DB.stories = DB.stories || [];
  DB.notifs = DB.notifs || [];
  DB.saves = DB.saves || [];
  DB.blocks = DB.blocks || [];
  DB.mutes = DB.mutes || [];
  DB.searches = DB.searches || [];
  DB.groups = DB.groups || [];
  DB.users.forEach(u => {
    if (!u.username) u.username = uniqueUsername(u.owner ? 'souq' : unameBase(u), u.id);
    u.photo = u.photo || '';
    u.stickers = u.stickers || [];
    u.banner = u.banner || '';
    u.services = u.services || '';
  });
  DB.posts.forEach(p => { if (!p.zone) p.zone = 'market'; });
  (DB.comments || []).forEach(c => { c.likes = c.likes || []; });
  DB.v = 13; save();
}
function unameBase(u) {
  if (u.email) { const b = String(u.email).split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, ''); if (b.length >= 3) return b.slice(0, 18); }
  const d = String(u.phone || '').replace(/\D/g, '');
  return 'user' + (d ? d.slice(-4) : Math.floor(Math.random() * 9000 + 1000));
}
function uniqueUsername(base, selfId) {
  let b = String(base || '').toLowerCase().replace(/[^a-z0-9._]/g, '');
  if (!/^[a-z0-9._]{3,20}$/.test(b)) b = 'user' + Math.floor(Math.random() * 9000 + 1000);
  let c = b, i = 1;
  while (DB && DB.users.some(u => u.username === c && u.id !== selfId)) { c = b.slice(0, 16) + (i++); if (i > 99) break; }
  return c;
}
function byUsername(name) { return DB.users.find(u => u.username === String(name || '').toLowerCase()); }
function folHidden(u) { return !!(u && (u.hideFollowers === true || u.showFollowers === false)); }
function fingHidden(u) { return !!(u && u.hideFollowing === true); }
function canSeeFol(u) { const m = me(); return !u || !!(m && m.id === u.id) || !folHidden(u); }
function canSeeFing(u) { const m = me(); return !u || !!(m && m.id === u.id) || !fingHidden(u); }
function folCount(u) { return canSeeFol(u) ? fmtK(followersOf(u.id).length) : '—'; }
function fingCount(u) { return canSeeFing(u) ? fmtK(followingOf(u.id).length) : '—'; }
function followersOf(uid2) { return (DB.follows || []).filter(f => f.userId === uid2).map(f => user(f.followerId)).filter(x => DB.users.some(y => y.id === x.id)); }
function followingOf(uid2) { return (DB.follows || []).filter(f => f.followerId === uid2).map(f => user(f.userId)).filter(x => DB.users.some(y => y.id === x.id)); }
function freqsAll() { DB.freqs = DB.freqs || []; return DB.freqs; }
function freqBetween(a, b) { return freqsAll().find(function (r) { return (r.from === a && r.to === b) || (r.from === b && r.to === a); }) || null; }
function isFriend(a, b) { if (!a || !b) return false; const r = freqBetween(a, b); return !!(r && r.st === 'accepted'); }
function freqIncoming(uid2) { return freqsAll().filter(function (r) { return r.to === uid2 && r.st === 'pending'; }); }
function freqSent(uid2) { return freqsAll().filter(function (r) { return r.from === uid2 && r.st === 'pending'; }); }
function friendBadge(u) { const m = me(); return (m && u && u.id !== m.id && isFriend(m.id, u.id)) ? '<span class="fmark">' + ICO.check + ' صديق</span>' : ''; }
function friendsOf(uid2) {
  const fr = freqsAll().filter(function (r) { return r.st === 'accepted' && (r.from === uid2 || r.to === uid2); }).map(function (r) { return r.from === uid2 ? r.to : r.from; });
  const f = DB.follows || [];
  const mutual = f.filter(x => x.followerId === uid2 && f.some(y => y.userId === uid2 && y.followerId === x.userId)).map(x => x.userId);
  const chatIds = DB.chats.filter(c => c.status !== 'declined' && (c.a === uid2 || c.b === uid2)).map(c => c.a === uid2 ? c.b : c.a);
  return [...new Set(mutual.concat(chatIds).concat(fr))].map(id2 => user(id2)).filter(x => DB.users.some(y => y.id === x.id));
}
function checkBuild() {
  try {
    const BK = 'souq_build', CK = 'souq_clean18';
    /* أول تشغيل بعد النسخة النضيفة: امسح أي حالة قديمة (نماذج/جلسة محلية) مرة واحدة بس */
    if (!localStorage.getItem(CK)) {
      localStorage.removeItem(KEY);
      localStorage.removeItem('souq_sb_session');
      localStorage.removeItem('souq_dev_acct');
      localStorage.removeItem('souq_last');
      localStorage.removeItem('souq_pending_route');
      localStorage.setItem(CK, '1');
    }
    localStorage.setItem(BK, APP.version);
  } catch (e) { }
}
function purgeSample() {
  try {
    const demoIds = new Set((DB.users || []).filter(u => u.demo || u.beta || u.id === 'u_owner').map(u => u.id));
    DB.users = (DB.users || []).filter(u => !demoIds.has(u.id));
    DB.posts = (DB.posts || []).filter(p => !p.demo && !p.beta && !demoIds.has(p.authorId));
    DB.stories = (DB.stories || []).filter(s2 => !s2.demo && !demoIds.has(s2.userId));
    DB.comments = (DB.comments || []).filter(c => !c.demo && !demoIds.has(c.userId));
    DB.chats = (DB.chats || []).filter(c => !demoIds.has(c.a) && !demoIds.has(c.b));
    DB.groups = (DB.groups || []).filter(g => !g.demo);
    DB.demo = false;
    save();
  } catch (e) { }
}
function load() {
  checkBuild();
  try { const r = localStorage.getItem(KEY); if (r) { DB = JSON.parse(r); if (DB.users) { migrate(); purgeSample(); return; } } } catch (e) { }
  DB = seed(); save();
}
var _saveT = 0, _saveDirty = false;
function saveNow() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } _saveDirty = false; }
function save() {
  _saveDirty = true;
  if (!_saveT) { _saveT = setTimeout(function () { _saveT = 0; if (_saveDirty) saveNow(); }, 700); }
  try { if (typeof SYNC !== 'undefined') SYNC.sched(); } catch (e) { }
}
window.addEventListener('pagehide', function () { if (_saveDirty) saveNow(); });
document.addEventListener('visibilitychange', function () { if (document.hidden && _saveDirty) saveNow(); });

/* ---------------- media store (فيديو/ملفات كبيرة في IndexedDB) ---------------- */
function isVidRef(s) { return /^idbv:/.test(s || '') || /^data:video/.test(s || ''); }
const MDB = {
  _db: null,
  open() {
    return new Promise((res, rej) => {
      if (MDB._db) return res(MDB._db);
      const r = indexedDB.open('souq-media', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('media'); };
      r.onsuccess = () => { MDB._db = r.result; res(r.result); };
      r.onerror = () => rej(r.error);
    });
  },
  async put(id, blob) {
    const db = await MDB.open();
    return new Promise((res, rej) => { const tx = db.transaction('media', 'readwrite'); tx.objectStore('media').put(blob, id); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
  },
  async get(id) {
    const db = await MDB.open();
    return new Promise((res, rej) => { const rq = db.transaction('media').objectStore('media').get(id); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); });
  }
}
const _objUrls = {};
async function mediaURL(ref) {
  if (!/^idbv:/.test(ref)) return ref;
  if (_objUrls[ref]) return _objUrls[ref];
  const blob = await MDB.get(ref.slice(5));
  if (!blob) return null;
  return (_objUrls[ref] = URL.createObjectURL(blob));
}
function hydrateMedia() {
  document.querySelectorAll('[data-mid]').forEach(el => {
    if (el.dataset.hydrated) return;
    el.dataset.hydrated = '1';
    const ref = el.getAttribute('data-mid');
    mediaURL(ref).then(url => {
      if (url) {
        const isVid = el.tagName === 'VIDEO';
        el.src = isVid && url.indexOf('#') < 0 ? url + '#t=0.1' : url;
        if (isVid && el.hasAttribute('data-autoplay')) el.play().catch(() => { });
        else if (isVid) {
          const seek = function () { try { if (el.currentTime < 0.05) el.currentTime = 0.1; } catch (e) { } };
          el.addEventListener('loadedmetadata', seek, { once: true });
          el.addEventListener('loadeddata', seek, { once: true });
          seek();
        }
      }
      else { const w = el.closest('.mi, .pcell, .reel, .sv-media, .mp'); if (w) w.classList.add('media-missing'); }
    }).catch(() => { });
  });
}
/* ---------- صورة مصغّرة للفيديو ---------- */
/* مسار الفريم اللي السيرفر بيحفظه جنب الفيديو: <...>/public/<bucket>/<dir>/vf/<vid>_1.jpg */
var _vfBad = {};
function frameOfVideo(url) {
  try {
    const m = String(url || '').match(/^(.*\/storage\/v1\/object\/public\/[a-z-]+\/)(.+)$/);
    if (!m) return '';
    const pre = m[1], rest = m[2], i = rest.lastIndexOf('/');
    if (i < 0) return '';
    const dir = rest.slice(0, i + 1), file = rest.slice(i + 1);
    const vid = file.replace(/\.[a-z0-9]+$/i, '');
    if (!vid) return '';
    const u = pre + dir + 'vf/' + vid + '_1.jpg';
    if (_vfBad[u]) return '';
    return u;
  } catch (e) { return ''; }
}
function makeThumb(ref) {
  return new Promise(function (resolve) {
    try {
      mediaURL(ref).then(function (url) {
        if (!url) return resolve('');
        const v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
        let done = false;
        const fin = function (val) { if (done) return; done = true; try { v.removeAttribute('src'); } catch (e) { } resolve(val || ''); };
        v.onloadeddata = function () {
          try {
            const w = v.videoWidth || 360, h = v.videoHeight || 640;
            const sc = Math.min(1, 480 / Math.max(w, h));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
            c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
            fin(c.toDataURL('image/jpeg', 0.7));
          } catch (e) { fin(''); }
        };
        v.onerror = function () { fin(''); };
        v.src = url;
        try { v.currentTime = 0.1; } catch (e) { }
        setTimeout(function () { fin(''); }, 6000);
      }).catch(function () { resolve(''); });
    } catch (e) { resolve(''); }
  });
}
var _vtCache = {};
function storyPic(s) {
  if (!s) return '';
  if (s.kind === 'video') {
    const t = _vtCache[s.media] || s.thumb || frameOfVideo(s.media);
    if (t) return '<img src="' + esc(t) + '" alt="" loading="lazy" data-fbvid="' + esc(s.media) + '">';
    thumbQueue(s.media);
    return '<span class="st-ph"></span>';
  }
  return s.media ? '<img src="' + esc(s.media) + '" alt="" loading="lazy">' : '';
}
function vidThumbHTML(ref) {
  const t = _vtCache[ref] || frameOfVideo(ref);
  if (t) return '<img class="st-img" src="' + esc(t) + '" alt="" loading="lazy" data-fbvid="' + esc(ref) + '"><span class="st-play">' + ICO.play + '</span>';
  /* مفيش فريم لسه: بلاش عنصر فيديو (بيظهر أسود ويقفز) — بلاص محايد ثابت + نجهّز الفريم في الخلفية */
  thumbQueue(ref);
  return '<span class="st-ph"></span><span class="st-play">' + ICO.play + '</span>';
}
var _tq = {}, _tqBusy = false;
function thumbQueue(ref) {
  if (!ref || _tq[ref] || _vtTried[ref]) return;
  _tq[ref] = 1;
  if (_tqBusy) return;
  _tqBusy = true;
  setTimeout(function () {
    _tqBusy = false;
    const k = Object.keys(_tq)[0]; if (!k) return;
    delete _tq[k];
    _vtTried[k] = 1;
    makeThumb(k).then(function (t) {
      if (!t) return;
      _vtCache[k] = t;
      (DB.stories || []).forEach(function (x) { if (x.media === k) x.thumb = t; });
      (DB.myStoriesAll || []).forEach(function (x) { if (x.media === k) x.thumb = t; });
      try { save(); } catch (e) { }
      try { render._keepScroll = true; render(); } catch (e) { }
    });
  }, 60);
}
var _tbBusy = false;
var _vtTried = {};
function thumbBackfill() {
  if (_tbBusy) return; _tbBusy = true;
  const list = (DB.stories || []).filter(s => s.kind === 'video' && s.media && !s.thumb && !_vtCache[s.media] && !_vtTried[s.media]).slice(0, 3);
  let pr = Promise.resolve();
  list.forEach(function (s) {
    _vtTried[s.media] = 1;
    pr = pr.then(function () {
      return makeThumb(s.media).then(function (t) {
        if (t) {
          _vtCache[s.media] = t; s.thumb = t;
          try { save(); } catch (e) { }
          try { render._keepScroll = true; render(); } catch (e) { }
        }
      });
    });
  });
  pr.then(function () { _tbBusy = false; }, function () { _tbBusy = false; });
}
setTimeout(thumbBackfill, 6000);

function me() { const u = DB.session ? DB.users.find(x => x.id === DB.session) : null; return u && !u.banned ? u : null; }
function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.length === 11 && d.indexOf('01') === 0) d = '20' + d.slice(1);
  return d;
}
function isOwner(u) {
  /* صاحب التطبيق بس: من صف السيرفر (profiles.is_admin) — مفيش أي فلاج محلي */
  return !!(u && u.isAdmin === true);
}
function ownerUser() { return DB.users.find(u => String(u.username || '').toLowerCase() === String(APP.ownerUsername || '').toLowerCase()) || null; }
function applyCfg() {
  const c = (DB && DB.cfg) || {};
  if (c.app_name && String(c.app_name).trim()) APP.name = String(c.app_name).trim();
  if (c.categories && String(c.categories).trim()) {
    const l = String(c.categories).split(/\n|،|,/).map(x => x.trim()).filter(Boolean);
    if (l.length && typeof CATS !== 'undefined') { CATS.length = 0; l.forEach(x => CATS.push(x)); }
  }
}
function isAdmin() { const m = me(); return !!(m && m.isAdmin === true); }
/* فلاجز السيرفر: لو الصف مش موجود أو القيمة مش مقروءة، بنعتبرها الوضع العادي (التسجيل مفتوح، مفيش صيانة) */
function flagOn(k, d) {
  try {
    const f = DB && DB.appFlags;
    if (!f || !Object.prototype.hasOwnProperty.call(f, k)) return d;
    const v = f[k];
    if (v === true || v === 'true' || v === 1 || v === '1') return true;
    if (v === false || v === 'false' || v === 0 || v === '0') return false;
    return d;
  } catch (e) { return d; }
}
function user(id) { return DB.users.find(u => u.id === id) || { id, name: 'مستخدم', verified: false }; }
/* ---------------- moderation (client-side) ---------------- */
const BRAND_WORDS = ['متجر', 'ماركت', 'سوق', 'شركه', 'شركة', 'مكتب', 'ستور', 'شوب', 'رسمي', 'الرسمي', 'اعلانات', 'بوستات', 'حسابات', 'تيك', 'توك', 'انستجرام', 'إنستجرام', 'فيسبوك', 'يوتيوب', 'store', 'shop', 'market', 'official', 'tiktok', 'instagram', 'facebook', 'youtube', 'ads', 'accounts', 'agency', 'company', 'team', 'vip', 'admin'];
function nameError(name, isPage) {
  const n = String(name || '').replace(/\s+/g, ' ').trim();
  if (isPage) {
    if (n.length < 2 || n.length > 40) return 'اسم الصفحة من ٢ لـ ٤٠ حرف';
    if (/https?:|www\.|\.com|\.net|@|\d{6,}/i.test(n)) return 'اسم الصفحة مينفعش يكون فيه لينك أو إيميل أو رقم تليفون';
    if (!/^[\p{L}\p{M}\p{N} .&'\-]+$/u.test(n)) return 'اسم الصفحة: حروف وأرقام ومسافات بس (من غير رموز أو إيموجي)';
    return '';
  }
  if (/https?:|www\.|\.com|@/i.test(n)) return 'الاسم لازم يكون اسم شخص حقيقي، من غير لينكات أو إيميلات';
  if (/\d|[\u0660-\u0669]/.test(n)) return 'الاسم لازم يكون من غير أرقام. اكتب اسمك الحقيقي، مثال: ادهم حمدي';
  if (!/^[\p{Script=Arabic}\p{M}A-Za-z]+( [\p{Script=Arabic}\p{M}A-Za-z]+)+$/u.test(n)) return 'اكتب اسمك الحقيقي من كلمتين على الأقل، بحروف عربي أو إنجليزي بس (من غير رموز أو إيموجي). مثال: ادهم حمدي';
  if (n.split(' ').some(w => w.replace(/\p{M}/gu, '').length < 2)) return 'كل كلمة في الاسم لازم تكون حرفين على الأقل';
  if (n.split(' ').some(w => BRAND_WORDS.indexOf(w.toLowerCase()) >= 0)) return 'الاسم الشخصي مينفعش يكون فيه كلمات متاجر أو شعارات أو أسماء منصات. لو ده متجر، سجّل كـ"صفحة / متجر".';
  if (modCheck(n)) return 'الاسم فيه ألفاظ مخالفة لمعايير المجتمع';
  return '';
}
function normAr(t) {
  return ' ' + String(t || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/(.)\1{2,}/g, '$1$1').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ') + ' ';
}
const BAD_SEVERE = ['كس امك', 'كسمك', 'كس اختك', 'نيك', 'نيكني', 'متناك', 'متناكه', 'شرموط', 'شرموطه', 'عرص', 'قحبه', 'عاهره', 'خول', 'سكس', 'طيز', 'بزاز', 'عريان', 'عاريه', 'فيديو جنسي', 'اباحي', 'اباحيه',
  'كسم', 'كسمه', 'كس ام', 'ابن المتناكه', 'ابن الشرموطه', 'ابن الوسخه', 'ابن العرص', 'ولاد الكلب', 'ولاد الوسخه', 'منيوك', 'منيوكه', 'متناكين', 'شراميط', 'عرصه', 'معرص', 'خولات', 'ديوث', 'ديوس', 'غبي', 'غبيه', 'حمار', 'حمارة', 'حيوان', 'حقير', 'حقيره', 'زباله', 'وسخ', 'وسخه', 'كلب', 'كلبه', 'ابن الكلب', 'يا كلب', 'منحط', 'ندل', 'خرا', 'زفت', 'بهيم', 'يا بهيم', 'قذر', 'قذره', 'sex', 'porn', 'nude', 'nudes', 'xxx', 'fuck', 'fucking', 'dick', 'pussy', 'bitch', 'slut', 'whore', 'nigger'];
const BAD_MILD = ['تافه', 'نصاب', 'حرامي',
  'stupid', 'idiot', 'moron', 'loser', 'trash', 'shut up'];
function modCheck(text) {
  const n = normAr(text);
  if (!n.trim()) return null;
  if (BAD_SEVERE.some(w => n.indexOf(' ' + normAr(w).trim() + ' ') >= 0)) return 'severe';
  const sq = n.replace(/\s+/g, '');
  if (['شرموط', 'قحبه', 'كسمك', 'متناك', 'نيكمك', 'ابنالكلب', 'ابنالمتناكه', 'عاهره', 'porn', 'fuck'].some(w => sq.indexOf(w) >= 0)) return 'severe';
  if (BAD_MILD.some(w => n.indexOf(' ' + normAr(w).trim() + ' ') >= 0)) return 'mild';
  return null;
}
function autoReport(kind, targetId, reason) {
  DB.reports = DB.reports || [];
  DB.reports.push({ id: uid('r'), kind: kind, targetId: targetId, reason: reason || 'auto', by: 'auto', at: now(), status: 'open' });
}
function reportTarget(r) {
  const k = r.kind || 'post', t = r.targetId || r.postId || r.userId || '';
  if (k === 'post') { const p = DB.posts.find(x => x.id === t); return p ? { ok: 1, author: p.authorId, label: 'منشور', text: (p.title ? p.title + ' — ' : '') + (p.body || ''), link: '#/post/' + p.id, media: (p.media || []).length } : { ok: 0 }; }
  if (k === 'comment') { const c = DB.comments.find(x => x.id === t); return c ? { ok: 1, author: c.userId, label: 'تعليق', text: c.body, link: '#/post/' + c.postId } : { ok: 0 }; }
  if (k === 'story') { const st = (DB.stories || []).find(x => x.id === t); return st ? { ok: 1, author: st.userId, label: 'قصة', text: st.text || '[' + (st.kind === 'video' ? 'فيديو' : 'صورة') + ']' } : { ok: 0 }; }
  if (k === 'msg') { const pr = t.split('|'); const c = DB.chats.find(x => x.id === pr[0]); const mg = c && c.messages.find(x => x.id === pr[1]); return mg ? { ok: 1, author: mg.from, label: 'رسالة', text: mg.removed ? '[اتشالت]' : (mg.body || '[وسائط]') } : { ok: 0 }; }
  if (k === 'scam') { const q = (DB.scams || []).find(x => x.id === t); return q ? { ok: 1, author: q.by, label: 'بلاغ نصب', text: q.name + ' — ' + (q.accts || []).map(a => a.v).join(' / '), link: '#/scams/' + q.id } : { ok: 0 }; }
  if (k === 'user') { const u = DB.users.find(x => x.id === t); return u ? { ok: 1, author: u.id, label: 'حساب', text: u.name + ' @' + (u.username || '') } : { ok: 0 }; }
  return { ok: 0 };
}
const REPORT_REASONS = [['abuse', 'إساءة أو تحرش أو تنمر'], ['sexual', 'محتوى جنسي أو عري'], ['scam', 'احتيال أو تضليل'], ['hate', 'عنف أو كراهية'], ['spam', 'سبام'], ['other', 'سبب تاني']];
function reportSheet() {
  if (!UI.reportFor) return '';
  const lbl = { scam: 'البلاغ', post: 'المنشور', comment: 'التعليق', story: 'القصة', msg: 'الرسالة', user: 'الحساب' }[UI.reportFor.kind] || 'المحتوى';
  return '<div class="sheet-backdrop rp-bd" data-act="report-close"></div><div class="tour rp" role="dialog"><h3>إبلاغ عن ' + lbl + '</h3><p>اختار السبب.</p>' +
    REPORT_REASONS.map(r => '<button class="btn btn-line btn-block" style="margin-bottom:8px" data-act="report-send" data-r="' + r[0] + '">' + r[1] + '</button>').join('') +
    '<button class="btn btn-ghost btn-block" data-act="report-close">إلغاء</button></div>';
}
const MAX_STRIKES = 4; /* أول مخالفة تحذير + 3 بعدها = إيقاف */
function banUser(u, reason) { if (!u || u.owner || normPhone(u.phone) === APP.ownerPhone) return; u.banned = true; u.banReason = 'مخالفة الإرشادات'; u.bannedAt = now(); }
function strike(u, reason) {
  if (!u || u.owner) return;
  u.warns = (u.warns || 0) + 1; u.lastStrike = reason || '';
  if (u.warns >= MAX_STRIKES) banUser(u, 'تكرار مخالفة معايير المجتمع (' + u.warns + ' مخالفات). آخر مخالفة: ' + (reason || ''));
}
/* مخالفة: بتتسجل على الحساب (سيرفر لو الحساب حقيقي)، والتكرار = إيقاف */
function violation(kind, what, text) {
  const m = me(); if (!m) return;
  const real = typeof SYNC !== 'undefined' && SYNC.active() && isU2(m.id);
  const left = function (n) { return n >= MAX_STRIKES ? '' : ' (' + n + ' من ' + MAX_STRIKES + ')'; };
  if (real) {
    toast('خالفت الإرشادات — المحتوى اترفض');
    (SYNC.checkText ? SYNC.checkText(text || what, kind) : SYNC.reportViolation(kind)).then(function () { return SYNC.pull(true); }).then(function () { render._keepScroll = true; render(); });
  } else {
    strike(m, what); save();
    toast('خالفت الإرشادات — المحتوى اترفض'); if (m.banned) render();
  }
}
/* ---------- هايلايتس القصص ---------- */
function myStoriesAll() {
  const m = me(); if (!m) return [];
  const mine = (DB.myStoriesAll && DB.myStoriesAll.length ? DB.myStoriesAll : (DB.stories || [])).filter(s => s.userId === m.id);
  return mine.slice().sort((a, b) => b.createdAt - a.createdAt);
}
function viewHlPick(sid) {
  const m = me(); if (!m) return gate('الهايلايتس', 'سجّل دخول الأول.');
  const st = myStoriesAll();
  if (sid) {
    const s0 = st.find(x => x.id === sid);
    const hls = (DB.highlights || []).filter(h => h.userId === m.id).sort((x, y) => (x.pos || 0) - (y.pos || 0));
    return '<div class="wrap" style="padding-top:16px"><a href="#/hl-pick" class="backlink">' + ICO.back + ' رجوع</a>' +
      '<h2 class="h2">حطها في هايلايت</h2>' +
      (hls.length ? '<div class="card pad0">' + hls.map(h => '<div class="list-item" data-act="hl-add" data-id="' + h.id + '" data-sid="' + sid + '" role="button"><div class="grow"><div class="ttl">' + esc(h.title || '') + '</div></div></div>').join('') + '</div>' : '') +
      '<div class="set-h">هايلايت جديد</div>' +
      '<form data-form="hl-new"><div class="card"><input name="t" maxlength="30" placeholder="اكتب اسم يبان تحت الدايرة" required style="width:100%;background:none;border:0;color:inherit;font:inherit;font-size:15px;padding:6px 0"></div>' +
      '<input type="hidden" name="sid" value="' + esc(sid) + '">' +
      '<button class="btn btn-primary btn-block" style="margin-top:12px" type="submit">إنشاء</button></form>' +
      '<p class="muted-sm" style="margin-top:10px">الهايلايت بيبان زي البروفايل، عشان كده قصص المقربين مش بتنفع.</p></div>';
  }
  return '<div class="wrap" style="padding-top:16px"><a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2">اختار قصة</h2>' +
    (st.length ? '<div class="hl-grid">' + st.map(s => '<button class="hl-cell" data-act="hl-sel" data-id="' + s.id + '">' +
      (s.kind === 'text' ? '<span>' + esc((s.text || '').slice(0, 40)) + '</span>' : (storyPic(s) + (s.kind === 'video' ? '<span class="st-play">' + ICO.play + '</span>' : ''))) +
      '<i>' + timeAgo(s.createdAt) + '</i></button>').join('') + '</div>' : '<div class="card empty">مفيش قصص لسه.</div>') +
    '</div>';
}
function hlItemsOf(hid) { return (DB.hlItems || []).filter(function (i) { return i.hlId === hid; }).sort(function (a, b) { return (a.pos || 0) - (b.pos || 0) || (a.at || 0) - (b.at || 0); }); }
function hlMediaOf(i) {
  if (!i) return '';
  const own = String(i.media || '');
  if (/^https?:\/\//.test(own)) return own;
  const stx = (DB.stories || []).concat(DB.myStoriesAll || []).find(function (x) { return x.id === i.storyId; });
  const sm = stx ? String(stx.media || '') : '';
  if (/^https?:\/\//.test(sm)) return sm;
  if (own) return own;
  return sm;
}
function hlIsVid(i, med) {
  const stx = i ? (DB.stories || []).concat(DB.myStoriesAll || []).find(function (x) { return x.id === i.storyId; }) : null;
  return !!med && (/\.(mp4|mov|webm)(\?|$)/i.test(med) || (stx && stx.kind === 'video'));
}
function hlStopMedia() {
  try { const v = document.getElementById('hlv-video'); if (v) { v.pause(); v.removeAttribute('src'); try { v.load(); } catch (e) { } } } catch (e) { }
  try { const a = document.getElementById('hlv-audio'); if (a) { a.pause(); a.removeAttribute('src'); try { a.load(); } catch (e) { } } } catch (e) { }
}
function hlStep(dir) {
  const st = UI.hlView; if (!st) return;
  const its = hlItemsOf(st.hid);
  const nx = st.i + dir;
  if (nx < 0) { st.i = 0; render(); return; }
  if (nx >= its.length) { hlStopMedia(); UI.hlView = null; render(); return; }
  hlStopMedia(); st.i = nx; render();
}
function hlViewer() {
  const st = UI.hlView; if (!st) return '';
  const h = (DB.highlights || []).find(function (x) { return x.id === st.hid; });
  const its = hlItemsOf(st.hid);
  if (!h || !its.length) { UI.hlView = null; return ''; }
  if (st.i >= its.length) st.i = its.length - 1;
  const it = its[st.i], med = hlMediaOf(it), vid = hlIsVid(it, med);
  const body = med
    ? (vid ? '<video id="hlv-video" muted playsinline autoplay preload="auto" data-mid="' + esc(med) + '" style="width:100%;height:100%;object-fit:contain;background:#000"></video>'
      : '<img src="' + esc(med) + '" alt="" style="width:100%;height:100%;object-fit:contain;background:#000">')
    : '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:14px;color:#cfd6e2;padding:24px;text-align:center">' + esc(it.text || 'القصة دي مش متاحة') +
      (it && it.id ? '<button class="btn btn-line" data-act="hl-del" data-id="' + esc(it.id) + '">' + ICO.trash + ' احذف العنصر</button>' : '') + '</div>';
  return '<div class="sview">' +
    '<div class="sv-media">' + body + '</div>' +
    '<div class="sv-top"><div class="sv-bars">' + its.map(function (x, k) {
      return '<span class="sv-bar"><i class="' + (k < st.i ? 'done' : k === st.i ? 'on' : '') + '"></i></span>';
    }).join('') + '</div>' +
    '<div class="sv-head"><span class="sv-nm">' + esc(h.title || '') + '</span><span class="sv-tm">' + timeAgo(it.at) + '</span><span class="spacer"></span>' +
    '<button class="sv-x" data-act="hl-open" data-id="' + h.id + '" aria-label="خيارات">' + ICO.more + '</button>' +
    '<button class="sv-x" data-act="hl-vclose" aria-label="قفل">' + ICO.close + '</button></div></div>' +
    '<div class="sv-zone zr" data-act="hl-vnext"></div><div class="sv-zone zl" data-act="hl-vprev"></div>' +
  '</div>';
}
function viewHlOpen(hid) {
  const h = (DB.highlights || []).find(x => x.id === hid);
  if (!h) return '<div class="wrap" style="padding-top:16px"><a href="#/profile" class="backlink">' + ICO.back + ' رجوع</a><div class="card empty">الهايلايت مش موجود.</div></div>';
  const items = (DB.hlItems || []).filter(i => i.hlId === hid).sort((a, b) => (a.pos || 0) - (b.pos || 0));
  return '<div class="wrap" style="padding-top:16px"><a href="#/profile" class="backlink">' + ICO.back + ' رجوع</a>' +
    '<h2 class="h2">' + esc(h.title || '') + '</h2>' +
    '<form data-form="hl-ren" data-id="' + hid + '" class="card" style="margin:10px 0 12px;padding:12px">' +
      '<div class="muted-sm" style="margin-bottom:6px">الاسم اللي تحت الدايرة</div>' +
      '<input name="t" maxlength="30" value="' + esc(h.title || '') + '" placeholder="اكتب اسم يبان تحت الدايرة" style="width:100%;background:none;border:0;color:inherit;font:inherit;font-size:15px;padding:4px 0">' +
      '<button class="btn btn-line btn-block" type="submit" style="margin-top:10px">حفظ الاسم</button></form>' +
    (items.length ? '<div class="hl-grid">' + items.map(i => {
      const stx = (DB.stories || []).concat(DB.myStoriesAll || []).find(function (x) { return x.id === i.storyId; });
      let med = String(i.media || '');
      if (!/^https?:\/\//.test(med) && stx && /^https?:\/\//.test(String(stx.media || ''))) med = stx.media;
      const isVid = /^https?:\/\//.test(med) && (/\.(mp4|mov|webm)(\?|$)/i.test(med) || (stx && stx.kind === 'video'));
      const inner = /^https?:\/\//.test(med)
        ? (isVid ? '<video muted playsinline preload="metadata" data-mid="' + esc(med) + '"></video><span class="st-play">' + ICO.play + '</span>' : '<img src="' + esc(med) + '" alt="" loading="eager">')
        : '<span>' + esc(((i.text || (stx && stx.text) || '').slice(0, 40)) || 'قصة') + '</span>';
      return '<div class="hl-cell">' + inner +
      '<button class="hl-x" data-act="hl-del" data-id="' + i.id + '" aria-label="شيل من البروفايل">' + ICO.close + '</button>' +
      '<i>' + timeAgo(i.at) + '</i></div>';
    }).join('') + '</div>' : '<div class="card empty">الهايلايت فاضي.</div>') + '</div>';
}
function strikeLadder(n) {
  const lbl = ['تحذير أول', 'تحذير ثاني', 'تحذير ثالث'];
  return '<div class="card pad0">' + Array.from({ length: MAX_STRIKES }).map(function (_, i) {
    const k = i + 1, done = n >= k, last = k === MAX_STRIKES;
    return '<div class="list-item" style="opacity:' + (done ? 1 : .55) + '">' +
      '<span class="mark" style="width:30px;height:30px;border-radius:10px;display:grid;place-items:center;flex:0 0 30px;background:' + (last ? 'rgba(210,80,80,.14)' : 'var(--card2,#141a24)') + ';color:' + (last ? '#e0716f' : 'var(--acc,#5b8cf5)') + '"><span style="width:16px;height:16px;display:block">' + (last ? ICO.shield : ICO.warn) + '</span></span>' +
      '<div class="grow" style="margin-inline-start:12px"><div class="ttl">' + (last ? 'إيقاف الحساب نهائي' : lbl[i]) + '</div>' +
      '<div class="sub">' + (done ? 'اتسجلت' : (k === n + 1 ? 'دي اللي جاية' : 'بعدها')) + '</div></div>' +
      (done ? '<span class="mini">✓</span>' : '') + '</div>';
  }).join('') + '</div>';
}
function viewStrikes() {
  const m = me(); if (!m) return gate('المخالفات', 'سجّل دخول الأول.');
  const n = m.warns || 0, left = Math.max(0, MAX_STRIKES - n);
  const log = (DB.strikeLog || []).filter(x => x.userId === m.id);
  const head = n === 0 ? 'مفيش مخالفات على حسابك.' : (left > 0 ? 'فاضلك ' + left + ' مخالفات قبل إيقاف الحساب.' : 'حسابك اتوقف.');
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2">المخالفات</h2>' +
    '<div class="card"><div style="font-size:15px">' + head + '</div>' +
      (n > 0 ? '<div class="sub" style="margin-top:6px">مخالفاتك: ' + n + ' من ' + MAX_STRIKES + '</div>' : '') + '</div>' +
    '<div class="set-h">سلم المخالفات</div>' + strikeLadder(n) +
    (log.length ? '<div class="set-h">المسجل</div><div class="card pad0">' + log.map(x => '<div class="list-item"><div class="grow"><div class="ttl">' + esc(x.reason || 'مخالفة') + '</div><div class="sub">' + timeAgo(x.at) + '</div></div></div>').join('') + '</div>' : '') +
    '<p class="muted-sm" style="margin-top:14px">لو شايف إن في غلط، كلّم الدعم.</p>' +
    '<a class="btn btn-line btn-block" style="margin-top:10px" href="' + wa(APP.supportPhone, 'أهلًا، عندي استفسار على مخالفة في حسابي') + '">تواصل مع الدعم</a>' +
    '</div>';
}
function bannedSession() { const u = DB.session ? DB.users.find(x => x.id === DB.session) : null; return u && u.banned ? u : null; }
function viewBanned(u) {
  const txt = 'السلام عليكم، حسابي @' + (u.username || u.id) + ' (' + u.name + ') اتوقف.\nالسبب: مخالفة الإرشادات' + '\nعايز أراجع القرار.';
  return '<div class="ban"><div class="ban-ico">' + ICO.shield + '</div><h2>الحساب ده موقوف</h2>' +
    '<p>اتوقف حسابك <b>@' + esc(u.username || '') + '</b> لمخالفة الإرشادات.</p>' +
    '<div class="note warn" style="text-align:right">السبب: مخالفة الإرشادات</div>' +
    '<p class="muted-sm">مش هتقدر تستخدم التطبيق بالحساب ده. لو شايف إن ده حصل بالغلط، كلّم الدعم.</p>' +
    '<a class="btn btn-primary btn-block" target="_blank" rel="noopener" href="' + wa(APP.supportPhone, txt) + '">تواصل مع الدعم على واتساب</a>' +
    '<button class="btn btn-ghost btn-block" data-act="logout" style="margin-top:8px">تسجيل خروج</button></div>';
}
function modAct(rid, action) {
  const r = (DB.reports || []).find(x => x.id === rid); if (!r) return;
  const k = r.kind || 'post', t = r.targetId || r.postId || r.userId || '';
  const tg = reportTarget(r);
  const u = tg.ok && k !== 'scam' ? DB.users.find(x => x.id === tg.author) : null;
  if (action === 'remove' && tg.ok) {
    if (k === 'post') { const p = DB.posts.find(x => x.id === t); if (p) p.status = 'removed'; }
    else if (k === 'comment') DB.comments = DB.comments.filter(x => x.id !== t && x.parentId !== t);
    else if (k === 'story') DB.stories = DB.stories.filter(x => x.id !== t);
    else if (k === 'scam') DB.scams = (DB.scams || []).filter(x => x.id !== t);
    else if (k === 'msg') { const pr = t.split('|'); const c = DB.chats.find(x => x.id === pr[0]); const mg = c && c.messages.find(x => x.id === pr[1]); if (mg) { mg.removed = true; mg.body = ''; delete mg.audio; delete mg.sticker; } }
    if (u) { strike(u, 'محتوى اتشال'); if (!u.banned) notify(u.id, 'removed'); }
    (DB.reports || []).forEach(x => { if (x.status !== 'done' && (x.kind || 'post') === k && (x.targetId || x.postId || x.userId) === t) { x.status = 'done'; x.action = 'remove'; } });
  }
  if (action === 'warn' && u) { strike(u, 'تحذير من الإدارة'); if (!u.banned) notify(u.id, 'warn'); }
  if (action === 'ban' && u && !u.owner && normPhone(u.phone) !== APP.ownerPhone) { banUser(u, 'قرار الإدارة بعد مراجعة بلاغ'); (DB.reports || []).forEach(x => { if (x.status !== 'done') { const tt = reportTarget(x); if (tt.ok && tt.author === u.id) { x.status = 'done'; x.action = 'ban'; } } }); }
  if (action === 'sens' && k === 'post') { const p = DB.posts.find(x => x.id === t); if (p) p.sensitive = !p.sensitive; }
  r.status = 'done'; r.action = r.action || action;
  save();
}
function viewReports() {
  const open = (DB.reports || []).filter(r => r.status !== 'done').sort((a, b) => b.at - a.at);
  const banned = DB.users.filter(u => u.banned);
  const rl = x => (REPORT_REASONS.find(y => y[0] === x) || [0, x === 'auto' ? 'فلتر تلقائي (ألفاظ)' : 'بلاغ'])[1];
  const struck = DB.users.filter(u => (u.warns || 0) > 0 && !u.banned && !u.owner);
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2" style="margin-top:10px">لوحة الإدارة</h2>' + adminChips() +
    (open.length ? open.map(r => {
      const tg = reportTarget(r), au = tg.ok ? user(tg.author) : null;
      return '<div class="card admin-card"><div class="post-head"><div class="grow"><div class="pname">' + (tg.ok ? tg.label : 'محتوى محذوف') + ' · <span class="mini pending">' + rl(r.reason) + '</span></div>' +
        '<div class="ptime">' + timeAgo(r.at) + ' · ' + (r.by === 'auto' ? 'تلقائي' : 'من ' + admNameLink(user(r.by), esc(user(r.by).name))) + '</div></div></div>' +
        (tg.ok ? '<p class="post-body"><b>' + admNameLink(au, esc(au.name)) + (au.warns ? ' (تحذيرات: ' + au.warns + ')' : '') + ':</b> ' + esc((tg.text || '').slice(0, 220)) + '</p>' : '') +
        '<div class="rp-acts">' + (tg.ok && tg.link ? '<a class="btn btn-line btn-sm" href="' + tg.link + '">عرض</a>' : '') +
        (tg.ok ? '<button class="btn btn-primary btn-sm" data-act="mod-remove" data-id="' + r.id + '">حذف المحتوى</button><button class="btn btn-line btn-sm" data-act="mod-warn" data-id="' + r.id + '">تحذير</button><button class="btn btn-line btn-sm danger" data-act="mod-ban" data-id="' + r.id + '">إيقاف الحساب</button>' : '') +
        (tg.ok && (r.kind || 'post') === 'post' ? '<button class="btn btn-line btn-sm" data-act="mod-sens" data-id="' + r.id + '">تغطية كحساس</button>' : '') +
        '<button class="btn btn-ghost btn-sm" data-act="mod-dismiss" data-id="' + r.id + '">تجاهل</button></div></div>';
    }).join('') : '<div class="card empty"><div class="big">' + ICO.check + '</div><b>مفيش بلاغات مفتوحة</b></div>') +
    (struck.length ? '<div class="section"><div class="section-head"><h3>مخالفات (' + struck.length + ')</h3></div><div class="card pad0">' + struck.map(u => '<div class="list-item">' + avatar(u) + '<div class="grow"><div class="ttl">' + admNameLink(u, esc(u.name)) + '</div><div class="sub">' + u.warns + ' / ' + MAX_STRIKES + ' مخالفات' + (u.lastStrike ? ' · ' + esc(u.lastStrike) : '') + '</div></div><button class="btn btn-line btn-sm danger" data-act="mod-banuser" data-id="' + u.id + '">إيقاف</button></div>').join('') + '</div></div>' : '') +
    (banned.length ? '<div class="section"><div class="section-head"><h3>حسابات موقوفة (' + banned.length + ')</h3></div><div class="card pad0">' + banned.map(u => '<div class="list-item">' + avatar(u) + '<div class="grow"><div class="ttl">' + admNameLink(u, esc(u.name)) + '</div><div class="sub">' + esc(u.banReason || '') + '</div></div><button class="btn btn-line btn-sm" data-act="mod-unban" data-id="' + u.id + '">فك الإيقاف</button></div>').join('') + '</div></div>' : '') +
    '</div>';
}
function adminChips() {
  const pc = DB.posts.filter(p => p.status === 'approved' && (p.flagged || p.rej === 'market_review')).length, rc = (DB.reports || []).filter(r => r.status !== 'done').length;
  return '<div class="filters" style="flex-wrap:wrap">' +
    '<button class="chip ' + (UI.adminTab === 'stats' ? 'on' : '') + '" data-act="atab" data-v="stats">نظرة عامة</button>' +
    '<button class="chip ' + (UI.adminTab === 'pending' ? 'on' : '') + '" data-act="atab" data-v="pending">غير متحقق (' + pc + ')</button>' +
    '<button class="chip ' + (UI.adminTab === 'reports' ? 'on' : '') + '" data-act="atab" data-v="reports">بلاغات (' + rc + ')</button>' +
    '<button class="chip ' + (UI.adminTab === 'approved' ? 'on' : '') + '" data-act="atab" data-v="approved">منشور</button>' +
    '<button class="chip ' + (UI.adminTab === 'verify' ? 'on' : '') + '" data-act="atab" data-v="verify">تحقق الحسابات</button>' +
    '<button class="chip ' + (UI.adminTab === 'users' ? 'on' : '') + '" data-act="atab" data-v="users">المستخدمين</button>' +
    '<button class="chip ' + (UI.adminTab === 'app' ? 'on' : '') + '" data-act="atab" data-v="app">التطبيق</button></div>';
}
function isBlockedPair(a, b) { return (DB.blocks || []).some(x => (x.by === a && x.userId === b) || (x.by === b && x.userId === a)); }
function iBlocked(uid2) { const m = me(); return !!(m && (DB.blocks || []).some(x => x.by === m.id && x.userId === uid2)); }
function iMuted(uid2) { const m = me(); return !!(m && (DB.mutes || []).some(x => x.by === m.id && x.userId === uid2)); }
function followsUser(uid2) { const m = me(); return !!(m && (DB.follows || []).some(f => f.userId === uid2 && f.followerId === m.id)); }
function isPrivateLocked(u) {
  const m = me();
  if (!u || !u.private) return false;
  if (m && m.id === u.id) return false;
  if (m && isFriend(m.id, u.id)) return false;
  return !followsUser(u.id);
}
function canSee(p, forFeed) {
  const m = me();
  if (m && p.authorId === m.id) return true;
  if (user(p.authorId).banned) return false;
  if (m && isBlockedPair(m.id, p.authorId)) return false;
  if (isPrivateLocked(user(p.authorId))) return false;
  if (forFeed && iMuted(p.authorId)) return false;
  if (p.privacy === 'followers') return !!(m && (DB.follows || []).some(f => f.userId === p.authorId && f.followerId === m.id));
  return true;
}
function rich(t) {
  return esc(t).replace(/(^|[\s(])#([\p{L}\p{N}_]{2,30})/gu, (x, a, b) => a + '<button class="tag" data-act="tag" data-v="' + b + '">#' + b + '</button>');
}
function tagPosts(tag) {
  const t = tag.toLowerCase();
  return DB.posts.filter(p => p.status === 'approved' && canSee(p, true) && new RegExp('(^|[\\s(])#' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}_])', 'iu').test((p.title || '') + ' ' + (p.body || ''))).sort((a, b) => b.createdAt - a.createdAt);
}
function approved() { return DB.posts.filter(p => p.status === 'approved' && canSee(p, true) && (p.zone || 'market') === 'market').sort((a, b) => b.createdAt - a.createdAt); }
function socials() { return DB.posts.filter(p => p.status === 'approved' && canSee(p, true) && p.zone === 'social').sort((a, b) => b.createdAt - a.createdAt); }
function myPosts() { const m = me(); return m ? DB.posts.filter(p => p.authorId === m.id).sort((a, b) => b.createdAt - a.createdAt) : []; }
function likesOf(pid) { return DB.likes.filter(l => l.postId === pid); }
function commentsOf(pid) { return DB.comments.filter(c => c.postId === pid).sort((a, b) => a.createdAt - b.createdAt); }
function ratingsOf(uid2) { return DB.ratings.filter(r => r.userId === uid2); }
function avgRating(uid2) { const r = ratingsOf(uid2); return r.length ? r.reduce((s, x) => s + x.stars, 0) / r.length : null; }
function levelOf(uid2) {
  const n = ratingsOf(uid2).length, steps = [50, 100, 200, 400];
  let lv = 0, th = 0, i = 0;
  while (true) { th += (i < steps.length ? steps[i] : 400); if (n >= th) { lv = i + 1; i++; } else break; }
  return lv;
}
function nextLevelAt(uid2) {
  const n = ratingsOf(uid2).length, steps = [50, 100, 200, 400];
  let th = 0, i = 0;
  while (true) { th += (i < steps.length ? steps[i] : 400); if (n < th) return th; i++; }
}
function notify(toId, kind, postId) {
  const m = me(); if (!m || !toId || toId === m.id) return;
  if (!DB.users.some(u => u.id === toId)) return;
  if (isU2(toId)) return; /* الإشعارات للحسابات الحقيقية بيعملها السيرفر */
  if (MSG_KINDS.indexOf(String(kind)) >= 0) return; /* الرسايل بتظهر على تاب الدردشات مش في الجرس */
  DB.notifs = DB.notifs || [];
  DB.notifs.push({ id: uid('n'), to: toId, from: m.id, kind: kind, postId: postId || '', at: now(), read: false });
  if (DB.notifs.length > 400) DB.notifs = DB.notifs.slice(-400);
}
/* إشعارات الرسايل مش بتظهر في الجرس — بتظهر على تاب الدردشات */
const MSG_KINDS = ['message', 'msg', 'chat-msg'];
function isMsgNotif(n) { return !!n && MSG_KINDS.indexOf(String(n.kind)) >= 0; }
function notifsOf(uid2) { return (DB.notifs || []).filter(n => n.to === uid2 && !isMsgNotif(n)).sort((a, b) => b.at - a.at); }
function unreadNotifs(uid2) { return notifsOf(uid2).filter(n => !n.read).length; }
/* رقم نسخة الأبك (native) لو متاح، ونسخة الويب اللي شغالة */
function nativeCode() {
  try { if (window.SouqNative && typeof SouqNative.verCode === 'function') { const v = +SouqNative.verCode(); if (v > 0) return v; } } catch (e) { }
  return 0;
}
function verLine() { const nc = nativeCode(); return nc ? (APP.version + ' / ' + nc) : APP.version; }
function chatUnreadTotal() {
  const m = me(); if (!m) return 0;
  let n = 0;
  try { myChats().forEach(function (c) { if (c.status === 'request' && c.b === m.id) return; if (c.status === 'declined') return; n += chatUnread(c, m); }); } catch (e) { }
  return n;
}
function syncTabBadge() {
  try {
    const el = document.querySelector('#tabbar a[data-tab="chats"]');
    if (!el) return;
    const n = chatUnreadTotal();
    let b = el.querySelector('i.bdg');
    if (!n) { if (b) b.parentNode.removeChild(b); return; }
    if (!b) { b = document.createElement('i'); b.className = 'bdg'; el.appendChild(b); }
    b.textContent = n > 9 ? '9+' : String(n);
  } catch (e) { }
}
function isSaved(pid) { const m = me(); return !!(m && (DB.saves || []).some(s => s.postId === pid && s.userId === m.id)); }
function savedPosts(uid2) {
  const ids = (DB.saves || []).filter(s => s.userId === uid2).sort((a, b) => b.at - a.at).map(s => s.postId);
  return ids.map(id => DB.posts.find(p => p.id === id)).filter(p => p && (p.status === 'approved' || p.authorId === uid2));
}
function reelsPosts() { return DB.posts.filter(p => p.status === 'approved' && canSee(p, true) && !p.sensitive && (p.media || []).some(isVidRef)).sort((a, b) => b.createdAt - a.createdAt); }

/* ---------------- helpers ---------------- */
function timeAgo(ts) {
  const d = Math.floor((now() - ts) / 1000);
  if (d < 60) return 'الآن';
  if (d < 3600) return Math.floor(d / 60) + ' د';
  if (d < 86400) return Math.floor(d / 3600) + ' س';
  if (d < 604800) return Math.floor(d / 86400) + ' ي';
  const x = new Date(ts); return x.getDate() + '/' + (x.getMonth() + 1);
}
function cleanWa(v) { const n = String(v || '').replace(/\D/g, ''); return n.length >= 8 && n.length <= 15 ? n : ''; }
function cleanFb(v) { let t = String(v || '').trim(); if (!t) return ''; if (!/^https?:\/\//i.test(t)) t = 'https://' + t.replace(/^\/+/, ''); try { const h = new URL(t).hostname.replace(/^www\.|^m\./, ''); return /(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(h) ? t : ''; } catch (e) { return ''; } }
function wa(phone, text) { return 'https://wa.me/' + String(phone || APP.ownerPhone).replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : ''); }
const TOAST_KEEP = ['تم نسخ اليوزر', 'تم التحديث'];
const TOAST_DROP = ['الإيميل اتأكد ✅ كمّل بياناتك', 'البلاغ اتنشر', 'الصوت اتضاف — كمّل القصة', 'اللينك اتنسخ — الصقه في استوري أو رسالة', 'الملصق اتحفظ', 'بيتحفظ…', 'تم', 'طلبك اتبعت — مستني موافقة الأدمن', 'وصل البلاغ — الإدارة هتراجعه'];
const TOAST_DONE = /^(ات|تم |بقى|رجع |خرجت|الرسايل هتوصلك|الرسايل الجديدة هتيجي|حسابك بقى|المنشور بقى)/;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  const t0 = String(msg == null ? '' : msg);
  /* مفيش رسايل نجاح — الحالة على الشاشة هي التأكيد. بنسيب الأخطاء ونسخ اليوزر بس */
  if (TOAST_KEEP.indexOf(t0) < 0 && (TOAST_DONE.test(t0) || TOAST_DROP.indexOf(t0) >= 0)) return;
  el.textContent = t0; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { el.hidden = true; }, 2600);
}
function avatar(u, cls, showCrown) {
  let inner;
  if (u.photo) inner = '<div class="avatar ' + (cls || '') + '"><img src="' + u.photo + '" alt=""></div>';
  else {
    const n = (u.name || 'م').trim().charAt(0);
    const hue = (u.name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 60;
    inner = '<div class="avatar ' + (cls || '') + '" style="--h:' + hue + '">' + esc(n) + '</div>';
  }
  if (!isOwner(u)) return inner;
  /* إطار صاحب التطبيق — من is_admin بتاع السيرفر بس، ويظهر لصاحب الحساب نفسه على بروفايله فقط */
  const _m = me();
  if (!(showCrown === true && _m && _m.id === u.id)) return inner;
  return '<span class="av-own">' + inner + '<span class="av-crown">' + ICO.crown + '</span></span>';
}
var SCROLL_MEM = {};
var _prevHash = (typeof location !== 'undefined' ? location.hash : '');
function nav(h) { location.hash = h; }

function route() {
  const raw = (location.hash || '#/feed').replace(/^#/, '');
  const qs = raw.indexOf('?') >= 0 ? raw.slice(raw.indexOf('?')) : '';
  const parts = raw.split('?')[0].split('/').filter(Boolean);
  return { name: parts[0] || 'feed', arg: parts[1] || '', arg2: parts[2] || '', qs };
}

/* ---------------- icons ---------------- */
const ICO = {
  crown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 17.2h15.6v2.4H4.2z" fill="#f6d98d"/><path d="M4.5 15.3 2.5 6.4l5.8 3.6L12 4l3.7 6 5.8-3.6-2 8.9z" fill="#f0cd7c"/><circle cx="2.5" cy="5.5" r="1.35" fill="#fceec2"/><circle cx="12" cy="3" r="1.55" fill="#fdf5d8"/><circle cx="21.5" cy="5.5" r="1.35" fill="#fceec2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  sticker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8"/><circle cx="9" cy="9.8" r=".6" fill="currentColor"/><circle cx="15" cy="9.8" r=".6" fill="currentColor"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v11"/><circle cx="7" cy="18" r="2.4"/><circle cx="17" cy="15" r="2.4"/></svg>',
  feed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 12a8 8 0 1 1-3.2-6.4"/><path d="M21 4v5h-5"/><path d="M8 12h8M8 15.5h5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14.5 2.5 21.5 9.5l-2.1 2.1-1-1-3.4 3.4.4 3.3-1.6 1.6-3.4-3.4-4.7 4.7-1.3-1.3 4.7-4.7-3.4-3.4L7.3 9l3.3.4 3.4-3.4-1-1z"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 3.5 21.2 19.6H2.8z"/><path d="M12 9.4v4.2" stroke-linecap="round"/><circle cx="12" cy="16.6" r=".9" fill="currentColor" stroke="none"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z"/><path d="m9 12 2 2 4-4"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2.5h6.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4.5" height="14" rx="1.2"/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9L17.5 7M10 11v5M14 11v5"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3.5l1.6 4-2 1.3a11 11 0 0 0 5.6 5.6l1.3-2 4 1.6V18a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="m15.5 11 5-3v8l-5-3z"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M12 20.7s-7.6-4.7-9.9-9C.6 8.6 2.5 4.9 6.2 4.9c2.1 0 3.7 1.1 4.7 2.7.4.7 1.7.7 2.1 0 1-1.6 2.7-2.7 4.7-2.7 3.7 0 5.7 3.7 4.2 6.8-2.4 4.3-9.9 9-9.9 9z"/></svg>',
  heartOn: '<svg viewBox="0 0 24 24" stroke-linejoin="round"><path fill="#e1586e" stroke="#e1586e" stroke-width="1.2" d="M12 20.7s-7.6-4.7-9.9-9C.6 8.6 2.5 4.9 6.2 4.9c2.1 0 3.7 1.1 4.7 2.7.4.7 1.7.7 2.1 0 1-1.6 2.7-2.7 4.7-2.7 3.7 0 5.7 3.7 4.2 6.8-2.4 4.3-9.9 9-9.9 9z"/><ellipse cx="8.1" cy="8.8" rx="2.1" ry="1.4" fill="rgba(255,255,255,.26)" transform="rotate(-24 8.1 8.8)"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.9 9h-3a15.6 15.6 0 0 0-1.2-5.2A8 8 0 0 1 19.9 11zM12 4.1c.9 1.2 1.9 3.4 2.1 6.9h-4.2c.2-3.5 1.2-5.7 2.1-6.9zM8.3 5.8A15.6 15.6 0 0 0 7.1 11h-3a8 8 0 0 1 4.2-5.2zM4.1 13h3c.1 2.2.5 3.9 1.2 5.2A8 8 0 0 1 4.1 13zM12 19.9c-.9-1.2-1.9-3.4-2.1-6.9h4.2c-.2 3.5-1.2 5.7-2.1 6.9zm2.5-1.7c.7-1.3 1.1-3 1.2-5.2h3a8 8 0 0 1-4.2 5.2z"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m5 18 5-5 3 3 3-3 3 3"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M12 3C6.9 3 2.8 6.8 2.8 11.5c0 2.6 1.3 4.9 3.4 6.5-.1 1.1-.6 2.7-1.6 3.9 2-.1 4-1 5.1-1.9.7.2 1.5.3 2.3.3 5.1 0 9.2-3.8 9.2-8.5S17.1 3 12 3z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 4 20 9.5 13.5 15v-3.2C8.8 11.8 5.7 13.6 3.6 17c.4-5.2 3.5-8.7 9.9-9.4V4z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.4-3.4"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 12 21 4l-7 17-3-7-7-2z"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 5 7 7-7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 13 4 4L19 7"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M5.2 8.6h13.6l1 10a1.8 1.8 0 0 1-1.8 2H6a1.8 1.8 0 0 1-1.8-2z" fill="currentColor" stroke="none" opacity=".92"/><path d="M8.6 10.4V8a3.4 3.4 0 0 1 6.8 0v2.4" stroke-width="2"/><path d="m12 12.6.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" fill="#1c2e45" stroke="none"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8 6.2 20.9l1.1-6.5L2.6 9.8l6.5-.9z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  reel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="m10.5 9.6 4.8 2.4-4.8 2.4z" fill="currentColor" stroke="none"/></svg>',
  tagged: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="10" r="2.6"/><path d="M7.5 17c.8-2 2.5-3 4.5-3s3.7 1 4.5 3"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M18 9.5a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0"/></svg>',
  repost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11V9a3 3 0 0 1 3-3h11l-3-3M20 13v2a3 3 0 0 1-3 3H6l3 3"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/></svg>',
  bookmarkOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/></svg>',
  volOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9.5 5 5m0-5-5 5"/></svg>',
  volOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>'
};
/* أشكال اللوجو — 3 اختيارات (نفس اللون الهادئ، من غير أي علامة تجارية لتيك توك أو انستا) */
const LOGO_OPTS = [
  { k: 'chev', n: 'السهم', svg: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.6 5.1 9.5l2.7 2.7L12 7.9l4.2 4.3 2.7-2.7z" fill="currentColor"/><path d="M12 11.4 5.1 18.3l2.7 2.7 4.2-4.3 4.2 4.3 2.7-2.7z" fill="currentColor" opacity=".5"/></svg>' }
];
function logoMark() {
  const k = DB.logo || 'bag';
  const o = LOGO_OPTS.filter(x => x.k === k)[0] || LOGO_OPTS[0];
  return o.svg;
}


ICO.link = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
ICO.mail = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7.5l7.5 6 7.5-6"/></svg>';
ICO.tk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.3 2.4 2 4.1 4.5 4.3"/></svg>';
ICO.sc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.8c-2.8 0-4.4 2-4.4 4.6v2c-.7.2-1.4.3-2.2.3.4.8 1.2 1.2 2.1 1.4-.3 1-.9 1.6-2 2.1 1 .5 2.2.6 3 .9.3.6.8 1.2 1.6 1.2.7 0 1.2-.4 1.9-.4s1.2.4 1.9.4c.8 0 1.3-.6 1.6-1.2.8-.3 2-.4 3-.9-1.1-.5-1.7-1.1-2-2.1.9-.2 1.7-.6 2.1-1.4-.8 0-1.5-.1-2.2-.3v-2c0-2.600-1.600-4.600-4.400-4.600z"/></svg>';
ICO.x = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4.5l14 15M19 4.5l-14 15"/></svg>';
ICO.yt = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5v5l4.200-2.500z" fill="currentColor"/></svg>';
ICO.dc = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7.500c1.600-.8 3.200-1.200 5-1.200s3.400.4 5 1.200c1.600 2.400 2.400 5 2.400 8-1.100.9-2.300 1.500-3.500 1.900l-.9-1.500M7 7.500c-1.600 2.400-2.400 5-2.400 8 1.100.9 2.300 1.500 3.500 1.900l.9-1.500"/><circle cx="9.300" cy="12" r="1"/><circle cx="14.700" cy="12" r="1"/></svg>';
ICO.sg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.200a7.800 7.800 0 0 0-6.700 11.800L4.200 19.800l3.900-1.100A7.800 7.800 0 1 0 12 4.200z" stroke-dasharray="3.2 2.400"/></svg>';
ICO.vb = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5.500h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-5l-4 3v-3H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z"/><path d="M9.200 9c.3 2.200 1.800 3.700 4 4l.9-.9 1.300.9"/></svg>';
ICO.li = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.500" y="3.500" width="17" height="17" rx="3"/><path d="M8 10.500V16M8 7.700v.1M11.500 16v-5.500M11.500 13c0-1.500 1-2.500 2.300-2.500S16 11.400 16 13v3"/></svg>';
ICO.ig = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.800"/><circle cx="17" cy="7" r=".6" fill="currentColor"/></svg>';
ICO.fb = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.500"/><path d="M13.500 20.500v-7h2.300l.4-2.700h-2.700V9.200c0-.8.4-1.300 1.400-1.300h1.400V5.700c-.3 0-1.100-.1-2-.1-2 0-3.300 1.200-3.300 3.300v1.900H8.800v2.700H11v7"/></svg>';

/* ---------------- reactions ---------------- */
const RXF = (bg, inner) => '<svg viewBox="0 0 24 24" class="rxi"><circle cx="12" cy="12" r="10.5" fill="' + bg + '"/>' + inner + '</svg>';
const RX = {
  love: { label: 'حبيته', color: '#cb808a', svg: '<svg viewBox="0 0 24 24" class="rxi"><path fill="#cb808a" d="M12 21.2s-8.3-5.1-10.7-9.8C-.3 8 1.8 3.8 6 3.8c2.4 0 4.2 1.3 6 3.6 1.8-2.3 3.6-3.6 6-3.6 4.2 0 6.3 4.2 4.7 7.6-2.4 4.7-10.7 9.8-10.7 9.8z"/></svg>' },
  like: { label: 'أعجبني', color: '#397ad0', svg: '<svg viewBox="0 0 24 24" class="rxi"><path fill="#397ad0" d="M7 10.2v10.6H4a1.2 1.2 0 0 1-1.2-1.2v-8.2A1.2 1.2 0 0 1 4 10.2h3zm2 10.6V10.2l3.4-6.6a1.8 1.8 0 0 1 3.3 1.3L14.9 9h4.9a2.1 2.1 0 0 1 2 2.6l-1.4 6.7a3.2 3.2 0 0 1-3.1 2.5H9z"/></svg>' },
  haha: { label: 'هههه', color: '#ccb381', svg: RXF('#ccb381', '<path d="M7.2 9.8q1.3-1.8 2.6 0M14.2 9.8q1.3-1.8 2.6 0" stroke="#2a2211" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M6.6 13.2h10.8a5.4 5.4 0 0 1-10.8 0z" fill="#2a2211"/><path d="M9.2 16.4q2.8-1.6 5.6 0" fill="#d3929b"/>') },
  wow: { label: 'واو', color: '#ccb381', svg: RXF('#ccb381', '<circle cx="8.6" cy="9.8" r="1.5" fill="#2a2211"/><circle cx="15.4" cy="9.8" r="1.5" fill="#2a2211"/><ellipse cx="12" cy="16" rx="2.4" ry="3" fill="#2a2211"/>') },
  sad: { label: 'زعلان', color: '#ccb381', svg: RXF('#ccb381', '<circle cx="8.6" cy="10" r="1.4" fill="#2a2211"/><circle cx="15.4" cy="10" r="1.4" fill="#2a2211"/><path d="M8.4 16.6q3.6-3.2 7.2 0" stroke="#2a2211" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M16.6 12.6c1 1.4 1.4 2.2 .2 3.1-1.2-.8-1.2-1.7-.2-3.1z" fill="#397ad0"/>') },
  angry: { label: 'متضايق', color: '#c97b85', svg: RXF('#c97b85', '<path d="M6.6 8l3.8 1.6M17.4 8l-3.8 1.6" stroke="#2a1114" stroke-width="1.8" stroke-linecap="round"/><circle cx="8.8" cy="11.4" r="1.3" fill="#2a1114"/><circle cx="15.2" cy="11.4" r="1.3" fill="#2a1114"/><path d="M8.6 17.2q3.4-3 6.8 0" stroke="#2a1114" stroke-width="1.7" fill="none" stroke-linecap="round"/>') }
};
const RX_ORDER = ['love', 'like', 'haha', 'wow', 'sad', 'angry'];
function myReact(pid) { const m = me(); if (!m) return null; const l = DB.likes.find(x => x.postId === pid && x.userId === m.id); return l ? (l.r && RX[l.r] ? l.r : 'love') : null; }
function likeIco(pid) { return myReact(pid) ? ICO.heartOn : ICO.heart; }
function reactStack(pid) { return likesOf(pid).length ? '<span class="ric">' + ICO.heartOn + '</span>' : ''; }
function actionBar(p) {
  const m = me(), u = user(p.authorId), isMine = m && p.authorId === m.id;
  const mr = myReact(p.id), lk = likesOf(p.id).length, cm = commentsOf(p.id).length;
  const sv = m && (DB.saves || []).some(x => x.postId === p.id && x.userId === m.id);
  return '<div class="post-actions v5">' +
    '<button class="pa' + (mr ? ' on' : '') + '" data-act="like" data-id="' + p.id + '" aria-label="حبيته">' + likeIco(p.id) + '<span class="cnt">' + (lk || '') + '</span></button>' +
    '<button class="pa" data-act="comments" data-id="' + p.id + '" aria-label="تعليق">' + ICO.comment + '<span class="cnt">' + (cm || '') + '</span></button>' +
    '<button class="pa" data-act="share" data-id="' + p.id + '" aria-label="مشاركة">' + ICO.share + '</button>' +
    '<span class="pa-sp"></span>' +
    '<button class="pa sv' + (sv ? ' on' : '') + '" data-act="save-post" data-id="' + p.id + '" aria-label="حفظ">' + (sv ? ICO.bookmarkOn : ICO.bookmark) + '</button>' +
  '</div>';
}

/* ---------------- shell ---------------- */
function offbarSync() { const ob = document.getElementById('offbar'); if (ob) ob.hidden = navigator.onLine !== false; }
window.addEventListener('offline', function () { offbarSync(); });
window.addEventListener('online', function () { offbarSync(); });
var _lastRender = '';
function svSnap() {
  var o = null;
  try {
    var v = document.getElementById('sv-video');
    if (v) { o = o || {}; o.v = { t: v.currentTime || 0, p: !v.paused }; }
    var a = document.getElementById('sv-audio');
    if (a) { o = o || {}; o.a = { t: a.currentTime || 0, p: !a.paused }; }
  } catch (e) { }
  return o;
}
function svRestore(o) {
  if (!o) return;
  var v = document.getElementById('sv-video');
  if (v && o.v) {
    var ap = function () { try { if (o.v.t > 0.2 && Math.abs((v.currentTime || 0) - o.v.t) > 0.35) v.currentTime = o.v.t; } catch (e) { } if (o.v.p) v.play().catch(function () { }); };
    if (v.readyState >= 1) ap(); else v.addEventListener('loadedmetadata', ap, { once: true });
    setTimeout(ap, 200); setTimeout(ap, 700);
  }
  var a = document.getElementById('sv-audio');
  if (a && o.a) {
    var ap2 = function () { try { if (o.a.t > 0.2) a.currentTime = o.a.t; } catch (e) { } if (o.a.p) a.play().catch(function () { }); };
    ap2(); setTimeout(ap2, 300);
  }
}
function objFrom(fd) { const o = {}; try { fd.forEach(function (v, k) { o[k] = v; }); } catch (e) { } return o; }
function render() {
  const _yBefore = (typeof window !== 'undefined' ? window.scrollY : 0);
  const _hashBefore = location.hash;
  /* الزائر يشوف السوق والبوستات والبروفايلات من غير حساب؛ الدخول مطلوب بس للصفحات الشخصية والأكشنات */
  { const gr = route(); const PRIV = { compose: 1, chats: 1, chat: 1, group: 1, notifications: 1, saved: 1, settings: 1, freqs: 1, blocked: 1, reported: 1, strikes: 1, admin: 1, review: 1 };
    if (!me() && !bannedSession() && PRIV[gr.name] === 1) {
      try { if ((gr.name === 'post' || gr.name === 'u') && gr.arg) localStorage.setItem('souq_pending_route', '#/' + gr.name + '/' + gr.arg); } catch (e) { }
      if (location.hash !== '#/auth') { location.replace('#/auth'); return; } } }
  const bu = bannedSession();
  if (bu) { document.getElementById('app').innerHTML = viewBanned(bu) + '<div id="_x"></div>'; document.getElementById('tabbar').hidden = true; window.scrollTo(0, 0); return; }
  const r = route();
  let body = '';
  if (r.name === 'post') body = viewPost(r.arg);
  else if (r.name === 'compose') body = viewCompose();
  else if (r.name === 'chats') body = viewChats();
  else if (r.name === 'freqs') body = viewFreqs();
  else if (r.name === 'chat') body = viewChat(r.arg);
  else if (r.name === 'group') body = viewGroup(r.arg);
  else if (r.name === 'join') body = viewJoin(r.arg);
  else if (r.name === 'profile') body = viewProfile(r.arg || (me() ? me().id : ''), r.arg2);
  else if (r.name === 'u') { const uu = byUsername(r.arg); body = uu ? viewProfile(uu.id) : '<div class="wrap"><div class="card empty" style="margin-top:16px">الحساب ده مش موجود.</div></div>'; }
  else if (r.name === 'settings') body = viewSettings(r.arg);
  else if (r.name === 'social') body = viewSocial();
  else if (r.name === 'notifications') body = viewNotifications();
  else if (r.name === 'saved') body = viewSaved();
  else if (r.name === 'explore') body = viewExplore();
  else if (r.name === 'tag') body = viewTag(decodeURIComponent(r.arg || ''));
  else if (r.name === 'blocked') body = viewBlocked();
  else if (r.name === 'close') body = viewClose();
  else if (r.name === 'reported') body = viewReported();
  else if (r.name === 'strikes') body = viewStrikes();
  else if (r.name === 'about') body = viewAbout();
  else if (r.name === 'hl-pick') body = viewHlPick(r.arg);
  else if (r.name === 'hl-open') body = viewHlOpen(r.arg);
  else if (r.name === 'guide') body = viewGuide();
  else if (r.name === 'searches') body = viewSearches();
  else if (r.name === 'admin') body = viewAdmin();
  else if (r.name === 'auth') body = viewAuth(r.qs);
  else if (r.name === 'safety') body = viewSafety();
  else if (r.name === 'scams') body = viewScams(r.arg);
  else if (r.name === 'recover') body = viewRecover();
  else if (r.name === 'middleman') body = viewMiddleman(r.arg);
  else if (r.name === 'reviews') body = viewReviews(r.arg);
  else body = viewFeed();

  var _hs = [];
  try {
    document.querySelectorAll('#app *').forEach(function (e) {
      if (e.scrollWidth > e.clientWidth + 4 && e.scrollLeft !== 0 && /auto|scroll/.test(getComputedStyle(e).overflowX)) {
        var sib = Array.prototype.filter.call(document.querySelectorAll('#app .' + (e.classList[0] || '_none')), function (x) { return x.className === e.className; });
        _hs.push({ c: e.className, i: sib.indexOf(e), l: e.scrollLeft });
      }
    });
  } catch (e) { }
  var _full = '<div id="offbar" class="offbar" hidden>مفيش اتصال بالإنترنت</div>' + topbar() + body + (footerOk() ? footer() : '') + commentsSheet() + shareSheet() + contactSheet() + storySheet() + storyViewer() + lightbox() + tourSheet() + permsAskSheet() + reportSheet() + rateSheet() + callOverlay() + grpSheets() + '<div id="stkSheet">' + stickerSheet() + '</div>' + msgMenuSheet() + mediaEditor() + updSheet() + hlMenuSheet() + stMenuSheet() + hlViewer();
  var _appEl = document.getElementById('app');
  /* نفس المحتوى؟ منلمسش الـDOM — مفيش إعادة تحميل صور ولا قطع صوت */
  if (_full !== _lastRender || !_appEl.firstElementChild) {
    var _sn = svSnap();
    _appEl.innerHTML = _full;
    _lastRender = _full;
    svRestore(_sn);
  }
  refreshPerms(); try { injectListSearch(); } catch (e) { } try { syncOv(); } catch (e) { } try { syncTabBadge(); } catch (e) { } if (UI.editPost) { try { paintPreviews(); } catch (e) { } }
  document.getElementById('tabbar').hidden = ((r.name === 'chat' || r.name === 'group') && !!document.querySelector('.chatpg'));
  document.body.classList.toggle('inprof', (r.name === 'profile' || r.name === 'u') && !!document.querySelector('.pf'));
  document.body.classList.remove('tb-hide');
  document.body.classList.toggle('inchat', (r.name === 'chat' || r.name === 'group') && !!document.querySelector('.chatpg'));
  { const th = document.querySelector('.cp-thread'); if (th) th.scrollTop = th.scrollHeight; }
  document.body.classList.toggle('authmode', !me() && (r.name === 'auth' || r.name === 'recover'));
  const tab = { feed: 'feed', post: 'feed', chats: 'chats', freqs: 'chats', chat: 'chats', compose: 'compose', profile: 'profile', u: 'profile', settings: 'profile', auth: 'profile', admin: 'profile', safety: 'feed', scams: 'feed', recover: 'profile', middleman: 'feed', group: 'chats', join: 'chats', social: 'social', notifications: 'feed', saved: 'profile', explore: 'social', tag: 'social', blocked: 'profile', guide: 'profile', searches: 'feed' }[r.name] || 'feed';
  document.querySelectorAll('#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  offbarSync();
  document.body.classList.toggle('nb-auto', ['feed', 'social'].indexOf(r.name) >= 0);
  document.body.classList.remove('nb-hide');
  if (!render._keepScroll) {
    /* نفس الصفحة: نفضل في نفس مكان السكرول. صفحة جديدة: نستخدم المكان المحفوظ */
    const same = (location.hash === _hashBefore);
    const _sy = same ? _yBefore : (SCROLL_MEM[location.hash] || 0);
    if (_sy > 0) { requestAnimationFrame(function () { window.scrollTo(0, _sy); }); } else { window.scrollTo(0, 0); }
  }
  render._keepScroll = false;
  try {
    var _same = (window._lrh === location.hash); window._lrh = location.hash;
    _hs.forEach(function (h) {
      if (!_same) return;
      var all = Array.prototype.filter.call(document.querySelectorAll('#app .' + (h.c.split(' ')[0] || '_none')), function (x) { return x.className === h.c; });
      var el = all[h.i]; if (el) el.scrollLeft = h.l;
    });
    document.querySelectorAll('#app .fbar, #app .filters, #app .chat-filters, #app .ptabs, #app .tabs, #app .stray').forEach(function (row) {
      var on = row.querySelector('.chip.on, .on, .active, [aria-selected=true]');
      if (!on || !_same) return;
      var r = row.getBoundingClientRect(), b = on.getBoundingClientRect();
      if (b.left < r.left + 8 || b.right > r.right - 8) { try { on.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) { } }
    });
  } catch (e) { }
  if (UI.storyUser) armStory();
  hydrateMedia();
  armReels();
  try { if (r.name === 'chat' && r.arg) markChatRead(r.arg); } catch (e) { }
  if (!render._painted) { render._painted = true; setTimeout(function () { document.documentElement.classList.add('painted'); }, 650); }
}

function callOverlay() {
  const co = UI.callOut, ci = UI.callIn;
  if (co) return '<div class="call-ov"><div class="call-card">' +
    '<div class="call-av pulse">' + ICO.phone + '</div>' +
    '<b>جاري الاتصال بـ ' + esc(co.name) + '…</b>' +
    
    '<button class="btn btn-primary btn-block" data-act="call-go">كمّل في ' + esc(co.where) + '</button>' +
    '<button class="btn btn-line btn-block" data-act="call-end" style="margin-top:8px">إلغاء المكالمة</button></div></div>';
  if (ci) return '<div class="call-ov"><div class="call-card">' +
    '<div class="call-av pulse in">' + ICO.phone + '</div>' +
    '<b>' + esc(ci.name) + ' بيتصل بيك</b>' +
    '<p>مكالمة واردة</p>' +
    '<button class="btn btn-primary btn-block" data-act="call-accept">رد</button>' +
    '<button class="btn btn-line btn-block" data-act="call-decline" style="margin-top:8px">رفض</button></div></div>';
  return '';
}

function topbar() {
  const m = me();
  const nb = m ? unreadNotifs(m.id) : 0;
  return '<div class="topbar"><div class="topbar-in">' +
    '<a href="#/feed" class="brand"><span class="mark">' + logoMark() + '</span><span class="brand-tx"><span class="brand-name">' + APP.name + '</span><span class="brand-sub">Adham Hamdy' + ((ownerUser() && ownerUser().verified) ? ' <span class="tick sm">' + ICO.check + '</span>' : '') + '</span></span></span></a>' +
    '<span class="spacer"></span>' +
    (function () { const rn = route().name; return (rn === 'feed' || rn === 'social') ? '<button class="ticon" data-act="qmenu" aria-label="القائمة">' + ICO.more + '</button>' : ''; })() +
    (route().name === 'social' ? '<a href="#/explore" class="ticon" aria-label="استكشاف وبحث">' + ICO.search + '</a>' : '') +
    (m && !(route().name === 'feed' || route().name === 'social') ? '<a href="#/notifications" class="ticon" aria-label="الإشعارات">' + ICO.bell + (nb ? '<i class="bdg">' + (nb > 9 ? '9+' : nb) + '</i>' : '') + '</a>' : '') +
    (m
      ? '<a href="#/profile" class="tav" aria-label="حسابي">' + avatar(m, 'xs') + '</a>'
      : '<a href="#/auth" class="btn btn-primary btn-sm">تسجيل دخول</a>') +
    '</div></div>';
}

function footerOk() { const rn = route().name; return rn === 'settings' || rn === 'about' || rn === 'auth'; }
function footer() {
  const links = [
    ['https://wa.me/' + APP.ownerPhone, 'واتساب'],
    ['https://www.instagram.com/adhamhamdy01', 'إنستجرام'],
    ['https://t.me/TM_CX', 'تيليجرام'],
    ['https://www.facebook.com/adhamhamdy01', 'فيسبوك'],
    ['https://www.facebook.com/share/g/1CWJ5gLVSh/', 'جروب أدهم حمدي']
  ];
  return '<div class="wrap"><div class="footer">' +
    '<div class="social">' + links.map(l => '<a href="' + l[0] + '" target="_blank" rel="noopener">' + l[1] + '</a>').join('<span>·</span>') + '</div>' +
    '<span class="ver">النسخة ' + verLine() + '</span>' +
    '</div></div>';
}

function tabbarHTML() { return ''; }

/* ---------------- feed ---------------- */
function newSearchBanner() {
  const t = mySearches().reduce((a, x) => a + newMatches(x), 0);
  return t ? '<a class="install" href="#/searches" style="text-decoration:none"><div class="t"><b>' + t + ' بوست جديد مطابق لبحثك المحفوظ</b>اضغط تشوفهم.</div></a>' : '';
}
function safeHub() {
  return '<div class="sh-row"><a class="sh-p" href="#/safety">' + ICO.shield + '<span>نصايح الأمان</span></a>' +
    '<a class="sh-p" href="#/scams">' + ICO.lock + '<span>قائمة النصابين</span></a></div>';
}
function viewFeed() {
  return '<div class="wrap flush">' +
    '<div class="feed-tools">' + safeHub() + '<div class="searchbox">' + ICO.search + '<input id="q" class="search" placeholder="بحث…" value="' + esc(UI.q) + '"></div>' +
    '<div class="filters">' + chips() + '</div>' + igTierBar() + filterPanel() + newSearchBanner() +
    installBanner() +
    '</div>' +
    '<div id="feedList">' + feedList() + '</div>' +
    '</div>';
}

function viewSocial() {
  const m = me();
  if (UI.socialTab === 'reels') {
    const rs = reelsPosts();
    return '<div class="wrap flush">' +
      '<div class="feed-tools"><div class="seg"><button data-act="socialtab" data-v="posts">المنشورات</button><button class="on" data-act="socialtab" data-v="reels">ريلز</button></div></div>' +
      (rs.length ? '<div class="reels" id="reels">' + rs.map(p => reelCard(p, m)).join('') + '</div>'
        : '<div class="card empty"><div class="big">' + ICO.reel + '</div><b>مفيش ريلز لسه</b></div>') +
    '</div>';
  }
  const ps = socials();
  return '<div class="wrap flush">' +
    '<div class="feed-tools">' + storiesRow() + suggCard(m) +
    '<div class="seg"><button class="on" data-act="socialtab" data-v="posts">المنشورات</button><button data-act="socialtab" data-v="reels">ريلز</button></div>' +
    (m
      ? '<button class="social-compose" data-act="go-social-compose">' + ICO.photo + ' اكتب هنا…</button>'
      : '<div class="note" style="margin:10px 0 0">سجّل دخول الأول.</div>') +
    '</div>' +
    (ps.length ? ps.map(postCard).join('') : '<div class="card empty"><div class="big">' + ICO.feed + '</div><b>مفيش منشورات لسه</b></div>') +
  '</div>';
}

function reelCard(p, m) {
  const u = user(p.authorId);
  const vid = (p.media || []).find(isVidRef);
  const liked = m && DB.likes.some(l => l.postId === p.id && l.userId === m.id);
  return '<section class="reel" data-pid="' + p.id + '">' +
    '<video class="reel-vid" data-mid="' + vid + '" loop playsinline muted preload="metadata"></video>' +
    '<button class="reel-tap" data-act="reel-toggle" aria-label="تشغيل أو إيقاف"></button>' +
    '<div class="reel-rail">' +
      '<a href="#/profile/' + u.id + '" class="rr rr-av">' + avatar(u) + '</a>' +
      '<button class="rr' + (liked ? ' on' : '') + '" data-act="like" data-id="' + p.id + '">' + likeIco(p.id) + '<span>' + likesOf(p.id).length + '</span></button>' +
      '<button class="rr" data-act="comments" data-id="' + p.id + '">' + ICO.comment + '<span>' + commentsOf(p.id).length + '</span></button>' +
      '<button class="rr" data-act="share" data-id="' + p.id + '">' + ICO.share + '</button>' +
      '<button class="rr reel-mute" data-act="reel-mute" aria-label="الصوت">' + ICO.volOff + '</button>' +
    '</div>' +
    '<div class="reel-meta">' +
      '<div class="reel-by"><a href="#/profile/' + u.id + '"><b>' + esc(u.name) + '</b></a>' + followBtn(u, m) + '</div>' +
      '<div class="reel-tx">' + esc(((p.title ? p.title + ' — ' : '') + (p.body || '')).slice(0, 160)) + '</div>' +
    '</div>' +
  '</section>';
}

let _reelObs = null;
function armReels() {
  if (_reelObs) { _reelObs.disconnect(); _reelObs = null; }
  const box = document.getElementById('reels');
  if (!box) return;
  if (!('IntersectionObserver' in window)) { const v = box.querySelector('video'); if (v) v.play().catch(() => { }); return; }
  _reelObs = new IntersectionObserver((ents) => {
    ents.forEach(en => {
      const v = en.target.querySelector('video');
      if (!v) return;
      if (en.isIntersecting && en.intersectionRatio >= 0.55) v.play().catch(() => { });
      else v.pause();
    });
  }, { root: box, threshold: [0, 0.55, 1] });
  box.querySelectorAll('.reel').forEach(r => _reelObs.observe(r));
}

/* ---------------- notifications ---------------- */
const NOTIF_TXT = {
  'like': 'عمل أعجبني على منشورك', 'message': 'بعتلك رسالة', 'comment': 'علّق على منشورك', 'reply': 'رد على تعليقك',
  'clike': 'عمل أعجبني على تعليقك', 'follow': 'بدأ يتابعك', 'chat-accept': 'قبل طلب المحادثة بتاعك',
  'repost': 'أعاد نشر منشورك', 'warn': 'تحذير من الإدارة: محتواك خالف معايير المجتمع', 'removed': 'الإدارة شالت محتوى ليك لمخالفته معايير المجتمع', 'admin-ok': 'بوستك اتنشر بعد المراجعة ✅', 'admin-no': 'بوستك اترفض في المراجعة — راجع معايير النشر'
};
function viewNotifications() {
  const m = me();
  if (!m) return gate('الإشعارات', 'سجّل دخول الأول.');
  const list = notifsOf(m.id);
  const html = '<div class="wrap" style="padding-top:16px">' +
    '<h2 class="h2">الإشعارات</h2>' +
    (list.length ? '<div class="card pad0">' + list.slice(0, 60).map(n => {
      const fu = user(n.from);
      return '<button class="notif' + (n.read ? '' : ' unread') + '" data-act="notif-go" data-id="' + n.id + '">' +
        avatar(fu) +
        '<div class="grow"><div class="ntx"><b>' + esc(n.kind.indexOf('admin') === 0 ? 'الإدارة' : fu.name) + '</b> ' + esc(NOTIF_TXT[n.kind] || 'تفاعل معاك') + '</div>' +
        '<div class="ptime">' + timeAgo(n.at) + '</div></div>' +
        (n.read ? '' : '<span class="ndot"></span>') + '</button>';
    }).join('') + '</div>'
      : '<div class="card empty"><div class="big">' + ICO.bell + '</div><b>مفيش إشعارات لسه</b></div>') +
    '</div>';
  let changed = false;
  list.forEach(n => { if (!n.read) { n.read = true; changed = true; } });
  if (changed) save();
  return html;
}

/* ---------------- saved ---------------- */
function viewSaved() {
  const m = me();
  if (!m) return gate('المحفوظات', 'سجّل دخول الأول.');
  const ps = savedPosts(m.id);
  return '<div class="wrap flush" style="padding-top:14px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2" style="margin-top:10px">المحفوظات</h2>' +
    (ps.length ? ps.map(postCard).join('')
      : '<div class="card empty"><div class="big">' + ICO.bookmark + '</div><b>مفيش حاجة محفوظة</b></div>') +
    '</div>';
}

function suggestList(m, lim, q) {
  if (!m) return [];
  const fol = new Set((DB.follows || []).filter(f => f.followerId === m.id).map(f => f.userId));
  let l = (DB.users || []).filter(u => u.id !== m.id && !u.banned && !fol.has(u.id) && !isBlockedPair(m.id, u.id));
  if (q) l = l.filter(u => String(u.name || '').toLowerCase().indexOf(q) >= 0 || String(u.username || '').toLowerCase().indexOf(q) >= 0);
  const ow = ownerUser();
  l.sort((a, b) => (ow && b.id === ow.id) - (ow && a.id === ow.id) || (followersOf(b.id).length - followersOf(a.id).length) || (b.createdAt || 0) - (a.createdAt || 0));
  return l.slice(0, lim);
}
function suggRows(m, l) {
  return l.map(u => '<div class="list-item"><a class="grow" href="#/profile/' + u.id + '" style="display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none">' + avatar(u) +
    '<div class="grow"><div class="ttl">' + esc(u.name || u.username || '') + '</div><div class="sub">' + unHTML(u) + '</div></div></a>' + followBtn(u, m) + '</div>').join('');
}
function nearContactList(m, lim) {
  const fol = new Set((DB.follows || []).filter(f => f.followerId === m.id).map(f => f.userId));
  return (DB.users || []).filter(u => u.id !== m.id && !u.banned && !fol.has(u.id) && !isBlockedPair(m.id, u.id) && (suggMatchContact(m, u) || suggNearby(m, u)))
    .sort((a, b) => ((suggMatchContact(m, b) ? 1 : 0) - (suggMatchContact(m, a) ? 1 : 0)) || ((DB.nearby && DB.nearby[a.id] != null ? DB.nearby[a.id] : 1e9) - (DB.nearby && DB.nearby[b.id] != null ? DB.nearby[b.id] : 1e9))).slice(0, lim);
}
function nearCard(m, lim) {
  if (!m) return '';
  const l = nearContactList(m, lim || 5); if (!l.length) return '';
  return '<div class="section" style="margin:12px 0 0"><div class="section-head"><h3>الأشخاص القريبون وجهات الاتصال</h3></div><div class="card pad0">' +
    l.map(u => '<div class="list-item"><a class="grow" href="#/profile/' + u.id + '" style="display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none">' + avatar(u) +
      '<div class="grow"><div class="ttl">' + esc(u.name || u.username || '') + '</div><div class="sub">' + unHTML(u) + '</div>' + suggChip(m, u) + '</div></a>' + followBtn(u, m) + '</div>').join('') + '</div></div>';
}
function suggCard(m) {
  if (!m) return '';
  const l = suggestList(m, 5);
  return nearCard(m, 5) + '<div class="section" style="margin:12px 0 0"><div class="section-head"><h3>اقتراحات الحسابات</h3><a href="#/explore" style="font-size:13px;color:var(--accent)">شوف الكل</a></div>' +
    (l.length ? '<div class="card pad0">' + suggRows(m, l) + '</div>' : '<div class="card empty"><b>مفيش حسابات مقترحة دلوقتي</b></div>') + '</div>';
}
/* ---------------- explore ---------------- */
function viewExplore() {
  const m = me();
  const q = UI.expQ.trim().toLowerCase();
  let ppl = q ? DB.users.filter(u => !(m && (u.id === m.id || isBlockedPair(m.id, u.id))) && (String(u.name || '').toLowerCase().indexOf(q) >= 0 || (u.username || '').toLowerCase().indexOf(q) >= 0)).slice(0, 30) : suggestList(m, 30, '');
  if (m && !q) { const mt = ppl.filter(u => suggMatchContact(m, u)); if (mt.length) ppl = mt.concat(ppl.filter(u => mt.indexOf(u) < 0)); }
  const media = DB.posts.filter(p => p.status === 'approved' && canSee(p, true) && !p.sensitive && p.media && p.media.length)
    .sort((a, b) => (b.views || 0) - (a.views || 0) || b.createdAt - a.createdAt).slice(0, 60);
  return '<div class="wrap" style="padding-top:16px">' +
    '<div class="searchbox" style="margin-bottom:12px">' + ICO.search + '<input id="expq" class="search" placeholder="بحث…" value="' + esc(UI.expQ) + '"></div>' +

    (q ? '' : nearCard(m, 20)) +
    '<div class="section"><div class="section-head"><h3>' + (q ? 'الأشخاص (' + ppl.length + ')' : 'اقتراحات الحسابات') + '</h3></div>' +
    (ppl.length ? '<div class="card pad0">' + ppl.map(u => '<div class="list-item">' + '<a class="grow" href="#/profile/' + u.id + '" style="display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none">' + avatar(u) +
      '<div class="grow"><div class="ttl">' + esc(u.name) + '</div>' +
      '<div class="sub">' + unHTML(u) + (canSeeFol(u) ? ' · ' + followersOf(u.id).length + ' متابع' : '') + '</div>' + suggChip(m, u) + '</div></a>' +
      (m && u.id !== m.id ? followBtn(u, m) : '') +
      '</div>').join('') + '</div>'
      : '<div class="card empty"><b>' + (q ? 'مفيش حسابات بالاسم ده.' : 'مفيش حسابات مقترحة دلوقتي') + '</b></div>') + '</div>' +
    (q ? '' : '<div class="section"><div class="section-head"><h3>اكتشف</h3></div>' +
      (media.length ? '<div class="card pad0 ptabs-card"><div class="pgrid">' + media.map(p => gridCell(p)).join('') + '</div></div>'
        : '<div class="card empty">مفيش محتوى مرئي لسه.</div>') + '</div>') +
    '</div>';
}

function viewTag(tag) {
  const ps = tagPosts(tag);
  return '<div class="wrap flush" style="padding-top:14px">' +
    '<a href="#/explore" class="backlink">' + ICO.back + ' رجوع</a>' +
    '<h2 class="h2" style="margin:10px 14px 4px">#' + esc(tag) + '</h2>' +
    '<p class="sub" style="margin:0 14px 12px">' + ps.length + ' منشور</p>' +
    (ps.length ? ps.map(postCard).join('') : '<div class="card empty"><div class="big">' + ICO.feed + '</div><b>مفيش منشورات بالهاشتاج ده</b></div>') + '</div>';
}
function viewClose() {
  const m = me(); if (!m) return gate('المقربين', 'سجّل دخول الأول.');
  const cf = m.cf || [];
  const list = DB.users.filter(u => u.id !== m.id && u.username && !u.owner);
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings/privacy" class="backlink">' + ICO.back + ' الخصوصية</a>' +
    '<h2 class="h2">الأصدقاء المقربون (' + cf.length + ')</h2>' +
    '<p class="muted-sm" style="margin:0 0 10px">القصص اللي تنشرها للمقربين بس، محدش غيرهم يشوفها.</p>' +
    (list.length ? '<div class="card pad0">' + list.map(u => '<div class="list-item">' + avatar(u) +
      '<div class="grow"><div class="ttl">' + esc(u.name) + '</div><div class="sub" dir="ltr">@' + esc(u.username) + '</div></div>' +
      '<button class="btn ' + (cf.indexOf(u.id) >= 0 ? 'btn-primary' : 'btn-line') + ' btn-sm" data-act="cf-toggle" data-id="' + u.id + '">' + (cf.indexOf(u.id) >= 0 ? 'مقرّب' : 'ضيف') + '</button></div>').join('') + '</div>'
      : '<div class="card empty">مفيش حسابات لسه.</div>') +
    '</div>';
}
function viewReported() {
  const m = me(); if (!m) return gate('البلاغات', 'سجّل دخول الأول.');
  const rs = (DB.reports || []).filter(r => r.by === m.id).sort((x, y) => y.at - x.at);
  const label = function (r) {
    if (r.kind === 'post') { const p = DB.posts.find(x => x.id === r.targetId); return p ? (p.title || p.body || 'بوست') : 'بوست اتمسح'; }
    if (r.kind === 'user') { const u = DB.users.find(x => x.id === r.targetId); return u ? u.name : 'حساب'; }
    if (r.kind === 'comment') return 'تعليق';
    return 'محتوى';
  };
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings/privacy" class="backlink">' + ICO.back + ' الخصوصية</a>' +
    '<h2 class="h2">البلاغات اللي عملتها (' + rs.length + ')</h2>' +
    (rs.length ? '<div class="card pad0">' + rs.map(r => '<div class="list-item"><div class="grow"><div class="ttl">' + esc(String(label(r)).slice(0, 60)) + '</div>' +
      '<div class="sub">' + timeAgo(r.at) + ' · ' + (r.status === 'done' ? 'اتشاف' : 'قيد المراجعة') + '</div></div></div>').join('') + '</div>'
      : '<div class="card empty">مفيش بلاغات عملتها.</div>') +
    '</div>';
}
function viewBlocked() {
  const m = me();
  if (!m) return gate('البلوك والمكتومين', 'سجّل دخول الأول.');
  const row = (x, kind) => { const u = user(x.userId); return '<div class="list-item">' + (kind === 'b' ? '' : avatar(u)) + '<div class="grow"><div class="ttl">' + esc(u.name) + '</div>' + (kind === 'b' ? '' : '<div class="sub">' + unHTML(u) + '</div>') + '</div><button class="btn btn-line btn-sm" data-act="' + (kind === 'b' ? 'unblock' : 'unmute') + '" data-id="' + u.id + '">' + (kind === 'b' ? 'فك البلوك' : 'إلغاء الكتم') + '</button></div>'; };
  const bl = (DB.blocks || []).filter(x => x.by === m.id), mu = (DB.mutes || []).filter(x => x.by === m.id);
  return '<div class="wrap" style="padding-top:16px"><a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a><h2 class="h2">البلوك والمكتومين</h2>' +
    '<div class="section"><div class="section-head"><h3>البلوك (' + bl.length + ')</h3></div>' + (bl.length ? '<div class="card pad0">' + bl.map(x => row(x, 'b')).join('') + '</div>' : '<div class="card empty">مفيش حد محظور.</div>') + '</div>' +
    '<div class="section"><div class="section-head"><h3>المكتومين (' + mu.length + ')</h3></div>' + (mu.length ? '<div class="card pad0">' + mu.map(x => row(x, 'm')).join('') + '</div>' : '<div class="card empty">مفيش حد مكتوم.</div>') + '</div></div>';
}

function installBanner() {
  if (UI.installSeen || !deferredPrompt) return '';
  return '<div class="install"><div class="t"><b>ثبّت التطبيق على موبايلك</b>يفتح من الشاشة الرئيسية زي أي تطبيق.</div>' +
    '<button class="btn btn-primary btn-sm" data-act="install">تثبيت</button></div>';
}

var SI = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
var SEC_ICO = {
  all: SI('<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>'),
  tt_sell: SI('<path d="M14 4v10.2a3.2 3.2 0 1 1-3.2-3.2"/><path d="M14 4c.3 2.3 1.9 3.9 4.2 4.1"/>'),
  beta: SI('<path d="M9.5 4h5M10.5 4v5.2L5.6 17.6A2 2 0 0 0 7.3 20.6h9.4a2 2 0 0 0 1.7-3L13.5 9.2V4"/><path d="M8.2 14.5h7.6"/>'),
  level: SI('<path d="M12 3.8l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4-3.9-3.8 5.4-.8z"/>'),
  ig_sell: SI('<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.7"/><circle cx="16.8" cy="7.3" r=".6" fill="currentColor"/>'),
  ig_want: SI('<rect x="3.5" y="3.5" width="12" height="12" rx="4"/><circle cx="9.5" cy="9.5" r="2.6"/><path d="M17.5 17.5l3 3"/><circle cx="16.5" cy="16.5" r="2.4"/>'),
  ig_req: SI('<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8.5 10h7M8.5 14h4.5"/>'),
  ig_cnt: SI('<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8.5 15.5v-3M12 15.5v-6M15.5 15.5v-4.2"/>'),
  sell: SI('<path d="M3.8 12.2V5.5a1.7 1.7 0 0 1 1.7-1.7h6.7l8 8a1.7 1.7 0 0 1 0 2.4l-6.2 6.2a1.7 1.7 0 0 1-2.4 0z"/><circle cx="8.4" cy="8.4" r="1.2"/>'),
  buy: SI('<path d="M5 6h15l-1.7 8.5H7.4z"/><path d="M5 6l-.7-2.4H2.5"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>'),
  service: SI('<path d="M14.6 6.2a4 4 0 0 0 4.7 4.7l-8.5 8.5a2.1 2.1 0 0 1-3-3z"/><path d="M14.6 6.2l2.2-2.2 3.2 3.2-2.2 2.2"/>'),
  request: SI('<path d="M7 4h10a2 2 0 0 1 2 2v14l-3.5-2-3.5 2-3.5-2L5 20V6a2 2 0 0 1 2-2z"/><path d="M9 9h6M9 13h4"/>')
};
var SEC_GROUPS = [
  ['', [['all', 'الكل']]],
  ['تيك توك', [['tt_sell', 'سوق حسابات تيك توك'], ['beta', 'حسابات بيتا'], ['level', 'حسابات ليفل']]],
  ['انستجرام', [['ig_sell', 'حسابات انستجرام للبيع'], ['ig_want', 'مطلوب حسابات انستجرام'], ['ig_req', 'طلبات حسابات انستجرام'], ['ig_cnt', 'حسابات انستجرام اعداد']]],
  ['عام', [['sell', 'حسابات للبيع'], ['buy', 'الحسابات المطلوبة'], ['service', 'الخدمات المطلوبة'], ['request', 'جميع الطلبات']]]
];
function chips() {
  return SEC_GROUPS.map(function (g) {
    return (g[0] ? '<span class="sg-l">' + g[0] + '</span>' : '') + g[1].map(function (x) {
      return '<button class="chip sec-chip ' + (UI.tab === x[0] ? 'on' : '') + '" data-act="tab" data-v="' + x[0] + '"><i>' + SEC_ICO[x[0]] + '</i>' + x[1] + '</button>';
    }).join('');
  }).join('');
}
function isIG(p) { return /إنستجرام|انستجرام|انستغرام|instagram/i.test(p.platform || ''); }
function folNum(p) {
  const t = String(p.followers || '').replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[,٬\s]/g, '').toUpperCase();
  const mm = t.match(/(\d+(\.\d+)?)([KM]?)/); if (!mm) return null;
  return parseFloat(mm[1]) * (mm[3] === 'M' ? 1e6 : mm[3] === 'K' ? 1e3 : 1);
}
var IG_TIERS = [['all', 'كل الأعداد', 0, 1e12], ['t1', 'أقل من 10K', 0, 1e4], ['t2', '10K - 50K', 1e4, 5e4], ['t3', '50K - 100K', 5e4, 1e5], ['t4', '100K+', 1e5, 1e12]];
function igTierBar() {
  if (UI.tab !== 'ig_cnt') return '';
  return '<div class="filters tiers">' + IG_TIERS.map(x => '<button class="chip ' + ((UI.igTier || 'all') === x[0] ? 'on' : '') + '" data-act="igtier" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
}

function priceNum(p) {
  const t = String(p.price || '').replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[,٬\s]/g, '');
  const mm = t.match(/\d+(\.\d+)?/); return mm ? parseFloat(mm[0]) : null;
}
function marketList(f) {
  let ps = approved();
  if (f.tab === 'level') ps = ps.filter(p => p.type === 'sell' && p.specs && +p.specs.level > 0);
  else if (f.tab === 'beta') ps = ps.filter(p => p.type === 'sell' && p.specs && p.specs.beta);
  else if (f.tab === 'tt_sell') ps = ps.filter(p => p.type === 'sell' && /تيك|tiktok/i.test(p.platform || ''));
  else if (f.tab === 'sell') ps = ps.filter(p => p.type === 'sell' && !(p.specs && p.specs.beta));
  else if (f.tab === 'ig_want') ps = ps.filter(p => p.type === 'buy' && isIG(p));
  else if (f.tab === 'ig_sell') ps = ps.filter(p => p.type === 'sell' && isIG(p));
  else if (f.tab === 'ig_req') ps = ps.filter(p => p.type === 'request' && isIG(p));
  else if (f.tab === 'ig_cnt') { const tr = IG_TIERS.find(x => x[0] === (UI.igTier || 'all')) || IG_TIERS[0]; ps = ps.filter(p => p.type === 'sell' && isIG(p) && (UI.igTier && UI.igTier !== 'all' ? (folNum(p) != null && folNum(p) >= tr[2] && folNum(p) < tr[3]) : true)).sort((a, b) => (folNum(b) || 0) - (folNum(a) || 0)); }
  else if (f.tab && f.tab !== 'all') ps = ps.filter(p => p.type === f.tab);
  const q = (f.q || '').trim().toLowerCase();
  if (q) {
    const sc = p => { const t = (p.title || '').toLowerCase(), b = (p.body || '').toLowerCase(), meta = (((TYPES[p.type] || {}).label || '') + ' ' + catOf(p) + ' ' + (p.platform || '')).toLowerCase(); let v = 0; if (t.indexOf(q) >= 0) v += 4; if (meta.indexOf(q) >= 0) v += 2; if (b.indexOf(q) >= 0) v += 1; return v; };
    ps = ps.filter(p => (p.title + ' ' + p.body + ' ' + ((TYPES[p.type] || {}).label || '') + ' ' + catOf(p) + ' ' + (p.platform || '') + ' ' + (p.price || '') + ' ' + user(p.authorId).name + ' ' + (user(p.authorId).username || '')).toLowerCase().indexOf(q) >= 0)
           .slice().sort((a, b) => sc(b) - sc(a));
  }
  const g = f.mf || {};
  if (g.platform) ps = ps.filter(p => p.platform === g.platform);
  const ml = parseInt(g.lvl, 10);
  if (!isNaN(ml)) ps = ps.filter(p => p.specs && +p.specs.level >= ml);
  const mn = parseFloat(g.min), mx = parseFloat(g.max);
  if (!isNaN(mn)) ps = ps.filter(p => { const n = priceNum(p); return n != null && n >= mn; });
  if (!isNaN(mx)) ps = ps.filter(p => { const n = priceNum(p); return n != null && n <= mx; });
  const key = { new: p => -(p.createdAt), views: p => -(p.views || 0), low: p => priceNum(p) == null ? 1e15 : priceNum(p), high: p => priceNum(p) == null ? 1e15 : -priceNum(p) }[g.sort || 'new'];
  ps = ps.slice().sort((a, b) => key(a) - key(b));
  return ps.filter(p => !p.sold).concat(ps.filter(p => p.sold));
}
function activeFilters() { const g = UI.mf; return (g.platform ? 1 : 0) + (g.lvl ? 1 : 0) + (g.min !== '' ? 1 : 0) + (g.max !== '' ? 1 : 0) + (g.sort !== 'new' ? 1 : 0); }
function searchLabel(x) {
  const g = x.mf || {}, a = [];
  if (x.q) a.push('«' + x.q + '»');
  if (x.tab && x.tab !== 'all') a.push(x.tab === 'level' ? 'حسابات ليفل' : x.tab === 'beta' ? 'حسابات بيتا' : x.tab === 'tt_sell' ? 'سوق حسابات تيك توك' : x.tab === 'ig_want' ? 'مطلوب حسابات انستجرام' : x.tab === 'ig_sell' ? 'حسابات انستجرام للبيع' : x.tab === 'ig_req' ? 'طلبات حسابات انستجرام' : x.tab === 'ig_cnt' ? 'حسابات انستجرام اعداد' : TYPES[x.tab] ? TYPES[x.tab].label : x.tab);
  if (g.lvl) a.push('ليفل ' + g.lvl + '+'); if (g.platform) a.push(g.platform); 
  if (g.min !== '' && g.min != null) a.push('من ' + g.min); if (g.max !== '' && g.max != null) a.push('لحد ' + g.max);
  return a.join(' · ') || 'كل البوستات';
}
function newMatches(x) { return marketList(x).filter(p => p.createdAt > x.seen).length; }
function mySearches() { const m = me(); return m ? (DB.searches || []).filter(x => x.by === m.id) : []; }
function filterPanel() {
  const g = UI.mf, n = activeFilters();
  const opt = (arr, cur, all) => '<option value="">' + all + '</option>' + arr.map(x => '<option' + (x === cur ? ' selected' : '') + '>' + x + '</option>').join('');
  return '<div class="fbar"><button class="chip' + (n ? ' on' : '') + '" data-act="mf-toggle">فلتر وترتيب' + (n ? ' (' + n + ')' : '') + '</button>' +
    (n || UI.q || UI.tab !== 'all' ? '<button class="chip" data-act="save-search">' + ICO.bookmark + ' احفظ البحث</button>' : '') +
    (n ? '<button class="chip" data-act="mf-reset">مسح</button>' : '') +
    (mySearches().length ? '<a class="chip" href="#/searches">عمليات بحثي (' + mySearches().length + ')</a>' : '') + '</div>' +
    (g.open ? '<div class="card fpanel">' +
      '<div class="field"><label>المنصة</label><select data-mf="platform">' + opt(PLATFORMS, g.platform, 'الكل') + '</select></div>' +
      '<div class="field"><label>أقل ليفل (تيك توك)</label><input data-mf="lvl" inputmode="numeric" maxlength="3" placeholder="مثال: 20" value="' + esc(g.lvl || '') + '"></div>' +
      '<div class="row2"><div class="field"><label>السعر من</label><input data-mf="min" inputmode="numeric" placeholder="0" value="' + esc(g.min) + '"></div>' +
      '<div class="field"><label>السعر لحد</label><input data-mf="max" inputmode="numeric" placeholder="∞" value="' + esc(g.max) + '"></div></div>' +
      '<div class="field"><label>الترتيب</label><select data-mf="sort">' + [['new', 'الأحدث'], ['views', 'الأكتر مشاهدة'], ['low', 'السعر: الأقل'], ['high', 'السعر: الأعلى']].map(x => '<option value="' + x[0] + '"' + (g.sort === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div>' +
      '<div class="muted-sm">السعر بيتقرا من الرقم المكتوب في البوست. البوستات من غير سعر مش بتظهر مع فلتر السعر.</div></div>' : '');
}
function specsHtml(p) {
  const x = p.specs; if (!x) return '';
  const c = [];
  if (+x.level > 0) c.unshift('★ ليفل ' + x.level);
  if (x.age) c.push('عمر الحساب: ' + x.age);
  const lifeOK = !!((user(p.authorId) || {}).lifeGuarantee);
  if (x.warranty === 'مدى الحياة') { if (lifeOK) c.push('★ ضمان مدى الحياة'); }
  else if (x.warranty) c.push('ضمان ' + x.warranty);
  (x.inc || []).forEach(i => c.push('✓ ' + i));
  if (x.monet) c.push('مفعّل عليه ربح');
  return c.length ? '<div class="specs">' + c.map(i => '<span>' + esc(i) + '</span>').join('') + '</div>' : '';
}
function safetyBox(p) {
  if (p.type !== 'sell' && p.type !== 'buy') return '';
  return '<div class="safety"><b>نصايح أمان قبل أي صفقة</b><ul><li>شرط الصفقة: وسيط موثوق لضمان حقوق الطرفين. متحوّلش فلوس لحد قبل ما تتأكد.</li><li>اطلب إثبات ملكية (فيديو من جوه الحساب) وتأكد من الإيميل ورقم الاسترجاع.</li><li>السعر الرخيص بشكل مبالغ فيه أو التسرّع في الدفع علامة نصب.</li><li>أي واحد يطلب يكمّل برا التطبيق بدون وسيط، بلّغ عنه.</li></ul></div>';
}
function trustRow(u, p) {
  if (!u || !u.id || u.owner) return '';
  const rs = ratingsOf(u.id), avg = avgRating(u.id);
  const deals = DB.posts.filter(x => x.authorId === u.id && x.sold).length;
  const days = Math.floor((now() - (u.createdAt || now())) / 86400000);
  const since = days < 30 ? 'عضو جديد' : days < 365 ? 'عضو من ' + Math.floor(days / 30) + ' شهر' : 'عضو من ' + Math.floor(days / 365) + ' سنة';
  return '<div class="trust">' +
    (avg != null ? '<span class="tr">' + ICO.star + ' ' + avg.toFixed(1) + ' (' + rs.length + ')</span>' : '') +
    (deals ? '<span class="tr">' + deals + ' صفقة منفّذة</span>' : '') + '<span class="tr">' + since + '</span></div>';
}
function qualityOf(d, nMedia) {
  const items = [
    ['عنوان واضح (١٢ حرف أو أكتر)', (d.title || '').trim().length >= 12],
    ['صورة أو فيديو للحساب', nMedia > 0],
    ['عدد المتابعين', (d.followers || '').trim().length > 0],
    ['تفاصيل كافية (٨٠ حرف أو أكتر)', (d.body || '').trim().length >= 80]
  ];
  return { items, score: Math.round(items.filter(x => x[1]).length / items.length * 100) };
}
function meterHtml(d, n) {
  const q = qualityOf(d, n);
  return '<div class="qm-h"><b>جودة البوست</b><span>' + q.score + '%</span></div><div class="qm-bar"><i style="width:' + q.score + '%"></i></div>' +
    q.items.map(x => '<div class="qm-i' + (x[1] ? ' ok' : '') + '">' + (x[1] ? '✓' : '○') + ' ' + x[0] + '</div>').join('');
}
function updateMeter() {
  const f = document.querySelector('form[data-form=post]'), box = document.getElementById('qmeter');
  if (!f || !box) return;
  box.innerHTML = meterHtml(objFrom(new FormData(f)), UI.composeMedia.length);
}
function viewSearches() {
  const m = me();
  if (!m) return gate('عمليات البحث المحفوظة', 'سجّل دخول الأول.');
  const L = mySearches();
  return '<div class="wrap" style="padding-top:16px"><a href="#/feed" class="backlink">' + ICO.back + ' السوق</a><h2 class="h2">عمليات بحثي المحفوظة</h2>' +
    '<p class="sub"></p>' +
    (L.length ? '<div class="card pad0">' + L.map(x => { const n = newMatches(x);
      return '<div class="list-item"><div class="grow"><div class="ttl">' + esc(searchLabel(x)) + '</div><div class="sub">' + (n ? '<b class="newc">' + n + ' بوست جديد</b>' : 'مفيش جديد') + '</div></div>' +
        '<button class="btn btn-primary btn-sm" data-act="search-open" data-id="' + x.id + '">فتح</button><button class="btn btn-ghost btn-sm" data-act="search-del" data-id="' + x.id + '" aria-label="حذف">' + ICO.close + '</button></div>'; }).join('') + '</div>'
      : '<div class="card empty"><div class="big">' + ICO.feed + '</div><b>مفيش عمليات بحث محفوظة</b></div>') + '</div>';
}
function peopleBlock() {
  const q = String(UI.q || '').trim().toLowerCase();
  if (q.length < 2) return '';
  const m = me();
  let rows = (UI.peopleRows && UI.peopleQ === q && UI.peopleRows.length) ? UI.peopleRows : null;
  if (!rows) {
    rows = DB.users.filter(u => !u.demo && u.username && (String(u.name || '').toLowerCase().indexOf(q) >= 0 || String(u.username || '').toLowerCase().indexOf(q) >= 0)).slice(0, 8)
      .map(u => ({ id: u.id, display_name: u.name, username: u.username, avatar_url: u.photo, is_verified: !!u.verified }));
  }
  if (!rows.length) return '';
  const vis = rows.filter(r => !m || r.id !== m.id);
  if (!vis.length) return '';
  return '<div class="ppl"><div class="ppl-h">حسابات</div>' + vis.map(r =>
    '<a class="ppl-r" href="#/u/' + esc(r.id) + '">' + (r.avatar_url ? '<img class="ppl-a" src="' + esc(r.avatar_url) + '" alt="">' : '<span class="ppl-a">' + esc(String(r.display_name || '؟').slice(0, 1)) + '</span>') +
    '<span class="grow"><b>' + esc(r.display_name || r.username || 'مستخدم') + '</b>' + (r.is_verified ? '<span class="tick sm">' + ICO.check + '</span>' : '') + '<small dir="ltr">@' + esc(r.username || '') + '</small></span></a>').join('') + '</div>';
}
function feedList() {
  const ps = marketList({ q: UI.q, tab: UI.tab, mf: UI.mf });
  const ppl = peopleBlock();
  if (!ps.length && ppl) return ppl + '<div class="card empty"><div class="big ic">' + ICO.feed + '</div><b>مفيش بوستات بالشكل ده</b></div>';
  if (ppl) return ppl + ps.map(postCard).join('');
  if (!ps.length) {
    return '<div class="card empty"><div class="big ic">' + ICO.feed + '</div><b>مفيش بوستات بالشكل ده</b>' +
      '' +
      '<button class="btn btn-primary" data-act="compose" style="margin-top:14px">انشر بوست</button></div>';
  }
  return ps.map(postCard).join('');
}
function feedListOld() {
  let ps = approved();
  if (UI.tab !== 'all' && UI.tab.indexOf('ig_') !== 0 && UI.tab !== 'tt_sell') ps = ps.filter(p => p.type === UI.tab);
  const q = UI.q.trim().toLowerCase();
  if (q) ps = ps.filter(p => (p.title + ' ' + p.body + ' ' + ((TYPES[p.type] || {}).label || '') + ' ' + catOf(p) + ' ' + (p.platform || '') + ' ' + (p.price || '') + ' ' + user(p.authorId).name + ' ' + (user(p.authorId).username || '')).toLowerCase().indexOf(q) >= 0);
  if (!ps.length) {
    return '<div class="card empty"><div class="big">' + ICO.feed + '</div><b>مفيش بوستات هنا لسه</b>' +
      '' +
      '<button class="btn btn-primary" data-act="compose" style="margin-top:14px">انشر بوست</button></div>';
  }
  return ps.map(postCard).join('');
}

function mediaBlock(p) {
  const ms = p.media || [];
  if (!ms.length) return '';
  if (p.sensitive && !(UI.revealed || {})[p.id]) return '<div class="sens-w"><div class="media m1 blurred"><div class="mi"></div></div><button class="sens-btn" data-act="reveal" data-id="' + p.id + '">' + ICO.shield + '<b>محتوى حساس</b><small>ممكن يكون مش مناسب — اضغط للعرض</small></button></div>';
  const n = ms.length;
  if (!ms.some(isVidRef)) {
    const u = user(p.authorId), lvl = p.specs && +p.specs.level > 0 ? +p.specs.level : 0;
    const ov = (p.zone || 'market') === 'market' && (lvl)
      ? '<div class="mcar-ov">' + (lvl ? '<span class="ov-lvl">' + ICO.star + ' ليفل ' + lvl + '</span>' : '') + '</div>' : '';
    return '<div class="mcar' + (n === 1 ? ' one' : '') + '" data-pid="' + p.id + '">' +
      '<div class="mcar-track">' + ms.map((src, i) => '<button class="mcar-s" data-act="lb" data-id="' + p.id + '" data-i="' + i + '" aria-label="فتح الصورة"><img src="' + src + '" alt="" loading="lazy" decoding="async" onload="this.classList.add(\'ld\')"></button>').join('') + '</div>' +
      (n > 1 ? '<span class="mcar-n"><b>1</b>/' + n + '</span>' : '') + ov +
      (n > 1 ? '<div class="mcar-dots">' + ms.map((_, i) => '<i' + (i === 0 ? ' class="on"' : '') + '></i>').join('') + '</div>' : '') +
    '</div>';
  }
  const cls = n === 1 ? 'm1' : n === 2 ? 'm2' : n === 3 ? 'm3' : 'm4';
  return '<div class="media ' + cls + '">' +
    ms.slice(0, 4).map((s, i) => {
      if (isVidRef(s)) { const pt = frameOfVideo(s); return '<div class="mi"><video controls playsinline preload="metadata" data-mid="' + s + '"' + (pt ? ' poster="' + esc(pt) + '"' : '') + '></video></div>'; }
      return '<a class="mi" href="#/post/' + p.id + '"><img src="' + s + '" loading="lazy" alt="">' +
        (i === 3 && n > 4 ? '<span class="more">+' + (n - 4) + '</span>' : '') + '</a>';
    }).join('') + '</div>';
}

function lightbox() {
  if (!UI.lb) return '';
  const p = UI.lb.sid ? (function () { const q = (DB.scams || []).find(x => x.id === UI.lb.sid); return q ? { media: q.shots, title: 'دليل على النصب: ' + q.name } : null; })() : DB.posts.find(x => x.id === UI.lb.pid); if (!p) { UI.lb = null; return ''; }
  const ms = (p.media || []).filter(x => !isVidRef(x)), i = Math.max(0, Math.min(UI.lb.i, ms.length - 1));
  return '<div class="lb" role="dialog" aria-label="عرض الصورة">' +
    '<div class="lb-top"><button class="lb-x" data-act="lb-close" aria-label="إغلاق">' + ICO.close + '</button><span class="lb-n">' + (i + 1) + ' / ' + ms.length + '</span></div>' +
    '<div class="lb-stage"><img class="lb-img" src="' + ms[i] + '" alt="" draggable="false"></div>' +
    (ms.length > 1 ? '<button class="lb-nav lb-prev" data-act="lb-prev" aria-label="السابق">' + ICO.back + '</button><button class="lb-nav lb-next" data-act="lb-next" aria-label="التالي">' + ICO.chev + '</button>' : '') +
    '<div class="lb-cap"><b>' + esc(p.title || '') + '</b>' + (p.price ? '<span>' + esc(p.price) + '</span>' : '') + '<small>اضغط مرتين أو اقرص للتكبير</small></div>' +
  '</div>';
}

function catOf(p) {
  const pl = p.platform || '';
  if (!pl || pl === 'كل المنصات') return pl;
  if (p.type === 'sell' || p.type === 'buy') return 'حسابات ' + pl;
  return pl;
}

function rsummaryBlock(p) {
  const cm = commentsOf(p.id).length;
  if (!cm) return '';
  return '<div class="rsummary">' +
    '<span class="grow"><button class="rcount" data-act="comments" data-id="' + p.id + '">' + cm + ' تعليق</button></span></div>';
}

function followBtn(u, m) {
  if (!m || u.id === m.id) return '';
  const following = (DB.follows || []).some(f => f.userId === u.id && f.followerId === m.id);
  const rq = freqBetween(m.id, u.id);
  if (rq && rq.st === 'accepted') return '<span class="psep">·</span><span class="fmark">' + ICO.check + ' صديق</span>';
  if (rq && rq.st === 'pending' && rq.from === m.id) return '<span class="psep">·</span><button class="follow on" data-act="freq-send" data-id="' + u.id + '">طلب مرسل</button>';
  if (u.private && !following) {
    if (u.friendReqOn === false) return '<span class="psep">·</span><span class="pclosed">طلبات الصداقة مقفولة</span>';
    return '<span class="psep">·</span><button class="follow" data-act="freq-send" data-id="' + u.id + '">طلب صداقة</button>';
  }
  if (u.followOn === false && !following) return '<span class="psep">·</span><span class="pclosed">المتابعة مقفولة</span>';
  return '<span class="psep">·</span><button class="follow' + (following ? ' on' : '') + '" data-act="follow" data-id="' + u.id + '">' + (following ? 'بتتابعه' : 'متابعة') + '</button>';
}
function viewFreqs() {
  const m = me(); if (!m) return gate('طلبات الصداقة', 'سجّل دخول الأول.');
  const inc = freqIncoming(m.id).sort(function (a, b) { return b.at - a.at; });
  const out = freqSent(m.id).sort(function (a, b) { return b.at - a.at; });
  const row = function (r, mine) {
    const o = user(mine ? r.to : r.from) || {};
    return '<div class="list-item">' + avatar(o) +
      '<div class="grow"><div class="ttl">' + esc(o.name || '') + '</div><div class="sub">' + (mine ? 'مستني رد' : timeAgo(r.at)) + '</div></div>' +
      (mine ? '<span class="mini pending">طلب مرسل</span>' :
        '<div class="row2" style="gap:8px"><button class="btn btn-primary btn-sm" data-act="freq-ok" data-id="' + r.id + '">قبول</button><button class="btn btn-line btn-sm" data-act="freq-no" data-id="' + r.id + '">رفض</button></div>') +
      '</div>';
  };
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/chats" class="backlink">' + ICO.back + ' الدردشات</a>' +
    '<h2 class="h2">طلبات الصداقة</h2>' +
    '<div class="section-head" style="padding:4px 2px 6px"><h3>طلبات جاية</h3></div>' +
    (inc.length ? '<div class="card pad0">' + inc.map(function (r) { return row(r, false); }).join('') + '</div>'
      : '<div class="card empty"><div class="big">' + ICO.user + '</div><b>مفيش طلبات جديدة</b></div>') +
    '<div class="section-head" style="padding:14px 2px 6px"><h3>طلبات بعتها</h3></div>' +
    (out.length ? '<div class="card pad0">' + out.map(function (r) { return row(r, true); }).join('') + '</div>'
      : '<div class="card empty"><b>مفيش طلبات مرسلة</b></div>') +
    '</div>';
}

function repostBox(p) {
  if (!p.repostOf) return '';
  const o = DB.posts.find(x => x.id === p.repostOf);
  if (!o || o.status !== 'approved' || !canSee(o)) return '<div class="repost-box off">المنشور الأصلي مش متاح</div>';
  const ou = user(o.authorId);
  return '<a class="repost-box" href="#/post/' + o.id + '"><div class="rb-h">' + ICO.repost + ' <b>' + esc(ou.name) + '</b></div>' +
    (o.title ? '<b>' + esc(o.title) + '</b>' : '') + '<p>' + esc((o.body || '').slice(0, 160)) + '</p></a>';
}
function postMenu(p) {
  const m = me(), mine = m && p.authorId === m.id;
  return '<div class="pmenu"><button data-act="save-post" data-id="' + p.id + '">' + (isSaved(p.id) ? 'شيل من المحفوظات' : 'حفظ المنشور') + '</button>' +
    (p.status === 'approved' && !p.repostOf ? '<button data-act="repost" data-id="' + p.id + '">إعادة نشر في سوشيال</button>' : '') +
    '<button data-act="share" data-id="' + p.id + '">نسخ لينك البوست</button>' +
    (mine && (p.zone || 'market') === 'market' && p.status === 'approved' ? '<button data-act="bump" data-id="' + p.id + '">رفع البوست لأول السوق</button><button data-act="mark-sold" data-id="' + p.id + '">' + (p.sold ? 'رجّعه متاح' : 'علّمه اتنفّذ') + '</button>' : '') +
    (mine && p.status === 'approved' ? '<button data-act="pin-post" data-id="' + p.id + '">' + (p.pinnedAt ? 'شيل التثبيت من البروفايل' : 'ثبّت في البروفايل') + '</button>' : '') +
    (mine && p.status !== 'removed' ? '<button data-act="edit-post" data-id="' + p.id + '">تعديل البوست</button>' : '') +
    (mine ? '<button data-act="del-post" data-id="' + p.id + '">مسح البوست</button>' : '') +
    (mine && p.zone === 'social' ? '<button data-act="privacy-toggle" data-id="' + p.id + '">' + (p.privacy === 'followers' ? 'خليه عام' : 'خليه للمتابعين بس') + '</button>' : '') +
    (!mine ? '<button data-act="mute-user" data-id="' + p.authorId + '">كتم ' + esc(user(p.authorId).name) + '</button><button data-act="block-user" data-id="' + p.authorId + '">بلوك ' + esc(user(p.authorId).name) + '</button><button data-act="report" data-id="' + p.id + '">إبلاغ عن المنشور</button>' : '') + '</div>';
}
const PGLYPH = { 'تيك توك': 'TT', 'إنستجرام': 'IG', 'فيسبوك': 'f', 'يوتيوب': 'YT', 'سناب شات': 'SC' };
function priceParts(p) {
  const t = String(p.price || '').trim();
  if (!t) return { n: 'تواصل للسعر', c: '', neg: true };
  const mm = t.match(/^([\d\u0660-\u0669][\d\u0660-\u0669,٬.\s]*)(.*)$/);
  if (mm) return { n: mm[1].trim(), c: mm[2].trim() || 'ج.م', neg: false };
  return { n: t, c: '', neg: false };
}

/* ===== التواصل على البوستات ===== */
const CT = {
  wa: ['واتساب', 'رقم مع كود الدولة', '2010xxxxxxxx', 'phone'],
  tg: ['تيليجرام', 'اسم المستخدم', 'username', 'send'],
  ig: ['إنستجرام', 'اسم المستخدم', 'username', 'ig'],
  fb: ['فيسبوك', 'رابط أو اسم الصفحة', 'facebook.com/...', 'fb'],
  tk: ['تيك توك', 'اسم المستخدم', 'username', 'tk'],
  sc: ['سناب شات', 'اسم المستخدم', 'username', 'sc'],
  x: ['إكس (تويتر)', 'اسم المستخدم', 'username', 'x'],
  yt: ['يوتيوب', 'اسم القناة', 'channel', 'yt'],
  li: ['لينكدإن', 'اسم الحساب', 'username', 'li'],
  dc: ['ديسكورد', 'رابط الدعوة', 'discord.gg/...', 'dc'],
  sg: ['سيجنال', 'رابط سيجنال', 'signal.me/#p/...', 'sg'],
  vb: ['فايبر', 'رقم مع كود الدولة', '2010xxxxxxxx', 'vb'],
  ph: ['اتصال', 'رقم الموبايل', '01xxxxxxxxx', 'phone'],
  em: ['إيميل', 'عنوان الإيميل', 'name@mail.com', 'mail'],
  ln: ['رابط تاني', 'أي رابط', 'https://', 'link']
};
const CT_HOSTS = [['tiktok.com', 'tk', 'تيك توك'], ['snapchat.com', 'sc', 'سناب شات'], ['x.com', 'x', 'إكس'], ['twitter.com', 'x', 'إكس'], ['youtube.com', 'yt', 'يوتيوب'], ['youtu.be', 'yt', 'يوتيوب'], ['discord.gg', 'dc', 'ديسكورد'], ['discord.com', 'dc', 'ديسكورد'], ['signal.me', 'sg', 'سيجنال'], ['signal.group', 'sg', 'سيجنال'], ['linkedin.com', 'li', 'لينكدإن'], ['instagram.com', 'ig', 'إنستجرام'], ['facebook.com', 'fb', 'فيسبوك'], ['fb.com', 'fb', 'فيسبوك'], ['fb.me', 'fb', 'فيسبوك'], ['t.me', 'send', 'تيليجرام'], ['telegram.me', 'send', 'تيليجرام'], ['wa.me', 'phone', 'واتساب'], ['whatsapp.com', 'phone', 'واتساب'], ['viber.com', 'vb', 'فايبر']];
function ctHost(u) { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; } }
function ctInfo(it) {
  if (it.t !== 'ln' && CT[it.t]) return { label: CT[it.t][0], ico: CT[it.t][3] };
  const h = ctHost(it.v);
  for (let i = 0; i < CT_HOSTS.length; i++) if (h === CT_HOSTS[i][0] || h.endsWith('.' + CT_HOSTS[i][0])) return { label: CT_HOSTS[i][2], ico: CT_HOSTS[i][1] };
  return { label: h || 'رابط', ico: 'link' };
}
const CT_USER = { ig: /instagram\.com/i, tg: /(t|telegram)\.me/i, tk: /tiktok\.com/i, sc: /snapchat\.com/i, x: /(x|twitter)\.com/i, yt: /youtube\.com/i, li: /linkedin\.com/i };
function ctNorm(t, v) {
  v = String(v || '').trim(); if (!v) return '';
  if (t === 'wa' || t === 'ph' || t === 'vb') { const n = v.replace(/\D/g, ''); return n.length >= 8 && n.length <= 15 ? n : null; }
  if (t === 'em') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? v : null;
  if (CT_USER[t]) {
    if (/^https?:\/\//i.test(v)) { if (!CT_USER[t].test(v)) return null; v = v.replace(/^https?:\/\/[^\/]+\//i, '').replace(/^(add|in|company|channel|c|user)\//i, '').split(/[\/?#]/)[0]; }
    v = v.replace(/^@/, '').replace(/\/.*$/, '');
    return /^[A-Za-z0-9._-]{2,40}$/.test(v) ? v : null;
  }
  if (t === 'fb' || t === 'ln' || t === 'dc' || t === 'sg') {
    if (!/^https?:\/\//i.test(v)) v = (t === 'fb' && !/\./.test(v)) ? 'https://facebook.com/' + v.replace(/^@/, '') : 'https://' + v;
    return /^https?:\/\/[^\s]+\.[^\s]+$/.test(v) && v.length <= 160 ? v : null;
  }
  return null;
}
function ctHref(it, text) {
  const v = it.v;
  switch (it.t) {
    case 'wa': return wa(v, text);
    case 'tg': return 'https://t.me/' + v;
    case 'ig': return 'https://instagram.com/' + v;
    case 'tk': return 'https://www.tiktok.com/@' + v;
    case 'sc': return 'https://www.snapchat.com/add/' + v;
    case 'x': return 'https://x.com/' + v;
    case 'yt': return 'https://www.youtube.com/@' + v;
    case 'li': return 'https://www.linkedin.com/in/' + v;
    case 'vb': return 'viber://chat?number=%2B' + v;
    case 'ph': return 'tel:+' + v;
    case 'em': return 'mailto:' + v;
    default: return v;
  }
}
function ctShow(it) { return ['tg', 'ig', 'tk', 'sc', 'x', 'yt', 'li'].indexOf(it.t) >= 0 ? '@' + it.v : ['ph', 'wa', 'vb'].indexOf(it.t) >= 0 ? '+' + it.v : String(it.v).replace(/^https?:\/\/(www\.)?/, ''); }
function contactOf(u) {
  const c = u && u.contact;
  let items = c ? (c.items || []) : (u && u.waContact && cleanWa(u.waContact) ? [{ t: 'wa', v: cleanWa(u.waContact) }] : []);
  items = items.filter(it => CT[it.t] && it.v).slice(0, 3);
  let app = !c || c.app !== false;
  if (!app && !items.length) app = true;
  return { app: app, items: items };
}
function contactSheet() {
  if (!UI.contactFor) return '';
  const p = DB.posts.find(x => x.id === UI.contactFor);
  if (!p) { UI.contactFor = null; return ''; }
  const u = user(p.authorId), c = contactOf(u), txt = '';
  const row = (ico, ttl, sub, attrs, tag, cls) => '<' + (attrs.indexOf('href') >= 0 ? 'a' : 'button') + ' class="ct-row ' + (cls || '') + '" ' + attrs + '><span class="ct-ic">' + ico + '</span><span class="grow"><b>' + ttl + '</b><small>' + sub + '</small></span>' + (tag ? '<i class="ct-tag">' + tag + '</i>' : '') + '<span class="ct-go">' + ICO.back + '</span></' + (attrs.indexOf('href') >= 0 ? 'a' : 'button') + '>';
  return '<div class="sheet-backdrop" data-act="contact-close"></div>' +
  '<div class="sheet ct-sheet" role="dialog" aria-label="تواصل">' +
    '<div class="sheet-grab"><span></span></div>' +
    '<div class="ct-head">' + avatar(u, 'xs') + '<div class="grow"><b>تواصل مع ' + esc(u.name) + '</b><small>اختار الطريقة اللي تناسبك</small></div></div>' +
    '<div class="ct-list">' +
      (c.app ? row(ICO.chat, 'دردشة في التطبيق', 'الأسرع، ورسالتك بتوصله مباشرة', 'data-act="contact-app" data-id="' + p.id + '"', 'الأسرع', 'first') : '') +
      c.items.map(it => { const inf = ctInfo(it); return row(ICO[inf.ico] || ICO.link, esc(inf.label), '<span dir="ltr">' + esc(ctShow(it)) + '</span>', 'href="' + esc(ctHref(it, txt)) + '" target="_blank" rel="noopener noreferrer"', '', ''); }).join('') +
    '</div>' +
  '</div>';
}
function viewSettingsContact() {
  const m = me(), c = contactOf(m), sl = [0, 1, 2].map(i => c.items[i] || { t: 'wa', v: '' });
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a>' +
    '<h2 class="h2">التواصل على البوستات</h2>' +
    '<p class="sub"></p>' +
    '<form data-form="contact-set">' +
    '<label class="card ct-app"><span class="ct-ic">' + ICO.chat + '</span><span class="grow"><b>الدردشة في التطبيق</b><small>الطريقة الثابتة. تقدر تقفلها لو ضفت طريقة تانية.</small></span>' +
      '<input type="checkbox" name="app" class="ct-sw"' + (c.app ? ' checked' : '') + '></label>' +
    [0, 1, 2].map(i => '<div class="card ct-slot"><div class="ct-slot-h">طريقة تواصل ' + (i + 1) + ' <span>اختياري</span></div>' +
      '<div class="ct-slot-r"><select name="t' + i + '">' + Object.keys(CT).map(k => '<option value="' + k + '"' + (sl[i].t === k ? ' selected' : '') + '>' + CT[k][0] + '</option>').join('') + '</select>' +
      '<input name="v' + i + '" dir="ltr" maxlength="160" autocomplete="off" value="' + esc(sl[i].v ? (sl[i].t === 'ph' || sl[i].t === 'wa' ? sl[i].v : sl[i].v) : '') + '" placeholder="' + CT[sl[i].t][2] + '"></div></div>').join('') +
    '<div class="note" style="margin:10px 0">لازم يفضل خيار تواصل واحد على الأقل شغّال. مينفعش تقفل كل الخيارات.</div>' +
    '<button class="btn btn-primary btn-block" type="submit">حفظ</button></form></div>';
}
function cmPreview(p) {
  const cs = commentsOf(p.id).filter(c => !c.parentId); if (!cs.length) return '';
  const c = cs[cs.length - 1], cu = user(c.userId); if (!cu) return '';
  return '<button class="cm-pv" data-act="comments" data-id="' + p.id + '">' + avatar(cu, 'xs') + '<span class="cm-pv-t"><b>' + esc(cu.name) + '</b> ' + esc(String(c.body || '').slice(0, 90)) + '</span></button>';
}
var SET_SYN = [
  ['settings/edit', 'اسم صورة بروفايل نبذة بايو تعديل ملف شخصي خدمات صورتي اغير اسمي'],
  ['settings/accounts', 'حسابات روابط لينك ربط دخول فيسبوك جوجل تيليجرام سوشيال'],
  ['settings/privacy', 'خصوصية مين يشوفني يشوف يراسل يراسلني رسايل دردشة شات خاص حساب مقفول اخفاء اخفي استخبى مخفي ظهور آخر ظهور نشاط اونلاين متصل متابعة يتابعني اتابع طلبات صداقة تعليق يعلق منشن يشير جروب جروبات توثيق علامة تيك صح علامة زرقاء بلوك حظر بلاغات'],
  ['settings/contact', 'تواصل واتساب رقم تليفون موبايل بوست طرق التواصل اتصال كلمني'],
  ['blocked', 'بلوك حظر محظور احظر امنع كتم مكتوم اكتم ازعاج مزعج'],
  ['close', 'اصدقاء مقربين قريبين خاص قايمة'],
  ['settings/security', 'امان أمان كلمة سر باسورد رقم سري تغيير كود استرجاع قفل بصمة سجل دخول حماية هاك اختراق'],
  ['settings/devices', 'اجهزة جهاز موبايل اخر دخول مين دخل حسابي سجل'],
  ['saved', 'محفوظات حفظ المحفوظ فيفوريت'],
  ['searches', 'بحث عمليات بحثي محفوظة تنبيه جديد'],
  ['toggle-sound', 'صوت اصوات صامت كتم نغمة صوتي'],
  ['settings/calls', 'مكالمات نغمة رنين مكالمة اتصال صوت'],
  ['settings/notif', 'اشعارات إشعار تنبيه تنبيهات نوتيفيكيشن اشعار تجربة اهتزاز'],
  ['settings/perms', 'اذونات إذن مايك ميكروفون كاميرا صور فيديو تخزين'],
  ['install', 'تثبيت ثبت التطبيق الشاشة الرئيسية'],
  ['strikes', 'مخالفات تحذير تحذيرات'],
  ['about', 'حول التطبيق نسخة اصدار دعم'],
  ['guide', 'ارشادات قواعد المجتمع قوانين'],
  ['middleman', 'وسيط ضمان امان تعامل'],
  ['wa.me', 'دعم مساعدة واتساب مشكلة شكوى'],
  ['admin', 'ادارة تحكم لوحة'],
  ['logout', 'خروج تسجيل خروج سجل خروج'],
  ['delete-account', 'حذف حساب مسح الحساب امسح']
];
function srchNorm(t) {
  return String(t || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
}
function srchMatch(hay, q) {
  const H = srchNorm(hay), Q = srchNorm(q); if (!Q) return true;
  return Q.split(' ').every(w => H.indexOf(w) >= 0 || (w.length > 3 && H.indexOf(w.replace(/^ال/, '')) >= 0 && w.replace(/^ال/, '').length > 2));
}
function srchKey(el) {
  const k = (el.getAttribute('href') || '') + ' ' + (el.getAttribute('data-act') || '');
  let extra = '';
  SET_SYN.forEach(x => { if (k.indexOf(x[0]) >= 0) extra += ' ' + x[1]; });
  return el.textContent + ' ' + extra;
}
function injectListSearch() {
  if (document.getElementById('q') || document.getElementById('expq') || document.getElementById('admUQ') || document.getElementById('admQ')) return;
  const app = document.getElementById('app'), wrap = app && app.querySelector('.wrap'); if (!wrap) return;
  const h = location.hash || '#/feed'; let ph = 'بحث…';
  UI.secQ = UI.secQ || {};
  const key = h.split('?')[0] + '|' + (UI.adminTab || '') + '|' + (UI.socialTab || '');
  if (wrap.querySelector('.lsearch')) return;
  let items = [], anchor = null, hay = srchKey, sets = false;
  if (/^#\/settings/.test(h)) {
    sets = true;
    items = Array.prototype.slice.call(wrap.querySelectorAll('.set-row, .opt-row'));
    anchor = wrap.querySelector('.set-me') ? wrap.querySelector('.set-me').nextSibling : (wrap.querySelector('.h2') || {}).nextSibling;
    if (!/^#\/settings\/?$/.test(h)) anchor = wrap.querySelector('.card');
    ph = 'دوّر في الإعدادات… مثلًا: مين يشوفني، بلوك، إخفاء';
  } else if (/^#\/chats/.test(h)) { items = wrap.querySelectorAll('.chat-row'); ph = 'دوّر في محادثاتك…'; }
  else if (/^#\/admin/.test(h)) { items = wrap.querySelectorAll('.admin-card'); ph = UI.adminTab === 'reports' ? 'دوّر في البلاغات…' : 'دوّر في البوستات…'; }
  else return;
  items = Array.prototype.slice.call(items); if (!items.length) return;
  if (!anchor) anchor = items[0].closest('.card') || items[0];
  if (!sets && items[0].parentElement && items[0].parentElement.classList.contains('card') && items[0].parentElement !== wrap) anchor = items[0].parentElement;
  const w = document.createElement('div'); w.className = 'lsearch';
  w.innerHTML = ICO.search + '<input type="search" placeholder="' + ph + '" aria-label="بحث" value="' + esc(UI.secQ[key] || '') + '">';
  const em = document.createElement('div'); em.className = 'note lsearch-empty'; em.style.display = 'none'; em.textContent = 'مفيش نتيجة مطابقة.';
  anchor.parentNode.insertBefore(w, anchor); w.parentNode.insertBefore(em, w.nextSibling);
  const inp = w.querySelector('input');
  function apply() {
    const q = inp.value; UI.secQ[key] = q; let n = 0;
    items.forEach(c => { const ok = srchMatch(hay(c), q); c.style.display = ok ? '' : 'none'; if (ok) n++; });
    if (sets) {
      wrap.querySelectorAll('.card.pad0, .card').forEach(cd => { if (cd.querySelector('.set-row, .opt-row')) { const any = Array.prototype.some.call(cd.querySelectorAll('.set-row, .opt-row'), x => x.style.display !== 'none'); cd.style.display = any ? '' : 'none'; const hh = cd.previousElementSibling; if (hh && hh.classList.contains('set-h')) hh.style.display = any ? '' : 'none'; } });
    }
    em.style.display = q.trim() && !n ? '' : 'none';
  }
  inp.addEventListener('input', apply); if (inp.value) apply();
}
function mmNote(p) {
  return '<div class="mm-note" role="button" data-act="middleman" data-id="' + p.id + '">' + ICO.shield + '<span>التعامل بوسيط أضمن لحقك</span><b>اطلب وسيط</b></div>';
}
function marketCard(p) {
  const u = user(p.authorId), m = me(), t = TYPES[p.type] || TYPES.sell;
  const liked = m && DB.likes.some(l => l.postId === p.id && l.userId === m.id);
  const lk = likesOf(p.id).length, cm = commentsOf(p.id).length;
  const isMine = m && p.authorId === m.id;
  const pr = priceParts(p), sp = p.specs || {};
  const chipsL = [];
  return '<article class="lc ' + (p.sold ? 'sold-c ' : '') + 'lc-' + p.type + '">' +
    '<header class="lc-hd">' +
      '<a class="lc-by" href="#/profile/' + u.id + '">' + avatar(u, 'xs') +
        '<span class="lc-who"><b>' + esc(u.name) + '</b>' +
        '<small>' + timeAgo(p.createdAt) + (p.sold ? ' · <span class="sold">اتنفّذ</span>' : '') + (isMine && p.status === 'pending' ? ' · <span class="mini pending">' + (p.rej === 'market_review' ? 'قيد المراجعة' : 'جاري الفحص') + '</span>' : '') + '</small></span></a>' +
      '<span class="lc-tag lc-tag-' + p.type + '">' + (p.specs && p.specs.beta ? 'بيتا' : t.short) + '</span>' +
      '<button class="ib lc-dots" data-act="dots" data-id="' + p.id + '" aria-label="خيارات">' + ICO.dots + '</button>' +
    '</header>' +
    (UI.menuFor === p.id ? postMenu(p) : '') +
    '<a class="lc-main" href="#/post/' + p.id + '">' +
      '<div class="lc-top">' +
        '<div class="grow"><div class="lc-title">' + esc(p.title) + '</div></div>' +
      '</div>' +
      '<p class="lc-body">' + rich(p.body.slice(0, 160)) + (p.body.length > 160 ? '…' : '') + '</p>' +
      (p.price ? '<div class="lc-price' + (pr.neg ? ' neg' : '') + '"><b>' + esc(pr.n) + '</b>' + (pr.c ? '<small>' + esc(pr.c) + '</small>' : '') + '</div>' : '') +
    '</a>' +
    mediaBlock(p) +
    (chipsL.length ? '<div class="lc-chips">' + chipsL.join('') + '</div>' : '') +
    '<div class="lc-foot">' +
      '<div class="lc-acts">' +
        '<button class="ib' + (liked ? ' on' : '') + '" data-act="like" data-id="' + p.id + '" aria-label="إعجاب">' + likeIco(p.id) + (lk ? '<i>' + lk + '</i>' : '') + '</button>' +
        '<button class="ib" data-act="comments" data-id="' + p.id + '" aria-label="تعليق">' + ICO.comment + (cm ? '<i>' + cm + '</i>' : '') + '</button>' +
        '<button class="ib" data-act="share" data-id="' + p.id + '" aria-label="مشاركة">' + ICO.share + '</button>' +
      '</div>' +
      (isMine ? '' : '<button class="lc-cta" data-act="dm" data-id="' + p.id + '">' + ICO.send + '<span>تواصل</span></button>') +
    '</div>' + cmPreview(p) + mmNote(p) +
  '</article>';
}
function postCard(p) {
  if ((p.zone || 'market') === 'market' && p.type !== 'social') return marketCard(p);
  return postCardSocial(p);
}
function postCardSocial(p) {
  const u = user(p.authorId), m = me(), t = TYPES[p.type] || TYPES.sell;
  const liked = m && DB.likes.some(l => l.postId === p.id && l.userId === m.id);
  const lk = likesOf(p.id).length;
  const cm = commentsOf(p.id).length;
  const isMine = m && p.authorId === m.id;
  return '<article class="card post">' +
    '<div class="post-head"><a href="#/profile/' + u.id + '" class="avlink">' + avatar(u) + '</a>' +
      '<div class="grow">' +
        '<div class="pname"><a href="#/profile/' + u.id + '">' + esc(u.name) + '</a>' +
          followBtn(u, m) +
          
        '</div>' +
        '<div class="ptime">' + timeAgo(p.createdAt) + ' <span class="psep">·</span> <span class="globe">' + (p.privacy === 'followers' ? ICO.lock : ICO.globe) + '</span>' +
          (p.sold ? ' · <span class="sold">اتنفّذ</span>' : '') +
          (isMine && p.status === 'pending' ? ' · <span class="mini pending">' + (p.rej === 'market_review' ? 'قيد المراجعة' : 'جاري الفحص') + '</span>' : '') + '</div>' +
      '</div>' +
      '<button class="dots" data-act="dots" data-id="' + p.id + '" aria-label="خيارات">' + ICO.dots + '</button>' +
    '</div>' +
    (UI.menuFor === p.id ? postMenu(p) : '') + ((p.zone || 'market') === 'market' ? trustRow(u, p) : '') +
    '<a class="post-link" href="#/post/' + p.id + '">' +
      '<div class="ptext"><b>' + esc(p.title) + '</b>' +
      '<p class="post-body">' + rich(p.body.slice(0, 220)) + (p.body.length > 220 ? '…' : '') + '</p></div>' +
    '</a>' + repostBox(p) +
    '<div class="meta">' +
      (p.type === 'social' || p.type === 'general' ? '' : '<span class="m tag-pill tag-' + p.type + '">' + t.label + '</span>') +
      (catOf(p) ? '<span class="m">' + esc(catOf(p)) + '</span>' : '') +
      (p.followers ? '<span class="m">' + esc(p.followers) + '</span>' : '') +
      (p.price ? '<span class="m price">' + esc(p.price) + '</span>' : '') +
    (p.specs && p.specs.beta ? '<span class="m beta">بيتا</span>' : '') +
    (p.specs && +p.specs.level > 0 ? '<span class="m lvl">' + ICO.star + ' ليفل ' + (+p.specs.level) + '</span>' : '') +
    '</div>' +
    mediaBlock(p) +
    rsummaryBlock(p) +
    actionBar(p) + cmPreview(p) + mmNote(p) +
    '</article>';
}

let _vr = null, _vrChunks = [], _vrStart = 0, _vrTimer = null, _vrPaused = false, _vrAcc = 0, _vrLevels = [], _vrCtx = null, _vrAn = null;
function vrElapsed() { return _vrAcc + (_vrPaused ? 0 : now() - _vrStart); }
async function startVoice(chatId) {
  /* داخل التطبيق: التسجيل بالمايك الأصلي (WebView على file:// مش بيسمح بـ getUserMedia) */
  if (window.SouqNative && SouqNative.recStart) {
    let r = '';
    try { r = SouqNative.recStart(); } catch (e) { r = ''; }
    if (r === 'ok') {
      _vr = { native: true }; _vrLevels = []; _vrPaused = false; _vrAcc = 0; _vrStart = now();
      _vrTimer = setInterval(() => {
        const t2 = document.getElementById('vtime'); if (t2) t2.textContent = fmtDur(vrElapsed() / 1000);
        const lv = 0.15 + Math.random() * 0.7;
        if (!_vrPaused) _vrLevels.push(lv);
        const L = document.getElementById('vlive');
        if (L && L.children.length) { if (!L._h) L._h = new Array(L.children.length).fill(0.1); L._h.push(_vrPaused ? 0.1 : lv); L._h.shift(); for (let i = 0; i < L.children.length; i++) L.children[i].style.height = Math.round(12 + L._h[i] * 88) + '%'; }
      }, 90);
      return true;
    }
    if (r === 'denied') { toast('الإذن اتمنع. فعّل المايك من إعدادات التطبيق عشان تسجل صوت'); return false; }
  }
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('التسجيل مش مدعوم في المتصفح ده'); return false; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    _vr = new MediaRecorder(stream);
    _vrChunks = []; _vrLevels = []; _vrPaused = false; _vrAcc = 0;
    _vr.ondataavailable = e => { if (e.data.size) _vrChunks.push(e.data); };
    _vrStart = now();
    _vr.start(1000);
    try { _vrCtx = new (window.AudioContext || window.webkitAudioContext)(); const src = _vrCtx.createMediaStreamSource(stream); _vrAn = _vrCtx.createAnalyser(); _vrAn.fftSize = 256; src.connect(_vrAn); } catch (e) { _vrAn = null; }
    const buf = new Uint8Array(128);
    _vrTimer = setInterval(() => {
      const t2 = document.getElementById('vtime'); if (t2) t2.textContent = fmtDur(vrElapsed() / 1000);
      let lv = 0.05;
      if (_vrAn && !_vrPaused) { _vrAn.getByteTimeDomainData(buf); let sum = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; } lv = Math.min(1, Math.sqrt(sum / buf.length) * 4); _vrLevels.push(lv); }
      const L = document.getElementById('vlive');
      if (L && L.children.length) { if (!L._h) L._h = new Array(L.children.length).fill(0.1); L._h.push(_vrPaused ? 0.1 : lv); L._h.shift(); for (let i = 0; i < L.children.length; i++) L.children[i].style.height = Math.round(12 + L._h[i] * 88) + '%'; }
    }, 90);
    return true;
  } catch (err) {
    const nm = (err && err.name) || '';
    if (nm === 'NotFoundError' || nm === 'DevicesNotFoundError') toast('مفيش مايك متاح على الجهاز');
    else if (nm === 'NotReadableError' || nm === 'TrackStartError') toast('المايك مشغول في تطبيق تاني. اقفله وجرّب تاني');
    else if (nm === 'SecurityError') toast('التسجيل مقفول في النسخة دي');
    else toast('الإذن اتمنع. فعّل المايك من إعدادات التطبيق عشان تسجل صوت');
    return false;
  }
}
function pauseVoice() {
  if (!_vr) return;
  if (_vr.native) { if (_vrPaused) { _vrStart = now(); _vrPaused = false; } else { _vrAcc += now() - _vrStart; _vrPaused = true; } render._keepScroll = true; render(); return; }
  try {
    if (_vrPaused) { _vr.resume(); _vrStart = now(); _vrPaused = false; }
    else { _vr.pause(); _vrAcc += now() - _vrStart; _vrPaused = true; }
  } catch (e) { }
  render._keepScroll = true; render();
}
function peaksFrom(levels, n) {
  if (!levels.length) return new Array(n).fill(0.3);
  const out = [];
  for (let i = 0; i < n; i++) { const a = Math.floor(i * levels.length / n), b = Math.max(a + 1, Math.floor((i + 1) * levels.length / n)); let mx = 0; for (let k = a; k < b && k < levels.length; k++) mx = Math.max(mx, levels[k]); out.push(+Math.min(1, mx).toFixed(2)); }
  return out;
}
function stopVoice(saveIt) {
  if (!_vr) return;
  if (_vr.native) {
    clearInterval(_vrTimer);
    const dur = Math.max(1, Math.round(vrElapsed() / 1000));
    const wave = peaksFrom(_vrLevels, 32);
    const chatId = UI.voiceChat; UI.voiceChat = null; _vr = null; _vrPaused = false;
    if (!saveIt) { try { SouqNative.recCancel(); } catch (e) { } render(); return; }
    window.__rec = async function (b64) {
      try {
        const bin = atob(b64 || ''); const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        const blob = new Blob([arr], { type: 'audio/mp4' });
        const mm = me(), c4 = DB.chats.find(x => x.id === chatId) || (DB.groups || []).find(x => x.id === chatId);
        if (mm && c4 && arr.length) { const mid = uid('a'); await MDB.put(mid, blob); c4.messages.push({ id: uid('m'), from: mm.id, audio: 'idbv:' + mid, dur, wave, at: now() }); save(); toast('اتبعت التسجيل'); }
      } catch (e) { toast('مفيش مساحة كفاية لحفظ التسجيل'); }
      window.__rec = null; render();
    };
    try { SouqNative.recStop(); } catch (e) { window.__rec = null; render(); }
    return;
  }
  const rec = _vr; _vr = null;
  clearInterval(_vrTimer);
  const dur = Math.max(1, Math.round(vrElapsed() / 1000));
  const wave = peaksFrom(_vrLevels, 32);
  try { if (_vrCtx) _vrCtx.close(); } catch (e) { } _vrCtx = null; _vrAn = null; _vrPaused = false;
  rec.onstop = async () => {
    rec.stream.getTracks().forEach(tr => tr.stop());
    const chatId = UI.voiceChat; UI.voiceChat = null;
    if (saveIt) {
      const blob = new Blob(_vrChunks, { type: rec.mimeType || 'audio/webm' });
      const mm = me(), c4 = DB.chats.find(x => x.id === chatId) || (DB.groups || []).find(x => x.id === chatId);
      if (mm && c4) {
        const mid = uid('a');
        try { await MDB.put(mid, blob); c4.messages.push({ id: uid('m'), from: mm.id, audio: 'idbv:' + mid, dur, wave, at: now() }); save(); toast('اتبعت التسجيل'); }
        catch (e) { toast('مفيش مساحة كفاية لحفظ التسجيل'); }
      }
      render();
    } else render();
  };
  try { rec.stop(); } catch (e) { }
}
/* voice-note player */
(function () {
  let cur = null;
  const SP = [1, 1.5, 2];
  function bars(vn, ratio) { const b = vn.querySelectorAll('.vn-wave i'); const k = Math.round(ratio * b.length); b.forEach((x, i) => x.classList.toggle('on', i < k)); }
  function setIcon(vn, playing) { vn.querySelector('.vn-play').innerHTML = playing ? ICO.pause : ICO.play; }
  document.addEventListener('click', function (e) {
    const t = e.target.closest && e.target.closest('[data-vn]'); if (!t) return;
    const vn = t.closest('.vn'), au = vn.querySelector('audio'); if (!au) return;
    const kind = t.dataset.vn;
    if (kind === 'speed') { let i = (SP.indexOf(au.playbackRate) + 1) % SP.length; au.playbackRate = SP[i]; t.textContent = SP[i] + '×'; return; }
    if (kind === 'seek') {
      const d = isFinite(au.duration) && au.duration ? au.duration : +vn.dataset.dur; const rc = t.getBoundingClientRect();
      au.currentTime = Math.max(0, Math.min(1, (e.clientX - rc.left) / rc.width)) * d; bars(vn, au.currentTime / d); return;
    }
    if (kind === 'play') {
      if (cur && cur !== au) { cur.pause(); }
      if (au.paused) {
        cur = au; au.play().catch(() => { });
        au.onplay = () => setIcon(vn, true); au.onpause = () => setIcon(vn, false);
        au.ontimeupdate = () => { const d = isFinite(au.duration) && au.duration ? au.duration : +vn.dataset.dur; bars(vn, au.currentTime / d); vn.querySelector('.vn-dur').textContent = fmtDur(au.currentTime); };
        au.onended = () => { setIcon(vn, false); bars(vn, 0); vn.querySelector('.vn-dur').textContent = fmtDur(+vn.dataset.dur); };
      } else au.pause();
    }
  });
})();

function shareRows() {
  const m = me();
  const q = UI.shareQ.trim().toLowerCase();
  const all = myChats().filter(c => c.status !== 'declined');
  let cs = all;
  if (q) cs = all.filter(c => { const u = other(c); return (u.name + ' ' + (u.username || '')).toLowerCase().indexOf(q) >= 0; });
  if (!cs.length) return '<div class="sheet-empty">' + (all.length ? 'مفيش نتايج للبحث ده.' : 'مفيش محادثات لسه — ابدأ محادثة من أي بوست الأول.') + '</div>';
  return cs.map(c => { const u = other(c);
    return '<div class="share-row">' + avatar(u) +
      '<div class="grow"><div class="ttl">' + esc(u.name) + '</div>' +
      '<div class="sub">' + unHTML(u) + '</div></div>' +
      '<button class="btn btn-primary btn-sm" data-act="share-send" data-chat="' + c.id + '" data-post="' + UI.shareFor + '">إرسال</button></div>'; }).join('');
}
function shareLinkFor(kind, key) {
  if (!key) return '';
  const base = (APP.shareBase || '').replace(/\/$/, '');
  if (base) return base + '/p.html?t=' + kind + '&id=' + encodeURIComponent(key);
  if (/^https?:/.test(location.protocol)) return location.protocol + '//' + location.host + location.pathname.replace(/[^/]*$/, '') + 'p.html?t=' + kind + '&id=' + encodeURIComponent(key);
  return '';
}
function shareLink(p) { return p ? shareLinkFor('post', p.id) : ''; }
function shareText(p) {
  const t = String(p.title || '').trim();
  return (t ? t : 'بوست على سوق الحسابات') + ' — سوق الحسابات';
}
function nativeShare(p) {
  const url = shareLink(p), txt = shareText(p);
  if (typeof SouqNative !== 'undefined' && SouqNative.share) { try { SouqNative.share(txt, url); return true; } catch (e) { } }
  if (navigator.share) { navigator.share({ title: 'سوق الحسابات', text: txt, url: url || undefined }).catch(function () { }); return true; }
  try { navigator.clipboard.writeText(url || txt).then(function () { toast('اتنسخ اللينك'); }, function () { toast(url || txt); }); } catch (e) { toast(url || txt); }
  return true;
}
function openExternal(u) {
  if (typeof SouqNative !== 'undefined' && SouqNative.openUrl) { try { SouqNative.openUrl(u); return; } catch (e) { } }
  try { window.open(u, '_blank'); } catch (e) { location.href = u; }
}
const BRAND = {
  wa: { c: '#25D366', pkg: 'com.whatsapp', d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z' },
  ms: { c: '#0A84FF', pkg: 'com.facebook.orca', d: 'M.001 11.639C.001 4.949 5.241 0 12.001 0S24 4.95 24 11.639c0 6.689-5.24 11.638-12 11.638-1.21 0-2.38-.16-3.47-.46a.96.96 0 00-.64.05l-2.39 1.05a.96.96 0 01-1.35-.85l-.07-2.14a.97.97 0 00-.32-.68A11.39 11.389 0 01.002 11.64zm8.32-2.19l-3.52 5.6c-.35.53.32 1.139.82.75l3.79-2.87c.26-.2.6-.2.87 0l2.8 2.1c.84.63 2.04.4 2.6-.48l3.52-5.6c.35-.53-.32-1.13-.82-.75l-3.79 2.87c-.25.2-.6.2-.86 0l-2.8-2.1a1.8 1.8 0 00-2.61.48z' },
  ig: { c: '#E1306C', pkg: 'com.instagram.android', d: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
  fb: { c: '#1877F2', pkg: 'com.facebook.katana', d: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z' },
  tg: { c: '#26A5E4', pkg: 'org.telegram.messenger', d: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z' }
};
function brandIcon(k) {
  const b = BRAND[k]; if (!b) return '';
  const nat = (window.__appIcons || {})[k];
  if (nat) return '<img class="shq-img" src="' + nat + '" alt="">';
  return '<svg viewBox="0 0 24 24" fill="' + b.c + '" aria-hidden="true"><path d="' + b.d + '"/></svg>';
}
function loadAppIcons() {
  if (window.__iconsLoaded) return;
  window.__iconsLoaded = true;
  if (typeof SouqNative === 'undefined' || !SouqNative.appIcon) return;
  window.__appIcons = window.__appIcons || {};
  Object.keys(BRAND).forEach(function (k) {
    try { const d = SouqNative.appIcon(BRAND[k].pkg); if (d && d.length > 100) window.__appIcons[k] = d; } catch (e) { }
  });
  if (UI.shareFor) { render._keepScroll = true; render(); }
}
function launchPkg(k) {
  const b = BRAND[k]; if (!b) return false;
  if (typeof SouqNative !== 'undefined' && SouqNative.launchApp) { try { SouqNative.launchApp(b.pkg); return true; } catch (e) { } }
  return false;
}
function shareSheet() {
  if (!UI.shareFor) return '';
  const p = DB.posts.find(x => x.id === UI.shareFor);
  if (!p || !me()) { UI.shareFor = null; return ''; }
  return '<div class="sheet-backdrop" data-act="share-close"></div>' +
  '<div class="sheet" role="dialog" aria-label="مشاركة">' +
    '<div class="sheet-grab"><span></span></div>' +
    '<div class="sheet-sum"><span class="sheet-cm"><b>مشاركة البوست</b></span></div>' +
    '<div class="shq">' +
      '<button class="shq-b" data-act="share-wa" data-id="' + p.id + '"><span class="shq-i">' + brandIcon('wa') + '</span>واتساب</button>' +
      '<button class="shq-b" data-act="share-ms" data-id="' + p.id + '"><span class="shq-i">' + brandIcon('ms') + '</span>ماسنجر</button>' +
      '<button class="shq-b" data-act="share-ig" data-id="' + p.id + '"><span class="shq-i">' + brandIcon('ig') + '</span>انستجرام</button>' +
      '<button class="shq-b" data-act="share-fb" data-id="' + p.id + '"><span class="shq-i">' + brandIcon('fb') + '</span>فيسبوك</button>' +
      '<button class="shq-b" data-act="share-tg" data-id="' + p.id + '"><span class="shq-i">' + brandIcon('tg') + '</span>تلجرام</button>' +
      '<button class="shq-b" data-act="share-more" data-id="' + p.id + '"><span class="shq-i mo">' + ICO.share + '</span>المزيد</button>' +
    '</div>' +
    '<button class="shq-copy" data-act="share-cp" data-id="' + p.id + '">' + ICO.bookmark + ' نسخ اللينك</button>' +
    '<div class="sheet-sum" style="margin-top:6px"><span class="sheet-cm"><b>أو ابعت البوست في رسالة</b></span></div>' +
    '<div class="sheet-search">' + ICO.search + '<input id="shareq" placeholder="دوّر في محادثاتك…" value="' + esc(UI.shareQ) + '"></div>' +
    '<div class="sheet-body" id="shareList">' + shareRows() + '</div>' +
  '</div>';
}

function commentItem(c, all, m, post, isReply) {
  const cu = user(c.userId), likes = (c.likes || []).length;
  const liked = m && (c.likes || []).indexOf(m.id) >= 0;
  const replies = isReply ? [] : all.filter(x => x.parentId === c.id);
  const open = UI.repOpen && UI.repOpen[c.id];
  const byAuthor = post && c.userId === post.authorId;
  return '<div class="comment' + (isReply ? ' is-reply' : '') + '"><a href="#/profile/' + cu.id + '" class="avlink">' + avatar(cu, 'xs') + '</a>' +
    '<div class="cwrap"><div class="cbub"><b>' + esc(cu.name) + (byAuthor ? '<em class="cauth">صاحب المنشور</em>' : '') + '</b>' + esc(c.body) + '</div>' +
    '<div class="cmeta"><span class="ct">' + timeAgo(c.createdAt || c.at) + '</span>' +
    '<button class="cact" data-act="creply" data-id="' + (isReply ? c.parentId : c.id) + '">رد</button>' +
    (m && c.userId !== m.id ? '<button class="cact" data-act="report-open" data-kind="comment" data-id="' + c.id + '">إبلاغ</button>' : '') +
    (isAdmin() && c.userId !== (m || {}).id ? '<button class="cact" data-act="adm-del-comment" data-id="' + c.id + '">مسح</button>' : '') +
    '</div>' +
    (replies.length ? '<button class="crep-t" data-act="ctoggle" data-id="' + c.id + '"><i></i>' + (open ? 'إخفاء الردود' : 'عرض ' + replies.length + (replies.length === 1 ? ' رد' : ' ردود')) + '</button>' : '') +
    (replies.length && open ? '<div class="creplies">' + replies.map(r => commentItem(r, all, m, post, true)).join('') + '</div>' : '') +
  '</div>' +
  '<button class="clk' + (liked ? ' on' : '') + '" data-act="clike" data-id="' + c.id + '" aria-label="أعجبني">' + (liked ? ICO.heartOn : ICO.heart) + (likes ? '<small>' + likes + '</small>' : '') + '</button></div>';
}
function commentRow(c, all, m) { return commentItem(c, all, m, DB.posts.find(x => x.id === c.postId), false); }

function commentsSheet() {
  if (!UI.sheetFor) return '';
  const p = DB.posts.find(x => x.id === UI.sheetFor);
  if (!p) { UI.sheetFor = null; return ''; }
  const cs = commentsOf(p.id), m = me(), lk = likesOf(p.id).length;
  return '<div class="sheet-backdrop" data-act="close-sheet"></div>' +
  '<div class="sheet" role="dialog" aria-label="تعليقات">' +
    '<div class="sheet-grab"><span></span></div>' +
    '<div class="sheet-sum">' +
      (lk ? '<span class="sheet-likes">' + reactStack(p.id) + '<b>' + lk + '</b></span>' : '<span></span>') +
      '<span class="sheet-cm">' + (cs.length ? cs.length + ' تعليق' : 'التعليقات') + '</span>' +
    '</div>' +
    '<div class="sheet-body">' +
      (cs.length ? cs.filter(c => !c.parentId).map(c => commentRow(c, cs, m)).join('')
        : '<div class="sheet-empty"><div class="se-ic">' + ICO.comment + '</div><b>لسه مفيش تعليقات</b><span>ابدأ النقاش أو اسأل عن التفاصيل.</span></div>') +
    '</div>' +
    '<div class="sheet-foot">' +
      (UI.replyTo ? '<div class="reply-bar"><span>رد على <b>' + esc(user((commentsOf(p.id).find(x => x.id === UI.replyTo) || {}).userId).name) + '</b></span><button data-act="creply-cancel" aria-label="إلغاء">' + ICO.close + '</button></div>' : '') +
      '<div class="cemo">' + ['❤️', '🔥', '😂', '👏', '😮', '😢', '🙏'].map(e => '<button type="button" data-act="cemoji" data-e="' + e + '">' + e + '</button>').join('') + '</div>' +
      '<form class="comment-form" data-form="comment" data-post="' + p.id + '">' +
      (m ? avatar(m, 'xs') : '') +
      '<div class="cpill"><input name="body" placeholder="' + (UI.replyTo ? 'اكتب ردك...' : 'اكتب تعليقًا...') + '" maxlength="300" required>' +
      '<button class="csend" type="submit" aria-label="إرسال">' + ICO.send + '</button></div></form>' +
    '</div>' +
  '</div>';
}

/* ---------------- stickers / stories / music ---------------- */
const STICKERS = ['stickers/s1.svg', 'stickers/s2.svg', 'stickers/s3.svg', 'stickers/s4.svg', 'stickers/s5.svg', 'stickers/s6.svg'];
const MUSIC = [];
function musicById(id) { return MUSIC.find(x => x.id === id); }

function stickerTray(c) {
  if (!UI.stickerTray) return '';
  const m = me();
  const mine = (m && m.stickers) || [];
  return '<div class="stray">' +
    '<button class="stray-new" data-act="sticker-new">' + ICO.plus + '<span>إنشاء</span></button>' +
    mine.map((st, i) => '<button class="stitem' + (isVidSticker(st) ? ' vid' : '') + '" data-act="send-sticker" data-chat="' + c.id + '" data-custom="1" data-src="' + i + '">' + stickerThumb(st) + '</button>').join('') +
  '</div>';
}

const STORY_MS = 86400000;
const STORY_BGS = [['#397ad0', '#235394'], ['#7152b9', '#4a347e'], ['#ba5780', '#632841'], ['#3a8f6c', '#1e4937'], ['#be9f61', '#624f28'], ['#3a3b3c', '#101112']];
function storySeen(uid2) { const m = me(); if (!m || uid2 === m.id) return false; const ss = storiesOf(uid2); return ss.length > 0 && ss.every(x => (x.views || []).some(v => v.u === m.id)); }
function liveStories() { return (DB.stories || []).filter(s => now() - s.createdAt < STORY_MS && canSeeStory(s)); }
function storiesOf(uid2) { return liveStories().filter(s => s.userId === uid2).sort((a, b) => a.createdAt - b.createdAt); }
function storyUsers() {
  const m = me();
  const ids = [...new Set(liveStories().map(s => s.userId))].filter(id => !m || id !== m.id);
  return ids;
}
function storyThumb(s) {
  if (!s) return '<span class="st-ph"></span>';
  if (s.kind === 'text') { const bg = STORY_BGS[s.bg] || STORY_BGS[0];
    return '<span class="st-ph" style="background:linear-gradient(135deg,' + bg[0] + ',' + bg[1] + ')"></span><span class="st-tx">' + esc((s.text || '').slice(0, 40)) + '</span>'; }
  if (s.kind === 'video') { const tc = _vtCache[s.media] || s.thumb || frameOfVideo(s.media); if (tc) return '<img class="st-img" src="' + esc(tc) + '" alt="" data-fbvid="' + esc(s.media) + '"><span class="st-play">' + ICO.play + '</span>'; return vidThumbHTML(s.media); }
  return s.media ? '<img class="st-img" src="' + s.media + '" alt="">' : '<span class="st-ph"></span>';
}
function storiesRow() {
  const m = me();
  const ids = storyUsers();
  if (!m && !ids.length) return '';
  let out = '<div class="stories st-cards">';
  if (m) {
    const mine = (DB.stories || []).filter(x => x.userId === m.id).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)).slice(-1)[0];
    const pend = !!(mine && mine.pending), bad = !!(mine && mine.failed);
    out += '<button class="st-card add' + (pend ? ' pubing' : '') + '" data-act="' + (bad ? 'story-retry' : 'story-mine') + '">' + storyThumb(mine) + '<span class="st-shade"></span>' +
      '<span class="st-av"><span class="s-av">' + avatar(m) + '</span><i data-act="story-new" aria-label="قصة جديدة">' + ICO.plus + '</i></span>' +
      (pend ? '<span class="st-pub"><i class="ring"></i></span><span class="st-publbl">جاري النشر…</span>' : '') +
      (bad ? '<span class="st-pub"><i class="ring bad"></i></span><span class="st-publbl fail">فشل النشر — إعادة</span>' : '') +
      '<span class="st-nm">قصتك</span></button>';
  }
  ids.forEach(id2 => { const u = user(id2), ss = storiesOf(id2), seen = storySeen(id2);
    out += '<button class="st-card' + (seen ? ' seen' : '') + '" data-act="story-open" data-id="' + id2 + '">' + storyThumb(ss[ss.length - 1]) + '<span class="st-shade"></span>' +
      '<span class="st-av"><span class="s-av ring' + (seen ? ' seen' : '') + '">' + avatar(u) + '</span></span>' +
      '<span class="st-nm">' + esc(u.name.split(' ')[0]) + '</span></button>'; });
  return out + '</div>';
}
function addStory(data) {
  const m = me(); if (!m) return;
  DB.stories = DB.stories || [];
  const music = UI.storyMusic ? musicById(UI.storyMusic) : null;
  DB.stories.push({ id: uid('s'), userId: m.id, kind: data.kind, media: data.media || '', text: data.text || '', bg: data.bg != null ? data.bg : 0, pending: 1,
    music: music ? { id: music.id, title: music.title, artist: music.artist, src: music.src } : null,
    likes: [], createdAt: now() });
  UI.storyMusic = null; UI.musicPick = false; UI.musicQ = '';
  if (data.kind === 'video') { const s0 = DB.stories[DB.stories.length - 1]; makeThumb(s0.media).then(function (t) { if (t) { s0.thumb = t; save(); try { render._keepScroll = true; render(); } catch (e) { } } }); }
  save(); UI.storySheet = false; toast('اتنشرت قصتك ✅ — بتفضل ٢٤ ساعة'); render();
}
function musicRows() {
  const q = UI.musicQ.trim();
  const row = x => '<div class="mus-row">' + ICO.music + '<div class="grow"><div class="ttl">' + esc(x.title) + '</div><div class="sub">' + esc(x.artist) + '</div></div>' +
    (UI.storyMusic === x.id ? '<span class="mini pending">مختارة</span>' : '<button class="btn btn-line btn-sm" data-act="music-pick" data-id="' + x.id + '">اختيار</button>') + '</div>';
  let out = '';
  if (q) out = MUSIC.filter(x => (x.title + ' ' + x.artist).indexOf(q) >= 0).map(row).join('') || '<div class="sheet-empty">مفيش نتايج.</div>';
  else out = '<div class="mus-sec">الأكثر رواجًا</div>' + MUSIC.filter(x => x.trend).map(row).join('') +
    '<div class="mus-sec">كل المقاطع</div>' + MUSIC.filter(x => !x.trend).map(row).join('');
  return out + '';
}
function storySheet() {
  if (!UI.storySheet) return '';
  const m = me(); if (!m) { UI.storySheet = false; return ''; }
  return '<div class="sheet-backdrop" data-act="story-cancel"></div>' +
  '<div class="sheet" role="dialog" aria-label="قصة جديدة">' +
    '<div class="sheet-grab"><span></span></div>' +
    '<div class="sheet-sum"><span class="sheet-cm"><b>قصة جديدة</b> — بتفضل ٢٤ ساعة</span></div>' +
    '<div class="sheet-body">' +
      '<form data-form="story-text">' +
      '<textarea name="text" rows="3" maxlength="220" required placeholder="اكتب حاجة…" class="story-ta"></textarea>' +
      '<div class="bgs">' + STORY_BGS.map((b, i) => '<label class="bgc" style="background:linear-gradient(135deg,' + b[0] + ',' + b[1] + ')"><input type="radio" name="bg" value="' + i + '"' + (i === 0 ? ' checked' : '') + '></label>').join('') + '</div>' +
      '<div class="muted-sm" style="margin-top:8px">القصة لازم تلتزم بـ<a href="#/guide"> معايير المجتمع</a>: من غير إساءة أو عري.</div><button class="btn btn-primary btn-block" type="submit" style="margin-top:6px">انشر القصة</button></form>' +
      '<div class="or"><span>أو</span></div>' +
      '<label class="btn btn-line btn-block">' + ICO.photo + ' صورة من الموبايل<input type="file" id="storyPhoto" accept="image/*" hidden></label>' +
      '<label class="btn btn-line btn-block" style="margin-top:8px">' + ICO.reel + ' فيديو من الموبايل<input type="file" id="storyVideo" accept="video/*" hidden></label>' +
    '</div>' +
  '</div>';
}
function stopStoryMedia() {
  clearTimeout(window._svt);
  try { UI._armedSid = ''; } catch (e) { }
  try { const a = document.getElementById('sv-audio'); if (a) { a.pause(); a.removeAttribute('src'); try { a.load(); } catch (e) { } } } catch (e) { }
  try { const v = document.getElementById('sv-video'); if (v) { v.pause(); v.removeAttribute('src'); try { v.load(); } catch (e) { } } } catch (e) { }
}
document.addEventListener('visibilitychange', function () { if (document.hidden) { stopStoryMedia(); try { hlStopMedia(); } catch (e) { } } });
/* ميديا على السيرفر مش بتفتح؟ بنجيب لينك موقّع ونحطه مكانها (بدل أيقونة مكسورة) */
document.addEventListener('error', function (e) {
  var t = e.target;
  if (!t || (t.tagName !== 'IMG' && t.tagName !== 'VIDEO')) return;
  var src = String(t.getAttribute('src') || '');
  var m = src.match(/\/storage\/v1\/object\/(?:public|sign)\/([a-z-]+)\/([^?#]+)/);
  if (!m || t.dataset.sgn) return;
  t.dataset.sgn = '1';
  try {
    if (typeof SB === 'undefined' || !SB.sign) return;
    var path = decodeURIComponent(m[2]);
    SB.sign(m[1], [path]).then(function (sg) {
      var u = sg && (sg[path] || sg[m[2]]);
      if (u) { t.src = u; }
    }).catch(function () { });
  } catch (er) { }
}, true);
window.addEventListener('pagehide', function () { stopStoryMedia(); });
function storyViewer() {
  if (!UI.storyUser) return '';
  const m = me();
  const u = user(UI.storyUser);
  const ss = storiesOf(u.id);
  if (!ss.length) { UI.storyUser = null; return ''; }
  if (UI.storyIdx >= ss.length) UI.storyIdx = ss.length - 1;
  const s = ss[UI.storyIdx];
  const liked = m && (s.likes || []).indexOf(m.id) >= 0;
  const own = m && s.userId === m.id;
  const bg = STORY_BGS[s.bg] || STORY_BGS[0];
  return '<div class="sview">' +
    '<div class="sv-media">' + storyStage(s, true) + '</div>' +
    (s.music ? '<audio id="sv-audio" src="' + s.music.src + '" loop></audio>' : '') +
    '<div class="sv-top">' +
      '<div class="sv-bars">' + ss.map((x, i) => '<span class="sv-bar"><i class="' + (i < UI.storyIdx ? 'done' : i === UI.storyIdx ? 'on' : '') + '"></i></span>').join('') + '</div>' +
      '<div class="sv-head"><a href="#/profile/' + u.id + '" class="avlink sv-prof">' + avatar(u, 'xs') + '<span class="sv-nm">' + esc(u.username || u.name) + '</span></a><span class="sv-tm">' + timeAgo(s.createdAt) + '</span><span class="spacer"></span>' +
      (s.kind === 'video' ? '<button class="sv-x" id="svMute" data-act="sv-mute" aria-label="الصوت">' + (UI.svMuted ? ICO.volOff : ICO.volOn) + '</button>' : '') +
      (m ? '<button class="sv-x" data-act="sv-menu" data-id="' + s.id + '" aria-label="خيارات القصة">' + ICO.more + '</button>' : '') +
      '<button class="sv-x" data-act="story-close" aria-label="قفل">' + ICO.close + '</button></div>' +
    '</div>' +
    (s.music ? '<div class="sv-music">' + ICO.music + ' ' + esc(s.music.title) + ' — ' + esc(s.music.artist) + '</div>' : '') +
    '<div class="sv-foot">' +
      (own ? '<button class="sv-views" data-act="sv-views" data-id="' + s.id + '">' + ICO.eye + ((s.views || []).length) + ' مشاهدة</button><span class="grow"></span>' : (s.reply === 'followers' && m && !(followersOf(s.userId) || []).some(x => x.id === m.id) ? '<span class="sv-noreply">الردود على القصة دي مقفولة</span>' : '<form class="sv-reply" data-form="story-reply" data-sid="' + s.id + '"><input name="body" placeholder="ابعت رد…" maxlength="200" autocomplete="off"></form>')) +
      (own ? '<button class="sv-ic" data-act="story-del" data-id="' + s.id + '" aria-label="مسح القصة">' + ICO.trash + '</button>'
        : '<button class="sv-ic" data-act="story-like" data-id="' + s.id + '" aria-label="أعجبني"><span class="' + (liked ? 'sv-heart on' : 'sv-heart') + '">' + (liked ? ICO.heartOn : ICO.heart) + '</span></button>' +
          '<button class="sv-ic" data-act="story-send" aria-label="إرسال">' + ICO.send + '</button>') +
    '</div>' +
    '<div class="sv-zone zr" data-act="story-next"></div><div class="sv-zone zl" data-act="story-prev"></div>' +
    svSheet(s) +
  '</div>';
}

function svSheet(s) {
  const m = me();
  if (m && UI.svMenu === s.id) return svMenuSheet(s);

  if (UI.svViews === s.id && m && s.userId === m.id) {
    const vs = (s.views || []).slice().reverse();
    const ans = [];
    (s.ov || []).filter(o => o.t === 'q').forEach(o => (o.answers || []).forEach(a => ans.push({ q: o.prompt, a })));
    return '<div class="sv-sheet"><div class="se-bd" data-act="sv-sheet-x"></div><div class="se-pn">' +
      '<b>المشاهدات (' + vs.length + ')</b>' +
      (vs.length ? vs.map(v => { const u = user(v.u), lk = (s.likes || []).indexOf(v.u) >= 0; return '<div class="vrow">' + avatar(u, 'xs') + '<span>' + esc(u.name) + '<small>' + timeAgo(v.at) + '</small></span>' + (lk ? ICO.heartOn : '') + '</div>'; }).join('') : '<div class="muted-sm" style="padding:14px 0">لسه محدش شاف القصة.</div>') +
      (ans.length ? '<b style="display:block;margin-top:14px">الردود على الأسئلة</b>' + ans.map(x => '<div class="qans"><small>' + esc(user(x.a.u).name) + ' — ' + esc(x.q) + '</small>' + esc(x.a.text) + '</div>').join('') : '') +
    '</div></div>';
  }
  if (UI.svAsk && UI.svAsk.sid === s.id) {
    const o = (s.ov || []).find(x => x.id === UI.svAsk.oid); if (!o) return '';
    return '<div class="sv-sheet"><div class="se-bd" data-act="sv-sheet-x"></div><div class="se-pn"><form class="td" data-form="story-answer" data-sid="' + s.id + '" data-oid="' + o.id + '"><b>' + esc(o.prompt) + '</b><textarea name="body" rows="3" maxlength="200" placeholder="اكتب ردك…" required></textarea><div class="td-r"><button class="se-ch pri" type="submit">إرسال</button></div></form></div></div>';
  }
  return '';
}
function svMenuSheet(s) {
  const m = me(), own = s.userId === m.id, u = user(s.userId);
  const aud = s.aud === 'cf' ? 'cf' : (s.audience === 'public' ? 'public' : 'followers');
  const row = (act, ic, tx, cls, extra) => '<button class="sv-m' + (cls ? ' ' + cls : '') + '" data-act="' + act + '" data-id="' + s.id + '"' + (extra || '') + '>' + ic + '<span>' + tx + '</span></button>';
  if (UI.svHide === s.id) {
    const pool = (followersOf(m.id) || []).filter(x => x.id !== m.id).slice(0, 40);
    const hid = s.hidden || [];
    return '<div class="sv-sheet"><div class="se-bd" data-act="sv-sheet-x"></div><div class="se-pn"><b>إخفاء القصة عن</b>' +
      (pool.length ? pool.map(x => '<button class="vrow vpick" data-act="sv-hide-t" data-id="' + s.id + '" data-u="' + x.id + '">' + avatar(x, 'xs') + '<span>' + esc(x.name) + '</span><i class="chk' + (hid.indexOf(x.id) >= 0 ? ' on' : '') + '">' + ICO.check + '</i></button>').join('') : '<div class="muted-sm" style="padding:12px 0">مفيش ناس في متابعينك لسه.</div>') +
      '<div class="td-r"><button class="se-ch pri" data-act="sv-sheet-x">تم</button></div></div></div>';
  }
  if (own) {
    return '<div class="sv-sheet"><div class="se-bd" data-act="sv-sheet-x"></div><div class="se-pn sv-menu">' +
      '<div class="sv-mh">خيارات القصة</div>' +
      '<div class="sv-seg">' + [['public', 'للكل'], ['followers', 'للمتابعين'], ['cf', 'المقربين']].map(x => '<button class="se-ch' + (aud === x[0] ? ' on' : '') + '" data-act="sv-aud" data-id="' + s.id + '" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
      row('sv-reply-who', ICO.comment, 'مين يرد على القصة: ' + (s.reply === 'followers' ? 'المتابعين' : 'الكل')) +
      row('sv-hide', ICO.eye, 'إخفاء القصة عن ناس' + ((s.hidden || []).length ? ' (' + (s.hidden || []).length + ')' : '')) +
      row('sv-hl', ICO.star, 'إضافة لهايلايت') +
      row('sv-save', ICO.folder, 'حفظ القصة') +
      row('sv-copy', ICO.share, 'نسخ لينك القصة') +
      row('story-new', ICO.plus, 'قصة جديدة') +
      row('story-del', ICO.trash, 'مسح القصة', 'dng') +
      '</div></div>';
  }
  return '<div class="sv-sheet"><div class="se-bd" data-act="sv-sheet-x"></div><div class="se-pn sv-menu">' +
    '<div class="sv-mh">' + esc(u.name) + '</div>' +
    (s.userId === m.id ? '' : row('report-open', ICO.flag, 'إبلاغ عن القصة', '', ' data-kind="story"')) +
    row('sv-mute', ICO.volOff, 'كتم قصص ' + esc(u.name.split(' ')[0])) +
    row('sv-copy', ICO.share, 'نسخ لينك القصة') +
    (isAdmin() ? row('story-del', ICO.trash, 'مسح القصة', 'dng') : '') +
    '</div></div>';
}
function svOpenSheet(k, v) { UI.svViews = k === 'views' ? v : null; UI.svAsk = k === 'ask' ? v : null; UI.svPause = !!(UI.svViews || UI.svAsk); render(); }
function stepStory(dir) {
  const ids = storyUsers();
  const ss = storiesOf(UI.storyUser);
  let idx = UI.storyIdx + dir;
  if (idx < 0) idx = 0;
  if (idx >= ss.length) {
    const i = ids.indexOf(UI.storyUser);
    if (i >= 0 && i < ids.length - 1) { UI.storyUser = ids[i + 1]; UI.storyIdx = 0; }
    else { stopStoryMedia(); UI.storyUser = null; render(); return; }
  } else UI.storyIdx = idx;
  render();
}
function armStory() {
  const cs0 = storiesOf(UI.storyUser)[UI.storyIdx];
  const sid = cs0 ? cs0.id : '';
  { const m0 = me(); if (m0 && cs0 && cs0.userId !== m0.id) { cs0.views = cs0.views || []; if (!cs0.views.some(v => v.u === m0.id)) { cs0.views.push({ u: m0.id, at: now() }); save(); } } }
  const a = document.getElementById('sv-audio');
  const v = document.getElementById('sv-video');
  if (UI.svPause) {
    clearTimeout(window._svt);
    const bi = document.querySelector('.sv-bar i.on'); if (bi) bi.style.animationPlayState = 'paused';
    if (v) v.pause(); if (a) a.pause();
    UI._armedSid = sid; return;
  }
  /* نفس القصة لسه شغالة: منعملش restart للصوت ولا للفيديو */
  if (UI._armedSid === sid) {
    if (v) { v.onended = () => { if (UI.storyUser) stepStory(1); }; if (v.paused && !UI.svPause) v.play().catch(() => { }); }
    if (a && a.paused) a.play().catch(() => { });
    if (!v && !window._svt) window._svt = setTimeout(() => { if (UI.storyUser) stepStory(1); }, 5200);
    return;
  }
  UI._armedSid = sid;
  clearTimeout(window._svt);
  if (a) { try { a.currentTime = 0; a.play().catch(() => { }); } catch (e) { } }
  if (v) {
    v.onended = () => { if (UI.storyUser) stepStory(1); };
    v.muted = !!UI.svMuted; v.volume = 1;
    const tryPlay = () => v.play().catch(() => { v.muted = true; UI.svMuted = true; const mb = document.getElementById('svMute'); if (mb) mb.innerHTML = ICO.volOff; v.play().catch(() => { }); });
    if (v.readyState >= 2) tryPlay(); else v.onloadeddata = tryPlay;
    return;
  }
  window._svt = setTimeout(() => { if (UI.storyUser) stepStory(1); }, 5200);
}

/* ---------------- post page ---------------- */
function viewPost(id) {
  const p = DB.posts.find(x => x.id === id);
  if (!p) return '<div class="wrap"><div class="card empty">البوست مش موجود أو اتحذف.</div></div>';
  if (p.status === 'approved' && !canSee(p)) { const au = user(p.authorId) || {}; return '<div class="wrap"><a href="#/feed" class="backlink">' + ICO.back + ' رجوع للسوق</a><div class="card empty"><div class="big">' + ICO.lock + '</div><b>الحساب ده خاص</b><p class="sub">' + esc(au.name || '') + '</p><p class="sub">متابعينه بس هما اللي بيشوفوا البوست ده.</p></div></div>'; }
  const u = user(p.authorId), m = me(), t = TYPES[p.type] || TYPES.sell;
  const liked = m && DB.likes.some(l => l.postId === p.id && l.userId === m.id);
  const cs = commentsOf(p.id), avg = avgRating(u.id);
  return '<div class="wrap flush" style="padding-top:14px">' +
    '<a href="#/feed" class="backlink">' + ICO.back + ' رجوع للسوق</a>' +
    '<article class="card post pd" style="margin-top:10px">' +
    '<div class="post-head">' + avatar(u) +
      '<div class="grow"><div class="pname"><a href="#/profile/' + u.id + '">' + esc(u.name) + '</a>' + followBtn(u, m) + '</div>' +
      '<div class="ptime">' + timeAgo(p.createdAt) + ' <span class="psep">·</span> <span class="globe">' + ICO.globe + '</span> · ' + (avg != null ? '<span class="gold">' + ICO.star + ' ' + avg.toFixed(1) + '</span>' : 'عضو جديد') + '</div></div>' +
    '</div>' +
    '<div class="ptext"><b class="post-title-big">' + esc(p.title) + '</b>' +
    (p.price ? '<div class="pd-price">' + esc(p.price) + '</div>' : '') +
    '<p class="post-body full">' + rich(p.body) + '</p></div>' + repostBox(p) +
    '<div class="meta">' +
      (p.type === 'social' || p.type === 'general' ? '' : '<span class="m tag-pill tag-' + p.type + '">' + t.label + '</span>') +
    '</div>' +
    mediaBlock(p) +
    actionBar(p) + mmNote(p) +
    '</article>' +
    '<div class="cta-row">' +
      (p.authorId === (m && m.id) ? '' : '<button class="btn btn-primary btn-block pd-main" data-act="dm" data-id="' + p.id + '">' + ICO.send + ' كلّم صاحب البوست</button>') +
      (p.fb
        ? '<div class="pd-grid"><a class="pd-b" target="_blank" rel="noopener" href="' + esc(p.fb) + '"><span>فيسبوك</span></a>' +
          (p.authorId === (m && m.id) ? '' : '<button class="pd-b dim" data-act="report" data-id="' + p.id + '"><span>إبلاغ</span></button>') + '</div>'
        : (p.authorId === (m && m.id) ? '' : '<button class="btn btn-ghost btn-block pd-b dim" data-act="report" data-id="' + p.id + '"><span>إبلاغ</span></button>')) +
    '</div>' +
    '<div class="section">' + (cs.length ? '<div class="section-head"><h3>الكومنتات (' + cs.length + ')</h3></div>' : '') +
      '<div class="card">' +
      (cs.length ? cs.filter(c => !c.parentId).map(c => commentRow(c, cs, m)).join('')
        : '<div class="muted-sm">مفيش كومنتات لسه.</div>') +
      '<form class="comment-form" data-form="comment" data-post="' + p.id + '">' +
      (UI.replyTo ? '<div class="reply-bar"><span>رد على <b>' + esc(user((cs.find(x => x.id === UI.replyTo) || {}).userId).name) + '</b></span><button type="button" data-act="creply-cancel" aria-label="إلغاء">' + ICO.close + '</button></div>' : '') +
      (m ? avatar(m, 'xs') : '') +
      '<div class="cpill"><input name="body" placeholder="اسأل عن الحساب أو اكتب عرضك..." maxlength="300" required>' +
      '<button class="csend" type="submit" aria-label="إرسال">' + ICO.send + '</button></div></form>' +
      '</div></div>' +
    '</div>';
}

/* ---------------- compose ---------------- */
function viewCompose() {
  const m = me();
  const qe = (route().qs.match(/[?&]edit=([^&]+)/) || [])[1];
  UI.editPost = qe ? decodeURIComponent(qe) : null;
  const ep = (UI.editPost && DB.posts.find(x => x.id === UI.editPost)) || null;
  if (UI.editPost && (!ep || !m || ep.authorId !== m.id)) UI.editPost = null;
  if (ep && !UI.composeMedia.length) UI.composeMedia = (ep.media || []).slice();
  if (!m) return gate('انشر في السوق أو سوشيال', 'سجّل دخول الأول عشان تنشر وتستقبل رسايل.');
  if (UI.composeZone === 'social') {
    return '<div class="wrap" style="padding-top:16px">' +
      '<div class="seg" style="margin-bottom:14px">' +
        '<button data-act="czone" data-v="market">بوست في السوق</button>' +
        '<button class="on" data-act="czone" data-v="social">منشور سوشيال</button>' +
      '</div>' +
      '<h2 class="h2">منشور سوشيال</h2>' +
      '<p class="sub"></p>' +
      '<form class="card" data-form="social-post">' +
      '<div class="field"><textarea name="body" required maxlength="900" placeholder="اكتب اللي في بالك…">' + (ep ? esc(ep.body || '') : '') + '</textarea></div>' +
      '<div class="field"><label>صورة أو فيديو (اختياري)</label>' +
      '<div class="media-pick"><label class="btn btn-line btn-sm photo-btn">' + ICO.photo + ' أضف صورة أو فيديو<input type="file" id="postPhotos" accept="image/*,video/*" hidden></label>' +
      '<div class="media-previews" id="mediaPreviews"></div></div></div>' +
      '<div class="field"><label>مين يشوف المنشور؟</label><select name="privacy"><option value="public"' + (ep && ep.privacy === 'followers' ? '' : ' selected') + '>الكل</option><option value="followers"' + (ep && ep.privacy === 'followers' ? ' selected' : '') + '>المتابعين بس</option></select></div>' +
    '<button class="btn btn-primary btn-block" type="submit">' + (ep ? 'حفظ التعديل' : 'انشر في سوشيال') + '</button>' +
      '</form></div>';
  }
  const t = UI.composeType || 'general';
  const opts = [['general', 'بدون نوع'], ['sell', 'حساب للبيع'], ['buy', 'مطلوب حساب'], ['service', 'خدمة'], ['request', 'طلب خدمة']];
  return '<div class="wrap" style="padding-top:16px">' +
    '<div class="seg" style="margin-bottom:14px">' +
      '<button class="on" data-act="czone" data-v="market">بوست في السوق</button>' +
      '<button data-act="czone" data-v="social">منشور سوشيال</button>' +
    '</div>' +
    '<h2 class="h2">' + (ep ? 'تعديل البوست' : 'بوست جديد') + '</h2>' +
    '' +
    '<form class="card" data-form="post">' +
    '<input type="hidden" name="type" value="' + t + '">' +
    '<div class="field"><textarea name="body" required maxlength="900" rows="6" placeholder="اكتب بوستك هنا…">' + (ep ? esc(ep.title + (ep.body ? '\n' + ep.body : '')) : '') + '</textarea></div>' +
    '<div class="media-pick"><label class="btn btn-line btn-sm photo-btn">' + ICO.photo + ' أضف صور أو فيديو<input type="file" id="postPhotos" accept="image/*,video/*" multiple hidden></label>' +
    '<div class="media-previews" id="mediaPreviews"></div></div>' +
    '<div class="field"><label>السعر (اختياري)</label><input name="price" maxlength="30" value="' + (ep ? esc(ep.price || '') : '') + '" placeholder="مثال: 6,500 ج.م"></div>' +
    '<div class="field"><label>نوع البوست (اختياري)</label><div class="type-chips">' + opts.map(o =>
      '<button type="button" class="tchip' + (t === o[0] ? ' on' : '') + '" data-act="ctype" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div></div>' +
    '<button class="btn btn-primary btn-block" type="submit">' + (ep ? 'حفظ التعديل' : 'ابعت للمراجعة') + '</button>' +
    '<div class="muted-sm" style="margin-top:10px;text-align:center">بنشرك بتوافق على <a href="#/guide">معايير المجتمع</a>.</div>' +
    '</form></div>';
}

function gate(title, sub) {
  return '<div class="wrap" style="padding-top:24px"><div class="card gate">' +
    '<div class="gate-ico">' + ICO.lock + '</div>' +
    '<h2>' + title + '</h2><p>' + sub + '</p>' +
    '<a href="#/auth" class="btn btn-primary btn-block">دخول أو تسجيل</a>' +
    '</div></div>';
}

/* ---------------- chats ---------------- */
function chatBetween(a, b) { return DB.chats.find(c => (c.a === a && c.b === b) || (c.a === b && c.b === a)); }
function myChats() {
  const m = me(); if (!m) return [];
  return DB.chats.filter(c => (c.a === m.id || c.b === m.id) && !isBlockedPair(m.id, c.a === m.id ? c.b : c.a)).sort((x, y) => {
    const lx = x.messages.length ? x.messages[x.messages.length - 1].at : x.createdAt;
    const ly = y.messages.length ? y.messages[y.messages.length - 1].at : y.createdAt;
    return ly - lx;
  });
}
function other(c) { const m = me(); return user(c.a === m.id ? c.b : c.a); }


const CHAT_FILTERS = [['all', 'الكل'], ['pub', 'عام'], ['priv', 'خاص'], ['mer', 'تاجر'], ['cus', 'عميل'], ['fr', 'أصدقاء'], ['blk', 'بلوك'], ['on', 'متصل'], ['off', 'غير متصل']];
function myFolders() { const m = me(); return (DB.folders || []).filter(x => x.by === m.id); }
function chatFiltersHTML() {
  const f = window.CHAT_F || 'all';
  return '<div class="filters chat-filters">' + CHAT_FILTERS.map(x => '<button class="chip' + (f === x[0] ? ' on' : '') + '" data-act="chf" data-id="' + x[0] + '">' + x[1] + '</button>').join('') +
    myFolders().map(x => '<button class="chip fold' + (f === 'fo:' + x.id ? ' on' : '') + '" data-act="chf" data-id="fo:' + x.id + '"><i class="fdot" style="background:' + foldCol(x) + '"></i>' + esc(x.name) + '</button>').join('') +
    '<button class="chip" data-act="fold-new">+ مجلد</button></div>';
}

const FOLD_COLORS = ['#4a82dc', '#4fae8a', '#c9a24f', '#c96b78', '#8f7ac9'];
function foldCol(fo) { return FOLD_COLORS[(fo && fo.color) || 0] || FOLD_COLORS[0]; }
function chatSheet(m) {
  const mode = window.CHAT_MOVE ? 'move' : (window.CHAT_NEW ? 'new' : '');
  if (!mode) return '';
  const sel = window.CHAT_SEL || [], chats = DB.chats.filter(c => c.a === m.id || c.b === m.id);
  const cnt = fid => chats.filter(c => (c.fold || {})[m.id] === fid).length;
  const allIn = fid => sel.length && sel.every(id => { const c = DB.chats.find(x => x.id === id); return c && (c.fold || {})[m.id] === fid; });
  const fc = window.FC || 0;
  const colors = '<div class="fs-colors">' + FOLD_COLORS.map((c, i) => '<button class="fs-c' + (fc === i ? ' on' : '') + '" style="background:' + c + '" data-act="fold-col" data-id="' + i + '" aria-label="لون"></button>').join('') + '</div>';
  const newBox = '<div class="fs-new"><div class="fs-nt">مجلد جديد</div><input id="foldNew" maxlength="24" placeholder="اسم المجلد، مثال: عملاء مهمين">' + colors +
    '<button class="btn btn-primary btn-block" data-act="' + (mode === 'move' ? 'sel-new' : 'fold-new-ok') + '">' + (mode === 'move' ? 'إنشاء ونقل' : 'إنشاء') + '</button></div>';
  let body = '';
  if (mode === 'move') {
    body = myFolders().map(x => '<button class="fs-row' + (allIn(x.id) ? ' on' : '') + '" data-act="sel-to" data-id="' + x.id + '"><span class="fs-ic" style="color:' + foldCol(x) + '">' + ICO.folder + '</span><span class="fs-n">' + esc(x.name) + '</span><span class="fs-ct">' + cnt(x.id) + '</span><span class="fs-ck">' + ICO.check + '</span></button>').join('') +
      '<button class="fs-row" data-act="sel-to" data-id=""><span class="fs-ic muted">' + ICO.folder + '</span><span class="fs-n">بدون مجلد</span></button>';
  }
  return '<div class="fs-ov" data-act="sheet-close"></div><div class="fs-sheet"><div class="fs-grab"></div><div class="fs-t">' + (mode === 'move' ? 'نقل ' + sel.length + ' دردشة' : 'مجلد جديد') + '</div>' + body + newBox + '</div>';
}
function chatFolderBar(m) {
  const sel = window.CHAT_SEL || [], f = window.CHAT_F || 'all';
  let h = '';
  if (sel.length) {
    h += '<div class="sel-bar"><b>' + sel.length + ' متحدد</b><div class="grow"></div><button class="btn btn-primary btn-sm" data-act="sel-move">نقل لمجلد</button><button class="btn btn-line btn-sm" data-act="sel-cancel">إلغاء</button></div>';
  }
  if (f.indexOf('fo:') === 0) {
    const fo = (DB.folders || []).find(x => x.id === f.slice(3));
    if (fo) h += window.CHAT_REN
      ? '<div class="chat-keep"><input id="foldRen" maxlength="24" value="' + esc(fo.name) + '"><button class="btn btn-primary btn-sm" data-act="fold-ren-ok" data-id="' + fo.id + '">حفظ</button></div>'
      : '<div class="sel-bar"><b>' + esc(fo.name) + '</b><div class="grow"></div><button class="btn btn-line btn-sm" data-act="fold-ren" data-id="' + fo.id + '">تغيير الاسم</button><button class="btn btn-line btn-sm" data-act="fold-del" data-id="' + fo.id + '">حذف</button></div>';
  }
  return h + chatSheet(m);
}
function chatLinkWith(m, uid2) { const c = DB.chats.find(c => (c.a === m.id && c.b === uid2) || (c.b === m.id && c.a === uid2)); return c ? '#/chat/' + c.id : '#/chats'; }
function chatListHTML(m, others, row) {
  const f = window.CHAT_F || 'all';
  const frs = friendsOf(m.id).map(u => u.id);
  const adAuthor = (c) => { const p = c.postId ? DB.posts.find(x => x.id === c.postId) : null; return p ? p.authorId : null; };
  let list = others;
  if (f === 'pub') list = others.filter(c => c.postId);
  else if (f === 'priv') list = others.filter(c => !c.postId);
  else if (f === 'mer') list = others.filter(c => { const a = adAuthor(c); return a ? a !== m.id : !!other(c).page; });
  else if (f === 'cus') list = others.filter(c => { const a = adAuthor(c); return a ? a === m.id : false; });
  else if (f === 'fr') list = others.filter(c => frs.includes(other(c).id));
  else if (f.indexOf('fo:') === 0) list = others.filter(c => (c.fold || {})[m.id] === f.slice(3));
  else if (f === 'blk') {
    const bl = (DB.blocks || []).filter(x => x.by === m.id);
    return bl.length ? '<div class="card pad0">' + bl.map(x => '<div class="list-item"><a class="grow" style="color:inherit;text-decoration:none" href="' + chatLinkWith(m, x.userId) + '"><div class="ttl">' + esc(user(x.userId).name) + '</div><div class="sub">الرسايل القديمة محفوظة</div></a><button class="btn btn-line btn-sm" data-act="unblock" data-id="' + x.userId + '">فك البلوك</button></div>').join('') + '</div>' : '<div class="card empty"><div class="big">' + ICO.chat + '</div><b>مفيش حد عامله بلوك</b></div>';
  }
  else if (f === 'on' || f === 'off')
    return '<div class="card empty"><div class="big">' + ICO.chat + '</div><b>حالة الاتصال مش متاحة دلوقتي</b></div>';
  if (!list.length) return '<div class="card empty"><div class="big">' + ICO.chat + '</div><b>' + (f === 'all' ? 'مفيش دردشات لسه' : 'مفيش دردشات هنا') + '</b>' + (f === 'all' ? '' : '') + '</div>';
  return '<div class="card pad0">' + list.map(row).join('') + '</div>';
}
function chatUnread(c, m) {
  if (!m) return 0;
  const ra = (c.readAt || {})[m.id] || 0;
  return (c.messages || []).filter(function (x) { return x.from !== m.id && x.at > ra && !x.removed && !x.gone; }).length;
}
function rcptOn(m) { try { return !!m && localStorage.getItem('souq_rcpt_off_' + m.id) !== '1'; } catch (e) { return true; } }
function msgTick(c, msg, m) {
  const one = '<em class="tick">' + ICO.check + '</em>';
  if (!isU2(msg.id)) return one;
  const dd = (cls) => '<em class="tick dd' + cls + '">' + ICO.check + ICO.check + '</em>';
  if (rcptOn(m) && c.peerRead && msg.at <= c.peerRead) return dd(' seen');
  if (c.peerDel && msg.at <= c.peerDel) return dd('');
  if (c.peerRead && msg.at <= c.peerRead) return dd('');
  return one;
}
function markChatRead(id) {
  const m = me(); if (!m) return;
  const c = DB.chats.find(x => x.id === id); if (!c) return;
  const last = c.messages && c.messages.length ? c.messages[c.messages.length - 1].at : now();
  c.readAt = c.readAt || {};
  if ((c.readAt[m.id] || 0) < last) { c.readAt[m.id] = last; save(); }
  try { if (rcptOn(m) && typeof SYNC !== 'undefined' && SYNC.markRead && (c.messages || []).some(x => x.from !== m.id)) SYNC.markRead(id); } catch (e) { }
}
function freqRowHTML(m) {
  const n = freqIncoming(m.id).length, fr = friendsOf(m.id).length;
  return '<a class="list-item fr-entry" href="#/freqs">' + '<span class="ct-ic">' + ICO.user + '</span>' +
    '<span class="grow"><b>طلبات الصداقة</b><small>' + (n ? n + ' طلب مستني ردك' : (fr ? fr + ' صديق' : 'مفيش طلبات جديدة')) + '</small></span>' +
    (n ? '<i class="ubadge">' + n + '</i>' : '') + '<span class="ct-go">' + ICO.back + '</span></a>';
}
function viewChats() {
  const m = me();
  if (!m) return gate('دردشات السوق', 'سجّل دخول الأول.');
  const all = myChats();
  const reqs = all.filter(c => c.status === 'request' && c.b === m.id);
  const others = all.filter(c => !(c.status === 'request' && c.b === m.id));
  const row = (c) => {
    const u = other(c), last = c.messages[c.messages.length - 1];
    const mine = c.status === 'request' && c.a === m.id;
    const sel = (window.CHAT_SEL || []).includes(c.id);
    const un = chatUnread(c, m);
    return '<a class="chat-row' + (sel ? ' sel' : '') + (un ? ' unread' : '') + '" data-cid="' + c.id + '" href="#/chat/' + c.id + '">' + (sel ? '<span class="sel-ck">' + ICO.check + '</span>' : '') + avatar(u) +
      '<div class="grow"><div class="pname">' + esc(u.name) +
      (mine ? '<span class="mini pending">بانتظار الموافقة</span>' : '') + '</div>' +
      '<div class="cprev">' + (last ? ((last.from === m.id ? 'انت: ' : '') + (last.audio ? 'رسالة صوتية' : last.sticker ? 'ملصق' : last.postId ? 'شارك بوست' : esc(last.body))) : 'محادثة جديدة') + '</div></div>' +
      '<div class="cend"><span class="ctime">' + timeAgo(last ? last.at : c.createdAt) + '</span>' + (un ? '<span class="ubadge">' + (un > 99 ? '99+' : un) + '</span>' : '') + '</div></a>';
  };
  const tab = (window.CHAT_TAB === 'req') ? 'req' : 'all';
  const reqRow = (c) => {
    const u = other(c), last = c.messages[c.messages.length - 1];
    return '<div class="chat-row req-row"><a class="req-main" href="#/chat/' + c.id + '">' + avatar(u) +
      '<div class="grow"><div class="pname">' + esc(u.name) + '</div>' +
      '<div class="ptime">' + (last ? (last.audio ? 'أرسل رسالة صوتية' : last.sticker ? 'أرسل ملصقًا' : last.postId ? 'شارك بوستًا' : esc(last.body).slice(0, 60)) : 'عايز يراسلك') + '</div></div></a>' +
      '<div class="req-btns"><button class="btn btn-primary btn-sm" data-act="accept" data-id="' + c.id + '">قبول</button>' +
      '<button class="btn btn-line btn-sm" data-act="decline" data-id="' + c.id + '">رفض</button></div></div>';
  };
  return '<div class="wrap" style="padding-top:16px">' +
    '<h2 class="h2">الدردشات</h2>' +
    '<div class="seg chat-seg"><button class="' + (tab === 'all' ? 'on' : '') + '" data-act="chtab" data-id="all">الدردشات</button>' +
    '<button class="' + (tab === 'req' ? 'on' : '') + '" data-act="chtab" data-id="req">طلبات مراسلة' + (reqs.length ? ' (' + reqs.length + ')' : '') + '</button></div>' +
    (tab === 'all' ? freqRowHTML(m) + chatFiltersHTML() + chatFolderBar(m) + groupsBlock(m) : '') +
    (tab === 'req'
      ? (reqs.length ? '<div class="card pad0">' + reqs.map(reqRow).join('') + '</div><p class="sub" style="margin-top:10px">دي أول رسايل من ناس لسه مقبلتهمش.</p>'
        : '<div class="card empty"><div class="big">' + ICO.chat + '</div><b>مفيش طلبات مراسلة</b></div>')
      : chatListHTML(m, others, row)) +
    '</div>';
}


function dayLabel(t) {
  const d = new Date(t), n = new Date(), a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), b = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  const diff = Math.round((b - a) / 86400000);
  if (diff === 0) return 'النهارده'; if (diff === 1) return 'امبارح';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' });
}
function clock(t) { const d = new Date(t); let h = d.getHours(), mi = d.getMinutes(); const ap = h >= 12 ? 'م' : 'ص'; h = h % 12 || 12; return h + ':' + (mi < 10 ? '0' : '') + mi + ' ' + ap; }
function fmtDur(sec) { sec = Math.max(0, Math.round(sec || 0)); return Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60); }
function voiceHTML(msg) {
  const wave = (msg.wave && msg.wave.length ? msg.wave : new Array(32).fill(0.35));
  const ref = msg.audio;
  const src = /^idbv:/.test(ref) ? '<audio preload="metadata" data-mid="' + ref + '"></audio>' : '<audio preload="metadata" src="' + ref + '"></audio>';
  return '<div class="vn" data-dur="' + (msg.dur || 0) + '"><button class="vn-play" type="button" data-vn="play" aria-label="تشغيل">' + ICO.play + '</button>' +
    '<div class="vn-wave" data-vn="seek">' + wave.map(v => '<i style="height:' + Math.round(14 + Math.min(1, v) * 86) + '%"></i>').join('') + '</div>' +
    '<span class="vn-dur">' + fmtDur(msg.dur) + '</span><button class="vn-spd" type="button" data-vn="speed">1×</button>' + src + '</div>';
}
function chatThreadHTML(c, m, grp) {
  let out = '', prev = null;
  c.messages.forEach((msg, i) => {
    if (msg.hide && msg.hide.indexOf(m.id) >= 0) return;
    const next = c.messages[i + 1], mine = msg.from === m.id;
    if (!prev || new Date(prev.at).toDateString() !== new Date(msg.at).toDateString()) out += '<div class="day-sep"><span>' + dayLabel(msg.at) + '</span></div>';
    const firstInGroup = !prev || prev.from !== msg.from || msg.at - prev.at > 300000 || new Date(prev.at).toDateString() !== new Date(msg.at).toDateString();
    const lastInGroup = !next || next.from !== msg.from || next.at - msg.at > 300000 || new Date(next.at).toDateString() !== new Date(msg.at).toDateString();
    let inner;
    if (msg.audio) inner = voiceHTML(msg);
    else if (msg.img) inner = '<img class="mimg" src="' + msg.img + '" alt="">' + (msg.body ? '<div class="mt">' + esc(msg.body) + '</div>' : '');
    else if (msg.vid) inner = '<video class="mimg" data-mid="' + msg.vid + '" controls playsinline preload="metadata"' + (msg.mute ? ' muted' : '') + '></video>' + (msg.body ? '<div class="mt">' + esc(msg.body) + '</div>' : '');
    else if (msg.sticker) inner = stickerThumb(msg.sticker, true);
    else if (msg.postId) { const sp = DB.posts.find(x => x.id === msg.postId); inner = sp ? '<a class="share-post" href="#/post/' + sp.id + '">' + ICO.feed + '<span><b>' + esc(sp.title) + '</b><i>' + esc((TYPES[sp.type] || {}).label || '') + (sp.price ? ' · ' + esc(sp.price) : '') + '</i></span></a>' : '<div>البوست ده اتحذف</div>'; }
    else inner = '<div class="mt">' + esc(msg.body) + '</div>';
    if (msg.call) { const k = msg.call; const lbl = k.st === 'missed' ? (k.mine ? 'مفيش رد' : 'مكالمة فائتة') : (k.st === 'declined' ? 'مكالمة مرفوضة' : 'مكالمة ' + String(Math.floor(k.dur / 60)).padStart(2, '0') + ':' + String(k.dur % 60).padStart(2, '0')); out += '<div class="call-note' + (k.st === 'missed' && !k.mine ? ' miss' : '') + '">' + ICO.phone + '<span>' + lbl + '</span></div>'; prev = msg; return; }
    if (msg.removed) inner = '<div class="muted-sm">اتشالت الرسالة لمخالفتها معايير المجتمع</div>';
    if (msg.gone) inner = '<div class="muted-sm">الرسالة اتحذفت</div>';
    const meta = '<span class="mm">' + clock(msg.at) + (mine ? msgTick(c, msg, me()) : '') + (!mine && !msg.removed ? '<button class="mflag" data-act="report-open" data-kind="msg" data-id="' + c.id + '|' + msg.id + '" aria-label="إبلاغ">' + ICO.flag + '</button>' : '') + '</span>';
    const hx = (msg.hearts && msg.hearts.length && !msg.removed) ? '<span class="mrx">' + ICO.heartOn + (msg.hearts.length > 1 ? '<i>' + msg.hearts.length + '</i>' : '') + '</span>' : '';
    const gbio = (grp && (c.bios || {})[msg.from]) || '';
    const gby = (grp && !mine && firstInGroup && !msg.removed) ? '<span class="gbyn">' + esc((user(msg.from) || {}).name || '') + (gbio ? '<i class="gbyb">' + esc(gbio) + '</i>' : '') + '</span>' : '';
    const gmenu = (grp && isGrpAdmin(c, m.id) && !msg.removed) ? '<button class="gm" data-act="grp-msg" data-id="' + c.id + '|' + msg.id + '" aria-label="خيارات">' + ICO.dots + '</button>' : '';
    out += '<div class="bubble ' + (mine ? 'me' : 'them') + (msg.sticker ? ' st' : '') + (grp ? ' gb' : '') + (firstInGroup ? ' gf' : '') + (lastInGroup ? ' gl' : '') + '"' + (msg.id ? ' data-mid="' + msg.id + '" data-cid="' + c.id + '" data-ck="' + (grp ? 'grp' : 'dm') + '"' : '') + '>' + gby + inner + meta + gmenu + hx + '</div>';
    prev = msg;
  });
  return out;
}
function callTarget(c, m) {
  const v = String(((c.contact || {})[m.id]) || '').trim(); if (!v) return '';
  const d = v.replace(/\D/g, '');
  if (!/[a-z]/i.test(v) && d.length >= 8 && d.length <= 15) return 'https://wa.me/' + d;
  return cleanFb(v) || '';
}
function viewChat(id) {
  const m = me(); if (!m) return gate('دردشات السوق', 'سجّل دخول الأول.');
  const c = DB.chats.find(x => x.id === id);
  if (!c) return '<div class="wrap"><div class="card empty">المحادثة مش موجودة.</div></div>';
  if (isBlockedPair(m.id, c.a === m.id ? c.b : c.a)) {
    const bu = other(c), iDid = iBlocked(bu.id);
    return '<div class="wrap" style="padding-top:14px"><a href="#/chats" class="backlink">' + ICO.back + ' كل الدردشات</a>' +
      '<div class="card" style="margin-top:10px"><div class="ptime" style="margin-bottom:8px"><b>' + esc(bu.name) + '</b></div>' +
      '<div class="note warn" style="margin:8px 0">لم يتم العثور على الحساب. المراسلة متوقفة، والرسايل القديمة محفوظة.' + (iDid ? '' : '') + '</div>' +
      '<div class="thread">' + c.messages.map(msg => '<div class="bubble ' + (msg.from === m.id ? 'me' : 'them') + '"><div>' + (msg.audio ? 'رسالة صوتية' : msg.sticker ? 'ملصق' : msg.postId ? 'بوست' : esc(msg.body || '')) + '</div><span>' + timeAgo(msg.at) + '</span></div>').join('') + '</div>' +
      (iDid ? '<button class="btn btn-line btn-block" style="margin-top:12px" data-act="unblock" data-id="' + bu.id + '">فك البلوك</button>' : '') + '</div></div>';
  }
  const u = other(c), isRecipient = c.b === m.id;
  const pending = c.status === 'request' && isRecipient;
  const declined = c.status === 'declined';
  const p = c.postId ? DB.posts.find(x => x.id === c.postId) : null;
  const info = UI.chatInfo === c.id;
  return '<div class="chatpg">' +
    '<div class="cp-head"><a href="#/chats" class="cp-back" aria-label="رجوع">' + ICO.back + '</a>' +
      '<a href="#/profile/' + u.id + '" class="avlink">' + avatar(u) + '</a>' +
      '<div class="grow"><div class="pname">' + esc(u.name) + friendBadge(u) + '</div><div class="ptime">' + (p ? esc(p.title) : (u.bio ? esc(u.bio) : 'عضو في السوق')) + '</div></div>' +
      ((callTarget(c, m) || (typeof CALL !== 'undefined' && CALL.ok() && isU2(c.id) && c.status === 'accepted')) ? '<button class="cp-ib" data-act="chat-call" data-id="' + c.id + '" aria-label="مكالمة صوتية">' + ICO.phone + '</button>' : '') + (callTarget(c, m) ? '<button class="cp-ib" data-act="chat-call" data-id="' + c.id + '" data-v="1" aria-label="مكالمة فيديو">' + ICO.video + '</button>' : '') +
      '<button class="cp-menu' + (UI.chatMenu === c.id ? ' on' : '') + '" data-act="chat-menu" data-id="' + c.id + '" aria-label="القائمة">' + ICO.more + '</button></div>' +
    (UI.chatMenu === c.id ? '<div class="cp-pop"><button data-act="chat-info" data-id="' + c.id + '">' + ICO.user + ' تواصل برا التطبيق</button>' + (p ? '<button data-act="chat-contact" data-id="' + p.id + '">' + ICO.phone + ' طرق تواصل صاحب البوست</button>' : '') + '<button data-act="report-user" data-id="' + u.id + '">' + ICO.flag + ' بلاغ</button><button class="dng" data-act="block-chat" data-id="' + u.id + '">' + ICO.shield + ' بلوك</button></div>' : '') +
    (info ? '<div class="cp-info">' +
      (p ? '<a class="mini-post" href="#/post/' + p.id + '">' + ICO.feed + ' <span>' + esc(p.title) + '</span></a>' : '') +
      '<label class="cp-l">واتساب أو فيسبوك للعميل ده (محفوظ عندك بس)</label>' +
      '<div class="chat-keep"><input id="keepIn" dir="ltr" maxlength="120" placeholder="رقم أو رابط" value="' + esc(((c.contact || {})[m.id]) || '') + '"><button class="btn btn-line btn-sm" data-act="keep-save" data-id="' + c.id + '">حفظ</button></div>' +
      '<div class="cp-tip">لو العميل مهم، احفظ تواصله برا التطبيق كمان. متبعتش باسوردات أو كودات، واتعامل عن طريق وسيط موثوق.</div>' +
      '<button class="btn btn-line btn-block" style="margin-top:10px" data-act="block-chat" data-id="' + u.id + '">بلوك</button></div>' : '') +
    (pending ? '<div class="cp-note"><div>دي رسالة من حد مش في محادثاتك. تقبلها عشان ترد عليه.</div><div class="row2" style="gap:8px;margin-top:8px"><button class="btn btn-primary btn-sm" data-act="accept" data-id="' + c.id + '">قبول</button><button class="btn btn-line btn-sm" data-act="decline" data-id="' + c.id + '">رفض</button></div></div>' : '') +
    (declined ? '<div class="cp-note">المحادثة دي مرفوضة.</div>' : '') +
    '<div class="thread cp-thread" data-cid="' + c.id + '">' + (c.messages && c.messages.length ? chatThreadHTML(c, m) : '<div class="cp-empty">مفيش رسايل لسه — اكتب اللي تحبه تحت</div>') + '</div>' +
    '<div class="cp-comp">' +
    (pending || declined ? '' :
      (UI.voiceChat === c.id
        ? '<div class="vrec2"><button class="vr-x" data-act="voice-cancel" aria-label="إلغاء">' + ICO.trash + '</button>' +
          '<span class="vdot' + (_vrPaused ? ' paused' : '') + '"></span><b id="vtime">0:00</b><div class="vr-live" id="vlive">' + '<i></i>'.repeat(30) + '</div>' +
          '<button class="vr-p" data-act="voice-pause" aria-label="إيقاف مؤقت">' + (_vrPaused ? ICO.play : ICO.pause) + '</button>' +
          '<button class="vr-s" data-act="voice-stop" aria-label="إرسال">' + ICO.send + '</button></div>'
        : stickerTray(c) +
          '<form class="comment-form cf-pill" data-form="msg" data-chat="' + c.id + '">' +
          '<button class="cstick" type="button" data-act="stickers" aria-label="ملصقات">' + ICO.sticker + '</button>' +
          '<button class="cstick" type="button" data-act="chat-attach" aria-label="صورة أو فيديو">' + ICO.photo + '</button>' +
          '<input name="body" placeholder="اكتب رسالة…" maxlength="500" autocomplete="off">' +
          '<button class="cf-send" type="submit" aria-label="إرسال">' + ICO.send + '</button>' +
          '<button class="cf-mic" type="button" data-act="voice-rec" data-chat="' + c.id + '" aria-label="رسالة صوتية">' + ICO.mic + '</button></form>')) +
    '</div></div>';
}

/* ---------------- profile ---------------- */
function viewProfile(id, list) {
  const m = me(), u = id ? user(id) : null;
  if (!u || !u.id) return gate('حسابي', 'سجّل دخول الأول.');
  const isMe = m && m.id === u.id;
  if (m && !isMe && isBlockedPair(m.id, u.id)) return '<div class="wrap" style="padding-top:16px"><div class="card empty"><div class="big">' + ICO.user + '</div><b>لم يتم العثور على الحساب</b></div></div>';
  if (list) {
    if (list === 'followers' && !canSeeFol(u)) return '<div class="wrap" style="padding-top:16px"><a href="#/profile/' + u.id + '" class="backlink">' + ICO.back + ' حساب ' + esc(u.name) + '</a><div class="card empty">القائمة دي مش متاحة.</div></div>';
    if (list === 'following' && !canSeeFing(u)) return '<div class="wrap" style="padding-top:16px"><a href="#/profile/' + u.id + '" class="backlink">' + ICO.back + ' حساب ' + esc(u.name) + '</a><div class="card empty">القائمة دي مش متاحة.</div></div>';
    const L = list === 'followers' ? followersOf(u.id) : list === 'following' ? followingOf(u.id) : friendsOf(u.id);
    const ttl = list === 'followers' ? 'متابعين' : list === 'following' ? 'بيتابع' : 'الأصحاب';
    return '<div class="wrap" style="padding-top:16px">' +
      '<a href="#/profile/' + u.id + '" class="backlink">' + ICO.back + ' حساب ' + esc(u.name) + '</a>' +
      '<h2 class="h2">' + ttl + ' (' + L.length + ')</h2>' +
      (L.length ? '<div class="card pad0">' + L.map(x => '<div class="list-item">' + avatar(x) +
        '<div class="grow"><div class="ttl">' + esc(x.name) + '</div>' +
        '<div class="sub" dir="ltr">@' + esc(x.username || '') + '</div></div>' +
        (m && x.id !== m.id ? followBtn(x, m) : '') +
        '<a href="#/profile/' + x.id + '" class="btn btn-ghost btn-sm">البروفايل</a></div>').join('') + '</div>'
        : '<div class="card empty">مفيش حد هنا لسه.</div>') +
      '</div>';
  }
  if (!isMe && isPrivateLocked(u)) {
    return '<div class="wrap" style="padding-top:16px"><a href="#/feed" class="backlink">' + ICO.back + ' رجوع</a>' +
      '<div class="card empty"><div class="big">' + ICO.lock + '</div><b>الحساب ده خاص</b>' +
      '<p class="sub">' + esc(u.name || '') + (u.username ? ' · @' + esc(u.username) : '') + '</p>' +
      '<p class="sub">متابعينه بس هما اللي بيشوفوا البوستات والقصص.</p>' +
      '<div style="margin-top:10px">' + followBtn(u, m).replace('<span class="psep">·</span>', '') + '</div></div></div>';
  }
  const ps = DB.posts.filter(p => p.authorId === u.id).filter(p => p.status === 'approved' || isMe).sort((a, b) => (b.pinnedAt || 0) - (a.pinnedAt || 0) || b.createdAt - a.createdAt);
  const avg = avgRating(u.id), lv = levelOf(u.id), nextTh = nextLevelAt(u.id), rc = ratingsOf(u.id).length;
  const uStories = storiesOf(u.id);
  const hasStories = uStories.length > 0;
  const marketPs = ps.filter(p => (p.zone || 'market') === 'market');
  const socialPs = ps.filter(p => p.zone === 'social');
  const taggedPs = u.username ? DB.posts.filter(p => (p.status === 'approved' || isMe) && p.authorId !== u.id && p.body && p.body.toLowerCase().indexOf('@' + u.username.toLowerCase()) >= 0).sort((a, b) => b.createdAt - a.createdAt) : [];
  const shown = UI.profileTab === 'social' ? socialPs : UI.profileTab === 'tagged' ? taggedPs : marketPs;
  const pAvatar = hasStories
    ? '<button class="p-av ring' + (storySeen(u.id) ? ' seen' : '') + '" data-act="story-open" data-id="' + u.id + '" aria-label="القصة">' + avatar(u, '', true) + '</button>'
    : '<div class="p-av">' + avatar(u, '', true) + '</div>';
  const avBlock = isMe
    ? '<div class="p-avw">' + pAvatar + '<button class="add-badge" data-act="story-new" aria-label="أضف قصة">' + ICO.plus + '</button></div>'
    : pAvatar;
  const myHls = ((DB.highlights || []).filter(h => h.userId === u.id)).sort((x, y) => (x.pos || 0) - (y.pos || 0));
  const hlBtn = h => {
    const its = (DB.hlItems || []).filter(i => i.hlId === h.id).sort((a, b) => (a.pos || 0) - (b.pos || 0) || (a.at || 0) - (b.at || 0));
    const it0 = its[0];
    const stx = it0 ? (DB.stories || []).concat(DB.myStoriesAll || []).find(function (x) { return x.id === it0.storyId; }) : null;
    const med = it0 ? hlMediaOf(it0) : '';
    const isVidM = !!(med && (/\.(mp4|mov|webm)(\?|$)/i.test(med) || (stx && stx.kind === 'video')));
    let cv = String(h.cover || '');
    if (!cv && med && !isVidM) cv = med;
    if (isVidM) cv = _vtCache[med] || (stx && stx.thumb) || frameOfVideo(med) || '';
    const own = isMe && h.userId === u.id;
    /* الغلاف دايمًا صورة القصة أو فريم الفيديو — مش الاسم المكتوب */
    const inner = cv ? '<img src="' + esc(cv) + '" alt="" loading="lazy"' + (isVidM ? ' data-fbvid="' + esc(med) + '"' : '') + '>'
      : (isVidM ? '<video muted playsinline preload="metadata" data-mid="' + esc(med) + '"></video>' : '<span class="hl-ph"></span>');
    return '<button class="hl" data-act="hl-view" data-id="' + h.id + '"' + (own ? ' data-own="1"' : '') + '><span class="hl-c">' + inner +
      '</span><span>' + esc(h.title || '') + '</span></button>';
  };
  const hl = (isMe || myHls.length) ? '<div class="p-hl">' +
    (isMe ? '<button class="hl" data-act="hl-pick"><span class="hl-c add">' + ICO.plus + '</span><span>جديد</span></button>' : '') +
    myHls.map(hlBtn).join('') +
    '</div>' : '';
  const admBox = (m && isAdmin() && !isMe) ? '<div class="card" style="margin:10px 14px"><b>تحكم الإدارة</b>' + admUserActs(u) + '</div>' : '';
  const btns = admBox + (isMe
    ? '<div class="p-btns"><a class="btn btn-line" href="#/settings">تعديل الملف الشخصي</a><button class="btn btn-line" data-act="copy-profile" data-id="' + u.id + '">' + ICO.share + ' مشاركة</button><a class="btn btn-line p-ico" href="#/saved" aria-label="المحفوظات">' + ICO.bookmark + '</a></div>'
    : (m ? '<div class="p-btns">' + ((m.owner && !isMe) ? '<button class="btn btn-line' + (u.lifeGuarantee ? ' on' : '') + '" data-act="life-grant" data-id="' + u.id + '">' + (u.lifeGuarantee ? 'إلغاء ضمان مدى الحياة' : 'منح ضمان مدى الحياة') + '</button>' : '') + followBig(u, m) + '<button class="btn btn-line" data-act="dm-user" data-id="' + u.id + '">' + ICO.send + ' مراسلة</button><button class="btn btn-line" data-act="rate-open" data-id="' + u.id + '">' + ICO.star + ' قيّم</button><button class="btn btn-line p-ico" data-act="mute-user" data-id="' + u.id + '" aria-label="كتم">' + ICO.volOff + '</button><button class="btn btn-line p-ico" data-act="block-user" data-id="' + u.id + '" aria-label="بلوك">' + ICO.shield + '</button><button class="btn btn-line p-ico" data-act="report-user" data-id="' + u.id + '" aria-label="إبلاغ">' + ICO.dots + '</button></div>' : ''));
  const hue = (parseInt(hash(u.id).slice(1, 4), 36) % 360);
  const cover = u.banner ? '<img src="' + u.banner + '" alt="">' : '';
  const svcs = (u.services || '').split('\n').filter(x => x.trim());
  const live = marketPs.filter(p => !p.sold && p.status === 'approved').length, done = marketPs.filter(p => p.sold).length;
  const tabOn = UI.profileTab === 'social' ? 'social' : UI.profileTab === 'tagged' ? 'tagged' : 'market';
  const tbtn = (k, ic, lbl, n) => '<button class="' + (tabOn === k ? 'on' : '') + '" data-act="ptab" data-v="' + k + '">' + ic + '<span>' + lbl + '</span><em>' + n + '</em></button>';
  return '<div class="pf">' +
    '<div class="pf-cover" style="--h:' + hue + '">' + cover +
      '<div class="pf-cover-bar">' + (isMe ? '<a class="pf-ib" href="#/settings" aria-label="الإعدادات">' + ICO.more + '</a>' : '<a class="pf-ib" href="#/social" aria-label="رجوع">' + ICO.back + '</a>') +
      '<div class="pf-cb-end">' + (isMe ? '<label class="pf-ib" aria-label="غيّر الغلاف">' + ICO.photo + '<input type="file" id="bannerPhoto" accept="image/*" hidden></label>' : '') +
      '<button class="pf-ib" data-act="copy-profile" data-id="' + u.id + '" aria-label="مشاركة">' + ICO.share + '</button></div></div>' +
      '<div class="pf-cstats">' +
        '<span class="pf-s"><b>' + ps.length + '</b><small>منشور</small></span>' +
        '<a class="pf-s" href="#/profile/' + u.id + '/followers"><b>' + folCount(u) + '</b><small>متابعين</small></a>' +
        '<a class="pf-s" href="#/profile/' + u.id + '/following"><b>' + fingCount(u) + '</b><small>بيتابع</small></a>' +
      '</div>' +
    '</div>' +
    '<div class="pf-head">' +
      '<div class="pf-av">' + avBlock + '</div>' +
    '</div>' +
    '<div class="pf-id">' +
      '<h1>' + esc(u.name) + (u.verified ? '<span class="tick">' + ICO.check + '</span>' : '') +
      '</h1>' +
      (isMe && isOwner(u) ? '<div class="pf-admin"><button class="pf-admin-btn" data-act="go-admin">' + ICO.gear + '<span>تحكم البرنامج<small>إعدادات السوق لكل المستخدمين</small></span></button></div>' : '') +
      '<div class="pf-sub">' + unHTML(u) + '<i class="pf-type">' + esc(catLabel(u)) + '</i></div>' +
      (isMe && (u.warns || 0) > 0 ? '<a href="#/strikes" class="warn-chip"><span class="wc-ic">' + ICO.warn + '</span>تحذير · ' + (u.warns || 0) + ' من ' + MAX_STRIKES + '</a>' : '') +
      ((u.nameChanges || 0) > 0 ? '<div class="pf-un">غيّر الاسم' + ((u.nameChanges || 0) > 1 ? ' ' + u.nameChanges + ' مرات' : '') + '</div>' : '') +
      (u.bio ? '<p class="pf-bio">' + esc(u.bio) + '</p>' : '') + profileMeta(u) + linksHtml(u) +
    '</div>' +
    btns +
    '<a class="pf-rate' + (avg == null ? ' none' : '') + '" href="#/reviews/' + u.id + '">' +
      '<div class="pf-r1">' +
        '<div class="stars">' + [1, 2, 3, 4, 5].map(i => '<span class="' + (avg != null && avg >= i - 0.25 ? 'f' : avg != null && avg >= i - 0.75 ? 'h' : '') + '">' + ICO.star + '</span>').join('') + '</div>' +
        (avg != null ? '<b>' + avg.toFixed(1) + '</b><small class="rl">' + rc + ' تقييم</small>' : '<small class="rl">لسه مفيش تقييمات</small>') +
        (lv ? '<span class="pf-lvl lv' + Math.min(lv, 4) + '">' + ICO.star + ' المستوى ' + lv + '</span>' : '') +
      '</div>' +
      '<span class="pf-next"><i style="width:' + Math.min(100, Math.round(rc / nextTh * 100)) + '%"></i></span>' +
      '<div class="pf-r2"><small class="rl">المستوى التالي عند ' + nextTh + ' تقييم</small></div>' +
    '</a>' +
    hl +
    '<div class="pf-tabs">' + tbtn('market', ICO.grid, 'شغلي', marketPs.length) + tbtn('social', ICO.photo, 'سوشيال', socialPs.length) + tbtn('tagged', ICO.tagged, 'الإشارات', taggedPs.length) + '</div>' +
    (shown.length ? '<div class="pf-grid">' + shown.map(p => gridCell(p)).join('') + '</div>' : '<div class="pf-empty"><div class="se-ic">' + ICO.grid + '</div><b>مفيش حاجة هنا لسه</b>' + (isMe ? '<button class="btn btn-primary btn-sm" data-act="compose">' + ICO.plus + ' انشر دلوقتي</button>' : '') + '</div>') +
    '<div class="wrap" style="padding-top:12px">' +
    (isMe ? installBanner() : '') +
    (isMe ? settingsBlock(m) : '') +
    '</div></div>';
}

/* ---------- روابط البروفايل ---------- */
var LINK_DEFS = [
  ['instagram', 'إنستجرام', 'اليوزر أو الرابط', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor"/></svg>'],
  ['whatsapp', 'واتساب', 'الرقم بكود الدولة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M4 20l1.2-4A8.5 8.5 0 1 1 8.2 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.4-1.8-1-.8.7a3.8 3.8 0 0 1-1.7-1.7l.7-.8-1-1.8z" fill="currentColor" stroke="none"/></svg>'],
  ['telegram', 'تيليجرام', 'اليوزر أو الرابط', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><path d="M21 4 3 11l5.5 2L19 7l-8.5 8.5V20l3-3 4 3z"/></svg>'],
  ['facebook', 'فيسبوك', 'اليوزر أو الرابط', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M13.5 20v-7h2.2l.3-2.5h-2.5V9c0-.8.3-1.3 1.4-1.3H16V5.5A14 14 0 0 0 14.2 5c-1.9 0-3.2 1.2-3.2 3.2v1.3H9V12h2v8"/></svg>'],
  ['tiktok', 'تيك توك', 'اليوزر أو الرابط', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.3 2.3 1.8 3.8 4 4"/></svg>'],
  ['youtube', 'يوتيوب', 'رابط القناة', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="m10.5 9.5 4 2.5-4 2.5z" fill="currentColor"/></svg>'],
  ['website', 'موقع', 'https://…', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.6 5.7 3.6 9s-1.1 6.3-3.6 9c-2.5-2.7-3.6-5.7-3.6-9S9.5 5.7 12 3z"/></svg>']
];
function linkClean(k, v) {
  v = String(v || '').trim(); if (!v) return '';
  const hostOK = { instagram: /(^|\.)instagram\.com$/, telegram: /(^|\.)(t\.me|telegram\.me)$/, facebook: /(^|\.)(facebook\.com|fb\.com|fb\.me)$/, tiktok: /(^|\.)tiktok\.com$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/, whatsapp: /(^|\.)(wa\.me|whatsapp\.com)$/ };
  if (k === 'whatsapp' && !/[a-z]/i.test(v)) { const d = normPhone(v); return d.length >= 10 && d.length <= 15 ? 'https://wa.me/' + d : null; }
  if (!/^https?:\/\//i.test(v)) {
    if (k !== 'website' && /^@?[A-Za-z0-9._-]{2,40}$/.test(v)) {
      const h = v.replace(/^@/, '');
      return { instagram: 'https://instagram.com/' + h, telegram: 'https://t.me/' + h, facebook: 'https://facebook.com/' + h, tiktok: 'https://tiktok.com/@' + h }[k] || null;
    }
    v = 'https://' + v;
  }
  let u; try { u = new URL(v); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol) || !/\./.test(u.hostname)) return null;
  if (hostOK[k] && !hostOK[k].test(u.hostname)) return null;
  return u.href;
}
function linksHtml(u) {
  const ls = (u.links || []).filter(l => l && l.url && /^https?:\/\//.test(l.url));
  if (!ls.length) return '';
  return '<div class="pf-links">' + ls.map(l => { const d = LINK_DEFS.find(x => x[0] === l.k) || LINK_DEFS[6]; return '<a class="pf-lk lk-' + d[0] + '" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + d[3] + '<span>' + d[1] + '</span></a>'; }).join('') + '</div>';
}
function linksFields(m) {
  const cur = {}; (m.links || []).forEach(l => { cur[l.k] = l.url; });
  return '<div class="field"><label>روابطك</label><div class="lk-edit">' +
    LINK_DEFS.map(d => '<div class="lk-row"><span class="lk-i">' + d[3] + '</span><input name="lk_' + d[0] + '" dir="ltr" placeholder="' + d[1] + ' — ' + d[2] + '" value="' + esc(cur[d[0]] || '') + '" maxlength="200"></div>').join('') + '</div></div>';
}

var CATS = ['مورد حسابات','تاجر حسابات','مقدم خدمات','منشئ محتوى رقمي','منشئ محتوى ريلز','تاجر حسابات بيتا','تاجر حسابات ليفل','مصمم'];
function unHTML(u, extra) {
  const h = (u && (u.username || '')).trim();
  if (!h) return '';
  return '<span class="un' + (extra ? ' ' + extra : '') + '" data-un="' + esc(h) + '" dir="ltr">@' + esc(h) + '</span>';
}
function copyText(t) {
  try { navigator.clipboard.writeText(t); } catch (e) { try { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); } catch (e2) { } }
}
document.addEventListener('click', function (e) {
  const el = e.target.closest && e.target.closest('[data-un]');
  if (!el) return;
  e.preventDefault(); e.stopPropagation();
  copyText(el.getAttribute('data-un'));
  toast('تم نسخ اليوزر');
}, true);
function catLabel(u) { return (u.cat || '').trim() || (u.page ? 'صفحة / متجر' : 'حساب شخصي'); }
function catField(m) {
  const cur = (m.cat || '').trim(), inList = CATS.indexOf(cur) >= 0;
  return '<div class="field"><label>التصنيف</label><select name="catsel" id="catsel"><option value="">من غير تصنيف</option>' +
    CATS.map(c => '<option' + (c === cur ? ' selected' : '') + '>' + c + '</option>').join('') +
    '<option value="__x"' + (cur && !inList ? ' selected' : '') + '>تصنيف تاني (اكتبه)</option></select>' +
    '<input name="catx" id="catx" maxlength="30" placeholder="اكتب تصنيفك" value="' + (cur && !inList ? esc(cur) : '') + '" style="margin-top:8px;' + (cur && !inList ? '' : 'display:none') + '"></div>';
}
document.addEventListener('change', e => { if (e.target && e.target.id === 'catsel') { const x = document.getElementById('catx'); if (x) x.style.display = e.target.value === '__x' ? '' : 'none'; } });

/* ---------------- قسم النصابين والدليل ---------------- */
var SC_FIELDS = [['wa', 'واتساب', '01xxxxxxxxx'], ['fb', 'فيسبوك', 'رابط الحساب أو الاسم'], ['cash', 'فودافون كاش / محفظة / إنستا باي', 'الرقم'], ['ig', 'إنستجرام', 'اليوزر'], ['tg', 'تيليجرام', 'اليوزر أو الرقم'], ['oth', 'حساب أو رقم تاني', 'أي بيان يعرّف بيه']];
var SC_LBL = {}; SC_FIELDS.forEach(function (f) { SC_LBL[f[0]] = f[1].split(' /')[0]; });
var SC_DISC = 'البلاغ ده كلام صاحبه. التطبيق والإدارة مش مسؤولين عن محتواه بعد النشر، ومحدش بيتحقق من صحته.';
var SC_DRAFT = { shots: [] };
var SC_TTL = 3 * 24 * 3600 * 1000, SC_KEEP = true;
function scList() { return (DB.scams = DB.scams || []); }
function scPurge() {
  const t = now(); let ch = false; DB.scamNames = DB.scamNames || [];
  DB.scams = scList().filter(function (r) {
    if (t < r.at + SC_TTL) return true;
    const k = String(r.name).trim().toLowerCase(), e = DB.scamNames.find(function (x) { return x.k === k; });
    if (e) { e.n++; e.at = Math.max(e.at, r.at); } else DB.scamNames.push({ k: k, name: r.name, n: 1, at: r.at });
    ch = true; return false;
  });
  if (ch) save();
}
function scLeft(r) {
  const ms = r.at + SC_TTL - now(); if (ms <= 0) return 'انتهى';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.max(1, Math.floor(ms % 36e5 / 6e4));
  return 'ينتهي بعد ' + (d ? d + ' يوم ' + (h ? 'و ' + h + ' ساعة' : '') : h ? h + ' ساعة' : m + ' دقيقة');
}
function scKey(k, v) { v = String(v || '').trim().toLowerCase(); if (!v) return ''; if (k === 'wa' || k === 'cash') { const d = v.replace(/\D/g, ''); return d ? 'n' + d.slice(-10) : ''; } return k + ':' + v.replace(/^https?:\/\/(www\.)?/, '').replace(/^@/, '').replace(/\/+$/, ''); }
function scKeys(r) { return (r.accts || []).map(function (a) { return scKey(a.k, a.v); }).filter(Boolean); }
function scGroups() {
  const gs = [];
  scList().slice().sort(function (a, b) { return b.at - a.at; }).forEach(function (r) {
    const ks = scKeys(r); let g = gs.find(function (x) { return ks.some(function (k) { return x.keys.indexOf(k) >= 0; }); });
    if (!g) { g = { keys: [], names: [], accts: [], reports: [], at: r.at }; gs.push(g); }
    ks.forEach(function (k) { if (g.keys.indexOf(k) < 0) g.keys.push(k); });
    if (g.names.indexOf(r.name) < 0) g.names.push(r.name);
    (r.accts || []).forEach(function (a) { if (!g.accts.some(function (x) { return scKey(x.k, x.v) === scKey(a.k, a.v); })) g.accts.push(a); });
    g.reports.push(r);
  });
  return gs;
}
function scHay(r) { return (r.name + ' ' + (r.accts || []).map(function (a) { return a.v + ' ' + String(a.v).replace(/\D/g, ''); }).join(' ') + ' ' + (r.note || '')).toLowerCase(); }
function scMatch(hay, q) { q = String(q || '').trim().toLowerCase(); if (!q) return true; const dq = q.replace(/\D/g, ''); return hay.indexOf(q) >= 0 || (dq.length >= 4 && hay.replace(/\s/g, '').indexOf(dq) >= 0); }
function scChips(accts) { return '<div class="sc-ac">' + accts.map(function (a) { return '<span class="sc-chip"><i>' + esc(SC_LBL[a.k] || 'حساب') + '</i><b dir="ltr">' + esc(a.v) + '</b></span>'; }).join('') + '</div>'; }
function scCard(r, full) {
  const u = DB.users.find(function (x) { return x.id === r.by; });
  const mine = me() && (isAdmin() || (me().id === r.by));
  const rc = [r.rname, r.rwa ? 'واتساب: ' + r.rwa : '', r.rfb ? 'فيسبوك: ' + r.rfb : ''].filter(Boolean);
  return '<article class="sc-card"><div class="sc-hd"><span class="sc-ic">' + ICO.shield + '</span><div class="grow"><b>' + esc(r.name) + '</b><small>' + timeAgo(r.at) + ' · بلاغ من ' + esc(r.rname || (u ? u.name : 'مستخدم')) + '</small></div>' + (r.arch ? '<span class="sc-exp off">منتهي</span>' : '<span class="sc-exp">' + scLeft(r) + '</span>') + '</div>' +
    scChips(r.accts || []) +
    (r.note ? '<p class="sc-note">' + esc(full ? r.note : r.note.slice(0, 140) + (r.note.length > 140 ? '…' : '')) + '</p>' : '') +
    (r.arch ? '<p class="sc-note dim">البلاغ ده انتهى بعد 3 أيام واتشالت الصور. البيانات فاضلة في الدليل بس.</p>' : '') + '<div class="sc-shots">' + (r.shots || []).map(function (src, i) { return '<button data-sc="shot" data-id="' + r.id + '" data-i="' + i + '"><img src="' + src + '" alt="" loading="lazy"></button>'; }).join('') + '</div>' +
    (rc.length ? '<div class="sc-by"><small>تواصل مع صاحب البلاغ</small><span dir="auto">' + esc(rc.join(' · ')) + '</span></div>' : '') +
    '<div class="sc-disc">' + ICO.lock + '<span>' + SC_DISC + '</span></div>' +
    '<div class="sc-act">' + (r.arch ? '' : '<button class="btn btn-line btn-sm" data-sc="report" data-id="' + r.id + '">إبلاغ عن البلاغ ده</button>') + (mine ? '<button class="btn btn-line btn-sm sc-del" data-sc="del" data-id="' + r.id + '">' + (isAdmin() && me().id !== r.by ? 'حذف (إدارة)' : 'حذف بلاغي') + '</button>' : '') + '</div></article>';
}
function scBody() {
  const q = UI.scq || '';
  if ((UI.sct || 'r') === 'd') {
    const gs = scGroups().filter(function (g) { return scMatch(g.names.join(' ') + ' ' + g.reports.map(scHay).join(' '), q); });
    const live = {}; scList().forEach(function (r) { live[String(r.name).trim().toLowerCase()] = 1; });
    const old = (DB.scamNames || []).filter(function (x) { return !live[x.k] && scMatch(x.name.toLowerCase(), q); }).sort(function (a, b) { return b.at - a.at; });
    if (!gs.length && !old.length) return '<div class="card empty sc-empty"><div class="big">' + ICO.feed + '</div><b>' + (q ? 'مفيش نتيجة للبحث ده' : 'الدليل فاضي') + '</b></div>';
    return gs.map(function (g) {
      return '<article class="sc-card dir"><div class="sc-hd"><span class="sc-ic">' + ICO.user + '</span><div class="grow"><b>' + g.names.map(esc).join(' / ') + '</b><small>' + g.reports.length + ' بلاغ · آخر بلاغ ' + timeAgo(g.at) + '</small></div></div>' + scChips(g.accts) +
        '<div class="sc-lnks">' + g.reports.map(function (r, i) { return '<a href="#/scams/' + r.id + '">بلاغ ' + (i + 1) + ' · ' + esc(r.rname || 'مستخدم') + (r.arch ? ' (منتهي)' : '') + '</a>'; }).join('') + '</div></article>';
    }).join('') + old.map(function (x) { return '<article class="sc-card dir old"><div class="sc-hd"><span class="sc-ic">' + ICO.user + '</span><div class="grow"><b>' + esc(x.name) + '</b><small>اتبلّغ عنه ' + x.n + (x.n > 1 ? ' مرات' : ' مرة') + ' · آخر مرة ' + timeAgo(x.at) + '</small></div><span class="sc-exp off">بلاغ منتهي</span></div></article>'; }).join('') + '<div class="sc-disc solo">' + ICO.lock + '<span>' + SC_DISC + '</span></div>';
  }
  const rs = scList().filter(function (r) { return !r.arch; }).sort(function (a, b) { return b.at - a.at; }).filter(function (r) { return scMatch(scHay(r), q); });
  if (!rs.length) return '<div class="card empty sc-empty"><div class="big">' + ICO.shield + '</div><b>' + (q ? 'مفيش بلاغات مطابقة' : 'لسه مفيش بلاغات') + '</b></div>';
  return rs.map(function (r) { return scCard(r, false); }).join('');
}
function scForm() {
  const m = me(), D = SC_DRAFT;
  return '<form class="sc-form" data-form="scam" novalidate>' +
    '<div class="sc-disc strong">' + ICO.lock + '<span>' + SC_DISC + ' ولازم تكون متأكد من كلامك.</span></div>' +
    '<div class="card"><h3 class="sc-h">النصاب</h3><div class="field"><label>الاسم اللي اتعامل بيه *</label><input name="sname" maxlength="60" value="' + esc(D.sname || '') + '"></div>' +
    '<p class="hint" style="margin:0 0 8px">لازم تكتب حساب أو رقم واحد على الأقل *</p>' +
    SC_FIELDS.map(function (f) { return '<div class="field"><label>' + f[1] + '</label><input name="a_' + f[0] + '" dir="ltr" maxlength="120" placeholder="' + f[2] + '" value="' + esc((D.a || {})[f[0]] || '') + '"></div>'; }).join('') + '</div>' +
    '<div class="card"><h3 class="sc-h">الأدلة *</h3><p class="hint" style="margin:0 0 10px">صور من المحادثة أو التحويل بتثبت النصب (لازم صورة واحدة على الأقل، لحد 6).</p>' +
    '<div class="sc-up" id="scShots">' + scShotsHtml() + '</div></div>' +
    '<div class="card"><h3 class="sc-h">اللي حصل</h3><div class="field"><textarea name="note" rows="4" maxlength="600" placeholder="اكتب باختصار إيه اللي حصل">' + esc(D.note || '') + '</textarea></div></div>' +
    '<div class="card"><h3 class="sc-h">بياناتك للتواصل</h3><p class="hint" style="margin:0 0 10px">بتظهر مع البلاغ عشان الناس تتواصل معاك.</p>' +
    '<div class="field"><label>اسمك</label><input name="rname" maxlength="40" value="' + esc(D.rname != null ? D.rname : (m ? m.name : '')) + '"></div>' +
    '<div class="field"><label>واتساب</label><input name="rwa" dir="ltr" maxlength="30" value="' + esc(D.rwa || '') + '"></div>' +
    '<div class="field"><label>فيسبوك</label><input name="rfb" dir="ltr" maxlength="120" value="' + esc(D.rfb || '') + '"></div></div>' +
    '<label class="ack"><input type="checkbox" name="ack"> <span>أقر إن البلاغ ده حقيقي وأنا المسؤول عنه، والتطبيق والإدارة مش مسؤولين.</span></label>' +
    '<p class="sc-err" id="scErr" hidden></p><button class="btn btn-primary btn-block" type="submit">نشر البلاغ</button></form>';
}
function scShotsHtml() {
  return SC_DRAFT.shots.map(function (src, i) { return '<div class="sc-th"><img src="' + src + '" alt=""><button type="button" data-sc="rm" data-i="' + i + '" aria-label="شيل">' + ICO.close + '</button></div>'; }).join('') +
    (SC_DRAFT.shots.length < 6 ? '<label class="sc-add">' + ICO.plus + '<span>صورة</span><input type="file" id="scFile" accept="image/*" multiple hidden></label>' : '');
}
function viewScams(arg) {
  scPurge();
  if (arg === 'new') {
    if (!me()) return '<div class="wrap" style="padding-top:16px"><div class="card empty">سجّل دخول عشان تبلّغ.</div><a class="btn btn-primary btn-block" href="#/auth" style="margin-top:12px">تسجيل دخول</a></div>';
    return '<div class="wrap" style="padding-top:16px"><a href="#/scams" class="backlink">' + ICO.back + ' قسم النصابين</a><h2 class="h2">بلاغ نصب جديد</h2>' + scForm() + '</div>';
  }
  if (arg) {
    const r = scList().find(function (x) { return x.id === arg; });
    return '<div class="wrap" style="padding-top:16px"><a href="#/scams" class="backlink">' + ICO.back + ' قسم النصابين</a>' + (r ? scCard(r, true) : '<div class="card empty">البلاغ ده اتحذف أو مش موجود.</div>') + '</div>';
  }
  const t = UI.sct || 'r';
  return '<div class="wrap sc-wrap" style="padding-top:16px"><div class="sc-top"><div><h2 class="h2" style="margin:0">قسم النصابين</h2><p class="sub" style="margin:4px 0 0">بلّغ واتأكد قبل ما تتعامل.</p></div><a class="btn btn-primary btn-sm" href="#/scams/new">' + ICO.plus + ' بلاغ</a></div>' +
    '<div class="sc-seg"><button class="' + (t === 'r' ? 'on' : '') + '" data-sc="tab" data-v="r">البلاغات</button><button class="' + (t === 'd' ? 'on' : '') + '" data-sc="tab" data-v="d">الدليل</button></div>' +
    '<div class="sc-search">' + ICO.search + '<input id="scQ" placeholder="ابحث باسم أو رقم أو حساب" value="' + esc(UI.scq || '') + '" autocomplete="off"></div>' +
    (t === 'r' ? '<div class="sc-disc solo">' + ICO.lock + '<span>' + SC_DISC + '</span></div>' : '') +
    '<div id="scList">' + scBody() + '</div></div>';
}
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'scQ') { UI.scq = e.target.value; const l = document.getElementById('scList'); if (l) l.innerHTML = scBody(); } });
document.addEventListener('change', function (e) {
  if (!e.target || e.target.id !== 'scFile') return;
  const fs = Array.prototype.slice.call(e.target.files || []).slice(0, 6 - SC_DRAFT.shots.length); e.target.value = '';
  Promise.all(fs.map(function (f) { return scShrink(f); })).then(function (arr) { arr.forEach(function (x) { if (x && SC_DRAFT.shots.length < 6) SC_DRAFT.shots.push(x); }); const h = document.getElementById('scShots'); if (h) h.innerHTML = scShotsHtml(); const er = document.getElementById('scErr'); if (er) er.hidden = true; });
});
function scShrink(file) {
  return new Promise(function (res) {
    const img = new Image();
    img.onload = function () { const s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', 0.72)); };
    img.onerror = function () { res(null); }; img.src = URL.createObjectURL(file);
  });
}
function scSnap(f) { const g = function (n) { return f.elements[n] ? f.elements[n].value : ''; }; SC_DRAFT.sname = g('sname'); SC_DRAFT.note = g('note'); SC_DRAFT.rname = g('rname'); SC_DRAFT.rwa = g('rwa'); SC_DRAFT.rfb = g('rfb'); SC_DRAFT.a = {}; SC_FIELDS.forEach(function (x) { SC_DRAFT.a[x[0]] = g('a_' + x[0]); }); }
document.addEventListener('submit', function (e) {
  const f = e.target; if (!f || !f.dataset || f.dataset.form !== 'scam') return;
  e.preventDefault(); scSnap(f);
  const m = me(), er = document.getElementById('scErr'), D = SC_DRAFT;
  const accts = SC_FIELDS.map(function (x) { return { k: x[0], v: String((D.a || {})[x[0]] || '').trim() }; }).filter(function (a) { return a.v; });
  const bad = function (t) { er.textContent = t; er.hidden = false; er.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  if (!m) { toast('سجّل دخول الأول'); return; }
  if (!String(D.sname || '').trim()) return bad('اكتب اسم النصاب');
  if (!accts.length) return bad('لازم تكتب حساب أو رقم للنصاب (واتساب أو فيسبوك أو رقم كاش) عشان البلاغ يتنشر');
  if (accts.some(function (a) { return (a.k === 'wa' || a.k === 'cash') && a.v.replace(/\D/g, '').length < 8; })) return bad('رقم الواتساب أو الكاش مش مظبوط');
  if (!D.shots.length) return bad('لازم تضيف صورة دليل على النصب على الأقل');
  if (!f.elements.ack.checked) return bad('لازم توافق على الإقرار');
  scList().push({ id: uid('sc'), by: m.id, at: now(), name: String(D.sname).trim(), accts: accts, shots: D.shots.slice(), note: String(D.note || '').trim(), rname: String(D.rname || '').trim(), rwa: String(D.rwa || '').trim(), rfb: String(D.rfb || '').trim() });
  SC_DRAFT = { shots: [] }; UI.sct = 'r'; save(); toast('البلاغ اتنشر'); nav('#/scams');
}, true);
document.addEventListener('click', function (e) {
  const el = e.target.closest && e.target.closest('[data-sc]'); if (!el) return;
  const a = el.dataset.sc, id = el.dataset.id;
  if (a === 'tab') { UI.sct = el.dataset.v; render._keepScroll = true; render(); return; }
  if (a === 'rm') { SC_DRAFT.shots.splice(+el.dataset.i, 1); const h = document.getElementById('scShots'); if (h) h.innerHTML = scShotsHtml(); return; }
  if (a === 'shot') { UI.lb = { sid: id, i: +el.dataset.i || 0 }; render._keepScroll = true; render(); return; }
  if (a === 'report') { if (!me()) { toast('سجّل دخول الأول'); nav('#/auth'); return; } UI.reportFor = { kind: 'scam', id: id }; render._keepScroll = true; render(); return; }
  if (a === 'del') { if (confirm('تحذف البلاغ ده نهائي؟')) { DB.scams = scList().filter(function (x) { return x.id !== id; }); save(); toast('اتحذف'); if (route().arg) nav('#/scams'); else { render._keepScroll = true; render(); } } return; }
});

/* ---------------- الحساب والأمان ---------------- */
function sha256hex(str) {
  var m = unescape(encodeURIComponent(str)), K = [], H = [], i, j, w = [], l = m.length * 8, W = [];
  var P = 4294967296, isP = {}, c = 2, n = 0;
  while (n < 64) { if (!isP[c]) { for (i = c * c; i < 313; i += c) isP[i] = 1; H[n] = (Math.pow(c, .5) * P) | 0; K[n++] = (Math.pow(c, 1 / 3) * P) | 0; } c++; }
  H = H.slice(0, 8);
  m += '\x80'; while (m.length % 64 - 56) m += '\x00';
  for (i = 0; i < m.length; i++) { j = m.charCodeAt(i); w[i >> 2] |= j << ((3 - i) % 4) * 8; }
  w[w.length] = (l / P) | 0; w[w.length] = l | 0;
  for (j = 0; j < w.length;) {
    var a = w.slice(j, j += 16), o = H.slice(0);
    for (i = 0; i < 64; i++) {
      var w15 = a[i - 15], w2 = a[i - 2], a0 = o[0], e0 = o[4];
      var t1 = o[7] + (((e0 >>> 6) | (e0 << 26)) ^ ((e0 >>> 11) | (e0 << 21)) ^ ((e0 >>> 25) | (e0 << 7))) + ((e0 & o[5]) ^ (~e0 & o[6])) + K[i] + (a[i] = i < 16 ? a[i] : (a[i - 16] + (((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3)) + a[i - 7] + (((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10))) | 0);
      o = [(t1 + (((a0 >>> 2) | (a0 << 30)) ^ ((a0 >>> 13) | (a0 << 19)) ^ ((a0 >>> 22) | (a0 << 10))) + ((a0 & o[1]) ^ (a0 & o[2]) ^ (o[1] & o[2]))) | 0].concat(o);
      o[4] = (o[4] + t1) | 0; o.length = 8;
    }
    for (i = 0; i < 8; i++) H[i] = (H[i] + o[i]) | 0;
  }
  var r = ''; for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (H[i] >> (j * 8)) & 255; r += (b < 16 ? '0' : '') + b.toString(16); }
  return r;
}
function pbk(pass, salt) { var h = sha256hex(salt + '|' + pass); for (var i = 0; i < 4000; i++) h = sha256hex(h + salt + pass); return h; }
function rndStr(n, alpha) { const a = alpha || 'abcdefghijklmnopqrstuvwxyz0123456789'; let o = ''; const b = new Uint32Array(n); (window.crypto || window.msCrypto).getRandomValues(b); for (let i = 0; i < n; i++) o += a[b[i] % a.length]; return o; }
function setPass(u, plain) { u.salt = rndStr(16); u.ph = pbk(plain, u.salt); u.pass = 'v2'; }
function checkPass(u, plain) {
  if (!u || !u.pass) return false;
  if (u.ph) return pbk(plain, u.salt) === u.ph;
  if (u.pass === hash(plain)) { setPass(u, plain); save(); return true; }
  return false;
}
var RC_ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newRecovery(u) { const raw = rndStr(16, RC_ALPHA); u.rc = pbk(raw, u.salt + ':rc'); u.rcAt = now(); return raw.match(/.{4}/g).join('-'); }
function checkRecovery(u, code) { if (!u || !u.rc || !u.salt) return false; return pbk(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), u.salt + ':rc') === u.rc; }
function secThrottle(key) { DB.thr = DB.thr || {}; const t = DB.thr[key]; if (t && t.until > now()) return Math.ceil((t.until - now()) / 1000); return 0; }
function secFail(key) { DB.thr = DB.thr || {}; const t = DB.thr[key] || { n: 0, until: 0 }; t.n++; if (t.n >= 5) { t.until = now() + 60000 * Math.min(30, Math.pow(2, t.n - 5)); } DB.thr[key] = t; save(); }
function secOk(key) { if (DB.thr) delete DB.thr[key]; }
function logLogin(uid, ok, how) { DB.loginLog = DB.loginLog || []; DB.loginLog.unshift({ at: now(), uid: uid || '', ok: !!ok, how: how || 'password' }); DB.loginLog.length = Math.min(DB.loginLog.length, 20); save(); }
function devInfo() {
  try { if (window.SouqNative && SouqNative.deviceInfo) { const x = String(SouqNative.deviceInfo() || '').split('|'); if (x[0]) return { name: x[0], os: 'أندرويد ' + (x[1] || ''), native: true }; } } catch (e) { }
  const n = devName().split(' · '); return { name: n[0], os: n[1] || '', native: false };
}
function viewDevices() {
  const m = me(); if (!m) return '<div class="wrap"><div class="card empty">سجّل دخول الأول.</div></div>';
  const d = devInfo();
  const fmt = function (t) { return new Date(t).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }); };
  const last = (DB.loginLog || []).find(function (x) { return x.ok && x.uid === m.id; });
  return '<div class="wrap sec" style="padding-top:16px"><a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a><h2 class="h2">الأجهزة المسجلة</h2>' +
    '<div class="card"><div class="dev"><div class="dev-i">' + ICO.feed + '</div><div class="grow"><b>' + esc(d.name) + '</b><small>' + 'متصل' + '</small></div><span class="mini on">الجهاز ده</span></div></div>' +
    '<p class="dv-one">الحساب ده مينفعش يتسجل دخول عليه من تليفون تاني</p></div>';
}
function devName() { const ua = navigator.userAgent || ''; const m = ua.match(/Android ([\d.]+); ([^;)]+)/); return m ? m[2].trim() + ' · أندرويد ' + m[1] : (/iPhone|iPad/.test(ua) ? 'آيفون / آيباد' : 'متصفح'); }
function pwMeter(p) { let sc = 0; if (p.length >= 8) sc++; if (/[A-Za-z]/.test(p) && /\d/.test(p)) sc++; if (p.length >= 12 || /[^A-Za-z0-9]/.test(p)) sc++; return p ? Math.max(1, sc) : 0; }
function pwField(name, label, extra) { return '<div class="field"><label>' + label + '</label><div class="pw"><input name="' + name + '" type="password" autocomplete="off" ' + (extra || '') + '><button type="button" class="pw-eye" data-sec="eye" aria-label="إظهار">' + ICO.eye + '</button></div></div>'; }
function showRecovery(code, title) {
  let r = document.getElementById('rcov'); if (r) r.remove();
  r = document.createElement('div'); r.id = 'rcov'; r.className = 'rcov';
  r.innerHTML = '<div class="rc-box"><div class="rc-ic">' + ICO.lock + '</div><h2>' + (title || 'كود استرجاع حسابك') + '</h2>' +
    '<p>الكود ده بيرجّعلك حسابك لو نسيت كلمة السر. بيظهر مرة واحدة بس. احفظه في مكان آمن.</p>' +
    '<div class="rc-code" dir="ltr">' + code + '</div>' +
    '<button class="btn btn-line btn-block" data-sec="rc-copy" data-code="' + code + '">نسخ الكود</button>' +
    '<label class="ack"><input type="checkbox" id="rcAck"> <span>حفظت الكود في مكان آمن</span></label>' +
    '<button class="btn btn-primary btn-block" id="rcDone" data-sec="rc-done" disabled>تمام، كمّل</button></div>';
  document.body.appendChild(r);
}
function viewRecover() {
  if (APP.otp) {
    const st = UI.otp.step;
    return '<div class="wrap auth" style="padding-top:18px"><a href="#/auth?login=1" class="backlink">' + ICO.back + ' رجوع للدخول</a><h2 class="h2">نسيت كلمة السر</h2>' +
      '<div class="card"><div class="field"><label>الإيميل اللي سجّلت بيه</label><input id="rcEmail" type="email" dir="ltr" autocomplete="off" value="' + esc(UI.otp.email) + '"></div>' +
      (st === 'code'
        ? '<div class="field"><label>الكود اللي وصلك</label><input id="rcCode" dir="ltr" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000"></div>' +
          '<div class="field"><label>كلمة السر الجديدة</label><input id="rcPass" type="password" autocomplete="off" minlength="8"></div>' +
          '<button class="btn btn-primary btn-block" type="button" data-act="rc-do">غيّر كلمة السر</button>'
        : '<button class="btn btn-primary btn-block" type="button" data-act="rc-send">ابعتلي كود</button>') +
      '</div><div class="note" style="margin-top:14px">الكود بيتبعت على إيميلك وبينتهي بعد شوية.</div></div>';
  }
  return '<div class="wrap auth" style="padding-top:18px"><a href="#/auth?login=1" class="backlink">' + ICO.back + ' رجوع للدخول</a><h2 class="h2">استرجاع الحساب</h2>' +
    '<p class="sub"></p>' +
    '<form class="card" data-form="recover"><div class="field"><label>رقم الموبايل أو الإيميل</label><input name="id" required dir="ltr" autocomplete="off"></div>' +
    '<div class="field"><label>كود الاسترجاع</label><input name="code" required dir="ltr" placeholder="XXXX-XXXX-XXXX-XXXX" autocapitalize="characters" autocomplete="off"></div>' +
    pwField('np', 'كلمة السر الجديدة', 'required minlength="6"') +
    '<p class="sc-err" id="rcErr" hidden></p><button class="btn btn-primary btn-block" type="submit">استرجع حسابي</button></form>' +
    '<div class="note" style="margin-top:14px">من غير الكود محدش يقدر يفتح حسابك.</div></div>';
}

function viewAccounts() {
  const m = me(); if (!m) return '<div class="wrap"><div class="card empty">سجّل دخول الأول.</div></div>';
  const ls = (m.links || []).filter(l => l && l.url && /^https?:\/\//.test(l.url));
  const idv = m.phone ? '+' + m.phone : (m.email || '');
  const rows = ls.map(l => { const d = LINK_DEFS.find(x => x[0] === l.k) || LINK_DEFS[6]; return '<a class="list-item" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer"><span class="lk-i">' + d[3] + '</span><div class="grow"><div class="ttl">' + d[1] + '</div><div class="sub" dir="ltr">' + esc(l.url.replace(/^https?:\/\/(www\.)?/, '')) + '</div></div><span class="mini">فتح</span></a>'; }).join('');
  return '<div class="wrap sec" style="padding-top:16px"><a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a><h2 class="h2">حساباتي وروابطي</h2>' +
    '<div class="set-h">طريقة الدخول</div><div class="card pad0"><div class="list-item ro"><div class="grow"><div class="ttl">' + (m.phone ? 'رقم الموبايل' : 'الإيميل') + '</div><div class="sub" dir="ltr">' + esc(idv) + '</div></div><span class="mini on">مفعّل</span></div>' +
    setRow('#/settings/security', 'تغيير كلمة السر', 'من صفحة الأمان') + '</div>' +
    '<div class="set-h">الروابط اللي ضفتها (' + ls.length + ')</div>' +
    (ls.length ? '<div class="card pad0">' + rows + '</div>' : '<div class="card empty"><p>لسه مضفتش روابط.</p></div>') +
    (m.waContact ? '<div class="card pad0" style="margin-top:10px"><a class="list-item" href="' + wa(m.waContact, '') + '" target="_blank" rel="noopener noreferrer"><div class="grow"><div class="ttl">رقم الواتساب للتواصل</div><div class="sub" dir="ltr">+' + esc(m.waContact) + '</div></div><span class="mini">فتح</span></a></div>' : '') +
    '<a class="btn btn-line btn-block" style="margin-top:12px" href="#/settings/edit">' + (ls.length ? 'تعديل الروابط' : 'إضافة روابط') + '</a>' +
    '<p class="muted-sm" style="margin-top:12px">دي روابط بتظهر في بروفايلك للناس. التطبيق مش بيربط حساباتك فعليًا ومش بيدخل بيها، فمفيش بيانات دخول بتاعتهم بتتخزن عندنا.</p></div>';
}
function viewSecurity() {
  const m = me(); if (!m) return '<div class="wrap"><div class="card empty">سجّل دخول الأول.</div></div>';
  const lk = DB.lock, bioOk = !!(window.SouqNative && SouqNative.biometricAvailable && SouqNative.biometricAvailable());
  const fmt = function (t) { return new Date(t).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };
  const lg = (DB.loginLog || []).filter(function (x) { return !x.uid || x.uid === m.id; });
  return '<div class="wrap sec" style="padding-top:16px"><a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a><h2 class="h2">الأمان وتسجيل الدخول</h2>' +
    '<div class="sec-h"><span>' + ICO.lock + '</span>كلمة السر</div><form class="card" data-form="sec-pass">' + pwField('cur', 'كلمة السر الحالية', 'required') + pwField('np', 'كلمة السر الجديدة', 'required minlength="6"') +
    '<div class="meter" id="pwMeter"><i></i><i></i><i></i></div><p class="sc-err" id="spErr" hidden></p><button class="btn btn-primary btn-block" type="submit">تغيير كلمة السر</button></form>' +
    '<div class="sec-h"><span>' + ICO.shield + '</span>كود الاسترجاع</div><div class="card"><p class="sec-p">' + (m.rc ? 'كود الاسترجاع مفعّل' : 'لسه معملتش كود استرجاع') + '</p>' +
    '<form data-form="sec-rc">' + pwField('cur', 'كلمة السر (للتأكيد)', 'required') + '<p class="sc-err" id="srErr" hidden></p><button class="btn btn-line btn-block" type="submit">' + (m.rc ? 'اعمل كود جديد (القديم هيتلغي)' : 'اعمل كود استرجاع') + '</button></form></div>' +
    '<div class="sec-h"><span>' + ICO.lock + '</span>قفل التطبيق</div><div class="card">' +
    (lk ? '<div class="sec-row"><div><b>القفل شغال</b><small>بالـPIN' + (lk.bio ? ' والبصمة' : '') + '</small></div><span class="mini on">مفعّل</span></div>' +
      '<div class="field"><label>يقفل بعد ما تسيب التطبيق</label><select data-sec="lk-delay">' + [[0, 'فوراً'], [60, 'بعد دقيقة'], [300, 'بعد 5 دقايق'], [1800, 'بعد 30 دقيقة']].map(function (x) { return '<option value="' + x[0] + '"' + (lk.delay === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>' +
      (bioOk ? '<label class="ack"><input type="checkbox" data-sec="lk-bio"' + (lk.bio ? ' checked' : '') + '> <span>فتح بالبصمة أو الوجه</span></label>' : '') +
      '<form data-form="sec-pin-off">' + pwField('pin', 'اكتب الـPIN لإلغاء القفل', 'inputmode="numeric" maxlength="6" required') + '<p class="sc-err" id="soErr" hidden></p><button class="btn btn-line btn-block" type="submit">إلغاء القفل</button></form>'
      :       '<form data-form="sec-pin">' + pwField('pin', 'PIN (4 لـ6 أرقام)', 'inputmode="numeric" maxlength="6" pattern="[0-9]{4,6}" required') + pwField('pin2', 'أكّد الـPIN', 'inputmode="numeric" maxlength="6" required') + '<p class="sc-err" id="skErr" hidden></p><button class="btn btn-primary btn-block" type="submit">تفعيل القفل</button></form>') + '</div>' +
    '<div class="sec-h"><span>' + ICO.check + '</span>سجل الدخول على الجهاز ده</div><div class="card pad0">' + (lg.length ? lg.slice(0, 8).map(function (x) { return '<div class="lg"><i class="' + (x.ok ? 'ok' : 'bad') + '"></i><div class="grow"><b>' + (x.ok ? 'دخول ناجح' : 'محاولة فاشلة') + '</b><small>' + fmt(x.at) + '</small></div></div>'; }).join('') : '<div class="sec-p dim" style="padding:14px">لسه مفيش سجل.</div>') + '</div></div>';
}
/* قفل التطبيق */
var LOCKED = false, LK_HID = 0, LK_PIN = '';
function lockNow() {
  const m = me(); if (!m || !DB.lock || LOCKED) return; LOCKED = true; LK_PIN = '';
  let r = document.getElementById('lockov'); if (r) r.remove();
  r = document.createElement('div'); r.id = 'lockov'; r.className = 'lockov';
  document.body.appendChild(r); lockPaint();
  if (DB.lock.bio) setTimeout(lockBio, 350);
}
function lockPaint(msg) {
  const r = document.getElementById('lockov'); if (!r) return; const m = me(); const wait = secThrottle('pin');
  r.innerHTML = '<div class="lk-in"><div class="lk-av">' + (m ? avatar(m, 'lg') : '') + '</div><h3>' + (m ? esc(m.name) : '') + '</h3><p>' + (wait ? 'محاولات كتير. جرّب بعد ' + wait + ' ثانية' : (msg || 'اكتب الـPIN')) + '</p>' +
    '<div class="lk-dots">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<i class="' + (i < LK_PIN.length ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
    '<div class="lk-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-lk="' + n + '">' + n + '</button>'; }).join('') +
    '<button data-lk="bio" ' + (DB.lock && DB.lock.bio ? '' : 'class="ph" disabled') + '>' + (DB.lock && DB.lock.bio ? ICO.user : '') + '</button><button data-lk="0">0</button><button data-lk="del">⌫</button></div>' +
    '<button class="lk-go" data-lk="ok">فتح</button><button class="lk-forgot" data-lk="forgot">نسيت الـPIN؟</button></div>';
}
function lockBio() { if (!(window.SouqNative && SouqNative.biometric)) return; window.__bio = function (ok) { if (ok) lockOpen(); }; try { SouqNative.biometric(); } catch (e) { } }
function lockOpen() { LOCKED = false; const r = document.getElementById('lockov'); if (r) r.remove(); logLogin(me() && me().id, true, 'unlock'); }
function lockTry() {
  const wait = secThrottle('pin'); if (wait) { lockPaint(); return; }
  if (LK_PIN.length < 4) return;
  if (pbk(LK_PIN, DB.lock.salt) === DB.lock.h) { secOk('pin'); lockOpen(); return; }
  secFail('pin'); LK_PIN = ''; logLogin(me() && me().id, false, 'pin'); lockPaint('الـPIN غلط');
}
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { LK_HID = Date.now(); return; }
  if (DB.lock && me() && LK_HID && (Date.now() - LK_HID) / 1000 >= (DB.lock.delay || 0)) lockNow();
});
setTimeout(function () { if (DB.lock && me()) lockNow(); }, 0);
document.addEventListener('click', function (e) {
  const k = e.target.closest && e.target.closest('[data-lk]');
  if (k) {
    const v = k.dataset.lk;
    if (v === 'del') LK_PIN = LK_PIN.slice(0, -1);
    else if (v === 'ok') { lockTry(); return; }
    else if (v === 'bio') { lockBio(); return; }
    else if (v === 'forgot') { if (confirm('هنخرجك من الحساب ونلغي القفل على الجهاز ده، وتدخل بكلمة السر. تكمّل؟')) { DB.lock = null; DB.session = null; save(); LOCKED = false; const r = document.getElementById('lockov'); if (r) r.remove(); nav('#/auth?login=1'); render(); } return; }
    else if (LK_PIN.length < 6) LK_PIN += v;
    lockPaint(); if (LK_PIN.length === 6) lockTry(); return;
  }
  const b = e.target.closest && e.target.closest('[data-sec]'); if (!b) return;
  const a = b.dataset.sec;
  if (a === 'eye') { const i = b.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; return; }
  if (a === 'logout') { if (confirm('تسجل خروج من الجهاز ده؟')) { if (typeof SYNC !== 'undefined') SYNC.logout(); DB.session = null; save(); toast('خرجت'); nav('#/auth?login=1'); render(); } return; }
  if (a === 'rc-copy') { const c = b.dataset.code; try { navigator.clipboard.writeText(c).then(function () { toast('اتنسخ'); }, function () { toast('انسخه بإيدك'); }); } catch (x) { toast('انسخه بإيدك'); } return; }
  if (a === 'rc-done') { const r = document.getElementById('rcov'); if (r) r.remove(); render._keepScroll = true; if (UI.afterRc) { const h = UI.afterRc; UI.afterRc = ''; nav(h); } render(); return; }
});
document.addEventListener('change', function (e) {
  const t = e.target; if (!t) return;
  if (t.id === 'rcAck') { const d = document.getElementById('rcDone'); if (d) d.disabled = !t.checked; return; }
  if (t.dataset && t.dataset.sec === 'lk-delay' && DB.lock) { DB.lock.delay = +t.value; save(); toast('اتحفظ'); return; }
  if (t.dataset && t.dataset.sec === 'lk-bio' && DB.lock) {
    if (!t.checked) { DB.lock.bio = false; save(); return; }
    window.__bio = function (ok) { if (ok) { DB.lock.bio = true; save(); toast('اتفعّلت البصمة'); } else { t.checked = false; toast('مااتفعلتش'); } };
    try { SouqNative.biometric(); } catch (x) { t.checked = false; }
  }
});
document.addEventListener('input', function (e) {
  if (e.target && e.target.name === 'np' && e.target.form && e.target.form.dataset.form === 'sec-pass') { const n = pwMeter(e.target.value), mt = document.getElementById('pwMeter'); if (mt) { mt.dataset.n = n; } }
});
document.addEventListener('submit', function (e) {
  const f = e.target; if (!f || !f.dataset) return; const k = f.dataset.form;
  if (!/^(sec-|recover$)/.test(k || '')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const m = me(), g = function (n) { return f.elements[n] ? f.elements[n].value : ''; };
  const bad = function (id, t) { const x = document.getElementById(id); if (x) { x.textContent = t; x.hidden = false; } };
  if (k === 'recover') {
    const ident = g('id').trim(), isE = ident.indexOf('@') > 0, key = 'rec:' + ident.toLowerCase(), w = secThrottle(key);
    if (w) return bad('rcErr', 'محاولات كتير. جرّب بعد ' + w + ' ثانية');
    if (typeof SYNC !== 'undefined' && SYNC.enabled() && g('np').length >= 8) {
      SYNC.recover(ident, g('code'), g('np')).then(function (r) {
        if (r.ok) { SYNC.login(ident, g('np')).then(function (l) { if (l && l.ok) { secOk(key); logLogin(DB.session, true, 'recover'); save(); UI.afterRc = '#/feed'; showRecovery(SYNC.fmtCode(r.code), 'اتسترجع حسابك. ده كودك الجديد'); } else { toast('اتغيّرت كلمة السر. ادخل بيها'); nav('#/auth?login=1'); } }); }
        else if (r.error === 'weak_password') bad('rcErr', 'كلمة السر ضعيفة');
        else bad('rcErr', 'البيانات أو الكود مش مظبوطين، أو الحساب اتقفل مؤقتاً.');
      });
      return;
    }
    const u = DB.users.find(function (x) { return isE ? x.email === ident.toLowerCase() : (normPhone(ident).length >= 10 && normPhone(x.phone) === normPhone(ident)); });
    if (g('np').length < 6) return bad('rcErr', 'كلمة السر الجديدة 6 حروف على الأقل');
    if (!u || !u.rc) { secFail(key); return bad('rcErr', 'البيانات أو الكود مش مظبوطين، أو الحساب ده مالوش كود استرجاع.'); }
    if (!checkRecovery(u, g('code'))) { secFail(key); logLogin(u.id, false, 'recover'); return bad('rcErr', 'البيانات أو الكود مش مظبوطين.'); }
    secOk(key); setPass(u, g('np')); const code = newRecovery(u); DB.session = u.id; save(); logLogin(u.id, true, 'recover');
    UI.afterRc = '#/feed'; showRecovery(code, 'اتسترجع حسابك. ده كودك الجديد'); return;
  }
  if (!m) return;
  if (k === 'sec-pass' && typeof SYNC !== 'undefined' && isU2(m.id)) {
    if (g('np').length < 8) return bad('spErr', 'كلمة السر الجديدة 8 حروف على الأقل');
    SYNC.changePassword(g('cur'), g('np')).then(function (r) { if (r.ok) { toast('اتغيّرت كلمة السر'); f.reset(); const x = document.getElementById('spErr'); if (x) x.hidden = true; } else bad('spErr', r.error || 'حصلت مشكلة'); });
    return;
  }
  if (k === 'sec-rc' && typeof SYNC !== 'undefined' && isU2(m.id)) {
    SYNC.verifyPass(g('cur')).then(function (ok) { if (!ok) return bad('srErr', 'كلمة السر غلط'); SYNC.freshCode(m).then(function (code) { UI.afterRc = '#/settings/security'; showRecovery(code); }); });
    return;
  }
  if (k === 'sec-pass') {
    if (!checkPass(m, g('cur'))) return bad('spErr', 'كلمة السر الحالية غلط');
    if (g('np').length < 6) return bad('spErr', 'كلمة السر الجديدة 6 حروف على الأقل');
    setPass(m, g('np')); save(); toast('اتغيّرت كلمة السر'); f.reset(); const x = document.getElementById('spErr'); if (x) x.hidden = true; return;
  }
  if (k === 'sec-rc') {
    if (!checkPass(m, g('cur'))) return bad('srErr', 'كلمة السر غلط');
    const code = newRecovery(m); save(); UI.afterRc = '#/settings/security'; showRecovery(code); return;
  }
  if (k === 'sec-pin') {
    const p = g('pin'); if (!/^\d{4,6}$/.test(p)) return bad('skErr', 'الـPIN لازم يكون 4 لـ6 أرقام');
    if (p !== g('pin2')) return bad('skErr', 'الرقمين مش زي بعض');
    const salt = rndStr(12); DB.lock = { salt: salt, h: pbk(p, salt), delay: 0, bio: false, at: now() }; save(); toast('اتفعّل قفل التطبيق'); render._keepScroll = true; render(); return;
  }
  if (k === 'sec-pin-off') {
    if (!DB.lock || pbk(g('pin'), DB.lock.salt) !== DB.lock.h) return bad('soErr', 'الـPIN غلط');
    DB.lock = null; save(); toast('اتلغى القفل'); render._keepScroll = true; render(); return;
  }
}, true);

function followBig(u, m) {
  const following = (DB.follows || []).some(f => f.userId === u.id && f.followerId === m.id);
  return '<button class="btn ' + (following ? 'btn-line' : 'btn-primary') + '" data-act="follow" data-id="' + u.id + '">' + (following ? 'بتتابعه' : 'متابعة') + '</button>';
}
function fmtK(n) { n = +n || 0; return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : String(n); }
function countView(p) { const m = me(); if (p && (!m || p.authorId !== m.id)) { p.views = (p.views || 0) + 1; save(); } }
function gridCell(p) {
  const first = p.media && p.media[0];
  const vid = (p.media || []).some(isVidRef);
  return '<button class="pcell" data-act="pview" data-id="' + p.id + '">' +
    (first ? (isVidRef(first)
        ? ((frameOfVideo(first) ? '<img src="' + esc(frameOfVideo(first)) + '" alt="" loading="lazy" data-fbvid="' + esc(first) + '">' : '<video muted playsinline preload="metadata" data-mid="' + first + '"></video>'))
        : '<img src="' + first + '" alt="" loading="lazy">')
      : '<span class="ptxt">' + esc(((p.title ? p.title + ' — ' : '') + (p.body || '')).slice(0, 90)) + '</span>') +
    (vid ? '<span class="vtype">' + ICO.reel + '</span>' : '') +
    (p.pinnedAt ? '<span class="pinned">' + ICO.pin + '</span>' : '') +
    '<span class="views">' + ICO.eye + fmtK(p.views) + '</span>' +
  '</button>';
}

function setIcoFor(href, ttl) {
  const k = href + ' ' + ttl, M = [['edit', 'user', 'b'], ['accounts', 'globe', 'b'], ['backup', 'folder', 'g'], ['security', 'lock', 'r'], ['devices', 'phone', 'b'], ['privacy', 'eye', 'b'], ['contact', 'chat', 'b'], ['blocked', 'flag', 'r'], ['saved', 'bookmark', 'y'], ['searches', 'bookmark', 'y'], ['notif', 'bell', 'y'], ['perms', 'shield', 'g'], ['guide', 'shield', 'g'], ['wa.me', 'chat', 'g'], ['admin', 'gear', 'b']];
  for (let i = 0; i < M.length; i++) if (k.indexOf(M[i][0]) >= 0) return '<span class="set-ic c-' + M[i][2] + '">' + ICO[M[i][1]] + '</span>';
  return '<span class="set-ic c-b">' + ICO.gear + '</span>';
}
function setRow(href, ttl, sub, extra, danger) {
  return '<a class="list-item set-row' + (danger ? ' danger' : '') + '" href="' + href + '"' + (href.indexOf('http') === 0 ? ' target="_blank" rel="noopener"' : '') + '>' + setIcoFor(href, ttl) + '<div class="grow"><div class="ttl">' + ttl + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (extra || '') + '<span class="chev">' + ICO.chev + '</span></a>';
}
function setAct(act, ttl, sub, danger) {
  return '<button class="list-item set-row' + (danger ? ' danger' : '') + '" data-act="' + act + '" style="width:100%;text-align:start"><div class="grow"><div class="ttl">' + ttl + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div></button>';
}
function viewSettings(sub) {
  const m = me();
  if (!m) return gate('الإعدادات', 'سجّل دخول الأول.');
  if (sub === 'edit') return viewSettingsEdit();
  if (sub === 'security') return viewSecurity();
  if (sub === 'accounts') return viewAccounts();
  if (sub === 'devices') return viewDevices();
  if (sub === 'privacy') return viewSettingsPrivacy();
  if (sub === 'contact') return viewSettingsContact();
  if (sub === 'perms') return viewSettingsPerms();
  if (sub === 'notif') return viewSettingsNotif();
  if (sub === 'calls') return viewSettingsCalls();
  const pending = DB.posts.filter(p => p.status === 'pending').length;
  const nb = (DB.blocks || []).filter(x => x.by === m.id).length;
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2">الإعدادات</h2>' +
    '<div class="set-me card">' + avatar(m) + '<div class="grow"><div class="pname">' + esc(m.name) + '</div><div class="uname" dir="ltr">@' + esc(m.username || '') + '</div></div></div>' +
    '<div class="set-h">حسابك</div><div class="card pad0">' +
      setRow('#/settings/edit', 'تعديل الملف الشخصي', 'الاسم، الصورة، النبذة، الخدمات') +
      setRow('#/settings/accounts', 'حساباتي وروابطي', ((m.links || []).length ? (m.links || []).length + ' رابط، ' : '') + 'طريقة الدخول والروابط اللي ضفتها') +
      setRow('#/settings/privacy', 'الخصوصية والدردشات', 'مين يراسلك، البلوك') +
      setRow('#/settings/contact', 'التواصل على البوستات', 'طرق التواصل اللي بتظهر على بوستاتك') +
      setRow('#/blocked', 'البلوك والمكتومين', nb + ' بلوك') +
      setRow('#/close', 'الأصدقاء المقربون', ((m.cf || []).length || 0) + ' شخص') +
    '</div>' +
    '<div class="set-h">الأمان</div><div class="card pad0">' +
      setRow('#/settings/security', 'تغيير كلمة السر', 'غيّر كلمة السر بتاعتك') +
      setRow('#/settings/security', 'الأمان وتسجيل الدخول', 'كود الاسترجاع، قفل التطبيق، سجل الدخول') +
      setRow('#/settings/devices', 'الأجهزة المسجلة', 'الجهاز ده وآخر دخول') +
    '</div>' +
    '<div class="set-h">نشاطك</div><div class="card pad0">' +
      setRow('#/saved', 'المحفوظات', savedPosts(m.id).length + ' منشور') +
      setRow('#/searches', 'عمليات بحثي المحفوظة', mySearches().length + ' بحث') +
    '</div>' +
    '<div class="set-h">التطبيق</div><div class="card pad0">' +
      setAct('toggle-sound', 'أصوات التطبيق', SFX.on() ? 'شغّالة (هادية)، دوس عشان تكتمها' : 'مكتومة، دوس عشان تشغّلها') +
      setRow('#/settings/calls', 'المكالمات والنغمات', 'نغمة الرنين ورنة الانتظار') +
      setRow('#/settings/notif', 'الإشعارات', 'الإذن والأنواع وتجربة إشعار') +
      setRow('#/settings/perms', 'الأذونات', 'المايك، الصور والفيديو، الإشعارات') +
      setAct('install', 'ثبّت التطبيق', 'يفتح من الشاشة الرئيسية') +
    '</div>' +
    '<div class="set-h">مساعدة</div><div class="card pad0">' +
      ((m.warns || 0) > 0 ? setRow('#/strikes', 'المخالفات', (m.warns || 0) + ' من ' + MAX_STRIKES) : '') + setRow('#/about', 'حول التطبيق', 'النسخة والإدارة والدعم') + setRow('#/guide', 'إرشادات المجتمع', '') + setRow('#/middleman', 'الوسيط', '') +
      setRow(wa(APP.supportPhone, 'أهلًا، محتاج مساعدة في تطبيق سوق الحسابات'), 'تواصل مع الدعم', 'على واتساب') +
    '</div>' +
    (isAdmin() ? '<div class="set-h">الإدارة</div><div class="card pad0">' + setRow('#/admin', 'لوحة الإدارة', pending + ' بوست مستني المراجعة') +
      '' + '</div>' : '') +
    '<div class="set-h">الحساب</div><div class="card pad0">' +
      setAct('logout', 'تسجيل خروج', esc(m.name)) +
      (m.owner ? '' : setAct('delete-account', UI.delConfirm ? 'اضغط تاني للتأكيد: هيتمسح حسابك وكل بوستاتك' : 'حذف الحساب', 'بيمسح بياناتك من الجهاز ومش بيرجع', true)) +
    '</div>' +
    '<p class="muted-sm" style="text-align:center;margin-top:14px">النسخة ' + verLine() + '</p>' +
    '<div class="credit-line">إدارة وتطوير أدهم حمدي</div>' +
    '</div>';
}
function viewSettingsCalls() {
  const cur = RING.current(), cust = RING.custom();
  const row = (v, label, sub) => '<div class="list-item opt-row' + (cur === v ? ' on' : '') + '" data-act="ring-sel" data-id="' + v + '" role="button" style="cursor:pointer"><div class="grow"><div class="ttl">' + label + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' +
    '<button class="btn btn-line btn-sm" data-act="ring-prev" data-id="' + v + '">جربها</button><span class="opt-dot"></span></div>';
  return '<div class="wrap" style="padding-top:16px"><a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a>' +
    '<h2 class="h2">المكالمات والنغمات</h2>' +
    '<div class="set-h">نغمة الرنين</div><div class="card pad0">' +
    RING.TONES.map(t => row(t[0], t[1])).join('') +
    (cust ? row('custom', 'نغمتك الخاصة') : '') +
    '</div>' +
    '<div class="card" style="margin-top:10px"><b>أضف نغمتك</b>' +
    '<label class="btn btn-line btn-block">' + (cust ? 'غيّر النغمة الخاصة' : 'اختار ملف صوت') + '<input type="file" id="ringFile" accept="audio/*" hidden></label>' +
    (cust ? '<button class="btn btn-line btn-block" data-act="ring-del" style="margin-top:8px">شيل النغمة الخاصة</button>' : '') + '</div>' +
    '<div class="set-h">رنة الانتظار</div><div class="card pad0">' +
    '<button class="list-item opt-row' + (RING.ringbackOn() ? ' on' : '') + '" data-act="ring-back" style="width:100%;text-align:start"><div class="grow"><div class="ttl">رنة الانتظار</div></div><span class="opt-dot"></span></button>' +
    '<button class="list-item" data-act="ring-prev" data-id="ringback" style="width:100%;text-align:start"><div class="grow"><div class="ttl">جرب رنة الانتظار</div></div></button>' +
    '</div>' +
    '</div>';
}
function viewSettingsPrivacy() {
  const m = me();
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a>' +
    '<h2 class="h2">الخصوصية والدردشات</h2>' +
    '<div class="card pad0">' +
      '<div class="section-head" style="padding:12px 14px 4px"><h3>مين يقدر يراسلك</h3></div>' +
      '<button class="list-item opt-row' + (m.msgPolicy === 'direct' ? ' on' : '') + '" data-act="setpol" data-id="direct"><div class="grow"><div class="ttl">أي حد</div></div><span class="opt-dot"></span></button>' +
      '<button class="list-item opt-row' + (m.msgPolicy === 'requests' ? ' on' : '') + '" data-act="setpol" data-id="requests"><div class="grow"><div class="ttl">بعد موافقتي</div></div><span class="opt-dot"></span></button>' +
      setRow('#/blocked', 'البلوك والمكتومين', 'فك البلوك أو الكتم') +
    '</div>' +
    '<div class="card pad0" style="margin-top:12px">' +
      '<div class="section-head" style="padding:12px 14px 4px"><h3>خصوصية الحساب</h3></div>' +
      setAct('priv-acc', 'حساب خاص', m.private ? 'شغّال — بوستاتك وقصصك للمتابعين بس' : 'مقفول — أي حد يشوف بوستاتك') +
      '<div class="section-head" style="padding:10px 14px 4px"><h3>مين يعلّق على بوستاتك</h3></div>' +
      [['all', 'الكل'], ['followers', 'المتابعين بس'], ['none', 'محدش']].map(function (x) {
        return '<button class="list-item opt-row' + ((m.commentPolicy || 'all') === x[0] ? ' on' : '') + '" data-act="cmt-pol" data-v="' + x[0] + '"><div class="grow"><div class="ttl">' + x[1] + '</div></div><span class="opt-dot"></span></button>';
      }).join('') +
      '<div class="section-head" style="padding:10px 14px 4px"><h3>مين يضيفك للجروبات</h3></div>' +
      [['all', 'الكل — يضيفوك على طول'], ['link', 'باللينك بس — يبعتولك لينك تدخل بيه']].map(function (x) {
        return '<button class="list-item opt-row' + ((m.groupAdd || 'all') === x[0] ? ' on' : '') + '" data-act="gadd-pol" data-v="' + x[0] + '"><div class="grow"><div class="ttl">' + x[1] + '</div></div><span class="opt-dot"></span></button>';
      }).join('') +
      '<div class="section-head" style="padding:10px 14px 4px"><h3>مين يقدر يشير ليك</h3></div>' +
      [['all', 'الكل'], ['followers', 'المتابعين بس'], ['none', 'محدش']].map(function (x) {
        return '<button class="list-item opt-row' + ((m.mentionPolicy || 'all') === x[0] ? ' on' : '') + '" data-act="men-pol" data-v="' + x[0] + '"><div class="grow"><div class="ttl">' + x[1] + '</div></div><span class="opt-dot"></span></button>';
      }).join('') +
    '</div>' +
    (isOwner(m) ? '<div class="card pad0" style="margin-top:12px">' +
      '<div class="section-head" style="padding:12px 14px 4px"><h3>علامة التوثيق</h3></div>' +
      '<button class="list-item opt-row' + (m.verified ? ' on' : '') + '" data-act="adm-ver" data-id="' + m.id + '" data-v="' + (m.verified ? '0' : '1') + '"><div class="grow"><div class="ttl">' + (m.verified ? 'شيل علامة التوثيق' : 'رجّع علامة التوثيق') + '</div><div class="sub">' + (m.verified ? 'العلامة ظاهرة على حسابك' : 'العلامة مش ظاهرة') + '</div></div><span class="opt-dot"></span></button>' +
      '</div>' : '') +
    '<div class="card pad0" style="margin-top:12px">' +
      setAct('act-st', 'حالة النشاط', m.showActivity === false ? 'مخفية — محدش يشوف آخر ظهور' : 'ظاهرة للمتابعين') +
      setAct('friend-req', 'استقبال طلبات الصداقة', m.friendReqOn === false ? 'مقفول' : 'مفتوح') +
      setAct('allow-follow', 'السماح بالمتابعة', m.followOn === false ? 'مقفول' : 'مفتوح') +
      setAct('hide-fol', 'مين يتابعني', folHidden(m) ? 'مخفية' : 'ظاهرة للكل') +
      setAct('rcpt-toggle', 'إيصالات القراءة', rcptOn(m) ? 'شغّالة' : 'مقفولة') +
      setAct('geo-toggle', 'الموقع القريب', localStorage.getItem('souq_geo_off_' + m.id) === '1' ? 'مقفول' : 'شغّال') +
      setAct('hide-fing', 'أنا متابع مين', fingHidden(m) ? 'مخفية' : 'ظاهرة للكل') +
      setRow('#/close', 'الأصدقاء المقربين', ((m.cf || []).length || 0) + ' شخص') +
      setRow('#/reported', 'البلاغات اللي عملتها', ((DB.reports || []).filter(function (r) { return r.by === m.id; }).length || 0) + ' بلاغ') +
    '</div>' +
    '</div>';
}
function viewSettingsPerms() {
  const rows = [
    ['المايك', 'للرسايل الصوتية', 'mic'],
    ['الصور والفيديو', '', ''],
    ['الإشعارات', '', 'notif'],
    ['الكاميرا وجهات الاتصال والموقع', 'مش مستخدمة ومش مطلوبة.', '']
  ];
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a>' +
    '<h2 class="h2">الأذونات</h2>' +
    '<div class="card pad0">' + rows.map(r => '<div class="list-item"><div class="grow"><div class="ttl">' + r[0] + '</div><div class="sub">' + r[1] + '</div></div>' + (r[2] ? '<span class="mini" id="perm-' + r[2] + '">بيتطلب وقت الاستخدام</span>' : '') + '</div>').join('') + '</div>' +
    (window.SouqNative ? '<div class="perm-btns"><button class="btn btn-line btn-block" data-act="perm-ask">اطلب إذن المايك</button><button class="btn btn-primary btn-block" data-act="perm-settings">فتح إعدادات التطبيق</button></div>' : '') +
    '</div>';
}
const NOTIF_KINDS = [['msg', 'الدردشات', 'رسالة جديدة في الشات'], ['act', 'النشاط', 'متابعة، إعجاب، تعليق على بوستك'], ['sys', 'من الإدارة', 'مراجعة البوستات والتنبيهات المهمة']];
const NPREF = { on(k) { try { return localStorage.getItem('souq_n_' + k) !== '0'; } catch (e) { return true; } }, set(k, v) { try { localStorage.setItem('souq_n_' + k, v ? '1' : '0'); } catch (e) { } } };
/* نقطة الدخول الوحيدة للإشعارات: الجهاز بيعرضها محلياً، وسيرفر FCM هيبعت لنفس الدالة بنفس الشكل {ch,title,body,route} */
window.souqPush = function (p) {
  if (p && p.ch === 'call') { UI.callIn = { name: String(p.title || 'مكالمة'), chatId: String(p.route || '') }; RING.start('in'); render(); return true; }
  if (!p || !p.title || !NPREF.on(p.ch || 'act')) return false;
  if (!window.SouqNative) return false;
  try { SouqNative.notify(p.ch || 'act', String(p.title), String(p.body || ''), String(p.route || '#/notifications')); return true; } catch (e) { return false; }
};
function viewSettingsNotif() {
  const app = !!window.SouqNative;
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a>' +
    '<h2 class="h2">الإشعارات</h2>' +
    '<div class="card pad0"><div class="list-item"><div class="grow"><div class="ttl">إذن الإشعارات</div><div class="sub"></div></div><span class="mini" id="perm-notif">' + (app ? '…' : 'في التطبيق بس') + '</span></div></div>' +
    '<div class="set-h">الأنواع</div><div class="card pad0">' + NOTIF_KINDS.map(k => setAct('ntoggle-' + k[0], k[1], k[2] + ' · ' + (NPREF.on(k[0]) ? 'شغّال' : 'مقفول'))).join('') + '</div>' +
    (app ? '<div class="perm-btns"><button class="btn btn-line btn-block" data-act="notif-ask">اطلب إذن الإشعارات</button><button class="btn btn-line btn-block" data-act="notif-test">جرّب إشعار دلوقتي</button><button class="btn btn-primary btn-block" data-act="notif-settings">إعدادات إشعارات الموبايل</button></div>' : '') +
    '<div class="note" style="margin-top:12px">الإشعارات وإنت خارج التطبيق محتاجة سيرفر ولسه مش موصّل.</div></div>';
}
function refreshPerms() {
  const en = document.getElementById('perm-notif');
  if (en && window.SouqNative) { try { en.textContent = SouqNative.notifStatus() === 'granted' ? 'مسموح' : 'غير مفعّل'; } catch (e) { } }
  const el = document.getElementById('perm-mic');
  if (el && window.SouqNative) { try { el.textContent = SouqNative.micStatus() === 'granted' ? 'مسموح' : 'غير مفعّل'; } catch (e) { } return; }
  if (el && navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'microphone' }).then(r => { el.textContent = r.state === 'granted' ? 'مسموح' : r.state === 'denied' ? 'ممنوع' : 'بيتطلب وقت الاستخدام'; }).catch(() => { });
  }
}

function genderLabel(v) { return v === 'm' ? 'ذكر' : v === 'f' ? 'أنثى' : ''; }
function birthdayText(dob) {
  const t = String(dob || ''); const mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (!mm) return '';
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const d2 = +mm[3], m2 = +mm[2];
  if (d2 < 1 || d2 > 31 || m2 < 1 || m2 > 12) return '';
  return 'مولود ' + d2 + ' ' + months[m2 - 1];
}
function profileMeta(u) {
  const bits = [];
  const city = [u.city, u.country].filter(Boolean).join('، ');
  if (city) bits.push('<span class="pf-m">' + ICO.globe + '<span>' + esc(city) + '</span></span>');
  const b = u.dob ? birthdayText(u.dob) : '';
  if (b) bits.push('<span class="pf-m"><span>' + esc(b) + '</span></span>');
  const g = genderLabel(u.gender);
  if (g) bits.push('<span class="pf-m"><span>' + esc(g) + '</span></span>');
  if (u.showPhone && u.phone) bits.push('<a class="pf-m" dir="ltr" href="tel:+' + esc(u.phone) + '">' + esc('+' + u.phone) + '</a>');
  if (u.showEmail && u.email) bits.push('<a class="pf-m" dir="ltr" href="mailto:' + esc(u.email) + '">' + esc(u.email) + '</a>');
  return bits.length ? '<div class="pf-meta">' + bits.join('') + '</div>' : '';
}
function viewSettingsEdit() {
  const m = me();
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a>' +
    '<h2 class="h2">تعديل الملف الشخصي</h2>' +

    '<div class="card">' +
    '<div class="cv-ed"><div class="cv-prev">' + (m.banner ? '<img src="' + m.banner + '" alt="">' : '') + '</div><div class="cv-btns"><label class="btn btn-line btn-sm">' + ICO.photo + ' ' + (m.banner ? 'غيّر الغلاف' : 'ضيف صورة غلاف') + '<input type="file" id="bannerPhoto" accept="image/*" hidden></label>' + (m.banner ? '<button type="button" class="btn btn-ghost btn-sm" data-cv="rm">شيل الغلاف</button>' : '') + '</div></div>' +
    '<div class="set-photo">' + avatar(m, 'lg') +
      '<label class="btn btn-line btn-sm">' + ICO.photo + ' غيّر الصورة<input type="file" id="avatarPhoto" accept="image/*" hidden></label></div>' +
    '<form data-form="settings">' +
      '<div class="field"><label>' + (m.page ? 'اسم الصفحة / المتجر' : 'الاسم الحقيقي') + '</label><input name="name" required maxlength="40" value="' + esc(m.name) + '">' + (m.page ? '<span class="hint">نوع الحساب: صفحة / متجر</span>' : '') + '</div>' +
      '<div class="un-lim">غيّرته ' + (m.nameChanges || 0) + ' مرة · فاضل ' + Math.max(0, 5 - (m.nameChanges || 0)) + ' · التغيير الجاي بعد 15 يوم</div>' +
      '<div class="field"><label>اسم المستخدم (لينك البروفايل)</label><input name="username" dir="ltr" maxlength="20" value="' + esc(m.username || '') + '" placeholder="name.store"></div>' +
      
      '<div class="field"><label>رقم واتساب للتواصل (اختياري)</label><input name="wa" dir="ltr" inputmode="tel" maxlength="20" value="' + esc(m.waContact || '') + '" placeholder="2010xxxxxxxx"></div>' +
      '<div class="field"><label>نبذة</label><input name="bio" maxlength="90" value="' + esc(m.bio || '') + '"></div>' +
      '<div class="two"><div class="field"><label>تاريخ الميلاد</label><input type="date" name="dob" value="' + esc(m.dob || '') + '"></div>' +
      '<div class="field"><label>النوع</label><select name="gender"><option value=""' + (!m.gender ? ' selected' : '') + '>مش محدد</option><option value="m"' + (m.gender === 'm' ? ' selected' : '') + '>ذكر</option><option value="f"' + (m.gender === 'f' ? ' selected' : '') + '>أنثى</option></select></div></div>' +
      '<div class="two"><div class="field"><label>المدينة</label><input name="city" maxlength="30" value="' + esc(m.city || '') + '" placeholder="المنصورة"></div>' +
      '<div class="field"><label>البلد</label><input name="country" maxlength="30" value="' + esc(m.country || '') + '" placeholder="مصر"></div></div>' +
      '<div class="card" style="background:#0d131c;border:1px solid #1c2532;padding:10px 12px;margin:2px 0 12px">' +
        '<div class="list-item" style="padding:6px 0;border:0"><div class="grow"><div class="ttl">إظهار رقم الموبايل</div><div class="sub">' + (m.phone ? 'على البروفايل للكل' : 'مفيش رقم مسجّل') + '</div></div><label class="sw"><input type="checkbox" name="showPhone"' + (m.showPhone ? ' checked' : '') + (m.phone ? '' : ' disabled') + '><span></span></label></div>' +
        '<div class="list-item" style="padding:6px 0;border:0"><div class="grow"><div class="ttl">إظهار الإيميل</div><div class="sub">' + (m.email ? 'على البروفايل للكل' : 'مفيش إيميل مسجّل') + '</div></div><label class="sw"><input type="checkbox" name="showEmail"' + (m.showEmail ? ' checked' : '') + (m.email ? '' : ' disabled') + '><span></span></label></div>' +
        '<div class="sub" style="color:#7d8a9e;font-size:12px;padding:2px 0 4px">الافتراضي إنهم مخفيين — محدش يشوفهم غيرك.</div>' +
      '</div>' +
      catField(m) +
      linksFields(m) +
      '<div class="field"><label>الخدمات</label><textarea name="services" rows="3" maxlength="300" placeholder="بيع حسابات تيك توك\nتوثيق حسابات">' + esc(m.services || '') + '</textarea></div>' +
      '<div class="field"><label>كلمة سر جديدة (اختياري)</label><input name="pass" type="password" minlength="4" placeholder="سيبها فاضية لو مش عايز تغيّرها"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">حفظ التعديلات</button></form>' +
    '</div>' +
    '<div class="card pad0">' +
      '<div class="list-item"><div class="grow"><div class="ttl">استقبال الدردشات</div><div class="sub">' + (m.msgPolicy === 'direct' ? 'مباشرة من أي حد' : 'كطلبات أقبلها أو أرفضها') + '</div></div>' +
      '<button class="btn btn-line btn-sm" data-act="msgpolicy">تغيير</button></div>' +
      '<a class="list-item" href="#/guide"><div class="grow"><div class="ttl">إرشادات المجتمع</div><div class="sub">قواعد المحتوى</div></div><span class="mini">فتح</span></a><a class="list-item" href="#/middleman"><div class="grow"><div class="ttl">الوسيط</div></div><span class="mini">فتح</span></a><a class="list-item" href="#/blocked"><div class="grow"><div class="ttl">المحظورين والمكتومين</div><div class="sub">' + (DB.blocks || []).filter(x => x.by === m.id).length + ' محظور · ' + (DB.mutes || []).filter(x => x.by === m.id).length + ' مكتوم</div></div><span class="mini">فتح</span></a>' +
    '</div>' +
    '<div class="card pad0">' +
      '<div class="list-item ro"><div class="grow"><div class="ttl">' + (m.phone ? 'رقم الموبايل' : 'الإيميل') + '</div><div class="sub" dir="ltr">' + esc(m.phone ? '+' + m.phone : (m.email || '')) + '</div></div><span class="mini">ثابت</span></div>' +
      '<div class="list-item ro"><div class="grow"><div class="ttl">الدور</div><div class="sub">' + (m.owner ? 'إدارة السوق' : 'عضو') + '</div></div><span class="mini">مغلق</span></div>' +
      '<div class="list-item ro"><div class="grow"><div class="ttl">معرف الحساب</div><div class="sub" dir="ltr">' + esc(m.id) + '</div></div><span class="mini">ثابت</span></div>' +
    '</div>' +
    '</div>';
}

function settingsBlock(m) { return ''; }

/* ---------------- admin ---------------- */
function viewAbout() {
  const m = me();
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="' + (m ? '#/settings' : '#/auth') + '" class="backlink">' + ICO.back + ' رجوع</a>' +
    '<h2 class="h2">حول التطبيق</h2>' +
    '<div class="card" style="text-align:center;padding:22px 16px">' +
      '<span class="mark" style="width:64px;height:64px;border-radius:20px;display:inline-grid;place-items:center;background:var(--grad);color:#fff"><span style="width:32px;height:32px;display:block">' + logoMark() + '</span></span>' +
      '<div style="font-size:17px;font-weight:800;margin-top:12px">' + esc(APP.name) + '</div>' +
      '<div class="sub" style="margin-top:4px">سوق حسابات تيك توك</div>' +
      '<div class="muted-sm" style="margin-top:10px">النسخة ' + verLine() + '</div>' +
    '</div>' +
    '<div class="card pad0" style="margin-top:12px">' +
      setRow(wa(APP.supportPhone, 'أهلًا، محتاج مساعدة في تطبيق سوق الحسابات'), 'الدعم', 'على واتساب') +
      setRow('#/guide', 'إرشادات المجتمع', '') +
      setRow('#/middleman', 'الوسيط', '') +
    '</div>' +
    '<div class="credit-line">إدارة وتطوير أدهم حمدي</div>' +
    '</div>';
}
function viewReviewQueue() {
  const q = (DB.reviewQ || []);
  return '<div class="wrap" style="padding-top:16px"><a href="#/admin" class="backlink">' + ICO.back + ' لوحة الإدارة</a>' +
    '<h2 class="h2">بوستات مستنية المراجعة (' + q.length + ')</h2>' +
    (q.length ? q.map(r => '<div class="card" style="margin-bottom:10px">' +
      '<div style="font-size:14px;margin-bottom:6px">' + esc(r.title || r.body || 'بوست') + '</div>' +
      ((r.images || []).length ? '<div style="display:flex;gap:6px;overflow:auto;margin-bottom:8px">' + r.images.slice(0, 4).map(u => '<img src="' + u + '" alt="" style="width:92px;height:92px;object-fit:cover;border-radius:10px">').join('') + '</div>' : '') +
      '<div style="display:flex;gap:8px"><button class="btn btn-primary" style="flex:1" data-act="rev-ok" data-id="' + r.id + '">موافقة</button>' +
      '<button class="btn btn-line" style="flex:1" data-act="rev-no" data-id="' + r.id + '">رفض</button></div></div>').join('')
      : '<div class="card empty">مفيش حاجة مستنية.</div>') +
    '</div>';
}
function viewAdminVerify() {
  const res = UI.admRes;
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2" style="margin-top:10px">لوحة الإدارة</h2>' + adminChips() +
    '<div class="card"><div class="field"><label>دور على المستخدم (اسم أو يوزر أو رقم)</label>' +
    '<input id="admQ" type="text" autocomplete="off" value="' + esc(UI.admQ) + '" placeholder="اسم الحساب أو @اليوزر"></div>' +
    '<button class="btn btn-primary btn-block" type="button" data-act="adm-find">دور</button></div>' +
    (function () {
      const m2 = me(); if (!m2) return '';
      return '<div class="card admin-card"><div class="post-head">' + avatar(m2) +
        '<div class="grow"><div class="pname">' + esc(m2.name || '') + (m2.verified ? '<span class="tick">' + ICO.check + '</span>' : '') + '</div>' +
        '<div class="ptime">حسابك' + (m2.username ? ' · @' + esc(m2.username) : '') + '</div></div></div>' +
        '<button class="btn ' + (m2.verified ? 'btn-line' : 'btn-primary') + ' btn-block" style="margin-top:10px" data-act="adm-ver" data-id="' + m2.id + '" data-v="' + (m2.verified ? '0' : '1') + '">' + (m2.verified ? 'شيل التحقق من حسابي' : 'وثّق حسابي') + '</button></div>';
    })() +
    (res === null ? '' : (!res.length ? '<div class="card empty">مفيش نتايج.</div>' :
      res.map(u => '<div class="card admin-card"><a class="post-head" href="#/profile/' + u.id + '" style="color:inherit;text-decoration:none">' + avatar(u) +
        '<div class="grow"><div class="pname">' + esc(u.name || u.username || u.id) + (u.verified ? '<span class="tick">' + ICO.check + '</span>' : '') + (u.banned ? ' <span class="mini pending">محظور</span>' : '') + '</div>' +
        '<div class="ptime">' + esc((u.username ? '@' + u.username + ' · ' : '') + (u.phone || '')) + '</div></div></a>' +
        '<button class="btn ' + (u.verified ? 'btn-line' : 'btn-primary') + ' btn-sm" style="width:100%;margin-top:8px" data-act="adm-ver" data-id="' + u.id + '" data-v="' + (u.verified ? '0' : '1') + '">' + (u.verified ? 'شيل علامة التحقق' : 'تحقق من الحساب') + '</button></div>').join(''))) +
    '</div>';
}
function admUserActs(u) {
  if (!isAdmin() || !u || u.id === (me() || {}).id) return '';
  return '<div class="row2" style="gap:8px;margin-top:10px;flex-wrap:wrap">' +
    '<button class="btn btn-line btn-sm" data-act="adm-ver" data-id="' + u.id + '" data-v="' + (u.verified ? '0' : '1') + '">' + (u.verified ? 'شيل التوثيق' : 'توثيق') + '</button>' +
    '<button class="btn btn-line btn-sm" data-act="adm-ban" data-id="' + u.id + '" data-v="' + (u.banned ? '0' : '1') + '">' + (u.banned ? 'فك الحظر' : 'حظر') + '</button>' +
    ((me() && me().username === APP.ownerUsername) ? '<button class="btn btn-line btn-sm" data-act="adm-role" data-id="' + u.id + '" data-v="' + (u.isAdmin ? '0' : '1') + '">' + (u.isAdmin ? 'شيل الأدمن' : 'خليه أدمن') + '</button>' : '') +
    '<button class="btn btn-line btn-sm" data-act="adm-del-user" data-id="' + u.id + '">' + (UI.admDel === u.id ? 'اضغط تاني للتأكيد' : 'حذف') + '</button></div>';
}
function admNameLink(u, txt) { return '<a href="#/profile/' + u.id + '" style="color:inherit;text-decoration:none">' + txt + '</a>'; }
function viewAdminUsers() {
  const q = String(UI.admUQ || '').trim().toLowerCase();
  let list = (DB.users || []).slice().sort((a, b) => (b.id === (me() || {}).id) - (a.id === (me() || {}).id));
  if (q) list = list.filter(u => (u.name || '').toLowerCase().indexOf(q) >= 0 || (u.username || '').toLowerCase().indexOf(q) >= 0 || String(u.phone || '').indexOf(q) >= 0);
  list = list.slice(0, 60);
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2" style="margin-top:10px">تحكم البرنامج</h2>' + adminChips() +
    '<div class="card"><div class="field"><label>دوّر على مستخدم</label><input id="admUQ" type="text" autocomplete="off" value="' + esc(UI.admUQ || '') + '" placeholder="اسم أو يوزر أو رقم"></div>' +
    '<button class="btn btn-line btn-block" type="button" data-act="adm-usearch">دوّر</button></div>' +
    '<div class="card"><b>عدد المستخدمين: ' + (DB.users || []).length + '</b></div>' + (list.length ? list.map(u => '<div class="card admin-card"><a class="post-head" href="#/profile/' + u.id + '" style="color:inherit;text-decoration:none">' + avatar(u) +
      '<div class="grow"><div class="pname">' + esc(u.name || u.username || '') + (u.verified ? '<span class="tick">' + ICO.check + '</span>' : '') + (u.banned ? ' <span class="mini pending">محظور</span>' : '') + '</div>' +
      '<div class="ptime">' + (u.username ? '@' + esc(u.username) : '') + '</div></div></a>' +
      (u.id === (me() || {}).id ? '<div class="ptime" style="margin-top:8px">ده حسابك</div>' : admUserActs(u)) + '</div>').join('')
      : '<div class="card empty"><b>مفيش مستخدمين مطابقين للبحث</b></div>') + '</div>';
}
function viewAdminApp() {
  const on = (k, d) => flagOn(k, d);
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2" style="margin-top:10px">تحكم البرنامج</h2>' + adminChips() +
    '<div class="card pad0">' +
    '<button class="list-item opt-row' + (on('signup', true) ? ' on' : '') + '" data-act="adm-flag" data-k="signup"><div class="grow"><div class="ttl">فتح التسجيل الجديد</div><div class="sub">لو قفلته، محدش يقدر يعمل حساب جديد</div></div><span class="opt-dot"></span></button>' +
    '<button class="list-item opt-row' + (on('maint', false) ? ' on' : '') + '" data-act="adm-flag" data-k="maint"><div class="grow"><div class="ttl">وضع الصيانة</div><div class="sub">التطبيق يتقفل لكل المستخدمين غيرك</div></div><span class="opt-dot"></span></button>' +
    '</div>' +
    '<div class="card"><b>اسم التطبيق</b><div class="field"><input id="cfgName" type="text" maxlength="40" value="' + esc(APP.name) + '"></div>' +
    '<button class="btn btn-line btn-block" type="button" data-act="adm-cfg" data-k="app_name" data-src="cfgName">حفظ</button></div>' +
    '<div class="card"><b>الأقسام (كل قسم في سطر)</b><div class="field"><textarea id="cfgCats" rows="6">' + esc(CATS.join('\n')) + '</textarea></div>' +
    '<button class="btn btn-line btn-block" type="button" data-act="adm-cfg" data-k="categories" data-src="cfgCats">حفظ</button></div>' +
    '<div class="card"><b>بيانات المستخدمين</b><button class="btn btn-line btn-block" type="button" style="margin-top:8px" data-act="adm-export">عرض ونسخ قائمة المستخدمين</button>' + (UI.admExp ? (UI.admExp.err ? '<div class="note warn" style="margin-top:8px">' + esc(UI.admExp.err) + '</div>' : '<div class="note" style="margin-top:8px">العدد: ' + UI.admExp.rows.length + '</div><textarea rows="8" readonly style="width:100%;margin-top:8px">' + esc(UI.admExp.rows.map(x => (x.name || '') + ' @' + (x.username || '')).join('\n')) + '</textarea>') : '') + '</div>' +
    '<div class="card"><b>رسالة لكل المستخدمين</b><p class="sub">تظهر كإشعار لكل حساب في السوق.</p>' +
    '<div class="field"><input id="castTx" type="text" maxlength="140" placeholder="اكتب الرسالة"></div>' +
    '<button class="btn btn-primary btn-block" type="button" data-act="adm-cast">ابعت للكل</button></div>' +
    '<div class="card pad0">' +
    '<button class="list-item" data-act="atab" data-v="pending"><div class="grow"><div class="ttl">مراجعة البوستات</div><div class="sub">موافقة أو رفض</div></div></button>' +
    '<button class="list-item" data-act="atab" data-v="reports"><div class="grow"><div class="ttl">البلاغات</div><div class="sub">بلاغات المستخدمين</div></div></button>' +
    '<button class="list-item" data-act="atab" data-v="users"><div class="grow"><div class="ttl">المستخدمين</div><div class="sub">توثيق، حظر، حذف</div></div></button>' +
    '</div></div>';
}
function admStatSig() {
  const ps = DB.posts || [];
  return (DB.users || []).map(u => u.id + (u.verified ? 'v' : '') + (u.banned ? 'b' : '')).join(',') + '|' + ps.filter(p => p.status === 'approved').map(p => p.id + (p.flagged ? 'f' : '')).join(',') + '|' + (DB.reports || []).filter(r => r.status !== 'done').length;
}
function admStatLists() {
  const us = DB.users || [], ps = (DB.posts || []).filter(p => p.status === 'approved');
  return {
    users: ['المستخدمين', us, 'u'], verified: ['الموثقين', us.filter(u => u.verified), 'u'], banned: ['المحظورين', us.filter(u => u.banned), 'u'],
    posts: ['كل البوستات', ps, 'p'], market: ['بوستات السوق', ps.filter(p => p.zone !== 'social'), 'p'], social: ['منشورات سوشيال', ps.filter(p => p.zone === 'social'), 'p'],
    pending: ['مستنية مراجعة', ps.filter(p => p.flagged || p.rej === 'market_review'), 'p'], reports: ['بلاغات مفتوحة', (DB.reports || []).filter(r => r.status !== 'done'), 'r']
  };
}
function viewAdminStats() {
  const L = admStatLists(), k = UI.admStat;
  const head = '<div class="wrap" style="padding-top:16px"><a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a><h2 class="h2" style="margin-top:10px">تحكم البرنامج</h2>' + adminChips();
  if (k && L[k]) {
    const t = L[k], list = t[1];
    const item = x => {
      if (t[2] === 'u') return '<a class="list-item" href="#/profile/' + x.id + '">' + avatar(x) + '<div class="grow"><div class="ttl">' + esc(x.name || x.username || '') + (x.verified ? '<span class="tick">' + ICO.check + '</span>' : '') + (x.banned ? ' <span class="mini pending">محظور</span>' : '') + '</div><div class="sub">' + (x.username ? '@' + esc(x.username) : '') + '</div></div><span class="chev">' + ICO.chev + '</span></a>';
      if (t[2] === 'p') { const a = user(x.authorId) || {}; return '<a class="list-item" href="#/post/' + x.id + '"><div class="grow"><div class="ttl">' + esc((x.title || x.body || 'بوست').slice(0, 70)) + '</div><div class="sub">' + esc(a.name || '') + ' · ' + timeAgo(x.createdAt) + '</div></div><span class="chev">' + ICO.chev + '</span></a>'; }
      const tg = reportTarget(x); return '<a class="list-item" href="' + (tg.ok && tg.link ? tg.link : '#/admin') + '"><div class="grow"><div class="ttl">' + (tg.ok ? tg.label : 'محتوى محذوف') + '</div><div class="sub">' + esc(tg.ok ? (tg.text || '').slice(0, 70) : '') + ' · ' + timeAgo(x.at) + '</div></div><span class="chev">' + ICO.chev + '</span></a>';
    };
    return head + '<button class="btn btn-line btn-sm" data-act="admstat" data-v="" style="margin-bottom:10px">' + ICO.back + ' رجوع</button><h3 style="margin:6px 0 10px">' + t[0] + ' (' + list.length + ')</h3>' +
      (list.length ? '<div class="card pad0">' + list.map(item).join('') + '</div>' : '<div class="card empty"><b>مفيش ' + t[0] + ' دلوقتي</b></div>') + '</div>';
  }
  const row = (key, label) => '<button class="list-item" data-act="admstat" data-v="' + key + '" style="width:100%;text-align:start;padding:10px 14px"><div class="grow"><div class="ttl">' + label + '</div></div><b>' + L[key][1].length + '</b><span class="chev">' + ICO.chev + '</span></button>';
  return head + '<div class="card pad0">' + ['users', 'verified', 'banned', 'posts', 'market', 'social', 'pending', 'reports'].map(k => row(k, L[k][0])).join('') + '</div></div>';
}
function viewAdmin() {
  const m = me();
  if (!m) return gate('لوحة الإدارة', 'سجّل دخول الأول.');
  if (!isAdmin()) return gate('لوحة الإدارة', 'الصفحة دي لصاحب التطبيق بس. البوستات بتراجع من حساب الإدارة.');
  if (UI.adminTab === 'stats') return viewAdminStats();
  if (UI.adminTab === 'reports') return viewReports();
  if (UI.adminTab === 'verify') return viewAdminVerify();
  if (UI.adminTab === 'users') return viewAdminUsers();
  if (UI.adminTab === 'app') return viewAdminApp();
  const pending = DB.posts.filter(p => p.status === 'approved' && (p.flagged || p.rej === 'market_review')).sort((a, b) => a.createdAt - b.createdAt);
  const list = UI.adminTab === 'pending' ? pending : DB.posts.filter(p => p.status === 'approved').sort((a, b) => b.createdAt - a.createdAt);
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/profile" class="backlink">' + ICO.back + ' حسابي</a>' +
    '<h2 class="h2" style="margin-top:10px">تحكم البرنامج</h2>' +
    '<p class="sub">كل اللي هنا بيأثر على السوق كله ولكل المستخدمين.</p>' +
    adminChips() +
    (list.length ? list.map(p => {
      const u = user(p.authorId);
      return '<div class="card admin-card"><div class="post-head">' + admNameLink(u, avatar(u)) +
        '<div class="grow"><div class="pname">' + admNameLink(u, esc(u.name)) + '</div><div class="ptime">' + timeAgo(p.createdAt) + ' · ' + (TYPES[p.type] || TYPES.sell).label + '</div></div></div>' +
        (p.flagged ? '<div class="note warn" style="margin:8px 0">اتحجز تلقائيًا: فيه ألفاظ مخالفة محتملة</div>' : '') + '<h3 class="post-title">' + esc(p.title) + '</h3><p class="post-body">' + esc(p.body) + '</p>' +
        '<div class="meta">' + (p.platform ? '<span class="m">' + esc(p.platform) + '</span>' : '') + (p.price ? '<span class="m price">' + esc(p.price) + '</span>' : '') + '</div>' +
        (p.status === 'pending'
          ? '<div class="row2" style="gap:8px;margin-top:10px"><button class="btn btn-primary btn-sm" data-act="approve" data-id="' + p.id + '">' + ICO.check + ' موافقة</button>' +
            '<button class="btn btn-line btn-sm" data-act="reject" data-id="' + p.id + '">رفض</button></div>'
          : '<div class="row2" style="gap:8px;margin-top:10px"><button class="btn btn-line btn-sm" data-act="unpublish" data-id="' + p.id + '">إخفاء</button>' +
            '<a class="btn btn-line btn-sm" href="#/post/' + p.id + '">عرض</a>' +
            '<button class="btn btn-line btn-sm" data-act="adm-del-post" data-id="' + p.id + '">حذف</button></div>') +
        '</div>';
    }).join('') : '<div class="card empty"><div class="big">' + ICO.check + '</div><b>مفيش حاجة مستنية</b></div>') +
    '</div>';
}

/* ---------------- safety / middleman ---------------- */
const TOUR = [
  ['السوق', 'الصفحة الرئيسية: بوستات حسابات وخدمات. فلتر بالأقسام، دوّر، وكلّم صاحب البوست. كل بوست بيتراجع من الإدارة قبل النشر.'],
  ['سوشيال', 'منشورات وصور وفيديو وريلز. استخدم #هاشتاج، وحدد مين يشوف منشورك (الكل أو المتابعين).'],
  ['القصص', 'اضغط على "قصتك" وانشر نص أو صورة أو فيديو مع مزيكا. بتفضل ٢٤ ساعة.'],
  ['المحادثات', 'راسل أي حد بنص أو صوت أو ستيكر. الدردشات من الغرباء بتيجي كطلبات تقبلها أو ترفضها.'],
  ['حسابي', 'بروفايل بقصص مثبتة وشبكة منشورات ومحفوظات. من الإعدادات تتحكم في الخصوصية والبلوك والكتم.']
];
function permsAskSheet() {
  const m = me(); if (!m || !window.SouqNative || !UI.permsAsk || m.id !== UI.permsAsk) return '';
  const st = (f) => { try { return SouqNative[f]() === 'granted'; } catch (e) { return false; } };
  const row = (t, sub, act, ok) => '<div class="list-item"><div class="grow"><div class="ttl">' + t + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (ok ? '<span class="mini">مسموح</span>' : '<button class="btn btn-primary btn-sm" data-act="' + act + '">تفعيل</button>') + '</div>';
  return '<div class="sheet-backdrop" data-act="perms-done"></div><div class="tour" role="dialog" aria-label="الأذونات"><h3>الأذونات</h3>' +
    '<div class="card pad0" style="margin:10px 0 14px">' + row('الإشعارات', '', 'pa-notif', st('notifStatus')) + row('المايك', 'للرسايل الصوتية', 'pa-mic', st('micStatus')) + row('الموقع', '', 'pa-loc', st('locStatus')) + row('جهات الاتصال', '', 'pa-con', st('contactsStatus')) + '</div>' +
    '<div class="tour-btns"><button class="btn btn-ghost" data-act="perms-done">تخطي</button><button class="btn btn-primary" data-act="perms-done">تم</button></div></div>';
}
function maybePermsAsk() {
  try {
    const m = me(); if (!m || !window.SouqNative || UI.permsAsk) return;
    if (/^#\/auth|^#\/recover/.test(location.hash)) return;
    const k = 'souq_permask_' + m.id; if (localStorage.getItem(k)) return;
    UI.permsAsk = m.id; render._keepScroll = true; render();
  } catch (e) { }
}
setInterval(maybePermsAsk, 8000);
function tourSheet() {
  return '';
  if (UI.tour == null || !me()) return '';
  const i = UI.tour, t = TOUR[i], last = i === TOUR.length - 1;
  return '<div class="sheet-backdrop" data-act="tour-skip"></div><div class="tour" role="dialog" aria-label="جولة تعريفية">' +
    '<div class="tour-n">' + (i + 1) + ' / ' + TOUR.length + '</div><h3>' + t[0] + '</h3><p>' + t[1] + '</p>' +
    '<div class="tour-dots">' + TOUR.map((x, k) => '<i' + (k === i ? ' class="on"' : '') + '></i>').join('') + '</div>' +
    '<div class="tour-btns"><button class="btn btn-ghost" data-act="tour-skip">تخطي</button><button class="btn btn-primary" data-act="tour-next">' + (last ? 'يلا نبدأ' : 'التالي') + '</button></div></div>';
}
function viewGuide() {
  /* مفيش تفصيل للمخالفات في واجهة المستخدم — ده تنفيذ داخلي بس */
  const RULES = [];
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/settings" class="backlink">' + ICO.back + ' الإعدادات</a>' +
    '<h2 class="h2">إرشادات المجتمع</h2>' +
    RULES.map(r => '<div class="card tip"><div class="tip-ico">' + ICO.check + '</div><div><b>' + r[0] + '</b><p>' + r[1] + '</p></div></div>').join('') +
    '<div class="card tip"><div class="tip-ico">' + ICO.shield + '</div><div><b>الحظر</b><p>اللي بيكرر المخالفة بيتم حظره من المنصة. التواصل الوحيد مع الدعم: واتساب أدهم حمدي.</p>' +
      '<a class="btn btn-line btn-block" target="_blank" rel="noopener" href="' + wa(APP.ownerPhone, 'السلام عليكم، محتاج الدعم') + '" style="margin-top:8px">واتساب الدعم</a></div></div>' +
    '<div class="section"><div class="card pad0">' +
      '<a class="list-item" href="#/scams"><div class="grow"><div class="ttl">قائمة النصابين</div></div></a>' +
      '<a class="list-item" href="#/safety"><div class="grow"><div class="ttl">نصايح الأمان</div></div></a>' +
    '</div></div></div>';
}
function viewSafety() {
  return '<div class="wrap" style="padding-top:16px">' +
    '<div class="pill">' + ICO.shield + ' الأمان</div>' +
    '<h2 class="h2" style="margin-top:10px">نصايح الأمان</h2>' +
    SAFETY.map(x => '<div class="card tip"><div class="tip-ico">' + ICO.check + '</div><div><b>' + x[0] + '</b><p>' + x[1] + '</p></div></div>').join('') +
    '<div class="section"><div class="card mid-card">' +
    '<a class="btn btn-gold btn-block" href="#/middleman">اطلب وسيط</a>' +
    '<a class="btn btn-line btn-block" href="#/scams" style="margin-top:8px">قائمة النصابين</a>' +
    '</div></div>' +
    '<div class="card tip"><div class="tip-ico">' + ICO.shield + '</div><div><b>الحظر</b><p>اللي بيكرر المخالفة بيتم حظره من المنصة. التواصل الوحيد مع الدعم: واتساب أدهم حمدي.</p>' +
      '<a class="btn btn-line btn-block" target="_blank" rel="noopener" href="' + wa(APP.ownerPhone, 'السلام عليكم، محتاج الدعم') + '" style="margin-top:8px">واتساب الدعم</a></div></div>' +
    '</div>';
}
function viewMiddleman(postId) {
  const p = postId ? DB.posts.find(x => x.id === postId) : null;
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/safety" class="backlink">' + ICO.back + ' الأمان</a>' +
    '<h2 class="h2" style="margin-top:10px">طلب وسيط</h2>' +
    '<p class="sub">' + (p ? 'للصفقة: ' + esc(p.title) : '') + '</p>' +
    '<div class="card"><b>وسيط ' + APP.name + ' (اختياري)</b><p class="muted-sm">إدارة التطبيق تستلم المبلغ والحساب وتسلّمهم بعد تأكيد الطرفين.</p>' +
    '<a class="btn btn-gold btn-block" target="_blank" rel="noopener" href="' + wa(APP.ownerPhone, 'السلام عليكم، عايز وسيط من إدارة ' + APP.name + (p ? ' لصفقة: ' + p.title : '')) + '">اطلب وسيط من الإدارة</a></div>' +
    '<div class="card" style="margin-top:10px"><b>وسيط من برا التطبيق</b></div>' +
    '<a class="btn btn-ghost btn-block" target="_blank" rel="noopener" href="' + wa(APP.ownerPhone, 'السلام عليكم، عايز وسيط من السوق' + (p ? ' لصفقة: ' + p.title : '')) + '">اطلب ترشيح وسيط</a></div>' +
    '</div>';
}

/* ---------------- auth ---------------- */
function lastAccount() {
  try { const o = JSON.parse(localStorage.getItem('souq_last') || 'null'); return o && o.id ? o : null; } catch (e) { return null; }
}
function pendingRoute() {
  try { const r = localStorage.getItem('souq_pending_route'); if (r && /^#\/(post|u)\//.test(r)) { localStorage.removeItem('souq_pending_route'); return r; } } catch (e) { }
  return '#/feed';
}
function rememberLast(ident) {
  try {
    const u = DB.users.find(x => x.id === DB.session);
    localStorage.setItem('souq_last', JSON.stringify({ id: ident, name: (u && u.name) || '', username: (u && u.username) || '', at: Date.now() }));
  } catch (e) { }
}
function viewAuth(qs) {
  const login = qs.indexOf('new=1') < 0;
  const email = UI.authTab === 'email';
  const otpEmail = (APP.otp && UI.otp.ok && UI.otp.email) ? UI.otp.email : '';
  const idf = '<div class="al-row"><label>' + (email ? 'الإيميل' : 'رقم الموبايل') + '</label><input name="id" required dir="ltr" autocomplete="off" placeholder="' + (email ? 'you@mail.com' : '2010xxxxxxxx') + '" ' + (email ? 'type="email"' : 'inputmode="numeric"') + (otpEmail ? ' value="' + esc(otpEmail) + '" readonly' : '') + '></div>';
  const pw = function (extra) { return '<div class="al-row"><label>كلمة السر</label><div class="pw"><input name="pass" type="password" required ' + (extra || '') + ' autocomplete="off"><button type="button" class="pw-eye" data-sec="eye" aria-label="إظهار">' + ICO.eye + '</button></div></div>'; };
  const regForm = '<form class="al" data-form="register"><div class="al-card">' +
    '<div class="al-row"><label>الاسم الحقيقي</label><input name="name" required maxlength="40" placeholder="مثال: ادهم حمدي"></div>' + '<div class="al-row"><label>اسم المستخدم</label><input name="username" required dir="ltr" maxlength="20" autocomplete="off" autocapitalize="none" placeholder="@username" data-uncheck="1"></div>' + idf + pw('minlength="6"' + ((APP.otp && UI.otp.ok && UI.otp.pass) ? ' value="' + esc(UI.otp.pass) + '" readonly' : '')) +
    '<div class="al-row"><label>نوع نشاطك</label><select name="cat" required><option value="">اختار</option>' + CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div></div>' +
    '<label class="ack"><input type="checkbox" name="page"> <span>ده حساب صفحة / متجر (مش شخص)</span></label>' +
    '<button class="btn btn-primary btn-block" type="submit">اعمل حسابي</button>' +
    '<p class="al-note">هتاخد كود استرجاع بعد التسجيل، احتفظ بيه.</p></form>';
  return '<div class="dollars" aria-hidden="true">' + [0,1,2,3,4,5,6,7,8,9,10,11,12,13].map(function (i) { return '<span style="left:' + ((i * 37 + 6) % 94) + '%;font-size:' + (16 + (i * 7) % 26) + 'px;animation-duration:' + (11 + (i * 5) % 9) + 's;animation-delay:-' + ((i * 3.7) % 14).toFixed(1) + 's">' + (i % 4 === 3 ? '€' : '$') + '</span>'; }).join('') + '</div>' + '<div class="auth-wrap"><div class="auth-brand"><span class="mark">' + logoMark() + '</span><h1>' + APP.name + '</h1><p class="kaf">سوق حسابات تيك توك</p></div>' +
    '<div class="credit-line" style="margin-top:22px">إدارة وتطوير أدهم حمدي</div>' +
    (login && lastAccount() ? '' :
      '<div class="auth-seg"><a class="' + (login ? '' : 'on') + '" href="#/auth?new=1">حساب جديد</a><a class="' + (login ? 'on' : '') + '" href="#/auth?login=1">تسجيل دخول</a></div>' +
      '<div class="auth-seg sm"><button class="' + (!email ? 'on' : '') + '" data-act="authtab" data-v="phone">رقم الموبايل</button><button class="' + (email ? 'on' : '') + '" data-act="authtab" data-v="email">إيميل</button></div>') +
    (login
      ? (function () {
          const la = lastAccount();
          if (!la) return '<form class="al" data-form="login"><div class="al-card">' + idf + pw() + '</div><button class="btn btn-primary btn-block" type="submit">تسجيل دخول</button>' +
            '<a class="al-forgot" href="#/recover">نسيت كلمة السر؟</a></form>';
          return '<form class="al" data-form="login"><input type="hidden" name="id" value="' + esc(la.id) + '">' +
            '<div class="al-card"><div class="ql-acc">' + avatar({ id: la.id, name: la.name || la.id, username: la.username || '' }) +
            '<div class="grow"><div class="ttl">' + esc(la.name || la.id) + '</div>' +
            '<div class="sub">' + (la.username ? unHTML(la) : esc(la.id)) + '</div></div></div>' +
            '<div class="al-row" data-quick><label>كلمة السر</label><div class="pw"><input name="pass" type="password" autocomplete="off"><button type="button" class="pw-eye" data-sec="eye" aria-label="إظهار">' + ICO.eye + '</button></div></div></div>' +
            '<button class="btn btn-primary btn-block" type="submit">دخول</button>' +
            '<a class="al-forgot" href="#/recover">نسيت كلمة السر؟</a>' +
            '<a class="al-forgot" href="#/auth?new=1" style="opacity:.75">حساب جديد</a></form>';
        })()
      : (APP.otp && email && !UI.otp.ok
        ? '<div class="al-card"><div class="al-row"><label>الإيميل</label><input id="otpEmail" type="email" dir="ltr" autocomplete="off" placeholder="you@mail.com" value="' + esc(UI.otp.email) + '"></div>' +
          (UI.otp.step === 'code' ? '' : '<div class="al-row"><label>كلمة السر</label><input id="otpPass" type="password" minlength="6" autocomplete="off" value="' + esc(UI.otp.pass) + '"></div>') +
          (UI.otp.step === 'code'
            ? '<div class="al-row"><label>الكود اللي وصلك على الإيميل</label><input id="otpCode" dir="ltr" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000"></div>' +
              '<button class="btn btn-primary btn-block" type="button" data-act="otp-verify">تأكيد الكود</button>'
            : '<button class="btn btn-primary btn-block" type="button" data-act="otp-send">ابعتلي كود</button>') +
          '<p class="al-note" style="margin:12px 2px 2px">هنبعت كود 6 أرقام على إيميلك عشان نتأكد إنه إيميلك.</p></div>'
        : regForm)) +
    '</div>';
}

/* ---------------- actions ---------------- */
function startDM(otherId, postId) {
  const m = me();
  if (!m) { toast('سجّل دخول الأول'); nav('#/auth'); return; }
  if (otherId === m.id) { toast('ده بوستك انت'); return; }
  if (isBlockedPair(m.id, otherId)) { toast('لم يتم العثور على الحساب'); return; }
  let c = chatBetween(m.id, otherId);
  if (!c) {
    const o = user(otherId);
    c = { id: uid('c'), a: m.id, b: otherId, status: o.msgPolicy === 'direct' ? 'accepted' : 'request',
          createdAt: now(), postId: postId || null, messages: [] };
    DB.chats.push(c);
  }
  save(); nav('#/chat/' + c.id);
}


/* ---------------- أصوات الواجهة (مولّدة جوه التطبيق، هادية) ---------------- */
const SFX = {
  ctx: null,
  on() { return localStorage.getItem('souq_sound') !== '0'; },
  set(v) { localStorage.setItem('souq_sound', v ? '1' : '0'); },
  tone(freq, start, dur, vol, type) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + start;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  play(kind) { return; /* Adham 2:20 AM: no UI/button sounds */
    if (!this.on() || kind !== 'notify') return;
    try {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.ctx = new AC(); }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      if (kind === 'tap') this.tone(520, 0, 0.07, 0.035);
      else if (kind === 'like') { this.tone(587, 0, 0.12, 0.05); this.tone(880, 0.07, 0.16, 0.045); }
      else if (kind === 'send') { this.tone(440, 0, 0.09, 0.04); this.tone(660, 0.06, 0.14, 0.04); }
      else if (kind === 'notify') { this.tone(784, 0, 0.18, 0.045); this.tone(1047, 0.12, 0.26, 0.04); }
    } catch (e) { }
  }
};
const RING = {
  ctx: null, timer: null, audio: null,
  TONES: [
    ['classic', 'رنين كلاسيكي'],
    ['bell', 'جرس ناعم'],
    ['digital', 'نغمة رقمية'],
    ['calm', 'هادية']
  ],
  current() { return localStorage.getItem('souq_ring') || 'classic'; },
  set(v) { localStorage.setItem('souq_ring', v); },
  custom() { return localStorage.getItem('souq_ring_custom') || ''; },
  setCustom(d) { if (d) localStorage.setItem('souq_ring_custom', d); else localStorage.removeItem('souq_ring_custom'); },
  ringbackOn() { return localStorage.getItem('souq_ringback') !== '0'; },
  setRingback(v) { localStorage.setItem('souq_ringback', v ? '1' : '0'); },
  ac() { if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; this.ctx = new AC(); } if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  tone(freq, start, dur, vol, type) {
    const c = this.ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + start;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  },
  pattern(name) {
    if (name === 'bell') { this.tone(987, 0, 0.35, 0.07); this.tone(1318, 0.28, 0.5, 0.06); this.tone(987, 0.9, 0.35, 0.06); this.tone(1318, 1.18, 0.5, 0.055); return 3400; }
    if (name === 'digital') { this.tone(1174, 0, 0.16, 0.06, 'triangle'); this.tone(1174, 0.24, 0.16, 0.06, 'triangle'); this.tone(1568, 0.48, 0.3, 0.06, 'triangle'); return 2600; }
    if (name === 'calm') { this.tone(659, 0, 0.55, 0.05); this.tone(880, 0.5, 0.7, 0.045); return 4000; }
    if (name === 'ringback') { this.tone(425, 0, 1.1, 0.055); return 4200; }
    this.tone(440, 0, 1.2, 0.055); this.tone(480, 0, 1.2, 0.045); return 4000;
  },
  start(kind) {
    this.stop();
    if (kind === 'in' && this.current() === 'custom' && this.custom()) {
      try { const a = new Audio(this.custom()); a.loop = true; const pr = a.play(); if (pr) pr.catch(() => { }); this.audio = a; return; } catch (e) { }
    }
    const name = kind === 'out' ? 'ringback' : (this.current() === 'custom' ? 'classic' : this.current());
    const period = this.pattern(name) || 4000;
    this.timer = setInterval(() => this.pattern(name), period);
  },
  stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } if (this.audio) { try { this.audio.pause(); } catch (e) { } this.audio = null; } },
  preview(name) {
    this.stop();
    if (name === 'custom' && this.custom()) { try { const a = new Audio(this.custom()); const pr = a.play(); if (pr) pr.catch(() => { }); this.audio = a; setTimeout(() => this.stop(), 3500); return; } catch (e) { } }
    const period = this.pattern(name) || 3000;
    this.timer = setTimeout(() => this.stop(), Math.min(period, 3600));
  }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act],a.btn,.chip,button');
  if (!el || el.disabled || el.type === 'submit') return;
  const act = el.dataset ? el.dataset.act : '';
  if (act === 'like') SFX.play('like');
  else if (/send|post-submit/.test(act || '')) SFX.play('send');
  else SFX.play('tap');
}, true);
document.addEventListener('change', e => {
  const t = e.target;
  if (t && t.id === 'ringFile' && t.files && t.files[0]) {
    const f = t.files[0];
    if (f.size > 2 * 1024 * 1024) { toast('الملف أكبر من 2 ميجا'); t.value = ''; return; }
    const rd = new FileReader();
    rd.onload = () => { RING.setCustom(String(rd.result || '')); RING.set('custom'); RING.preview('custom'); toast('اتحفظت'); render._keepScroll = true; render(); };
    rd.readAsDataURL(f);
    return;
  }
  if (t && t.matches && t.matches('.ct-slot select')) { const inp = t.parentNode.querySelector('input'); if (inp && CT[t.value]) inp.placeholder = CT[t.value][2]; } });

/* ---- message hearts: long-press or double-tap a bubble ---- */
function toggleMsgHeart(cid, mid) {
  const m = me(); if (!m || !cid || !mid) return;
  const c = DB.chats.find(x => x.id === cid); const msg = c && c.messages.find(x => String(x.id) === String(mid));
  if (!msg || msg.removed) return;
  msg.hearts = msg.hearts || [];
  const ix = msg.hearts.indexOf(m.id);
  if (ix >= 0) msg.hearts.splice(ix, 1); else msg.hearts.push(m.id);
  save(); render._keepScroll = true; render();
}
let mhT = null, mhSX = 0, mhSY = 0;
document.addEventListener('pointerdown', function (e) {
  const bub = e.target.closest && e.target.closest('.bubble[data-mid]');
  if (!bub || (e.target.closest && e.target.closest('button, a, input, form'))) return;
  const th = bub.closest('[data-cid]'); if (!th) return;
  mhSX = e.clientX; mhSY = e.clientY;
  const cid = th.getAttribute('data-cid'), mid = bub.getAttribute('data-mid');
  mhT = setTimeout(function () { mhT = null; toggleMsgHeart(cid, mid); }, 400);
});
document.addEventListener('pointermove', function (e) { if (mhT && (Math.abs(e.clientX - mhSX) > 10 || Math.abs(e.clientY - mhSY) > 10)) { clearTimeout(mhT); mhT = null; } });
document.addEventListener('pointerup', function () { if (mhT) { clearTimeout(mhT); mhT = null; } });
document.addEventListener('pointercancel', function () { if (mhT) { clearTimeout(mhT); mhT = null; } });
document.addEventListener('dblclick', function (e) {
  const bub = e.target.closest && e.target.closest('.bubble[data-mid]');
  if (!bub || (e.target.closest && e.target.closest('button, a'))) return;
  const th = bub.closest('[data-cid]'); if (!th) return;
  toggleMsgHeart(th.getAttribute('data-cid'), bub.getAttribute('data-mid'));
});

var _lpT = 0, _lpFire = false;
document.addEventListener('pointerdown', function (e) {
  const c = e.target.closest && e.target.closest('.st-card[data-act="story-mine"]');
  if (!c || (e.target.closest && e.target.closest('[data-act="story-new"]'))) return;
  clearTimeout(_lpT);
  _lpT = setTimeout(function () {
    _lpFire = true;
    UI.stMenu = 1; render._keepScroll = true; render();
  }, 480);
}, true);
document.addEventListener('pointerdown', function (e) {
  const c = e.target.closest && e.target.closest('.p-hl .hl[data-own]');
  if (!c) return;
  clearTimeout(_lpT);
  _lpT = setTimeout(function () {
    _lpFire = true;
    UI.hlMenu = c.dataset.id; render._keepScroll = true; render();
  }, 480);
}, true);
['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
  document.addEventListener(ev, function () { clearTimeout(_lpT); }, true);
});
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  const m = me();
  /* أي أكشن إدارة: صاحب التطبيق بس (is_admin من السيرفر) */
  if (act.indexOf('adm-') === 0 && !isAdmin()) return;

  if (act === 'tab') { UI.tab = el.dataset.v; render(); return; }
  if (act === 'igtier') { UI.igTier = el.dataset.v; render(); return; }
  if (act === 'adm-find') {
    const q = ((document.getElementById('admQ') || {}).value || '').trim();
    if (q.length < 2) { toast('اكتب حرفين على الأقل'); return; }
    if (typeof SYNC === 'undefined' || !SYNC.adminFindUser) { toast('مش متاح دلوقتي'); return; }
    UI.admQ = q; UI.admBusy = true; render();
    SYNC.adminFindUser(q).then(function (r) {
      UI.admBusy = false;
      if (!r.ok) { UI.admRes = null; render(); toast('البحث مش متاح دلوقتي'); return; }
      UI.admRes = r.users; render();
    });
    return;
  }
  if (act === 'go-admin') { UI.adminTab = 'app'; nav('#/admin'); return; }
  if (act === 'adm-usearch') { const el2 = document.getElementById('admUQ'); UI.admUQ = el2 ? el2.value : ''; render(); return; }
  if (act === 'adm-ban') {
    const uid2 = el.dataset.id, v = el.dataset.v === '1';
    if (!SYNC.adminBan) { toast('مش متاح دلوقتي'); return; }
    SYNC.adminBan(uid2, v).then(function (r) {
      if (!r.ok) { toast('مش قادر أغير الحظر'); return; }
      const u2 = user(uid2); if (u2) { u2.banned = v; save(); }
      render(); toast(v ? 'اتحظر' : 'اتفك الحظر');
    });
    return;
  }
  if (act === 'adm-role') {
    const me2 = me(); if (!me2 || me2.username !== APP.ownerUsername) return;
    const on = el.dataset.v === '1';
    SYNC.adminSetAdmin(id, on).then(function (r) {
      if (!r.ok) { toast('مش قادر أغيّر الصلاحية'); return; }
      const u2 = DB.users.find(x => x.id === id); if (u2) u2.isAdmin = !!r.is_admin; save(); render._keepScroll = true; render();
    });
    return;
  }
  if (act === 'adm-cfg') {
    if (!isAdmin()) return;
    const src = document.getElementById(el.dataset.src); if (!src) return;
    const k = el.dataset.k, v = src.value;
    SYNC.adminSetConfig(k, v).then(function (r) {
      if (!r.ok) { toast('مش قادر أحفظ'); return; }
      DB.cfg = DB.cfg || {}; DB.cfg[k] = v; applyCfg(); save(); render._keepScroll = true; render();
    });
    return;
  }
  if (act === 'adm-export') {
    if (!isAdmin()) return;
    toast('بجيب القائمة…');
    SYNC.adminExport().then(function (r) {
      if (!r.ok || !Array.isArray(r.rows)) { UI.admExp = { err: 'مقدرتش أجيب القائمة من السيرفر' + (r.error ? ' (' + r.error + ')' : '') + '. جرّب تاني.' }; }
      else if (!r.rows.length) { UI.admExp = { err: 'السيرفر رجّع قائمة فاضية.' }; }
      else {
        UI.admExp = { rows: r.rows };
        const cols = ['id', 'username', 'name', 'created_at', 'banned', 'verified'];
        const csv = [cols.join(',')].concat(r.rows.map(x => cols.map(c => '"' + String(x[c] == null ? '' : x[c]).replace(/"/g, '""') + '"').join(','))).join('\n');
        try { copyText(csv); } catch (e) { }
      }
      render._keepScroll = true; render();
    });
    return;
  }
  if (act === 'adm-del-post' || act === 'adm-del-comment') {
    if (!isAdmin()) return;
    const isP = act === 'adm-del-post', fn = isP ? SYNC.adminDeletePost : SYNC.adminDeleteComment;
    if (!fn) { toast('مش متاح دلوقتي'); return; }
    if (UI.admDel !== id) { UI.admDel = id; toast('دوس تاني عشان تأكد الحذف'); return; }
    UI.admDel = null;
    fn(id).then(function (r) {
      if (!r.ok) { toast('مش قادر أحذف'); return; }
      if (isP) DB.posts = DB.posts.filter(x => x.id !== id); else DB.comments = DB.comments.filter(x => x.id !== id && x.parentId !== id);
      save(); render._keepScroll = true; render();
    });
    return;
  }
  if (act === 'adm-del-user') {
    const uid2 = el.dataset.id;
    if (!SYNC.adminDeleteUser) { toast('مش متاح دلوقتي'); return; }
    if (!UI.admDel || UI.admDel !== uid2) { UI.admDel = uid2; toast('دوس تاني عشان تأكد الحذف'); return; }
    UI.admDel = null;
    SYNC.adminDeleteUser(uid2).then(function (r) {
      if (!r.ok) { toast('مش قادر أحذف الحساب'); return; }
      DB.users = DB.users.filter(x => x.id !== uid2); save(); if (/^#\/profile\//.test(location.hash)) nav('#/admin'); else render(); toast('اتحذف الحساب');
    });
    return;
  }
  if (act === 'adm-flag') {
    const k = el.dataset.k;
    DB.appFlags = DB.appFlags || {};
    const cur = flagOn(k, k === 'signup');
    DB.appFlags[k] = !cur; save(); render();
    if (SYNC.adminSetFlag) SYNC.adminSetFlag(k, !cur).then(function (r) { if (!r.ok) toast('الإعداد ماحفظش على السيرفر'); });
    return;
  }
  if (act === 'adm-cast') {
    const tx = ((document.getElementById('castTx') || {}).value || '').trim();
    if (!tx) { toast('اكتب الرسالة الأول'); return; }
    if (!SYNC.adminBroadcast) { toast('مش متاح دلوقتي'); return; }
    SYNC.adminBroadcast(tx).then(function (r) { toast(r.ok ? 'اتبعتت لكل المستخدمين' : 'مش قادر أبعت دلوقتي'); });
    return;
  }
  if (act === 'adm-ver') {
    const uid2 = el.dataset.id, v = el.dataset.v === '1';
    if (typeof SYNC === 'undefined' || !SYNC.adminSetVerified) { toast('مش متاح دلوقتي'); return; }
    SYNC.adminSetVerified(uid2, v).then(function (r) {
      if (!r.ok) { toast('مش قادر أغيّر التحقق: ' + (r.error || 'خطأ من السيرفر')); return; }
      (UI.admRes || []).forEach(function (x) { if (x.id === uid2) x.verified = v; });
      const mm = me(); if (mm && mm.id === uid2) { mm.verified = v; save(); }
      render();
      /* نقرأ الحالة من السيرفر بعد التغيير: لو الصف مرجعش القيمة اللي طلبناها، نقول للمستخدم بصراحة */
      if (SYNC.pull) SYNC.pull(true).then(function () {
        const now2 = (DB.users.find(function (x) { return x.id === uid2; }) || {}).verified;
        if (!!now2 !== !!v) toast('السيرفر مرجّعش التغيير — جرّب تاني');
        try { render._keepScroll = true; render(); } catch (e) { }
      });
    });
    return;
  }
  if (act === 'admstat') { UI.admStat = el.dataset.v || ''; render(); return; }
  if (act === 'atab') { UI.adminTab = el.dataset.v; UI.admStat = ''; render(); return; }
  if (act === 'ctype') { UI.composeType = el.dataset.v; const fm = el.closest('form'); if (fm) { fm.querySelector('input[name=type]').value = el.dataset.v; fm.querySelectorAll('.tchip').forEach(function (c) { c.classList.toggle('on', c === el); }); } else render(); return; }
  if (act === 'czone') { UI.composeZone = el.dataset.v; render(); return; }
  if (act === 'go-social-compose') { UI.editPost = null; UI.composeMedia = []; UI.composeZone = 'social'; nav('#/compose'); return; }
  if (act === 'ptab') { UI.profileTab = el.dataset.v; render._keepScroll = true; render(); return; }
  if (act === 'rc-send') {
    const em = ((document.getElementById('rcEmail') || {}).value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('اكتب إيميل مظبوط'); return; }
    if (typeof SYNC === 'undefined' || !SYNC.sendEmailCode) { toast('مش متاح دلوقتي'); return; }
    UI.otp.email = em;
    SYNC.sendEmailCode(em, 'reset').then(function (r) {
      if (!r.ok) { toast('الإرسال مش شغّال دلوقتي'); return; }
      UI.otp.step = 'code'; render(); toast('بعتنالك كود على الإيميل');
    });
    return;
  }
  if (act === 'rc-do') {
    const cd = ((document.getElementById('rcCode') || {}).value || '').trim();
    const np = ((document.getElementById('rcPass') || {}).value || '');
    if (!/^\d{4,6}$/.test(cd)) { toast('الكود 6 أرقام'); return; }
    if (np.length < 8) { toast('كلمة السر 8 حروف على الأقل'); return; }
    if (typeof SYNC === 'undefined' || !SYNC.resetPasswordWithCode) { toast('مش متاح دلوقتي'); return; }
    SYNC.resetPasswordWithCode(UI.otp.email, cd, np).then(function (r) {
      if (!r.ok) { toast(r.error === 'code' ? 'الكود غلط أو انتهى' : 'مش قادر أغيّر كلمة السر دلوقتي'); return; }
      UI.otp.step = ''; toast('اتغيّرت كلمة السر — ادخل بيها'); nav('#/auth?login=1');
    });
    return;
  }
  if (act === 'otp-send') {
    const em = ((document.getElementById('otpEmail') || {}).value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('اكتب إيميل مظبوط'); return; }
    const ps = ((document.getElementById('otpPass') || {}).value || '');
    if (ps.length < 6) { toast('كلمة السر 6 حروف على الأقل'); return; }
    if (typeof SYNC === 'undefined' || !SYNC.sendEmailCode) { toast('مش متاح دلوقتي'); return; }
    UI.otp.email = em; UI.otp.pass = ps; UI.otp.busy = true; render();
    SYNC.sendEmailCode(em, 'signup', ps).then(function (r) {
      UI.otp.busy = false;
      if (!r.ok) { toast('الإرسال مش شغّال دلوقتي'); render(); return; }
      UI.otp.step = 'code'; render(); toast('بعتنالك كود على الإيميل');
    });
    return;
  }
  if (act === 'otp-verify') {
    const cd = ((document.getElementById('otpCode') || {}).value || '').trim();
    if (!/^\d{4,6}$/.test(cd)) { toast('الكود 6 أرقام'); return; }
    if (typeof SYNC === 'undefined' || !SYNC.verifyEmailCode) { toast('مش متاح دلوقتي'); return; }
    SYNC.verifyEmailCode(UI.otp.email, cd, 'signup').then(function (r) {
      if (!r.ok) { toast('الكود غلط أو انتهى'); return; }
      UI.otp.ok = true; UI.otp.step = ''; render(); toast('الإيميل اتأكد ✅ كمّل بياناتك');
    });
    return;
  }
  if (act === 'authtab') { UI.authTab = el.dataset.v; render(); return; }

  if (act === 'like') {
    if (!m) { toast('سجّل دخول عشان تتفاعل'); nav('#/auth'); return; }
    const ex = DB.likes.findIndex(l => l.postId === id && l.userId === m.id);
    if (ex >= 0) DB.likes.splice(ex, 1);
    else {
      DB.likes.push({ postId: id, userId: m.id, r: 'love' });
      const lp = DB.posts.find(x => x.id === id);
      if (lp) notify(lp.authorId, 'like', id);
    }
    save(); render._keepScroll = true; render(); return;
  }

  if (act === 'save-post') {
    if (!m) { toast('سجّل دخول عشان تحفظ'); nav('#/auth'); return; }
    DB.saves = DB.saves || [];
    const si = DB.saves.findIndex(s => s.postId === id && s.userId === m.id);
    if (si >= 0) { DB.saves.splice(si, 1); toast('اتشالت من المحفوظات'); }
    else { DB.saves.push({ postId: id, userId: m.id, at: now() }); toast('اتحفظت ✅ هتلاقيها في المحفوظات'); }
    UI.menuFor = null; save(); render._keepScroll = true; render(); return;
  }

  if (act === 'notif-go') {
    const n = (DB.notifs || []).find(x => x.id === id);
    if (!n) return;
    n.read = true; save();
    if (n.kind === 'follow') nav('#/profile/' + n.from);
    else if (n.kind === 'chat-accept') nav('#/chats');
    else if (n.postId) nav('#/post/' + n.postId);
    return;
  }

  if (act === 'socialtab') { UI.socialTab = el.dataset.v; render(); return; }

  if (act === 'reel-toggle') {
    const sec = el.closest('.reel'); const v = sec && sec.querySelector('video');
    if (v) { if (v.paused) v.play().catch(() => { }); else v.pause(); }
    return;
  }
  if (act === 'reel-mute') {
    const vids = document.querySelectorAll('#reels video');
    const anyAudible = Array.from(vids).some(v => !v.muted);
    vids.forEach(v => { v.muted = anyAudible; });
    document.querySelectorAll('.reel-mute').forEach(b => { b.innerHTML = anyAudible ? ICO.volOff : ICO.volOn; });
    return;
  }

  if (act === 'freq-send') {
    if (!m) { toast('سجّل دخول عشان تبعت طلب'); nav('#/auth'); return; }
    if (id === m.id) return;
    const tu = user(id);
    if (tu && tu.friendReqOn === false) { toast('طلبات الصداقة مقفولة عند ' + (tu.name || '')); return; }
    const ex = freqBetween(m.id, id);
    if (ex && ex.st === 'accepted') { toast('انتم أصحاب بالفعل'); return; }
    if (ex && ex.st === 'pending') { toast('الطلب لسه مفتوح'); return; }
    const rq = { id: uid('r'), from: m.id, to: id, st: 'pending', at: now() };
    freqsAll().push(rq); save();
    if (typeof SYNC !== 'undefined' && SYNC.friendSend && SYNC.active()) {
      SYNC.friendSend(rq).then(function (res) { if (!res || !res.ok) toast('الطلب محفظش على السيرفر — جرّب تاني'); });
    }
    notify(id, 'freq');
    toast('اتبعت طلب الصداقة');
    render._keepScroll = true; render(); return;
  }
  if (act === 'freq-ok' || act === 'freq-no') {
    if (!m) return;
    const rq = freqsAll().find(function (r) { return r.id === id; });
    if (!rq) return;
    rq.st = act === 'freq-ok' ? 'accepted' : 'declined';
    if (rq.st === 'accepted') {
      DB.follows = DB.follows || [];
      [[rq.from, rq.to], [rq.to, rq.from]].forEach(function (pr) {
        if (!DB.follows.some(function (f) { return f.followerId === pr[0] && f.userId === pr[1]; })) DB.follows.push({ userId: pr[1], followerId: pr[0] });
      });
      notify(rq.from, 'freq-ok');
    }
    save();
    if (typeof SYNC !== 'undefined' && SYNC.friendResolve && SYNC.active()) {
      SYNC.friendResolve(rq).then(function (res) { if (!res || !res.ok) toast('ماحفظش على السيرفر — جرّب تاني'); });
    }
    toast(rq.st === 'accepted' ? 'بقيتوا أصحاب' : 'اترفض الطلب');
    render._keepScroll = true; render(); return;
  }
  if (act === 'follow') {
    if (!m) { toast('سجّل دخول عشان تتابع'); nav('#/auth'); return; }
    { const tu = user(id); const already = (DB.follows || []).some(f => f.userId === id && f.followerId === m.id); if (tu && tu.followOn === false && !already) { toast('المتابعة مقفولة عند ' + (tu.name || '')); return; } }
    DB.follows = DB.follows || [];
    const fi = DB.follows.findIndex(f => f.userId === id && f.followerId === m.id);
    if (fi >= 0) DB.follows.splice(fi, 1); else { DB.follows.push({ userId: id, followerId: m.id }); notify(id, 'follow'); }
    save(); render._keepScroll = true; render(); return;
  }

  if (act === 'dots') { UI.menuFor = UI.menuFor === id ? null : id; render._keepScroll = true; render(); return; }

  if (act === 'delphoto') { UI.composeMedia.splice(+el.dataset.i, 1); paintPreviews(); return; }

  if (act === 'comments') { countView(DB.posts.find(x => x.id === id)); UI.sheetFor = id; render._keepScroll = true; render(); return; }
  if (act === 'pview') { countView(DB.posts.find(x => x.id === id)); nav('#/post/' + id); return; }

  if (act === 'lb') { const lbI = +el.dataset.i || 0; setTimeout(() => { if (Date.now() - (UI._dtAt || 0) < 700) return; UI.lb = { pid: id, i: lbI }; render._keepScroll = true; render(); }, 320); return; }
  if (act === 'lb-close') { UI.lb = null; render._keepScroll = true; render(); return; }
  if (act === 'lb-next' || act === 'lb-prev') { const lp = DB.posts.find(x => x.id === (UI.lb || {}).pid); const n = lp ? (lp.media || []).filter(x => !isVidRef(x)).length : 0; if (n) { UI.lb.i = (UI.lb.i + (act === 'lb-next' ? 1 : n - 1)) % n; render._keepScroll = true; render(); } return; }
  if (act === 'ctoggle') { UI.repOpen = UI.repOpen || {}; UI.repOpen[id] = !UI.repOpen[id]; render._keepScroll = true; render(); return; }
  if (act === 'cemoji') { const inp = document.querySelector('.comment-form input[name=body]'); if (inp) { inp.value += el.dataset.e; inp.focus(); } return; }
  if (act === 'close-sheet') { UI.sheetFor = null; UI.replyTo = null; render._keepScroll = true; render(); return; }

  if (act === 'clike') {
    if (!m) { toast('سجّل دخول عشان تتفاعل'); nav('#/auth'); return; }
    const cm2 = DB.comments.find(x => x.id === id);
    if (cm2) {
      cm2.likes = cm2.likes || [];
      const li = cm2.likes.indexOf(m.id);
      if (li >= 0) cm2.likes.splice(li, 1); else { cm2.likes.push(m.id); notify(cm2.userId, 'clike', cm2.postId); }
      save(); render._keepScroll = true; render();
    }
    return;
  }

  if (act === 'creply') {
    if (!m) { toast('سجّل دخول عشان ترد'); nav('#/auth'); return; }
    UI.replyTo = id; render._keepScroll = true; render();
    setTimeout(() => { const inp = document.querySelector('.sheet .cpill input') || document.querySelector('.comment-form .cpill input'); if (inp) inp.focus(); }, 60);
    return;
  }

  if (act === 'creply-cancel') { UI.replyTo = null; render._keepScroll = true; render(); return; }

  if (act === 'share') {
    if (!m) {
      const p0 = DB.posts.find(x => x.id === id);
      if (p0) nativeShare(p0);
      return;
    }
    UI.shareFor = id; UI.shareQ = ''; render._keepScroll = true; render(); return;
  }

  if (act === 'share-close') { UI.shareFor = null; render._keepScroll = true; render(); return; }

  if (act === 'share-send') {
    if (!m) return;
    const c2 = DB.chats.find(x => x.id === el.dataset.chat);
    const pid = el.dataset.post;
    if (c2 && pid) {
      c2.messages.push({ id: uid('m'), from: m.id, postId: pid, at: now() });
      save(); UI.shareFor = null; toast('اتبعت البوست ✅'); render._keepScroll = true; render();
    }
    return;
  }

  if (act === 'share-ext') {
    const p = DB.posts.find(x => x.id === id);
    if (p) nativeShare(p);
    return;
  }

  if (act === 'copy-profile') {
    const u2 = user(id);
    const ln = shareLinkFor('profile', u2.username || u2.id) || (location.origin + location.pathname + '#/u/' + (u2.username || u2.id));
    try { await navigator.clipboard.writeText(ln); toast('اتنسخ لينك البروفايل ✅'); } catch (err) { toast(ln); }
    return;
  }

  if (act === 'rate-open') { if (!m) { toast('سجّل دخول الأول.'); return; } UI.rateFor = id; UI.rateStars = 0; render._keepScroll = true; render(); return; }
  if (act === 'rate-close') { UI.rateFor = null; render._keepScroll = true; render(); return; }
  if (act === 'rate-star') { UI.rateStars = parseInt(el.dataset.v, 10) || 0; render._keepScroll = true; render(); return; }
  if (act === 'copy-reviews') {
    const u2 = user(id);
    const ln = location.origin + location.pathname + '#/reviews/' + u2.id;
    try { await navigator.clipboard.writeText(ln); toast('اتنسخ اللينك ✅'); } catch (err) { toast(ln); }
    return;
  }
  if (act === 'rev-heart') {
    if (!m) { toast('سجّل دخول الأول.'); return; }
    const rr = DB.ratings.find(x => x.id === id); if (!rr) return;
    rr.hearts = rr.hearts || [];
    const hi = rr.hearts.indexOf(m.id);
    if (hi >= 0) rr.hearts.splice(hi, 1); else rr.hearts.push(m.id);
    save(); render._keepScroll = true; render(); return;
  }

  if (act === 'stickers') { UI.stickerTray = !UI.stickerTray; render._keepScroll = true; render(); return; }
  if (act === 'life-grant') {
    const m0 = me(); if (!m0 || !m0.owner) return;
    const u0 = user(id); if (!u0) return;
    u0.lifeGuarantee = !u0.lifeGuarantee; save();
    toast(u0.lifeGuarantee ? 'اتفعّل ضمان مدى الحياة للحساب' : 'اتلغى ضمان مدى الحياة');
    render._keepScroll = true; render(); return;
  }
  if (act === 'grp-bio-save') {
    const g6 = groupById(id), mu = me(); if (!g6 || !mu) return;
    const v = ((document.getElementById('grpBio') || {}).value || '').trim().slice(0, 80);
    g6.bios = g6.bios || {};
    if (v) g6.bios[mu.id] = v; else delete g6.bios[mu.id];
    save(); toast(v ? 'اتحفظت النبذة' : 'اتشالت النبذة'); render._keepScroll = true; render(); return;
  }
  if (act === 'grp-photo') {
    const g5 = groupById(id); if (!g5 || !isGrpAdmin(g5, me().id)) return;
    const inp2 = document.createElement('input'); inp2.type = 'file'; inp2.accept = 'image/*';
    inp2.onchange = function () { const f = inp2.files && inp2.files[0]; if (!f) return; cropImage(f, 320, 'circle').then(url => { g5.photo = url; save(); toast('اتغيّرت صورة الجروب'); render._keepScroll = true; render(); }).catch(() => toast('الصورة مااتخزنتش')); };
    inp2.click(); return;
  }
  if (act === 'msg-x') { UI.msgMenu = null; render._keepScroll = true; render(); return; }
  if (act === 'msg-del-me' || act === 'msg-del-all' || act === 'stk-save') {
    const pr = String(id).split('|'), mu = me();
    const box = pr[0] === 'grp' ? groupById(pr[1]) : DB.chats.find(x => x.id === pr[1]);
    const msg = box && (box.messages || []).find(x => String(x.id) === String(pr[2]));
    if (!msg || !mu) { UI.msgMenu = null; render(); return; }
    if (act === 'msg-del-me') { msg.hide = msg.hide || []; if (msg.hide.indexOf(mu.id) < 0) msg.hide.push(mu.id); }
    else if (act === 'msg-del-all') { if (msg.from === mu.id) { msg.gone = true; msg.body = ''; delete msg.audio; delete msg.sticker; delete msg.img; delete msg.vid; if (pr[0] === 'grp' && box.pinned === msg.id) box.pinned = null; } }
    else if (act === 'stk-save') { if (msg.sticker) { mu.stickers = mu.stickers || []; mu.stickers.unshift(msg.sticker); if (mu.stickers.length > 24) mu.stickers.length = 24; toast('الملصق اتحفظ'); } }
    UI.msgMenu = null; save(); render._keepScroll = true; render(); return;
  }
  if (act === 'chat-attach') {
    const f0 = el.closest('form'), ck = f0 && f0.dataset.grp ? 'grp' : 'dm', cid2 = f0 ? (f0.dataset.grp || f0.dataset.chat) : '';
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,video/*';
    inp.onchange = function () {
      const f = inp.files && inp.files[0]; if (!f) return;
      if (/^video/.test(f.type)) {
        if (f.size > 45 * 1024 * 1024) { toast('الفيديو أكبر من ٤٥ ميجا'); return; }
        const mid2 = uid('mv');
        MDB.put(mid2, f).then(() => { UI.media = { k: ck, id: cid2, vid: 'idbv:' + mid2, mute: true, cap: '' }; render(); }).catch(() => toast('الفيديو مااتخزنش'));
      } else {
        shrink(f).then(url => { UI.media = { k: ck, id: cid2, img: url, cap: '' }; render(); }).catch(() => toast('الصورة مااتخزنتش'));
      }
    };
    inp.click(); return;
  }
  if (act === 'media-x') { UI.media = null; render(); return; }
  if (act === 'media-mute') { if (UI.media) { UI.media.mute = !UI.media.mute; render(); } return; }
  if (act === 'media-send') {
    const M = UI.media, mu = me(); if (!M || !mu) return;
    const cap = ((document.getElementById('medCap') || {}).value || '').trim().slice(0, 200);
    const box = M.k === 'grp' ? groupById(M.id) : DB.chats.find(x => x.id === M.id);
    if (box) {
      const msg = { id: uid('m'), from: mu.id, at: now() };
      if (M.img) msg.img = M.img; else if (M.vid) { msg.vid = M.vid; msg.mute = !!M.mute; }
      if (cap) msg.body = cap;
      box.messages = box.messages || []; box.messages.push(msg); save();
    }
    UI.media = null; render._keepScroll = true; render(); return;
  }

  if (act === 'voice-rec') {
    if (!m) return;
    startVoice(el.dataset.chat).then(ok => { if (ok) { UI.voiceChat = el.dataset.chat; render._keepScroll = true; render(); } });
    return;
  }
  if (act === 'voice-pause') { pauseVoice(); return; }
  if (act === 'voice-stop') { stopVoice(true); return; }
  if (act === 'voice-cancel') { stopVoice(false); return; }

  if (act === 'send-sticker') {
    if (!m) return;
    const src = el.dataset.custom ? ((m.stickers || [])[+el.dataset.src]) : el.dataset.src;
    const c3 = DB.chats.find(x => x.id === el.dataset.chat) || (DB.groups || []).find(x => x.id === el.dataset.chat);
    if (c3 && src) { c3.messages.push({ id: uid('m'), from: m.id, sticker: src, at: now() }); save(); render(); }
    return;
  }

  if (act === 'story-new') {
    if (!m) { toast('سجّل دخول عشان تنشر قصة'); nav('#/auth'); return; }
    stopStoryMedia(); UI.storyUser = null; UI.stMenu = 0;
    studioOpen(); return;
  }
  if (act === 'story-mine') {
    if (_lpFire) { _lpFire = false; return; }
    if (!m) { toast('سجّل دخول عشان تنشر قصة'); nav('#/auth'); return; }
    if (!storiesOf(m.id).length) { studioOpen(); return; }
    UI.storyUser = m.id; UI.storyIdx = 0; UI.stMenu = 0; render(); return;
  }
  if (act === 'st-menu-close') { UI.stMenu = 0; render._keepScroll = true; render(); return; }
  if (act === 'st-open') { UI.stMenu = 0; UI.storyUser = m.id; UI.storyIdx = 0; render(); return; }
  if (act === 'st-del' || act === 'st-del-all') {
    const ss = storiesOf(m.id);
    if (!ss.length) { UI.stMenu = 0; render._keepScroll = true; render(); return; }
    const gone = act === 'st-del-all' ? ss.map(x => x.id) : [ss[ss.length - 1].id];
    DB.stories = (DB.stories || []).filter(x => gone.indexOf(x.id) < 0);
    UI.stMenu = 0; save(); toast('اتمسحت القصة'); render._keepScroll = true; render();
    return;
  }
  if (act === 'story-cancel') { UI.storySheet = false; UI.storyMusic = null; UI.musicPick = false; render._keepScroll = true; render(); return; }
  if (act === 'music-open') { UI.musicPick = !UI.musicPick; render._keepScroll = true; render(); return; }
  if (act === 'music-pick') { UI.storyMusic = id; UI.musicPick = false; render._keepScroll = true; render(); return; }
  if (act === 'story-open') { UI.storyUser = id; UI.storyIdx = +(el.dataset.idx || 0); render(); return; }
  if (act === 'story-retry') {
    const m2 = me(); if (!m2) return;
    const bad = (DB.stories || []).filter(x => x.userId === m2.id && x.failed).slice(-1)[0];
    if (bad) { bad.failed = 0; bad.pending = 1; save(); render(); }
    if (typeof SYNC !== 'undefined' && SYNC.active() && SYNC.pushAll) SYNC.pushAll().then(function () { try { render(); } catch (e) { } });
    return;
  }
  if (act === 'story-close') { stopStoryMedia(); UI._armedSid = ''; UI.svViews = null; UI.svAsk = null; UI.svPause = false; UI.storyUser = null; render(); return; }
  if (act === 'story-next') { stepStory(1); return; }
  if (act === 'story-prev') { stepStory(-1); return; }
  if (act === 'sv-views') { svOpenSheet('views', id); return; }
  if (act === 'sv-sheet-x') { UI.svViews = null; UI.svAsk = null; UI.svMenu = null; UI.svHide = null; UI.svPause = false; render(); return; }
  if (act === 'q-open') { if (!m) { toast('سجّل دخول الأول'); return; } svOpenSheet('ask', { sid: el.dataset.sid, oid: el.dataset.oid }); return; }
  if (act === 'poll-vote') {
    if (!m) { toast('سجّل دخول عشان تصوّت'); return; }
    const st3 = (DB.stories || []).find(x => x.id === el.dataset.sid); if (!st3) return;
    const po = (st3.ov || []).find(o => o.t === 'poll' && el.closest('[data-oid="' + o.id + '"]')); if (!po) return;
    po.votes = po.votes || {}; if (po.votes[m.id] === undefined) { po.votes[m.id] = +el.dataset.oi; save(); }
    const host = el.closest('.ov'); if (host) host.innerHTML = ovInner(po, true, st3.id);
    return;
  }
  if (act === 'story-like') {
    if (!m) { toast('سجّل دخول الأول'); return; }
    const st2 = (DB.stories || []).find(x => x.id === id); if (!st2) return;
    st2.likes = st2.likes || [];
    const li = st2.likes.indexOf(m.id);
    if (li >= 0) st2.likes.splice(li, 1); else st2.likes.push(m.id);
    save(); render(); return;
  }
  if (act === 'story-reply') { UI.storyUser = null; clearTimeout(window._svt); startDM(id); return; }
  if (act === 'story-del') {
    const si = (DB.stories || []).findIndex(x => x.id === id);
    if (si >= 0 && m && (DB.stories[si].userId === m.id || isAdmin())) {
      const s0 = DB.stories[si];
      const other = s0.userId !== m.id;
      if (other && !confirm('تمسح قصة ' + (user(s0.userId).name || '') + '؟')) return;
      stopStoryMedia();
      DB.stories.splice(si, 1); save(); toast('اتمسحت القصة');
      if (other && typeof SYNC !== 'undefined' && SYNC.active() && SYNC.adminDeleteStory) {
        SYNC.adminDeleteStory(s0.id).then(function (r) { if (!r || !r.ok) toast('مش عارف أمسحها من السيرفر دلوقتي'); });
      }
    }
    stepStory(1); return;
  }
  if (act === 'story-send') {
    const u3 = user(UI.storyUser);
    const ln3 = shareLinkFor('profile', u3.username || u3.id) || (location.origin + location.pathname + '#/u/' + (u3.username || u3.id));
    try { await navigator.clipboard.writeText(ln3); toast('اتنسخ لينك صاحب القصة'); } catch (err) { }
    return;
  }

  if (act === 'dm') { const p = DB.posts.find(x => x.id === id); if (!p) return; startDM(p.authorId, p.id); return; }
  if (act === 'chat-contact') { UI.chatMenu = null; UI.contactFor = id; render._keepScroll = true; render(); return; }
  if (act === 'contact-app') { const p = DB.posts.find(x => x.id === id); UI.contactFor = null; if (p) startDM(p.authorId, p.id); return; }
  if (act === 'contact-close') { UI.contactFor = null; render._keepScroll = true; render(); return; }
  if (act === 'dm-user') { startDM(id); return; }
  if (act === 'middleman') { nav('#/middleman/' + id); return; }


  if (act === 'sv-mute') { UI.svMuted = !UI.svMuted; const v = document.getElementById('sv-video'); if (v) { v.muted = !!UI.svMuted; v.volume = 1; if (v.paused && !UI.svPause) v.play().catch(() => { }); } el.innerHTML = UI.svMuted ? ICO.volOff : ICO.volOn; return; }
  if (act === 'perms-done') { try { if (UI.permsAsk) localStorage.setItem('souq_permask_' + UI.permsAsk, '1'); } catch (x) { } UI.permsAsk = null; render._keepScroll = true; render(); return; }
  if (act === 'pa-notif') { try { SouqNative.askNotif(); } catch (e) { } setTimeout(function () { render._keepScroll = true; render(); }, 4000); return; }
  if (act === 'pa-loc') { try { SouqNative.askLoc(); } catch (e) { } let n = 0; const iv = setInterval(function () { n++; let g = false; try { g = SouqNative.locStatus() === 'granted'; } catch (e) { } if (g) { clearInterval(iv); geoSync(true); render._keepScroll = true; render(); } else if (n > 40) clearInterval(iv); }, 1500); return; }
  if (act === 'pa-con') { contactsSync(true); let n = 0; const iv = setInterval(function () { n++; let g = false; try { g = SouqNative.contactsStatus() === 'granted'; } catch (e) { } if (g || n > 40) { clearInterval(iv); render._keepScroll = true; render(); } }, 1500); return; }
  if (act === 'rcpt-toggle') { const m2 = me(); if (!m2) return; const k2 = 'souq_rcpt_off_' + m2.id; if (rcptOn(m2)) localStorage.setItem(k2, '1'); else localStorage.removeItem(k2); render._keepScroll = true; render(); return; }
  if (act === 'geo-toggle') { const m1 = me(); if (!m1) return; const k = 'souq_geo_off_' + m1.id; const off = localStorage.getItem(k) === '1';
    if (off) { localStorage.removeItem(k); try { if (window.SouqNative && SouqNative.locStatus() !== 'granted') SouqNative.askLoc(); } catch (e) { } geoSync(true); }
    else { localStorage.setItem(k, '1'); DB.nearby = {}; if (typeof SB !== 'undefined') SB.rpc('clear_my_geo', {}).then(function (r) { if (!r.ok) toast('مقدرتش أقفل على السيرفر، جرّب تاني'); }); }
    save(); render._keepScroll = true; render(); return; }
  if (act === 'pa-mic') { try { SouqNative.askMic(); } catch (e) { } setTimeout(function () { render._keepScroll = true; render(); }, 4000); return; }
  if (act === 'tour-skip') { UI.tour = null; try { localStorage.setItem('souq_tour', '1'); } catch (x) { } render._keepScroll = true; render(); return; }
  if (act === 'tour-next') {
    if (UI.tour >= TOUR.length - 1) { UI.tour = null; try { localStorage.setItem('souq_tour', '1'); } catch (x) { } } else UI.tour++;
    render._keepScroll = true; render(); return;
  }
  if (act === 'mf-toggle') { UI.mf.open = !UI.mf.open; render._keepScroll = true; render(); return; }
  if (act === 'mf-reset') { UI.mf = { platform: '', country: '', sort: 'new', verified: false, min: '', max: '', lvl: '', open: UI.mf.open }; render._keepScroll = true; render(); return; }
  if (act === 'save-search') {
    if (!m) { toast('سجّل دخول عشان تحفظ البحث'); nav('#/auth'); return; }
    DB.searches = DB.searches || [];
    if (mySearches().length >= 10) { toast('أقصى عدد ١٠ عمليات بحث — امسح واحدة'); return; }
    DB.searches.push({ id: uid('q'), by: m.id, q: UI.q, tab: UI.tab, mf: Object.assign({}, UI.mf, { open: false }), seen: now() });
    save(); toast('اتحفظ البحث ✅'); render._keepScroll = true; render(); return;
  }
  if (act === 'search-open') { const x = (DB.searches || []).find(y => y.id === id); if (x) { UI.q = x.q; UI.tab = x.tab; UI.mf = Object.assign({}, x.mf, { open: false }); x.seen = now(); save(); nav('#/feed'); } return; }
  if (act === 'search-del') { DB.searches = (DB.searches || []).filter(y => y.id !== id); save(); render._keepScroll = true; render(); return; }
  if (act === 'wa-open') {
    const p = DB.posts.find(x => x.id === id), u = p && user(p.authorId);
    if (u && (p.wa || u.waContact)) { const a = document.createElement('a'); a.href = wa(p.wa || u.waContact, 'السلام عليكم، مهتم ببوستك في ' + APP.name + ': ' + p.title); a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
    return;
  }
  if (act === 'mark-sold') { const p = DB.posts.find(x => x.id === id); if (p && m && p.authorId === m.id) { p.sold = !p.sold; UI.menuFor = null; save(); toast(p.sold ? 'اتعلّم البوست إنه اتنفّذ' : 'رجع البوست متاح'); render._keepScroll = true; render(); } return; }
  if (act === 'bump') {
    const p = DB.posts.find(x => x.id === id); if (!p || !m || p.authorId !== m.id) return;
    const left = (p.bumpedAt || 0) + 86400000 - now();
    if (left > 0) { toast('تقدر ترفع البوست تاني بعد ' + Math.ceil(left / 3600000) + ' ساعة'); return; }
    p.createdAt = now(); p.bumpedAt = now(); UI.menuFor = null; save(); toast('اترفع البوست لأول السوق ✅'); render._keepScroll = true; render(); return;
  }
  if (act === 'rev-refresh') {
    UI.adminTab = 'review';
    if (typeof SYNC === 'undefined' || !SYNC.active()) { render(); return; }
    SYNC.reviewQueue().then(function (r) { DB.reviewQ = r.rows || []; save(); render(); if (!r.ok) toast('مش عارف أقرا القائمة'); });
    return;
  }
  if (act === 'rev-ok' || act === 'rev-no') {
    const ok = act === 'rev-ok';
    if (typeof SYNC === 'undefined' || !SYNC.active()) return;
    SYNC.resolvePost(id, ok, null, !ok).then(function (r) {
      toast(r.ok ? (ok ? 'اتنشر' : 'اترفض') : 'مش عارف أنفّذ');
      return SYNC.reviewQueue();
    }).then(function (r2) { if (r2 && r2.ok) { DB.reviewQ = r2.rows || []; save(); } return SYNC.pull(true); }).then(function () { render(); });
    return;
  }
  if (act === 'hl-pick') { nav('#/hl-pick'); return; }
  if (act === 'hl-sel') { nav('#/hl-pick/' + id); return; }
  if (act === 'hl-view') {
    if (_lpFire) { _lpFire = false; return; }
    UI.hlView = { hid: id, i: 0 };
    try { stopStoryMedia(); } catch (e) { }
    render();
    /* لو العنصر محفوظ من غير ميديا، نجرّب نرجّعها من القصة على السيرفر */
    try {
      if (!hlMediaOf(hlItemsOf(id)[0]) && typeof SYNC !== 'undefined' && SYNC.active() && SYNC.repairHighlightMedia) {
        SYNC.repairHighlightMedia().then(function (r) {
          if (r && (r.fixed || r.removed)) { try { render(); } catch (e) { } }
        });
      }
    } catch (e) { }
    return;
  }
  if (act === 'hl-vnext') { hlStep(1); return; }
  if (act === 'hl-vprev') { hlStep(-1); return; }
  if (act === 'hl-vclose') { hlStopMedia(); UI.hlView = null; render(); return; }
  if (act === 'hl-open') { if (_lpFire) { _lpFire = false; return; } nav('#/hl-open/' + id); return; }
  if (act === 'hl-add') {
    const hid = id, sid2 = el.dataset.sid;
    const st2 = (DB.stories || []).find(x => x.id === sid2) || (DB.myStoriesAll || []).find(x => x.id === sid2);
    if (typeof SYNC !== 'undefined' && SYNC.active()) {
      /* بنحطها محليًا على طول عشان تبان فورًا، والسيرفر بيكمّل في الخلفية */
      const locMed = st2 && /^https?:\/\//.test(String(st2.media || '')) ? st2.media : '';
      const localItem = { id: 'hli_' + Date.now(), hlId: hid, userId: m.id, storyId: sid2, media: locMed, text: '', at: now() };
      DB.hlItems = (DB.hlItems || []).filter(function (x) { return !(x.hlId === hid && x.storyId === sid2); });
      DB.hlItems.push(localItem); save();
      toast('اتضافت'); nav('#/profile'); render();
      SYNC.addStoryToHighlight(hid, sid2, st2 ? st2.media : '').then(function (r) {
        if (!r.ok) {
          const er = String(r.error || '');
          DB.hlItems = (DB.hlItems || []).filter(function (x) { return x.id !== localItem.id; });
          save();
          toast(/close_friends/.test(er) ? 'قصص المقربين مش بتنفع في الهايلايت' : (/story_not_cleared/.test(er) ? 'القصة لسه بتتفحص' : 'مش عارف أضيف: ' + er.slice(0, 70)));
          console.warn('hl-add', er);
          try { render._keepScroll = true; render(); } catch (e) { }
          return;
        }
        return SYNC.pull(true).then(function () { try { render._keepScroll = true; render(); } catch (e) { } });
      });
    } else { toast('محتاج نت'); }
    return;
  }
  if (act === 'hl-del') {
    const it0 = (DB.hlItems || []).find(x => x.id === id);
    if (!it0) return;
    DB.hlItems = (DB.hlItems || []).filter(x => x.id !== id); save();
    render._keepScroll = true; render();
    if (typeof SYNC !== 'undefined' && SYNC.active() && SYNC.removeHighlightItem) {
      SYNC.removeHighlightItem(id).then(function (r) {
        if (!r.ok) toast('مش عارف أشيلها من السيرفر دلوقتي');
        return SYNC.pull(true);
      }).then(function () { render._keepScroll = true; render(); });
    }
    return;
  }
  if (act === 'hl-menu') { UI.hlMenu = id; render._keepScroll = true; render(); return; }
  if (act === 'hl-menu-close') { UI.hlMenu = null; render._keepScroll = true; render(); return; }
  if (act === 'hl-remove') {
    UI.hlMenu = null;
    const h0 = (DB.highlights || []).find(x => x.id === id); if (!h0) return;
    if (!confirm('تشيل الهايلايت ده من البروفايل؟')) { render._keepScroll = true; render(); return; }
    DB.highlights = (DB.highlights || []).filter(x => x.id !== id);
    DB.hlItems = (DB.hlItems || []).filter(x => x.hlId !== id);
    save(); render._keepScroll = true; render();
    if (typeof SYNC !== 'undefined' && SYNC.active() && SYNC.removeHighlight) {
      SYNC.removeHighlight(id).then(function (r) {
        if (!r.ok) toast('مش عارف أشيله من السيرفر دلوقتي');
        return SYNC.pull(true);
      }).then(function () { render._keepScroll = true; render(); });
    }
    return;
  }
  if (act === 'upd-later') {
    if (UI.updForce) { try { if (window.SouqNative && SouqNative.quitApp) { SouqNative.quitApp(); return; } } catch (e) { } }
    UI.updApk = null; UI.updBusy = false; UI.updForce = false; render._keepScroll = true; render(); return;
  }
  if (act === 'upd-go') {
    const a = UI.updApk; if (!a || !a.url) return;
    UI.updBusy = true; render._keepScroll = true; render();
    try { if (window.SouqNative && SouqNative.installApk) { SouqNative.installApk(a.url); return; } } catch (e) { }
    try { window.open(a.url, '_blank'); } catch (e) { }
    return;
  }
  if (act === 'pin-post') {
    const p = DB.posts.find(x => x.id === id); if (!p || !m || p.authorId !== m.id) return;
    UI.menuFor = null;
    const want = !p.pinnedAt;
    if (typeof SYNC !== 'undefined' && SYNC.active() && isU2(p.id)) {
      SYNC.pinPost(p.id, want).then(function (r) {
        if (!r.ok) { toast(/pin_limit/.test(r.error || '') ? 'الحد الأقصى 3 منشورات مثبتة' : 'مش عارف أثبّت دلوقتي'); }
        else { p.pinnedAt = want ? Date.now() : null; save(); toast(want ? 'اتثبت في البروفايل' : 'اتشال التثبيت'); }
        return SYNC.pull(true);
      }).then(function () { render._keepScroll = true; render(); });
    } else {
      const cnt = DB.posts.filter(x => x.authorId === m.id && x.pinnedAt).length;
      if (want && cnt >= 3) { toast('الحد الأقصى 3 منشورات مثبتة'); return; }
      p.pinnedAt = want ? now() : null; save(); toast(want ? 'اتثبت في البروفايل' : 'اتشال التثبيت'); render._keepScroll = true; render();
    }
    return;
  }
  if (act === 'share-ig') {
    const sp = DB.posts.find(x => x.id === id); if (!sp) return;
    const url = shareLink(sp), txt = shareText(sp);
    UI.shareFor = null; render._keepScroll = true; render();
    const body = url ? (txt + '\n' + url) : txt;
    try { navigator.clipboard.writeText(body).then(function () { toast('اللينك اتنسخ — الصقه في استوري أو رسالة'); }, function () { toast(body); }); } catch (e) { toast(body); }
    setTimeout(function () { launchPkg('ig'); }, 120);
    return;
  }
  if (act === 'share-fb') {
    const sp = DB.posts.find(x => x.id === id); if (!sp) return;
    const url = shareLink(sp);
    UI.shareFor = null; render._keepScroll = true; render();
    openExternal('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url || shareText(sp)));
    return;
  }
  if (act === 'share-tg') {
    const sp = DB.posts.find(x => x.id === id); if (!sp) return;
    const url = shareLink(sp), txt = shareText(sp);
    UI.shareFor = null; render._keepScroll = true; render();
    openExternal('https://t.me/share/url?url=' + encodeURIComponent(url || '') + '&text=' + encodeURIComponent(txt));
    return;
  }
  if (act === 'share-wa' || act === 'share-ms') {
    const sp = DB.posts.find(x => x.id === id); if (!sp) return;
    const url = shareLink(sp), txt = shareText(sp);
    const body = url ? (txt + '\n' + url) : txt;
    const link = act === 'share-wa' ? ('https://wa.me/?text=' + encodeURIComponent(body))
      : ('fb-messenger://share?link=' + encodeURIComponent(url || txt));
    UI.shareFor = null; render._keepScroll = true; render(); openExternal(link); return;
  }
  if (act === 'share-cp') {
    const sp = DB.posts.find(x => x.id === id); if (!sp) return;
    const url = shareLink(sp), txt = shareText(sp);
    UI.shareFor = null; render._keepScroll = true; render();
    try { navigator.clipboard.writeText(url ? (txt + '\n' + url) : txt).then(function () { toast('اتنسخ اللينك'); }, function () { toast(url || txt); }); } catch (e) { toast(url || txt); }
    return;
  }
  if (act === 'share-more') {
    const sp = DB.posts.find(x => x.id === id); if (!sp) return;
    UI.shareFor = null; render._keepScroll = true; render(); nativeShare(sp); return;
  }
  if (act === 'sv-menu') { UI.svMenu = (UI.svMenu === id ? null : id); UI.svHide = null; UI.svPause = !!UI.svMenu; render(); return; }
  if (act === 'sv-aud') {
    const sv = (DB.stories || []).find(x => x.id === id); if (!sv || !m || sv.userId !== m.id) return;
    const v = el.dataset.v;
    if (v === 'cf') { sv.aud = 'cf'; sv.audience = 'followers'; }
    else { sv.aud = 'all'; sv.audience = v === 'public' ? 'public' : 'followers'; }
    save(); toast('اتظبط جمهور القصة'); render(); return;
  }
  if (act === 'sv-reply-who') {
    const sv = (DB.stories || []).find(x => x.id === id); if (!sv || !m || sv.userId !== m.id) return;
    sv.reply = sv.reply === 'followers' ? 'all' : 'followers'; save(); render(); return;
  }
  if (act === 'sv-hide') { UI.svHide = (UI.svHide === id ? null : id); render(); return; }
  if (act === 'sv-hide-t') {
    const sv = (DB.stories || []).find(x => x.id === id); if (!sv || !m || sv.userId !== m.id) return;
    const u5 = el.dataset.u; sv.hidden = sv.hidden || [];
    const k = sv.hidden.indexOf(u5); if (k >= 0) sv.hidden.splice(k, 1); else sv.hidden.push(u5);
    save(); render(); return;
  }
  if (act === 'sv-hl') { UI.svMenu = null; UI.svPause = false; nav('#/hl-pick/' + id); return; }
  if (act === 'sv-save') {
    const sv = (DB.stories || []).find(x => x.id === id); UI.svMenu = null; UI.svPause = false; render();
    if (!sv || !sv.media) { toast('القصة دي نص، مفيش ملف تحفظه'); return; }
    try {
      const a2 = document.createElement('a'); a2.href = sv.media; a2.download = 'story-' + id + (sv.kind === 'video' ? '.mp4' : '.jpg');
      document.body.appendChild(a2); a2.click(); a2.remove(); toast('بيتحفظ…');
    } catch (e) { toast('مش قادر أحفظ الملف ده'); }
    return;
  }
  if (act === 'sv-copy') {
    const sv = (DB.stories || []).find(x => x.id === id);
    const svu = sv ? user(sv.userId) : null;
    const ln = sv ? (shareLinkFor('profile', (svu && svu.username) || sv.userId) || (location.origin + location.pathname + '#/u/' + sv.userId)) : '';
    UI.svMenu = null; UI.svPause = false; render();
    try { navigator.clipboard.writeText(ln).then(function () { toast('اتنسخ لينك القصة'); }, function () { toast(ln); }); } catch (e) { toast(ln); }
    return;
  }
  if (act === 'sv-mute') {
    const sv = (DB.stories || []).find(x => x.id === id); if (!sv || !m) return;
    DB.mutedStories = DB.mutedStories || [];
    if (DB.mutedStories.indexOf(sv.userId) < 0) DB.mutedStories.push(sv.userId);
    save(); UI.svMenu = null; UI.svPause = false; UI.storyUser = null; toast('اتكتمت قصص ' + user(sv.userId).name.split(' ')[0]); render(); return;
  }
  if (act === 'qmenu') { UI.qmenu = !UI.qmenu; render._keepScroll = true; render(); return; }
  if (act === 'qmenu-x') { UI.qmenu = false; render._keepScroll = true; render(); return; }
  if (act === 'compose') { UI.editPost = null; UI.composeMedia = []; nav('#/compose'); return; }
  if (act === 'edit-post') {
    const ep2 = DB.posts.find(x => x.id === id);
    if (!ep2 || !m || ep2.authorId !== m.id) return;
    UI.editPost = ep2.id; UI.composeMedia = (ep2.media || []).slice();
    UI.composeZone = (ep2.zone || 'market') === 'social' ? 'social' : 'market'; UI.composeType = ep2.type || 'general';
    nav('#/compose?edit=' + encodeURIComponent(ep2.id)); return;
  }
  if (act === 'del-post') {
    const p = DB.posts.find(x => x.id === id); if (!p || !m || p.authorId !== m.id) return;
    if (!window.confirm('تمسح البوست نهائيًا؟')) return;
    DB.posts = DB.posts.filter(x => x.id !== id); UI.menuFor = null; save(); toast('اتمسح البوست');
    if (route().name === 'post') nav('#/profile'); else { render._keepScroll = true; render(); } return;
  }
  if (act === 'tag') { e.preventDefault(); e.stopPropagation(); nav('#/tag/' + encodeURIComponent(el.dataset.v)); return; }
  if (act === 'repost') {
    if (!m) { toast('سجّل دخول عشان تعيد النشر'); nav('#/auth'); return; }
    UI.menuFor = null;
    const o = DB.posts.find(x => x.id === id); if (!o) return;
    const rootId = o.repostOf || o.id;
    DB.posts.push({ id: uid('p'), authorId: m.id, type: 'social', zone: 'social', platform: '', followers: '', country: '', price: '', title: '', body: '', media: [], repostOf: rootId, privacy: 'public', status: 'approved', createdAt: now() });
    notify(o.authorId, 'repost', o.id);
    save(); toast('اتعمل إعادة نشر في سوشيال ✅'); render._keepScroll = true; render(); return;
  }
  if (act === 'privacy-toggle') {
    const p = DB.posts.find(x => x.id === id); if (!p || !m || p.authorId !== m.id) return;
    p.privacy = p.privacy === 'followers' ? 'public' : 'followers';
    UI.menuFor = null; save(); toast(p.privacy === 'followers' ? 'المنشور بقى للمتابعين بس' : 'المنشور بقى عام'); render._keepScroll = true; render(); return;
  }
  if (act === 'mute-user' || act === 'block-user') {
    if (!m) { nav('#/auth'); return; }
    const key = act === 'mute-user' ? 'mutes' : 'blocks';
    DB[key] = DB[key] || [];
    if (!DB[key].some(x => x.by === m.id && x.userId === id)) DB[key].push({ by: m.id, userId: id });
    if (key === 'blocks') { const gone = (DB.follows || []).filter(f => (f.userId === id && f.followerId === m.id) || (f.userId === m.id && f.followerId === id)); DB.followStash = (DB.followStash || []).concat(gone); DB.follows = (DB.follows || []).filter(f => !gone.includes(f)); }
    UI.menuFor = null; save(); toast(key === 'blocks' ? 'تم البلوك — تقدر تفكه من الإعدادات' : 'اتكتم — تقدر تلغي الكتم من الإعدادات'); render._keepScroll = true; render(); return;
  }
  if (act === 'unblock' || act === 'unmute') {
    const key = act === 'unblock' ? 'blocks' : 'mutes';
    DB[key] = (DB[key] || []).filter(x => !(x.by === (m && m.id) && x.userId === id));
    if (act === 'unblock' && m) { const back = (DB.followStash || []).filter(f => (f.userId === id && f.followerId === m.id) || (f.userId === m.id && f.followerId === id)); DB.follows = (DB.follows || []).concat(back); DB.followStash = (DB.followStash || []).filter(f => !back.includes(f)); }
    save(); toast('تم'); render._keepScroll = true; render(); return;
  }
  if (act === 'report-user') { if (!m) { nav('#/auth'); return; } UI.reportFor = { kind: 'user', id: id }; render._keepScroll = true; render(); return; }
  if (act === 'report' || act === 'report-open') {
    if (!m) { toast('سجّل دخول الأول'); nav('#/auth'); return; }
    UI.menuFor = null; UI.reportFor = { kind: act === 'report' ? 'post' : el.dataset.kind, id: id };
    render._keepScroll = true; render(); return;
  }
  if (act === 'report-close') { UI.reportFor = null; render._keepScroll = true; render(); return; }
  if (act === 'report-send') {
    const rf = UI.reportFor; if (!rf || !m) return;
    DB.reports = DB.reports || [];
    if (!DB.reports.some(x => x.by === m.id && (x.kind || 'post') === rf.kind && (x.targetId || x.postId) === rf.id && x.status !== 'done'))
      DB.reports.push({ id: uid('r'), kind: rf.kind, targetId: rf.id, reason: el.dataset.r, by: m.id, at: now(), status: 'open' });
    if (rf.kind === 'post' && el.dataset.r === 'sexual') {
      const n = new Set(DB.reports.filter(x => (x.kind || 'post') === 'post' && (x.targetId || x.postId) === rf.id && x.reason === 'sexual').map(x => x.by)).size;
      const p = DB.posts.find(x => x.id === rf.id); if (p && n >= 3) p.sensitive = true;
    }
    UI.reportFor = null; save(); toast('وصل البلاغ — الإدارة هتراجعه'); render._keepScroll = true; render(); return;
  }
  if (act === 'reveal') { UI.revealed[id] = true; render._keepScroll = true; render(); return; }
  if (act.indexOf('mod-') === 0) {
    if (!isAdmin()) return;
    if (act === 'mod-banuser') { const u4 = DB.users.find(x => x.id === id); if (u4) { banUser(u4, 'قرار الإدارة بسبب تكرار المخالفات'); save(); toast('اتوقف الحساب'); render._keepScroll = true; render(); } return; }
    if (act === 'mod-unban') { const u3 = DB.users.find(x => x.id === id); if (u3) { u3.banned = false; u3.warns = 0; u3.banReason = ''; save(); toast('اتفك الإيقاف'); render._keepScroll = true; render(); } return; }
    if (act === 'mod-dismiss') { const p0 = DB.posts.find(x => x.id === id); if (p0) { p0.flagged = false; p0.status = 'approved'; } }
    modAct(id, act.slice(4));
    toast({ remove: 'اتشال المحتوى', warn: 'اتبعت تحذير', ban: 'اتوقف الحساب', sens: 'اتغطى كحساس', dismiss: 'اتجاهل البلاغ' }[act.slice(4)] || 'تم');
    render._keepScroll = true; render(); return;
  }

  if (act === 'ring-sel') { RING.set(id); RING.preview(id); render._keepScroll = true; render(); return; }
  if (act === 'ring-prev') { RING.preview(id); return; }
  if (act === 'ring-back') { RING.setRingback(!RING.ringbackOn()); if (RING.ringbackOn()) RING.preview('ringback'); render._keepScroll = true; render(); return; }
  if (act === 'ring-del') { RING.setCustom(''); if (RING.current() === 'custom') RING.set('classic'); toast('اتشالت النغمة الخاصة'); render._keepScroll = true; render(); return; }

  if (act === 'cf-toggle') {
    if (!m) return;
    m.cf = m.cf || [];
    const ix = m.cf.indexOf(id);
    if (ix >= 0) m.cf.splice(ix, 1); else m.cf.push(id);
    save(); toast(ix >= 0 ? 'اتشال من المقربين' : 'بقى من المقربين'); render._keepScroll = true; render(); return;
  }
  if (act === 'priv-acc') { if (!m) return; m.private = !m.private; save(); toast(m.private ? 'حسابك بقى خاص' : 'حسابك بقى عام'); render(); return; }
  if (act === 'cmt-pol') { if (!m) return; m.commentPolicy = el.dataset.v; save(); toast('اتحفظ'); render(); return; }
  if (act === 'men-pol') { if (!m) return; m.mentionPolicy = el.dataset.v; save(); toast('اتحفظ'); render(); return; }
  if (act === 'gadd-pol') { if (!m) return; m.groupAdd = el.dataset.v; save(); toast('اتحفظ'); render(); return; }
  if (act === 'act-st') { if (!m) return; m.showActivity = m.showActivity === false; save(); toast('اتحفظ'); render(); return; }
  if (act === 'friend-req') { if (!m) return; m.friendReqOn = m.friendReqOn === false; save(); toast('اتحفظ'); render(); return; }
  if (act === 'allow-follow') { if (!m) return; m.followOn = m.followOn === false; save(); toast('اتحفظ'); render(); return; }
  if (act === 'hide-fol') { if (!m) return; m.hideFollowers = !folHidden(m); m.showFollowers = !m.hideFollowers; save(); toast('اتحفظ'); render(); return; }
  if (act === 'hide-fing') { if (!m) return; m.hideFollowing = !fingHidden(m); save(); toast('اتحفظ'); render(); return; }
  if (act === 'setpol') { const m0 = me(); if (m0 && (id === 'direct' || id === 'requests')) { m0.msgPolicy = id; save(); toast(id === 'direct' ? 'الرسايل هتوصلك مباشرة' : 'الرسايل الجديدة هتيجي كطلبات'); render._keepScroll = true; render(); } return; }
  if (act === 'block-chat') { if (confirm('تعمل بلوك للشخص ده؟ هيختفي حسابه ومحادثتكم، ومش هيقدر يراسلك.')) { DB.blocks = DB.blocks || []; if (!DB.blocks.some(x => x.by === m.id && x.userId === id)) DB.blocks.push({ by: m.id, userId: id }); { const gone = (DB.follows || []).filter(f => (f.userId === id && f.followerId === m.id) || (f.userId === m.id && f.followerId === id)); DB.followStash = (DB.followStash || []).concat(gone); DB.follows = (DB.follows || []).filter(f => !gone.includes(f)); } save(); toast('تم البلوك'); nav('#/chats'); } return; }
  if (act === 'keep-save') { const c = DB.chats.find(x => x.id === id), inp = document.getElementById('keepIn'); if (c && m && inp) { c.contact = c.contact || {}; c.contact[m.id] = inp.value.trim().slice(0, 120); save(); toast('اتحفظ'); } return; }
  if (act === 'fold-col') { window.FC = +id; const v = (document.getElementById('foldNew') || {}).value; render._keepScroll = true; render(); const ni = document.getElementById('foldNew'); if (ni) ni.value = v || ''; return; }
  if (act === 'sheet-close') { window.CHAT_MOVE = false; window.CHAT_NEW = false; render._keepScroll = true; render(); return; }
  if (act === 'fold-new') { window.CHAT_NEW = !window.CHAT_NEW; render._keepScroll = true; render(); return; }
  if (act === 'fold-new-ok') { const v = (document.getElementById('foldNew') || {}).value; const nm = (v || '').trim().slice(0, 24); if (m && nm) { DB.folders = DB.folders || []; const fo = { id: uid('f'), by: m.id, name: nm, color: window.FC || 0 }; DB.folders.push(fo); window.CHAT_NEW = false; window.FC = 0; window.CHAT_F = 'fo:' + fo.id; save(); toast('اتعمل المجلد'); render._keepScroll = true; render(); } return; }
  if (act === 'fold-ren') { window.CHAT_REN = true; render._keepScroll = true; render(); return; }
  if (act === 'fold-ren-ok') { const fo = (DB.folders || []).find(x => x.id === id), v = ((document.getElementById('foldRen') || {}).value || '').trim().slice(0, 24); if (fo && v) { fo.name = v; save(); } window.CHAT_REN = false; render._keepScroll = true; render(); return; }
  if (act === 'fold-del') { const fo = (DB.folders || []).find(x => x.id === id); if (fo && confirm('تمسح المجلد؟ الدردشات هترجع من غير مجلد ومش هتتمسح.')) { DB.folders = DB.folders.filter(x => x.id !== id); DB.chats.forEach(c => { if (c.fold && c.fold[m.id] === id) delete c.fold[m.id]; }); window.CHAT_F = 'all'; save(); toast('اتمسح المجلد'); render._keepScroll = true; render(); } return; }
  if (act === 'sel-cancel') { window.CHAT_SEL = []; window.CHAT_MOVE = false; render._keepScroll = true; render(); return; }
  if (act === 'sel-move') { window.CHAT_MOVE = !window.CHAT_MOVE; render._keepScroll = true; render(); return; }
  if (act === 'sel-to' || act === 'sel-new') {
    let fid = id;
    if (act === 'sel-new') { const nm = ((document.getElementById('foldNew') || {}).value || '').trim().slice(0, 24); if (!nm) return; DB.folders = DB.folders || []; const fo = { id: uid('f'), by: m.id, name: nm, color: window.FC || 0 }; DB.folders.push(fo); fid = fo.id; }
    (window.CHAT_SEL || []).forEach(cid => { const c = DB.chats.find(x => x.id === cid); if (c && m) { c.fold = c.fold || {}; if (fid) c.fold[m.id] = fid; else delete c.fold[m.id]; } });
    const n = (window.CHAT_SEL || []).length; window.CHAT_SEL = []; window.CHAT_MOVE = false; window.FC = 0; save(); toast('اتنقل ' + n + ' دردشة'); render._keepScroll = true; render(); return;
  }
  if (act === 'chat-menu') { UI.chatMenu = UI.chatMenu === id ? null : id; render._keepScroll = true; render(); return; }
  if (act === 'chat-call') {
    const c = DB.chats.find(x => x.id === id); if (!el.dataset.v && typeof CALL !== 'undefined' && c && m && CALL.ok() && isU2(c.id)) { CALL.start(c).then(function (h) { if (!h) { /* مفيش مكالمة داخلية */ } }); return; } const url = c && m ? callTarget(c, m) : '';
    if (!url) return;
    const other = c && c.participants ? user(c.participants.find(x => x !== (m && m.id))) : null;
    UI.callOut = { name: other ? other.name : 'الطرف التاني', url: url, where: url.indexOf('wa.me') > 0 ? 'واتساب' : 'فيسبوك' };
    if (RING.ringbackOn()) RING.start('out');
    render._keepScroll = true; render(); return;
  }
  if (act === 'call-go') { RING.stop(); const co = UI.callOut; UI.callOut = null; if (co) { const a = document.createElement('a'); a.href = co.url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); } render._keepScroll = true; render(); return; }
  if (act === 'call-end') { RING.stop(); UI.callOut = null; render._keepScroll = true; render(); return; }
  if (act === 'call-accept') { RING.stop(); const ci = UI.callIn; UI.callIn = null; if (ci && ci.chatId && DB.chats.some(x => x.id === ci.chatId)) nav('#/chat/' + ci.chatId); else { render._keepScroll = true; render(); } return; }
  if (act === 'call-decline') { RING.stop(); UI.callIn = null; render._keepScroll = true; render(); return; }
  if (act === 'chat-info') { UI.chatMenu = null; UI.chatInfo = UI.chatInfo === id ? null : id; render._keepScroll = true; render(); return; }
  if (act === 'chf') { window.CHAT_REN = false; window.CHAT_F = id; render._keepScroll = true; render(); return; }
  if (act === 'chtab') { window.CHAT_TAB = id; render(); return; }
  if (act === 'accept') { const c = DB.chats.find(x => x.id === id); if (c) { c.status = 'accepted'; if (typeof SYNC !== 'undefined') SYNC.setRequestState(c.id, 'accepted'); notify(c.a, 'chat-accept'); save(); toast('اتقبلت المحادثة'); render(); } return; }
  if (act === 'decline') { const c = DB.chats.find(x => x.id === id); if (c) { c.status = 'declined'; if (typeof SYNC !== 'undefined') SYNC.setRequestState(c.id, 'declined'); save(); toast('اترفضت'); render(); } return; }

  if (act === 'approve') { const p = DB.posts.find(x => x.id === id); if (p) { p.status = 'approved'; notify(p.authorId, 'admin-ok', id); save(); toast('اتنشر البوست'); render(); } return; }
  if (act === 'reject') { const p = DB.posts.find(x => x.id === id); if (p) { p.status = 'rejected'; notify(p.authorId, 'admin-no', id); save(); toast('اترفض البوست'); render(); } return; }
  if (act === 'unpublish') { const p = DB.posts.find(x => x.id === id); if (p) { p.status = 'pending'; save(); toast('اتخفى البوست'); render(); } return; }

  if (act === 'msgpolicy') {
    if (!m) return;
    m.msgPolicy = m.msgPolicy === 'direct' ? 'requests' : 'direct';
    save(); toast(m.msgPolicy === 'direct' ? 'الرسايل هتوصلك مباشرة' : 'الرسايل هتوصلك كطلبات'); render(); return;
  }


  if (act && act.indexOf('ntoggle-') === 0) { const k = act.slice(8); NPREF.set(k, !NPREF.on(k)); render._keepScroll = true; render(); return; }
  if (act === 'notif-ask') { try { SouqNative.askNotif(); } catch (e) { } return; }
  if (act === 'notif-settings') { try { SouqNative.openNotifSettings(); } catch (e) { } return; }
  if (act === 'notif-test') { if (!window.souqPush({ ch: 'sys', title: 'سوق الحسابات', body: 'ده إشعار تجريبي. الإشعارات شغّالة على موبايلك.', route: '#/notifications' })) toast('مقفول من الأنواع أو الإذن مش مفعّل'); return; }
  if (act === 'perm-ask') { try { SouqNative.askMic(); } catch (e) { } return; }
  if (act === 'perm-settings') { try { SouqNative.openSettings(); } catch (e) { } return; }
  if (act === 'toggle-sound') { SFX.set(!SFX.on()); if (SFX.on()) SFX.play('notify'); render._keepScroll = true; render(); return; }
  if (act === 'delete-account') {
    if (!m || m.owner) return;
    if (!UI.delConfirm) { UI.delConfirm = true; render._keepScroll = true; render(); setTimeout(() => { UI.delConfirm = false; }, 6000); return; }
    const id0 = m.id; UI.delConfirm = false;
    DB.posts = DB.posts.filter(p => p.authorId !== id0);
    DB.stories = (DB.stories || []).filter(x => x.userId !== id0);
    DB.follows = (DB.follows || []).filter(f => f.userId !== id0 && f.followerId !== id0);
    DB.searches = (DB.searches || []).filter(x => x.by !== id0);
    DB.saves = (DB.saves || []).filter(x => x.by !== id0 && x.userId !== id0);
    DB.users = DB.users.filter(u => u.id !== id0);
    DB.session = null; save(); toast('اتمسح الحساب'); nav('#/feed'); render(); return;
  }
  if (act === 'logout') { if (typeof SYNC !== 'undefined') SYNC.logout(); DB.session = null; save(); toast('خرجت'); nav('#/feed'); render(); return; }


  if (act === 'install') {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const c = await deferredPrompt.userChoice;
      deferredPrompt = null; UI.installSeen = true;
      if (c.outcome === 'accepted') toast('اتثبّت التطبيق');
      render();
    } else toast('من قائمة المتصفح: إضافة إلى الشاشة الرئيسية');
    return;
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target, kind = f.dataset.form;
  if (!kind) return;
  e.preventDefault();
  const d = objFrom(new FormData(f));
  const m = me();

  if (kind === 'hl-new') {
    const t = String(d.t || '').trim().slice(0, 30), sid = String(d.sid || '');
    if (!t) return;
    if (modCheck(t) === 'severe') { violation('insult', 'الاسم', t); return; }
    if (typeof SYNC === 'undefined' || !SYNC.active()) { toast('محتاج نت'); return; }
    const exHl = (DB.highlights || []).find(x => x.userId === m.id && String(x.title || '').trim() === t);
    if (exHl) {
      const st4 = (DB.stories || []).find(x => x.id === sid) || (DB.myStoriesAll || []).find(x => x.id === sid);
      SYNC.addStoryToHighlight(exHl.id, sid, st4 ? st4.media : '', t).then(function (r2) {
        if (!r2.ok) { toast(/close_friends/.test(r2.error || '') ? 'قصص المقربين مش بتنفع في الهايلايت' : 'مش عارف أضيف القصة'); return null; }
        return SYNC.pull(true);
      }).then(function () { nav('#/profile'); render(); });
      return;
    }
    const st3 = (DB.stories || []).find(x => x.id === sid) || (DB.myStoriesAll || []).find(x => x.id === sid);
    const tmpId = 'hl_' + Date.now();
    /* هايلايت مؤقت على الجهاز عشان يبان فورًا */
    DB.highlights = DB.highlights || [];
    DB.highlights.push({ id: tmpId, userId: m.id, title: t, cover: '', pos: (DB.highlights || []).length, at: now(), tmp: 1 });
    const locMed2 = st3 && /^https?:\/\//.test(String(st3.media || '')) ? st3.media : '';
    DB.hlItems = (DB.hlItems || []).concat([{ id: 'hli_' + Date.now(), hlId: tmpId, userId: m.id, storyId: sid, media: locMed2, text: '', at: now(), tmp: 1 }]);
    save(); nav('#/profile'); render();
    SYNC.createHighlight(t).then(function (r) {
      if (!r.ok) {
        const er = String(r.error || '');
        DB.highlights = (DB.highlights || []).filter(function (h) { return h.id !== tmpId; });
        DB.hlItems = (DB.hlItems || []).filter(function (i) { return i.hlId !== tmpId; });
        save();
        toast(/highlight_limit/.test(er) ? 'الحد الأقصى 10 هايلايتس' : 'مش عارف أعمل هايلايت: ' + er.slice(0, 70));
        console.warn('hl-new', er);
        try { render._keepScroll = true; render(); } catch (e) { }
        return null;
      }
      const hid = r.row && r.row.id;
      if (!hid) return null;
      (DB.highlights || []).forEach(function (h) { if (h.id === tmpId) h.id = hid; });
      (DB.hlItems || []).forEach(function (i) { if (i.hlId === tmpId) i.hlId = hid; });
      save();
      return SYNC.addStoryToHighlight(hid, sid, st3 ? st3.media : '', t).then(function (r2) {
        if (!r2.ok) {
          const e2 = String(r2.error || '');
          toast(/close_friends/.test(e2) ? 'قصص المقربين مش بتنفع في الهايلايت' : 'مش عارف أضيف القصة: ' + e2.slice(0, 70));
          console.warn('hl-new-item', e2); return null;
        }
        return SYNC.pull(true).then(function () { try { render._keepScroll = true; render(); } catch (e) { } });
      });
    });
    return;
  }
  if (kind === 'hl-ren') {
    const hid = f.dataset.id, t = String(d.t || '').trim().slice(0, 30);
    if (!t) return;
    if (modCheck(t) === 'severe') { violation('insult', 'الاسم', t); return; }
    const h0 = (DB.highlights || []).find(x => x.id === hid);
    if (!h0) return;
    h0.title = t; save();
    if (typeof SYNC !== 'undefined' && SYNC.active() && SYNC.renameHighlight) {
      SYNC.renameHighlight(hid, t).then(function (r) {
        if (!r.ok) toast('مش عارف أحفظ الاسم دلوقتي');
        return SYNC.pull(true);
      }).then(function () { render._keepScroll = true; render(); });
    } else { render._keepScroll = true; render(); }
    return;
  }
  if (kind === 'comment') {
    if (!m) { toast('سجّل دخول عشان تعلّق'); nav('#/auth'); return; }
    const cp0 = DB.posts.find(x => x.id === f.dataset.post);
    const au0 = cp0 ? user(cp0.authorId) : null;
    if (au0 && au0.id !== m.id) {
      const pol = au0.commentPolicy || 'all';
      const isFol = (DB.follows || []).some(x => x.from === m.id && x.to === au0.id);
      if (pol === 'none' || (pol === 'followers' && !isFol)) { toast('صاحب البوست قافل التعليقات'); return; }
    }
    const body = (d.body || '').trim(); if (!body) return;
    const mc = modCheck(body);
    if (mc === 'severe') { violation('insult', 'التعليق', body); return; }
    const parentId = UI.replyTo || null;
    const kid = uid('k');
    DB.comments.push({ id: kid, postId: f.dataset.post, userId: m.id, body, at: now(), parentId: parentId, likes: [] });
    if (parentId) { UI.repOpen = UI.repOpen || {}; UI.repOpen[parentId] = true; }
    if (mc === 'mild') autoReport('comment', kid);
    UI.replyTo = null;
    const cp = DB.posts.find(x => x.id === f.dataset.post);
    if (parentId) { const pc = DB.comments.find(x => x.id === parentId); if (pc) notify(pc.userId, 'reply', cp ? cp.id : ''); }
    else if (cp) notify(cp.authorId, 'comment', cp.id);
    save(); render._keepScroll = true; render(); return;
  }

  if (kind === 'contact-set') {
    if (!m) { nav('#/auth'); return; }
    const items = [], seen = {};
    for (let i = 0; i < 3; i++) {
      const t = d['t' + i], raw = (d['v' + i] || '').trim(); if (!raw) continue;
      const v = CT[t] ? ctNorm(t, raw) : null;
      if (!v) { toast('طريقة التواصل ' + (i + 1) + ' (' + (CT[t] ? CT[t][0] : '') + ') مش مظبوطة'); return; }
      if (seen[t + v]) continue; seen[t + v] = 1; items.push({ t: t, v: v });
    }
    const app = d.app === 'on';
    if (!app && !items.length) { toast('لازم يفضل خيار تواصل واحد على الأقل شغّال'); return; }
    m.contact = { app: app, items: items };
    const w = items.find(x => x.t === 'wa'); m.waContact = w ? w.v : '';
    save(); toast('اتحفظ'); nav('#/settings'); return;
  }

  if (kind === 'post') {
    if (!m) { nav('#/auth'); return; }
    const editP = (UI.editPost && DB.posts.find(x => x.id === UI.editPost)) || null;
    const mp = modCheck((d.title || '') + ' ' + (d.body || ''));
    if (mp === 'severe') { violation('insult', 'البوست', (d.title || '') + ' ' + (d.body || '')); return; }
    const raw = (d.body || '').trim(), lines = raw.split('\n'), one = lines.length === 1 && raw.length <= 80;
    const ttl = one ? raw : lines[0].slice(0, 70) + (lines[0].length > 70 ? '…' : '');
    if (editP && editP.authorId === m.id) {
      const txt = (ttl || '') + ' ' + (one ? '' : (lines[0].length <= 70 ? lines.slice(1).join('\n').trim() : raw));
      const done = () => {
        editP.title = ttl; editP.body = one ? '' : (lines[0].length <= 70 ? lines.slice(1).join('\n').trim() : raw);
        editP.price = (d.price || '').trim(); editP.type = TYPES[d.type] ? d.type : editP.type;
        editP.media = UI.composeMedia.slice(); editP.editedAt = now();
        UI.editPost = null; UI.composeMedia = []; save();
        toast('اتحفظ التعديل ✅'); nav('#/post/' + editP.id);
      };
      if (typeof SYNC !== 'undefined' && SYNC.active() && SYNC.checkText) {
        SYNC.checkText(txt, 'insult').then(function (v) {
          if (v === 'severe' || v === false) { violation('insult', 'البوست', txt); return; }
          done();
        });
      } else done();
      return;
    }
    const p = {
      id: uid('p'), authorId: m.id, type: TYPES[d.type] ? d.type : 'general', platform: '',
      followers: '', country: '', price: (d.price || '').trim(), wa: '', fb: '',
      title: ttl, body: one ? '' : (lines[0].length <= 70 ? lines.slice(1).join('\n').trim() : raw),
      specs: null,
      media: UI.composeMedia.slice(),
      status: 'approved', createdAt: now(), sensitive: d.sensitive === 'on', flagged: mp === 'mild'
    };
    UI.composeMedia = [];
    DB.posts.push(p); save();
    toast('اتبعت للمراجعة ✅');
    nav('#/profile');
    return;
  }

  if (kind === 'register') {
    const ident = (d.id || '').trim();
    const isEmail = ident.indexOf('@') > 0;
    const phone = isEmail ? '' : normPhone(ident);
    const nerr = nameError(d.name, d.page === 'on');
    if (nerr) { toast(nerr); return; }
    if (CATS.indexOf(d.cat) < 0) { toast('اختار نوع نشاطك'); return; }
    const rn = String(d.username || '').trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9._]{3,20}$/.test(rn)) { toast('اسم المستخدم: حروف إنجليزية وأرقام و . و _ بس، من 3 لـ 20'); return; }
    if (DB.users.some(x => x.username === rn)) { toast('اسم المستخدم ده @' + rn + ' مستخدم، اختار غيره'); return; }
    if ((d.pass || '').length < 8) { toast('كلمة السر 8 حروف على الأقل'); return; }
    if (!isEmail && phone.length < 10) { toast('رقم الموبايل مش مظبوط'); return; }
    if (flagOn('signup', true) !== true) { toast('التسجيل مقفول حاليًا، جرّب بعد شوية'); return; }
    if (typeof SYNC === 'undefined' || !SYNC.enabled()) { toast('مفيش اتصال بالسيرفر — اتأكد من النت وجرّب تاني'); return; }
    SYNC.register(d); return;
  }

  if (kind === 'login') {
    const ident = (d.id || '').trim();
    const isEmail = ident.indexOf('@') > 0;
    if (!(d.pass || '')) {
      const qb = document.querySelector('[data-quick]');
      if (qb && qb.classList.contains('hide')) {
        qb.classList.remove('hide');
        const pi = qb.querySelector('input[name=pass]');
        if (pi) { try { pi.focus(); } catch (e) { } }
        return;
      }
    }
    const lkey = 'login:' + ident.toLowerCase(), lw = secThrottle(lkey);
    if (lw) { toast('محاولات كتير. جرّب بعد ' + lw + ' ثانية'); return; }
    if (typeof SYNC !== 'undefined' && SYNC.enabled()) {
      SYNC.login(ident, d.pass || '').then(r => {
        if (r && r.ok) { secOk(lkey); if (!isEmail) { try { localStorage.setItem('souq_myphone_' + DB.session, ident.replace(/\D/g, '')); } catch (e2) { } } const u = DB.users.find(x => x.id === DB.session); if (u) logLogin(u.id, true, 'password'); save(); rememberLast(ident); if (u && u.banned) { render(); return; } nav(pendingRoute()); render(); }
        else { secFail(lkey); toast((r && r.error) || 'حصلت مشكلة في الاتصال'); }
      });
      return;
    }
    toast('مفيش اتصال بالسيرفر — اتأكد من النت وجرّب تاني'); return;
  }

  if (kind === 'social-post') {
    if (!m) { nav('#/auth'); return; }
    const body = (d.body || '').trim(); if (!body) return;
    const esp = (UI.editPost && DB.posts.find(x => x.id === UI.editPost)) || null;
    if (esp && esp.authorId === m.id) {
      const ms3 = modCheck(body);
      if (ms3 === 'severe') { violation('insult', 'المنشور', body); return; }
      esp.body = body; esp.media = UI.composeMedia.slice(0, 1); esp.privacy = d.privacy === 'followers' ? 'followers' : 'public';
      esp.sensitive = d.sensitive === 'on'; esp.editedAt = now();
      UI.editPost = null; UI.composeMedia = []; save(); toast('اتحفظ التعديل ✅'); nav('#/post/' + esp.id); return;
    }
    const ms2 = modCheck(body);
    if (ms2 === 'severe') { violation('insult', 'المنشور', body); return; }
    DB.posts.push({ id: uid('p'), authorId: m.id, type: 'social', zone: 'social', platform: '', followers: '', country: '', price: '',
      title: '', body, media: UI.composeMedia.slice(0, 1), privacy: d.privacy === 'followers' ? 'followers' : 'public', sensitive: d.sensitive === 'on', flagged: ms2 === 'mild', status: 'approved', createdAt: now() });
    UI.composeMedia = [];
    save(); toast('اتنشر منشورك ✅'); nav('#/social');
    return;
  }

  if (kind === 'settings') {
    if (!m) return;
    const name = (d.name || '').trim();
    if (!name) { toast('الاسم مطلوب'); return; }
    const nmCh = name !== m.name;
    if (nmCh) {
      const ne = nameError(name, !!m.page || !!m.owner); if (ne) { toast(ne); return; }
      if ((m.nameChanges || 0) >= 5) { toast('غيّرت اسمك 5 مرات — مش هينفع تغيّره تاني'); return; }
      const CDn = 15 * 86400000;
      if (m.nameAt && now() - m.nameAt < CDn) { const dn = Math.ceil((CDn - (now() - m.nameAt)) / 86400000); toast('مش هينفع تغيّر الاسم تاني قبل ' + dn + ' يوم'); return; }
    }
    const un = String(d.username || '').trim().replace(/^@+/, '').toLowerCase();
    if (un && !/^[a-z0-9._]{3,20}$/.test(un)) { toast('اسم المستخدم: حروف إنجليزية وأرقام و . و _ بس (3-20)'); return; }
    if (un && DB.users.some(x => x.username === un && x.id !== m.id)) { toast('اسم المستخدم ده محجوز — جرّب غيره'); return; }
    const wd = normPhone(d.wa || '');
    if ((d.wa || '').trim() && (wd.length < 10 || wd.length > 15)) { toast('رقم الواتساب مش مظبوط'); return; }
    const nl = []; let bad = '';
    LINK_DEFS.forEach(df => { const raw = d['lk_' + df[0]]; if (raw && raw.trim()) { const c = linkClean(df[0], raw); if (c) nl.push({ k: df[0], url: c }); else bad = bad || df[1]; } });
    if (bad) { toast('رابط ' + bad + ' مش مظبوط'); return; }
    m.name = name;
    if (nmCh) { m.nameChanges = (m.nameChanges || 0) + 1; m.nameAt = now(); }
    if (un) m.username = un;
    m.waContact = (d.wa || '').trim() ? wd : '';
    m.bio = (d.bio || '').trim();
    m.services = (d.services || '').trim();
    m.cat = d.catsel === '__x' ? String(d.catx || '').trim().slice(0, 30) : (d.catsel || '');
    const dobRaw = String(d.dob || '').trim();
    m.dob = /^\d{4}-\d{2}-\d{2}$/.test(dobRaw) ? dobRaw : '';
    m.gender = (d.gender === 'm' || d.gender === 'f') ? d.gender : '';
    m.city = String(d.city || '').trim().slice(0, 30);
    m.country = String(d.country || '').trim().slice(0, 30);
    m.showPhone = d.showPhone === 'on';
    m.showEmail = d.showEmail === 'on';
    m.links = nl;
    if ((d.pass || '').trim()) setPass(m, d.pass.trim());
    save();
    if (nmCh) { const left = 5 - (m.nameChanges || 0); toast(left === 1 ? 'اتغيّر — فاضلك مرة' : left === 2 ? 'اتغيّر — فاضلك مرتين' : 'اتغيّر — فاضلك ' + left + ' مرات'); }
    else toast('اتحفظت الإعدادات ✅');
    render(); return;
  }

  if (kind === 'story-reply') {
    if (!m) return;
    const txt = (d.body || '').trim(); if (!txt) return;
    if (modCheck(txt) === 'severe') { violation('insult', 'الرد', txt); return; }
    const st4 = (DB.stories || []).find(x => x.id === f.dataset.sid); if (!st4) return;
    const other = st4.userId; let c = chatBetween(m.id, other);
    if (!c) { const o = user(other); c = { id: uid('c'), a: m.id, b: other, status: o.msgPolicy === 'direct' ? 'accepted' : 'request', createdAt: now(), postId: null, messages: [] }; DB.chats.push(c); }
    c.messages.push({ id: uid('m'), from: m.id, body: 'رد على قصتك: ' + txt, at: now() });
    f.reset(); save(); toast('اتبعت الرد ✅'); return;
  }
  if (kind === 'story-answer') {
    if (!m) return;
    const txt = (d.body || '').trim(); if (!txt) return;
    if (modCheck(txt) === 'severe') { violation('insult', 'الرد', txt); return; }
    const st5 = (DB.stories || []).find(x => x.id === f.dataset.sid), qo = st5 && (st5.ov || []).find(o => o.id === f.dataset.oid);
    if (qo) { qo.answers = qo.answers || []; qo.answers.push({ u: m.id, text: txt, at: now() }); save(); toast('اتبعت ردك ✅'); }
    UI.svAsk = null; UI.svPause = false; render(); return;
  }

  if (kind === 'story-text') {
    if (!m) return;
    const text = (d.text || '').trim(); if (!text) return;
    if (modCheck(text)) { violation('insult', 'القصة', text); return; }
    addStory({ kind: 'text', text, bg: +d.bg || 0 });
    return;
  }

  if (kind === 'msg') {
    if (!m) return;
    const c = DB.chats.find(x => x.id === f.dataset.chat);
    const body = (d.body || '').trim();
    if (!c || !body) return;
    if (isBlockedPair(m.id, (c.a === m.id ? c.b : c.a))) { toast('مينفعش تبعت رسالة'); return; }
    const mm = modCheck(body);
    if (mm === 'severe') { toast('الرسالة فيها ألفاظ مخالفة لمعايير المجتمع'); return; }
    const mid = uid('m');
    c.messages.push({ id: mid, from: m.id, body, at: now() });
    if (mm === 'mild') autoReport('msg', c.id + '|' + mid);
    save(); render(); return;
  }
});

document.addEventListener('input', (e) => {
  if (e.target.dataset && e.target.dataset.mf) {
    const k = e.target.dataset.mf;
    UI.mf[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    const box = document.getElementById('feedList'); if (box) box.innerHTML = feedList();
    if (k !== 'min' && k !== 'max') { render._keepScroll = true; render(); }
    return;
  }
  if (e.target.form && e.target.form.dataset && e.target.form.dataset.form === 'post') updateMeter();
  if (e.target.id === 'q') {
    UI.q = e.target.value;
    const box = document.getElementById('feedList');
    if (box) box.innerHTML = feedList();
    clearTimeout(window._pqT);
    window._pqT = setTimeout(function () {
      const q = String(UI.q || '').trim();
      if (q.length < 2 || typeof SYNC === 'undefined' || !SYNC.active()) return;
      SYNC.searchUsers(q).then(function (r) {
        if (!r.ok || String(UI.q || '').trim() !== q) return;
        UI.peopleQ = q; UI.peopleRows = r.rows || [];
        const b2 = document.getElementById('feedList'); if (b2) b2.innerHTML = feedList();
      });
    }, 400);
  }
  if (e.target.id === 'shareq') {
    UI.shareQ = e.target.value;
    const box = document.getElementById('shareList');
    if (box) box.innerHTML = shareRows();
  }
  if (e.target.id === 'expq') {
    UI.expQ = e.target.value;
    render._keepScroll = true; render();
    const inp = document.getElementById('expq');
    if (inp) { inp.focus(); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (err) { } }
  }
  if (e.target.id === 'musicq') {
    UI.musicQ = e.target.value;
    const box = document.getElementById('musicList');
    if (box) box.innerHTML = musicRows();
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'postPhotos') addPhotos(e.target.files);
  if (e.target.id === 'avatarPhoto' && e.target.files && e.target.files[0]) {
    const m = me(); if (!m) return;
    const f = e.target.files[0]; e.target.value = '';
    openCropper(f, { aspect: 1, outW: 320, outH: 320, round: true, mime: 'image/jpeg' }).then(url => {
      if (!url) return; m.photo = url; save(); render();
    }).catch(() => { });
  }
  if (e.target.id === 'bannerPhoto' && e.target.files && e.target.files[0]) {
    const m = me(); if (!m) return;
    const f = e.target.files[0]; e.target.value = '';
    openCropper(f, { aspect: 2, outW: 1080, outH: 540, mime: 'image/jpeg' }).then(url => {
      if (!url) return; m.banner = url; save(); render._keepScroll = true; render();
    }).catch(() => { });
  }
  if (e.target.id === 'stickerPhoto' && e.target.files && e.target.files[0]) {
    const m = me(); if (!m) return;
    cropImage(e.target.files[0], 256, 'sticker').then(url => {
      m.stickers = m.stickers || []; m.stickers.unshift(url);
      if (m.stickers.length > 24) m.stickers.length = 24;
      save(); toast('اتضاف الملصق لمجموعتك ✅'); render();
    }).catch(() => { });
  }
  if (e.target.id === 'storyPhoto' && e.target.files && e.target.files[0]) {
    const m = me(); if (!m) return;
    shrink(e.target.files[0]).then(url => addStory({ kind: 'image', media: url })).catch(() => { });
  }
  if (e.target.id === 'storyVideo' && e.target.files && e.target.files[0]) {
    const m = me(); if (!m) return;
    const f = e.target.files[0];
    if (f.size > 45 * 1024 * 1024) { toast('الفيديو أكبر من ٤٥ ميجا'); return; }
    const id = uid('mv');
    MDB.put(id, f).then(() => addStory({ kind: 'video', media: 'idbv:' + id })).catch(() => toast('الفيديو مااتخزنش'));
  }
});

/* محرّك القص: سحب بإصبع، تكبير بإصبعين أو بالشريط */
function openCropper(file, opts) {
  const o = Object.assign({ aspect: 1, outW: 256, outH: 256, round: false, mime: 'image/jpeg', q: 0.9 }, opts || {});
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.onload = () => {
      const W = Math.min(window.innerWidth - 44, 360), H = Math.round(W / o.aspect);
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const s0 = Math.max(W / iw, H / ih);
      let z = 1, tx = 0, ty = 0;

      const bd = document.createElement('div');
      bd.className = 'crp-bd';
      bd.innerHTML = '<div class="crp"><div class="crp-hd">حرّك الصورة أو كبّرها</div>' +
        '<div class="crp-frame' + (o.round ? ' round' : '') + '" style="width:' + W + 'px;height:' + H + 'px"><img alt=""></div>' +
        '<input class="crp-z" type="range" min="100" max="400" value="100" aria-label="تكبير">' +
        '<div class="crp-row"><button type="button" class="btn btn-primary crp-ok">استخدام</button><button type="button" class="btn btn-line crp-no">إلغاء</button></div></div>';
      document.body.appendChild(bd);
      const frame = bd.querySelector('.crp-frame'), el = frame.querySelector('img');
      el.src = url;
      el.style.position = 'absolute';

      function clamp() {
        const s = s0 * z, mx = Math.max(0, (iw * s - W) / 2), my = Math.max(0, (ih * s - H) / 2);
        if (tx > mx) tx = mx; if (tx < -mx) tx = -mx;
        if (ty > my) ty = my; if (ty < -my) ty = -my;
      }
      function apply() {
        clamp();
        const s = s0 * z;
        el.style.width = (iw * s) + 'px'; el.style.height = (ih * s) + 'px';
        el.style.left = ((W - iw * s) / 2 + tx) + 'px';
        el.style.top = ((H - ih * s) / 2 + ty) + 'px';
      }
      apply();

      const pts = new Map();
      let st = null;
      const dist = () => { const a2 = [...pts.values()]; return Math.hypot(a2[0].x - a2[1].x, a2[0].y - a2[1].y) || 1; };
      const mid = () => { const a2 = [...pts.values()]; return { x: (a2[0].x + a2[1].x) / 2, y: (a2[0].y + a2[1].y) / 2 }; };
      frame.addEventListener('pointerdown', (e) => {
        try { frame.setPointerCapture(e.pointerId); } catch (x) { }
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 1) st = { tx, ty, x: e.clientX, y: e.clientY };
        else if (pts.size === 2) { const m2 = mid(); st = { z, d: dist(), mx: m2.x, my: m2.y, tx, ty }; }
      });
      frame.addEventListener('pointermove', (e) => {
        if (!pts.has(e.pointerId) || !st) return;
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.size === 1 && st.x != null) { tx = st.tx + (e.clientX - st.x); ty = st.ty + (e.clientY - st.y); apply(); }
        else if (pts.size === 2 && st.d) {
          z = Math.min(4, Math.max(1, st.z * (dist() / st.d)));
          const m2 = mid(); tx = st.tx + (m2.x - st.mx); ty = st.ty + (m2.y - st.my);
          bd.querySelector('.crp-z').value = String(Math.round(z * 100));
          apply();
        }
      });
      const up = (e) => {
        pts.delete(e.pointerId);
        if (pts.size === 1) { const p = [...pts.values()][0]; st = { tx, ty, x: p.x, y: p.y }; }
        else st = null;
      };
      frame.addEventListener('pointerup', up);
      frame.addEventListener('pointercancel', up);
      frame.addEventListener('pointerleave', (e) => { if (pts.size === 1) up(e); });
      bd.querySelector('.crp-z').addEventListener('input', (e) => { z = Math.max(1, Math.min(4, (+e.target.value || 100) / 100)); apply(); });

      function done() {
        const c = document.createElement('canvas'); c.width = o.outW; c.height = o.outH;
        const x = c.getContext('2d'), k = o.outW / W, s = s0 * z;
        x.fillStyle = '#0e1218'; x.fillRect(0, 0, o.outW, o.outH);
        x.drawImage(img, ((W - iw * s) / 2 + tx) * k, ((H - ih * s) / 2 + ty) * k, iw * s * k, ih * s * k);
        const out = c.toDataURL(o.mime, o.q);
        bd.remove(); URL.revokeObjectURL(url);
        resolve(out);
      }
      function cancel() { bd.remove(); URL.revokeObjectURL(url); resolve(null); }
      bd.querySelector('.crp-ok').addEventListener('click', done);
      bd.querySelector('.crp-no').addEventListener('click', cancel);
      bd.addEventListener('click', (e) => { if (e.target === bd) cancel(); });
    };
    img.src = url;
  });
}

function cropImage(file, size, mode) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const x = c.getContext('2d');
      const sc = Math.min(img.width, img.height);
      const sx = (img.width - sc) / 2, sy = (img.height - sc) / 2;
      x.save();
      x.beginPath();
      if (mode === 'circle') x.arc(size / 2, size / 2, size / 2, 0, 7);
      else x.roundRect(0, 0, size, size, size * 0.22);
      x.clip();
      x.drawImage(img, sx, sy, sc, sc, 0, 0, size, size);
      x.restore();
      if (mode === 'sticker') {
        x.beginPath(); x.roundRect(5, 5, size - 10, size - 10, size * 0.22);
        x.lineWidth = 10; x.strokeStyle = '#ffffff'; x.stroke();
      }
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/png'));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function bannerFromFile(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const W = 900, H = 450;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d');
      const sr = img.width / img.height, tr = W / H;
      let sw = img.width, sh = img.height, sx = 0, sy = 0;
      if (sr > tr) { sw = img.height * tr; sx = (img.width - sw) / 2; } else { sh = img.width / tr; sy = (img.height - sh) / 2; }
      x.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function paintPreviews() {
  setTimeout(updateMeter, 0);
  const box = document.getElementById('mediaPreviews');
  if (box) {
    box.innerHTML = UI.composeMedia.map((s, i) => '<div class="mp">' +
      (isVidRef(s) ? '<video muted playsinline preload="metadata" data-mid="' + s + '"></video><span class="mp-vid">' + ICO.reel + '</span>' : '<img src="' + s + '" alt="">') +
      '<button type="button" data-act="delphoto" data-i="' + i + '" aria-label="مسح">×</button></div>').join('');
    hydrateMedia();
  }
}

async function addPhotos(files) {
  const list = Array.from(files || []).slice(0, 8 - UI.composeMedia.length);
  for (const f of list) {
    if (/^video\//.test(f.type)) {
      if (f.size > 45 * 1024 * 1024) { toast('الفيديو أكبر من ٤٥ ميجا — قصّر أو صغّر الفيديو'); continue; }
      try {
        const id = uid('mv');
        await MDB.put(id, f);
        UI.composeMedia.push('idbv:' + id);
      } catch (err) { toast('الفيديو مااتخزنش — جرّب فيديو أصغر'); }
    } else if (/^image\//.test(f.type)) {
      try { UI.composeMedia.push(await shrink(f)); } catch (err) { }
    }
  }
  paintPreviews();
}

function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const tries = [[1080, 0.82], [1080, 0.64], [920, 0.56], [780, 0.5], [640, 0.46]];
      let out = '';
      for (let k = 0; k < tries.length; k++) {
        const max = tries[k][0], q = tries[k][1];
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length * 0.75 <= 950000) break;
      }
      URL.revokeObjectURL(img.src);
      res(out);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; if (route().name === 'feed') render(); });
window.addEventListener('appinstalled', () => { deferredPrompt = null; toast('اتثبّت التطبيق'); });

/* ---------------- boot ---------------- */
load();

window.addEventListener('hashchange', () => {
  try { if (_prevHash && _prevHash !== location.hash) SCROLL_MEM[_prevHash] = window.scrollY || 0; _prevHash = location.hash; } catch (e) { }
  UI.svViews = null; UI.svAsk = null; UI.svPause = false;
  UI.sheetFor = null; UI.replyTo = null; UI.menuFor = null; UI.shareFor = null; UI.reportFor = null; UI.contactFor = null;
  if (UI.callOut || UI.callIn) { UI.callOut = null; UI.callIn = null; try { RING.stop(); } catch (e) { } }
  UI.storySheet = false; UI.musicPick = false; UI.storyUser = null; clearTimeout(window._svt);
  render();
});

/* ================= استوديو القصص ================= */
var SFILTERS = [['عادي', ''], ['دافئ', 'sepia(.35) saturate(1.3) hue-rotate(-10deg)'], ['بارد', 'saturate(1.1) hue-rotate(15deg) brightness(1.03)'], ['أبيض وأسود', 'grayscale(1)'], ['فينتج', 'sepia(.6) contrast(.9) brightness(1.05)'], ['حيوي', 'saturate(1.7) contrast(1.08)']];
var SFONTS = ["'Plex Arabic','Cairo',sans-serif", "'Cairo','Plex Arabic',sans-serif", "'Noto Naskh Arabic','Droid Naskh Arabic',serif"];
var SCOLORS = ['#ffffff', '#111111', '#cb808a', '#ccb381', '#57bb91', '#397ad0', '#a692d3', '#c7ac75'];
var SEMOJI = ['😀', '😂', '😍', '🥰', '😎', '🤩', '😮', '😢', '😡', '🙏', '👏', '💪', '🔥', '❤️', '💯', '✨', '🎉', '👀', '✅', '💰', '🛒', '📈', '🏆', '⭐', '🎁', '📣', '🔒', '🤝', '👍', '👌'];
var SED = null;

function canSeeStory(s) {
  const m = me();
  if (isPrivateLocked(user(s.userId))) return false;
  if (m && s.userId !== m.id) {
    if ((s.hidden || []).indexOf(m.id) >= 0) return false;
    if ((DB.mutedStories || []).indexOf(s.userId) >= 0) return false;
  }
  if (m && s.userId === m.id) return true;
  if (s.audience === 'followers' && !s.remote) {
    if (!m) return false;
    if (!followsUser(s.userId) && !isFriend(m.id, s.userId)) return false;
  }
  if (s.aud !== 'cf') return true;
  if (s.remote) return true; /* السيرفر بيفرض الجمهور */
  const a = user(s.userId);
  return !!(m && a && (a.cf || []).indexOf(m.id) >= 0);
}
function ovStyle(o) { return 'left:' + o.x + '%;top:' + o.y + '%;transform:translate(-50%,-50%) rotate(' + (o.r || 0) + 'deg) scale(' + (o.s || 1) + ')'; }
function pollPct(o) {
  const v = o.votes || {}, ks = Object.keys(v), a = ks.filter(k => v[k] === 0).length, b = ks.length - a, t = ks.length || 1;
  return [Math.round(a * 100 / t), Math.round(b * 100 / t), ks.length];
}
function ovInner(o, live, sid) {
  const m = me();
  if (o.t === 'text') return '<span class="ovt' + (o.bgp ? ' pill' : '') + '" style="color:' + o.c + ';font-family:' + SFONTS[o.f || 0] + ';' + (o.bgp ? 'background:' + (o.c === '#111111' ? 'rgba(255,255,255,.92)' : 'rgba(0,0,0,.55)') : 'text-shadow:0 2px 12px rgba(0,0,0,.45)') + '">' + esc(o.text).replace(/\n/g, '<br>') + '</span>';
  if (o.t === 'emoji') return '<span class="ove">' + o.e + '</span>';
  if (o.t === 'img') return '<img class="ovi" src="' + o.src + '" alt="">';
  if (o.t === 'time') return '<span class="ovtime">' + esc(o.text) + '</span>';
  if (o.t === 'm') { const u = user(o.u); return '<span class="ovm">@' + esc(u.username || u.name) + '</span>'; }
  if (o.t === 'poll') {
    const p = pollPct(o), mine = m && o.votes ? o.votes[m.id] : undefined, show = mine !== undefined || (m && sid && live && m.id === (DB.stories.find(x => x.id === sid) || {}).userId);
    const opt = (i, txt) => '<button class="po' + (mine === i ? ' me' : '') + '" ' + (live && sid ? 'data-act="poll-vote" data-sid="' + sid + '" data-oi="' + i + '"' : '') + ' style="--w:' + (show ? p[i] : 0) + '%"><span>' + esc(txt) + '</span>' + (show ? '<i>' + p[i] + '%</i>' : '') + '</button>';
    return '<div class="ovpoll"><b>' + esc(o.q) + '</b><div>' + opt(0, o.a) + opt(1, o.b) + '</div>' + (show ? '<small>' + p[2] + ' صوت</small>' : '') + '</div>';
  }
  if (o.t === 'q') return '<div class="ovq" ' + (live && sid ? 'data-act="q-open" data-sid="' + sid + '" data-oid="' + o.id + '"' : '') + '><b>' + esc(o.prompt) + '</b><span>' + ICO.send + ' اكتب ردك</span></div>';
  return '';
}
function ovHtml(o, live, sid) { return '<div class="ov ov-' + o.t + '" data-oid="' + o.id + '" style="' + ovStyle(o) + '">' + ovInner(o, live, sid) + '</div>'; }
function storyStage(s, live) {
  const bg = STORY_BGS[s.bg] || STORY_BGS[0], f = SFILTERS[s.flt || 0][1];
  let media = '';
  if (s.kind === 'video') { const pt0 = frameOfVideo(s.media) || _vtCache[s.media] || s.thumb || ''; media = '<video id="sv-video" playsinline preload="auto" data-mid="' + s.media + '" data-autoplay' + (pt0 ? ' poster="' + esc(pt0) + '"' : '') + ' style="' + (f ? 'filter:' + f + ';' : '') + mtCss(s.mt) + '"></video>'; }
  else if (s.kind === 'image') media = '<img class="sg-m" src="' + s.media + '" alt="" style="' + (f ? 'filter:' + f + ';' : '') + mtCss(s.mt) + '">';
  else if (!(s.ov || []).length) media = '<div class="sv-text">' + esc(s.text) + '</div>';
  return '<div class="sv-stage" style="' + (s.kind === 'text' ? 'background:linear-gradient(160deg,' + bg[0] + ',' + bg[1] + ')' : '') + '">' + media +
    (s.draw ? '<img class="sg-draw" src="' + s.draw + '" alt="">' : '') +
    (s.ov || []).map(o => ovHtml(o, live, s.id)).join('') + '</div>';
}

/* ---------- المحرر ---------- */
function studioOpen() {
  const m = me(); if (!m) { toast('سجّل دخول عشان تنشر قصة'); nav('#/auth'); return; }
  SED = { queue: [], cur: null, ov: [], strokes: [], flt: 0, bg: 0, kind: 'text', media: '', file: null, aud: 'all', pub: 'followers', tool: '', sel: null, color: '#ffffff', size: 8, objUrl: '' };
  studioPick();
}
function studioRoot() { let r = document.getElementById('sed'); if (!r) { r = document.createElement('div'); r.id = 'sed'; r.className = 'sed'; document.body.appendChild(r); } return r; }
function studioClose() {
  const r = document.getElementById('sed'); if (r) r.remove();
  if (SED && SED.objUrl) { try { URL.revokeObjectURL(SED.objUrl); } catch (e) { } }
  SED = null; render._keepScroll = true; render();
}
function studioPick() {
  const r = studioRoot();
  r.innerHTML = '<div class="sed-pick"><div class="sp-top"><button class="sp-x" data-sa="close" aria-label="إغلاق">' + ICO.close + '</button><b>إضافة إلى القصة</b><span style="width:40px"></span></div>' +
    '<div class="sp-row"><b>اختار</b><span>الكاميرا أو الصور أو فيديو</span></div>' +
    '<div class="sp-grid">' +
      '<label class="sp-c"><span>' + ICO.eye + '</span><em>الكاميرا</em><input type="file" id="stCam" accept="image/*" capture="environment" hidden></label>' +
      '<label class="sp-c"><span>' + ICO.photo + '</span><em>الصور</em><input type="file" id="stPhotos" accept="image/*" multiple hidden></label>' +
      '<label class="sp-c"><span>' + ICO.reel + '</span><em>فيديو</em><input type="file" id="stVid" accept="video/*" hidden></label>' +
      '<label class="sp-c"><span>' + ICO.music + '</span><em>موسيقى</em><input type="file" id="stAudio" accept="audio/*" hidden></label>' +
    '</div>' + audChip() + '<p class="sp-note">القصة بتفضل ٢٤ ساعة، من غير إساءة أو عري.</p>' +
    '<div class="sp-tabs"><button class="on" data-sa="gal">قصة</button><button data-sa="text"><i>Aa</i> نص</button></div></div>';
}
function studioStart(kind, media, file) {
  Object.assign(SED, { mt: null, kind, media: media || '', file: file || null, ov: [], strokes: [], flt: 0, bg: 0, tool: '', sel: null });
  studioEdit();
  if (kind === 'text') studioTextDlg(null);
}
function audChip() {
  const S = SED; if (!S || !S.audioFile) return '';
  return '<div class="se-aud"><span>' + ICO.music + '</span><em>' + esc(S.audioName || 'موسيقى') + '</em><button data-sa="audx" aria-label="شيل الصوت">' + ICO.close + '</button></div>';
}
function mtCss(mt) { return mt ? 'transform:translate(' + mt.x + '%,' + mt.y + '%) scale(' + mt.s + ') rotate(' + mt.r + 'deg);' : ''; }
function studioVidInit() {
  studioDrawRedraw();
  const v = document.getElementById('seVid'), S = SED; if (!v || !S) return;
  v.muted = !!S.vmute; v.volume = 1;
  const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; S.vmute = true; const b = document.getElementById('seMute'); if (b) b.innerHTML = ICO.volOff; v.play().catch(() => { }); });
}
function studioEdit() {
  setTimeout(studioVidInit, 60);
  const r = studioRoot(), S = SED;
  const bg = STORY_BGS[S.bg] || STORY_BGS[0], f = SFILTERS[S.flt][1];
  const med = S.kind === 'image' ? '<img class="sg-m" src="' + S.media + '" alt="" style="' + (f ? 'filter:' + f + ';' : '') + mtCss(S.mt) + '">' : S.kind === 'video' ? '<video class="sg-m" id="seVid" src="' + S.objUrl + '" autoplay loop playsinline style="' + (f ? 'filter:' + f + ';' : '') + mtCss(S.mt) + '"></video>' : '';
  r.innerHTML = '<div class="sed-edit">' +
    '<div class="se-top"><button class="se-b" data-sa="close" aria-label="إغلاق">' + ICO.close + '</button>' +
      (S.queue.length ? '<span class="se-q">' + (S.total - S.queue.length) + ' / ' + S.total + '</span>' : '<span></span>') +
      (S.kind === 'video' ? '<button class="se-b" id="seMute" data-sa="vmute" aria-label="الصوت">' + (S.vmute ? ICO.volOff : ICO.volOn) + '</button>' : '') + (S.kind === 'text' ? '<button class="se-b" data-sa="bg" aria-label="لون الخلفية"><i class="bgdot" style="background:linear-gradient(135deg,' + bg[0] + ',' + bg[1] + ')"></i></button>' : '<span></span>') + '</div>' +
    '<div class="se-mid"><div class="se-stage" id="seStage" style="' + (S.kind === 'text' ? 'background:linear-gradient(160deg,' + bg[0] + ',' + bg[1] + ')' : '') + '">' + med +
      '<canvas id="seDraw" class="' + (S.tool === 'draw' ? 'on' : '') + '" width="540" height="960"></canvas>' +
      '<div id="seOv">' + S.ov.map(o => ovHtml(o, false)).join('') + '</div>' +
      '<div class="se-trash" id="seTrash">' + ICO.close + '</div></div>' +
    '<div class="se-tools">' +
      '<button class="se-tb" data-sa="text" aria-label="نص"><b>Aa</b></button>' +
      '<button class="se-tb" data-sa="stickers" aria-label="ملصقات">' + ICO.sticker + '</button>' +
      '<button class="se-tb' + (S.tool === 'draw' ? ' on' : '') + '" data-sa="draw" aria-label="رسم"><i class="pen"></i></button>' +
      '<button class="se-tb' + (S.tool === 'filter' ? ' on' : '') + '" data-sa="filter" aria-label="فلاتر">' + ICO.star + '</button></div></div>' +
    (S.tool === 'draw' ? '<div class="se-sub"><button class="se-ch" data-sa="undo">تراجع</button>' + SCOLORS.map(c => '<button class="se-c' + (S.color === c ? ' on' : '') + '" data-sa="col" data-c="' + c + '" style="background:' + c + '"></button>').join('') + [5, 10, 18].map(z => '<button class="se-z' + (S.size === z ? ' on' : '') + '" data-sa="size" data-z="' + z + '"><i style="width:' + (z + 2) + 'px;height:' + (z + 2) + 'px"></i></button>').join('') + '<button class="se-ch pri" data-sa="done">تم</button></div>' : '') +
    (S.tool === 'filter' ? '<div class="se-sub flt">' + SFILTERS.map((x, i) => '<button class="se-ch' + (S.flt === i ? ' on' : '') + '" data-sa="flt" data-i="' + i + '">' + x[0] + '</button>').join('') + '<button class="se-ch pri" data-sa="done">تم</button></div>' : '') +
    (S.tool ? '' : audChip()) +
    (S.tool ? '' : '<div class="se-share">' +
      '<button class="se-s" style="flex:none;padding:0 16px" data-sa="audt">' + (S.pub === 'public' ? 'للكل' : 'للمتابعين') + '</button>' +
      '<button class="se-s" data-sa="pub" data-a="all"><span class="sa-av">' + avatar(me(), 'xs') + '</span>قصتك</button>' +
      '<button class="se-s cf" data-sa="pub" data-a="cf"><span class="sa-cf">' + ICO.star + '</span>الأصدقاء المقربين</button>' +
      '<button class="se-s go" data-sa="cfedit" aria-label="تعديل قائمة الأصدقاء المقربين">' + ICO.user + '</button></div>') +
  '</div>';
  studioDrawRedraw();
}
function studioDrawRedraw() {
  const c = document.getElementById('seDraw'); if (!c) return;
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.lineCap = 'round'; x.lineJoin = 'round';
  SED.strokes.forEach(s => { x.strokeStyle = s.c; x.lineWidth = s.z; x.beginPath(); s.p.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (s.p.length === 1) x.lineTo(s.p[0][0] + .1, s.p[0][1]); x.stroke(); });
}
function studioSheet(html, cls) {
  closeStudioSheet();
  const d = document.createElement('div'); d.id = 'seSheet'; d.className = 'se-sheet ' + (cls || ''); d.innerHTML = '<div class="se-bd" data-sa="sheetx"></div><div class="se-pn">' + html + '</div>';
  document.getElementById('sed').appendChild(d);
  return d;
}
function closeStudioSheet() { const d = document.getElementById('seSheet'); if (d) d.remove(); }
function studioTextDlg(oid) {
  const o = oid ? SED.ov.find(x => x.id === oid) : null, T = o || { c: '#ffffff', f: 0, bgp: false, text: '' };
  SED._td = { id: oid, c: T.c, f: T.f || 0, bgp: !!T.bgp };
  const d = studioSheet('<div class="td"><textarea id="tdText" rows="3" maxlength="160" placeholder="اكتب حاجة…">' + esc(T.text || '') + '</textarea>' +
    '<div class="td-r">' + SCOLORS.map(c => '<button class="se-c' + (T.c === c ? ' on' : '') + '" data-sa="tdc" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div>' +
    '<div class="td-r"><button class="se-ch" data-sa="tdf" data-i="0">عادي</button><button class="se-ch" data-sa="tdf" data-i="1">عريض</button><button class="se-ch" data-sa="tdf" data-i="2">نسخ</button><button class="se-ch" data-sa="tdp">خلفية</button><button class="se-ch pri" data-sa="tdok">تم</button></div></div>', 'td-sheet');
  setTimeout(() => { const t = document.getElementById('tdText'); if (t) t.focus(); }, 80);
}
function studioAdd(o) {
  o.id = uid('o'); o.x = 50; o.y = o.y || Math.min(78, 30 + SED.ov.length * 14); o.s = o.s || 1; o.r = 0;
  SED.ov.push(o); const host = document.getElementById('seOv'); if (host) host.insertAdjacentHTML('beforeend', ovHtml(o, false));
  return o;
}
function studioStickers() {
  const users = DB.users.filter(u => u.username).slice(0, 40);
  studioSheet('<div class="stk"><div class="stk-tabs"><button class="se-ch on" data-sa="stab" data-v="e">إيموجي</button><button class="se-ch" data-sa="stab" data-v="i">ملصقات</button><button class="se-ch" data-sa="stab" data-v="x">تفاعلية</button></div>' +
    '<div class="stk-b" id="stkB">' + stkTab('e') + '</div></div>');
}
function stkTab(v) {
  if (v === 'e') return '<div class="stk-g">' + SEMOJI.map(e => '<button data-sa="addE" data-e="' + e + '">' + e + '</button>').join('') + '</div>';
  if (v === 'i') { const mine = (me().stickers || []); return mine.length ? '<div class="stk-g img">' + mine.map((s, i) => '<button data-sa="addI" data-s="mine' + i + '">' + stickerThumb(s) + '</button>').join('') + '</div>' : '<div class="stk-x"><button data-act="sticker-new">' + ICO.plus + '<b>إنشاء ملصق</b></button></div>'; }
  return '<div class="stk-x"><button data-sa="addPoll">' + ICO.grid + '<b>استفتاء</b><small>سؤال وخيارين</small></button><button data-sa="addQ">' + ICO.comment + '<b>اسألني</b><small>الناس بترد عليك</small></button><button data-sa="addM">' + ICO.user + '<b>منشن</b><small>اذكر حساب</small></button><button data-sa="addT">' + ICO.bell + '<b>الوقت</b><small>الساعة دلوقتي</small></button></div>';
}
function studioPollDlg() {
  studioSheet('<div class="td"><input id="pQ" maxlength="60" placeholder="سؤال الاستفتاء"><input id="pA" maxlength="24" placeholder="الخيار الأول" value="أيوه"><input id="pB" maxlength="24" placeholder="الخيار التاني" value="لأ"><div class="td-r"><button class="se-ch pri" data-sa="pollok">إضافة</button></div></div>');
}
function studioQDlg() {
  studioSheet('<div class="td"><input id="qQ" maxlength="60" placeholder="اسألني أي حاجة" value="اسألني أي حاجة"><div class="td-r"><button class="se-ch pri" data-sa="qok">إضافة</button></div></div>');
}
function studioMentionDlg(q) {
  const m = me(), list = DB.users.filter(u => u.id !== m.id && u.username && (!q || (u.name + ' ' + u.username).toLowerCase().indexOf(q.toLowerCase()) >= 0)).slice(0, 8);
  const h = '<div class="td"><input id="mQ" placeholder="دوّر على حساب" value="' + esc(q || '') + '">' + list.map(u => '<button class="mrow" data-sa="addMu" data-u="' + u.id + '">' + avatar(u, 'xs') + '<span>' + esc(u.name) + '<small dir="ltr">@' + esc(u.username) + '</small></span></button>').join('') + '</div>';
  const pn = document.querySelector('#seSheet .se-pn');
  if (pn && document.getElementById('mQ')) { const lst = pn.querySelector('.td'); lst.outerHTML = h; const i = document.getElementById('mQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } else studioSheet(h);
}
function studioCfDlg() {
  const m = me(), cf = m.cf || [];
  studioSheet('<div class="td"><b class="cf-t">الأصدقاء المقربين</b><small class="cf-s">القصص اللي تنشرها ليهم بس، محدش غيرهم يشوفها.</small>' +
    ((function(){ const l = DB.users.filter(u => u.id !== m.id && u.username && !u.owner); const ow = ownerUser(); if (ow && ow.id !== m.id) { const i = l.findIndex(x=>x.id===ow.id); if (i>0){l.splice(i,1);l.unshift(ow);} } return l.slice(0,60); })().map(u => '<button class="mrow' + (cf.indexOf(u.id) >= 0 ? ' on' : '') + '" data-sa="cft" data-u="' + u.id + '">' + avatar(u, 'xs') + '<span>' + esc(u.name) + '<small dir="ltr">@' + esc(u.username) + '</small></span><i class="chk">' + ICO.check + '</i></button>').join('') || '<div class="empty">مفيش حسابات لسه.</div>') +
    '<div class="td-r"><button class="se-ch pri" data-sa="sheetx">تم</button></div></div>', 'cf-sheet');
}
function studioPublish(aud) {
  const m = me(), S = SED; if (!m) return;
  const texts = S.ov.map(o => o.text || o.q || o.prompt || (o.a ? o.a + ' ' + o.b : '')).join(' ');
  if (texts.trim() && modCheck(texts)) { violation('insult', 'القصة', texts); return; }
  if (aud === 'cf' && !(m.cf || []).length) { toast('ضيف أصدقاء مقربين الأول (زر الشخص)'); studioCfDlg(); return; }
  if (S.kind === 'text' && !S.ov.length && !S.audioFile) { toast('اكتب حاجة الأول'); return; }
  studioDrawRedraw();
  const draw = S.strokes.length ? document.getElementById('seDraw').toDataURL('image/png') : '';
  const base = { id: uid('s'), userId: m.id, kind: S.kind, mt: (S.kind !== 'text' && S.mt) ? S.mt : undefined, media: S.media || '', text: '', bg: S.bg, flt: S.flt, aud: aud, audience: S.pub || 'followers', ov: S.ov, draw: draw, likes: [], views: [], createdAt: now() };
  const done = () => {
    DB.stories = DB.stories || []; DB.stories.push(base); save();
    if (S.queue.length) { toast('اتنشرت ✅ — الصورة اللي بعدها'); studioNext(); }
    else { toast('اتنشرت قصتك ✅ — بتفضل ٢٤ ساعة'); studioClose(); }
  };
  const withAudio = (cb) => {
    if (!S.audioFile || typeof SYNC === 'undefined' || !SYNC.active()) { cb(); return; }
    const nm = S.audioName || 'موسيقى';
    (SYNC.checkText ? Promise.resolve(SYNC.checkText(nm, 'insult')) : Promise.resolve(true)).then(function (v) {
      if (v === 'severe' || v === false) { toast('خالفت الإرشادات — المحتوى اترفض'); return; }
      return SYNC.uploadAudio(S.audioFile).then(function (r) {
        if (r && r.ok) { base.music = { title: nm, path: r.path, duration: r.duration || 0 }; }
        else toast('الصوت ماترفعش، القصة هتنزل من غيره');
        cb();
      });
    });
  };
  if (S.kind === 'video') { const id = uid('mv'); MDB.put(id, S.file).then(() => { base.media = 'idbv:' + id; withAudio(done); }).catch(() => toast('الفيديو مااتخزنش')); }
  else withAudio(done);
}
function studioNext() {
  const f = SED.queue.shift(); if (!f) { studioClose(); return; }
  shrink(f).then(url => studioStart('image', url)).catch(() => { toast('الصورة مفتحتش'); studioNext(); });
}

document.addEventListener('change', e => {
  const t = e.target; if (!SED || !t.files || !t.files[0]) return;
  if (t.id === 'stPhotos' || t.id === 'stCam') { const fs = Array.from(t.files).slice(0, 10); SED.total = fs.length; SED.queue = fs.slice(); t.value = ''; studioNext(); }
  if (t.id === 'stAudio') {
    const f = t.files[0];
    if (f.size > 10 * 1024 * 1024) { toast('الملف أكبر من ١٠ ميجا'); t.value = ''; return; }
    SED.audioFile = f; SED.audioName = (f.name || 'موسيقى').replace(/\.[a-z0-9]+$/i, '').slice(0, 40);
    t.value = ''; toast('الصوت اتضاف — كمّل القصة'); studioPick();
    return;
  }
  if (t.id === 'stVid') {
    const f = t.files[0]; if (f.size > 45 * 1024 * 1024) { toast('الفيديو أكبر من ٤٥ ميجا'); return; }
    SED.total = 1; SED.queue = []; SED.objUrl = URL.createObjectURL(f); studioStart('video', '', f); t.value = '';
  }
});

document.addEventListener('click', e => {
  const el = e.target.closest && e.target.closest('[data-sa]'); if (!el || !SED) return;
  e.stopPropagation();
  const a = el.dataset.sa, S = SED, m = me();
  if (a === 'close') { studioClose(); return; }
  if (a === 'audx') { S.audioFile = null; S.audioName = ''; if (document.querySelector('.sed-pick')) studioPick(); else studioEdit(); return; }
  if (a === 'text') { if (document.querySelector('.sed-pick')) studioStart('text'); else studioTextDlg(null); return; }
  if (a === 'bg') { S.bg = (S.bg + 1) % STORY_BGS.length; studioEdit(); return; }
  if (a === 'sheetx') { closeStudioSheet(); return; }
  if (a === 'stickers') { studioStickers(); return; }
  if (a === 'draw') { S.tool = 'draw'; studioEdit(); return; }
  if (a === 'filter') { S.tool = 'filter'; studioEdit(); return; }
  if (a === 'done') { S.tool = ''; studioEdit(); return; }
  if (a === 'undo') { S.strokes.pop(); studioDrawRedraw(); return; }
  if (a === 'col') { S.color = el.dataset.c; studioEdit(); return; }
  if (a === 'size') { S.size = +el.dataset.z; studioEdit(); return; }
  if (a === 'flt') { S.flt = +el.dataset.i; const mm = document.querySelector('.se-stage .sg-m'); if (mm) mm.style.filter = SFILTERS[S.flt][1]; document.querySelectorAll('.se-sub.flt .se-ch[data-i]').forEach(b => b.classList.toggle('on', +b.dataset.i === S.flt)); return; }
  if (a === 'tdc') { S._td.c = el.dataset.c; document.querySelectorAll('.td .se-c').forEach(b => b.classList.toggle('on', b === el)); return; }
  if (a === 'tdf') { S._td.f = +el.dataset.i; const t = document.getElementById('tdText'); if (t) t.style.fontFamily = SFONTS[S._td.f]; return; }
  if (a === 'tdp') { S._td.bgp = !S._td.bgp; el.classList.toggle('on', S._td.bgp); return; }
  if (a === 'tdok') {
    const txt = (document.getElementById('tdText').value || '').trim(), T = S._td; closeStudioSheet();
    if (T.id) { const o = S.ov.find(x => x.id === T.id); if (o) { if (!txt) S.ov.splice(S.ov.indexOf(o), 1); else Object.assign(o, { text: txt, c: T.c, f: T.f, bgp: T.bgp }); } studioEdit(); }
    else if (txt) { studioAdd({ t: 'text', text: txt, c: T.c, f: T.f, bgp: T.bgp }); }
    return;
  }
  if (a === 'stab') { document.querySelectorAll('.stk-tabs .se-ch').forEach(b => b.classList.toggle('on', b === el)); document.getElementById('stkB').innerHTML = stkTab(el.dataset.v); return; }
  if (a === 'addE') { closeStudioSheet(); studioAdd({ t: 'emoji', e: el.dataset.e }); return; }
  if (a === 'addI') { closeStudioSheet(); const v = el.dataset.s; const src = v.indexOf('mine') === 0 ? (m.stickers || [])[+v.slice(4)] : v; if (src) studioAdd({ t: 'img', src }); return; }
  if (a === 'addPoll') { studioPollDlg(); return; }
  if (a === 'addQ') { studioQDlg(); return; }
  if (a === 'addM') { studioMentionDlg(''); return; }
  if (a === 'addT') { closeStudioSheet(); const d = new Date(); studioAdd({ t: 'time', text: d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }) }); return; }
  if (a === 'pollok') { const q = document.getElementById('pQ').value.trim(), A = document.getElementById('pA').value.trim(), B = document.getElementById('pB').value.trim(); if (!q || !A || !B) { toast('اكتب السؤال والخيارين'); return; } closeStudioSheet(); studioAdd({ t: 'poll', q, a: A, b: B, votes: {} }); return; }
  if (a === 'qok') { const q = document.getElementById('qQ').value.trim(); if (!q) { toast('اكتب السؤال'); return; } closeStudioSheet(); studioAdd({ t: 'q', prompt: q, answers: [] }); return; }
  if (a === 'addMu') { closeStudioSheet(); studioAdd({ t: 'm', u: el.dataset.u }); return; }
  if (a === 'cfedit') { studioCfDlg(); return; }
  if (a === 'cft') { const u = el.dataset.u; m.cf = m.cf || []; const i = m.cf.indexOf(u); if (i >= 0) m.cf.splice(i, 1); else m.cf.push(u); save(); el.classList.toggle('on', i < 0); return; }
  if (a === 'audt') { S.pub = S.pub === 'public' ? 'followers' : 'public'; el.textContent = S.pub === 'public' ? 'للكل' : 'للمتابعين'; return; }
  if (a === 'vmute') { S.vmute = !S.vmute; const v = document.getElementById('seVid'); if (v) { v.muted = !!S.vmute; v.volume = 1; v.play().catch(() => { }); } el.innerHTML = S.vmute ? ICO.volOff : ICO.volOn; return; }
  if (a === 'pub') { studioPublish(el.dataset.a); return; }
}, true);
document.addEventListener('input', e => { if (e.target.id === 'mQ') studioMentionDlg(e.target.value); });

/* سحب وتكبير وتدوير العناصر + الرسم */
(function () {
  let g = null;
  const stage = () => document.getElementById('seStage');
  const pt = (t, st) => { const r = st.getBoundingClientRect(); return [(t.clientX - r.left) / r.width * 100, (t.clientY - r.top) / r.height * 100]; };
  document.addEventListener('touchstart', e => {
    if (!SED) return; const st = stage(); if (!st) return;
    if (SED.tool === 'draw' && e.target.id === 'seDraw') {
      const c = e.target, r = c.getBoundingClientRect(), t = e.touches[0];
      const p = [(t.clientX - r.left) / r.width * c.width, (t.clientY - r.top) / r.height * c.height];
      SED.strokes.push({ c: SED.color, z: SED.size, p: [p] }); g = { draw: true }; studioDrawRedraw(); e.preventDefault(); return;
    }
    if (g && g.media && e.touches.length === 2) { const a = e.touches[0], b = e.touches[1], mt = SED.mt || { x: 0, y: 0, s: 1, r: 0 }; g = { media: true, el: g.el, pinch: true, d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, a0: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX), s0: mt.s, r0: mt.r }; e.preventDefault(); return; }
    const ovEl = e.target.closest && e.target.closest('#seOv .ov');
    if (!ovEl && SED.tool !== 'draw' && (SED.kind === 'image' || SED.kind === 'video') && e.target.closest && e.target.closest('#seStage')) {
      const mel = st.querySelector('.sg-m'); if (!mel) return;
      SED.mt = SED.mt || { x: 0, y: 0, s: 1, r: 0 };
      if (e.touches.length === 2) { const a = e.touches[0], b = e.touches[1]; g = { media: true, el: mel, pinch: true, d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, a0: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX), s0: SED.mt.s, r0: SED.mt.r }; }
      else { const rr = st.getBoundingClientRect(); g = { media: true, el: mel, x0: e.touches[0].clientX, y0: e.touches[0].clientY, mx: SED.mt.x, my: SED.mt.y, w: rr.width, h: rr.height }; }
      e.preventDefault(); return;
    }
    if (!ovEl) return;
    const o = SED.ov.find(x => x.id === ovEl.dataset.oid); if (!o) return;
    if (e.touches.length === 2) {
      const a = e.touches[0], b = e.touches[1];
      g = { o, el: ovEl, pinch: true, d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), a0: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX), s0: o.s || 1, r0: o.r || 0 }; return;
    }
    const p = pt(e.touches[0], st); g = { o, el: ovEl, dx: o.x - p[0], dy: o.y - p[1], moved: false, t0: Date.now() };
  }, { passive: false });
  document.addEventListener('touchmove', e => {
    if (!g || !SED) return; const st = stage(); if (!st) return;
    if (g.media) {
      e.preventDefault(); const mt = SED.mt;
      if (e.touches.length === 2 && g.pinch) { const a = e.touches[0], b = e.touches[1]; mt.s = Math.max(.5, Math.min(5, g.s0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / g.d0)); mt.r = Math.round(g.r0 + (Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) - g.a0) * 180 / Math.PI); }
      else if (e.touches.length === 1 && !g.pinch) { mt.x = Math.round((g.mx + (e.touches[0].clientX - g.x0) / g.w * 100) * 10) / 10; mt.y = Math.round((g.my + (e.touches[0].clientY - g.y0) / g.h * 100) * 10) / 10; }
      g.el.style.transform = 'translate(' + mt.x + '%,' + mt.y + '%) scale(' + mt.s + ') rotate(' + mt.r + 'deg)'; return;
    }
    if (g.draw) { const c = document.getElementById('seDraw'), r = c.getBoundingClientRect(), t = e.touches[0]; SED.strokes[SED.strokes.length - 1].p.push([(t.clientX - r.left) / r.width * c.width, (t.clientY - r.top) / r.height * c.height]); studioDrawRedraw(); e.preventDefault(); return; }
    e.preventDefault();
    if (g.pinch && e.touches.length === 2) {
      const a = e.touches[0], b = e.touches[1];
      g.o.s = Math.max(.4, Math.min(4, g.s0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / g.d0));
      g.o.r = Math.round(g.r0 + (Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) - g.a0) * 180 / Math.PI);
      g.el.style.cssText = ovStyle(g.o); return;
    }
    if (e.touches.length === 1 && !g.pinch) {
      const p = pt(e.touches[0], st); g.moved = true;
      g.o.x = Math.max(0, Math.min(100, p[0] + g.dx)); g.o.y = Math.max(0, Math.min(100, p[1] + g.dy));
      g.el.style.cssText = ovStyle(g.o);
      document.getElementById('seTrash').classList.add('show');
      document.getElementById('seTrash').classList.toggle('hot', g.o.y > 88);
    }
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!g || !SED) return;
    if (e.touches.length) return;
    const tr = document.getElementById('seTrash'); if (tr) tr.classList.remove('show', 'hot');
    if (g.draw || g.media) { g = null; return; }
    if (g.o && g.moved && g.o.y > 88) { SED.ov.splice(SED.ov.indexOf(g.o), 1); g.el.remove(); }
    else if (g.o && !g.moved && !g.pinch && Date.now() - g.t0 < 350 && g.o.t === 'text') studioTextDlg(g.o.id);
    g = null;
  }, { passive: true });
})();

render();
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}

/* ثبات الشاشة: منع تكبير الصفحة بالقرص */
['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));
document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });

/* نقاط الكاروسيل */
document.addEventListener('scroll', e => {
  const t = e.target; if (!t || !t.classList || !t.classList.contains('mcar-track')) return;
  const w = t.clientWidth || 1, i = Math.round(Math.abs(t.scrollLeft) / w), c = t.parentNode;
  const b = c.querySelector('.mcar-n b'); if (b) b.textContent = i + 1;
  c.querySelectorAll('.mcar-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
}, true);

/* عارض الصور: تكبير بالقرص جوه العارض بس */
(function () {
  let Z = { s: 1, x: 0, y: 0 }, p0 = null, d0 = 0, s0 = 1, last = 0, sw = null;
  const img = () => document.querySelector('.lb-img');
  const apply = () => { const i = img(); if (i) i.style.transform = 'translate(' + Z.x + 'px,' + Z.y + 'px) scale(' + Z.s + ')'; };
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const inStage = e => e.target.closest && e.target.closest('.lb-stage');
  document.addEventListener('touchstart', e => {
    if (!inStage(e)) return;
    if (e.touches.length === 2) { d0 = dist(e.touches); s0 = Z.s; sw = null; return; }
    const t = e.touches[0]; p0 = { x: t.clientX, y: t.clientY, zx: Z.x, zy: Z.y }; sw = { x: t.clientX, dx: 0 };
    const nw = Date.now();
    if (nw - last < 300) { if (Z.s > 1.05) Z = { s: 1, x: 0, y: 0 }; else Z.s = 2.6; apply(); sw = null; }
    last = nw;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!inStage(e)) return;
    if (e.touches.length === 2 && d0) { Z.s = Math.max(1, Math.min(5, s0 * dist(e.touches) / d0)); apply(); e.preventDefault(); return; }
    if (e.touches.length === 1 && p0) {
      const t = e.touches[0];
      if (Z.s > 1.02) { Z.x = p0.zx + (t.clientX - p0.x); Z.y = p0.zy + (t.clientY - p0.y); apply(); }
      else if (sw) sw.dx = t.clientX - sw.x;
    }
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (!document.querySelector('.lb')) { Z = { s: 1, x: 0, y: 0 }; return; }
    if (e.touches.length === 0) {
      d0 = 0;
      if (Z.s < 1.05) { Z = { s: 1, x: 0, y: 0 }; apply(); }
      if (sw && Math.abs(sw.dx) > 70 && Z.s === 1) { const rtl = sw.dx > 0; sw = null; const b = document.querySelector(rtl ? '.lb-next' : '.lb-prev'); Z = { s: 1, x: 0, y: 0 }; if (b) b.click(); }
      p0 = null; sw = null;
    }
  }, { passive: true });
  new MutationObserver(() => { Z = { s: 1, x: 0, y: 0 }; }).observe(document.getElementById('app'), { childList: true });
})();

/* دبل تاب = قلب كبير (زي إنستجرام) */
(function () {
  let lt = 0, lx = 0, ly = 0;
  document.addEventListener('touchend', e => {
    const t = e.changedTouches && e.changedTouches[0]; if (!t || e.touches.length) return;
    const tg = e.target.closest && e.target.closest('.mcar-s, .reel-tap');
    if (!tg) { lt = 0; return; }
    const n = Date.now();
    if (n - lt < 300 && Math.hypot(t.clientX - lx, t.clientY - ly) < 40) {
      lt = 0; UI._dtAt = n;
      const host = tg.closest('.post, .lc, article, .reel, .card') || document;
      const btn = host.querySelector('[data-act="like"]');
      if (btn && me()) { if (!btn.classList.contains('on')) btn.click(); burst(t.clientX, t.clientY); }
      else if (btn) { toast('سجّل دخول عشان تتفاعل'); }
    } else { lt = n; lx = t.clientX; ly = t.clientY; }
  }, { passive: true });
  window.burst = function (x, y) {
    const h = document.createElement('div'); h.className = 'bigheart'; h.style.left = x + 'px'; h.style.top = y + 'px'; h.innerHTML = ICO.heartOn;
    document.body.appendChild(h); setTimeout(() => h.remove(), 900);
  };
})();

try { if (window.SouqNative && !localStorage.getItem('souq_notif_asked') && me()) { localStorage.setItem('souq_notif_asked', '1'); setTimeout(() => { try { SouqNative.askNotif(); } catch (e) { } }, 6000); } } catch (e) { }
window.addEventListener('focus', () => { try { refreshPerms(); } catch (e) { } });

document.addEventListener('click', function (e) { const b = e.target.closest && e.target.closest('[data-cv="rm"]'); if (!b) return; const m = me(); if (m) { m.banner = ''; save(); toast('اتشال الغلاف'); render._keepScroll = true; render(); } });

document.addEventListener('input', function (e) {
  const t = e.target; if (!t || !t.getAttribute || !t.getAttribute('data-uncheck')) return;
  const v = t.value.trim().replace(/^@/, '').toLowerCase(); let h = t.parentNode.querySelector('.un-h');
  if (!h) { h = document.createElement('small'); h.className = 'un-h'; t.parentNode.appendChild(h); }
  if (!v) { h.textContent = ''; return; }
  const mm0 = me(), ok = /^[a-z0-9._]{3,20}$/.test(v), taken = ok && DB.users.some(x => x.username === v && (!mm0 || x.id !== mm0.id));
  h.textContent = !ok ? 'غير صالح' : taken ? 'مستخدم' : 'متاح'; h.className = 'un-h ' + (ok && !taken ? 'ok' : 'bad');
});


/* multi-select chats: long-press */
(function () {
  let t = null, fired = false;
  const rowOf = e => e.target && e.target.closest ? e.target.closest('.chat-row[data-cid]') : null;
  function toggle(cid) {
    const a = window.CHAT_SEL = window.CHAT_SEL || [], i = a.indexOf(cid);
    if (i >= 0) a.splice(i, 1); else a.push(cid);
    if (!a.length) window.CHAT_MOVE = false;
    render._keepScroll = true; render();
  }
  function start(e) { const r = rowOf(e); if (!r) return; fired = false; clearTimeout(t); t = setTimeout(function () { fired = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (x) { } toggle(r.dataset.cid); }, 480); }
  function stop() { clearTimeout(t); }
  document.addEventListener('touchstart', start, { passive: true });
  document.addEventListener('mousedown', start);
  ['touchend', 'touchmove', 'touchcancel', 'mouseup', 'mouseleave'].forEach(n => document.addEventListener(n, stop, { passive: true }));
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (e.target && e.target.tagName === 'IMG') e.preventDefault(); });
  document.addEventListener('click', function (e) {
    const r = rowOf(e); if (!r) return;
    if (fired) { fired = false; e.preventDefault(); e.stopPropagation(); return; }
    if ((window.CHAT_SEL || []).length) { e.preventDefault(); e.stopPropagation(); toggle(r.dataset.cid); }
  }, true);
})();

document.addEventListener('input', function (e) {
  const t = e.target; if (!t || t.name !== 'body') return; const f = t.closest && t.closest('.cf-pill'); if (f) f.classList.toggle('has', !!t.value.trim());
});

/* top bar: visible only at the very top of the page */
(function () {
  let ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      document.body.classList.toggle('tb-hide', (window.scrollY || 0) > 6);
      ticking = false;
    });
  }, { passive: true });
})();

/* bottom nav: auto-hide while scrolling down on market/social, back on scroll up or at top */
(function () {
  let lastY = 0, ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (!document.body.classList.contains('nb-auto')) return;
      const y = window.scrollY || 0;
      const dy = y - lastY;
      if (y < 60 || dy < -6) document.body.classList.remove('nb-hide');
      else if (dy > 6) document.body.classList.add('nb-hide');
      lastY = y;
    });
  }, { passive: true });
})();

/* ---------- التقييمات ---------- */
function starsRow(n, cls) { return '<div class="stars ' + (cls || '') + '">' + [1, 2, 3, 4, 5].map(i => '<span class="' + (n >= i ? 'f' : '') + '">' + ICO.star + '</span>').join('') + '</div>'; }
function rateSheet() {
  if (!UI.rateFor) return '';
  const u = user(UI.rateFor); if (!u) return '';
  const st = UI.rateStars || 0;
  return '<div class="sheet-backdrop rp-bd" data-act="rate-close"></div><div class="tour rp" role="dialog"><h3>قيّم ' + esc(u.name) + '</h3>' +
    '<div class="stars rate-stars">' + [1, 2, 3, 4, 5].map(i => '<button type="button" class="' + (st >= i ? 'f' : '') + '" data-act="rate-star" data-v="' + i + '">' + ICO.star + '</button>').join('') + '</div>' +
    '<form data-form="rate-send" data-id="' + u.id + '"><textarea name="text" rows="3" maxlength="300" placeholder="اكتب هنا…"></textarea>' +
    '<button class="btn btn-primary btn-block" type="submit" style="margin-top:8px">نشر</button></form></div>';
}
function reviewCard(r, u, m) {
  const f = user(r.fromId), hearts = r.hearts || [], hearted = m && hearts.indexOf(m.id) >= 0;
  return '<div class="card" style="margin-top:10px">' +
    '<div style="display:flex;align-items:center;gap:8px">' + (f ? '<a href="#/u/' + (f.username || f.id) + '" style="display:flex;align-items:center;gap:8px;color:inherit;text-decoration:none">' + avatar(f, 'sm') + '<b>' + esc(f.name) + '</b></a>' : '<b>حساب محذوف</b>') + '<span class="rl" style="margin-inline-start:auto">' + timeAgo(r.at) + '</span></div>' +
    '<div style="margin-top:6px">' + starsRow(r.stars) + '</div>' +
    (r.text ? '<p style="margin:6px 0 0;line-height:1.8">' + esc(r.text) + '</p>' : '') +
    '<div style="display:flex;align-items:center;gap:10px;margin-top:8px">' +
      '<button class="heart-btn' + (hearted ? ' on' : '') + '" data-act="rev-heart" data-id="' + r.id + '">' + (hearted ? ICO.heartOn : ICO.heart) + (hearts.length ? '<span>' + hearts.length + '</span>' : '') + '</button>' +
    '</div>' +
    (r.reply ? '<div class="note" style="margin-top:8px"><b>رد ' + esc(u.name) + ':</b> ' + esc(r.reply) + '</div>' : (m && m.id === u.id ? '<form data-form="rev-reply" data-id="' + r.id + '" style="margin-top:8px;display:flex;gap:6px"><input name="reply" maxlength="200" placeholder="اكتب هنا…" style="flex:1" required><button class="btn btn-line btn-sm" type="submit">رد</button></form>' : '')) +
    '</div>';
}
function viewReviews(uid2) {
  const u = user(uid2), m = me();
  if (!u) return '<div class="wrap"><div class="card empty" style="margin-top:16px">الحساب ده مش موجود.</div></div>';
  const rs = ratingsOf(u.id).slice().sort((a, b) => b.at - a.at), avg = avgRating(u.id), lv = levelOf(u.id), nextTh = nextLevelAt(u.id);
  const isMe = m && m.id === u.id;
  return '<div class="wrap" style="padding-top:16px">' +
    '<a href="#/u/' + (u.username || u.id) + '" class="backlink">' + ICO.back + ' ' + esc(u.name) + '</a>' +
    '<h2 class="h2" style="margin-top:10px">التقييمات</h2>' +
    '<div class="card" style="text-align:center;padding:18px">' +
      '<div style="display:flex;justify-content:center">' + starsRow(Math.round(avg || 0), 'lg') + '</div>' +
      (avg != null ? '<div style="margin-top:4px"><b>' + avg.toFixed(1) + '</b> · ' + rs.length + ' تقييم</div>' : '<div class="rl" style="margin-top:4px">لسه مفيش تقييمات</div>') +
      (lv ? '<div style="margin-top:8px"><span class="pf-lvl lv' + Math.min(lv, 4) + '">' + ICO.star + ' المستوى ' + lv + '</span></div>' : '') +
      '<div class="rl" style="margin-top:8px">' + (lv ? 'المستوى الجاي عند ' + nextTh + ' تقييم' : 'أول مستوى عند 50 تقييم') + '</div>' +
      (isMe ? '<button class="btn btn-line btn-sm" style="margin-top:10px" data-act="copy-reviews" data-id="' + u.id + '">' + ICO.share + ' لينك التقييمات</button>' : (m ? '<button class="btn btn-primary btn-sm" style="margin-top:10px" data-act="rate-open" data-id="' + u.id + '">' + ICO.star + ' قيّم</button>' : '')) +
    '</div>' +
    rs.map(r => reviewCard(r, u, m)).join('') +
    '</div>';
}
document.addEventListener('submit', function (e) {
  const f = e.target; if (!f || !f.dataset) return;
  const kind = f.dataset.form;
  if (kind !== 'rate-send' && kind !== 'rev-reply') return;
  e.preventDefault();
  const m = me(); if (!m) { toast('سجّل دخول الأول.'); return; }
  const d = objFrom(new FormData(f));
  if (kind === 'rate-send') {
    const stars = UI.rateStars || 0;
    if (!stars) { toast('اختار النجوم الأول'); return; }
    const uid2 = f.dataset.id;
    if (uid2 === m.id) { toast('مش هينفع'); return; }
    DB.ratings.push({ id: uid('rt'), userId: uid2, fromId: m.id, stars: stars, text: (d.text || '').trim(), at: now(), hearts: [], reply: '' });
    UI.rateFor = null; UI.rateStars = 0;
    save(); toast('اتنشر'); render(); return;
  }
  const rr = DB.ratings.find(x => x.id === f.dataset.id); if (!rr) return;
  if (rr.userId !== m.id) return;
  rr.reply = (d.reply || '').trim().slice(0, 200);
  save(); render._keepScroll = true; render();
});

/* ---------------- groups (local logic) ---------------- */
function groupsAll() { DB.groups = DB.groups || []; return DB.groups; }
function groupById(gid) { return groupsAll().find(g => g.id === gid) || null; }
function inGroup(g, uid2) { return !!g && (g.members || []).indexOf(uid2) >= 0; }
/* خصوصية الإضافة للجروبات: اللي مختار «باللينك بس» ميتضافش، بنبعتله لينك */
function grpAddBlocked(uid2) { const u = user(uid2); return !!(u && u.groupAdd === 'link'); }
function grpSkippedOf(res) {
  var d = res && res.data;
  if (Array.isArray(d)) d = d[0];
  if (!d || typeof d !== 'object') return [];
  var s = d.skipped || d.skipped_users || (d.result && d.result.skipped) || [];
  return Array.isArray(s) ? s : [];
}
function grpSendInviteLink(g, blocked, bySetting) {
  if (bySetting) { blocked.forEach(function (x) { var i = g.members ? g.members.indexOf(x) : -1; if (i >= 0) g.members.splice(i, 1); }); save(); }
  const names = blocked.map(function (x) { const u = user(x); return (u && u.name) || ''; }).filter(Boolean).join('، ');
  if (bySetting) {
    toast('مش بيتضافوا للجروب — بيقدر ينضم بلينك بس. اللينك اتنسخ');
  }
  const code = g.code || ('g' + String(g.id).slice(-6));
  const ln = location.origin + location.pathname + '#/join/' + code;
  try { navigator.clipboard.writeText(ln).then(function () { toast('اتنسخ لينك الجروب — ابعته لـ ' + names); }, function () { toast(ln); }); } catch (e) { toast(ln); }
}
function isGrpAdmin(g, uid2) { return !!g && (g.owner === uid2 || (g.admins || []).indexOf(uid2) >= 0); }
function myGroups() { const m = me(); return m ? groupsAll().filter(g => inGroup(g, m.id)) : []; }
function gInitials(n) { const p = String(n || '').trim().split(/\s+/); return ((p[0] || '').slice(0, 1) + (p[1] ? p[1].slice(0, 1) : '')) || '?'; }
function groupAvatar(g, cls) {
  const h = (parseInt(hash(g.id).slice(1, 4), 36) % 360);
  if (g.photo) return '<img class="gav ' + (cls || '') + '" src="' + g.photo + '" alt="">';
  return '<span class="gav ' + (cls || '') + '" style="background:hsl(' + h + ' 36% 32%)">' + esc(gInitials(g.name)) + '</span>';
}
function grpLast(g) { return g.messages && g.messages.length ? g.messages[g.messages.length - 1] : null; }
function grpPreview(g) { const l = grpLast(g); if (!l) return 'مفيش رسايل لسه'; if (l.removed) return 'رسالة محذوفة'; const u = user(l.from); return (u ? u.name.split(' ')[0] + ': ' : '') + String(l.body || '').slice(0, 50); }
function grpTime(g) { const l = grpLast(g); return timeAgo(l ? l.at : g.createdAt); }
function grpMuted(g, uid2) { return !!(g.mute && g.mute[uid2]); }

function groupsBlock(m) {
  const gs = myGroups().slice().sort((a, b) => ((grpLast(b) || {}).at || b.createdAt) - ((grpLast(a) || {}).at || a.createdAt));
  return '<div class="grp-sec">' +
    '<div class="grp-hd">' + (gs.length ? '<b>الجروبات</b>' : '<span></span>') + '<button class="chip grp-add" data-act="grp-new">' + ICO.plus + ' جروب جديد</button></div>' +
    (gs.length ? '<div class="card pad0">' + gs.map(g =>
      '<a class="chat-row grp-row" href="#/group/' + g.id + '">' + groupAvatar(g) +
      '<div class="grow"><div class="pname">' + esc(g.name) + (grpMuted(g, m.id) ? '<span class="gmin">' + ICO.volOff + '</span>' : '') + '</div>' +
      '<div class="ptime">' + esc(grpPreview(g)) + '</div></div>' +
      '<div class="ptime">' + grpTime(g) + '</div></a>').join('') + '</div>' : '') +
  '</div>';
}

function grpInfoPanel(g, m) {
  const adm = isGrpAdmin(g, m.id);
  const rows = (g.members || []).map(uid2 => {
    const u = user(uid2); if (!u) return '';
    const isAdm = g.owner === uid2 || (g.admins || []).indexOf(uid2) >= 0;
    return '<div class="list-item grp-mem">' + avatar(u, 'sm') +
      '<div class="grow"><div class="ttl">' + esc(u.name) + (uid2 === m.id ? ' (انت)' : '') + '</div>' +
      '<div class="sub">' + (g.owner === uid2 ? 'المالك' : isAdm ? 'أدمن' : 'عضو') + '</div>' +
      ((g.bios || {})[uid2] && uid2 !== m.id ? '<div class="grp-bio">' + esc((g.bios || {})[uid2]) + '</div>' : '') +
      (uid2 === m.id ? '<div class="grp-bio-ed"><input id="grpBio" maxlength="80" value="' + esc((g.bios || {})[m.id] || '') + '" placeholder="نبذة قصيرة عنك"><button class="btn btn-line btn-sm" data-act="grp-bio-save" data-id="' + g.id + '">حفظ</button></div>' : '') +
      '</div>' +
      (adm && uid2 !== m.id && g.owner !== uid2 ? '<div class="gm-btns"><button class="btn btn-ghost btn-sm" data-act="grp-adm" data-id="' + g.id + '|' + uid2 + '">' + (isAdm ? 'إلغاء الأدمن' : 'ترقية لأدمن') + '</button><button class="btn btn-ghost btn-sm dng" data-act="grp-kick" data-id="' + g.id + '|' + uid2 + '">إزالة</button></div>' : '') +
    '</div>';
  }).join('');
  return '<div class="cp-info grp-info"><div class="grp-mem-hd">الأعضاء (' + (g.members || []).length + ')</div>' + rows +
    (adm ? '<button class="btn btn-line btn-block" style="margin-top:10px" data-act="grp-add" data-id="' + g.id + '">' + ICO.plus + ' إضافة أعضاء</button>' : '') + '</div>';
}

function viewGroup(id) {
  const m = me(); if (!m) return gate('الجروبات', 'سجّل دخول الأول.');
  const g = groupById(id);
  if (!g) return '<div class="wrap"><div class="card empty" style="margin-top:16px">الجروب مش موجود.</div></div>';
  if (!inGroup(g, m.id)) return '<div class="wrap"><div class="card empty" style="margin-top:16px">انت مش عضو في الجروب ده.</div></div>';
  const adm = isGrpAdmin(g, m.id), closed = !!g.closed, muted = grpMuted(g, m.id);
  const menu = UI.grpMenu === g.id;
  const pin = g.pinned ? (g.messages || []).find(x => x.id === g.pinned) : null;
  const th = (g.messages || []).length ? chatThreadHTML(g, m, true) : '<div class="grp-empty">مفيش رسايل لسه</div>';
  return '<div class="chatpg grppg">' +
    '<div class="cp-head"><a href="#/chats" class="cp-back" aria-label="رجوع">' + ICO.back + '</a>' +
      '<button class="avlink gav-btn" data-act="grp-info" data-id="' + g.id + '">' + groupAvatar(g) + '</button>' +
      '<div class="grow"><div class="pname">' + esc(g.name) + '</div><div class="ptime">' + (g.members || []).length + ' عضو' + (closed ? ' · مقفول' : '') + '</div></div>' +
      '<button class="cp-menu' + (menu ? ' on' : '') + '" data-act="grp-menu" data-id="' + g.id + '" aria-label="القائمة">' + ICO.more + '</button></div>' +
    (menu ? '<div class="cp-pop">' +
      '<button data-act="grp-info" data-id="' + g.id + '">' + ICO.user + ' الأعضاء</button>' +
      (adm ? '<button data-act="grp-edit" data-id="' + g.id + '">' + ICO.gear + ' تعديل الجروب</button><button data-act="grp-add" data-id="' + g.id + '">' + ICO.plus + ' إضافة أعضاء</button><button data-act="grp-invite" data-id="' + g.id + '">' + ICO.share + ' لينك الدعوة</button>' : '') +
      (adm ? '<button data-act="grp-reqs" data-id="' + g.id + '">' + ICO.user + ' طلبات الانضمام</button>' : '') +
      '<button data-act="grp-mute" data-id="' + g.id + '">' + (muted ? ICO.volOn + ' إلغاء الكتم' : ICO.volOff + ' كتم') + '</button>' +
      (adm ? '<button data-act="grp-close" data-id="' + g.id + '">' + ICO.lock + ' ' + (closed ? 'فتح الجروب' : 'قفل الجروب') + '</button>' : '') +
      '<button class="dng" data-act="grp-leave" data-id="' + g.id + '">' + ICO.trash + ' مغادرة</button>' +
    '</div>' : '') +
    (UI.grpInfo === g.id ? grpInfoPanel(g, m) : '') +
    (pin ? '<button class="grp-pin" data-act="grp-pin-jump" data-id="' + g.id + '|' + pin.id + '">' + ICO.bookmark + '<span>' + esc(String(pin.body || '').slice(0, 70)) + '</span></button>' : '') +
    '<div class="thread cp-thread" data-gid="' + g.id + '">' + th + '</div>' +
    '<div class="cp-comp">' +
      (closed && !adm ? '<div class="cp-note">الجروب مقفول.</div>' :
        (UI.voiceChat === g.id
          ? '<div class="vrec2"><button class="vr-x" data-act="voice-cancel" aria-label="إلغاء">' + ICO.trash + '</button>' +
            '<span class="vdot' + (_vrPaused ? ' paused' : '') + '"></span><b id="vtime">0:00</b><div class="vr-live" id="vlive">' + '<i></i>'.repeat(30) + '</div>' +
            '<button class="vr-p" data-act="voice-pause" aria-label="إيقاف مؤقت">' + (_vrPaused ? ICO.play : ICO.pause) + '</button>' +
            '<button class="vr-s" data-act="voice-stop" aria-label="إرسال">' + ICO.send + '</button></div>'
          : stickerTray(g) +
            '<form class="grp-comp" data-form="grp-msg" data-grp="' + g.id + '">' +
            '<button class="cstick" type="button" data-act="stickers" aria-label="ملصقات">' + ICO.sticker + '</button>' +
            '<button class="grp-send grp-mic" type="button" data-act="chat-attach" aria-label="صورة أو فيديو">' + ICO.photo + '</button>' +
            '<input name="body" placeholder="اكتب رسالة…" maxlength="500" autocomplete="off"><button class="grp-send" type="submit" aria-label="إرسال">' + ICO.send + '</button>' +
            '<button class="grp-send grp-mic" type="button" data-act="voice-rec" data-chat="' + g.id + '" aria-label="رسالة صوتية">' + ICO.mic + '</button></form>')) +
    '</div></div>';
}

function viewJoin(code) {
  const m = me(); if (!m) return gate('دعوة للجروب', 'سجّل دخول الأول.');
  code = String(code || '');
  const g = groupsAll().find(x => x.code === code || x.id === code);
  if (g) {
    if (inGroup(g, m.id)) { nav('#/group/' + g.id); return ''; }
    const needs = !!(grpSet(g).join_approval || grpSet(g).invite_requires_approval);
    return '<div class="wrap" style="padding-top:16px"><div class="card grp-join">' + groupAvatar(g, 'lg') +
      '<h2 class="h2">' + esc(g.name) + '</h2><p class="sub">' + (g.members || []).length + ' عضو' + (needs ? ' · الانضمام بموافقة الأدمن' : '') + '</p>' +
      '<button class="btn btn-primary btn-block" data-act="grp-join" data-id="' + esc(code) + '">' + (needs ? 'اطلب الانضمام' : 'انضمام') + '</button></div></div>';
  }
  const pv = UI.joinPv;
  if (pv === undefined && typeof SYNC !== 'undefined' && SYNC.active()) {
    UI.joinPv = null; UI.joinCode = code;
    SYNC.groupInvitePreview(code).then(function (r) {
      if (UI.joinCode !== code) return;
      UI.joinPv = (r.ok && r.data) ? r.data : false;
      render._keepScroll = true; render();
    });
    return '<div class="wrap"><div class="card empty" style="margin-top:16px">بنجيب الدعوة…</div></div>';
  }
  if (pv && pv.group_id) {
    const mine = pv.my_status && pv.my_status !== 'none' && pv.my_status !== 'rejected';
    return '<div class="wrap" style="padding-top:16px"><div class="card grp-join">' +
      (pv.avatar_url ? '<img class="gav lg" src="' + esc(pv.avatar_url) + '" alt="">' : '<div class="gav lg">' + esc(String(pv.name || '؟').slice(0, 1)) + '</div>') +
      '<h2 class="h2">' + esc(pv.name || '') + '</h2><p class="sub">' + (pv.members || 0) + ' عضو' + (pv.needs_approval ? ' · الانضمام بموافقة الأدمن' : '') + '</p>' +
      (mine ? '<div class="note">' + (pv.my_status === 'pending' ? 'طلبك مستني موافقة الأدمن.' : 'انت عضو بالفعل.') + '</div>'
        : '<button class="btn btn-primary btn-block" data-act="grp-join" data-id="' + esc(code) + '">' + (pv.needs_approval ? 'اطلب الانضمام' : 'انضمام') + '</button>') +
      '</div></div>';
  }
  return '<div class="wrap"><div class="card empty" style="margin-top:16px">اللينك مش شغال.</div></div>';
}

function grpSheets() {
  let out = '';
  if (UI.grpNew) out += grpNewSheet();
  if (UI.grpEdit) out += grpEditSheet();
  if (UI.grpReqs) out += grpReqSheet();
  if (UI.qmenu) out += qSheet();
  if (UI.grpMsg) out += grpMsgSheet();
  return out;
}
function grpNewSheet() {
  const m = me(); if (!m) return '';
  const g = (typeof UI.grpNew === 'string' && UI.grpNew !== 'new') ? groupById(UI.grpNew) : null;
  const pool = (friendsOf(m.id) || []).concat(followersOf(m.id) || []).filter((u, i, arr) => arr.findIndex(x => x.id === u.id) === i && u.id !== m.id && !u.demo && !u.beta && !u.owner && !(g && inGroup(g, u.id)));
  return '<div class="sheet-backdrop rp-bd" data-act="grp-x"></div><div class="tour rp" role="dialog"><h3>' + (g ? 'إضافة أعضاء' : 'جروب جديد') + '</h3>' +
    '<form data-form="' + (g ? 'grp-add-mem' : 'grp-new') + '" data-id="' + (g ? g.id : '') + '">' +
    (g ? '' : '<input name="name" class="grp-in" maxlength="60" placeholder="اسم الجروب" required>') +
    (pool.length ? '<div class="grp-pool">' + pool.map(u => '<label class="grp-pick"><input type="checkbox" name="mem" value="' + u.id + '">' + avatar(u, 'sm') + '<span>' + esc(u.name) + '</span></label>').join('') + '</div>' : '<p class="rl grp-none">مفيش ناس تضيفهم لسه.</p>') +
    '<div class="row2" style="gap:8px;margin-top:10px"><button class="btn btn-primary btn-block" type="submit">' + (g ? 'إضافة' : 'إنشاء') + '</button><button class="btn btn-line" type="button" data-act="grp-x">إلغاء</button></div></form></div>';
}
function grpSet(g) { g.set = g.set || {}; return g.set; }
function grpOpts(name, cur, opts) {
  return '<select name="' + name + '" class="grp-in">' + opts.map(o => '<option value="' + o[0] + '"' + (cur === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
}
function grpEditSheet() {
  const g = groupById(UI.grpEdit); if (!g) return '';
  const s = grpSet(g), yn = [['all', 'الكل'], ['admins', 'الأدمن بس']];
  return '<div class="sheet-backdrop rp-bd" data-act="grp-edit-x"></div><div class="tour rp" role="dialog"><h3>تعديل الجروب</h3>' +
    '<div class="grp-photo"><button class="gav-btn" data-act="grp-photo" data-id="' + g.id + '">' + groupAvatar(g, 'lg') + '</button>' +
    '<label class="btn btn-line btn-sm">صورة الجروب<input type="file" id="grpPhoto" accept="image/*" hidden></label></div>' +
    '<form data-form="grp-edit" data-id="' + g.id + '"><input name="name" class="grp-in" maxlength="60" value="' + esc(g.name) + '" required>' +
    '<div class="grp-set">' +
      '<label class="grp-tg"><input type="checkbox" name="join_approval"' + (s.join_approval ? ' checked' : '') + '><span>موافقة الأدمن قبل ما حد يدخل</span></label>' +
      '<label class="grp-tg"><input type="checkbox" name="invite_requires_approval"' + (s.invite_requires_approval ? ' checked' : '') + '><span>لينك الدعوة كمان يحتاج موافقة</span></label>' +
      '<label class="grp-tg"><input type="checkbox" name="invite_enabled"' + (s.invite_enabled !== false ? ' checked' : '') + '><span>لينك الدعوة شغال</span></label>' +
      '<div class="grp-lb">مين يضيف أعضاء</div>' + grpOpts('who_can_add', s.who_can_add || 'all', yn) +
      '<div class="grp-lb">مين يعدّل بيانات الجروب</div>' + grpOpts('who_can_edit', s.who_can_edit || 'admins', yn) +
      '<div class="grp-lb">مين يبعت رسايل</div>' + grpOpts('who_can_send', s.who_can_send || 'all', [['all', 'الكل'], ['admins', 'الأدمن بس (إعلانات)']]) +
    '</div>' +
    '<div class="row2" style="gap:8px"><button class="btn btn-primary btn-block" type="submit">حفظ</button><button class="btn btn-line" type="button" data-act="grp-edit-x">إلغاء</button></div></form></div>';
}
function qSheet() {
  const m = me();
  const row = (href, ic, tx) => '<a class="q-r" href="' + href + '" data-act="qmenu-x">' + ic + '<span>' + tx + '</span></a>';
  return '<div class="sheet-backdrop" data-act="qmenu-x"></div><div class="q-sheet"><div class="q-grab"></div>' +
    (m ? '<div class="q-hd">' + avatar(m, 'xs') + '<span><b>' + esc(m.name) + '</b><small dir="ltr">@' + esc(m.username || '') + '</small></span></div>' : '') +
    row('#/settings', ICO.gear, 'الإعدادات والخصوصية') +
    row('#/notifications', ICO.bell, 'الإشعارات') +
    row('#/saved', ICO.bookmark, 'المحفوظات') +
    row('#/profile', ICO.grid, 'بوستاتي وحسابي') +
    row('#/blocked', ICO.flag, 'المحظورين') +
    (isAdmin() ? row('#/admin', ICO.shield, 'لوحة الإدارة') : '') +
    '</div>';
}
function grpReqSheet() {
  const gid = UI.grpReqs; if (!gid) return '';
  const rows = UI.grpReqRows;
  let body;
  if (rows === null || rows === undefined) body = '<p class="rl">بنحمّل…</p>';
  else if (!rows.length) body = '<p class="rl grp-none">مفيش طلبات انضمام.</p>';
  else body = rows.map(r => '<div class="grp-req">' + (r.avatar_url ? '<img class="av sm" src="' + esc(r.avatar_url) + '" alt="">' : '<span class="av sm">' + esc(String(r.display_name || '؟').slice(0, 1)) + '</span>') +
    '<div class="grow"><b>' + esc(r.display_name || r.username || 'مستخدم') + '</b><small dir="ltr">@' + esc(r.username || '') + '</small></div>' +
    '<button class="btn btn-primary btn-sm" data-act="grp-req-ok" data-id="' + r.id + '">قبول</button>' +
    '<button class="btn btn-line btn-sm" data-act="grp-req-no" data-id="' + r.id + '">رفض</button></div>').join('');
  return '<div class="sheet-backdrop rp-bd" data-act="grp-reqs-x"></div><div class="tour rp" role="dialog"><h3>طلبات الانضمام</h3>' + body +
    '<button class="btn btn-line btn-block" data-act="grp-reqs-x">إغلاق</button></div>';
}
function grpMsgSheet() {
  if (!UI.grpMsg) return '';
  const pr = String(UI.grpMsg).split('|'), g = groupById(pr[0]);
  if (!g) return '';
  const msg = (g.messages || []).find(x => String(x.id) === String(pr[1]));
  if (!msg) return '';
  const pinned = g.pinned === msg.id;
  return '<div class="sheet-backdrop rp-bd" data-act="grp-msg-x"></div><div class="tour rp" role="dialog"><h3>الرسالة</h3>' +
    '<p class="grp-mtx">' + esc(String(msg.body || '').slice(0, 200)) + '</p>' +
    '<div class="grp-acts"><button class="btn btn-line btn-block" data-act="grp-pin" data-id="' + UI.grpMsg + '">' + ICO.bookmark + ' ' + (pinned ? 'إلغاء التثبيت' : 'تثبيت') + '</button>' +
    '<button class="btn btn-line btn-block dng" data-act="grp-del" data-id="' + UI.grpMsg + '">' + ICO.trash + ' حذف الرسالة</button>' +
    '<button class="btn btn-line btn-block" data-act="grp-msg-x">إلغاء</button></div></div>';
}

document.addEventListener('click', function (e) {
  const el = e.target.closest && e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act, id = el.dataset.id;
  if (!act || act.indexOf('grp-') !== 0) return;
  const m = me(); if (!m) return;
  e.preventDefault(); e.stopPropagation();
  const pr = String(id || '').split('|'), g = groupById(pr[0]);
  const re = function () { save(); render._keepScroll = true; render(); };

  if (act === 'grp-new') { UI.grpNew = 'new'; render._keepScroll = true; render(); return; }
  if (act === 'grp-add') { UI.grpNew = id; render._keepScroll = true; render(); return; }
  if (act === 'grp-x') { UI.grpNew = null; render._keepScroll = true; render(); return; }
  if (act === 'grp-edit') { if (!g || !isGrpAdmin(g, m.id)) return; UI.grpEdit = id; UI.grpMenu = null; render._keepScroll = true; render(); return; }
  if (act === 'grp-edit-x') { UI.grpEdit = null; render._keepScroll = true; render(); return; }
  if (act === 'grp-menu') { UI.grpMenu = UI.grpMenu === id ? null : id; render._keepScroll = true; render(); return; }
  if (act === 'grp-info') { UI.grpInfo = UI.grpInfo === id ? null : id; UI.grpMenu = null; render._keepScroll = true; render(); return; }
  if (!g) return;

  if (act === 'grp-mute') { g.mute = g.mute || {}; g.mute[m.id] = !g.mute[m.id]; UI.grpMenu = null; re(); return; }
  if (act === 'grp-reqs') {
    if (!isGrpAdmin(g, m.id)) return;
    UI.grpMenu = null; UI.grpReqs = id; UI.grpReqRows = null; render._keepScroll = true; render();
    if (typeof SYNC !== 'undefined' && SYNC.active() && isU2(id)) {
      SYNC.groupJoinRequests(id).then(function (r) { UI.grpReqRows = r.ok ? r.rows : []; if (UI.grpReqs === id) { render._keepScroll = true; render(); } });
    } else { UI.grpReqRows = []; render._keepScroll = true; render(); }
    return;
  }
  if (act === 'grp-reqs-x') { UI.grpReqs = null; UI.grpReqRows = null; render._keepScroll = true; render(); return; }
  if (act === 'grp-req-ok' || act === 'grp-req-no') {
    const ok2 = act === 'grp-req-ok', rid = id;
    UI.grpReqRows = (UI.grpReqRows || []).filter(function (x) { return String(x.id) !== String(rid); });
    render._keepScroll = true; render();
    if (typeof SYNC !== 'undefined' && SYNC.active()) {
      SYNC.groupResolveRequest(rid, ok2).then(function (r) { toast(r.ok ? (ok2 ? 'اتقبل الطلب ✅' : 'اترفض الطلب') : 'حصلت مشكلة، جرّب تاني'); });
    } else toast(ok2 ? 'اتقبل' : 'اترفض');
    return;
  }
  if (act === 'grp-invite') {
    const share = function (code2) {
      g.code = code2; save();
      const ln = location.origin + location.pathname + '#/join/' + code2;
      UI.grpMenu = null; render._keepScroll = true; render();
      try { navigator.clipboard.writeText(ln).then(function () { toast('اتنسخ لينك الدعوة'); }, function () { toast(ln); }); } catch (x) { toast(ln); }
    };
    if (typeof SYNC !== 'undefined' && SYNC.active() && isU2(g.id)) {
      SYNC.groupInvite(g.id).then(function (r) {
        const c = (r.ok && r.data && r.data.code) ? r.data.code : '';
        if (c) share(c);
        else SYNC.groupInviteRegen(g.id).then(function (r2) { share(r2.ok && r2.code ? r2.code : (g.code || ('g' + String(g.id).slice(-6)))); });
      });
      return;
    }
    share(g.code || ('g' + String(g.id).slice(-6)));
    return;
  }
  if (act === 'grp-close') { if (!isGrpAdmin(g, m.id)) return; g.closed = !g.closed; UI.grpMenu = null; re(); return; }
  if (act === 'grp-leave') {
    if (!confirm('تخرج من الجروب؟')) return;
    g.members = (g.members || []).filter(x => x !== m.id);
    g.admins = (g.admins || []).filter(x => x !== m.id);
    UI.grpMenu = null; save(); nav('#/chats'); return;
  }
  if (act === 'grp-adm') {
    if (!isGrpAdmin(g, m.id)) return;
    const u2 = pr[1]; g.admins = g.admins || [];
    const i = g.admins.indexOf(u2);
    if (i >= 0) g.admins.splice(i, 1); else g.admins.push(u2);
    re(); return;
  }
  if (act === 'grp-kick') {
    if (!isGrpAdmin(g, m.id)) return;
    const u2 = pr[1]; if (g.owner === u2) return;
    if (!confirm('تشيل العضو من الجروب؟')) return;
    g.members = (g.members || []).filter(x => x !== u2);
    g.admins = (g.admins || []).filter(x => x !== u2);
    re(); return;
  }
  if (act === 'grp-msg') { UI.grpMsg = id; UI.grpMenu = null; render._keepScroll = true; render(); return; }
  if (act === 'grp-msg-x') { UI.grpMsg = null; render._keepScroll = true; render(); return; }
  if (act === 'grp-pin') {
    if (!isGrpAdmin(g, m.id)) return;
    const mid = pr[1];
    g.pinned = g.pinned === mid ? null : mid;
    UI.grpMsg = null; re(); return;
  }
  if (act === 'grp-del') {
    if (!isGrpAdmin(g, m.id)) return;
    const msg = (g.messages || []).find(x => String(x.id) === String(pr[1]));
    if (msg) { msg.removed = true; msg.body = ''; delete msg.audio; delete msg.sticker; }
    if (g.pinned === pr[1]) g.pinned = null;
    UI.grpMsg = null; re(); return;
  }
  if (act === 'grp-pin-jump') {
    const th = document.querySelector('.cp-thread');
    const b = th && th.querySelector('[data-mid="' + pr[1] + '"]');
    if (b) { b.scrollIntoView({ block: 'center', behavior: 'smooth' }); b.classList.add('flash'); setTimeout(() => b.classList.remove('flash'), 1200); }
    return;
  }
  if (act === 'grp-join') {
    const code3 = id, gl = groupsAll().find(x => x.code === code3 || x.id === code3);
    if (gl) {
      gl.members = gl.members || []; if (gl.members.indexOf(m.id) < 0) gl.members.push(m.id);
      save(); toast('انت في الجروب'); nav('#/group/' + gl.id); return;
    }
    if (typeof SYNC !== 'undefined' && SYNC.active()) {
      SYNC.groupJoinLink(code3).then(function (r) {
        if (!r.ok) { toast('اللينك مش شغال'); return; }
        const st2 = r.data && r.data.status;
        if (st2 === 'member' && r.data.conversation_id) { toast('انت في الجروب'); nav('#/chat/' + r.data.conversation_id); }
        else if (st2 === 'pending') { toast('طلبك اتبعت — مستني موافقة الأدمن'); render._keepScroll = true; render(); }
        else { toast('حصلت مشكلة، جرّب تاني'); }
      });
      return;
    }
    toast('اللينك مش شغال'); return;
  }
  if (act === 'grp-join') {
    if (!inGroup(g, m.id)) { g.members = g.members || []; g.members.push(m.id); }
    save(); nav('#/group/' + g.id); return;
  }
}, true);

document.addEventListener('submit', function (e) {
  const f = e.target;
  if (!f || !f.dataset || !f.dataset.form) return;
  const kind = f.dataset.form;
  if (kind.indexOf('grp-') !== 0) return;
  e.preventDefault(); e.stopPropagation();
  const m = me(); if (!m) return;
  const d = new FormData(f);
  const mem = d.getAll('mem');

  if (kind === 'grp-new') {
    const name = String(d.get('name') || '').trim().slice(0, 60);
    if (!name) { toast('اكتب اسم الجروب'); return; }
    const blockedNew = mem.filter(grpAddBlocked);
    const g = { id: uid('g'), name: name, photo: '', owner: m.id, members: [m.id].concat(mem.filter(x => !grpAddBlocked(x))), admins: [], createdAt: now(), messages: [], pinned: null, closed: false, mute: {}, code: '' };
    g.code = 'g' + g.id.slice(-6);
    groupsAll().push(g);
    UI.grpNew = null; save(); nav('#/group/' + g.id);
    if (blockedNew.length) setTimeout(function () { grpSendInviteLink(g, blockedNew); }, 400);
    return;
  }
  if (kind === 'grp-edit') {
    const g = groupById(f.dataset.id); if (!g || !isGrpAdmin(g, m.id)) return;
    const name = String(d.get('name') || '').trim().slice(0, 60);
    if (!name) { toast('اكتب اسم الجروب'); return; }
    g.name = name;
    g.set = {
      join_approval: d.get('join_approval') === 'on', invite_requires_approval: d.get('invite_requires_approval') === 'on',
      invite_enabled: d.get('invite_enabled') === 'on', who_can_add: String(d.get('who_can_add') || 'all'),
      who_can_edit: String(d.get('who_can_edit') || 'admins'), who_can_send: String(d.get('who_can_send') || 'all')
    };
    UI.grpEdit = null; save(); render._keepScroll = true; render();
    if (typeof SYNC !== 'undefined' && SYNC.active() && isU2(g.id)) {
      SYNC.groupSettings(g.id, g.set).then(function (r) { if (!r.ok) toast('الإعدادات محفظتش على السيرفر — جرّب تاني'); });
    }
    toast('اتحفظت إعدادات الجروب');
    return;
  }
  if (kind === 'grp-add-mem') {
    const g = groupById(f.dataset.id); if (!g) return;
    if (!isGrpAdmin(g, m.id)) return;
    g.members = g.members || [];
    const addIds = mem.filter(function (x) { return g.members.indexOf(x) < 0; });
    addIds.forEach(function (x) { g.members.push(x); });
    UI.grpNew = null; save(); render._keepScroll = true; render();
    if (typeof SYNC !== 'undefined' && SYNC.addGroupMembers && SYNC.active() && isU(g.id)) {
      SYNC.addGroupMembers(g.id, addIds).then(function (res) {
        const sk = grpSkippedOf(res);
        if (sk.length) { grpSendInviteLink(g, sk, true); render._keepScroll = true; render(); }
        else if (!res || !res.ok) toast('الإضافة محفظتش على السيرفر — جرّب تاني');
      });
    }
    return;
  }
  if (kind === 'grp-msg') {
    const g = groupById(f.dataset.grp); if (!g) return;
    const body = String(d.get('body') || '').trim();
    if (!body) return;
    if (g.closed && !isGrpAdmin(g, m.id)) { toast('الجروب مقفول.'); return; }
    if (!inGroup(g, m.id)) return;
    const mm = modCheck(body);
    if (mm === 'severe') { toast('الرسالة فيها ألفاظ مخالفة لمعايير المجتمع'); return; }
    g.messages = g.messages || [];
    const mid = uid('m');
    g.messages.push({ id: mid, from: m.id, body: body, at: now() });
    if (mm === 'mild') autoReport('msg', g.id + '|' + mid);
    save(); render(); return;
  }
}, true);

document.addEventListener('change', function (e) {
  const t = e.target;
  if (!t || t.id !== 'grpPhoto' || !t.files || !t.files[0]) return;
  const g = groupById(UI.grpEdit); if (!g) return;
  const f = t.files[0];
  if (f.size > 3 * 1024 * 1024) { toast('الملف أكبر من 3 ميجا'); t.value = ''; return; }
  const rd = new FileReader();
  rd.onload = () => { g.photo = String(rd.result || ''); save(); render._keepScroll = true; render(); };
  rd.readAsDataURL(f);
});

/* ---------------- suggestion sources (contacts / nearby / facebook) ---------------- */
function suggStore() { const m = me(); DB.sugg = DB.sugg || {}; DB.sugg[m.id] = DB.sugg[m.id] || {}; return DB.sugg[m.id]; }
function normTel(x) { return String(x || '').replace(/\D/g, '').slice(-10); }
function suggMatchContact(m, u) { return !!(DB.contactIds && DB.contactIds[u.id]); }
function suggNearby(m, u) { return !!(DB.nearby && DB.nearby[u.id] != null); }
function nearLabel(u) { const d = DB.nearby && DB.nearby[u.id]; if (d == null) return ''; return d <= 5 ? 'قريب منك' : '~' + Math.round(d) + ' كم'; }
function suggChip(m, u) {
  if (!m) return '';
  if (suggMatchContact(m, u)) return '<span class="sg-chip">جهات الاتصال</span>';
  if (suggNearby(m, u)) return '<span class="sg-chip">' + nearLabel(u) + '</span>';
  return '';
}
function suggSources(m) {
  const st = (DB.sugg || {})[m.id] || {};
  const on = k => st[k] && st[k].on;
  const row = (k, ic, label) => '<button class="list-item sg-row" data-act="sugg-src" data-id="' + k + '">' + ic +
    '<div class="grow"><div class="ttl">' + label + '</div></div><span class="mini' + (on(k) ? ' sg-on' : '') + '">' + (on(k) ? 'مفعّل' : 'تفعيل') + '</span></button>';
  return '<div class="card pad0 sg-card">' + row('contacts', ICO.user, 'جهات الاتصال') + row('nearby', ICO.globe, 'الأشخاص القريبون') + '</div>';
}
document.addEventListener('click', function (e) {
  const el = e.target.closest && e.target.closest('[data-act="sugg-src"]');
  if (!el) return;
  e.preventDefault(); e.stopPropagation();
  const m = me(); if (!m) return;
  const k = el.dataset.id, st = suggStore();
  if (k === 'contacts') {
    if (typeof SouqNative !== 'undefined' && SouqNative.pickContacts) {
      window.__contacts = function (list) {
        try { delete window.__contacts; } catch (e) { window.__contacts = null; }
        if (!list || !list.length) { toast('مفيش أرقام اتقرت — ممكن الإذن مقفول'); return; }
        const tels = [];
        list.forEach(function (c) { const d = normTel(c.tel || ''); if (d.length >= 8) tels.push(d); });
        const uniq = tels.filter(function (x, i) { return tels.indexOf(x) === i; });
        st.contacts = { on: true, tels: uniq, at: now() };
        save(); toast('اتزامنت ' + uniq.length + ' رقم'); render._keepScroll = true; render();
      };
      try { SouqNative.pickContacts(); } catch (e) { toast('مش قادر أقرا جهات الاتصال'); }
      return;
    }
    if (!(navigator.contacts && navigator.contacts.select)) { toast('مزامنة جهات الاتصال في تطبيق أندرويد بس'); return; }
    navigator.contacts.select(['name', 'tel'], { multiple: true }).then(list => {
      const tels = [];
      (list || []).forEach(c => (c.tel || []).forEach(t => { const d = normTel(t); if (d.length >= 8) tels.push(d); }));
      st.contacts = { on: true, tels: tels, at: now() };
      save(); toast('اتزامنت ' + tels.length + ' رقم'); render._keepScroll = true; render();
    }).catch(() => { });
    return;
  }
  if (k === 'nearby') {
    if (!navigator.geolocation) { toast('مش مدعوم على الجهاز ده'); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      st.nearby = { on: true, lat: pos.coords.latitude, lon: pos.coords.longitude, at: now() };
      save(); toast('اتفعّل'); render._keepScroll = true; render();
    }, function (err) {
      toast(err && err.code === 1 ? 'إذن الموقع مقفول — افتحه من إعدادات التطبيق' : 'مش قادر أجيب موقعك دلوقتي');
    }, { timeout: 12000, maximumAge: 300000 });
    return;
  }
}, true);

/* ---------------- message menu / media editor ---------------- */
function msgMenuSheet() {
  const M = UI.msgMenu; if (!M) return '';
  const box = M.k === 'grp' ? groupById(M.id) : DB.chats.find(x => x.id === M.id);
  const msg = box && (box.messages || []).find(x => String(x.id) === String(M.mid));
  const m = me(); if (!msg || !m) return '';
  const mine = msg.from === m.id, canSave = !mine && !!msg.sticker;
  const ref = M.k + '|' + M.id + '|' + M.mid;
  return '<div class="sheet-backdrop rp-bd" data-act="msg-x"></div><div class="tour rp" role="dialog"><h3>الرسالة</h3><div class="grp-acts">' +
    (canSave ? '<button class="btn btn-line btn-block" data-act="stk-save" data-id="' + ref + '">' + ICO.sticker + ' حفظ الملصق</button>' : '') +
    '<button class="btn btn-line btn-block" data-act="msg-del-me" data-id="' + ref + '">' + ICO.trash + ' حذف لدي</button>' +
    (mine ? '<button class="btn btn-line btn-block dng" data-act="msg-del-all" data-id="' + ref + '">' + ICO.trash + ' حذف لدي الجميع</button>' : '') +
    '<button class="btn btn-line btn-block" data-act="msg-x">إلغاء</button></div></div>';
}
function mediaEditor() {
  const M = UI.media; if (!M) return '';
  return '<div class="med-ed"><div class="med-top"><button class="med-x" data-act="media-x">إلغاء</button>' +
    (M.vid ? '<button class="med-mute' + (M.mute ? ' on' : '') + '" data-act="media-mute">' + (M.mute ? ICO.volOff + ' صوت مقفول' : ICO.volOn + ' صوت مفتوح') + '</button>' : '') +
    '</div><div class="med-view">' + (M.vid ? '<video data-mid="' + M.vid + '" autoplay loop playsinline' + (M.mute ? ' muted' : '') + '></video>' : '<img src="' + M.img + '" alt="">') + '</div>' +
    '<div class="med-bot"><input id="medCap" maxlength="200" placeholder="اكتب تعليق…" value="' + esc(M.cap || '') + '">' +
    '<button class="btn btn-primary med-send" data-act="media-send">' + ICO.send + ' إرسال</button></div></div>';
}

/* ---------------- sticker maker ---------------- */
function isVidSticker(st) { return !!st && typeof st === 'object' && st.v; }
function stickerThumb(st, inBubble) {
  if (isVidSticker(st)) return '<video class="sticker-img" src="' + st.v + '" autoplay loop muted playsinline data-s="' + (st.s || 0) + '" data-l="' + (st.l || 0) + '"></video>';
  return '<img class="sticker-img" src="' + st + '" alt="">';
}
function stickerSheet() {
  const S = UI.stk; if (!S) return '';
  if (S.step === 'pick') {
    return '<div class="sheet-backdrop rp-bd" data-act="stk-x"></div><div class="tour rp" role="dialog"><h3>ملصق جديد</h3>' +
      '<div class="stk-pick">' +
        '<label class="btn btn-line btn-block">' + ICO.photo + ' صورة<input type="file" id="stkImg" accept="image/*" hidden></label>' +
        '<label class="btn btn-line btn-block" style="margin-top:8px">' + ICO.reel + ' فيديو<input type="file" id="stkVid" accept="video/*" hidden></label>' +
      '</div><button class="btn btn-ghost btn-block" style="margin-top:8px" data-act="stk-x">إلغاء</button></div>';
  }
  const img = S.kind === 'image';
  return '<div class="sheet-backdrop rp-bd" data-act="stk-x"></div><div class="tour rp" role="dialog"><h3>' + (img ? 'قص الصورة' : 'قص الفيديو') + '</h3>' +
    '<div class="stk-stage"><div class="stk-box" id="stkBox">' + (img
      ? '<img id="stkPrev" src="' + S.src + '" style="transform:scale(' + S.zoom + ') translate(' + S.x + '%,' + S.y + '%)">'
      : '<video id="stkPrev" src="' + S.src + '" muted playsinline loop autoplay></video>') + '</div></div>' +
    (img
      ? '<label class="stk-lbl">تكبير</label><input type="range" min="100" max="300" value="' + Math.round(S.zoom * 100) + '" data-stk="zoom">' +
        '<label class="stk-lbl">تحريك</label><input type="range" min="-50" max="50" value="' + S.x + '" data-stk="x"><input type="range" min="-50" max="50" value="' + S.y + '" data-stk="y">'
      : '<label class="stk-lbl">البداية</label><input type="range" min="0" max="' + Math.max(1, Math.floor((S.dur || 3) - 1)) + '" value="' + S.start + '" data-stk="start">' +
        '<label class="stk-lbl">المدة</label><input type="range" min="1" max="5" value="' + S.len + '" data-stk="len">') +
    '<div class="row2" style="gap:8px;margin-top:10px"><button class="btn btn-primary btn-block" data-act="stk-save">حفظ</button><button class="btn btn-line" data-act="stk-x">إلغاء</button></div></div>';
}
function stkRender() { const el = document.getElementById('stkSheet'); if (el) el.innerHTML = stickerSheet(); }

document.addEventListener('click', function (e) {
  const el = e.target.closest && e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act; if (!act || (act.indexOf('stk-') !== 0 && act !== 'sticker-new')) return;
  e.preventDefault(); e.stopPropagation();
  const m = me(); if (!m) return;
  if (act === 'sticker-new') { UI.stk = { step: 'pick' }; stkRender(); return; }
  if (act === 'stk-x') { UI.stk = null; stkRender(); return; }
  if (act === 'stk-save') { saveSticker(); return; }
}, true);

document.addEventListener('change', function (e) {
  const t = e.target; if (!t || !t.id) return;
  if (t.id !== 'stkImg' && t.id !== 'stkVid') return;
  const f = t.files && t.files[0]; if (!f) return;
  const vid = t.id === 'stkVid';
  if (f.size > (vid ? 2.5 : 6) * 1024 * 1024) { toast('الملف كبير'); t.value = ''; return; }
  const rd = new FileReader();
  rd.onload = function () {
    const src = String(rd.result || '');
    if (vid) {
      const v = document.createElement('video'); v.src = src; v.muted = true;
      v.onloadedmetadata = function () { UI.stk = { step: 'edit', kind: 'video', src: src, start: 0, len: Math.min(3, Math.max(1, Math.round(v.duration))), dur: v.duration || 3 }; stkRender(); };
      v.onerror = function () { toast('الفيديو مش مقروء'); };
    } else UI.stk = { step: 'edit', kind: 'image', src: src, zoom: 1, x: 0, y: 0 };
    stkRender();
  };
  rd.readAsDataURL(f);
});

document.addEventListener('input', function (e) {
  const t = e.target; if (!t || !t.dataset || !t.dataset.stk) return;
  const S = UI.stk; if (!S) return;
  const v = +t.value;
  if (t.dataset.stk === 'zoom') S.zoom = v / 100;
  if (t.dataset.stk === 'x') S.x = v;
  if (t.dataset.stk === 'y') S.y = v;
  if (t.dataset.stk === 'start') S.start = v;
  if (t.dataset.stk === 'len') S.len = v;
  const pv = document.getElementById('stkPrev');
  if (!pv) return;
  if (S.kind === 'image') pv.style.transform = 'scale(' + S.zoom + ') translate(' + S.x + '%,' + S.y + '%)';
  else if (t.dataset.stk === 'start') { try { pv.currentTime = S.start; } catch (x) { } }
});

function saveSticker() {
  const S = UI.stk, m = me(); if (!S || !m) return;
  m.stickers = m.stickers || [];
  if (S.kind === 'video') {
    m.stickers.push({ v: S.src, s: S.start, l: S.len, at: now() });
    UI.stk = null; save(); stkRender(); toast('اتحفظ'); render._keepScroll = true; render(); return;
  }
  const img = new Image();
  img.onload = function () {
    const N = 512, cv = document.createElement('canvas'); cv.width = N; cv.height = N;
    const ctx = cv.getContext('2d');
    const scale = Math.max(N / img.width, N / img.height) * (S.zoom || 1);
    const w = img.width * scale, h = img.height * scale;
    const dx = (N - w) / 2 + (S.x || 0) / 100 * N / 2, dy = (N - h) / 2 + (S.y || 0) / 100 * N / 2;
    ctx.drawImage(img, dx, dy, w, h);
    let out = cv.toDataURL('image/webp', 0.9);
    if (out.indexOf('data:image/webp') !== 0) out = cv.toDataURL('image/png');
    m.stickers.push(out);
    UI.stk = null; save(); stkRender(); toast('اتحفظ'); render._keepScroll = true; render();
  };
  img.onerror = function () { toast('الصورة مش مقروءة'); };
  img.src = S.src;
}

/* video sticker trim loop */
document.addEventListener('timeupdate', function (e) {
  const v = e.target;
  if (!v || v.tagName !== 'VIDEO' || !v.dataset || v.dataset.l == null) return;
  const s0 = +(v.dataset.s || 0), l = +(v.dataset.l || 0);
  if (!l) return;
  if (v.currentTime > s0 + l) { try { v.currentTime = s0; } catch (x) { } }
}, true);
document.addEventListener('loadedmetadata', function (e) {
  const v = e.target;
  if (!v || v.tagName !== 'VIDEO' || !v.dataset || v.dataset.s == null) return;
  const s0 = +(v.dataset.s || 0);
  if (s0) { try { v.currentTime = s0; } catch (x) { } }
}, true);

/* long-press a custom sticker to delete it */
document.addEventListener('pointerdown', function (e) {
  const el = e.target.closest && e.target.closest('.stitem[data-custom]');
  if (!el) return;
  const t = setTimeout(function () {
    const m = me(); if (!m) return;
    const i = +el.dataset.src;
    if (!confirm('تمسح الملصق؟')) return;
    (m.stickers || []).splice(i, 1); save(); render._keepScroll = true; render();
  }, 550);
  const clr = function () { clearTimeout(t); document.removeEventListener('pointerup', clr); document.removeEventListener('pointercancel', clr); };
  document.addEventListener('pointerup', clr); document.addEventListener('pointercancel', clr);
});

/* ---- message long-press / sticker tap ---- */
(function () {
  var t = null;
  function open(b) {
    if (!b || !b.dataset || !b.dataset.mid) return;
    UI.msgMenu = { k: b.dataset.ck || 'dm', id: b.dataset.cid, mid: b.dataset.mid };
    render._keepScroll = true; render();
  }
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest && e.target.closest('.bubble[data-mid]');
    if (!b) return;
    if (t) clearTimeout(t);
    t = setTimeout(function () { t = null; open(b); }, 430);
  }, true);
  ['pointerup', 'pointercancel', 'pointermove', 'scroll'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (t) { clearTimeout(t); t = null; } }, true);
  });
  document.addEventListener('click', function (e) {
    var st = e.target.closest && e.target.closest('.bubble.st[data-mid]');
    if (st) { e.preventDefault(); open(st); }
  }, true);
})();

/* ---- نبذة العضو في الجروب ---- */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-act="grp-bio-save"]');
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  var g = groupById(b.getAttribute('data-id')), mu = me();
  if (!g || !mu) return;
  var inp = document.getElementById('grpBio');
  var v = ((inp && inp.value) || '').trim().slice(0, 80);
  g.bios = g.bios || {};
  if (v) g.bios[mu.id] = v; else delete g.bios[mu.id];
  save();
  toast(v ? 'اتحفظت النبذة' : 'اتشالت النبذة');
  render._keepScroll = true; render();
}, true);

try { setTimeout(loadAppIcons, 1200); } catch (e) { }

setInterval(function () {
  try {
    if (document.hidden || typeof SYNC === 'undefined' || !SYNC.pullUsers || !me() || !/^#\/(social|explore)/.test(location.hash)) return;
    const ae = document.activeElement; if (ae && /INPUT|TEXTAREA/.test(ae.tagName)) return;
    SYNC.pullUsers().then(function (ch) { if (ch && /^#\/(social|explore)/.test(location.hash)) { save(); render._keepScroll = true; render(); } });
  } catch (e) { }
}, 45000);
var _admTick = 0;
setInterval(function () {
  try {
    if (document.hidden || !/^#\/admin/.test(location.hash) || typeof SYNC === 'undefined' || !SYNC.pullUsers || !isAdmin()) return;
    if (['stats', 'users'].indexOf(UI.adminTab) < 0) return;
    const ae = document.activeElement; if (ae && /INPUT|TEXTAREA/.test(ae.tagName)) return;
    const b = admStatSig(); _admTick++;
    const jobs = [SYNC.pullUsers()]; if (UI.adminTab === 'stats' && _admTick % 3 === 0 && SYNC.pull) jobs.push(SYNC.pull(true));
    Promise.all(jobs).then(function () { if (/^#\/admin/.test(location.hash) && admStatSig() !== b) { save(); render._keepScroll = true; render(); } });
  } catch (e) { }
}, 5000);

document.addEventListener('pointerdown', function (e) {
  const b = e.target && e.target.closest && e.target.closest('form.al button[type=submit]');
  if (b) e.preventDefault();
}, true);

/* ---------------- sha256 + nearby + contacts ---------------- */
function sha256hex(str) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const bytes = []; for (let i = 0; i < str.length; i++) bytes.push(str.charCodeAt(i) & 255);
  const l = bytes.length * 8; bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
  let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < bytes.length; o += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H = [(H[0] + a) | 0, (H[1] + b) | 0, (H[2] + c) | 0, (H[3] + d) | 0, (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0];
  }
  return H.map(x => ('00000000' + (x >>> 0).toString(16)).slice(-8)).join('');
}
function telHash(t) { const d = normTel(t); return d.length >= 8 ? sha256hex(d) : ''; }
var _geoBusy = false;
function geoSync(force) {
  try {
    const m = me(); if (!m || _geoBusy || typeof SB === 'undefined' || !SB.signedIn || !SB.signedIn()) return;
    if (!window.SouqNative || SouqNative.locStatus() !== 'granted' || localStorage.getItem('souq_geo_off_' + m.id) === '1') return;
    const lk = 'souq_geo_at_' + m.id, last = +localStorage.getItem(lk) || 0;
    if (!force && Date.now() - last < 10 * 60 * 1000) return;
    if (!navigator.geolocation) return;
    _geoBusy = true;
    navigator.geolocation.getCurrentPosition(function (pos) {
      const la = pos.coords.latitude, lo = pos.coords.longitude;
      SB.rpc('set_my_geo', { p_lat: la, p_lon: lo }).then(function () { return SB.rpc('nearby_users', { p_lat: la, p_lon: lo }); }).then(function (r) {
        _geoBusy = false; localStorage.setItem(lk, String(Date.now()));
        if (r && r.ok && Array.isArray(r.data)) { const o = {}; r.data.forEach(x => { if (x && x.id) o[x.id] = +x.distance_km || 0; }); DB.nearby = o; save(); if (/^#\/(social|explore)/.test(location.hash)) { render._keepScroll = true; render(); } }
      }).catch(function () { _geoBusy = false; });
    }, function () { _geoBusy = false; }, { timeout: 15000, maximumAge: 300000 });
  } catch (e) { _geoBusy = false; }
}
function contactsSync(force) {
  try {
    const m = me(); if (!m || !window.SouqNative || typeof SB === 'undefined' || !SB.signedIn || !SB.signedIn()) return;
    const lk = 'souq_con_at_' + m.id, last = +localStorage.getItem(lk) || 0;
    if (!force && Date.now() - last < 6 * 3600 * 1000) return;
    if (!force && SouqNative.contactsStatus() !== 'granted') return;
    window.__contacts = function (list) {
      try { delete window.__contacts; } catch (e) { window.__contacts = null; }
      if (!list || !list.length) return;
      const hs = []; list.forEach(c => { const h = telHash(c.tel || ''); if (h && hs.indexOf(h) < 0) hs.push(h); });
      const chunks = []; for (let i = 0; i < hs.length; i += 500) chunks.push(hs.slice(i, i + 500));
      const ids = {}; let p = Promise.resolve();
      chunks.slice(0, 4).forEach(function (ch) { p = p.then(function () { return SB.rpc('match_contacts', { p_hashes: ch }); }).then(function (r) { if (r && r.ok && Array.isArray(r.data)) r.data.forEach(x => { if (x && x.user_id) ids[x.user_id] = 1; }); }); });
      p.then(function () { localStorage.setItem(lk, String(Date.now())); DB.contactIds = ids; save(); if (/^#\/(social|explore)/.test(location.hash)) { render._keepScroll = true; render(); } }).catch(function () { });
    };
    SouqNative.pickContacts();
  } catch (e) { }
}
function myPhoneSync() {
  try {
    const m = me(); if (!m || typeof SB === 'undefined' || !SB.signedIn || !SB.signedIn()) return;
    const ph = localStorage.getItem('souq_myphone_' + m.id) || (m.phone || ''); const h = telHash(ph); if (!h) return;
    const k = 'souq_phash_' + m.id; if (localStorage.getItem(k) === h) return;
    SB.rpc('set_my_phone_hash', { p_hash: h }).then(function (r) { if (r && r.ok) localStorage.setItem(k, h); });
  } catch (e) { }
}
setInterval(function () { if (document.hidden) return; geoSync(false); contactsSync(false); myPhoneSync(); }, 60000);
setTimeout(function () { geoSync(false); contactsSync(false); myPhoneSync(); }, 6000);

/* ---------------- التحديث من جوه التطبيق ---------------- */
var UPD_MANIFEST = 'https://souqalhesabat.github.io/souq/ota/version.json';
var _updBusy = false, _updLast = 0;
function updCode(v) {
  const p = String(v || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
  return (p[0] || 0) * 10000 + (p[1] || 0) * 100 + (p[2] || 0);
}
function updCheck(force) {
  if (_updBusy) return;
  if (!force && Date.now() - _updLast < 20 * 60000) return;
  _updBusy = true; _updLast = Date.now();
  fetch(UPD_MANIFEST + '?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      _updBusy = false;
      if (!j) return;
      const nat = nativeCode();
      const apk = j.apk || null, web = j.web || null;
      const inApp = !!window.SouqNative;
      if (apk && inApp && (nat === 0 || (+apk.code > nat && nat < 59956))) {
        if (!UI.updApk || +UI.updApk.code !== +apk.code) {
          UI.updApk = apk; UI.updForce = true; UI.updBusy = false;
          try { render._keepScroll = true; render(); } catch (e) { }
        }
      }
      if (web && +web.code > updCode(APP.version)) {
        try { if (window.SouqNative && SouqNative.otaCheckNow) SouqNative.otaCheckNow(); } catch (e) { }
      }
    })
    .catch(function () { _updBusy = false; });
}
function stMenuSheet() {
  if (!UI.stMenu) return '';
  const m = me(); if (!m) { UI.stMenu = 0; return ''; }
  const ss = storiesOf(m.id), n = ss.length;
  if (!n) { UI.stMenu = 0; return ''; }
  return '<div class="sheet-backdrop rp-bd" data-act="st-menu-close"></div><div class="tour rp" role="dialog">' +
    '<h3>قصتك</h3>' +
    '<button class="btn btn-primary btn-block" data-act="story-new" style="margin-top:10px">قصة جديدة</button>' +
    '<button class="btn btn-line btn-block" data-act="st-del" style="margin-top:8px;color:#e0716f">إزالة القصة</button>' +
    (n > 1 ? '<button class="btn btn-line btn-block" data-act="st-del-all" style="margin-top:8px;color:#e0716f">إزالة كل القصص (' + n + ')</button>' : '') +
    '<button class="btn btn-ghost btn-block" data-act="st-menu-close" style="margin-top:8px">إلغاء</button></div>';
}
function hlMenuSheet() {
  if (!UI.hlMenu) return '';
  const h = (DB.highlights || []).find(x => x.id === UI.hlMenu);
  if (!h) return '';
  return '<div class="sheet-backdrop rp-bd" data-act="hl-menu-close"></div><div class="tour rp" role="dialog">' +
    '<h3>' + esc(h.title || 'هايلايت') + '</h3>' +
    '<button class="btn btn-line btn-block" data-act="hl-remove" data-id="' + h.id + '" style="margin-top:10px;color:#e0716f">إزالة من البروفايل</button>' +
    '<button class="btn btn-ghost btn-block" data-act="hl-menu-close" style="margin-top:8px">إلغاء</button></div>';
}
function updSheet() {
  const a = UI.updApk; if (!a) return '';
  const force = !!UI.updForce;
  return (force ? '' : '<div class="sheet-backdrop rp-bd" data-act="upd-later"></div>') + '<div class="tour rp" role="dialog">' +
    '<h3>تحديث</h3>' +
    '<p class="muted-sm" style="margin:8px 0 14px">فيه نسخة أحدث من التطبيق. نزّلها وثبّتها.</p>' +
    '<button class="btn btn-primary btn-block" data-act="upd-go">' + (UI.updBusy ? 'بينزل…' : 'تحديث') + '</button>' +
    '<button class="btn btn-line btn-block" style="margin-top:8px" data-act="upd-later">إلغاء</button></div>';
}
try {
  const seen = localStorage.getItem('souq_web_v') || '';
  if (seen && updCode(seen) < updCode(APP.version)) setTimeout(function () { try { toast('تم التحديث'); } catch (e) { } }, 1600);
  localStorage.setItem('souq_web_v', APP.version);
} catch (e) { }
setTimeout(function () { updCheck(true); }, 5000);
setInterval(function () { if (!document.hidden) updCheck(false); }, 30 * 60000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) updCheck(false); });

/* ---------------- زرار الرجوع / إيماءة الرجوع ---------------- */
var _ovPushed = false, _ovIgnore = 0;
function ovOpen() {
  return !!(UI.sheetFor || UI.shareFor || UI.contactFor || UI.reportFor || UI.storySheet || UI.storyUser || UI.lb || UI.rateFor || UI.msgMenu || UI.stk || UI.media || UI.grpNew || UI.grpEdit || UI.grpReqs || UI.qmenu || UI.grpMsg || UI.menuFor || UI.svMenu || UI.svViews || UI.svAsk || UI.svHide || UI.musicPick || UI.reportFor || (typeof SED !== 'undefined' && SED) || UI.updApk || UI.hlMenu || UI.stMenu || UI.hlView || UI.permsAsk || UI.chatMenu || UI.chatInfo || UI.grpMenu || UI.grpInfo || UI.callIn || UI.callOut);
}
function ovClose() {
  if (typeof SED !== 'undefined' && SED) { if (document.getElementById('seSheet')) { try { closeStudioSheet(); } catch (e) { } return; } studioClose(); }
  if (UI.permsAsk) { try { localStorage.setItem('souq_permask_' + UI.permsAsk, '1'); } catch (e) { } UI.permsAsk = null; }
  UI.svViews = null; UI.svAsk = null; UI.svMenu = null; UI.svHide = null; UI.svPause = false;
  ['sheetFor', 'shareFor', 'contactFor', 'reportFor', 'lb', 'rateFor', 'msgMenu', 'stk', 'media', 'grpNew', 'grpEdit', 'grpReqs', 'qmenu', 'grpMsg', 'menuFor'].forEach(k => { UI[k] = null; });
  UI.storySheet = false; UI.musicPick = false;
  if (UI.callIn || UI.callOut) { try { RING.stop(); } catch (e) { } UI.callIn = null; UI.callOut = null; }
  UI.chatMenu = null; UI.chatInfo = null; UI.grpMenu = null; UI.grpInfo = null;
  UI.updApk = null; UI.updBusy = false; UI.updForce = false; UI.hlMenu = null; UI.stMenu = 0; UI.hlView = null;
  if (UI.storyUser) { UI.storyUser = null; clearTimeout(window._svt); }
  render._keepScroll = true; render();
}
function syncOv() {
  const o = ovOpen();
  if (o && !_ovPushed) { _ovPushed = true; history.pushState({ ov: 1 }, ''); }
  else if (!o && _ovPushed) { _ovPushed = false; if (history.state && history.state.ov) { _ovIgnore++; history.back(); } }
}
window.addEventListener('popstate', function (e) {
  if (_ovIgnore > 0) { _ovIgnore--; return; }
  if (_ovPushed) { _ovPushed = false; ovClose(); return; }
  if (e.state && e.state.base) { try { toast('اضغط رجوع تاني للخروج'); } catch (x) { } }
});
window.addEventListener('hashchange', function () { _ovPushed = false; });
try { history.replaceState({ base: 1 }, ''); history.pushState({ root: 1 }, ''); } catch (e) { }

/* ---------------- السحب لأسفل للتحديث ---------------- */
var _ptrEl = null, _ptrS = { on: false, y0: 0, dy: 0, run: false };
function ptrBox() {
  if (!_ptrEl) {
    _ptrEl = document.createElement('div');
    _ptrEl.id = 'ptr';
    _ptrEl.innerHTML = '<span class="ptr-sp"></span>';
    document.body.appendChild(_ptrEl);
  }
  return _ptrEl;
}
function ptrTop() { return (document.scrollingElement ? document.scrollingElement.scrollTop : window.scrollY) || 0; }
function ptrAllowed(t) {
  try {
    if (ovOpen()) return false;
    if (ptrTop() > 0) return false;
    if (/^#\/(compose|edit)\b/.test(location.hash)) return false;
    var n = t && t.nodeType === 1 ? t : (t && t.parentElement);
    if (n && n.closest && n.closest('.reels,.cp-thread,.stories,.stray,.p-hl,.media-previews,.filters,.pf-tabs')) return false;
    return true;
  } catch (e) { return false; }
}
function ptrShow(dy) {
  var el = ptrBox();
  el.classList.add('on'); el.classList.remove('spin');
  el.style.transform = 'translate(-50%,' + (-46 + Math.min(46, dy * 0.62)).toFixed(1) + 'px)';
  var sp = el.firstChild; if (sp) sp.style.transform = 'rotate(' + Math.round(dy * 3) + 'deg)';
}
function ptrHide() {
  var el = ptrBox();
  el.classList.remove('on'); el.classList.remove('spin');
  el.style.transform = 'translate(-50%,-46px)';
  var sp = el.firstChild; if (sp) sp.style.transform = '';
}
function ptrRefresh() {
  var first = null;
  try {
    if (typeof SYNC !== 'undefined' && SYNC.active && SYNC.active() && SYNC.pull) first = SYNC.pull(true);
  } catch (e) { }
  var rest = function () {
    try { if (typeof SYNC !== 'undefined' && SYNC.active && SYNC.active() && SYNC.pullChats) SYNC.pullChats(); } catch (e) { }
    try { render._keepScroll = true; render(); } catch (e) { }
  };
  var fast = first && first.catch ? first.catch(function () { }) : new Promise(function (r) { setTimeout(r, 250); });
  return fast.then(function () {
    try { render._keepScroll = true; render(); } catch (e) { }
    setTimeout(rest, 60);
  });
}
function ptrStart() {
  if (_ptrS.run) return;
  _ptrS.run = true;
  var el = ptrBox();
  el.classList.add('on'); el.classList.add('spin');
  el.style.transform = 'translate(-50%,0)';
  var sp = el.firstChild; if (sp) sp.style.transform = '';
  var t0 = Date.now(), done = false;
  var fin = function () { if (done) return; done = true; _ptrS.run = false; ptrHide(); };
  setTimeout(fin, 1000);
  ptrRefresh().then(function () { var left = 300 - (Date.now() - t0); if (left < 0) left = 0; setTimeout(fin, left); });
}
document.addEventListener('touchstart', function (e) {
  if (e.touches.length !== 1 || _ptrS.run) return;
  if (!ptrAllowed(e.target)) return;
  _ptrS.on = true; _ptrS.y0 = e.touches[0].clientY; _ptrS.dy = 0;
}, { passive: true });
document.addEventListener('touchmove', function (e) {
  if (!_ptrS.on || e.touches.length !== 1) return;
  var dy = e.touches[0].clientY - _ptrS.y0;
  if (dy <= 0 || ptrTop() > 0) { if (_ptrS.dy) { _ptrS.dy = 0; ptrHide(); } _ptrS.on = false; return; }
  if (dy < 6) return;
  _ptrS.dy = dy;
  if (e.cancelable) e.preventDefault();
  ptrShow(dy);
}, { passive: false });
document.addEventListener('touchend', function () {
  if (!_ptrS.on) return;
  _ptrS.on = false;
  var dy = _ptrS.dy; _ptrS.dy = 0;
  if (dy >= 62) ptrStart(); else ptrHide();
}, { passive: true });
document.addEventListener('touchcancel', function () {
  if (_ptrS.on) { _ptrS.on = false; _ptrS.dy = 0; ptrHide(); }
}, { passive: true });
/* ترميم مرة واحدة عند الفتح: هايلايتس قديمة من غير ميديا */
setTimeout(function () {
  try {
    if (typeof SYNC !== 'undefined' && SYNC.active && SYNC.active() && SYNC.repairHighlightMedia) {
      SYNC.repairHighlightMedia().then(function (r) { if (r && (r.fixed || r.removed)) { render._keepScroll = true; try { render(); } catch (e) { } } });
    }
  } catch (e) { }
}, 4000);
