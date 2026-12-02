/* MAISONAX · Служба поддержки (Mini App)
   Подключается в index.html ПЕРЕД основным скриптом. На верхнем уровне здесь только объявления функций:
   всё, что использует глобальные api / me / t / D / go и т.д., вызывается позже, когда основной скрипт уже выполнился.
   Для сотрудников (основатель / оператор): список тикетов, фильтры, переписка, быстрые ответы, передача, закрытие.
   Для клиентов: вкладка «Поддержка» — вызов оператора, чат, оценка. */

const SUP_TX = {
  ru: {
    sp_title: 'Служба поддержки', sp_tab: 'Поддержка', sp_f_all: 'Все', sp_f_waiting: 'Ждут оператора', sp_f_active: 'В работе', sp_f_mine: 'Мои', sp_f_closed: 'Закрытые',
    sp_empty: 'Здесь пока пусто', sp_empty_w: 'Клиентов в очереди нет', sp_chan_site: 'Сайт', sp_chan_bot: 'Бот', sp_chan_app: 'Mini App',
    sp_take: 'Взять в работу', sp_takeover: 'Перехватить', sp_transfer: 'Передать', sp_close: 'Закрыть', sp_cancel: 'Отмена',
    sp_locked: 'Диалог ведёт {n}', sp_locked_note: 'Вы видите переписку, но отвечать может только {n}. Передать диалог может он сам или основатель.',
    sp_ph: 'Ответ клиенту…', sp_quick: 'Быстрые ответы', sp_bot_tr: 'Переписка клиента с ботом',
    sp_tr_title: 'Передать диалог', sp_tr_to: 'Кому передать', sp_tr_note: 'Заметка новому оператору (клиент её не увидит)', sp_tr_go: 'Передать', sp_tr_none: 'Других операторов нет',
    sp_close_q: 'Закрыть диалог? Клиент получит просьбу оценить поддержку.', sp_close_go: 'Закрыть диалог',
    sp_e_taken: 'Диалог уже ведёт {n}', sp_e_closed: 'Диалог уже закрыт', sp_e_same: 'Диалог уже у этого оператора', sp_e_gen: 'Не получилось. Попробуйте ещё раз',
    sp_ok_take: 'Вы подключены к диалогу', sp_ok_tr: 'Диалог передан: {n}', sp_ok_close: 'Диалог закрыт', sp_back: 'К списку',
    sp_await: 'ждёт ответа', sp_banner_w: 'ждут: {n}', sp_banner_a: 'мои: {n}', sp_rating: 'Оценка: {v}/5',
    sp_c_intro: 'Нужна помощь? Вызовите оператора — он ответит прямо здесь, в приложении.', sp_c_ph0: 'Опишите вопрос (необязательно)', sp_call: 'Вызвать оператора',
    sp_c_wait: 'Ожидайте — оператор скоро подключится', sp_c_ph: 'Сообщение оператору…', sp_end: 'Завершить диалог',
    sp_end_q: 'Завершить диалог с оператором?', sp_rate_t: 'Оцените качество поддержки', sp_rate_c: 'Комментарий (необязательно)', sp_rate_go: 'Отправить', sp_skip: 'Пропустить',
    sp_thanks: 'Спасибо за оценку! 💙', sp_c_rate_ph: 'Сначала оцените диалог', sp_c_err: 'Не удалось вызвать оператора. Попробуйте позже',
    sp_c_limit: 'Слишком часто. Подождите немного', sp_retry: 'Не отправлено', sp_sys_hand: 'Передача',
  },
  en: {
    sp_title: 'Support desk', sp_tab: 'Support', sp_f_all: 'All', sp_f_waiting: 'Waiting', sp_f_active: 'In progress', sp_f_mine: 'Mine', sp_f_closed: 'Closed',
    sp_empty: 'Nothing here yet', sp_empty_w: 'No clients in the queue', sp_chan_site: 'Website', sp_chan_bot: 'Bot', sp_chan_app: 'Mini App',
    sp_take: 'Take', sp_takeover: 'Take over', sp_transfer: 'Hand over', sp_close: 'Close', sp_cancel: 'Cancel',
    sp_locked: 'Handled by {n}', sp_locked_note: 'You can read the chat, but only {n} can reply. They (or the founder) can hand it over.',
    sp_ph: 'Reply to the client…', sp_quick: 'Quick replies', sp_bot_tr: 'Client’s chat with the bot',
    sp_tr_title: 'Hand over the chat', sp_tr_to: 'Hand over to', sp_tr_note: 'Note for the new operator (the client won’t see it)', sp_tr_go: 'Hand over', sp_tr_none: 'No other operators',
    sp_close_q: 'Close the chat? The client will be asked to rate the support.', sp_close_go: 'Close chat',
    sp_e_taken: 'Already handled by {n}', sp_e_closed: 'The chat is already closed', sp_e_same: 'Already with this operator', sp_e_gen: 'Something went wrong. Please try again',
    sp_ok_take: 'You are connected', sp_ok_tr: 'Handed over to {n}', sp_ok_close: 'Chat closed', sp_back: 'Back to list',
    sp_await: 'awaiting reply', sp_banner_w: 'waiting: {n}', sp_banner_a: 'mine: {n}', sp_rating: 'Rating: {v}/5',
    sp_c_intro: 'Need help? Call an operator — they will reply right here in the app.', sp_c_ph0: 'Describe your question (optional)', sp_call: 'Call an operator',
    sp_c_wait: 'Please wait — an operator will join shortly', sp_c_ph: 'Message to the operator…', sp_end: 'End chat',
    sp_end_q: 'End the chat with the operator?', sp_rate_t: 'Please rate our support', sp_rate_c: 'Comment (optional)', sp_rate_go: 'Send', sp_skip: 'Skip',
    sp_thanks: 'Thank you for your rating! 💙', sp_c_rate_ph: 'Please rate the chat first', sp_c_err: 'Could not call an operator. Try again later',
    sp_c_limit: 'Too many attempts. Please wait a bit', sp_retry: 'Not sent', sp_sys_hand: 'Handoff',
  },
  hy: {
    sp_tab: 'Աջակցություն', sp_c_intro: 'Օգնությո՞ւն է պետք։ Կանչեք օպերատոր․ նա կպատասխանի հենց այստեղ՝ հավելվածում։', sp_c_ph0: 'Նկարագրեք ձեր հարցը (ոչ պարտադիր)', sp_call: 'Կանչել օպերատոր',
    sp_c_wait: 'Սպասեք․ օպերատորը շուտով կմիանա', sp_c_ph: 'Հաղորդագրություն օպերատորին…', sp_end: 'Ավարտել զրույցը', sp_end_q: 'Ավարտե՞լ օպերատորի հետ զրույցը։',
    sp_rate_t: 'Խնդրում ենք գնահատել աջակցության որակը', sp_rate_c: 'Մեկնաբանություն (ոչ պարտադիր)', sp_rate_go: 'Ուղարկել', sp_skip: 'Բաց թողնել',
    sp_thanks: 'Շնորհակալություն գնահատականի համար։ 💙', sp_c_rate_ph: 'Նախ գնահատեք զրույցը', sp_c_err: 'Չհաջողվեց կանչել օպերատոր։ Փորձեք ավելի ուշ', sp_c_limit: 'Չափազանց հաճախ է։ Սպասեք', sp_retry: 'Չուղարկվեց', sp_cancel: 'Չեղարկել',
  },
};

