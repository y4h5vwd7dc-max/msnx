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
//   sp:cl:<uid>    индекс обращений клиента Telegram {e:[{id,n,c,at}],bf} — основа «Мои обращения»
//   sp:read:<tid>  метка, до которой клиент Mini App прочитал диалог (его подтверждает открытый чат: POST /support/read)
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
    call_ok: '✅ <b>Оператор вызван.</b>\nОбращение: <b>#T{num}</b>\n\nПишите сообщения прямо сюда — они сразу уйдут оператору, ответ придёт в этот же чат.\nЗавершить диалог: /endchat',
    have_open: 'Диалог с оператором уже открыт (#T{num}) — просто пишите сюда. Завершить: /endchat',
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
    b_take: 'Взять в работу', b_takeover: 'Перехватить', b_tr: 'Передать', b_app: '💬 Открыть чат', b_prof: '👤 Профиль клиента',
    b_close: 'Закрыть', b_wr: '✍️ Отвечать здесь', b_yes: 'Да, закрыть', b_no: 'Отмена', b_back: 'Назад',
    k_status: 'Статус', k_client: 'Клиент', k_page: 'Страница', k_hand: 'Передача', k_rate: 'Оценка', k_ticket: 'Диалог', k_wait: 'Ждёт', min: 'мин',
    k_msg: '💬 Сообщение клиента', k_tr: '🤖 Переписка с ботом',
    sla_h: '⏰ Клиент ждёт оператора', sla_rh: '⏰ Клиент ждёт ответа', rated_h: '⭐ Оценка клиента', rated_skip_h: '⏭ Клиент пропустил оценку',
    st_h: '🎧 Служба поддержки', st_w: 'Ждут оператора', st_a: 'В работе', st_m: 'Мои диалоги',
    call_h: '✅ Оператор вызван · #T{num}', call_p: 'Пишите сообщения прямо сюда — они сразу уйдут оператору, ответ придёт в этот же чат.', call_hint: 'Завершить диалог: /endchat',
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
    mt_h: '🧾 Мои обращения', mt_total: 'Всего обращений', mt_none: 'У вас пока нет обращений. Вызвать оператора: /operator', mt_open: '📱 Открыть все обращения', mt_more: 'и ещё {n} — в приложении',
    guest: 'Гость', operator: 'Оператор',
  },
  en: {
    call_ok: '✅ <b>Operator requested.</b>\nTicket: <b>#T{num}</b>\n\nWrite your messages right here — they go straight to the operator and the reply arrives in this chat.\nEnd the chat: /endchat',
    have_open: 'A chat with an operator is already open (#T{num}) — just write here. End it: /endchat',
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
    b_take: 'Take', b_takeover: 'Take over', b_tr: 'Hand over', b_app: '💬 Open chat', b_prof: '👤 Client profile',
    b_close: 'Close', b_wr: '✍️ Reply here', b_yes: 'Yes, close', b_no: 'Cancel', b_back: 'Back',
    k_status: 'Status', k_client: 'Client', k_page: 'Page', k_hand: 'Handoff', k_rate: 'Rating', k_ticket: 'Chat', k_wait: 'Waiting', min: 'min',
    k_msg: '💬 Client message', k_tr: '🤖 Chat with the bot',
    sla_h: '⏰ A client is waiting for an operator', sla_rh: '⏰ A client is waiting for a reply', rated_h: '⭐ Client rating', rated_skip_h: '⏭ Client skipped the rating',
    st_h: '🎧 Support desk', st_w: 'Waiting for an operator', st_a: 'In progress', st_m: 'My chats',
    call_h: '✅ Operator requested · #T{num}', call_p: 'Write your messages right here — they go straight to the operator and the reply arrives in this chat.', call_hint: 'End the chat: /endchat',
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
    mt_h: '🧾 My requests', mt_total: 'Total requests', mt_none: 'You have no requests yet. Call an operator: /operator', mt_open: '📱 Open all requests', mt_more: '+{n} more — in the app',
    guest: 'Guest', operator: 'Operator',
  },
  hy: {
    call_ok: '✅ <b>Օպերատորն կանչված է։</b>\nՀայտ՝ <b>#T{num}</b>\n\nԳրեք հաղորդագրությունները անմիջապես այստեղ․ դրանք կուղարկվեն օպերատորին, պատասխանը կգա այս չատում։\nԱվարտել զրույցը՝ /endchat',
    have_open: 'Օպերատորի հետ զրույցն արդեն բաց է (#T{num})․ պարզապես գրեք այստեղ։ Ավարտել՝ /endchat',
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
    mt_h: '🧾 Իմ դիմումները', mt_total: 'Ընդամենը դիմումներ', mt_none: 'Դուք դեռ դիմումներ չունեք։ Կանչել օպերատոր՝ /operator', mt_open: '📱 Բացել բոլոր դիմումները', mt_more: 'և ևս {n}՝ հավելվածում',
    new_call: '🆘 <b>Օպերատորի կանչ</b>',
    live: '💬 <b>Զրույց հաճախորդի հետ</b>',
    done: '✅ <b>Զրույցն ավարտված է</b>',
    new_msg: '💬 <b>Հաճախորդի նոր հաղորդագրություն</b>',
    handed: '↪ <b>Ձեզ է փոխանցվել զրույց</b>',
    chan: 'Ալիք',
    chan_site: 'Կայք',
    chan_bot: 'Բոտ',
    chan_app: 'Mini App',
    st_waiting: 'Սպասում է օպերատորի',
    st_connected: 'Միացել է օպերատոր՝ {n}',
    st_switched: 'Օպերատորը փոխվել է՝ {n}',
    st_rating: 'Սպասում է հաճախորդի գնահատականին',
    st_closed: 'Փակված է',
    handoff: '↪ Փոխանցում՝ {a} → {b}',
    note: 'Նշում',
    tr_bot: 'Նամակագրություն բոտի հետ',
    b_take: 'Վերցնել աշխատանքի',
    b_takeover: 'Վերցնել ինձ մոտ',
    b_tr: 'Փոխանցել',
    b_app: '💬 Բացել զրույցը',
    b_prof: '👤 Հաճախորդի պրոֆիլ',
    b_close: 'Փակել',
    b_wr: '✍️ Պատասխանել այստեղ',
    b_yes: 'Այո, փակել',
    b_no: 'Չեղարկել',
    b_back: 'Հետ',
    k_status: 'Կարգավիճակ',
    k_client: 'Հաճախորդ',
    k_page: 'Էջ',
    k_hand: 'Փոխանցում',
    k_rate: 'Գնահատական',
    k_ticket: 'Զրույց',
    k_wait: 'Սպասում է',
    min: 'րոպե',
    k_msg: '💬 Հաճախորդի հաղորդագրություն',
    k_tr: '🤖 Նամակագրություն բոտի հետ',
    sla_h: '⏰ Հաճախորդը սպասում է օպերատորի',
    sla_rh: '⏰ Հաճախորդը սպասում է պատասխանի',
    rated_h: '⭐ Հաճախորդի գնահատական',
    rated_skip_h: '⏭ Հաճախորդը բաց թողեց գնահատումը',
    st_h: '🎧 Աջակցության ծառայություն',
    st_w: 'Սպասում են օպերատորի',
    st_a: 'Ընթացքում',
    st_m: 'Իմ զրույցները',
    call_h: '✅ Օպերատորը կանչված է · #T{num}',
    call_p: 'Գրեք հաղորդագրությունները անմիջապես այստեղ․ դրանք անմիջապես կուղարկվեն օպերատորին, պատասխանը կգա այս նույն զրույցում։',
    call_hint: 'Ավարտել զրույցը՝ /endchat',
    cb_taken: 'Արդեն միացած է՝ {n}',
    cb_ok_take: 'Դուք միացել եք զրույցին',
    cb_closed: 'Զրույցն արդեն փակված է',
    cb_denied: 'Հասանելիություն չկա',
    cb_nf: 'Դիմումը չի գտնվել',
    cb_tr_ok: 'Փոխանցվեց՝ {n}',
    cb_same: 'Զրույցն արդեն այս օպերատորի մոտ է',
    cb_cl_ok: 'Զրույցը փակվեց',
    cb_wr: 'Պատասխանի ռեժիմը միացված է',
    cb_pick: 'Ընտրեք օպերատորին',
    cb_noops: 'Այլ օպերատորներ չկան',
    pick: '↪ Ում փոխանցել՝',
    taken_over: '⚡ #T{num} զրույցը վերցրել է՝ {n}',
    rated: '⭐ Հաճախորդի գնահատական՝ <b>{v}/5</b> · #T{num}',
    rated_skip: '⏭ Հաճախորդը բաց թողեց գնահատումը · #T{num}',
    cur_on: '✍️ Պատասխանի ռեժիմ․ ձեր հաղորդագրությունները գնում են հաճախորդին (#T{num})։ Դուրս գալ՝ /leave',
    cur_off: '✅ Պատասխանի ռեժիմն անջատված է։',
    taken_other: 'Զրույցը վարում է՝ {n}։ Փոխանցելու համար՝ «Փոխանցել» կոճակը։',
    closed_reply: 'Զրույցն արդեն փակված է․ հաղորդագրությունը չի առաքվել։',
    stats: '🎧 <b>Աջակցության ծառայություն</b>\n\nՍպասում են օպերատորի՝ <b>{w}</b>\nԸնթացքում՝ <b>{a}</b>\nԻմ զրույցները՝ <b>{m}</b>',
    sla: '⏰ Հաճախորդը սպասում է օպերատորի արդեն {m} րոպե · #T{num}',
    sla_reply: '⏰ Հաճախորդը սպասում է պատասխանի արդեն {m} րոպե · #T{num}',
    wr_hint: 'Պատասխանեք այս հաղորդագրությանը (reply) կամ միացրեք «Պատասխանել այստեղ»՝ բոտից հաճախորդին գրելու համար։',
    guest: 'Հյուր', operator: 'Օպերատոր',
  },
};
for (const l of Object.keys(T)) for (const k of ['b_take', 'b_takeover', 'b_tr', 'b_close', 'b_yes', 'b_no', 'b_back']) if (T[l][k]) T[l][k] = T[l][k].replace(/^[^\p{L}\p{N}]+/u, ''); // кнопки карточки — без эмодзи-префиксов, как у карточки заказа
const tx = (l, k, v = {}) => String((T[l]?.[k] ?? T.ru[k] ?? k)).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

