// netlify/lib/support.mjs
// Служба поддержки MAISONAX: вызов оператора (сайт / бот / Mini App), тикеты, закрепление за оператором,
// передача диалога, уведомления в Telegram, API для Mini App и совместимый API для виджета сайта.
//
// Модуль не импортирует api.mjs (нет циклов): всё нужное приходит через createSupport(deps).
// Всё состояние — во внешнем хранилище (Netlify Blobs или in-memory fallback, см. store.mjs).
//
// Ключи хранилища (префикс sp:):
//   sp:t:<tid>            тикет                      sp:m:<tid>:<id16>   сообщение
//   sp:v:<tid> / sp:gv    версии для long-poll       sp:open             индекс открытых тикетов
//   sp:seq                счётчик номеров            sp:uc:<uid>         активный тикет Telegram-клиента
//   sp:sid:<sid>          активный тикет сайта       sp:cur:<opId>       «режим ответа» оператора в боте
//   sp:tm:<chat>:<mid>    сообщение бота -> тикет    sp:cid:<tid>:<cid>  дедупликация повторов
//   sp:rl:<key>           анти-спам                  sp:seen:<tid>       последняя активность клиента в Mini App
import crypto from 'node:crypto';
import { casUpdate } from './store.mjs';

export const BTN = {
  client: { ru: '👤 Оператор', en: '👤 Operator', hy: '👤 Օպերատոր' },
  staff: { ru: '🎧 Поддержка', en: '🎧 Support', hy: '🎧 Աջակցություն' },
};
const BTN_TEXTS = new Set([...Object.values(BTN.client), ...Object.values(BTN.staff)]);
const LANGS = ['ru', 'en', 'hy'];

/* ---------- тексты ---------- */
const T = {
  ru: {
    // клиент
    call_ok: '✅ <b>Оператор вызван.</b>\n\nПишите сообщения прямо сюда — они сразу уйдут оператору, ответ придёт в этот же чат.\nЗавершить диалог: /endchat',
    have_open: 'Диалог с оператором уже открыт — просто пишите сюда. Завершить: /endchat',
    no_open: 'Открытого диалога нет. Вызвать оператора: /operator',
    connected: 'Подключен оператор: {n}',
    switched: 'Оператор переключён: {n}',
    op_says: '👤 <b>{n}</b>\n{text}',
    closed: '✅ Диалог завершён. Спасибо, что обратились в MAISONAX!',
    rate_ask: 'Оцените, пожалуйста, качество поддержки:',
    rate_thanks: 'Спасибо за оценку! 💙',
    text_only: 'Пока доставляется только текст. Опишите вопрос сообщением.',
    too_fast: 'Слишком часто. Подождите немного и попробуйте снова.',
    open_app: '📱 Открыть в приложении',
    end_btn: '✖ Завершить диалог',
    skip: 'Пропустить',
    staff_self: 'Вы — оператор. Диалоги клиентов находятся в разделе «Служба поддержки».',
    // команда
    new_call: '🆘 <b>Вызов оператора</b>',
    live: '💬 <b>Диалог с клиентом</b>',
    done: '✅ <b>Диалог завершён</b>',
    new_msg: '💬 <b>Новое сообщение клиента</b>',
    handed: '↪ <b>Вам передан диалог</b>',
    chan: 'Канал', chan_site: 'Сайт', chan_bot: 'Бот', chan_app: 'Mini App',
    st_waiting: 'Ждёт оператора', st_connected: 'Подключен оператор: {n}', st_switched: 'Оператор переключён: {n}',
    st_rating: 'Ожидает оценки клиента', st_closed: 'Закрыт',
    handoff: '↪ Передача: {a} → {b}', note: 'Заметка',
    tr_bot: 'Переписка с ботом',
    b_take: '✋ Взять в работу', b_takeover: '⚡ Перехватить', b_tr: '↪ Передать оператору', b_app: '📱 Открыть в Mini App',
    b_close: '✖ Закрыть', b_wr: '✍️ Отвечать здесь', b_yes: '✅ Да, закрыть', b_no: '← Отмена', b_back: '← Назад',
    cb_taken: 'Уже подключён: {n}', cb_ok_take: 'Вы подключены к диалогу', cb_closed: 'Диалог уже закрыт', cb_denied: 'Нет доступа',
    cb_nf: 'Обращение не найдено', cb_tr_ok: 'Передано: {n}', cb_same: 'Диалог уже у этого оператора', cb_cl_ok: 'Диалог закрыт', cb_wr: 'Режим ответа включён',
    cb_pick: 'Выберите оператора', cb_noops: 'Нет других операторов',
    pick: '↪ Кому передать?',
    taken_over: '⚡ {n} перехватил диалог #T{num}',
    rated: '⭐ Оценка клиента: <b>{v}/5</b> · #T{num}', rated_skip: '⏭ Клиент пропустил оценку · #T{num}',
    cur_on: '✍️ Режим ответа: сообщения уходят клиенту (#T{num}). Выйти: /leave',
    cur_off: '✅ Режим ответа выключен.',
    taken_other: 'Диалог ведёт {n}. Передача — кнопка «Передать оператору».',
    closed_reply: 'Диалог уже закрыт — сообщение не доставлено.',
    stats: '🎧 <b>Служба поддержки</b>\n\nЖдут оператора: <b>{w}</b>\nВ работе: <b>{a}</b>\nМои диалоги: <b>{m}</b>',
    sla: '⏰ Клиент ждёт оператора уже {m} мин · #T{num}',
    sla_reply: '⏰ Клиент ждёт ответа уже {m} мин · #T{num}',
    wr_hint: 'Ответьте на это сообщение (reply) или включите «Отвечать здесь», чтобы писать клиенту из бота.',
  },
  en: {
    call_ok: '✅ <b>Operator requested.</b>\n\nWrite your messages right here — they go straight to the operator and the reply arrives in this chat.\nEnd the chat: /endchat',
    have_open: 'A chat with an operator is already open — just write here. End it: /endchat',
    no_open: 'No open chat. Call an operator: /operator',
    connected: 'Operator connected: {n}',
    switched: 'Operator switched: {n}',
    op_says: '👤 <b>{n}</b>\n{text}',
    closed: '✅ The chat is over. Thank you for contacting MAISONAX!',
    rate_ask: 'Please rate our support:',
    rate_thanks: 'Thank you for your rating! 💙',
    text_only: 'Only text is delivered for now. Please describe your question in a message.',
    too_fast: 'Too many attempts. Please wait a bit and try again.',
    open_app: '📱 Open in the app',
    end_btn: '✖ End chat',
    skip: 'Skip',
    staff_self: 'You are an operator. Client chats are in the “Support desk” section.',
    new_call: '🆘 <b>Operator requested</b>',
    live: '💬 <b>Client chat</b>',
    done: '✅ <b>Chat finished</b>',
    new_msg: '💬 <b>New client message</b>',
    handed: '↪ <b>A chat was handed to you</b>',
    chan: 'Channel', chan_site: 'Website', chan_bot: 'Bot', chan_app: 'Mini App',
    st_waiting: 'Waiting for an operator', st_connected: 'Operator connected: {n}', st_switched: 'Operator switched: {n}',
    st_rating: 'Waiting for client rating', st_closed: 'Closed',
    handoff: '↪ Handoff: {a} → {b}', note: 'Note',
    tr_bot: 'Chat with the bot',
    b_take: '✋ Take', b_takeover: '⚡ Take over', b_tr: '↪ Hand over', b_app: '📱 Open in Mini App',
    b_close: '✖ Close', b_wr: '✍️ Reply here', b_yes: '✅ Yes, close', b_no: '← Cancel', b_back: '← Back',
    cb_taken: 'Already connected: {n}', cb_ok_take: 'You are connected', cb_closed: 'Already closed', cb_denied: 'No access',
    cb_nf: 'Ticket not found', cb_tr_ok: 'Handed to: {n}', cb_same: 'Already with this operator', cb_cl_ok: 'Chat closed', cb_wr: 'Reply mode on',
    cb_pick: 'Pick an operator', cb_noops: 'No other operators',
    pick: '↪ Hand over to:',
    taken_over: '⚡ {n} took over chat #T{num}',
    rated: '⭐ Client rating: <b>{v}/5</b> · #T{num}', rated_skip: '⏭ Client skipped the rating · #T{num}',
    cur_on: '✍️ Reply mode: your messages go to the client (#T{num}). Exit: /leave',
    cur_off: '✅ Reply mode off.',
    taken_other: 'This chat is handled by {n}. Use “Hand over” to pass it on.',
    closed_reply: 'The chat is closed — message not delivered.',
    stats: '🎧 <b>Support desk</b>\n\nWaiting for an operator: <b>{w}</b>\nIn progress: <b>{a}</b>\nMy chats: <b>{m}</b>',
    sla: '⏰ A client has been waiting for an operator for {m} min · #T{num}',
    sla_reply: '⏰ A client has been waiting for a reply for {m} min · #T{num}',
    wr_hint: 'Reply to this message or enable “Reply here” to write to the client from the bot.',
  },
  hy: {
    call_ok: '✅ <b>Օպերատորն կանչված է։</b>\n\nԳրեք հաղորդագրությունները անմիջապես այստեղ․ դրանք կուղարկվեն օպերատորին, պատասխանը կգա այս չատում։\nԱվարտել զրույցը՝ /endchat',
    have_open: 'Օպերատորի հետ զրույցն արդեն բաց է․ պարզապես գրեք այստեղ։ Ավարտել՝ /endchat',
    no_open: 'Բաց զրույց չկա։ Կանչել օպերատոր՝ /operator',
    connected: 'Միացել է օպերատոր՝ {n}',
    switched: 'Օպերատորը փոխվել է՝ {n}',
    op_says: '👤 <b>{n}</b>\n{text}',
    closed: '✅ Զրույցն ավարտված է։ Շնորհակալություն MAISONAX դիմելու համար։',
    rate_ask: 'Խնդրում ենք գնահատել աջակցության որակը․',
    rate_thanks: 'Շնորհակալություն գնահատականի համար։ 💙',
    text_only: 'Առայժմ առաքվում է միայն տեքստ։ Նկարագրեք ձեր հարցը հաղորդագրությամբ։',
    too_fast: 'Չափազանց հաճախ է։ Սպասեք և կրկին փորձեք։',
    open_app: '📱 Բացել հավելվածում',
    end_btn: '✖ Ավարտել զրույցը',
    skip: 'Բաց թողնել',
    staff_self: 'Դուք օպերատոր եք։ Հաճախորդների զրույցները «Աջակցության ծառայություն» բաժնում են։',
  },
};
const tx = (l, k, v = {}) => String((T[l]?.[k] ?? T.ru[k] ?? k)).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