const SUP_CSS = `
.sp-banner{flex:none;display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;border-radius:16px;cursor:pointer;
  background:linear-gradient(135deg,rgba(var(--a1),.14),rgba(var(--a3),.12));border:1px solid rgba(var(--a1),.32);color:var(--text);margin-bottom:10px;position:relative;overflow:hidden}
.sp-banner svg.ic{width:22px;height:22px;color:var(--cyan);flex:none}
.sp-banner b{display:block;font-weight:800;letter-spacing:.02em}.sp-banner small{display:block;color:var(--muted);font-family:var(--mono);font-size:.68rem;letter-spacing:.06em;margin-top:2px}
.sp-banner .n{margin-left:auto;min-width:26px;height:26px;border-radius:13px;padding:0 8px;display:grid;place-items:center;font:800 .78rem var(--mono);background:var(--new);color:#1a1400;box-shadow:0 0 14px rgba(255,216,77,.5)}
.sp-banner .n[hidden]{display:none}
.sp-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 2px 10px}.sp-h h3{font-size:1.1rem}
.sp-fil{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;flex:none;margin-bottom:6px}
.sp-fil .chip b{font-family:var(--mono);margin-left:5px;opacity:.85}
.sp-t{cursor:pointer;display:flex;flex-direction:column;gap:6px;text-align:left;width:100%;transition:border-color .2s,transform .2s}
.sp-t:active{transform:scale(.985)}
.sp-t.wait{border-color:rgba(255,216,77,.55);box-shadow:0 0 22px rgba(255,216,77,.12)}
.sp-t.mine{border-color:rgba(var(--a1),.5)}
.sp-t .r1,.sp-t .r2{display:flex;justify-content:space-between;align-items:center;gap:10px}
.sp-t .num{font-family:var(--mono);font-weight:700;color:var(--cyan);letter-spacing:.04em}
.sp-t .ch{font-family:var(--mono);font-size:.62rem;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);border:1px solid var(--line);border-radius:50px;padding:.12rem .55rem}
.sp-t .who{font-weight:800}.sp-t .who small{color:var(--muted);font-weight:500;margin-left:6px}
.sp-t .pv{color:var(--muted);font-size:.86rem;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.sp-t .pv.new{color:var(--text)}
.sp-st{display:inline-flex;align-items:center;gap:7px;font-family:var(--mono);font-size:.7rem;letter-spacing:.04em;padding:.28rem .75rem;border-radius:50px;border:1px solid currentColor;background:rgba(255,255,255,.03);max-width:100%}
.sp-st i{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none;box-shadow:0 0 6px currentColor}
.sp-st.waiting{color:var(--new)}.sp-st.active{color:var(--c3)}.sp-st.mine{color:var(--cyan)}.sp-st.rating,.sp-st.closed{color:var(--done)}
.sp-st span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-aw{font-family:var(--mono);font-size:.65rem;color:var(--new);display:inline-flex;align-items:center;gap:5px}.sp-aw::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--new);animation:pulse 1.4s ease-in-out infinite}
.sp-head{flex:none;padding:10px 12px;border-bottom:1px solid rgba(var(--a1),.12);display:flex;flex-direction:column;gap:8px;background:rgba(var(--bg-rgb),.7)}
.sp-head .r{display:flex;align-items:center;gap:10px;justify-content:space-between}
.sp-head .bk{border:0;background:rgba(var(--a1),.08);color:var(--cyan);width:34px;height:34px;border-radius:50%;display:grid;place-items:center;cursor:pointer;flex:none}
.sp-head .bk svg.ic{width:18px;height:18px}
.sp-head .tt{flex:1;min-width:0}.sp-head .tt b{display:block;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sp-head .tt small{display:block;color:var(--muted);font-family:var(--mono);font-size:.66rem;letter-spacing:.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sp-head .sp-st{flex:none;max-width:56%}
.sp-acts{display:flex;gap:6px;flex-wrap:wrap}
.sp-acts .btn{width:auto;flex:1;min-width:96px;padding:.55rem .7rem;font-size:.78rem;letter-spacing:.02em}
.sp-lock{font-size:.78rem;color:var(--muted);line-height:1.4;border:1px dashed rgba(var(--a3),.5);border-radius:12px;padding:.5rem .7rem;background:rgba(var(--a3),.06)}
.sp-sys{align-self:center;max-width:92%;text-align:center;font-size:.74rem;color:var(--muted);padding:.22rem .75rem;border-radius:50px;border:1px solid var(--line);background:rgba(var(--a1),.05);margin:6px 0}
.sp-sys.int{border-style:dashed;color:var(--c3);border-color:rgba(var(--a3),.5);background:rgba(var(--a3),.07);white-space:pre-wrap}
.sp-tr{flex:none;margin:8px 10px 0;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03);font-size:.78rem}
.sp-tr summary{cursor:pointer;padding:.45rem .8rem;color:var(--muted);font-family:var(--mono);font-size:.68rem;letter-spacing:.06em}
.sp-tr div{padding:.1rem .8rem .5rem;color:var(--muted);line-height:1.45}
.sp-quick{flex:none;display:flex;gap:6px;overflow-x:auto;padding:6px 10px 0}
.sp-quick[hidden]{display:none}
.sp-quick button{flex:none;border:1px solid rgba(var(--a3),.45);background:rgba(var(--a3),.08);color:var(--c3);border-radius:50px;padding:.38rem .85rem;font-size:.76rem;font-weight:700;cursor:pointer;white-space:nowrap}
.sp-opts{display:flex;flex-direction:column;gap:8px;margin:10px 0}
.sp-opt{display:flex;align-items:center;gap:10px;padding:.7rem .85rem;border-radius:14px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);cursor:pointer;text-align:left;width:100%}
.sp-opt.on{border-color:var(--cyan);background:rgba(var(--a1),.1)}
.sp-opt small{margin-left:auto;font-family:var(--mono);color:var(--muted);font-size:.66rem;text-transform:uppercase;letter-spacing:.08em}
.sp-call{display:flex;flex-direction:column;gap:12px;align-items:stretch}.sp-call p{color:var(--muted);font-size:.9rem;line-height:1.5}
.sp-call textarea{min-height:90px}
.sp-rate{align-self:stretch;margin:8px 4px;padding:14px;border-radius:16px;border:1px solid rgba(var(--a1),.25);background:rgba(var(--a1),.05);display:flex;flex-direction:column;gap:10px}
.sp-stars{display:flex;gap:6px;justify-content:center}
.sp-stars button{border:0;background:none;font-size:2rem;line-height:1;color:rgba(255,255,255,.2);cursor:pointer;transition:transform .15s,color .15s}
.sp-stars button.on{color:var(--new);text-shadow:0 0 12px rgba(255,216,77,.6)}.sp-stars button:active{transform:scale(.9)}
.sp-rate .ra{display:flex;gap:8px}.sp-rate .ra .btn{flex:1}
.sp-link{background:none;border:0;color:var(--muted);font-size:.75rem;text-decoration:underline;cursor:pointer;padding:4px 8px}
.msg.sp-err{opacity:.6;outline:1px dashed var(--rej)}
`;

