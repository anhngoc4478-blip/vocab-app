// Đồng bộ dữ liệu giữa các thiết bị bằng Firebase (đăng nhập Google + Firestore).
//
// Cấu trúc trên Firestore:
//   users/{uid}/words/{wordId}  { data: JSON của từ, updated: ms, deleted: bool }
//   users/{uid}/meta/main       { data: JSON {settings, newToday}, updated: ms }
//   users/{uid}/logs/{YYYY-MM}  { entries: [{t, r}, …] }
//
// Nguyên tắc: dữ liệu trong trình duyệt vẫn là bản chính để app chạy cả khi offline.
// Mỗi từ có mốc `updated`; khi hai bên khác nhau, bản sửa sau cùng thắng.

const V = "13.3.0";
const BATCH = 400;

export async function startSync(firebaseConfig, app) {
  const [{ initializeApp }, authMod, fsMod] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
  ]);
  const { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged } = authMod;
  const { getFirestore, collection, doc, onSnapshot, getDocs, getDoc, writeBatch, setDoc, deleteDoc, arrayUnion } = fsMod;

  const fbApp = initializeApp(firebaseConfig);
  const auth = getAuth(fbApp);
  const fs = getFirestore(fbApp);

  let user = null, unsubs = [], ready = false;
  let pending = { words: new Set(), meta: false };
  let flushTimer = null, lastSynced = null, error = null;

  const status = () => app.onStatus({ user, ready, lastSynced, error, busy: !!flushTimer });
  const path = (...p) => ["users", user.uid, ...p].join("/");

  // ---------- Gộp dữ liệu từ máy chủ vào máy ----------
  function mergeWords(docs, first) {
    const db = app.db();
    const local = new Map(db.words.map(w => [w.id, w]));
    let changed = false;

    for (const d of docs) {
      const r = d.data();
      const l = local.get(d.id);
      if (r.deleted) {
        if (l && (l.updated || 0) <= r.updated) { local.delete(d.id); changed = true; }
        else if (l) pending.words.add(d.id); // máy này sửa sau khi máy kia xóa → giữ lại
        continue;
      }
      const rw = app.reviveWord(JSON.parse(r.data));
      if (l) {
        if ((rw.updated || 0) > (l.updated || 0)) { local.set(d.id, rw); changed = true; }
        else if ((l.updated || 0) > (rw.updated || 0)) pending.words.add(d.id);
      } else if ((db.tomb[d.id] || 0) > (rw.updated || 0)) {
        pending.words.add(d.id); // máy này đã xóa sau đó → đẩy lệnh xóa
      } else { local.set(d.id, rw); changed = true; }
    }

    if (first) {
      // Từ chỉ có trên máy này: đẩy lên. Nếu trùng chữ với một từ đã có trên máy chủ
      // (vd: cả hai máy cùng nạp HSK1), giữ bản đã ôn nhiều hơn để không bị nhân đôi.
      const remoteIds = new Set(docs.filter(d => !d.data().deleted).map(d => d.id));
      const remoteByText = new Map();
      for (const [id, w] of local) if (remoteIds.has(id)) remoteByText.set(w.word, w);
      for (const [id, w] of [...local]) {
        if (remoteIds.has(id)) continue;
        const twin = remoteByText.get(w.word);
        if (twin) {
          if ((w.card.reps || 0) > (twin.card.reps || 0)) {
            local.set(twin.id, { ...w, id: twin.id, updated: Date.now() });
            pending.words.add(twin.id);
          }
          local.delete(id); changed = true;
        } else if (!(db.tomb[id] > 0)) pending.words.add(id);
      }
      // Từ đã xóa trên máy này khi chưa đăng nhập
      for (const id of Object.keys(db.tomb)) if (remoteIds.has(id) && !local.has(id)) pending.words.add(id);
    }

    if (changed) {
      db.words = [...local.values()];
      app.applyRemote();
    }
  }

  function mergeMeta(snap) {
    if (!snap.exists()) { pending.meta = true; return; }
    const r = snap.data(), db = app.db();
    if ((r.updated || 0) > (db.metaUpdated || 0)) {
      const m = JSON.parse(r.data);
      db.settings = m.settings || {}; db.newToday = m.newToday || db.newToday;
      db.metaUpdated = r.updated;
      app.applyRemote();
    } else if ((db.metaUpdated || 0) > (r.updated || 0)) pending.meta = true;
  }

  async function mergeLogs() {
    const db = app.db();
    const snap = await getDocs(collection(fs, path("logs")));
    const have = new Set(db.log.map(e => e.t));
    const remoteT = new Set();
    let added = false;
    snap.forEach(d => (d.data().entries || []).forEach(e => {
      remoteT.add(e.t);
      if (!have.has(e.t)) { db.log.push(e); have.add(e.t); added = true; }
    }));
    if (added) { db.log.sort((a, b) => a.t - b.t); app.applyRemote(); }
    // Đẩy các lượt ôn máy chủ chưa có
    await pushLogs(db.log.filter(e => !remoteT.has(e.t)));
  }

  async function pushLogs(entries) {
    if (!entries.length) return;
    const byMonth = {};
    for (const e of entries) {
      const k = new Date(e.t).toISOString().slice(0, 7);
      (byMonth[k] ||= []).push({ t: e.t, r: e.r });
    }
    for (const [k, list] of Object.entries(byMonth)) {
      for (let i = 0; i < list.length; i += 2000) {
        await setDoc(doc(fs, path("logs", k)), { entries: arrayUnion(...list.slice(i, i + 2000)) }, { merge: true });
      }
    }
    const db = app.db();
    db.logPushed = Math.max(db.logPushed || 0, ...entries.map(e => e.t));
    app.saveLocal();
  }

  // ---------- Đẩy thay đổi lên máy chủ ----------
  function schedule() {
    if (!user || !ready) return;
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, 1200);
    status();
  }

  async function flush() {
    flushTimer = null;
    if (!user) return;
    const db = app.db();
    const ids = [...pending.words]; pending.words.clear();
    const meta = pending.meta; pending.meta = false;
    const byId = new Map(db.words.map(w => [w.id, w]));
    try {
      for (let i = 0; i < ids.length; i += BATCH) {
        const b = writeBatch(fs);
        for (const id of ids.slice(i, i + BATCH)) {
          const w = byId.get(id);
          const ref = doc(fs, path("words", id));
          if (w) b.set(ref, { data: JSON.stringify(w), updated: w.updated || Date.now(), deleted: false });
          else b.set(ref, { deleted: true, updated: db.tomb[id] || Date.now() });
        }
        await b.commit();
      }
      if (meta) {
        await setDoc(doc(fs, path("meta", "main")), {
          data: JSON.stringify({ settings: db.settings, newToday: db.newToday }),
          updated: db.metaUpdated || Date.now(),
        });
      }
      await pushLogs(db.log.filter(e => e.t > (db.logPushed || 0)));
      lastSynced = new Date(); error = null;
    } catch (e) {
      console.error("Đồng bộ lỗi:", e);
      ids.forEach(id => pending.words.add(id)); if (meta) pending.meta = true;
      error = e.code === "permission-denied" ? "Máy chủ từ chối quyền (kiểm tra Security Rules)" : "Lỗi mạng, sẽ thử lại";
      setTimeout(schedule, 15000);
    }
    status();
  }

  // ---------- Đăng nhập / đăng xuất ----------
  onAuthStateChanged(auth, async u => {
    unsubs.forEach(f => f()); unsubs = [];
    user = u; ready = false; error = null;
    status();
    if (!u) return;
    try {
      let firstWords = true, firstMeta = true;
      await new Promise((resolve, reject) => {
        let got = 0;
        const done = () => { if (++got === 2) resolve(); };
        unsubs.push(onSnapshot(collection(fs, path("words")), snap => {
          const docs = firstWords ? snap.docs
            : snap.docChanges().filter(c => !c.doc.metadata.hasPendingWrites).map(c => c.doc);
          mergeWords(docs, firstWords);
          if (firstWords) { firstWords = false; done(); }
          else if (pending.words.size) schedule();
          lastSynced = new Date(); status();
        }, reject));
        unsubs.push(onSnapshot(doc(fs, path("meta", "main")), snap => {
          if (snap.metadata.hasPendingWrites) return;
          mergeMeta(snap);
          if (firstMeta) { firstMeta = false; done(); }
        }, reject));
      });
      ready = true;
      await mergeLogs();
      app.saveLocal();
      schedule();
      lastSynced = new Date();
    } catch (e) {
      console.error(e);
      error = e.code === "permission-denied" ? "Máy chủ từ chối quyền (kiểm tra Security Rules)" : "Không kết nối được máy chủ";
    }
    status();
  });

  return {
    async signIn() {
      const provider = new GoogleAuthProvider();
      try { await signInWithPopup(auth, provider); }
      catch (e) {
        if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") {
          await signInWithRedirect(auth, provider);
        } else if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") throw e;
      }
    },
    signOut: () => signOut(auth),
    // Gọi sau mỗi lần dữ liệu trên máy thay đổi
    changed({ words = [], meta = false }) {
      words.forEach(id => pending.words.add(id));
      if (meta) pending.meta = true;
      schedule();
    },
    syncNow: () => { if (user && ready) flush(); },

    // ---------- Bảng xếp hạng ----------
    // leaderboard/{uid} — ai đã đăng nhập cũng đọc được, mỗi người chỉ sửa được dòng của mình
    get user() { return user; },
    async boardList() {
      const snap = await getDocs(collection(fs, "leaderboard"));
      return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    },
    boardSet: entry => setDoc(doc(fs, "leaderboard", user.uid), entry),
    // Chỉ quản trị viên được xóa dòng (kể cả dòng của mình) — Security Rules kiểm tra
    boardLeave: () => deleteDoc(doc(fs, "leaderboard", user.uid)),
    // Quản trị: gỡ một người và chặn họ tự tham gia lại
    async boardRemove(uid, name) {
      const b = writeBatch(fs);
      b.delete(doc(fs, "leaderboard", uid));
      b.set(doc(fs, "leaderboardRemoved", uid), { name: name || "", at: Date.now() });
      await b.commit();
    },
    boardUnblock: uid => deleteDoc(doc(fs, "leaderboardRemoved", uid)),
    async boardRemovedList() {
      const snap = await getDocs(collection(fs, "leaderboardRemoved"));
      return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    },
    // Người dùng: mình có đang bị gỡ khỏi bảng không?
    async boardIsRemoved() {
      return (await getDoc(doc(fs, "leaderboardRemoved", user.uid))).exists();
    },
  };
}
