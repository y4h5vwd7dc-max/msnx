// netlify/lib/store.mjs
// Хранилище состояния (тикеты, сообщения, роли, назначения).
//   • Продакшн: Netlify Blobs (внешнее персистентное хранилище, настраивается Netlify автоматически).
//   • Вне Netlify (netlify dev без линка, локальные тесты): если заданы BLOBS_SITE_ID + BLOBS_TOKEN — тот же Blobs по API,
//     иначе — in-memory адаптер с тем же интерфейсом (данные живут до перезапуска процесса).
//   • casUpdate() — атомарное «прочитал → изменил → записал, если никто не успел изменить» (ETag / onlyIfNew).
import { getStore } from '@netlify/blobs';

/* ---------- in-memory адаптер (интерфейс совместим с Netlify Blobs Store) ---------- */
const MEM = new Map(); // key -> { v: Buffer, etag: string, metadata: object }
let memSeq = 0;
const toBuf = (v) => (Buffer.isBuffer(v) ? v : v instanceof ArrayBuffer ? Buffer.from(v) : ArrayBuffer.isView(v) ? Buffer.from(v.buffer, v.byteOffset, v.byteLength) : Buffer.from(String(v)));
const decode = (buf, type) => {
  if (type === 'json') return JSON.parse(buf.toString('utf8'));
  if (type === 'arrayBuffer') return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return buf.toString('utf8');
};
export const memoryStore = {
  kind: 'memory',
  async get(key, o = {}) { const e = MEM.get(key); return e ? decode(e.v, o.type) : null; },
  async getWithMetadata(key, o = {}) { const e = MEM.get(key); return e ? { data: decode(e.v, o.type), etag: e.etag, metadata: e.metadata || {} } : null; },
  async set(key, value, o = {}) {
    const cur = MEM.get(key);
    if (o.onlyIfNew && cur) return { modified: false };
    if (o.onlyIfMatch && (!cur || cur.etag !== o.onlyIfMatch)) return { modified: false };
    const etag = `m${++memSeq}`;
    MEM.set(key, { v: toBuf(value), etag, metadata: o.metadata || {} });
    return { modified: true, etag };
  },
  async setJSON(key, value, o) { return this.set(key, JSON.stringify(value), o); },
  async delete(key) { MEM.delete(key); },
  async list({ prefix = '' } = {}) { return { blobs: [...MEM.keys()].filter((k) => k.startsWith(prefix)).sort().map((key) => ({ key, etag: MEM.get(key).etag })), directories: [] }; },
};

/* ---------- обёртка: Netlify Blobs, при отсутствии окружения — память ---------- */
let warned = false;
const isEnvErr = (e) => !!e && (e.name === 'MissingBlobsEnvironmentError' || /blobs.*environment|environment.*blobs/i.test(String(e.message || '')));
const warnMem = () => {
  if (warned) return; warned = true;
  console.warn('[store] Netlify Blobs недоступны в этом окружении — используется in-memory хранилище (данные не сохраняются между перезапусками!)');
};

export function makeStore(name = 'maisonax') {
  let useMem = process.env.STORE_DRIVER === 'memory';
  // ВАЖНО: getStore() вызываем при КАЖДОЙ операции и не кэшируем результат. Netlify выдаёт функции временный токен
  // на время вызова; сохранённый между запросами Store через время получает «Token expired».
  const open = () => {
    const siteID = process.env.BLOBS_SITE_ID, token = process.env.BLOBS_TOKEN;
    return siteID && token ? getStore({ name, consistency: 'strong', siteID, token }) : getStore({ name, consistency: 'strong' });
  };
  const call = async (m, args) => {
    if (useMem) return memoryStore[m](...args);
    try { return await open()[m](...args); }
    catch (e) {
      if (isEnvErr(e) && process.env.STORE_FALLBACK !== 'off') { useMem = true; warnMem(); return memoryStore[m](...args); }
      throw e;
    }
  };
  return {
    get kind() { return useMem ? 'memory' : 'blobs'; },
    get: (...a) => call('get', a),
    getWithMetadata: (...a) => call('getWithMetadata', a),
    set: (...a) => call('set', a),
    setJSON: (...a) => call('setJSON', a),
    delete: (...a) => call('delete', a),
    list: (...a) => call('list', a),
  };
}

/* ---------- атомарное обновление JSON-документа ----------
   fn(current|null) -> { write?: any, result?: any }
     write === undefined  → записи нет, просто вернуть result
   При конфликте (кто-то успел записать раньше) цикл повторяется с свежими данными. */
export async function casUpdate(s, key, fn, tries = 8) {
  for (let i = 0; i < tries; i++) {
    const cur = await s.getWithMetadata(key, { type: 'json' });
    const out = (await fn(cur ? cur.data : null)) || {};
    if (out.write === undefined) return out.result;
    let r;
    if (!cur) r = await s.set(key, JSON.stringify(out.write), { onlyIfNew: true });
    else if (cur.etag) r = await s.set(key, JSON.stringify(out.write), { onlyIfMatch: cur.etag });
    else r = await s.set(key, JSON.stringify(out.write)); // ETag недоступен — запись без защиты от гонки
    if (!r || r.modified !== false) return out.result;
    await new Promise((res) => setTimeout(res, 25 + Math.random() * 60 * (i + 1)));
  }
  throw new Error('cas_conflict:' + key);
}