/* ---------- инициализация (вызывается основным скриптом после загрузки словаря D) ---------- */
let SUP_READY = false;
function supInit() {
  if (SUP_READY) return; SUP_READY = true;
  for (const l of ['ru', 'en', 'hy']) Object.assign(D[l], SUP_TX[l]);
  const st = document.createElement('style'); st.id = 'sp-css'; st.textContent = SUP_CSS; document.head.appendChild(st);
}
const SUP = { f: 'all', open: null };
const supErr = (e, by) => {
  const c = String(e?.message || e);
  return c === 'taken' ? t('sp_e_taken', { n: by || '—' }) : c === 'closed' || c === 'state' ? t('sp_e_closed') : c === 'same' ? t('sp_e_same') : c === 'rate' ? t('sp_c_limit') : t('sp_e_gen');
};

/* ---------- вход: staff → список / тикет, клиент → чат ---------- */
function renderSupport() {
  supInit(); window.__back = null;
  if (me.staff && !me.support) return go('orders');
  if (me.staff) { const id = window.__supOpen; window.__supOpen = null; return id ? supTicket(id) : supList(); }
  return supClient();
}

/* ---------- баннер в списке заказов для сотрудников ---------- */
function supBanner() {
  supInit();
  const host = $('#ctl'); if (!host || $('#sp-ban')) return;
  const b = document.createElement('button'); b.id = 'sp-ban'; b.type = 'button'; b.className = 'sp-banner';
  b.innerHTML = `${ic('chat')}<span><b>${t('sp_title')}</b><small id="sp-bs">…</small></span><span class="n" id="sp-bn" hidden>0</span>`;
  host.parentNode.insertBefore(b, host); b.onclick = () => go('sup');
  const load = async () => {
    try {
      const r = await api('/support/counts'); if (!$('#sp-ban')) return;
      const c = r.counts; $('#sp-bs').textContent = [t('sp_banner_w', { n: c.waiting }), t('sp_banner_a', { n: c.mine })].join(' · ');
      const n = $('#sp-bn'); n.textContent = c.waiting; n.hidden = !c.waiting;
    } catch { /* без сети баннер просто не обновляется */ }
  };
  load(); addTimer(load, 15000);
}