/* ---------- готовые ответы оператора ({name} -> ", Имя клиента", {op} -> имя оператора) ---------- */
const SCRIPTS = [
  { title: 'Приветствие', ru: 'Здравствуйте{name}! Меня зовут {op}, я на связи. Чем могу помочь?', en: 'Hello{name}! My name is {op}. How can I help you?', hy: 'Բարև ձեզ{name}։ Ես {op}-ն եմ։ Ինչո՞վ կարող եմ օգնել։' },
  { title: 'Уточнить задачу', ru: 'Расскажите, пожалуйста, чуть подробнее о вашей задаче: что хотите автоматизировать и какими инструментами пользуетесь сейчас?', en: 'Could you tell me a bit more about your task: what would you like to automate and which tools do you use now?', hy: 'Խնդրում եմ մի փոքր ավելի մանրամասն պատմեք ձեր խնդրի մասին․ ինչ եք ուզում ավտոմատացնել և ինչ գործիքներ եք օգտագործում հիմա։' },
  { title: 'Запросить контакт', ru: 'Оставьте, пожалуйста, удобный способ связи (Telegram или телефон) — мы вернёмся с деталями.', en: 'Please leave a convenient way to reach you (Telegram or phone) and we will get back to you with details.', hy: 'Խնդրում եմ թողեք կապի հարմար եղանակ (Telegram կամ հեռախոս), և մենք կվերադառնանք մանրամասներով։' },
  { title: 'Стоимость', ru: 'Стоимость зависит от объёма задач и интеграций. Сначала уточню детали, затем назову точную цифру и сроки.', en: 'The price depends on the scope and integrations. I will clarify the details first, then give you an exact price and timeline.', hy: 'Արժեքը կախված է խնդիրների ծավալից և ինտեգրացիաներից։ Սկզբում կճշտեմ մանրամասները, ապա կանվանեմ ճշգրիտ գումարը և ժամկետները։' },
  { title: 'Сроки', ru: 'Сроки зависят от сложности проекта. После уточнения деталей я назову ориентир по срокам.', en: 'Timing depends on the project complexity. Once I clarify the details, I will give you an estimate.', hy: 'Ժամկետները կախված են նախագծի բարդությունից։ Մանրամասները ճշտելուց հետո կնշեմ մոտավոր ժամկետները։' },
  { title: 'Минуту, уточняю', ru: 'Минуту, уточняю информацию и сразу отвечу.', en: 'One moment, I am checking and will reply shortly.', hy: 'Մեկ րոպե, ճշտում եմ և շուտով կպատասխանեմ։' },
  { title: 'Завершение', ru: 'Спасибо за обращение{name}! Если появятся вопросы — пишите, мы на связи.', en: 'Thank you for contacting us{name}! If you have more questions, feel free to write.', hy: 'Շնորհակալություն դիմելու համար{name}։ Հարցերի դեպքում գրեք, մենք կապի մեջ ենք։' },
];
const fillScript = (txt, name, op) => txt.replace(/\{name\}/g, name && name !== 'Гость' ? ', ' + name : '').replace(/\{op\}/g, op || 'оператор');