/* ---------- готовые ответы оператора ({name} -> ", Имя клиента", {op} -> имя оператора) ---------- */
const SCRIPTS = [
  { title: 'Приветствие', title_en: 'Greeting', title_hy: 'Ողջույն', ru: 'Здравствуйте{name}! Меня зовут {op}, я на связи. Чем могу помочь?', en: 'Hello{name}! My name is {op}. How can I help you?', hy: 'Բարև ձեզ{name}։ Ես {op}-ն եմ։ Ինչո՞վ կարող եմ օգնել։' },
  { title: 'Уточнить задачу', title_en: 'Clarify the task', title_hy: 'Հստակեցնել խնդիրը', ru: 'Расскажите, пожалуйста, чуть подробнее о вашей задаче: что хотите автоматизировать и какими инструментами пользуетесь сейчас?', en: 'Could you tell me a bit more about your task: what would you like to automate and which tools do you use now?', hy: 'Խնդրում եմ մի փոքր ավելի մանրամասն պատմեք ձեր խնդրի մասին․ ինչ եք ուզում ավտոմատացնել և ինչ գործիքներ եք օգտագործում հիմա։' },
  { title: 'Запросить контакт', title_en: 'Ask for contact', title_hy: 'Խնդրել կոնտակտ', ru: 'Оставьте, пожалуйста, удобный способ связи (Telegram или телефон) — мы вернёмся с деталями.', en: 'Please leave a convenient way to reach you (Telegram or phone) and we will get back to you with details.', hy: 'Խնդրում եմ թողեք կապի հարմար եղանակ (Telegram կամ հեռախոս), և մենք կվերադառնանք մանրամասներով։' },
  { title: 'Стоимость', title_en: 'Pricing', title_hy: 'Արժեք', ru: 'Стоимость зависит от объёма задач и интеграций. Сначала уточню детали, затем назову точную цифру и сроки.', en: 'The price depends on the scope and integrations. I will clarify the details first, then give you an exact price and timeline.', hy: 'Արժեքը կախված է խնդիրների ծավալից և ինտեգրացիաներից։ Սկզբում կճշտեմ մանրամասները, ապա կանվանեմ ճշգրիտ գումարը և ժամկետները։' },
  { title: 'Сроки', title_en: 'Timeline', title_hy: 'Ժամկետներ', ru: 'Сроки зависят от сложности проекта. После уточнения деталей я назову ориентир по срокам.', en: 'Timing depends on the project complexity. Once I clarify the details, I will give you an estimate.', hy: 'Ժամկետները կախված են նախագծի բարդությունից։ Մանրամասները ճշտելուց հետո կնշեմ մոտավոր ժամկետները։' },
  { title: 'Минуту, уточняю', title_en: 'One moment', title_hy: 'Մեկ րոպե', ru: 'Минуту, уточняю информацию и сразу отвечу.', en: 'One moment, I am checking and will reply shortly.', hy: 'Մեկ րոպե, ճշտում եմ և շուտով կպատասխանեմ։' },
  { title: 'Завершение', title_en: 'Wrap-up', title_hy: 'Ավարտ', ru: 'Спасибо за обращение{name}! Если появятся вопросы — пишите, мы на связи.', en: 'Thank you for contacting us{name}! If you have more questions, feel free to write.', hy: 'Շնորհակալություն դիմելու համար{name}։ Հարցերի դեպքում գրեք, մենք կապի մեջ ենք։' },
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
// файлы в чате поддержки: те же лимит и типы, что в чате заказа (остальные типы отдаются как скачиваемый файл)
const MAX_FILE = 5 * 1024 * 1024;
const SAFE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/ogg', 'audio/mp4', 'audio/webm', 'application/pdf']);
const cleanName = (n) => String(n || 'file').replace(/[\u0000-\u001f\u007f"\\/]/g, '').trim().slice(0, 100) || 'file';
const lastText = (text, file) => (text ? text.slice(0, 200) : file ? '📎 ' + file.name : '');
const live = (t) => t && (t.status === 'waiting' || t.status === 'active');

const K = {
  t: (id) => `sp:t:${id}`, m: (tid, id) => `sp:m:${tid}:${pad16(id)}`, mp: (tid) => `sp:m:${tid}:`,
  v: (tid) => `sp:v:${tid}`, gv: 'sp:gv', open: 'sp:open', seq: 'sp:seq',
  uc: (uid) => `sp:uc:${uid}`, sid: (sid) => `sp:sid:${sid}`, cur: (uid) => `sp:cur:${uid}`,
  tm: (chat, mid) => `sp:tm:${chat}:${mid}`, cid: (tid, cid) => `sp:cid:${tid}:${cid}`, rl: (k) => `sp:rl:${k}`, seen: (tid) => `sp:seen:${tid}`, read: (tid) => `sp:read:${tid}`,
  cl: (uid) => `sp:cl:${uid}`,
};

export function createSupport(D) {
  const { tg, send, store, getTeam, ADMIN_ID, WEBAPP_URL, getJ, putJ, esc, safeEq, getUser, ulang } = D;
  // Rich-помощники приходят из api.mjs; без них (юнит-тесты) модуль работает на обычном тексте
  const { inl = (x) => x, rb = (x) => ({ type: 'bold', text: x }), ri = (x) => ({ type: 'italic', text: x }), rp = (x) => ({ type: 'paragraph', text: x }) } = D.rich || {};
  const editMsg = D.editMsg || ((chat_id, message_id, text, reply_markup) => tg('editMessageText', { chat_id, message_id, parse_mode: 'HTML', text, reply_markup, link_preview_options: { is_disabled: true } }));
  const ENV = (k) => process.env[k] || '';
  const SLA_MIN = Number(ENV('SUPPORT_SLA_MIN')) || 5;

  const J = (data, status = 200, extra = {}) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
  // say: обычный текст -> Rich Message (заголовок/абзацы автоматически); blocks — готовая вёрстка. При отказе Telegram бот сам отправит прежний текст.
  const say = (chat, text, kb, blocks) => send(chat, text, kb, blocks ? { blocks } : {});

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

  /* ---- «Мои обращения»: индекс обращений клиента Telegram (sp:cl:<uid>) ----
     Запись: {e:[{id,n,c,at}], bf}. e — обращения от старых к новым (n — номер, c — 1 если закрыто, at — время создания),
     bf — метка, что история собрана из уже существующих тикетов (разовый обратный просмотр при первом обращении к индексу).
     Пока bf нет, create/close ничего не пишут: при сборке история берётся прямо из тикетов и уже содержит актуальный статус. */
  async function clIndex(s, uid) {
    const cur = await getJ(s, K.cl(uid));
    if (cur?.bf) return cur;
    const found = [], { blobs } = await s.list({ prefix: 'sp:t:' });
    const keys = blobs.map((b) => b.key).sort().reverse().slice(0, 1500); // ключи тикетов сортируются по времени создания
    for (let i = 0; i < keys.length; i += 40) {
      for (const t of await Promise.all(keys.slice(i, i + 40).map((k) => getJ(s, k)))) {
        if (t && Number(t.client?.uid) === Number(uid)) found.push({ id: t.id, n: t.num, c: t.status === 'closed' ? 1 : 0, at: t.created_at });
      }
    }
    return casUpdate(s, K.cl(uid), (c) => {
      const m = new Map();
      for (const x of [...found, ...(c?.e || [])]) m.set(x.id, { ...m.get(x.id), ...x });
      const out = { e: [...m.values()].sort((a, b) => a.at - b.at).slice(-300), bf: Date.now() };
      return { write: out, result: out };
    });
  }
  const clAdd = (s, t) => (t.client?.uid ? casUpdate(s, K.cl(t.client.uid), (cur) => {
    if (!cur?.bf) return {};
    const e = (cur.e || []).filter((x) => x.id !== t.id); e.push({ id: t.id, n: t.num, c: 0, at: t.created_at });
    return { write: { ...cur, e: e.slice(-300) } };
  }).catch((e) => console.error('cl add', e?.message || e)) : null);
  const clMark = (s, uid, tid, closed) => (uid ? casUpdate(s, K.cl(uid), (cur) => {
    if (!cur?.bf || !(cur.e || []).some((x) => x.id === tid && !!x.c !== !!closed)) return {};
    return { write: { ...cur, e: cur.e.map((x) => (x.id === tid ? { ...x, c: closed ? 1 : 0 } : x)) } };
  }).catch((e) => console.error('cl mark', e?.message || e)) : null);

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

  // сохраняет вложение и возвращает его описание для сообщения (доступ к файлу проверяется по тикету: fileAccess)
  async function saveFile(s, tid, f) {
    const type = SAFE_TYPES.has(f.type) ? f.type : 'application/octet-stream', name = cleanName(f.name), fid = crypto.randomBytes(12).toString('hex');
    await s.set(`file:${fid}`, f.buf, { metadata: { type, name, ticket_id: tid } });
    return { id: fid, name, type, size: f.buf.byteLength };
  }
  // может ли пользователь видеть файл обращения: оператор или сам клиент
  async function fileAccess(s, uid, tid) {
    if (!cleanTid(tid)) return false;
    if (await opOf(s, uid)) return true;
    const t = await getT(s, tid);
    return !!t && Number(t.client?.uid) === Number(uid);
  }
  async function addMsg(s, tid, m) {
    let id = Date.now() * 10 + crypto.randomInt(10), rec = null;
    for (let i = 0; i < 20 && !rec; i++, id++) { // два сообщения в одну миллисекунду не затирают друг друга
      const r = { id, tid, ts: Date.now(), ...m }, w = await s.set(K.m(tid, id), JSON.stringify(r), { onlyIfNew: true });
      if (w?.modified !== false) rec = r;
    }
    if (!rec) throw new Error('id_conflict');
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

  // Страница переписки для истории клиента: последние `limit` сообщений (без служебных заметок), more — есть ли более ранние
  async function msgsPage(s, tid, limit = 100) {
    const { blobs } = await s.list({ prefix: K.mp(tid) });
    let keys = blobs.map((b) => b.key).sort();
    const more = keys.length > limit; keys = keys.slice(-limit);
    const all = (await Promise.all(keys.map((k) => getJ(s, k)))).filter((m) => m && !m.internal);
    return { msgs: all, more };
  }

  /* ===================== представление ===================== */
  const clientLang = (t) => (LANGS.includes(t.client?.lang) ? t.client.lang : 'ru');
  const statusText = (t, l) => {
    if (t.status === 'waiting') return tx(l, 'st_waiting');
    if (t.status === 'active') return tx(l, t.sub === 'switched' ? 'st_switched' : 'st_connected', { n: t.assignee?.name || '—' });
    if (t.status === 'rating') return tx(l, 'st_rating');
    return tx(l, 'st_closed');
  };
  const pubStaff = (t, l = 'ru') => ({
    id: t.id, num: t.num, channel: t.channel, status: t.status, sub: t.sub || null, status_text: statusText(t, l),
    client: { name: guestName(t.client.name, l), username: t.client.username || null, lang: t.client.lang, uid: t.client.uid || null },
    page: t.page || '', assignee: t.assignee || null, handoff: t.handoff || null, last: t.last || null, awaiting: !!t.awaiting,
    transcript: t.transcript || [], created_at: t.created_at, updated_at: t.updated_at, claimed_at: t.claimed_at || null, rating: t.rating || null, rev: t.rev || 0,
  });
  const unreadMark = (t) => (t.status === 'rating' ? (t.rating ? 0 : t.updated_at || 0) : t.last?.from === 'operator' ? t.last.at || 0 : 0); // 0 — клиенту нечего читать
  const pubClient = (t) => {
    const l = clientLang(t);
    return { id: t.id, num: t.num, status: t.status, sub: t.sub || null, status_text: statusText({ ...t, rating: null }, l), operator: t.assignee?.name || null, created_at: t.created_at, rating: t.rating || null, unread_at: unreadMark(t) };
  };
  // Обращение в списке «Мои обращения» и в просмотре истории: только то, что можно показывать клиенту
  const titleOf = (t) => cleanLine(t.topic || [...(t.transcript || [])].reverse().find((x) => x[0] === 'me')?.[1] || '', 120);
  const pubHist = (t, unread = false) => ({
    id: t.id, num: t.num, channel: t.channel, status: t.status, open: OPEN.has(t.status), unread: !!unread,
    status_text: statusText({ ...t, rating: null }, clientLang(t)), title: titleOf(t),
    preview: t.last?.text ? { from: t.last.from === 'client' ? 'client' : 'operator', text: String(t.last.text).slice(0, 140) } : null,
    operator: t.assignee?.name || null, created_at: t.created_at, updated_at: t.updated_at || t.created_at,
    claimed_at: t.claimed_at || null, closed_at: t.closed_at || null,
    rating: t.rating ? { value: t.rating.value ?? null, comment: t.rating.comment || '' } : null,
  });
  const pubMsg = (m, staff, l) => ({
    id: m.id, from: m.from, kind: m.kind || null, text: m.text || '', op: m.op || null, ts: m.ts, cid: m.cid || null, file: m.file || null,
    ...(staff && m.internal ? { internal: true } : {}), ...(staff && m.opId ? { opId: m.opId } : {}),
  });

  const snippet = (t) => {
    if (t.last?.text) return t.last.text;
    return '';
  };
  const guestName = (n, l) => (n === 'Гость' ? tx(l, 'guest') : n);
  const clientLink = (t, l = 'ru') => {
    const n = esc(guestName(t.client.name, l) || '—');
    if (t.client.username) return `<b>${n}</b> · @${esc(t.client.username)}`;
    if (t.client.uid) return `<a href="tg://user?id=${t.client.uid}">${n}</a>`;
    return `<b>${n}</b>`;
  };
  /* ---- Rich-карточки (Bot API 10.3): заголовок, таблица, цитата и цветные кнопки прямо в сообщении ---- */
  const H2 = (text) => ({ type: 'heading', text, size: 2 });
  const kv = (rows) => ({ type: 'table', is_compact: true, cells: rows.filter((r) => r && r[1] !== undefined && r[1] !== null && r[1] !== '').map(([k, v]) => [{ text: rb(k), align: 'left', valign: 'top' }, { text: typeof v === 'number' ? String(v) : v, align: 'left', valign: 'top' }]) });
  const md = (x) => esc(String(x)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); // бот-ассистент присылает **жирный** — показываем жирным, а не звёздочками
  const quote = (lines) => ({ type: 'blockquote', blocks: lines.filter((x) => String(x).trim()).map((x) => rp(inl(md(x)))) });
  const stars = (v) => '★'.repeat(v) + '☆'.repeat(5 - v) + ` ${v}/5`;
  const ST_EM = { waiting: '🟡', active: '🔵', rating: '🟣', closed: '🟢' };
  const CH_EM = { site: '🌐', bot: '🤖', app: '📱' };
  const headOf = (t, l, head) => head || (t.status === 'waiting' ? tx(l, 'new_call') : t.status === 'active' ? tx(l, 'live') : tx(l, 'done'));
  const isUrl = (u) => /^https?:\/\/\S+$/i.test(u || '');
  const profileUrl = (t) => (t.client.username ? `https://t.me/${t.client.username}` : t.client.uid ? `tg://user?id=${t.client.uid}` : null);

  // Запасной текстовый вариант (если Telegram не примет rich-сообщение)
  function cardText(t, l, head) {
    const lines = [`${headOf(t, l, head)} · #T${t.num}`, `👤 ${clientLink(t, l)}`, `🔗 ${tx(l, 'chan')}: ${tx(l, 'chan_' + t.channel)} · 🌐 ${String(t.client.lang || 'ru').toUpperCase()}`];
    if (t.page) lines.push(`📄 ${esc(t.page.slice(0, 120))}`);
    const sn = snippet(t);
    if (sn) lines.push('', `💬 «${md(sn.slice(0, 500))}»`);
    else if (t.transcript?.length) lines.push('', `<b>${tx(l, 'tr_bot')}:</b>`, ...t.transcript.slice(-4).map((x) => `${x[0] === 'me' ? '👤' : '🤖'} ${md(String(x[1]).slice(0, 200))}`));
    lines.push('', `📌 <b>${esc(statusText(t, l))}</b>`);
    if (t.handoff && t.status === 'active') {
      lines.push(esc(tx(l, 'handoff', { a: t.handoff.from || '—', b: t.assignee?.name || '—' })));
      if (t.handoff.note) lines.push(`📝 ${tx(l, 'note')}: ${esc(t.handoff.note.slice(0, 300))}`);
    }
    return lines.join('\n').slice(0, 3900);
  }
  // Основной вариант: заголовок · канал · таблица · цитата переписки · кнопки (добавляет send/editMsg из inline-клавиатуры)
  function cardBlocks(t, l, head) {
    const h = String(headOf(t, l, head)).replace(/<[^>]*>/g, ''), un = t.client.username, page = t.page ? String(t.page).slice(0, 120) : '';
    const out = [H2(`${h} · #T${t.num}`), rp(ri(`${CH_EM[t.channel] || '🔗'} ${tx(l, 'chan_' + t.channel)} · ${String(t.client.lang || 'ru').toUpperCase()}`))];
    out.push(kv([
      [tx(l, 'k_status'), `${ST_EM[t.status] || '⚪'} ${statusText(t, l)}`],
      [tx(l, 'k_client'), un ? [guestName(t.client.name, l) || '—', ' · ', { type: 'url', url: `https://t.me/${un}`, text: `@${un}` }] : (guestName(t.client.name, l) || '—')],
      [tx(l, 'k_page'), !page ? '' : isUrl(page) ? { type: 'url', url: page, text: page.replace(/^https?:\/\//, '').slice(0, 60) } : page],
      t.handoff && t.status === 'active' ? [tx(l, 'k_hand'), `${t.handoff.from || '—'} → ${t.assignee?.name || '—'}`] : null,
      t.rating?.value ? [tx(l, 'k_rate'), stars(t.rating.value)] : null,
    ]));
    const sn = snippet(t);
    if (sn) out.push(rp(rb(tx(l, 'k_msg'))), quote([sn.slice(0, 500)]));
    else if (t.transcript?.length) out.push(rp(rb(tx(l, 'k_tr'))), quote(t.transcript.slice(-4).map((x) => `${x[0] === 'me' ? '👤' : '🤖'} ${String(x[1]).slice(0, 200)}`)));
    if (t.handoff?.note && t.status === 'active') out.push(rp(ri(`📝 ${tx(l, 'note')}: ${t.handoff.note.slice(0, 300)}`)));
    return out;
  }
  const appUrl = (tid) => `${WEBAPP_URL}/#support=${tid}`;
  function kbFor(t, l, op) {
    const app = { text: tx(l, 'b_app'), web_app: { url: appUrl(t.id) }, style: 'primary' };
    const prof = profileUrl(t), profRow = prof ? [[{ text: tx(l, 'b_prof'), url: prof }]] : [];
    if (t.status === 'closed' || t.status === 'rating') return { inline_keyboard: [[app], ...profRow] };
    const founder = op.role === 'founder', mine = t.assignee?.id === op.id, rows = [];
    const trB = { text: tx(l, 'b_tr'), callback_data: `sp:tr:${t.id}` }, clB = { text: tx(l, 'b_close'), callback_data: `sp:cl:${t.id}`, style: 'danger' };
    if (t.status === 'waiting') {
      rows.push([{ text: tx(l, 'b_take'), callback_data: `sp:tk:${t.id}`, style: 'primary' }, trB]);
      rows.push([app, clB]);
    } else if (mine) {
      rows.push([{ text: tx(l, 'b_wr'), callback_data: `sp:wr:${t.id}`, style: 'success' }, app]);
      rows.push([trB, clB]);
    } else if (founder) {
      rows.push([{ text: tx(l, 'b_takeover'), callback_data: `sp:tf:${t.id}`, style: 'danger' }, app]);
      rows.push([trB, clB]);
    } else rows.push([app]);
    return { inline_keyboard: [...rows, ...profRow] };
  }
  // Правка карточки на месте (rich → при отказе обычный текст). Кнопки внутри rich-сообщения — это блоки, поэтому меняем всё сообщение, а не только клавиатуру.
  const editCard = (chat, mid, t, l, kb, head) => editMsg(Number(chat), mid, cardText(t, l, head), kb, { rich: true, blocks: cardBlocks(t, l, head) });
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
    const r = await say(op.id, cardText(t, l, head), kbFor(t, l, op), cardBlocks(t, l, head));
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
      const r = await editCard(chat, mid, fresh, l, kbFor(fresh, l, op));
      if (!tgOk(r) && !isNotModified(r)) console.error('sp refresh:', r.description || r.error);
    }));
  }
  async function notifyClientMsg(s, t, ids) {
    if (!ids.length) return;
    const ops = await operators(s);
    await Promise.all(ids.map(async (id) => {
      const op = ops.find((o) => o.id === id); if (!op) return;
      const l = await ulang(s, op.id);
      const head = tx(l, 'new_msg'), r = await say(op.id, cardText(t, l, head), kbFor(t, l, op), cardBlocks(t, l, head));
      await rememberMsg(s, op.id, r, t.id);
    }));
  }
  const toClientTg = async (s, t, text, kb, blocks) => (t.client.uid ? say(t.client.uid, text, kb, blocks) : null);
  const callBlocks = (l, num) => (T[l]?.call_h ? [H2(tx(l, 'call_h', { num })), rp(tx(l, 'call_p')), rp(ri(tx(l, 'call_hint')))] : undefined);
  const endKb = (tid, l) => ({ inline_keyboard: [[{ text: tx(l, 'end_btn'), callback_data: `sp:cc:${tid}`, style: 'danger' }]] });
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
      topic: '', page: cleanLine(page, 200), transcript: (Array.isArray(transcript) ? transcript.slice(-12) : []).map((x) => (Array.isArray(x) ? [x[0] === 'me' ? 'me' : 'bot', cleanLine(x[1], 300)] : null)).filter(Boolean),
      status: 'waiting', sub: null, assignee: null, handoff: null, created_at: now, updated_at: now, last: null, awaiting: false, cn: 0, tg: {}, notif: {}, rating: null, log: [{ at: now, action: 'create', name: client.name || '' }], rev: 1,
    };
    const first = cleanTxt(text, 1000);
    if (first) { t.last = { at: now, from: 'client', text: first.slice(0, 200) }; t.awaiting = true; t.cn = 1; t.topic = cleanLine(first, 120); }
    await putJ(s, K.t(id), t);
    await Promise.all([putJ(s, ptr, id), openIdx(s, id, true), clAdd(s, t)]);
    if (first) await addMsg(s, id, { from: 'client', text: first });
    await bumpV(s, id);
    await notifyNew(s, t);
    return { ok: true, t: (await getJ(s, K.t(id))) || t };
  }

  /* ===================== ядро: сообщения клиента ===================== */
  async function clientSay(s, tid, text, cid, file) {
    text = cleanTxt(text, 1000);
    if (!text && !file) return { ok: false, error: 'empty' };
    if (cid) { const ex = await getJ(s, K.cid(tid, cid)); if (ex) return { ok: true, id: ex.id, dup: true }; }
    const now = Date.now();
    const res = await mutate(s, tid, (t) => {
      if (!live(t)) return { error: 'state', state: t.status };
      t.last = { at: now, from: 'client', text: lastText(text, file) }; t.awaiting = true; t.cn = (t.cn || 0) + 1; t.notif ||= {};
      if (!t.topic && text) t.topic = cleanLine(text, 120);
      const rcpt = t.assignee ? [...new Set([t.assignee.id, ADMIN_ID])] : null, notify = [];
      const ids = rcpt || [-1]; // -1: «все операторы», троттлинг общий
      for (const id of ids) if (now - (t.notif[id] || 0) > 30000) { t.notif[id] = now; notify.push(id); }
      return { notify, all: !t.assignee };
    });
    if (!res.ok) return res;
    const att = file ? await saveFile(s, tid, file) : null;
    const rec = await addMsg(s, tid, { from: 'client', text, cid: cid || undefined, ...(att ? { file: att } : {}) });
    if (cid) await putJ(s, K.cid(tid, cid), { id: rec.id });
    if (res.notify.length) {
      const ops = await operators(s);
      await notifyClientMsg(s, res.t, res.all ? ops.map((o) => o.id) : res.notify);
    }
    return { ok: true, id: rec.id, msg: rec, t: res.t };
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
      await say(res.prev.id, tx(l, 'taken_over', { n: esc(actor.name), num: res.t.num }));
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

  async function operatorReply(s, tid, actor, text, cid, file) {
    text = cleanTxt(text, 4000);
    if (!text && !file) return { ok: false, error: 'empty' };
    if (cid) { const ex = await getJ(s, K.cid(tid, cid)); if (ex) return { ok: true, id: ex.id, dup: true }; }
    const now = Date.now();
    const res = await mutate(s, tid, (t) => {
      if (!live(t)) return { error: 'closed' };
      let claimed = false;
      if (t.assignee && t.assignee.id !== actor.id) return { error: 'taken', by: t.assignee };
      if (!t.assignee) { t.assignee = { id: actor.id, name: actor.name }; t.status = 'active'; t.sub = 'connected'; t.claimed_at = now; claimed = true; logEv(t, { action: 'take', uid: actor.id, name: actor.name }); }
      t.last = { at: now, from: 'operator', text: lastText(text, file) }; t.awaiting = false; t.sla_msg = 0; if (!t.first_reply_at) t.first_reply_at = now;
      return { claimed };
    });
    if (!res.ok) return res;
    if (res.claimed) { await announce(s, res.t, 'connected', actor.name); await refreshCards(s, res.t); }
    const att = file ? await saveFile(s, tid, file) : null;
    const rec = await addMsg(s, tid, { from: 'operator', text, op: actor.name, opId: actor.id, cid: cid || undefined, ...(att ? { file: att } : {}) });
    if (cid) await putJ(s, K.cid(tid, cid), { id: rec.id });
    await deliverToClient(s, res.t, rec);
    return { ok: true, id: rec.id, msg: rec, t: res.t };
  }
  async function deliverToClient(s, t, msg) { // клиенты бота получают ответ сообщением; Mini App — только если не смотрит чат сейчас
    if (!t.client.uid) return;
    if (t.channel === 'app') { const seen = await getJ(s, K.seen(t.id)); if (seen && Date.now() - seen < 25000) return; }
    const l = clientLang(t);
    const shown = [msg.text, msg.file ? '📎 ' + msg.file.name : ''].filter(Boolean).join('\n');
    const blocks = [rp(rb(`👤 ${msg.op || tx(l, 'operator')}`)), ...shown.split('\n').filter((x) => x.trim()).map((x) => rp(x))];
    await say(t.client.uid, tx(l, 'op_says', { n: esc(msg.op || tx(l, 'operator')), text: esc(shown) }), t.channel === 'app' ? { inline_keyboard: [[{ text: tx(l, 'open_app'), web_app: { url: `${WEBAPP_URL}/#support` }, style: 'primary' }]] } : undefined, blocks);
  }

  /* ===================== ядро: закрытие и оценка ===================== */
  async function finalize(s, t, by) { // тикет окончательно закрыт: убираем из индекса и указателей
    await openIdx(s, t.id, false);
    const ptr = t.client.uid ? K.uc(t.client.uid) : K.sid(t.client.sid);
    if ((await getJ(s, ptr)) === t.id) await s.delete(ptr);
    if (t.assignee) await clearCurIf(s, t.assignee.id, t.id);
    await mutate(s, t.id, (x) => { if (x.status !== 'closed') { x.status = 'closed'; x.closed_at = Date.now(); x.closed_by = x.closed_by || by || null; } else return { noop: true }; });
    await clMark(s, t.client.uid, t.id, true);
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
      const starsB = [1, 2, 3, 4, 5].map((n) => ({ text: '★'.repeat(n), callback_data: `sp:rt:${tid}:${n}` }));
      await toClientTg(s, t, `${esc(tx(l, 'closed'))}\n\n${tx(l, 'rate_ask')}`, { inline_keyboard: [starsB.slice(0, 3), starsB.slice(3), [{ text: tx(l, 'skip'), callback_data: `sp:rt:${tid}:0` }]] }, [rp(rb(tx(l, 'closed'))), rp(tx(l, 'rate_ask'))]);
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
    await clMark(s, t.client.uid, tid, true);
    await bumpV(s, tid);
    const ops = await operators(s), rcpt = ops.filter((o) => o.id === t.assignee?.id || o.role === 'founder');
    await Promise.all(rcpt.map(async (op) => {
      const l = await ulang(s, op.id);
      const rb2 = [H2(tx(l, skip ? 'rated_skip_h' : 'rated_h')), kv([[tx(l, 'k_ticket'), `#T${t.num}`], [tx(l, 'k_client'), guestName(t.client.name, l) || '—'], !skip && [tx(l, 'k_rate'), stars(v)]])];
      if (t.rating.comment) rb2.push(quote([t.rating.comment]));
      await say(op.id, (skip ? tx(l, 'rated_skip', { num: t.num }) : tx(l, 'rated', { v, num: t.num })) + (t.rating.comment ? `\n💬 ${esc(t.rating.comment)}` : ''), undefined, rb2);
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
  // /mytickets: пять последних обращений (номер, статус, дата) + кнопка «открыть все» в Mini App
  const dmy = (ts) => { const d = new Date(ts + (Number(ENV('TZ_OFFSET') || 4)) * 3600000), z = (n) => String(n).padStart(2, '0'); return `${z(d.getUTCDate())}.${z(d.getUTCMonth() + 1)}.${String(d.getUTCFullYear()).slice(2)}`; };
  async function myTicketsCard(s, chat, uid, l) {
    const idx = await clIndex(s, uid), all = [...(idx.e || [])].sort((a, b) => b.at - a.at);
    if (!all.length) return say(chat, tx(l, 'mt_none'));
    const ts = (await Promise.all(all.slice(0, 5).map((x) => getT(s, x.id)))).filter((t) => t && Number(t.client?.uid) === Number(uid));
    const row = (t) => `${ST_EM[t.status] || '⚪'} ${statusText({ ...t, rating: null }, l)} · ${dmy(t.created_at)}${t.rating?.value ? ` · ⭐${t.rating.value}` : ''}`;
    const rest = all.length - ts.length;
    const text = [`<b>${tx(l, 'mt_h')}</b> · ${tx(l, 'mt_total').toLowerCase()}: ${all.length}`, '', ...ts.map((t) => `<b>#T${t.num}</b> — ${esc(row(t))}${titleOf(t) ? `\n      <i>${esc(titleOf(t).slice(0, 70))}</i>` : ''}`), ...(rest > 0 ? ['', esc(tx(l, 'mt_more', { n: rest }))] : [])].join('\n');
    const blocks = [H2(tx(l, 'mt_h')), kv([[tx(l, 'mt_total'), all.length], ...ts.map((t) => [`#T${t.num}`, row(t)])]), ...(rest > 0 ? [rp(ri(tx(l, 'mt_more', { n: rest })))] : [])];
    return say(chat, text, { inline_keyboard: [[{ text: tx(l, 'mt_open'), web_app: { url: `${WEBAPP_URL}/#support=my` }, style: 'primary' }]] }, blocks);
  }
  async function onBotMessage(s, m, c) { // true — сообщение обработано поддержкой
    const tu = m.from, text = (m.text || '').trim(), l = LANGS.includes(c.l) ? c.l : 'ru';
    const cmd = text.startsWith('/') ? text.split(/\s+/)[0].split('@')[0].toLowerCase() : '';
    const op = await opOf(s, tu.id);

    if (op) {
      if (BTN.staff[l] === text || [...Object.values(BTN.staff)].includes(text) || cmd === '/support') {
        const o = await openTickets(s), n = (f) => o.filter(f).length;
        const w = n((t) => t.status === 'waiting'), a = n((t) => t.status === 'active'), mn = n((t) => t.assignee?.id === op.id);
        await say(m.chat.id, tx(l, 'stats', { w, a, m: mn }), { inline_keyboard: [[{ text: tx(l, 'b_app'), web_app: { url: `${WEBAPP_URL}/#support` }, style: 'primary' }]] }, [H2(tx(l, 'st_h')), kv([[tx(l, 'st_w'), w], [tx(l, 'st_a'), a], [tx(l, 'st_m'), mn]])]);
        return true;
      }
      if (cmd === '/leave') { await setCur(s, op.id, null); await say(m.chat.id, tx(l, 'cur_off')); return true; }
      if (cmd === '/operator' || cmd === '/endchat' || cmd === '/mytickets') { await say(m.chat.id, tx(l, 'staff_self')); return true; }
      if (cmd || c.isMenu) return false;
      let tid = null;
      if (m.reply_to_message) tid = (await getJ(s, K.tm(m.chat.id, m.reply_to_message.message_id)))?.tid || null;
      if (!tid) tid = await getCur(s, op.id);
      if (!tid) return false;
      if (!m.text) { await say(m.chat.id, tx(l, 'text_only')); return true; }
      const r = await operatorReply(s, tid, op, text, 'tg' + m.message_id);
      if (r.ok) await tg('setMessageReaction', { chat_id: m.chat.id, message_id: m.message_id, reaction: [{ type: 'emoji', emoji: '👌' }] });
      else if (r.error === 'taken') await say(m.chat.id, tx(l, 'taken_other', { n: esc(r.by?.name || '—') }));
      else if (r.error === 'closed' || r.error === 'nf') { await setCur(s, op.id, null); await say(m.chat.id, tx(l, 'closed_reply')); }
      return true;
    }
    if (c.staff) { // viewer: не оператор и не клиент поддержки
      if (Object.values(BTN.staff).includes(text) || cmd === '/support') { await say(m.chat.id, tx(l, 'cb_denied')); return true; }
      return false;
    }

    const client = { uid: tu.id, name: [tu.first_name, tu.last_name].filter(Boolean).join(' '), username: tu.username || null, lang: l };
    if (cmd === '/operator' || BTN.client[l] === text || Object.values(BTN.client).includes(text)) {
      const r = await createTicket(s, { channel: 'bot', client });
      if (!r.ok) { await say(m.chat.id, tx(l, 'too_fast')); return true; }
      await say(m.chat.id, tx(l, r.existing ? 'have_open' : 'call_ok', { num: r.t.num }), endKb(r.t.id, l), r.existing ? undefined : callBlocks(l, r.t.num));
      return true;
    }
    if (cmd === '/mytickets' || cmd === '/tickets') { await myTicketsCard(s, m.chat.id, tu.id, l); return true; }
    const tid = await getJ(s, K.uc(tu.id)), t = tid ? await getJ(s, K.t(tid)) : null;
    if (cmd === '/endchat') {
      if (!live(t)) { await say(m.chat.id, tx(l, 'no_open')); return true; }
      await closeTicket(s, t.id, { client: true });
      return true;
    }
    if (!live(t) || cmd || c.isMenu) return false;
    if (!m.text) { await say(m.chat.id, tx(l, 'text_only')); return true; }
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
      if (act === 'cc') { await answer(); await closeTicket(s, tid, { client: true }); if (chat) editMsg(chat, mid, tx(cl, 'closed'), { inline_keyboard: [] }, { rich: true, blocks: [rp(rb(tx(cl, 'closed')))] }); return; }
      const n = Number(arg), r = await rateTicket(s, tid, n === 0 ? { skip: true } : { rating: n });
      await answer(r.ok ? tx(cl, 'rate_thanks') : '');
      if (chat) { const done = r.ok ? tx(cl, 'rate_thanks') : tx(cl, 'closed'); editMsg(chat, mid, done, { inline_keyboard: [] }, { rich: true, blocks: [rp(rb(done))] }); }
      return;
    }
    /* --- операторские --- */
    if (!op) return answer(tx(l, 'cb_denied'), true);
    const t = await getT(s, tid);
    if (!t) return answer(tx(l, 'cb_nf'), true);
    const restore = async () => { const f = (await getJ(s, K.t(tid))) || t; if (chat && mid) await editCard(chat, mid, f, l, kbFor(f, l, op)); };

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
      return say(chat, tx(l, 'cur_on', { num: t.num }));
    }
    if (act === 'tr') {
      const others = (await operators(s)).filter((o) => o.id !== t.assignee?.id);
      if (!others.length) return answer(tx(l, 'cb_noops'), true);
      await answer(tx(l, 'cb_pick'));
      const rows = others.map((o) => [{ text: `${o.role === 'founder' ? '👑 ' : '👤 '}${o.name}`, callback_data: `sp:to:${tid}:${o.id}`, style: 'primary' }]);
      rows.push([{ text: tx(l, 'b_back'), callback_data: `sp:bk:${tid}` }]);
      return editCard(chat, mid, t, l, { inline_keyboard: rows });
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
      return editCard(chat, mid, t, l, { inline_keyboard: [[{ text: tx(l, 'b_yes'), callback_data: `sp:cy:${tid}`, style: 'danger' }, { text: tx(l, 'b_no'), callback_data: `sp:bk:${tid}` }]] });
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
    await say(u.id, tx(l, r.ok ? (r.existing ? 'have_open' : 'call_ok') : 'too_fast', { num: r.t?.num }), r.ok ? endKb(r.t.id, l) : undefined, r.ok && !r.existing ? callBlocks(l, r.t.num) : undefined);
  }

  /* ===================== API для Mini App (требует проверенный initData) ===================== */
  const ERR = { forbidden: 403, nf: 404, taken: 409, closed: 409, state: 409, same: 409, target: 400, empty: 400, rating: 400, rate: 429, invalid: 400, size: 413 };
  const fail = (r) => J({ ok: false, error: r.error || 'invalid', ...(r.by ? { by: r.by } : {}), ...(r.state ? { state: r.state } : {}) }, ERR[r.error] || 400);

  // тело запроса — сам файл; имя, тип, подпись и id отправки — в заголовках (так же, как в чате заказа)
  async function readUpload(req) {
    if (Number(req.headers.get('content-length')) > MAX_FILE + 2048) return { error: 'size' };
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > MAX_FILE) return { error: 'size' };
    const dec = (h) => { try { return decodeURIComponent(req.headers.get(h) || ''); } catch { return ''; } };
    return {
      buf, name: cleanName(dec('x-file-name')), type: cleanLine(req.headers.get('x-file-type'), 100).toLowerCase() || 'application/octet-stream',
      caption: cleanTxt(dec('x-caption'), 1000), cid: cleanLine(req.headers.get('x-cid'), 40),
    };
  }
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
      const m = sub.match(/^\/tickets\/([a-z0-9]{6,16})(?:\/(take|reply|transfer|close|upload))?$/);
      if (m) {
        const tid = m[1], act = m[2];
        if (!act && M === 'GET') {
          const t = await getT(s, tid); if (!t) return fail({ error: 'nf' });
          const v = await waitVer(s, K.v(tid), url.searchParams.get('v'), num('wait'));
          const fr = (await getT(s, tid)) || t, msgs = await msgsAfter(s, tid, num('after'), true);
          const quick = SCRIPTS.map((x) => ({ title: x['title_' + l] || x.title, text: fillScript(x[clientLang(fr)] || x.ru, fr.client.name, op.name) }));
          return J({ ok: true, v, t: pubStaff(fr, l), msgs: msgs.map((x) => pubMsg(x, true)), quick, me: { id: op.id, name: op.name, role: op.role } });
        }
        if (M !== 'POST') return J({ ok: false, error: 'method' }, 405);
        if (act === 'take') { const r = await take(s, tid, op, { force: body.force === true }); return r.ok ? J({ ok: true, t: pubStaff(r.t, l), noop: !!r.noop }) : fail(r); }
        if (act === 'reply') { const r = await operatorReply(s, tid, op, body.text, cleanLine(body.cid, 40)); return r.ok ? J({ ok: true, msg: r.msg ? pubMsg(r.msg, true) : null, id: r.id, dup: !!r.dup }) : fail(r); }
        if (act === 'upload') {
          const f = await readUpload(req); if (f.error) return fail(f);
          const t0 = await getT(s, tid); if (!t0) return fail({ error: 'nf' });
          if (t0.channel !== 'app') return fail({ error: 'invalid' }); // клиенту бота/сайта файл не доставить — только текст
          const r = await operatorReply(s, tid, op, f.caption, f.cid, f);
          return r.ok ? J({ ok: true, msg: r.msg ? pubMsg(r.msg, true) : null, id: r.id, dup: !!r.dup }) : fail(r);
        }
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
      if (!t0) { // нет открытого обращения: для экрана «Вызвать оператора» отдаём число прошлых обращений (h=1)
        let hist; if (url.searchParams.get('h') === '1') { try { hist = (await clIndex(s, uid)).e.length; } catch (e) { console.error('hist count', e?.message || e); } }
        return J({ ok: true, ticket: null, msgs: [], v: 0, ...(hist !== undefined ? { hist } : {}) });
      }
      const seen = await getJ(s, K.seen(t0.id)); if (!seen || Date.now() - seen > 10000) await putJ(s, K.seen(t0.id), Date.now());
      const v = await waitVer(s, K.v(t0.id), url.searchParams.get('v'), num('wait'));
      const t = (await getJ(s, K.t(t0.id))) || t0, msgs = await msgsAfter(s, t.id, num('after'), false);
      return J({ ok: true, ticket: pubClient(t), msgs: msgs.map((x) => pubMsg(x, false)), v });
    }
    if (sub === '/unread' && M === 'GET') return J({ ok: true, unread: !!(await unreadFor(s, uid)) });

    /* --- «Мои обращения»: история обращений клиента (только его собственные) --- */
    if (sub === '/history' && M === 'GET') {
      const qs = url.searchParams, idx = await clIndex(s, uid), all = [...(idx.e || [])].sort((a, b) => b.at - a.at);
      const f = ['all', 'open', 'closed'].includes(qs.get('f')) ? qs.get('f') : 'all';
      const lim = Math.min(Math.max(num('limit') || 15, 1), 50), before = num('before');
      const q = cleanLine(qs.get('q'), 40).toLowerCase(), qn = q.replace(/^#?\s*t?\s*/, ''), byNum = /^\d{1,8}$/.test(qn), byText = !!q && !byNum;
      let pool = all.filter((x) => f === 'all' || (f === 'open' ? !x.c : !!x.c));
      if (before) pool = pool.filter((x) => x.at < before);
      if (byNum) pool = pool.filter((x) => String(x.n).includes(qn));
      const load = (xs) => Promise.all(xs.map(async (x) => { const t = await getT(s, x.id); return t && Number(t.client?.uid) === uid ? t : null; }));
      let rows, more = false;
      if (byText) { // поиск по тексту: смотрим 120 последних обращений
        const hay = (t) => [titleOf(t), t.last?.text, t.assignee?.name, t.num].join(' ').toLowerCase();
        rows = (await load(pool.slice(0, 120))).filter((t) => t && hay(t).includes(q)).slice(0, lim);
      } else { rows = (await load(pool.slice(0, lim))).filter(Boolean); more = pool.length > lim; }
      const flag = new Map(all.map((x) => [x.id, !!x.c]));
      for (const t of rows) { const closed = t.status === 'closed'; if (flag.get(t.id) !== closed) { flag.set(t.id, closed); clMark(s, uid, t.id, closed); } } // самовосстановление индекса
      const counts = { all: all.length, open: [...flag.values()].filter((c) => !c).length, closed: [...flag.values()].filter(Boolean).length };
      const list = await Promise.all(rows.map(async (t) => pubHist(t, OPEN.has(t.status) && unreadMark(t) > ((await getJ(s, K.read(t.id))) || 0))));
      return J({ ok: true, list, counts, more, next: list.length ? list[list.length - 1].created_at : 0 });
    }
    const mh = sub.match(/^\/history\/([a-z0-9]{6,16})$/);
    if (mh && M === 'GET') {
      const t = await getT(s, mh[1]);
      if (!t || Number(t.client?.uid) !== uid) return fail({ error: 'nf' });
      const { msgs, more } = await msgsPage(s, t.id, Math.min(Math.max(num('limit') || 100, 20), 400));
      return J({ ok: true, ticket: pubHist(t), msgs: msgs.map((x) => pubMsg(x, false)), more });
    }
    if (M !== 'POST') return J({ ok: false, error: 'not_found' }, 404);
    if (sub === '/call') {
      const r = await createTicket(s, { channel: 'app', client, text: body.text });
      return r.ok ? J({ ok: true, ticket: pubClient(r.t), existing: !!r.existing }) : fail(r);
    }
    const t = await cur();
    if (sub === '/read') { // открытый на экране чат подтверждает, что клиент увидел сообщения до метки at
      if (t) { const at = Math.min(Math.max(Number(body.at) || 0, 0), Date.now()), rd = (await getJ(s, K.read(t.id))) || 0; if (at > rd) await putJ(s, K.read(t.id), at); }
      return J({ ok: true });
    }
    if (sub === '/send') {
      if (!t) return fail({ error: 'state', state: 'none' });
      const cid = cleanLine(body.cid, 40), dup = cid ? await getJ(s, K.cid(t.id, cid)) : null;
      if (dup) return J({ ok: true, id: dup.id, dup: true });
      if (!(await hit(s, 'm:' + uid, 500, 20, 60000))) return fail({ error: 'rate' });
      const r = await clientSay(s, t.id, body.text, cid);
      return r.ok ? J({ ok: true, id: r.id }) : fail(r);
    }
    if (sub === '/upload' && M === 'POST') {
      if (!t) return fail({ error: 'state', state: 'none' });
      const f = await readUpload(req); if (f.error) return fail(f);
      const dup = f.cid ? await getJ(s, K.cid(t.id, f.cid)) : null;
      if (dup) return J({ ok: true, id: dup.id, dup: true });
      if (!(await hit(s, 'u:' + uid, 1000, 10, 60000))) return fail({ error: 'rate' });
      const r = await clientSay(s, t.id, f.caption, f.cid, f);
      return r.ok ? J({ ok: true, id: r.id, msg: pubMsg(r.msg, false) }) : fail(r);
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

  /* Есть ли у клиента Mini App непрочитанный ответ оператора (точка на вкладке «Поддержка»).
     null — не клиент (сотрудники и viewer: у них свой баннер), true/false — клиент. Чтение дешёвое: у клиента без диалога это один запрос. */
  async function unreadFor(s, uid) {
    if (!uid || await roleName(s, uid) !== 'client' || (await getTeam(s))[uid]) return null;
    const id = await getJ(s, K.uc(uid)); if (!id) return false;
    const t = await getJ(s, K.t(id)); if (!t || !OPEN.has(t.status)) return false;
    const rd = (await getJ(s, K.read(t.id))) || 0;
    return unreadMark(t) > rd;
  }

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
        for (const op of ops) { const l = await ulang(s, op.id), m = Math.round((now - t.created_at) / 60000); await say(op.id, tx(l, 'sla', { m, num: t.num }), kbFor(t, l, op), [H2(tx(l, 'sla_h')), kv([[tx(l, 'k_ticket'), `#T${t.num}`], [tx(l, 'k_client'), t.client.name || '—'], [tx(l, 'k_wait'), `${m} ${tx(l, 'min')}`]])]); }
        out.sla++;
      } else if (t.status === 'active' && t.awaiting && t.last?.at && now - t.last.at > 10 * 60000 && now - (t.sla_msg || 0) > 30 * 60000) {
        await mutate(s, t.id, (x) => { x.sla_msg = now; return { noRev: true }; });
        for (const op of ops.filter((o) => o.id === t.assignee?.id || o.role === 'founder')) { const l = await ulang(s, op.id), m = Math.round((now - t.last.at) / 60000); await say(op.id, tx(l, 'sla_reply', { m, num: t.num }), kbFor(t, l, op), [H2(tx(l, 'sla_rh')), kv([[tx(l, 'k_ticket'), `#T${t.num}`], [tx(l, 'k_client'), t.client.name || '—'], [tx(l, 'k_wait'), `${m} ${tx(l, 'min')}`]])]); }
        out.remind++;
      }
    }
    return out;
  }

  return { api, site, fileAccess, unreadFor, onBotMessage, onCallback, callFromCallback, cron, operators, opOf, roleName, openTickets, isSupportCb: (d) => typeof d === 'string' && d.startsWith('sp:') };
}