/* ---------- общие кусочки интерфейса ---------- */
const supSt = (t0, mineId) => {
  const cls = t0.status === 'active' ? (t0.assignee?.id === mineId ? 'mine' : 'active') : t0.status;
  return `<span class="sp-st ${cls}"><i></i><span>${esc(t0.status_text)}</span></span>`;
};
const supWho = (c) => `${esc(c.name || '—')}${c.username ? `<small>@${esc(c.username)}</small>` : ''}`;
const supHl = (s) => esc(s);

/* ================= СПИСОК ТИКЕТОВ (сотрудники) ================= */
async function supList() {
  clearTimers(); window.__tick = null; window.__back = null;
  const main = $('#main'); main.className = ''; window.__fit?.();
  main.innerHTML = `<div class="sp-h"><h3>${t('sp_title')}</h3></div><div class="sp-fil" id="spf"></div><div class="lst" id="spl"><div class="skel"></div><div class="skel"></div></div>`;
  let ver = 0, sig = '', busy = false, lastAct = Date.now(), data = null, seq = 0;
  const FIL = ['all', 'waiting', 'active', 'mine', 'closed'];
  const paint = () => {
    if (!data || !$('#spl')) return;
    const c = data.counts, cnt = { all: c.all, waiting: c.waiting, active: c.active, mine: c.mine };
    $('#spf').innerHTML = FIL.map((k) => `<button class="chip ${SUP.f === k ? 'on' : ''}" data-f="${k}">${t('sp_f_' + k)}${cnt[k] != null ? `<b>${cnt[k]}</b>` : ''}</button>`).join('');
    $$('#spf .chip').forEach((b) => b.onclick = () => { SUP.f = b.dataset.f; ver = 0; sig = ''; lastAct = Date.now(); paint(); poll(true); });
    const L2 = $('#spl');
    L2.innerHTML = data.list.length ? data.list.map((x) => {
      const mine = x.assignee?.id === me.id, pv = x.last ? `${x.last.from === 'client' ? '' : '↩ '}${esc(x.last.text)}` : (x.transcript?.length ? esc(x.transcript[x.transcript.length - 1][1]) : '—');
      return `<button class="card sp-t ${x.status === 'waiting' ? 'wait' : ''} ${mine && x.status === 'active' ? 'mine' : ''}" data-id="${x.id}">
        <div class="r1"><span class="num">#T${x.num}</span><span class="ch">${t('sp_chan_' + x.channel)}</span></div>
        <div class="r2"><span class="who">${supWho(x.client)}</span><span class="sub">${ago(x.updated_at)}</span></div>
        <div class="pv ${x.awaiting ? 'new' : ''}">${pv}</div>
        <div class="r2">${supSt(x, me.id)}${x.awaiting && x.status === 'active' ? `<span class="sp-aw">${t('sp_await')}</span>` : ''}${x.rating?.value ? `<span class="sub">⭐ ${x.rating.value}/5</span>` : ''}</div></button>`;
    }).join('') : `<div class="empty">${t(SUP.f === 'waiting' ? 'sp_empty_w' : 'sp_empty')}</div>`;
    $$('#spl .sp-t').forEach((b) => b.onclick = () => supTicket(b.dataset.id));
  };
  const poll = async (force) => {
    if (busy && !force) return; busy = true; const my = ++seq; // более новый запрос (смена фильтра) отменяет результат старого
    try {
      const longp = false; // короткий опрос: функция живёт ~0.1 с вместо 6 с — на порядок дешевле по кредитам Netlify
      const r = await api(`/support/tickets?f=${SUP.f}&v=${force ? 0 : ver}&wait=${longp ? 6 : 0}`);
      if (my !== seq) return;
      const s2 = JSON.stringify([SUP.f, r.counts, r.list.map((x) => [x.id, x.rev, x.updated_at])]);
      ver = r.v; data = r; if (s2 !== sig) { sig = s2; paint(); }
    } catch (e) { if (my === seq && !data && !isNet(e) && $('#spl')) $('#spl').innerHTML = `<div class="empty">${t('sp_e_gen')}</div>`; }
    finally { if (my === seq) busy = false; }
  };
  window.__tick = () => poll(true);
  document.addEventListener('pointerdown', () => { lastAct = Date.now(); }, { once: true });
  await poll(true);
  addTimer(() => poll(false), () => (Date.now() - lastAct < 300000 ? 3500 : 15000));
}

