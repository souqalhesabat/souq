/* مكالمات صوتية داخل التطبيق: WebRTC + إشارات Supabase (calls / call_signals) */
var CALL = (function () {
  'use strict';
  const STUN = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  let cur = null, pc = null, local = null, seen = {}, pend = [], poller = null, ringTimer = null, node = null, tick = null;
  const me = () => SB.uid();
  const ok = () => typeof SB !== 'undefined' && SB.uid && SB.uid() && window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  function name(uid) { const u = (DB.users || []).find(x => x.id === uid); return u ? u.name : ''; }
  function ui() {
    if (!cur) { if (node) { node.remove(); node = null; } return; }
    if (!node) { node = document.createElement('div'); node.className = 'call-ov'; node.id = 'callLive'; document.body.appendChild(node); const a = document.createElement('audio'); a.autoplay = true; a.id = 'callAudio'; a.setAttribute('playsinline', ''); node.appendChild(a); const c = document.createElement('div'); c.className = 'call-card'; c.id = 'callCard'; node.appendChild(c); node.addEventListener('click', onClick); }
    const c = node.querySelector('#callCard'), who = esc(name(cur.peer)); let h = '';
    if (cur.state === 'in') h = '<div class="call-av pulse in">' + ICO.phone + '</div><b>' + who + ' بيتصل بيك</b><p>مكالمة واردة</p><button class="btn btn-primary btn-block" data-c="accept">رد</button><button class="btn btn-line btn-block" data-c="decline" style="margin-top:8px">رفض</button>';
    else if (cur.state === 'out') h = '<div class="call-av pulse">' + ICO.phone + '</div><b>جاري الاتصال بـ ' + who + '…</b><button class="btn btn-line btn-block" data-c="end" style="margin-top:8px">إلغاء المكالمة</button>';
    else h = '<div class="call-av">' + ICO.phone + '</div><b>' + who + '</b><p id="callT">' + fmt() + '</p><button class="btn btn-line btn-block" data-c="mute">' + (cur.muted ? 'تشغيل المايك' : 'كتم') + '</button><button class="btn btn-primary btn-block" data-c="end" style="margin-top:8px">إنهاء</button>';
    c.innerHTML = h;
  }
  function fmt() { const s = Math.floor((Date.now() - (cur.t0 || Date.now())) / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  function onClick(e) {
    const b = e.target.closest('[data-c]'); if (!b || !cur) return; const a = b.dataset.c;
    if (a === 'accept') accept(); else if (a === 'decline') finish('declined'); else if (a === 'end') finish(cur.state === 'in' ? 'declined' : 'ended');
    else if (a === 'mute') { cur.muted = !cur.muted; if (local) local.getAudioTracks().forEach(t => t.enabled = !cur.muted); ui(); }
  }
  async function ice() {
    try {
      const s = SB.session();
      const r = await fetch(SB.url + '/functions/v1/turn_credentials', { method: 'POST', headers: { apikey: SB.key, Authorization: 'Bearer ' + (s && s.access_token), 'Content-Type': 'application/json' }, body: '{}' });
      if (r.ok) { const j = await r.json(); if (j && j.iceServers && j.iceServers.length) return { iceServers: j.iceServers }; }
    } catch (e) { }
    return { iceServers: STUN };
  }
  async function mkPc() {
    const cfg = await ice();
    pc = new RTCPeerConnection(cfg);
    pc.onicecandidate = e => { if (e.candidate && cur) sig('candidate', e.candidate.toJSON ? e.candidate.toJSON() : e.candidate); };
    pc.ontrack = e => { const a = document.getElementById('callAudio'); if (a) { a.srcObject = e.streams[0]; a.play().catch(() => { }); } };
    pc.onconnectionstatechange = () => { if (!cur) return; if (pc.connectionState === 'connected' && cur.state !== 'live') { cur.state = 'live'; cur.t0 = Date.now(); try { RING.stop(); } catch (e) { } ui(); tick = setInterval(() => { const t = document.getElementById('callT'); if (t && cur) t.textContent = fmt(); }, 1000); } if (pc.connectionState === 'failed') finish('ended'); };
    local.getTracks().forEach(t => pc.addTrack(t, local));
  }
  async function sig(kind, payload) { if (!cur) return; const r = await SB.insertQ('call_signals', { call_id: cur.id, from_id: me(), to_id: cur.peer, kind: kind, payload: payload || {} }); if (!r.ok) console.warn('call sig insert', kind, r.error, r.status); return r; }
  async function mic() { try { local = await navigator.mediaDevices.getUserMedia({ audio: true }); return true; } catch (e) { toast('مفيش إذن للمايك'); return false; } }
  async function start(chat) {
    if (!ok() || cur) return false;
    const peer = chat.a === me() ? chat.b : chat.a; if (!peer || !/^[0-9a-f-]{36}$/.test(chat.id)) return false;
    if (!(await mic())) return true;
    const r = await SB.rpc('start_call', { p_conversation: chat.id, p_kind: 'audio' });
    if (!r.ok || !r.data || r.data.status === 'busy') { stopMic(); toast(r.ok ? 'الطرف التاني في مكالمة' : 'مقدرناش نبدأ المكالمة'); return true; }
    cur = { id: r.data.id, peer: peer, state: 'out', caller: true }; seen = {}; pend = [];
    RING.start('out'); ui(); await mkPc();
    const off = await pc.createOffer(); await pc.setLocalDescription(off); await sig('offer', { sdp: off.sdp, type: off.type });
    ringTimer = setTimeout(() => { if (cur && cur.state === 'out') finish('missed'); }, 45000);
    arm(); return true;
  }
  async function accept() {
    if (!cur || cur.state !== 'in') return; try { RING.stop(); } catch (e) { }
    if (!(await mic())) { finish('declined'); return; }
    const r = await SB.rpc('set_call_status', { p_call: cur.id, p_status: 'accepted' }); if (!r.ok) { finish('ended', true); return; }
    cur.state = 'conn'; ui(); await mkPc(); arm(); await poll();
  }
  function stopMic() { if (local) { local.getTracks().forEach(t => t.stop()); local = null; } }
  function cleanup() {
    clearTimeout(ringTimer); clearInterval(tick); clearInterval(poller); poller = null; try { RING.stop(); } catch (e) { }
    if (pc) { try { pc.close(); } catch (e) { } pc = null; } stopMic(); cur = null; seen = {}; pend = []; ui();
  }
  async function finish(status, quiet) { const c = cur; if (!c) return; if (!quiet) { try { await SB.rpc('set_call_status', { p_call: c.id, p_status: status }); } catch (e) { } } cleanup(); }
  function arm() { if (!poller) poller = setInterval(poll, 1500); }
  let busy = false;
  async function poll() {
    if (!ok() || busy) return; busy = true;
    try {
      if (!cur) {
        const r = await SB.select('calls', 'select=*&callee_id=eq.' + me() + '&status=eq.ringing&order=created_at.desc&limit=1');
        if (r.ok && r.rows[0] && (Date.now() - new Date(r.rows[0].created_at).getTime()) < 60000) { const c = r.rows[0]; cur = { id: c.id, peer: c.caller_id, state: 'in', caller: false }; seen = {}; pend = []; try { RING.start('in'); } catch (e) { } ui(); arm(); }
        else if (poller && !cur) { clearInterval(poller); poller = null; }
        return;
      }
      const cr = await SB.select('calls', 'select=status&id=eq.' + cur.id);
      if (cr.ok && cr.rows[0] && /^(ended|declined|missed|busy)$/.test(cr.rows[0].status)) { cleanup(); return; }
      if (cur.state === 'in') return;
      const sr = await SB.select('call_signals', 'select=*&call_id=eq.' + cur.id + '&to_id=eq.' + me() + '&order=created_at.asc&limit=200');
      if (!sr.ok) return;
      for (const s of sr.rows) {
        if (seen[s.id] || !pc) continue; seen[s.id] = 1;
        try {
          if (s.kind === 'offer' && !cur.caller) { await pc.setRemoteDescription(s.payload); const ans = await pc.createAnswer(); await pc.setLocalDescription(ans); await sig('answer', { sdp: ans.sdp, type: ans.type }); cur.rd = true; pend.splice(0).forEach(x => pc.addIceCandidate(x).catch(() => { })); }
          else if (s.kind === 'answer' && cur.caller) { await pc.setRemoteDescription(s.payload); cur.rd = true; if (cur.state === 'out') { cur.state = 'conn'; clearTimeout(ringTimer); try { RING.stop(); } catch (e) { } ui(); } pend.splice(0).forEach(x => pc.addIceCandidate(x).catch(() => { })); }
          else if (s.kind === 'candidate') { if (cur.rd) pc.addIceCandidate(s.payload).catch(() => { }); else pend.push(s.payload); }
          else if (s.kind === 'bye') { cleanup(); return; }
        } catch (e) { console.warn('call sig', e); }
      }
    } finally { busy = false; }
  }
  return { start: start, poll: poll, active: () => !!cur, ok: ok, dbg: () => cur, turn: null };
})();
