// えらんだ写真を iPad の中（IndexedDB）に保存して、次からすぐ選べるようにする
(function () {
  const DB_NAME = 'puchipuchi';
  const STORE = 'photos';
  const MAX_PHOTOS = 40;

  function open() {
    return new Promise((resolve, reject) => {
      if (!self.indexedDB) return reject(new Error('no indexedDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function tx(mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const store = t.objectStore(STORE);
      const result = fn(store);
      t.oncomplete = () => resolve(result && result.result !== undefined ? result.result : result);
      t.onerror = () => reject(t.error);
    }));
  }

  async function list() {
    try {
      const all = await tx('readonly', (s) => s.getAll());
      return (all || []).sort((a, b) => b.added - a.added);
    } catch (e) {
      return [];
    }
  }

  async function add(blob) {
    const item = { id: 'p' + Date.now() + Math.floor(Math.random() * 1000), blob, added: Date.now() };
    try {
      await tx('readwrite', (s) => s.put(item));
      const all = await list();
      for (const old of all.slice(MAX_PHOTOS)) await remove(old.id);
    } catch (e) { /* 保存できなくても遊べる */ }
    return item;
  }

  async function remove(id) {
    try { await tx('readwrite', (s) => s.delete(id)); } catch (e) { /* noop */ }
  }

  self.PhotoStore = { list, add, remove, MAX_PHOTOS };
})();