/* ================= ПЕРЕПИСКА (общий механизм для сотрудника и клиента) ================= */
function supConv(o) {
  // o: { url(after, v, wait), post(text, cid) -> Promise, mine(m) -> bool, onData(r), canSend() -> bool }
  const chat = $('#chat'), seen = new Set(), pend = new Map();
  let last = 0, ver = 0, busy = false, lastAct = Date.now(), lastDay = '', stop = false;
  const toBottom = () => { chat.scrollTop = chat.scrollHeight; chat.dataset.stick = '1'; };
  chat.addEventListener('scroll', () => { chat.dataset.stick = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80 ? '1' : '0'; }, { passive: true });
  window.__onVp = () => { if (chat.dataset.stick === '1') chat.scrollTop = chat.scrollHeight; };
  const day = (ms) => { if (dayKey(ms) !== lastDay) { lastDay = dayKey(ms); chat.insertAdjacentHTML('beforeend', `<div class="day">${dayLabel(ms)}</div>`); } };
  const add = (m) => {
    if (seen.has(m.id)) return; seen.add(m.id); last = Math.max(last, m.id); lastAct = Date.now();
    chat.querySelector('.empty')?.remove();
    if (m.cid && pend.has(m.cid)) { pend.get(m.cid).remove(); pend.delete(m.cid); }
    day(m.ts);
    const el = document.createElement('div');
    if (m.from === 'system') {
      el.className = 'sp-sys' + (m.internal ? ' int' : ''); el.textContent = (m.internal ? '↪ ' : '') + m.text;
    } else {
      const mine = o.mine(m); el.className = 'msg ' + (mine ? 'me' : 'them'); el.dataset.id = m.id;
      el.innerHTML = (mine || !m.op && m.from === 'client' && !o.showClient ? '' : `<div class="nm">${esc(m.from === 'client' ? o.clientName || '' : m.op || '')}</div>`) + supHl(m.text) + `<small>${hm(m.ts)}</small>`;
    }
    chat.appendChild(el);
  };
  const poll = async (force) => {
    if (busy || stop) return; busy = true;
    try {
      const longp = false; // короткий опрос: функция живёт ~0.1 с вместо 6 с — на порядок дешевле по кредитам Netlify
      const r = await api(o.url(last, force ? 0 : ver, longp ? 6 : 0));
      ver = r.v; const stick = chat.dataset.stick === '1' || !seen.size;
      (r.msgs || []).forEach(add); o.onData(r); if ((r.msgs || []).length && stick) toBottom();
    } catch (e) { if (String(e.message) === 'unauthorized') stop = true; }
    busy = false;
  };
  const send = async (ta) => {
    const text = ta.value.trim(); if (!text || !o.canSend()) return;
    ta.value = ''; ta.style.height = ''; lastAct = Date.now();
    const cid = newCid(), el = document.createElement('div'); el.className = 'msg me pend'; el.dataset.cid = cid; el.innerHTML = `${supHl(text)}<small>${ic('clock', 's')}</small>`;
    chat.querySelector('.empty')?.remove(); chat.appendChild(el); pend.set(cid, el); toBottom();
    try { await o.post(text, cid); poll(true); }
    catch (e) {
      el.classList.add('sp-err'); el.querySelector('small').textContent = t('sp_retry');
      if (!isNet(e)) { toast(supErr(e, e.by), 'error'); poll(true); }
      ta.value = ta.value || text;
    }
  };
  const bindInput = () => {
    const ta = $('#txt'); if (!ta) return;
    $('#go').addEventListener('pointerdown', (e) => e.preventDefault());
    $('#go').onclick = () => send(ta);
    ta.addEventListener('input', () => { lastAct = Date.now(); ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 110) + 'px'; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) { e.preventDefault(); send(ta); } });
  };
  window.__tick = () => poll(true);
  return { poll, add, bindInput, toBottom, stopAll: () => { stop = true; }, run: async () => { await poll(true); addTimer(() => poll(false), () => (Date.now() - lastAct < 300000 ? 3000 : 12000)); } };
}