/* ---------- утилиты ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cleanTxt = (s, n) => String(s == null ? '' : s).replace(/\u0000/g, '').trim().slice(0, n);
const cleanLine = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const cleanSid = (s) => (typeof s === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(s) ? s : '');
const cleanTid = (s) => (typeof s === 'string' && /^[a-z0-9]{6,16}$/.test(s) ? s : '');
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const pad16 = (id) => String(id).padStart(16, '0');
const OPEN = new Set(['waiting', 'active', 'rating']);
const live = (t) => t && (t.status === 'waiting' || t.status === 'active');

const K = {
  t: (id) => `sp:t:${id}`, m: (tid, id) => `sp:m:${tid}:${pad16(id)}`, mp: (tid) => `sp:m:${tid}:`,
  v: (tid) => `sp:v:${tid}`, gv: 'sp:gv', open: 'sp:open', seq: 'sp:seq',
  uc: (uid) => `sp:uc:${uid}`, sid: (sid) => `sp:sid:${sid}`, cur: (uid) => `sp:cur:${uid}`,
  tm: (chat, mid) => `sp:tm:${chat}:${mid}`, cid: (tid, cid) => `sp:cid:${tid}:${cid}`, rl: (k) => `sp:rl:${k}`, seen: (tid) => `sp:seen:${tid}`,
};

export function createSupport(D) {
  const { tg, send, store, getTeam, ADMIN_ID, WEBAPP_URL, getJ, putJ, esc, safeEq, getUser, ulang } = D;
  const ENV = (k) => process.env[k] || '';
  const SLA_MIN = Number(ENV('SUPPORT_SLA_MIN')) || 5;

  const J = (data, status = 200, extra = {}) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
  const plain = (chat, text, kb) => send(chat, text, kb, { plain: true });

  /* ===================== операторы и роли ===================== */
  // Роли на сервере по Telegram ID: founder = ADMIN_ID, operator = менеджеры команды (team, управляется основателем в Mini App → «Команда»), остальные = client.
  let namesEnv = null;
  const nameOverrides = () => {
    if (namesEnv) return namesEnv;
    namesEnv = {};
    for (const p of ENV('SUPPORT_NAMES').split(',')) { const [id, ...n] = p.split(':'); if (id && n.length) namesEnv[Number(id.trim())] = n.join(':').trim(); }
    return namesEnv;
  };
  async function operators(s) {
    const team = await getTeam(s);
    const m = new Map([[ADMIN_ID, { id: ADMIN_ID, role: 'founder', tn: null }]]);
    for (const [id, v] of Object.entries(team)) if (v && v.role === 'manager') m.set(Number(id), { id: Number(id), role: 'operator', tn: v.name });
    const out = [];
    for (const o of m.values()) {
      const u = await getUser(s, o.id).catch(() => null);
      out.push({ id: o.id, role: o.role, name: firstName(nameOverrides()[o.id] || o.tn || u?.name) || (o.role === 'founder' ? 'Owner' : 'ID ' + o.id) });
    }
    return out;
  }
  const opOf = async (s, uid) => (await operators(s)).find((o) => o.id === Number(uid)) || null;
  const roleName = async (s, uid) => (await opOf(s, uid))?.role || 'client';

  /* ===================== хранилище: версии, индекс, антиспам ===================== */
  const ver = () => Date.now() * 10 + crypto.randomInt(10);
  async function bumpV(s, tid) { const v = ver(); await Promise.all([putJ(s, K.v(tid), v), putJ(s, K.gv, v)]); return v; }
  async function waitVer(s, key, cv, waitSec) {
    let v = await getJ(s, key); const end = Date.now() + Math.min(6000, Math.max(0, waitSec * 1000));
    while (cv && String(v ?? 0) === String(cv) && Date.now() < end) { await sleep(800); v = await getJ(s, key); }
    return v ?? 0;
  }
  async function hit(s, key, minGap, max, windowMs) {
    const k = K.rl(key), now = Date.now(), st = (await getJ(s, k)) || { t: [] };
    const t = st.t.filter((x) => now - x < windowMs);
    if (t.length && now - t[t.length - 1] < minGap) return false;
    if (t.length >= max) return false;
    t.push(now); await putJ(s, k, { t });
    return true;
  }
  const openIdx = (s, tid, add) => casUpdate(s, K.open, (cur) => {
    const ids = (cur?.ids || []).filter((x) => x !== tid);
    if (add) ids.push(tid);
    return { write: { ids: ids.slice(-500) } };
  });
  const nextNum = (s) => casUpdate(s, K.seq, (cur) => { const n = (cur?.n || 1000) + 1; return { write: { n }, result: n }; });
  const getT = (s, tid) => (cleanTid(tid) ? getJ(s, K.t(tid)) : null);

  // Атомарное изменение тикета: fn(копия) -> {error}|{noop}|{...extra} (любой другой объект = записать)
  async function mutate(s, tid, fn) {
    return casUpdate(s, K.t(tid), (cur) => {
      if (!cur) return { result: { ok: false, error: 'nf' } };
      const t = structuredClone(cur);
      const r = fn(t) || {};
      if (r.error) return { result: { ok: false, ...r } };
      if (r.noop) return { result: { ok: true, noop: true, t: cur } };
      t.rev = (cur.rev || 0) + 1; t.updated_at = Date.now();
      return { write: t, result: { ok: true, ...r, t } };
    });
  }
  const logEv = (t, e) => { (t.log ||= []).push({ at: Date.now(), ...e }); if (t.log.length > 30) t.log.splice(0, t.log.length - 30); };

  async function addMsg(s, tid, m) {
    const id = Date.now() * 10 + crypto.randomInt(10);
    const rec = { id, tid, ts: Date.now(), ...m };
    await putJ(s, K.m(tid, id), rec);
    await bumpV(s, tid);
    return rec;
  }
  async function msgsAfter(s, tid, after, staff) {
    const { blobs } = await s.list({ prefix: K.mp(tid) });
    let keys = blobs.map((b) => b.key).sort();
    if (after) { const cut = K.m(tid, after); keys = keys.filter((k) => k > cut); } else keys = keys.slice(-100);
    keys = keys.slice(0, 100);
    const all = (await Promise.all(keys.map((k) => getJ(s, k)))).filter(Boolean);
    return staff ? all : all.filter((m) => !m.internal);
  }

  /* ===================== представление ===================== */
  const clientLang = (t) => (LANGS.includes(t.client?.lang) ? t.client.lang : 'ru');
  const statusText = (t, l) => {
    if (t.status === 'waiting') return tx(l, 'st_waiting');
    if (t.status === 'active') return tx(l, t.sub === 'switched' ? 'st_switched' : 'st_connected', { n: t.assignee?.name || '—' });
    if (t.status === 'rating') return tx(l, 'st_rating');
    return tx(l, 'st_closed') + (t.rating?.value ? ` · ⭐ ${t.rating.value}/5` : '');
  };
  const pubStaff = (t, l = 'ru') => ({
    id: t.id, num: t.num, channel: t.channel, status: t.status, sub: t.sub || null, status_text: statusText(t, l),
    client: { name: t.client.name, username: t.client.username || null, lang: t.client.lang, uid: t.client.uid || null },
    page: t.page || '', assignee: t.assignee || null, handoff: t.handoff || null, last: t.last || null, awaiting: !!t.awaiting,
    transcript: t.transcript || [], created_at: t.created_at, updated_at: t.updated_at, claimed_at: t.claimed_at || null, rating: t.rating || null, rev: t.rev || 0,
  });
  const pubClient = (t) => {
    const l = clientLang(t);
    return { id: t.id, num: t.num, status: t.status, sub: t.sub || null, status_text: statusText({ ...t, rating: null }, l), operator: t.assignee?.name || null, created_at: t.created_at, rating: t.rating || null };
  };
  const pubMsg = (m, staff, l) => ({
    id: m.id, from: m.from, kind: m.kind || null, text: m.text || '', op: m.op || null, ts: m.ts, cid: m.cid || null,
    ...(staff && m.internal ? { internal: true } : {}), ...(staff && m.opId ? { opId: m.opId } : {}),
  });

  const snippet = (t) => {
    if (t.last?.text) return t.last.text;
    return '';
  };
  const clientLink = (t) => {
    const n = esc(t.client.name || '—');
    if (t.client.username) return `<b>${n}</b> · @${esc(t.client.username)}`;
    if (t.client.uid) return `<a href="tg://user?id=${t.client.uid}">${n}</a>`;
    return `<b>${n}</b>`;
  };
  function cardText(t, l, head) {
    const h = head || (t.status === 'waiting' ? tx(l, 'new_call') : t.status === 'active' ? tx(l, 'live') : tx(l, 'done'));
    const lines = [`${h} · #T${t.num}`, `👤 ${clientLink(t)}`, `🔗 ${tx(l, 'chan')}: ${tx(l, 'chan_' + t.channel)} · 🌐 ${String(t.client.lang || 'ru').toUpperCase()}`];
    if (t.page) lines.push(`📄 ${esc(t.page.slice(0, 120))}`);
    const sn = snippet(t);
    if (sn) lines.push('', `💬 «${esc(sn.slice(0, 500))}»`);
    else if (t.transcript?.length) lines.push('', `<b>${tx(l, 'tr_bot')}:</b>`, ...t.transcript.slice(-4).map((x) => `${x[0] === 'me' ? '👤' : '🤖'} ${esc(String(x[1]).slice(0, 200))}`));
    lines.push('', `📌 <b>${esc(statusText(t, l))}</b>`);
    if (t.handoff && t.status === 'active') {
      lines.push(esc(tx(l, 'handoff', { a: t.handoff.from || '—', b: t.assignee?.name || '—' })));
      if (t.handoff.note) lines.push(`📝 ${tx(l, 'note')}: ${esc(t.handoff.note.slice(0, 300))}`);
    }
    return lines.join('\n').slice(0, 3900);
  }
  const appUrl = (tid) => `${WEBAPP_URL}/#support=${tid}`;
  function kbFor(t, l, op) {
    const app = { text: tx(l, 'b_app'), web_app: { url: appUrl(t.id) } };
    if (t.status === 'closed' || t.status === 'rating') return { inline_keyboard: [[app]] };
    const mine = t.assignee?.id === op.id, founder = op.role === 'founder', rows = [];
    if (t.status === 'waiting') {
      rows.push([{ text: tx(l, 'b_take'), callback_data: `sp:tk:${t.id}` }, { text: tx(l, 'b_tr'), callback_data: `sp:tr:${t.id}` }]);
      rows.push([app, { text: tx(l, 'b_close'), callback_data: `sp:cl:${t.id}` }]);
    } else if (mine) {
      rows.push([{ text: tx(l, 'b_wr'), callback_data: `sp:wr:${t.id}` }, app]);
      rows.push([{ text: tx(l, 'b_tr'), callback_data: `sp:tr:${t.id}` }, { text: tx(l, 'b_close'), callback_data: `sp:cl:${t.id}` }]);
    } else if (founder) {
      rows.push([{ text: tx(l, 'b_takeover'), callback_data: `sp:tf:${t.id}` }, app]);
      rows.push([{ text: tx(l, 'b_tr'), callback_data: `sp:tr:${t.id}` }, { text: tx(l, 'b_close'), callback_data: `sp:cl:${t.id}` }]);
    } else rows.push([app]);
    return { inline_keyboard: rows };
  }
  const tgOk = (r) => !!(r && r.ok);
  const isNotModified = (r) => /not modified/i.test(r?.description || '');

  async function rememberMsg(s, chat, r, tid) {
    const mid = r?.result?.message_id;
    if (tgOk(r) && mid) await putJ(s, K.tm(chat, mid), { tid });
    return tgOk(r) && mid ? mid : null;
  }
  // Отправка карточки одному оператору; запоминает message_id для последующего editMessageText
  async function sendCard(s, t, op, head) {
    const l = await ulang(s, op.id);
    const r = await plain(op.id, cardText(t, l, head), kbFor(t, l, op));
    return rememberMsg(s, op.id, r, t.id);
  }
  async function notifyNew(s, t) {
    const ops = await operators(s), map = {};
    await Promise.all(ops.map(async (op) => { const mid = await sendCard(s, t, op); if (mid) map[op.id] = mid; }));
    await mutate(s, t.id, (x) => { x.tg = { ...(x.tg || {}), ...map }; return { noRev: true }; });
    return map;
  }
  // Обновляет карточки у всех операторов (статус виден всем: «Подключен оператор: Давид»)
  async function refreshCards(s, t) {
    const fresh = (await getJ(s, K.t(t.id))) || t, ops = await operators(s);
    await Promise.all(Object.entries(fresh.tg || {}).map(async ([chat, mid]) => {
      const op = ops.find((o) => o.id === Number(chat)); if (!op) return;
      const l = await ulang(s, op.id);
      const r = await tg('editMessageText', { chat_id: Number(chat), message_id: mid, text: cardText(fresh, l), parse_mode: 'HTML', reply_markup: kbFor(fresh, l, op), link_preview_options: { is_disabled: true } });
      if (!tgOk(r) && !isNotModified(r)) console.error('sp refresh:', r.description || r.error);
    }));
  }
  async function notifyClientMsg(s, t, ids) {
    if (!ids.length) return;
    const ops = await operators(s);
    await Promise.all(ids.map(async (id) => {
      const op = ops.find((o) => o.id === id); if (!op) return;
      const l = await ulang(s, op.id);
      const r = await plain(op.id, cardText(t, l, tx(l, 'new_msg')), kbFor(t, l, op));
      await rememberMsg(s, op.id, r, t.id);
    }));
  }
  const toClientTg = async (s, t, text, kb) => (t.client.uid ? plain(t.client.uid, text, kb) : null);
  const sysMsg = (s, t, kind, text, extra = {}) => addMsg(s, t.id, { from: 'system', kind, text, ...extra });

  /* ===================== ядро: создание тикета ===================== */
  async function createTicket(s, { channel, client, page = '', text = '', transcript = [] }) {
    const ptr = client.uid ? K.uc(client.uid) : K.sid(client.sid), exId = await getJ(s, ptr);
    if (exId) {
      const ex = await getJ(s, K.t(exId));
      if (ex && OPEN.has(ex.status)) {
        if (ex.status === 'rating' && channel !== 'site') await finalize(s, ex, 'auto'); // старый диалог ждал оценку — закрываем и начинаем новый
        else return { ok: true, t: ex, existing: true };
      }
    }
    if (!(await hit(s, 'c:' + (client.uid || client.sid), 15000, 6, 3600000))) return { ok: false, error: 'rate' };
    const id = Date.now().toString(36).padStart(9, '0') + crypto.randomBytes(2).toString('hex'), num = await nextNum(s), now = Date.now();
    const t = {
      id, num, channel, client: { uid: client.uid || null, sid: client.sid || null, name: cleanLine(client.name, 60) || 'Гость', username: client.username || null, lang: LANGS.includes(client.lang) ? client.lang : 'ru' },
      page: cleanLine(page, 200), transcript: (Array.isArray(transcript) ? transcript.slice(-12) : []).map((x) => (Array.isArray(x) ? [x[0] === 'me' ? 'me' : 'bot', cleanLine(x[1], 300)] : null)).filter(Boolean),
      status: 'waiting', sub: null, assignee: null, handoff: null, created_at: now, updated_at: now, last: null, awaiting: false, cn: 0, tg: {}, notif: {}, rating: null, log: [{ at: now, action: 'create', name: client.name || '' }], rev: 1,
    };
    const first = cleanTxt(text, 1000);
    if (first) { t.last = { at: now, from: 'client', text: first.slice(0, 200) }; t.awaiting = true; t.cn = 1; }
    await putJ(s, K.t(id), t);
    await Promise.all([putJ(s, ptr, id), openIdx(s, id, true)]);
    if (first) await addMsg(s, id, { from: 'client', text: first });
    await bumpV(s, id);
    await notifyNew(s, t);
    return { ok: true, t: (await getJ(s, K.t(id))) || t };
  }

  /* ===================== ядро: сообщения клиента ===================== */
  async function clientSay(s, tid, text, cid) {
    text = cleanTxt(text, 1000);
    if (!text) return { ok: false, error: 'empty' };
    if (cid) { const ex = await getJ(s, K.cid(tid, cid)); if (ex) return { ok: true, id: ex.id, dup: true }; }
    const now = Date.now();
    const res = await mutate(s, tid, (t) => {
      if (!live(t)) return { error: 'state', state: t.status };
      t.last = { at: now, from: 'client', text: text.slice(0, 200) }; t.awaiting = true; t.cn = (t.cn || 0) + 1; t.notif ||= {};
      const rcpt = t.assignee ? [...new Set([t.assignee.id, ADMIN_ID])] : null, notify = [];
      const ids = rcpt || [-1]; // -1: «все операторы», троттлинг общий
      for (const id of ids) if (now - (t.notif[id] || 0) > 30000) { t.notif[id] = now; notify.push(id); }
      return { notify, all: !t.assignee };
    });
    if (!res.ok) return res;
    const rec = await addMsg(s, tid, { from: 'client', text, cid: cid || undefined });
    if (cid) await putJ(s, K.cid(tid, cid), { id: rec.id });
    if (res.notify.length) {
      const ops = await operators(s);
      await notifyClientMsg(s, res.t, res.all ? ops.map((o) => o.id) : res.notify);
    }
    return { ok: true, id: rec.id, t: res.t };
  }

  /* ===================== ядро: оператор ===================== */
  async function setCur(s, opId, tid) { if (tid) await putJ(s, K.cur(opId), { tid, at: Date.now() }); else await s.delete(K.cur(opId)); }
  const getCur = async (s, opId) => { const c = await getJ(s, K.cur(opId)); return c?.tid || null; };
  async function clearCurIf(s, opId, tid) { if (opId && (await getCur(s, opId)) === tid) await s.delete(K.cur(opId)); }

  async function announce(s, t, kind, name) { // системное сообщение клиенту о подключении/переключении (+ пуш в Telegram)
    const l = clientLang(t), text = tx(l, kind, { n: name });
    await sysMsg(s, t, kind, text, { op: name });
    if (t.client.uid && t.channel === 'bot') await toClientTg(s, t, `✅ ${esc(text)}`);
  }

  async function take(s, tid, actor, { force = false } = {}) {
    const now = Date.now();
    const res = await mutate(s, tid, (t) => {
      if (!live(t)) return { error: 'closed' };
      const cur = t.assignee;
      if (cur && cur.id === actor.id) return { noop: true };
      if (cur && !(force && actor.role === 'founder')) return { error: 'taken', by: cur };
      t.assignee = { id: actor.id, name: actor.name }; t.status = 'active'; t.sub = cur ? 'switched' : 'connected'; t.claimed_at = now;
      if (cur) t.handoff = { from: cur.name, by: actor.name, note: '', at: now };
      logEv(t, { action: cur ? 'takeover' : 'take', uid: actor.id, name: actor.name });
      return { prev: cur || null };
    });
    if (!res.ok || res.noop) return res;
    await setCur(s, actor.id, tid);
    await announce(s, res.t, res.t.sub === 'switched' ? 'switched' : 'connected', actor.name);
    if (res.prev) {
      await clearCurIf(s, res.prev.id, tid);
      const l = await ulang(s, res.prev.id);
      await plain(res.prev.id, tx(l, 'taken_over', { n: esc(actor.name), num: res.t.num }));
    }
    await refreshCards(s, res.t);
    return res;
  }

  async function transfer(s, tid, actor, toId, note) {
    const target = (await operators(s)).find((o) => o.id === Number(toId));
    if (!target) return { ok: false, error: 'target' };
    note = cleanTxt(note, 300);
    const now = Date.now();
    const res = await mutate(s, tid, (t) => {
      if (!live(t)) return { error: 'closed' };
      if (t.assignee && t.assignee.id !== actor.id && actor.role !== 'founder') return { error: 'taken', by: t.assignee };
      if (t.assignee && t.assignee.id === target.id) return { error: 'same' };
      const prev = t.assignee;
      t.assignee = { id: target.id, name: target.name }; t.status = 'active'; t.sub = 'switched'; t.claimed_at = now;
      t.handoff = { from: prev?.name || actor.name, by: actor.name, note, at: now };
      logEv(t, { action: 'transfer', uid: actor.id, name: actor.name, to: target.name });
      return { prev };
    });
    if (!res.ok) return res;
    await clearCurIf(s, actor.id, tid); if (res.prev) await clearCurIf(s, res.prev.id, tid);
    await announce(s, res.t, 'switched', target.name);
    await sysMsg(s, res.t, 'handoff', `${actor.name} → ${target.name}` + (note ? `: ${note}` : ''), { internal: true });
    await refreshCards(s, res.t); // старые карточки (в т.ч. у нового оператора) показывают «Оператор переключён»
    const mid = await sendCard(s, res.t, target, tx(await ulang(s, target.id), 'handed')); // и новая, заметная карточка новому оператору
    if (mid) await mutate(s, tid, (x) => { x.tg = { ...(x.tg || {}), [target.id]: mid }; return { noRev: true }; });
    return { ...res, target };
  }

  async function operatorReply(s, tid, actor, text, cid) {
    text = cleanTxt(text, 4000);
    if (!text) return { ok: false, error: 'empty' };
    if (cid) { const ex = await getJ(s, K.cid(tid, cid)); if (ex) return { ok: true, id: ex.id, dup: true }; }
    const now = Date.now();
    const res = await mutate(s, tid, (t) => {
      if (!live(t)) return { error: 'closed' };
      let claimed = false;
      if (t.assignee && t.assignee.id !== actor.id) return { error: 'taken', by: t.assignee };
      if (!t.assignee) { t.assignee = { id: actor.id, name: actor.name }; t.status = 'active'; t.sub = 'connected'; t.claimed_at = now; claimed = true; logEv(t, { action: 'take', uid: actor.id, name: actor.name }); }
      t.last = { at: now, from: 'operator', text: text.slice(0, 200) }; t.awaiting = false; t.sla_msg = 0; if (!t.first_reply_at) t.first_reply_at = now;
      return { claimed };
    });
    if (!res.ok) return res;
    if (res.claimed) { await announce(s, res.t, 'connected', actor.name); await refreshCards(s, res.t); }
    const rec = await addMsg(s, tid, { from: 'operator', text, op: actor.name, opId: actor.id, cid: cid || undefined });
    if (cid) await putJ(s, K.cid(tid, cid), { id: rec.id });
    await deliverToClient(s, res.t, rec);
    return { ok: true, id: rec.id, msg: rec, t: res.t };
  }
  async function deliverToClient(s, t, msg) { // клиенты бота получают ответ сообщением; Mini App — только если не смотрит чат сейчас
    if (!t.client.uid) return;
    if (t.channel === 'app') { const seen = await getJ(s, K.seen(t.id)); if (seen && Date.now() - seen < 25000) return; }
    const l = clientLang(t);
    await plain(t.client.uid, tx(l, 'op_says', { n: esc(msg.op || 'Оператор'), text: esc(msg.text) }), t.channel === 'app' ? { inline_keyboard: [[{ text: tx(l, 'open_app'), web_app: { url: `${WEBAPP_URL}/#support` } }]] } : undefined);
  }

  /* ===================== ядро: закрытие и оценка ===================== */
  async function finalize(s, t, by) { // тикет окончательно закрыт: убираем из индекса и указателей
    await openIdx(s, t.id, false);
    const ptr = t.client.uid ? K.uc(t.client.uid) : K.sid(t.client.sid);
    if ((await getJ(s, ptr)) === t.id) await s.delete(ptr);
    if (t.assignee) await clearCurIf(s, t.assignee.id, t.id);
    await mutate(s, t.id, (x) => { if (x.status !== 'closed') { x.status = 'closed'; x.closed_at = Date.now(); x.closed_by = x.closed_by || by || null; } else return { noop: true }; });
    await bumpV(s, t.id);
  }
  async function closeTicket(s, tid, who) { // who: {op} или {client:true}
    const now = Date.now();
    const res = await mutate(s, tid, (t) => {
      if (!live(t)) return { noop: true };
      if (who.op) { if (t.assignee && t.assignee.id !== who.op.id && who.op.role !== 'founder') return { error: 'taken', by: t.assignee }; }
      const engaged = !!t.assignee && (t.first_reply_at || t.claimed_at);
      t.status = engaged ? 'rating' : 'closed'; t.closed_at = now; t.closed_by = who.op ? who.op.name : 'client'; t.awaiting = false;
      logEv(t, { action: 'close', uid: who.op?.id || null, name: who.op?.name || 'client' });
      return {};
    });
    if (!res.ok || res.noop) return res;
    const t = res.t, l = clientLang(t);
    if (t.assignee) await clearCurIf(s, t.assignee.id, tid);
    await sysMsg(s, t, t.status === 'rating' ? 'rating' : 'closed', tx(l, 'closed'));
    if (t.status === 'closed') await finalize(s, t, t.closed_by);
    else if (t.client.uid && t.channel !== 'site') {
      const stars = [1, 2, 3, 4, 5].map((n) => ({ text: '★'.repeat(n), callback_data: `sp:rt:${tid}:${n}` }));
      await toClientTg(s, t, `${esc(tx(l, 'closed'))}\n\n${tx(l, 'rate_ask')}`, { inline_keyboard: [stars.slice(0, 3), stars.slice(3), [{ text: tx(l, 'skip'), callback_data: `sp:rt:${tid}:0` }]] });
    } else if (t.client.uid) await toClientTg(s, t, esc(tx(l, 'closed')));
    await refreshCards(s, t);
    return res;
  }
  async function rateTicket(s, tid, { rating, comment, skip }) {
    const v = Math.round(Number(rating));
    if (!skip && !(v >= 1 && v <= 5)) return { ok: false, error: 'rating' };
    const res = await mutate(s, tid, (t) => {
      if (t.status !== 'rating') return { error: 'state', state: t.status };
      t.rating = skip ? { value: null, comment: '', at: Date.now() } : { value: v, comment: cleanLine(comment, 500), at: Date.now() };
      t.status = 'closed';
      return {};
    });
    if (!res.ok) return res;
    const t = res.t;
    await openIdx(s, tid, false);
    const ptr = t.client.uid ? K.uc(t.client.uid) : K.sid(t.client.sid);
    if ((await getJ(s, ptr)) === tid) await s.delete(ptr);
    await bumpV(s, tid);
    const ops = await operators(s), rcpt = ops.filter((o) => o.id === t.assignee?.id || o.role === 'founder');
    await Promise.all(rcpt.map(async (op) => {
      const l = await ulang(s, op.id);
      await plain(op.id, (skip ? tx(l, 'rated_skip', { num: t.num }) : tx(l, 'rated', { v, num: t.num })) + (t.rating.comment ? `\n💬 ${esc(t.rating.comment)}` : ''));
    }));
    await refreshCards(s, t);
    return { ok: true, t };
  }

  /* ===================== списки и счётчики ===================== */
  async function openTickets(s) {
    const ids = (await getJ(s, K.open))?.ids || [];
    return (await Promise.all(ids.map((id) => getJ(s, K.t(id))))).filter((t) => t && OPEN.has(t.status));
  }
  const ageRank = (t) => (t.status === 'waiting' ? 0 : t.awaiting ? 1 : 2);
  async function listFor(s, op, f, l) {
    const open = await openTickets(s);
    const counts = { all: open.length, waiting: open.filter((t) => t.status === 'waiting').length, active: open.filter((t) => t.status === 'active').length, mine: open.filter((t) => t.assignee?.id === op.id).length, awaiting: open.filter((t) => t.awaiting && t.assignee?.id === op.id).length };
    let list;
    if (f === 'closed') {
      const { blobs } = await s.list({ prefix: 'sp:t:' });
      const keys = blobs.map((b) => b.key).sort().reverse().slice(0, 60);
      list = (await Promise.all(keys.map((k) => getJ(s, k)))).filter((t) => t && t.status === 'closed').slice(0, 30);
    } else list = open.filter((t) => f === 'waiting' ? t.status === 'waiting' : f === 'active' ? t.status === 'active' : f === 'mine' ? t.assignee?.id === op.id : true);
    list.sort((a, b) => f === 'closed' ? (b.closed_at || 0) - (a.closed_at || 0) : ageRank(a) - ageRank(b) || (a.status === 'waiting' ? a.created_at - b.created_at : b.updated_at - a.updated_at));
    return { counts, list: list.map((t) => pubStaff(t, l)) };
  }

  /* ===================== Telegram: сообщения и кнопки ===================== */
  async function onBotMessage(s, m, c) { // true — сообщение обработано поддержкой
    const tu = m.from, text = (m.text || '').trim(), l = LANGS.includes(c.l) ? c.l : 'ru';
    const cmd = text.startsWith('/') ? text.split(/\s+/)[0].split('@')[0].toLowerCase() : '';
    const op = await opOf(s, tu.id);

    if (op) {
      if (BTN.staff[l] === text || [...Object.values(BTN.staff)].includes(text) || cmd === '/support') {
        const o = await openTickets(s), n = (f) => o.filter(f).length;
        await plain(m.chat.id, tx(l, 'stats', { w: n((t) => t.status === 'waiting'), a: n((t) => t.status === 'active'), m: n((t) => t.assignee?.id === op.id) }), { inline_keyboard: [[{ text: tx(l, 'b_app'), web_app: { url: `${WEBAPP_URL}/#support` } }]] });
        return true;
      }
      if (cmd === '/leave') { await setCur(s, op.id, null); await plain(m.chat.id, tx(l, 'cur_off')); return true; }
      if (cmd === '/operator' || cmd === '/endchat') { await plain(m.chat.id, tx(l, 'staff_self')); return true; }
      if (cmd || c.isMenu) return false;
      let tid = null;
      if (m.reply_to_message) tid = (await getJ(s, K.tm(m.chat.id, m.reply_to_message.message_id)))?.tid || null;
      if (!tid) tid = await getCur(s, op.id);
      if (!tid) return false;
      if (!m.text) { await plain(m.chat.id, tx(l, 'text_only')); return true; }
      const r = await operatorReply(s, tid, op, text, 'tg' + m.message_id);
      if (r.ok) await tg('setMessageReaction', { chat_id: m.chat.id, message_id: m.message_id, reaction: [{ type: 'emoji', emoji: '👌' }] });
      else if (r.error === 'taken') await plain(m.chat.id, tx(l, 'taken_other', { n: esc(r.by?.name || '—') }));
      else if (r.error === 'closed' || r.error === 'nf') { await setCur(s, op.id, null); await plain(m.chat.id, tx(l, 'closed_reply')); }
      return true;
    }
    if (c.staff) { // viewer: не оператор и не клиент поддержки
      if (Object.values(BTN.staff).includes(text) || cmd === '/support') { await plain(m.chat.id, tx(l, 'cb_denied')); return true; }
      return false;
    }

    const client = { uid: tu.id, name: [tu.first_name, tu.last_name].filter(Boolean).join(' '), username: tu.username || null, lang: l };
    if (cmd === '/operator' || BTN.client[l] === text || Object.values(BTN.client).includes(text)) {
      const r = await createTicket(s, { channel: 'bot', client });
      if (!r.ok) { await plain(m.chat.id, tx(l, 'too_fast')); return true; }
      await plain(m.chat.id, tx(l, r.existing ? 'have_open' : 'call_ok'), { inline_keyboard: [[{ text: tx(l, 'end_btn'), callback_data: `sp:cc:${r.t.id}` }]] });
      return true;
    }
    const tid = await getJ(s, K.uc(tu.id)), t = tid ? await getJ(s, K.t(tid)) : null;
    if (cmd === '/endchat') {
      if (!live(t)) { await plain(m.chat.id, tx(l, 'no_open')); return true; }
      await closeTicket(s, t.id, { client: true });
      return true;
    }
    if (!live(t) || cmd || c.isMenu) return false;
    if (!m.text) { await plain(m.chat.id, tx(l, 'text_only')); return true; }
    const r = await clientSay(s, t.id, text, 'tg' + m.message_id);
    if (!r.ok && r.error === 'state') return false;
    return true;
  }

  const cbOp = async (s, cb) => opOf(s, cb.from.id);
  async function onCallback(s, cb) { // sp:<act>:<tid>[:<arg>]
    const [, act, tid, arg] = String(cb.data).split(':');
    const answer = (text, alert = false) => tg('answerCallbackQuery', { callback_query_id: cb.id, text, show_alert: alert });
    const msg = cb.message, chat = msg?.chat?.id, mid = msg?.message_id;
    const op = await cbOp(s, cb), l = await ulang(s, cb.from.id);

    /* --- клиентские --- */
    if (act === 'rt' || act === 'cc') {
      const t = await getT(s, tid);
      if (!t || t.client.uid !== cb.from.id) return answer(tx(l, 'cb_nf'));
      const cl = clientLang(t);
      if (act === 'cc') { await answer(); await closeTicket(s, tid, { client: true }); if (chat) tg('editMessageReplyMarkup', { chat_id: chat, message_id: mid, reply_markup: { inline_keyboard: [] } }); return; }
      const n = Number(arg), r = await rateTicket(s, tid, n === 0 ? { skip: true } : { rating: n });
      await answer(r.ok ? tx(cl, 'rate_thanks') : '');
      if (chat) tg('editMessageText', { chat_id: chat, message_id: mid, text: r.ok ? tx(cl, 'rate_thanks') : tx(cl, 'closed'), parse_mode: 'HTML' });
      return;
    }
    /* --- операторские --- */
    if (!op) return answer(tx(l, 'cb_denied'), true);
    const t = await getT(s, tid);
    if (!t) return answer(tx(l, 'cb_nf'), true);
    const restore = async () => { const f = (await getJ(s, K.t(tid))) || t; if (chat && mid) await tg('editMessageReplyMarkup', { chat_id: chat, message_id: mid, reply_markup: kbFor(f, l, op) }); };

    if (act === 'tk' || act === 'tf') {
      const r = await take(s, tid, op, { force: act === 'tf' });
      if (r.ok) await answer(tx(l, 'cb_ok_take'));
      else if (r.error === 'taken') { await answer(tx(l, 'cb_taken', { n: r.by?.name || '—' }), true); await refreshCards(s, (await getJ(s, K.t(tid))) || t); }
      else await answer(tx(l, 'cb_closed'), true);
      return;
    }
    if (act === 'wr') {
      if (t.assignee?.id !== op.id) return answer(tx(l, 'cb_taken', { n: t.assignee?.name || '—' }), true);
      await setCur(s, op.id, tid); await answer(tx(l, 'cb_wr'));
      return plain(chat, tx(l, 'cur_on', { num: t.num }));
    }
    if (act === 'tr') {
      const others = (await operators(s)).filter((o) => o.id !== t.assignee?.id);
      if (!others.length) return answer(tx(l, 'cb_noops'), true);
      await answer(tx(l, 'cb_pick'));
      const rows = others.map((o) => [{ text: `${o.role === 'founder' ? '👑 ' : '👤 '}${o.name}`, callback_data: `sp:to:${tid}:${o.id}` }]);
      rows.push([{ text: tx(l, 'b_back'), callback_data: `sp:bk:${tid}` }]);
      return tg('editMessageReplyMarkup', { chat_id: chat, message_id: mid, reply_markup: { inline_keyboard: rows } });
    }
    if (act === 'to') {
      const r = await transfer(s, tid, op, Number(arg), '');
      if (r.ok) return answer(tx(l, 'cb_tr_ok', { n: r.target.name }));
      await answer(r.error === 'taken' ? tx(l, 'cb_taken', { n: r.by?.name || '—' }) : r.error === 'same' ? tx(l, 'cb_same') : tx(l, 'cb_closed'), true);
      return restore();
    }
    if (act === 'bk') { await answer(); return restore(); }
    if (act === 'cl') {
      await answer();
      return tg('editMessageReplyMarkup', { chat_id: chat, message_id: mid, reply_markup: { inline_keyboard: [[{ text: tx(l, 'b_yes'), callback_data: `sp:cy:${tid}` }, { text: tx(l, 'b_no'), callback_data: `sp:bk:${tid}` }]] } });
    }
    if (act === 'cy') {
      const r = await closeTicket(s, tid, { op });
      if (r.ok) return answer(tx(l, 'cb_cl_ok'));
      await answer(r.error === 'taken' ? tx(l, 'cb_taken', { n: r.by?.name || '—' }) : tx(l, 'cb_closed'), true);
      return restore();
    }
    return answer();
  }
  async function callFromCallback(s, cb) { // sp:call — клиент вызывает оператора inline-кнопкой
    const u = cb.from, l = await ulang(s, u.id);
    if (await opOf(s, u.id)) return tg('answerCallbackQuery', { callback_query_id: cb.id, text: tx(l, 'staff_self'), show_alert: true });
    const r = await createTicket(s, { channel: 'bot', client: { uid: u.id, name: [u.first_name, u.last_name].filter(Boolean).join(' '), username: u.username || null, lang: l } });
    await tg('answerCallbackQuery', { callback_query_id: cb.id });
    await plain(u.id, tx(l, r.ok ? (r.existing ? 'have_open' : 'call_ok') : 'too_fast'), r.ok ? { inline_keyboard: [[{ text: tx(l, 'end_btn'), callback_data: `sp:cc:${r.t.id}` }]] } : undefined);
  }

  /* ===================== API для Mini App (требует проверенный initData) ===================== */
  const ERR = { forbidden: 403, nf: 404, taken: 409, closed: 409, state: 409, same: 409, target: 400, empty: 400, rating: 400, rate: 429, invalid: 400 };
  const fail = (r) => J({ ok: false, error: r.error || 'invalid', ...(r.by ? { by: r.by } : {}), ...(r.state ? { state: r.state } : {}) }, ERR[r.error] || 400);

  async function api(req, path, { tu, s, body, url }) {
    const sub = path.replace(/^\/support/, '') || '/', M = req.method;
    const op = await opOf(s, tu.id), l = await ulang(s, tu.id);
    const num = (k) => Number(url.searchParams.get(k)) || 0;

    /* --- сотрудники --- */
    if (op) {
      if (sub === '/counts' && M === 'GET') { const r = await listFor(s, op, 'mine', l); return J({ ok: true, counts: r.counts, v: (await getJ(s, K.gv)) || 0 }); }
      if (sub === '/tickets' && M === 'GET') {
        const f = ['all', 'waiting', 'active', 'mine', 'closed'].includes(url.searchParams.get('f')) ? url.searchParams.get('f') : 'all';
        const v = await waitVer(s, K.gv, url.searchParams.get('v'), num('wait'));
        const r = await listFor(s, op, f, l);
        return J({ ok: true, v, me: { id: op.id, name: op.name, role: op.role }, ...r });
      }
      if (sub === '/operators' && M === 'GET') return J({ ok: true, list: await operators(s) });
      const m = sub.match(/^\/tickets\/([a-z0-9]{6,16})(?:\/(take|reply|transfer|close))?$/);
      if (m) {
        const tid = m[1], act = m[2];
        if (!act && M === 'GET') {
          const t = await getT(s, tid); if (!t) return fail({ error: 'nf' });
          const v = await waitVer(s, K.v(tid), url.searchParams.get('v'), num('wait'));
          const fr = (await getT(s, tid)) || t, msgs = await msgsAfter(s, tid, num('after'), true);
          const quick = SCRIPTS.map((x) => ({ title: x.title, text: fillScript(x[clientLang(fr)] || x.ru, fr.client.name, op.name) }));
          return J({ ok: true, v, t: pubStaff(fr, l), msgs: msgs.map((x) => pubMsg(x, true)), quick, me: { id: op.id, name: op.name, role: op.role } });
        }
        if (M !== 'POST') return J({ ok: false, error: 'method' }, 405);
        if (act === 'take') { const r = await take(s, tid, op, { force: body.force === true }); return r.ok ? J({ ok: true, t: pubStaff(r.t, l), noop: !!r.noop }) : fail(r); }
        if (act === 'reply') { const r = await operatorReply(s, tid, op, body.text, cleanLine(body.cid, 40)); return r.ok ? J({ ok: true, msg: r.msg ? pubMsg(r.msg, true) : null, id: r.id, dup: !!r.dup }) : fail(r); }
        if (act === 'transfer') { const r = await transfer(s, tid, op, body.to, body.note); return r.ok ? J({ ok: true, t: pubStaff(r.t, l) }) : fail(r); }
        if (act === 'close') { const r = await closeTicket(s, tid, { op }); return r.ok ? J({ ok: true, t: pubStaff(r.t, l) }) : fail(r); }
      }
      return J({ ok: false, error: 'not_found' }, 404);
    }

    /* --- клиент Mini App --- */
    if (await roleName(s, tu.id) !== 'client' || (await getTeam(s))[tu.id]) return fail({ error: 'forbidden' }); // viewer и пр.: поддержка не для них
    const uid = tu.id, ptr = K.uc(uid), cur = async () => { const id = await getJ(s, ptr); const t = id ? await getJ(s, K.t(id)) : null; return t && OPEN.has(t.status) ? t : null; };
    const client = { uid, name: [tu.first_name, tu.last_name].filter(Boolean).join(' '), username: tu.username || null, lang: l };
    if (sub === '/my' && M === 'GET') {
      const t0 = await cur();
      if (!t0) return J({ ok: true, ticket: null, msgs: [], v: 0 });
      const seen = await getJ(s, K.seen(t0.id)); if (!seen || Date.now() - seen > 10000) await putJ(s, K.seen(t0.id), Date.now());
      const v = await waitVer(s, K.v(t0.id), url.searchParams.get('v'), num('wait'));
      const t = (await getJ(s, K.t(t0.id))) || t0, msgs = await msgsAfter(s, t.id, num('after'), false);
      return J({ ok: true, ticket: pubClient(t), msgs: msgs.map((x) => pubMsg(x, false)), v });
    }
    if (M !== 'POST') return J({ ok: false, error: 'not_found' }, 404);
    if (sub === '/call') {
      const r = await createTicket(s, { channel: 'app', client, text: body.text });
      return r.ok ? J({ ok: true, ticket: pubClient(r.t), existing: !!r.existing }) : fail(r);
    }
    const t = await cur();
    if (sub === '/send') {
      if (!t) return fail({ error: 'state', state: 'none' });
      const cid = cleanLine(body.cid, 40), dup = cid ? await getJ(s, K.cid(t.id, cid)) : null;
      if (dup) return J({ ok: true, id: dup.id, dup: true });
      if (!(await hit(s, 'm:' + uid, 500, 20, 60000))) return fail({ error: 'rate' });
      const r = await clientSay(s, t.id, body.text, cid);
      return r.ok ? J({ ok: true, id: r.id }) : fail(r);
    }
    if (sub === '/close') { if (!t) return J({ ok: true }); const r = await closeTicket(s, t.id, { client: true }); return r.ok ? J({ ok: true, ticket: pubClient(r.t) }) : fail(r); }
    if (sub === '/rate') {
      if (!t) return fail({ error: 'state', state: 'none' });
      const r = await rateTicket(s, t.id, { rating: body.rating, comment: body.comment, skip: body.skip === true });
      return r.ok ? J({ ok: true }) : fail(r);
    }
    return J({ ok: false, error: 'not_found' }, 404);
  }

  /* ===================== API для виджета сайта (протокол прежнего chat.mjs: ?a=poll|operator|send|rate|health) ===================== */
  function siteCors(req) {
    const allow = (ENV('SITE_ORIGIN') || ENV('CHAT_ORIGINS')).split(',').map((x) => x.trim()).filter(Boolean), origin = req.headers.get('origin') || '';
    const value = !allow.length || allow.includes('*') ? '*' : allow.includes(origin) ? origin : allow[0];
    return { 'access-control-allow-origin': value, 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' };
  }
  const siteState = (t) => (!t ? 'bot' : t.status === 'waiting' || t.status === 'active' ? 'operator' : t.status === 'rating' ? 'rating' : 'bot');
  const siteMsg = (m) => ({ id: pad16(m.id), ts: m.ts, from: m.from, kind: m.kind || undefined, text: m.text || '', op: m.op || undefined, cid: m.cid || undefined });

  async function site(req) {
    const cors = siteCors(req), SJ = (d, st = 200) => J(d, st, cors);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url), a = url.searchParams.get('a') || '';
    try {
      const s = store();
      if (req.method === 'GET') {
        if (a === 'health') return SJ({ ok: true, token: !!ENV('BOT_TOKEN'), secret: !!ENV('WEBHOOK_SECRET'), admin: !!ENV('ADMIN_ID'), webapp: !!ENV('WEBAPP_URL'), storage: s.kind, operators: (await operators(s)).length });
        if (a === 'setup') return SJ({ ok: false, error: 'moved', use: '/api/setup?key=<WEBHOOK_SECRET>' }, 410);
        if (a === 'poll') {
          const sid = cleanSid(url.searchParams.get('sid')); if (!sid) return SJ({ ok: false, error: 'sid' }, 400);
          const tid = await getJ(s, K.sid(sid)), t = tid ? await getJ(s, K.t(tid)) : null;
          if (!t || !OPEN.has(t.status)) return SJ({ ok: true, state: 'bot', msgs: [] });
          const since = Number(url.searchParams.get('since')) || 0, msgs = await msgsAfter(s, t.id, since, false);
          return SJ({ ok: true, state: siteState(t), status: t.status, operator: t.assignee?.name || null, msgs: msgs.map(siteMsg) });
        }
      }
      if (req.method === 'POST') {
        const raw = await req.text();
        if (raw.length > 20000) return SJ({ ok: false, error: 'too_big' }, 413);
        let body = null; try { body = JSON.parse(raw); } catch { body = null; }
        if (!body || typeof body !== 'object') return SJ({ ok: false, error: 'bad_json' }, 400);
        const sid = cleanSid(body.sid); if (!sid) return SJ({ ok: false, error: 'sid' }, 400);
        const tid = await getJ(s, K.sid(sid)), t = tid ? await getJ(s, K.t(tid)) : null;
        if (a === 'operator') {
          if (t && OPEN.has(t.status)) return SJ({ ok: true, state: siteState(t) });
          const r = await createTicket(s, { channel: 'site', client: { sid, name: cleanLine(body.name, 40) || 'Гость', lang: LANGS.includes(body.lang) ? body.lang : 'ru' }, page: body.page, transcript: body.transcript });
          return r.ok ? SJ({ ok: true, state: siteState(r.t) }) : SJ({ ok: false, error: r.error }, ERR[r.error] || 400);
        }
        if (a === 'send') {
          if (!t || !live(t)) return SJ({ ok: false, error: 'state', state: siteState(t) }, 409);
          const cid = cleanLine(body.cid, 40), dup = cid ? await getJ(s, K.cid(t.id, cid)) : null;
          if (dup) return SJ({ ok: true, id: pad16(dup.id), dup: true }); // повтор уже доставленного сообщения — без лимитера
          if (!(await hit(s, 'sm:' + sid, 700, 15, 60000)) || !(await hit(s, 'sh:' + sid, 0, 300, 3600000))) return SJ({ ok: false, error: 'rate' }, 429);
          const r = await clientSay(s, t.id, body.text, cid);
          return r.ok ? SJ({ ok: true, id: pad16(r.id) }) : SJ({ ok: false, error: r.error, state: r.state }, ERR[r.error] || 400);
        }
        if (a === 'rate') {
          if (!t || t.status !== 'rating') return SJ({ ok: false, error: 'state', state: siteState(t) }, 409);
          const r = await rateTicket(s, t.id, { rating: body.rating, comment: body.comment, skip: body.skip === true });
          return r.ok ? SJ({ ok: true, state: 'closed' }) : SJ({ ok: false, error: r.error }, ERR[r.error] || 400);
        }
      }
      return SJ({ ok: false, error: 'not_found' }, 404);
    } catch (e) {
      console.error('support site error:', e && e.message ? e.message : e);
      return SJ({ ok: false, error: 'server' }, 500);
    }
  }

  /* ===================== cron: напоминания и уборка ===================== */
  async function cron(s, now = Date.now()) {
    const out = { sla: 0, remind: 0, closed: 0 }, open = await openTickets(s), ops = await operators(s);
    for (const t of open) {
      if (out.sla + out.remind > 12) break;
      if (t.status === 'rating' && now - (t.closed_at || t.updated_at) > 24 * 3600000) { await finalize(s, t, 'timeout'); out.closed++; continue; }
      if (t.status === 'waiting' && !t.sla_alert && now - t.created_at > SLA_MIN * 60000) {
        await mutate(s, t.id, (x) => { x.sla_alert = now; return { noRev: true }; });
        for (const op of ops) { const l = await ulang(s, op.id); await plain(op.id, tx(l, 'sla', { m: Math.round((now - t.created_at) / 60000), num: t.num }), kbFor(t, l, op)); }
        out.sla++;
      } else if (t.status === 'active' && t.awaiting && t.last?.at && now - t.last.at > 10 * 60000 && now - (t.sla_msg || 0) > 30 * 60000) {
        await mutate(s, t.id, (x) => { x.sla_msg = now; return { noRev: true }; });
        for (const op of ops.filter((o) => o.id === t.assignee?.id || o.role === 'founder')) { const l = await ulang(s, op.id); await plain(op.id, tx(l, 'sla_reply', { m: Math.round((now - t.last.at) / 60000), num: t.num }), kbFor(t, l, op)); }
        out.remind++;
      }
    }
    return out;
  }

  return { api, site, onBotMessage, onCallback, callFromCallback, cron, operators, opOf, roleName, openTickets, isSupportCb: (d) => typeof d === 'string' && d.startsWith('sp:') };
}