/* ================= ТИКЕТ (сотрудники) ================= */
async function supTicket(id) {
  clearTimers(); window.__tick = null;
  const main = $('#main'); main.className = 'chatmode';
  main.innerHTML = `<div class="card chatcard"><div class="sp-head" id="sph"></div><div id="spt"></div><div class="chat" id="chat" data-stick="1"><div class="empty">${t('c_empty')}</div></div><div class="sp-quick" id="spq" hidden></div><div class="send" id="spsend"></div></div>`;
  window.__fit?.();
  window.__back = () => { window.__back = null; supList(); };
  tg?.BackButton?.show();
  let T = null, quick = [], ops = [], mounted = false, qOpen = false;
  const isMine = () => T?.assignee?.id === me.id, canSend = () => T && (T.status === 'waiting' || T.status === 'active') && (!T.assignee || isMine());
  const conv = supConv({
    url: (after, v, wait) => `/support/tickets/${id}?after=${after}&v=${v}&wait=${wait}`,
    post: (text, cid) => api(`/support/tickets/${id}/reply`, { method: 'POST', body: { text, cid } }),
    mine: (m) => m.from === 'operator' && m.opId === me.id, canSend, showClient: false,
    get clientName() { return T?.client?.name; },
    onData: (r) => { T = r.t; quick = r.quick || quick; paintHead(); paintSend(); },
  });
  const act = async (path, body, okMsg) => {
    try { const r = await api(`/support/tickets/${id}/${path}`, { method: 'POST', body }); T = r.t; paintHead(); paintSend(); conv.poll(true); if (okMsg) toast(okMsg, 'success'); return r; }
    catch (e) {
      let by = ''; if (String(e.message) === 'taken') { try { const r = await api(`/support/tickets/${id}`); T = r.t; by = T.assignee?.name; paintHead(); paintSend(); } catch {} }
      toast(supErr(e, by), 'error'); return null;
    }
  };
  function paintHead() {
    const h = $('#sph'); if (!h || !T) return;
    const mine = isMine(), live = T.status === 'waiting' || T.status === 'active', other = T.assignee && !mine;
    h.innerHTML = `<div class="r"><button class="bk" id="sp-bk" aria-label="${t('sp_back')}">${ic('back', 's')}</button>
      <div class="tt"><b>${supWho(T.client)}</b><small>#T${T.num} · ${t('sp_chan_' + T.channel)}${T.page ? ' · ' + esc(String(T.page).replace(/^https?:\/\//, '').slice(0, 40)) : ''}</small></div>${supSt(T, me.id)}</div>
      ${T.handoff && T.status === 'active' ? `<div class="sp-lock" style="border-style:solid">↪ ${esc(T.handoff.from || '—')} → ${esc(T.assignee?.name || '—')}${T.handoff.note ? ` · ${esc(T.handoff.note)}` : ''}</div>` : ''}
      ${other && live ? `<div class="sp-lock">${esc(t('sp_locked_note', { n: T.assignee.name }))}</div>` : ''}
      ${live ? `<div class="sp-acts">
        ${!T.assignee ? `<button class="btn" id="sp-take">${t('sp_take')}</button>` : other && me.sp_role === 'founder' ? `<button class="btn" id="sp-tf">${ic('bolt', 's')} ${t('sp_takeover')}</button>` : ''}
        ${!T.assignee || mine || me.sp_role === 'founder' ? `<button class="btn small line" id="sp-tr">${t('sp_transfer')}</button><button class="btn small line" id="sp-cl">${t('sp_close')}</button>` : ''}</div>` : (T.rating?.value ? `<div class="sp-lock" style="border-style:solid;color:var(--text)">${esc(t('sp_rating', { v: T.rating.value }))}${T.rating.comment ? ' · ' + esc(T.rating.comment) : ''}</div>` : '')}`;
    $('#sp-bk').onclick = () => { window.__back = null; supList(); };
    $('#sp-take')?.addEventListener('click', () => act('take', {}, t('sp_ok_take')));
    $('#sp-tf')?.addEventListener('click', () => act('take', { force: true }, t('sp_ok_take')));
    $('#sp-tr')?.addEventListener('click', openTransfer);
    $('#sp-cl')?.addEventListener('click', openClose);
    if (!mounted) { mounted = true; const t0 = $('#spt'); if (T.transcript?.length) t0.innerHTML = `<details class="sp-tr"><summary>${t('sp_bot_tr')}</summary><div>${T.transcript.map((x) => `${x[0] === 'me' ? '👤' : '🤖'} ${esc(x[1])}`).join('<br>')}</div></details>`; }
  }
  function paintSend() {
    const s = $('#spsend'); if (!s || !T) return;
    const live = T.status === 'waiting' || T.status === 'active';
    if (!live) { s.hidden = true; $('#spq').hidden = true; return; }
    s.hidden = false;
    const can = canSend(), has = s.querySelector('#txt');
    if (has && has.disabled === !can) return; // перерисовываем поле ввода только при смене прав — чтобы не терять набранный текст
    const val = has ? has.value : '';
    s.innerHTML = `<button class="btn tpl ${qOpen ? 'on' : ''}" id="sp-q" aria-label="${t('sp_quick')}" ${can ? '' : 'disabled'}>${ic('bolt')}</button><textarea id="txt" rows="1" maxlength="1000" ${can ? '' : 'disabled'} placeholder="${esc(can ? t('sp_ph') : t('sp_locked', { n: T.assignee?.name || '' }))}">${esc(val)}</textarea><button class="btn" id="go" aria-label="send" ${can ? '' : 'disabled'}>${ic('send')}</button>`;
    conv.bindInput();
    $('#sp-q').onclick = () => { qOpen = !qOpen; $('#sp-q').classList.toggle('on', qOpen); const q = $('#spq'); q.hidden = !qOpen; q.innerHTML = quick.map((x, i) => `<button data-i="${i}">${esc(x.title)}</button>`).join(''); $$('#spq button').forEach((b) => b.onclick = () => { const ta = $('#txt'); ta.value = quick[+b.dataset.i].text; ta.focus(); ta.dispatchEvent(new Event('input')); }); };
    if (!qOpen) $('#spq').hidden = true;
  }
  async function openTransfer() {
    try { ops = (await api('/support/operators')).list; } catch { return toast(t('sp_e_gen'), 'error'); }
    const list = ops.filter((o2) => o2.id !== T.assignee?.id && o2.id !== undefined);
    if (!list.length) return toast(t('sp_tr_none'), 'warn');
    let pick = list.length === 1 ? list[0].id : null;
    const sh = sheet(`<h3>${t('sp_tr_title')}</h3><label>${t('sp_tr_to')}</label><div class="sp-opts">${list.map((o2) => `<button type="button" class="sp-opt ${pick === o2.id ? 'on' : ''}" data-id="${o2.id}">${ic(o2.role === 'founder' ? 'star' : 'user', 's')}<b>${esc(o2.name)}</b><small>${o2.id === me.id ? '· ' + esc(me.name || '') : o2.role === 'founder' ? 'founder' : 'operator'}</small></button>`).join('')}</div>
      <textarea id="sp-note" maxlength="300" placeholder="${esc(t('sp_tr_note'))}"></textarea><div class="acts" style="margin-top:12px"><button class="btn ghost" id="sp-no" type="button">${t('sp_cancel')}</button><button class="btn" id="sp-go" type="button" ${pick ? '' : 'disabled'}>${t('sp_tr_go')}</button></div>`);
    sh.el.querySelectorAll('.sp-opt').forEach((b) => b.onclick = () => { pick = +b.dataset.id; sh.el.querySelectorAll('.sp-opt').forEach((x) => x.classList.toggle('on', x === b)); sh.el.querySelector('#sp-go').disabled = false; });
    sh.el.querySelector('#sp-no').onclick = () => sh.close();
    sh.el.querySelector('#sp-go').onclick = async () => {
      const name = list.find((x) => x.id === pick)?.name || '', note = sh.el.querySelector('#sp-note').value.trim();
      sh.el.querySelector('#sp-go').disabled = true;
      const r = await act('transfer', { to: pick, note }, t('sp_ok_tr', { n: name })); if (r) sh.close(); else sh.el.querySelector('#sp-go').disabled = false;
    };
  }
  function openClose() {
    const sh = sheet(`<h3>${t('sp_close')}</h3><p style="color:var(--muted);font-size:.9rem;margin:6px 0 14px">${t('sp_close_q')}</p><div class="acts"><button class="btn ghost" id="sp-no" type="button">${t('sp_cancel')}</button><button class="btn danger" id="sp-go" type="button">${t('sp_close_go')}</button></div>`, { center: true });
    sh.el.querySelector('#sp-no').onclick = () => sh.close();
    sh.el.querySelector('#sp-go').onclick = async () => { sh.el.querySelector('#sp-go').disabled = true; const r = await act('close', {}, t('sp_ok_close')); sh.close(); if (r) conv.poll(true); };
  }
  await conv.run();
}

/* ================= КЛИЕНТ (Mini App) ================= */
async function supClient() {
  clearTimers(); window.__tick = null;
  const main = $('#main'); main.className = ''; window.__fit?.();
  let r;
  try { r = await api('/support/my'); } catch (e) { return errorScreen(errKind(e) === 'network' ? 'network' : 'session', () => supClient()); }
  if (!r.ticket) return supCall(main);
  supChat(main);
}
function supCall(main) {
  main.className = ''; window.__fit?.();
  main.innerHTML = `<div class="card sp-call"><h3>${t('sp_tab')}</h3><p>${t('sp_c_intro')}</p><textarea id="sp-first" maxlength="1000" placeholder="${esc(t('sp_c_ph0'))}"></textarea><button class="btn" id="sp-call" type="button">${ic('chat', 's')} ${t('sp_call')}</button></div>`;
  $('#sp-call').onclick = async () => {
    const b = $('#sp-call'); b.disabled = true;
    try { await api('/support/call', { method: 'POST', body: { text: $('#sp-first').value.trim() } }); supChat(main); }
    catch (e) { b.disabled = false; toast(String(e.message) === 'rate' ? t('sp_c_limit') : t('sp_c_err'), 'error'); }
  };
}
function supChat(main) {
  clearTimers(); main.className = 'chatmode';
  main.innerHTML = `<div class="card chatcard"><div class="sp-head" id="sph"></div><div class="chat" id="chat" data-stick="1"><div class="empty">${t('c_empty')}</div></div><div class="send" id="spsend"></div></div>`;
  window.__fit?.();
  let T = null, rateShown = false, fin = false;
  const conv = supConv({
    url: (after, v, wait) => `/support/my?after=${after}&v=${v}&wait=${wait}`,
    post: (text, cid) => api('/support/send', { method: 'POST', body: { text, cid } }),
    mine: (m) => m.from === 'client', canSend: () => T && (T.status === 'waiting' || T.status === 'active'), showClient: true,
    onData: (r) => {
      if (fin) return;
      if (!r.ticket) { fin = true; conv.stopAll(); clearTimers(); return supCall($('#main')); }
      T = r.ticket; paintHead(); paintSend(); if (T.status === 'rating') showRate();
    },
  });
  function paintHead() {
    const h = $('#sph'); if (!h || !T) return;
    h.innerHTML = `<div class="r"><div class="tt"><b>${t('sp_tab')} · #T${T.num}</b><small>${t('sp_c_wait').slice(0, 0)}</small></div><span class="sp-st ${T.status === 'active' ? 'mine' : T.status}"><i></i><span>${esc(T.status_text)}</span></span></div>
      ${T.status === 'waiting' ? `<div class="sp-lock" style="border-color:rgba(255,216,77,.5);background:rgba(255,216,77,.06)">${t('sp_c_wait')}</div>` : ''}
      ${T.status === 'waiting' || T.status === 'active' ? `<div style="text-align:right"><button class="sp-link" id="sp-end" type="button">${t('sp_end')}</button></div>` : ''}`;
    $('#sp-end')?.addEventListener('click', () => {
      const sh = sheet(`<h3>${t('sp_end')}</h3><p style="color:var(--muted);font-size:.9rem;margin:6px 0 14px">${t('sp_end_q')}</p><div class="acts"><button class="btn ghost" id="sp-no" type="button">${t('sp_cancel')}</button><button class="btn danger" id="sp-go" type="button">${t('sp_end')}</button></div>`, { center: true });
      sh.el.querySelector('#sp-no').onclick = () => sh.close();
      sh.el.querySelector('#sp-go').onclick = async () => { sh.el.querySelector('#sp-go').disabled = true; try { await api('/support/close', { method: 'POST', body: {} }); } catch {} sh.close(); conv.poll(true); };
    });
  }
  function paintSend() {
    const s = $('#spsend'); if (!s || !T) return;
    const can = T.status === 'waiting' || T.status === 'active', has = s.querySelector('#txt');
    if (has && has.disabled === !can) return;
    const val = has ? has.value : '';
    s.innerHTML = `<textarea id="txt" rows="1" maxlength="1000" ${can ? '' : 'disabled'} placeholder="${esc(can ? t('sp_c_ph') : t('sp_c_rate_ph'))}">${esc(val)}</textarea><button class="btn" id="go" aria-label="send" ${can ? '' : 'disabled'}>${ic('send')}</button>`;
    conv.bindInput();
  }
  function showRate() {
    if (rateShown) return; rateShown = true;
    const chat = $('#chat'), d = document.createElement('div'); let val = 0;
    d.className = 'sp-rate'; d.innerHTML = `<b>${t('sp_rate_t')}</b><div class="sp-stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-n="${n}" aria-label="${n}/5">★</button>`).join('')}</div><textarea maxlength="500" rows="2" placeholder="${esc(t('sp_rate_c'))}"></textarea><div class="ra"><button class="btn" id="sp-rs" disabled type="button">${t('sp_rate_go')}</button><button class="btn ghost" id="sp-rk" type="button">${t('sp_skip')}</button></div>`;
    chat.appendChild(d); conv.toBottom();
    const paint = (n) => d.querySelectorAll('.sp-stars button').forEach((b, i) => b.classList.toggle('on', i < n));
    d.querySelectorAll('.sp-stars button').forEach((b) => b.onclick = () => { val = +b.dataset.n; paint(val); d.querySelector('#sp-rs').disabled = false; });
    const done = async (body) => {
      d.querySelectorAll('button').forEach((b) => b.disabled = true);
      try { await api('/support/rate', { method: 'POST', body }); fin = true; conv.stopAll(); clearTimers(); toast(t('sp_thanks'), 'success'); supCall($('#main')); }
      catch (e) { d.querySelectorAll('button').forEach((b) => b.disabled = false); if (String(e.message) === 'state') { fin = true; clearTimers(); supCall($('#main')); } else toast(t('sp_e_gen'), 'error'); }
    };
    d.querySelector('#sp-rs').onclick = () => done({ rating: val, comment: d.querySelector('textarea').value.trim() });
    d.querySelector('#sp-rk').onclick = () => done({ skip: true });
  }
  conv.run();
}
