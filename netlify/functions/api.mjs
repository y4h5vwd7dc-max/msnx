import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';

const { BOT_TOKEN, WEBAPP_URL, WEBHOOK_SECRET } = process.env;
const ADMIN_ID = Number(process.env.ADMIN_ID);
const MAX_FILE = 5 * 1024 * 1024;
const SESSION_TTL = 3 * 86400;
const RENOTIFY_MS = 30 * 60 * 1000;
const STATUSES = ['NEW', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'];
const PRIOR = ['normal', 'high', 'urgent'];
const VIA = ['telegram', 'phone', 'whatsapp'];
const TIMES = ['any', 'morning', 'day', 'evening'];
const VIA_RU = { telegram: 'Telegram', phone: 'звонок', whatsapp: 'WhatsApp' };
const TIME_RU = { any: 'любое время', morning: 'утро 9–12', day: 'день 12–18', evening: 'вечер 18–21' };
const EMOJI = ['👍', '❤️', '🔥', '😂', '👏', '✅'];
const LANGS = ['ru', 'en', 'hy'];
const SAFE = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'audio/mpeg', 'audio/ogg', 'audio/mp4', 'audio/webm', 'application/pdf']);

const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const num = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= 1e9 ? Math.round(n * 100) / 100 : null; };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const store = () => getStore({ name: 'maisonax', consistency: 'strong' });
const getJ = (s, k) => s.get(k, { type: 'json' });
const putJ = (s, k, v, o) => s.set(k, JSON.stringify(v), o);
const sleep = ms => new Promise(r => setTimeout(r, ms));
// «живой» чат: версия диалога меняется при любом событии; запрос ждёт изменения до ~6 секунд (long-polling)
const bump = async (s, key) => { const v = Date.now() * 10 + crypto.randomInt(10); await putJ(s, key, v); return v; };
async function waitVer(s, key, cv, waitSec) {
  let v = await getJ(s, key); const end = Date.now() + Math.min(6500, Math.max(0, waitSec * 1000));
  while (cv && String(v ?? 0) === String(cv) && Date.now() < end) { await sleep(900); v = await getJ(s, key); }
  return v ?? 0;
}
const TZ = Number(process.env.TZ_OFFSET ?? 4); // часовой пояс команды (для поздравлений), по умолчанию UTC+4
const DEFCFG = { sla_min: 30, auto_aband: true, auto_review: true, auto_holiday: true, hol_gift_on: true, ref_reward_pct: 5, ref_welcome_pct: 0, wheel_on: true, wheel_push: true, wheel_days: 7, wheel_valid: 21, pay_bank: 'Т-Банк', pay_phone: '+7 999 007-06-07', pay_holder: 'Давид С.' };
const getCfg = async s => ({ ...DEFCFG, ...((await getJ(s, 'cfg')) || {}) });
const DEFAULT_TPL = [
  { id: 't1', title: 'Принял заявку', text: 'Здравствуйте, {имя}! Принял заявку {номер}, изучаю детали.' },
  { id: 't2', title: 'Уточнить детали', text: '{имя}, уточните, пожалуйста, детали задачи по заказу {номер}.' },
  { id: 't3', title: 'Созвон', text: '{имя}, когда вам удобно созвониться?' },
  { id: 't4', title: 'Готово ✅', text: '{имя}, готово ✅ Посмотрите, пожалуйста, заказ {номер}.' },
];

/* ---------- Тексты бота (клиентские — на 3 языках; служебные для команды — на русском) ---------- */
const I = {
  ru: {
    welcome: 'Добро пожаловать в <b>MAISONAX</b>! 👋\n\nОставляйте заявки и общайтесь с командой прямо в Telegram. Нажмите кнопку ниже:',
    welcome_fix: 'Приложение открывается кнопкой под сообщением 👇 Старая кнопка в клавиатуре заменена.',
    menu_ready: 'Быстрое меню включено 👇', b_open: '🚀 Открыть MAISONAX', b_new: '📝 Новая заявка', b_orders: '📋 Мои заказы', b_help: '❓ Помощь', b_lang: '🌐 Язык', b_chat: '💬 Открыть чат', kb_ph: 'Выберите действие',
    new_prompt: 'Оформите заявку за минуту — опишите задачу, и мы свяжемся с вами 👇', new_btn: '📝 Оставить заявку',
    orders_none: 'У вас пока нет заказов. Оставьте первую заявку 👇', orders_title: '📋 <b>Ваши заказы</b>', orders_all: 'Все заказы',
    help: '<b>MAISONAX</b> — сайты, чат-боты и автоматизация для бизнеса.\n\n📝 <b>Новая заявка</b> — опишите задачу, мы свяжемся с вами\n📋 <b>Мои заказы</b> — статусы и чат с командой\n💬 Переписка идёт в приложении, а сюда приходят уведомления\n\nКоманды: /new · /orders · /lang · /subscribe · /unsubscribe · /help',
    fallback: 'Чтобы написать команде по заказу, откройте чат в приложении 👇',
    order_ok: '✅ Заявка <b>#{id}</b> принята!\nМы свяжемся с вами в ближайшее время. Статус и переписка — в чате заказа 👇',
    st_NEW: '🟡 Заказ <b>#{id}</b> снова в ожидании.', st_IN_PROGRESS: '🔵 Заказ <b>#{id}</b> принят в работу. Мы на связи в чате.',
    st_COMPLETED: '🟢 Заказ <b>#{id}</b> исполнен. Спасибо, что выбрали MAISONAX! Оцените работу в приложении ⭐', st_REJECTED: '🔴 Заказ <b>#{id}</b> отклонён.\n\n<b>Причина:</b> {reason}',
    lbl_NEW: '🟡 В ожидании', lbl_IN_PROGRESS: '🔵 В работе', lbl_COMPLETED: '🟢 Исполнен', lbl_REJECTED: '🔴 Отклонён',
    unread: '💬 У Вас непрочитанное сообщение (Заказ #{id})', lang_prompt: 'Выберите язык / Choose language / Ընտրեք լեզուն', lang_set: 'Язык: Русский 🇷🇺',
    sub_on: 'Вы подписаны на новости и акции. Отписаться: /unsubscribe', sub_off: 'Вы отписались от рассылки. Подписаться снова: /subscribe',
    phone_saved: '✅ Номер сохранён. Вернитесь в приложение.', ref_new: '🎁 По вашей ссылке пришёл новый клиент!', ref_done: '🎉 Ваш друг завершил заказ — вам бонус! Условия уточнит команда.', unsub_hint: '— Отписаться: /unsubscribe',
    ntn_status: 'Заказ #{id}: статус изменён', ntn_msg: 'Непрочитанное сообщение (заказ #{id})', ntn_ref: 'Друг завершил заказ — бонус!',
  },
  en: {
    welcome: 'Welcome to <b>MAISONAX</b>! 👋\n\nSubmit requests and chat with the team right in Telegram. Tap the button below:',
    welcome_fix: 'The app opens with the button under the message 👇 The old keyboard button was replaced.',
    menu_ready: 'Quick menu is on 👇', b_open: '🚀 Open MAISONAX', b_new: '📝 New request', b_orders: '📋 My orders', b_help: '❓ Help', b_lang: '🌐 Language', b_chat: '💬 Open chat', kb_ph: 'Choose an action',
    new_prompt: "Submit a request in a minute — describe the task and we'll get back to you 👇", new_btn: '📝 Submit a request',
    orders_none: 'You have no orders yet. Submit your first request 👇', orders_title: '📋 <b>Your orders</b>', orders_all: 'All orders',
    help: '<b>MAISONAX</b> — websites, chatbots and business automation.\n\n📝 <b>New request</b> — describe the task, we will contact you\n📋 <b>My orders</b> — statuses and chat with the team\n💬 Messages live in the app, notifications arrive here\n\nCommands: /new · /orders · /lang · /subscribe · /unsubscribe · /help',
    fallback: 'To message the team about an order, open the chat in the app 👇',
    order_ok: "✅ Request <b>#{id}</b> received!\nWe'll contact you soon. Status and messages are in the order chat 👇",
    st_NEW: '🟡 Order <b>#{id}</b> is pending again.', st_IN_PROGRESS: "🔵 Order <b>#{id}</b> is now in progress. We're in touch in the chat.",
    st_COMPLETED: '🟢 Order <b>#{id}</b> is completed. Thank you for choosing MAISONAX! Please rate our work in the app ⭐', st_REJECTED: '🔴 Order <b>#{id}</b> was declined.\n\n<b>Reason:</b> {reason}',
    lbl_NEW: '🟡 Pending', lbl_IN_PROGRESS: '🔵 In progress', lbl_COMPLETED: '🟢 Completed', lbl_REJECTED: '🔴 Declined',
    unread: '💬 You have an unread message (Order #{id})', lang_prompt: 'Выберите язык / Choose language / Ընտրեք լեզուն', lang_set: 'Language: English 🇬🇧',
    sub_on: 'You are subscribed to news and offers. Unsubscribe: /unsubscribe', sub_off: 'You have unsubscribed. Subscribe again: /subscribe',
    phone_saved: '✅ Number saved. Return to the app.', ref_new: '🎁 A new client joined via your link!', ref_done: '🎉 Your friend completed an order — you get a bonus! The team will share the terms.', unsub_hint: '— Unsubscribe: /unsubscribe',
    ntn_status: 'Order #{id}: status changed', ntn_msg: 'Unread message (order #{id})', ntn_ref: 'A friend completed an order — bonus!',
  },
  hy: {
    welcome: 'Բարի գալուստ <b>MAISONAX</b>։ 👋\n\nԹողեք հայտեր և շփվեք թիմի հետ անմիջապես Telegram-ում։ Սեղմեք ներքևի կոճակը՝',
    welcome_fix: 'Հավելվածը բացվում է հաղորդագրության տակի կոճակով 👇 Հին կոճակը փոխարինված է։',
    menu_ready: 'Արագ ընտրացանկը միացված է 👇', b_open: '🚀 Բացել MAISONAX', b_new: '📝 Նոր հայտ', b_orders: '📋 Իմ պատվերները', b_help: '❓ Օգնություն', b_lang: '🌐 Լեզու', b_chat: '💬 Բացել չաթը', kb_ph: 'Ընտրեք գործողություն',
    new_prompt: 'Թողեք հայտ րոպեի ընթացքում՝ նկարագրեք խնդիրը, և մենք կկապվենք ձեզ հետ 👇', new_btn: '📝 Թողնել հայտ',
    orders_none: 'Դուք դեռ պատվերներ չունեք։ Թողեք առաջին հայտը 👇', orders_title: '📋 <b>Ձեր պատվերները</b>', orders_all: 'Բոլոր պատվերները',
    help: '<b>MAISONAX</b> — կայքեր, չաթ-բոտեր և բիզնեսի ավտոմատացում։\n\n📝 <b>Նոր հայտ</b> — նկարագրեք խնդիրը, մենք կկապվենք\n📋 <b>Իմ պատվերները</b> — կարգավիճակներ և չաթ թիմի հետ\n💬 Նամակագրությունը հավելվածում է, այստեղ գալիս են ծանուցումները\n\nԿոմանդներ՝ /new · /orders · /lang · /subscribe · /unsubscribe · /help',
    fallback: 'Պատվերի վերաբերյալ թիմին գրելու համար բացեք չաթը հավելվածում 👇',
    order_ok: '✅ Հայտ <b>#{id}</b>-ը ընդունված է։\nՇուտով կկապվենք ձեզ հետ։ Կարգավիճակը և նամակագրությունը պատվերի չաթում են 👇',
    st_NEW: '🟡 Պատվեր <b>#{id}</b>-ը կրկին սպասման մեջ է։', st_IN_PROGRESS: '🔵 Պատվեր <b>#{id}</b>-ը ընդունված է աշխատանքի։ Մենք կապի մեջ ենք չաթում։',
    st_COMPLETED: '🟢 Պատվեր <b>#{id}</b>-ը կատարված է։ Շնորհակալություն MAISONAX-ին ընտրելու համար։ Գնահատեք աշխատանքը հավելվածում ⭐', st_REJECTED: '🔴 Պատվեր <b>#{id}</b>-ը մերժվել է։\n\n<b>Պատճառ՝</b> {reason}',
    lbl_NEW: '🟡 Սպասման մեջ', lbl_IN_PROGRESS: '🔵 Ընթացքի մեջ', lbl_COMPLETED: '🟢 Կատարված', lbl_REJECTED: '🔴 Մերժված',
    unread: '💬 Դուք ունեք չկարդացված հաղորդագրություն (Պատվեր #{id})', lang_prompt: 'Выберите язык / Choose language / Ընտրեք լեզուն', lang_set: 'Լեզուն՝ Հայերեն 🇦🇲',
    sub_on: 'Դուք բաժանորդագրվել եք նորություններին և ակցիաներին։ Ապաբաժանորդագրվելու համար՝ /unsubscribe', sub_off: 'Դուք ապաբաժանորդագրվել եք։ Կրկին բաժանորդագրվելու համար՝ /subscribe',
    phone_saved: '✅ Համարը պահպանված է։ Վերադարձեք հավելված։', ref_new: '🎁 Ձեր հղումով նոր հաճախորդ եկավ։', ref_done: '🎉 Ձեր ընկերը ավարտեց պատվերը՝ ձեզ բոնուս է հասնում։ Պայմանները կճշտի թիմը։', unsub_hint: '— Ապաբաժանորդագրվել՝ /unsubscribe',
    ntn_status: 'Պատվեր #{id}. կարգավիճակը փոխվեց', ntn_msg: 'Չկարդացված հաղորդագրություն (պատվեր #{id})', ntn_ref: 'Ընկերը ավարտեց պատվերը՝ բոնուս։',
  },
};
const I2 = {
  ru: { ntn_wheel: '🎡 Бонусное вращение колеса удачи — крутите!', wheel_btn: '🎡 Крутить колесо', wheel_ready: '🎡 Ваше бесплатное вращение колеса удачи готово! Крутите — приз выпадает каждый раз.', wheel_exp: '⏳ Ваш приз <b>{prize}</b> ({code}) сгорает через {days}. Успейте применить его в заявке!', pay_req: '✅ <b>Заказ #{id} завершён</b>\n\n💳 К оплате: <b>{sum}</b>\n🏦 Перевод на {bank}\n📱 <code>{phone}</code> ({holder}){note}', pay_upd: '✏️ <b>Оплата по заказу #{id} обновлена</b>\n\n💳 К оплате: <b>{sum}</b>\n🏦 Перевод на {bank}\n📱 <code>{phone}</code> ({holder}){note}', pay_ok: '💚 <b>Оплата по заказу #{id} получена</b>\nСпасибо, что выбрали MAISONAX!', ntn_pay: 'Заказ #{id}: к оплате {sum}', ntn_paid: 'Заказ #{id}: оплата получена', ref_reward: '🎉 Ваш друг завершил заказ! Ваш промокод <b>{code}</b> — скидка {pct}% на следующий заказ.', welcome_promo: '🎁 Для вас промокод <b>{code}</b>: скидка {pct}% на первый заказ. Введите его в форме заявки.', aband: '👋 Вы начали оформлять заявку. Завершите — мы ответим быстро!', review_ask: '⭐ Как вам работа по заказу <b>#{id}</b>? Оставьте короткий отзыв — это займёт полминуты.', hol_ny: '🎄 С Новым годом! Команда MAISONAX желает вам ярких проектов и больших успехов. ✨', hol_w: '🌷 С 8 Марта! Команда MAISONAX поздравляет вас и желает вдохновения и тепла.', hol_xm: '✨ С Рождеством!' },
  en: { ntn_wheel: '🎡 A bonus spin of the Wheel of Fortune — go spin!', wheel_btn: '🎡 Spin the wheel', wheel_ready: '🎡 Your free Wheel of Fortune spin is ready! Spin — you win a prize every time.', wheel_exp: '⏳ Your prize <b>{prize}</b> ({code}) expires in {days}. Use it in your request before it is gone!', pay_req: '✅ <b>Order #{id} is completed</b>\n\n💳 Amount due: <b>{sum}</b>\n🏦 Transfer to {bank}\n📱 <code>{phone}</code> ({holder}){note}', pay_upd: '✏️ <b>Payment details for order #{id} were updated</b>\n\n💳 Amount due: <b>{sum}</b>\n🏦 Transfer to {bank}\n📱 <code>{phone}</code> ({holder}){note}', pay_ok: '💚 <b>Payment for order #{id} received</b>\nThank you for choosing MAISONAX!', ntn_pay: 'Order #{id}: {sum} due', ntn_paid: 'Order #{id}: payment received', ref_reward: '🎉 Your friend completed an order! Your promo code <b>{code}</b> gives {pct}% off your next order.', welcome_promo: '🎁 Promo code <b>{code}</b> for you: {pct}% off your first order. Enter it in the request form.', aband: "👋 You started a request. Finish it — we'll reply fast!", review_ask: '⭐ How was your order <b>#{id}</b>? Leave a short review — it takes half a minute.', hol_ny: '🎄 Happy New Year! The MAISONAX team wishes you bright projects and great success. ✨', hol_w: "🌷 Happy Women's Day! The MAISONAX team wishes you inspiration and warmth.", hol_xm: '✨ Merry Christmas!' },
  hy: { ntn_wheel: '🎡 Բախտի անիվի բոնուսային պտույտ՝ պտտեք։', wheel_btn: '🎡 Պտտել անիվը', wheel_ready: '🎡 Բախտի անիվի ձեր անվճար պտույտը պատրաստ է։ Պտտեք՝ մրցանակը երաշխավորված է։', wheel_exp: '⏳ Ձեր <b>{prize}</b> մրցանակը ({code}) կվերանա {days} հետո։ Օգտագործեք այն հայտում։', pay_req: '✅ <b>Պատվեր #{id}-ը ավարտված է</b>\n\n💳 Վճարման ենթակա գումար՝ <b>{sum}</b>\n🏦 Փոխանցում {bank}\n📱 <code>{phone}</code> ({holder}){note}', pay_upd: '✏️ <b>Պատվեր #{id}-ի վճարման տվյալները թարմացվել են</b>\n\n💳 Վճարման ենթակա գումար՝ <b>{sum}</b>\n🏦 Փոխանցում {bank}\n📱 <code>{phone}</code> ({holder}){note}', pay_ok: '💚 <b>Պատվեր #{id}-ի վճարումը ստացված է</b>\nՇնորհակալություն MAISONAX-ին ընտրելու համար։', ntn_pay: 'Պատվեր #{id}. վճարման ենթակա՝ {sum}', ntn_paid: 'Պատվեր #{id}. վճարումը ստացված է', ref_reward: '🎉 Ձեր ընկերը ավարտեց պատվերը։ Ձեր պրոմոկոդը՝ <b>{code}</b>, {pct}% զեղչ հաջորդ պատվերի համար։', welcome_promo: '🎁 Ձեզ համար պրոմոկոդ՝ <b>{code}</b>, {pct}% զեղչ առաջին պատվերի համար։ Մուտքագրեք այն հայտի ձևում։', aband: '👋 Դուք սկսել եք հայտ լրացնել։ Ավարտեք՝ մենք արագ կպատասխանենք։', review_ask: '⭐ Ինչպե՞ս էր աշխատանքը <b>#{id}</b> պատվերով։ Թողեք կարճ կարծիք՝ կտևի կես րոպե։', hol_ny: '🎄 Շնորհավոր Նոր տարի։ MAISONAX թիմը ձեզ մաղթում է վառ նախագծեր և մեծ հաջողություններ։ ✨', hol_w: '🌷 Շնորհավոր Մարտի 8-ը։ MAISONAX թիմը ձեզ մաղթում է ոգեշնչում և ջերմություն։', hol_xm: '✨ Շնորհավոր Սուրբ Ծնունդ և Աստվածահայտնություն։ MAISONAX թիմը ձեզ մաղթում է խաղաղություն և ջերմություն։' },
};
for (const l of ['ru', 'en', 'hy']) Object.assign(I[l], I2[l]);
const tr = (l, k, v = {}) => (I[l]?.[k] ?? I.ru[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const guessLang = c => c === 'hy' ? 'hy' : (!c || ['ru', 'uk', 'be', 'kk'].includes(c)) ? 'ru' : 'en';
const ACT = {}; // текст кнопки клавиатуры (любой язык) -> действие
for (const l of LANGS) for (const a of ['new', 'orders', 'help', 'lang']) ACT[I[l]['b_' + a]] = a;

/* ---------- Telegram ---------- */
const tg = (method, body) =>
  fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(r => r.json()).catch(e => ({ ok: false, error: e.message }));
const send = (chat_id, text, reply_markup) => !chat_id ? Promise.resolve({ ok: false }) : tg('sendMessage', { chat_id, text, parse_mode: 'HTML', reply_markup, link_preview_options: { is_disabled: true } });
// web_app через inline-кнопку или кнопку меню передаёт initData (кнопка обычной клавиатуры — нет)
const appBtn = (text, hash = '', style = 'primary') => ({ text, web_app: { url: WEBAPP_URL + (hash ? '/#' + hash : '') }, style });
const chatBtn = (id, l = 'ru') => appBtn(tr(l, 'b_chat'), `order=${id}`);
const chatKb = (id, l = 'ru') => ({ inline_keyboard: [[chatBtn(id, l)]] });
const adminKb = o => ({ inline_keyboard: [
  [{ text: 'В работу', callback_data: `st:${o.id}:IN_PROGRESS`, style: 'primary' }, { text: 'Завершить', callback_data: `st:${o.id}:COMPLETED`, style: 'success' }],
  [{ text: 'Отклонить', callback_data: `st:${o.id}:REJECTED`, style: 'danger' }, chatBtn(o.id)],
  ...(o.username || o.user_id ? [[{ text: '✈️ Профиль клиента', url: o.username ? `https://t.me/${o.username}` : `tg://user?id=${o.user_id}` }]] : []),
] });
const clientMenu = l => ({ keyboard: [[{ text: tr(l, 'b_new') }, { text: tr(l, 'b_orders') }], [{ text: tr(l, 'b_lang') }, { text: tr(l, 'b_help') }]], resize_keyboard: true, is_persistent: true, input_field_placeholder: tr(l, 'kb_ph') });
const staffMenu = { keyboard: [[{ text: '📋 Все заказы' }, { text: '📊 Статистика' }], [{ text: '❓ Помощь' }]], resize_keyboard: true, is_persistent: true, input_field_placeholder: 'Выберите действие' };

/* ---------- Авторизация ---------- */
function verifyInitData(raw) {
  if (!raw) return null;
  const p = new URLSearchParams(raw);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const check = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(check).digest('hex');
  if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date')) > SESSION_TTL) return null;
  try { return JSON.parse(p.get('user')); } catch { return null; }
}

/* ---------- Команда, роли ---------- */
let teamCache = { at: 0, v: {} };
async function getTeam(s) { if (Date.now() - teamCache.at < 8000) return teamCache.v; const v = (await getJ(s, 'team')) || {}; teamCache = { at: Date.now(), v }; return v; }
async function saveTeam(s, v) { await putJ(s, 'team', v); teamCache = { at: Date.now(), v }; }
const roleOf = (uid, team) => uid === ADMIN_ID ? 'owner' : (team[uid]?.role || null);
const writers = team => [ADMIN_ID, ...Object.keys(team).filter(i => team[i].role === 'manager').map(Number)];

/* ---------- Пользователи, уведомления, аудит, статистика ---------- */
const getUser = (s, id) => getJ(s, `usr:${id}`);
async function touchUser(s, tu, patch = {}) {
  let u = await getUser(s, tu.id), ch = false, isNew = false;
  if (!u) { u = { id: tu.id, first_seen: Date.now(), sub: false }; ch = isNew = true; }
  const nm = [tu.first_name, tu.last_name].filter(Boolean).join(' ');
  if (u.name !== nm) { u.name = nm; ch = true; }
  if (u.username !== (tu.username || null)) { u.username = tu.username || null; ch = true; }
  if (!u.lang) { u.lang = guessLang(tu.language_code); ch = true; }
  for (const [k, v] of Object.entries(patch)) if (u[k] !== v) { u[k] = v; ch = true; }
  if (!u.last_seen || Date.now() - u.last_seen > 3600000) { u.last_seen = Date.now(); ch = true; }
  if (ch) await putJ(s, `usr:${tu.id}`, u);
  return [u, isNew];
}
async function applyParam(s, u, param) {
  param = clip(param, 64);
  if (!param) return u;
  if (param.startsWith('ref_')) {
    const rid = Number(param.slice(4));
    if (rid && rid !== u.id && !u.ref && await getUser(s, rid)) {
      u.ref = rid; await putJ(s, `usr:${u.id}`, u);
      const rs = (await getJ(s, `refstat:${rid}`)) || { invited: 0, completed: 0 };
      rs.invited++; await putJ(s, `refstat:${rid}`, rs);
      const rl = (await getUser(s, rid))?.lang;
      await send(rid, tr(rl, 'ref_new'));
      await pushNt(s, rid, { type: 'ref', text: tr(rl, 'ref_new').replace(/^🎁 /, '') });
      const cfg = await getCfg(s);
      if (cfg.ref_welcome_pct > 0) { const code = await mkPromo(s, { percent: cfg.ref_welcome_pct, title: 'welcome', owner_uid: u.id, kind: 'ref_welcome' }); await send(u.id, tr(u.lang, 'welcome_promo', { code, pct: cfg.ref_welcome_pct })); }
    }
  } else if (param.startsWith('src_') && !u.src) {
    u.src = param.slice(4).replace(/[^\w-]/g, '').slice(0, 30) || null; await putJ(s, `usr:${u.id}`, u);
  }
  return u;
}
const CODECH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rndCode = (p = 'MX') => p + Array.from({ length: 6 }, () => CODECH[crypto.randomInt(CODECH.length)]).join('');
async function mkPromo(s, p) {
  let code = String(p.code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20) || rndCode(String(p.kind || '').startsWith('ref') ? 'R' : 'MX');
  if (await getJ(s, `promo:${code}`)) code = rndCode();
  const pr = { code, percent: p.percent, title: p.title || '', kind: p.kind || 'public', perk: p.perk || null, owner_uid: p.owner_uid || null, expires_at: p.expires_at || null, max_uses: p.max_uses || null, uses: 0, active: true, banner: !!p.banner, mode: p.mode || 'multi', per_user: !!p.per_user, used_by: [], created_at: Date.now() };
  await putJ(s, `promo:${code}`, pr);
  const idx = pr.owner_uid ? `pmy:${pr.owner_uid}` : 'pubidx', a = (await getJ(s, idx)) || []; a.push(code); await putJ(s, idx, a.slice(idx === 'pubidx' ? -500 : -100));
  return code;
}
const promoState = (pr, uid) => !pr || !pr.active ? 'invalid' : (pr.expires_at && pr.expires_at < Date.now()) ? 'expired' : (pr.max_uses && pr.uses >= pr.max_uses) ? 'used_up' : (pr.owner_uid && pr.owner_uid !== uid) ? 'invalid' : (pr.per_user && (pr.used_by || []).includes(uid)) ? 'used_by_you' : 'ok';
// Атомарное изменение счётчика использований (защита от гонки: два клиента не займут один разовый код)

/* ---------- Праздничные подарки: личный промокод на время праздника ---------- */
const HGIFT = { blackfriday: [15, 'BF'], newyear: [12, 'NY'], christmas: [10, 'XM'], valentine: [10, 'VD'], womens: [10, 'W8'], easter: [8, 'ES'], halloween: [8, 'HW'] };
const easterW = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), v = h + l - 7 * m + 114; return [Math.floor(v / 31), (v % 31) + 1, 0]; };
const easterO = y => { const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, v = d + e + 114; return [Math.floor(v / 31), (v % 31) + 1, 13]; };
// окна совпадают с сезонными темами в index.html (pick): ЧП −4…+3 дня, Рождество, Новый год, 14 фев, 8 марта, Пасха, Хэллоуин
function holNow(now, lang) {
  const y = new Date(now + TZ * 3600000).getUTCFullYear(), day = 864e5, D = (yy, m, d) => Date.UTC(yy, m - 1, d) - TZ * 3600000;
  const n1 = new Date(Date.UTC(y, 10, 1)).getUTCDay(), B = D(y, 11, 1 + ((4 - n1 + 7) % 7) + 22);
  const [em, ed, ex] = (lang === 'ru' ? easterO : easterW)(y), E = D(y, em, ed + ex);
  const c = [['blackfriday', B - 4 * day, B + 4 * day], ['christmas', D(y, 12, 24), D(y, 12, 27)], ['christmas', D(y, 1, 5), D(y, 1, 8)], ['newyear', D(y - 1, 12, 15), D(y, 1, 5)], ['newyear', D(y, 12, 15), D(y + 1, 1, 5)],
    ['valentine', D(y, 2, 10), D(y, 2, 15)], ['womens', D(y, 3, 4), D(y, 3, 9)], ['easter', E - 6 * day, E + 2 * day], ['halloween', D(y, 10, 24), D(y, 11, 1)]];
  const h = c.find(([, a, b]) => now >= a && now < b); return h ? { id: h[0], from: h[1], to: h[2] } : null;
}
async function holGift(s, uid, lang, cfg, claim) {
  const cu = cfg.hol_gift_on ? (((await getJ(s, 'hgx')) || []).find(x => x.on && Date.now() >= x.from && Date.now() < x.to)) : null; // акция, добавленная владельцем вручную, важнее календаря
  const h = cu ? { id: 'x' + cu.id, from: cu.from, to: cu.to } : cfg.hol_gift_on ? holNow(Date.now(), lang) : null; if (!h) return { on: false };
  const [pct, pre] = cu ? [cu.pct, 'GF'] : HGIFT[h.id], key = `holg:${h.id}:${new Date(h.from + TZ * 3600000).getUTCFullYear()}:${uid}`;
  let g = await getJ(s, key);
  if (!g && claim) {
    const code = await mkPromo(s, { code: `${pre}${String(new Date(h.from).getUTCFullYear()).slice(2)}-${Array.from({ length: 5 }, () => CODECH[crypto.randomInt(CODECH.length)]).join('')}`, percent: pct, title: cu ? cu.name : 'holiday:' + h.id, owner_uid: uid, kind: 'holiday', expires_at: h.to, max_uses: 1, mode: 'single' });
    g = { code, at: Date.now() }; await putJ(s, key, g);
  }
  const pr = g ? await getJ(s, `promo:${g.code}`) : null;
  return { on: true, id: h.id, pct, ...(cu ? { custom: true, name: cu.name } : {}), from: h.from, until: h.to, code: g?.code || null, state: pr ? promoState(pr, uid) : null };
}

async function claimPromo(s, code, uid) {
  const key = `promo:${code}`;
  for (let i = 0; i < 6; i++) {
    const r = await s.getWithMetadata(key, { type: 'json' }), pr = r?.data, st = promoState(pr, uid);
    if (st !== 'ok') return { ok: false, reason: st };
    pr.uses = (pr.uses || 0) + 1;
    if (pr.owner_uid) pr.active = false;
    if (pr.per_user) (pr.used_by ||= []).push(uid);
    const w = await s.set(key, JSON.stringify(pr), r.etag ? { onlyIfMatch: r.etag } : undefined);
    if (w?.modified !== false) return { ok: true, pr };
  }
  return { ok: false, reason: 'busy' };
}
// delta -1: вернуть код (заказ отклонён / не создан), +1: занять снова (заказ вернули в работу)
async function adjustPromo(s, code, uid, delta) {
  const key = `promo:${code}`;
  for (let i = 0; i < 6; i++) {
    const r = await s.getWithMetadata(key, { type: 'json' }), pr = r?.data;
    if (!pr) return;
    pr.uses = Math.max(0, (pr.uses || 0) + delta);
    if (pr.owner_uid) pr.active = delta < 0;
    if (pr.per_user) {
      pr.used_by ||= [];
      if (delta < 0) { const k = pr.used_by.indexOf(uid); if (k >= 0) pr.used_by.splice(k, 1); }
      else pr.used_by.push(uid);
    }
    const w = await s.set(key, JSON.stringify(pr), r.etag ? { onlyIfMatch: r.etag } : undefined);
    if (w?.modified !== false) return;
  }
}
async function roster(s) {
  const team = await getTeam(s);
  return [{ id: ADMIN_ID, name: (await getUser(s, ADMIN_ID))?.name || 'Владелец', role: 'owner' }, ...Object.entries(team).map(([id, v]) => ({ id: Number(id), name: v.name, role: v.role }))];
}
async function notifyMentions(s, actor, text, markup, where) { // @Имя в чате команды или во внутренней заметке
  const names = [...String(text).matchAll(/@([\p{L}\p{N}_-]+)/gu)].map(m => m[1].toLowerCase()); if (!names.length) return;
  const ids = new Set(); for (const m of await roster(s)) if (names.includes(String(m.name).split(/\s+/)[0].toLowerCase())) ids.add(m.id);
  for (const uid of ids) if (uid !== actor.uid) { await send(uid, `🔔 <b>${esc(actor.name)}</b> упомянул(а) вас ${esc(where)}:\n${esc(String(text).slice(0, 200))}`, markup); await pushNt(s, uid, { type: 'mention', text: `${actor.name} упомянул(а) вас ${where}` }); }
}
async function pushNt(s, uid, n) {
  if (!uid) return; // заявка с сайта: у клиента нет Telegram-аккаунта
  const k = `nt:${uid}`, a = (await getJ(s, k)) || [];
  a.unshift({ id: crypto.randomBytes(4).toString('hex'), at: Date.now(), read: false, ...n });
  await putJ(s, k, a.slice(0, 40));
}
async function audit(s, actor, action, order, detail = '') {
  await putJ(s, `audit:${String(Date.now()).padStart(15, '0')}${crypto.randomInt(100)}`, { at: Date.now(), uid: actor.uid, name: actor.name, action, order: order || null, detail: String(detail).slice(0, 200) });
}
async function track(s, uid, ev) {
  const k = `stat:${new Date().toISOString().slice(0, 10)}`, st = (await getJ(s, k)) || { open: [], form: [], submit: [] }, a = st[ev];
  if (a && !a.includes(uid) && a.length < 3000) { a.push(uid); await putJ(s, k, st); }
}
let botNameCache = process.env.BOT_USERNAME || '';
async function botName(s) {
  if (botNameCache) return botNameCache;
  botNameCache = (await getJ(s, 'botname')) || '';
  if (!botNameCache) { const r = await tg('getMe', {}); botNameCache = r.result?.username || ''; if (botNameCache) await putJ(s, 'botname', botNameCache); }
  return botNameCache;
}

/* ---------- Заказы ---------- */
const getOrder = (s, id) => getJ(s, `order:${id}`);
const HIDE = ['note', 'notif', 'priority', 'tags', 'budget', 'paid', 'deadline', 'source', 'ref_by', 'first_reply_at', 'unread_admin', 'ref_credited', 'tasks', 'time_log', 'time_total', 'sla_alert', 'sla_msg', 'review_asked', 'promo_released', 'log', 'wheel_granted'];
const pub = (o, staff) => { // служебные поля — только команде
  if (staff || !o) return o;
  const r = { ...o }; HIDE.forEach(k => delete r[k]);
  if (r.assignee) r.assignee = { name: r.assignee.name };
  if (r.pinned?.internal) delete r.pinned;
  if (r.history) r.history = r.history.map(({ by, ...h }) => h); // кто менял статус — только команде
  if (r.pay) r.pay = { ...paySnap(r.pay), requested_at: r.pay.requested_at, msg_id: r.pay.msg_id };
  return r;
};
const paySnap = p => ({ amount: p.amount, ...(p.base_amount ? { base_amount: p.base_amount, discount_pct: p.discount_pct, promo_code: p.promo_code || '' } : {}), bank: p.bank, phone: p.phone, holder: p.holder, note: p.note || '', status: p.status, paid_at: p.paid_at || null });
const discTxt = p => p.base_amount ? ` (${fmtSum(p.base_amount)} − ${p.discount_pct}%${p.promo_code ? ', ' + p.promo_code : ''})` : '';
const fmtSum = n => { const [i, f] = (Math.round(Number(n) * 100) / 100).toFixed(2).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + (f === '00' ? '' : ',' + f) + '\u00A0₽'; };
const payText = p => `Ваш заказ завершён. Сумма к оплате: ${fmtSum(p.amount)}${discTxt(p)}. Перевод на ${p.bank}, номер телефона ${p.phone} (${p.holder})${p.note ? '. ' + p.note : ''}`;
const payVars = (o, p) => ({ id: o.id, sum: fmtSum(p.amount) + esc(discTxt(p)), sum0: fmtSum(p.amount), bank: esc(p.bank), phone: esc(p.phone), holder: esc(p.holder), note: p.note ? '\n\n💬 ' + esc(p.note) : '' });
async function putSysMsg(s, o, sys, text, extra = {}) { // системное сообщение в чате (не от собеседника)
  const id = Date.now() * 10 + crypto.randomInt(10), msg = { id, order_id: o.id, sender_type: 'SYSTEM', sender_name: 'MAISONAX', sys, text, created_at: Date.now(), ...extra };
  await putJ(s, mkey(o.id, id), msg); return msg;
}
async function updPayMsg(s, o, patch) { // карточку оплаты можно менять «на месте»: клиент увидит обновление без перезагрузки
  if (!o.pay?.msg_id) return;
  const key = mkey(o.id, o.pay.msg_id), m = await getJ(s, key); if (!m) return;
  Object.assign(m, patch); await putJ(s, key, m);
  const mk = `mod:${o.id}`, mods = (await getJ(s, mk)) || [];
  mods.push({ id: m.id, at: Date.now(), pay: m.pay, edited_at: m.edited_at || null }); await putJ(s, mk, mods.slice(-40));
}
async function notifyPay(s, o, key, extra = {}) { // Telegram + колокольчик клиенту
  const l = (await getUser(s, o.user_id))?.lang || 'ru', v = o.pay ? payVars(o, o.pay) : { id: o.id };
  await send(o.user_id, tr(l, key, v), chatKb(o.id, l));
  await pushNt(s, o.user_id, { type: 'pay', order: o.id, text: tr(l, key === 'pay_ok' ? 'ntn_paid' : 'ntn_pay', { id: o.id, sum: v.sum0 || '' }), ...extra });
}
async function patchOrder(s, id, fn) { const o = await getOrder(s, id); if (!o) return null; fn(o); await putJ(s, `order:${id}`, o); return o; }
async function listOrders(s) {
  const { blobs } = await s.list({ prefix: 'order:' });
  return (await Promise.all(blobs.map(b => getJ(s, b.key)))).filter(Boolean).sort((a, b) => b.id - a.id);
}
async function createOrder(s, data) {
  let seq = (await getJ(s, 'seq')) ?? 1000;
  for (;;) {
    seq++;
    if (await s.get(`order:${seq}`)) continue;
    const o = { ...data, id: seq, history: [{ s: 'NEW', at: data.created_at }] };
    const r = await s.set(`order:${seq}`, JSON.stringify(o), { onlyIfNew: true });
    if (r?.modified === false) continue;
    await putJ(s, 'seq', seq);
    return o;
  }
}
const logEv = (x, e) => { (x.log ||= []).push({ at: Date.now(), ...e }); if (x.log.length > 40) x.log.splice(0, x.log.length - 40); };
async function setStatus(s, id, status, reason = '', actor = null, quiet = false) {
  let changed = false;
  const o = await patchOrder(s, id, x => {
    changed = x.status !== status || (status === 'REJECTED' && x.reject_reason !== reason);
    if (changed) (x.history ||= []).push({ s: status, at: Date.now(), ...(actor?.name ? { by: actor.name } : {}), ...(status === 'REJECTED' ? { r: reason } : {}) });
    x.status = status;
    if (status === 'REJECTED') { x.reject_reason = reason; x.rejected_at = Date.now(); } else { delete x.reject_reason; delete x.rejected_at; }
  });
  if (!o || !changed) return o;
  if (!quiet) {
    const l = (await getUser(s, o.user_id))?.lang || 'ru';
    await send(o.user_id, tr(l, 'st_' + status, { id: o.id, reason: esc(o.reject_reason || '') }), chatKb(o.id, l));
    await pushNt(s, o.user_id, { type: 'status', order: o.id, text: tr(l, 'ntn_status', { id: o.id }) + ' — ' + tr(l, 'lbl_' + status).slice(3) });
  }
  if (actor) await audit(s, actor, 'status', o.id, status + (reason ? ': ' + reason : ''));
  if (status === 'COMPLETED' && o.ref_by && !o.ref_credited) {
    await patchOrder(s, o.id, x => { x.ref_credited = true; });
    const rs = (await getJ(s, `refstat:${o.ref_by}`)) || { invited: 0, completed: 0 };
    rs.completed++; await putJ(s, `refstat:${o.ref_by}`, rs);
    const rl = (await getUser(s, o.ref_by))?.lang;
    const cfg = await getCfg(s);
    if (cfg.ref_reward_pct > 0) { const code = await mkPromo(s, { percent: cfg.ref_reward_pct, title: 'ref', owner_uid: o.ref_by, kind: 'ref_reward' }); await send(o.ref_by, tr(rl, 'ref_reward', { code, pct: cfg.ref_reward_pct })); }
    else await send(o.ref_by, tr(rl, 'ref_done'));
    await pushNt(s, o.ref_by, { type: 'ref', text: tr(rl, 'ntn_ref') });
    if (cfg.wheel_on) { await grantSpin(s, o.ref_by, 1).catch(() => {}); await pushNt(s, o.ref_by, { type: 'wheel', text: tr(rl, 'ntn_wheel') }); }
  }
  if (status === 'COMPLETED' && !o.wheel_granted) { // за завершённый заказ — бонусное вращение колеса
    await patchOrder(s, o.id, x => { x.wheel_granted = true; });
    const cf = await getCfg(s);
    if (cf.wheel_on) { await grantSpin(s, o.user_id, 1).catch(() => {}); await pushNt(s, o.user_id, { type: 'wheel', text: tr((await getUser(s, o.user_id))?.lang, 'ntn_wheel') }); }
  }
  if (o.promo) { // отклонённый заказ возвращает промокод; если его вернули в работу — код снова занят
    if (status === 'REJECTED' && !o.promo_released) { await patchOrder(s, o.id, x => { x.promo_released = true; }); await adjustPromo(s, o.promo.code, o.user_id, -1); }
    else if (status !== 'REJECTED' && o.promo_released) { await patchOrder(s, o.id, x => { x.promo_released = false; }); await adjustPromo(s, o.promo.code, o.user_id, +1); }
  }
  await bump(s, `ver:${o.id}`);
  return o;
}

// Каждое сообщение — отдельный ключ. Текст переписки в Telegram НЕ дублируется — только уведомление.
const mkey = (oid, id) => `msg:${oid}:${String(id).padStart(16, '0')}`;
async function staffTargets(s, o) { const team = await getTeam(s); return o?.assignee?.id ? [o.assignee.id] : writers(team); }
async function addMsg(s, o, actor, text, { file, internal, reply, silent } = {}) {
  const staff = actor.staff, side = staff ? 'admin' : 'client', other = staff ? 'client' : 'admin', flag = 'unread_' + other;
  const id = Date.now() * 10 + crypto.randomInt(10);
  const msg = { id, order_id: o.id, sender_type: staff ? 'ADMIN' : 'CLIENT', sender_name: actor.name, text, created_at: Date.now() };
  if (staff) msg.sender_id = actor.uid;
  if (file) msg.file = file; if (internal) msg.internal = true; if (reply) msg.reply = reply;
  await putJ(s, mkey(o.id, id), msg);
  let notify = false;
  const fresh = await patchOrder(s, o.id, x => {
    const now = Date.now(); x['read_' + side + '_at'] = now;
    if (internal) return;
    x.notif ||= {};
    notify = !silent && (!x[flag] || now - (x.notif[other] || 0) > RENOTIFY_MS);
    x[flag] = true; if (notify) x.notif[other] = now;
    x.last = { at: now, from: msg.sender_type, text: text ? text.slice(0, 80) : '📎 ' + (file?.name || 'file') };
    if (staff && !x.first_reply_at) x.first_reply_at = now;
  });
  await bump(s, `ver:${o.id}`);
  if (internal) await notifyMentions(s, actor, text, chatKb(o.id), `в заметке заказа #${o.id}`);
  if (notify && fresh) {
    if (staff) {
      const l = (await getUser(s, fresh.user_id))?.lang || 'ru';
      await send(fresh.user_id, tr(l, 'unread', { id: fresh.id }), chatKb(fresh.id, l));
      await pushNt(s, fresh.user_id, { type: 'msg', order: fresh.id, text: tr(l, 'ntn_msg', { id: fresh.id }) });
    } else for (const uid of await staffTargets(s, fresh)) {
      await send(uid, `💬 У Вас непрочитанное сообщение (Заказ #${fresh.id} · ${esc(fresh.name)})`, chatKb(fresh.id));
      await pushNt(s, uid, { type: 'msg', order: fresh.id, text: `Сообщение · заказ #${fresh.id} · ${fresh.name}` });
    }
  }
  return msg;
}
async function attach(s, o, actor, buf, origType, name, caption, opt = {}) {
  const type = SAFE.has(origType) ? origType : 'application/octet-stream';
  const fid = crypto.randomBytes(12).toString('hex');
  await s.set(`file:${fid}`, buf, { metadata: { type, name, order_id: o.id } });
  return addMsg(s, o, actor, caption, { ...opt, file: { id: fid, name, type, size: buf.byteLength } });
}

/* ---------- Бот ---------- */
const HELP_STAFF = '<b>Панель команды</b>\n\n📋 <b>Все заказы</b> — список и чаты в приложении\n📊 <b>Статистика</b> — сводка по статусам\nСтатус можно менять кнопками в уведомлении или в приложении.\n\nКоманды: /orders · /stats · /help';
async function summary(s) {
  const all = await listOrders(s), by = k => all.filter(o => o.status === k).length;
  return `📊 <b>Статистика</b>\n\nВсего заказов: <b>${all.length}</b>\nЗа 24 часа: <b>${all.filter(o => Date.now() - o.created_at < 86400000).length}</b>\n\n🟡 В ожидании: ${by('NEW')}\n🔵 В работе: ${by('IN_PROGRESS')}\n🟢 Исполнено: ${by('COMPLETED')}\n🔴 Отклонено: ${by('REJECTED')}\n\n💬 С непрочитанными: <b>${all.filter(o => o.unread_admin).length}</b>`;
}
const langKb = () => ({ inline_keyboard: [[{ text: '🇷🇺 Русский', callback_data: 'lang:ru' }, { text: '🇬🇧 English', callback_data: 'lang:en' }, { text: '🇦🇲 Հայերեն', callback_data: 'lang:hy' }]] });

async function onMessage(s, m) {
  if (m.chat.type !== 'private') return;
  const tu = m.from, team = await getTeam(s), role = roleOf(tu.id, team), staff = !!role, write = role === 'owner' || role === 'manager';
  let [u] = await touchUser(s, tu);
  const l = u.lang, id = m.chat.id;
  if (m.contact) { // сохраняем только собственный контакт пользователя
    if (m.contact.user_id !== tu.id) return;
    await touchUser(s, tu, { phone: (m.contact.phone_number.startsWith('+') ? '' : '+') + clip(m.contact.phone_number, 29) });
    return send(id, tr(l, 'phone_saved'), staff ? staffMenu : clientMenu(l));
  }
  const t = (m.text || '').trim(), parts = t.split(/\s+/);
  const cmd = m.web_app_data ? '/start' : t.startsWith('/') ? parts[0].split('@')[0].toLowerCase() : t;
  const act = ACT[t];

  if (write) { // «Отклонить» в боте → следующее сообщение = причина
    const pend = await getJ(s, `pend:${tu.id}`);
    if (pend) {
      if (cmd === '/cancel') { await s.delete(`pend:${tu.id}`); return send(id, 'Отменено. Статус заказа не изменён.'); }
      if (t && !t.startsWith('/') && !['📋 Все заказы', '📊 Статистика', '❓ Помощь'].includes(t)) {
        await s.delete(`pend:${tu.id}`);
        if (Date.now() - pend.at > 15 * 60 * 1000) return send(id, 'Время ожидания причины истекло. Нажмите «Отклонить» ещё раз.');
        const reason = clip(t, 500), o = await setStatus(s, pend.orderId, 'REJECTED', reason, { uid: tu.id, name: tu.first_name });
        if (!o) return send(id, 'Заказ не найден.');
        if (pend.mid) await tg('editMessageText', { chat_id: id, message_id: pend.mid, parse_mode: 'HTML', text: `${esc(pend.base || '')}\n\n<b>Статус: 🔴 Отклонён</b>\nПричина: ${esc(reason)}`, reply_markup: adminKb(o) });
        return send(id, `🔴 Заказ <b>#${o.id}</b> отклонён. Причина отправлена клиенту.`);
      }
    }
  }

  if (cmd === '/start') {
    if (!m.web_app_data && parts[1]?.startsWith('ord_')) { // привязка заявки с сайта к аккаунту клиента
      const bk = `bind:${parts[1].slice(4)}`, bd = await getJ(s, bk);
      if (bd && !bd.used && Date.now() - bd.at < 7 * 86400000) {
        const o = await patchOrder(s, bd.order, x => { if (!x.user_id) { x.user_id = tu.id; x.username = x.username || tu.username || null; } });
        if (o && o.user_id === tu.id) {
          bd.used = true; await putJ(s, bk, bd);
          for (const uid of writers(await getTeam(s))) await send(uid, `✅ Клиент по заказу #${o.id} подключился в Telegram, чат доступен в приложении.`, adminKb(o));
          await send(id, tr(l, 'order_ok', { id: o.id }), chatKb(o.id, l));
          return send(id, tr(l, 'menu_ready'), staff ? staffMenu : clientMenu(l));
        }
      }
    }
    if (!m.web_app_data && parts[1]) u = await applyParam(s, u, parts[1]);
    await send(id, m.web_app_data ? tr(l, 'welcome_fix') : tr(l, 'welcome'), { inline_keyboard: [[appBtn(tr(l, 'b_open'))], ...(staff ? [] : [[appBtn(tr(l, 'b_new'), 'new', 'success'), appBtn(tr(l, 'b_orders'), 'orders')]])] });
    return send(id, tr(l, 'menu_ready'), staff ? staffMenu : clientMenu(l));
  }
  if (cmd === '/lang' || act === 'lang') return send(id, tr(l, 'lang_prompt'), langKb());
  if (cmd === '/subscribe' || cmd === '/unsubscribe') { const on = cmd === '/subscribe'; await touchUser(s, tu, { sub: on }); return send(id, tr(l, on ? 'sub_on' : 'sub_off')); }
  if (cmd === '/new' || act === 'new') return send(id, tr(l, 'new_prompt'), { inline_keyboard: [[appBtn(tr(l, 'new_btn'), 'new', 'success')]] });
  if (cmd === '/orders' || act === 'orders' || t === '📋 Все заказы') {
    if (staff) {
      const all = await listOrders(s);
      return send(id, `📋 Заказов: <b>${all.length}</b>\n🟡 Новых: <b>${all.filter(o => o.status === 'NEW').length}</b>\n💬 С непрочитанными: <b>${all.filter(o => o.unread_admin).length}</b>`, { inline_keyboard: [[appBtn('Открыть заказы', 'orders')]] });
    }
    const mine = (await listOrders(s)).filter(o => o.user_id === tu.id).slice(0, 5);
    if (!mine.length) return send(id, tr(l, 'orders_none'), { inline_keyboard: [[appBtn(tr(l, 'new_btn'), 'new', 'success')]] });
    return send(id, `${tr(l, 'orders_title')}\n\n${mine.map(o => `<b>#${o.id}</b> · ${esc(o.service_type)} — ${tr(l, 'lbl_' + o.status)}${o.unread_client ? ' 💬' : ''}`).join('\n')}`,
      { inline_keyboard: [...mine.map(o => [appBtn(`#${o.id} · ${tr(l, 'lbl_' + o.status).slice(3)}`, `order=${o.id}`)]), [appBtn(tr(l, 'orders_all'), 'orders')]] });
  }
  if ((cmd === '/stats' || t === '📊 Статистика') && staff) return send(id, await summary(s), { inline_keyboard: [[appBtn('Открыть заказы', 'orders')]] });
  if (cmd === '/wheel' && !staff) return send(id, tr(l, 'wheel_ready'), { inline_keyboard: [[appBtn(tr(l, 'wheel_btn'), 'wheel', 'success')]] });
  if (cmd === '/help' || act === 'help') return send(id, staff ? HELP_STAFF : tr(l, 'help'), { inline_keyboard: [[appBtn(tr(l, 'b_open'))]] });
  if (!staff) return send(id, tr(l, 'fallback'), { inline_keyboard: [[appBtn(tr(l, 'b_orders'), 'orders'), appBtn(tr(l, 'b_new'), 'new', 'success')]] });
}

async function webhook(req) {
  if (req.headers.get('x-telegram-bot-api-secret-token') !== WEBHOOK_SECRET) return json({ error: 'forbidden' }, 403);
  const u = await req.json().catch(() => ({}));
  try {
    const s = store();
    if (u.update_id) { const seen = (await getJ(s, 'lastupd')) ?? 0; if (u.update_id <= seen) return json({ ok: true }); await putJ(s, 'lastupd', u.update_id); }
    if (u.message) await onMessage(s, u.message);
    const cb = u.callback_query;
    if (cb?.data?.startsWith('lang:')) {
      const l = cb.data.slice(5);
      if (LANGS.includes(l)) {
        const [usr] = await touchUser(s, cb.from, { lang: l }), role = roleOf(cb.from.id, await getTeam(s));
        await tg('answerCallbackQuery', { callback_query_id: cb.id, text: tr(l, 'lang_set') });
        await send(cb.message.chat.id, tr(l, 'lang_set'), role ? staffMenu : clientMenu(l));
      }
    }
    const c = cb?.data?.match(/^st:(\d+):(\w+)$/);
    if (c) {
      const role = roleOf(cb.from.id, await getTeam(s)), actor = { uid: cb.from.id, name: cb.from.first_name };
      if (!(role === 'owner' || role === 'manager') || !STATUSES.includes(c[2])) await tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Нет доступа' });
      else if (c[2] === 'REJECTED') {
        const base = (cb.message?.text || '').split('\n\nСтатус:')[0];
        await putJ(s, `pend:${cb.from.id}`, { orderId: Number(c[1]), mid: cb.message?.message_id, base: base.slice(0, 3000), at: Date.now() });
        await tg('answerCallbackQuery', { callback_query_id: cb.id, text: 'Напишите причину отклонения' });
        await send(cb.message.chat.id, `✍️ Напишите причину отклонения заказа <b>#${c[1]}</b> одним сообщением — она будет видна клиенту.\n/cancel — отмена`, { force_reply: true, input_field_placeholder: 'Причина отклонения', selective: true });
      } else {
        const o = await setStatus(s, c[1], c[2], '', actor);
        await tg('answerCallbackQuery', { callback_query_id: cb.id, text: o ? tr('ru', 'lbl_' + c[2]) : 'Заказ не найден' });
        if (o) await tg('editMessageText', { chat_id: cb.message.chat.id, message_id: cb.message.message_id, parse_mode: 'HTML',
          text: `${esc((cb.message?.text || '').split('\n\nСтатус:')[0])}\n\n<b>Статус: ${tr('ru', 'lbl_' + c[2])}</b>`, reply_markup: adminKb(o) });
      }
    }
  } catch (e) { console.error('webhook', e); }
  return json({ ok: true });
}

/* ---------- Колесо удачи ---------- */
// Призы. Порядок = порядок секторов на колесе (по часовой стрелке, от верхней точки).
// w — вес (чем больше, тем чаще выпадает), tier — редкость: 0 частый, 1 средний, 2 редкий, 3 джекпот.
// Пустых секторов нет: приз выпадает при каждом вращении. Все призы — личные одноразовые промокоды со сроком жизни (wheel_valid дней).
const WHEEL = [
  { id: 'p3', kind: 'pct', pct: 3, w: 30, tier: 0 },
  { id: 'consult', kind: 'perk', perk: 'consult', w: 9, tier: 1 },
  { id: 'p5', kind: 'pct', pct: 5, w: 24, tier: 0 },
  { id: 'p10', kind: 'pct', pct: 10, w: 7, tier: 2 },
  { id: 'again', kind: 'spin', w: 9, tier: 1 },
  { id: 'p7', kind: 'pct', pct: 7, w: 13, tier: 1 },
  { id: 'prio', kind: 'perk', perk: 'priority', w: 6, tier: 1 },
  { id: 'p20', kind: 'pct', pct: 20, w: 2, tier: 3 },
];
const PERK = { ru: { consult: 'консультация 30 мин', priority: 'приоритет в очереди' }, en: { consult: '30-min consultation', priority: 'priority queue' }, hy: { consult: '30 րոպե խորհրդատվություն', priority: 'առաջնահերթություն հերթում' } };
const wheelPub = p => ({ id: p.id, kind: p.kind, tier: p.tier, ...(p.pct ? { pct: p.pct } : {}), ...(p.perk ? { perk: p.perk } : {}) });
const wheelNew = () => ({ last: 0, streak: 0, extra: 0, spins: 0, hist: [] });
// Чем длиннее серия недель, тем выше шанс на хорошие призы; «золотое» (каждое 4-е подряд) вращение не содержит мелких призов.
function pickPrize(streak, gold) {
  const k = Math.min(streak, 6), mul = [1, 1 + 0.1 * k, 1 + 0.25 * k, 1 + 0.25 * k];
  const pool = WHEEL.filter(p => !(gold && p.tier === 0)).map(p => ({ p, w: p.w * mul[p.tier] }));
  let r = crypto.randomInt(1e6) / 1e6 * pool.reduce((a, x) => a + x.w, 0);
  for (const x of pool) { if ((r -= x.w) < 0) return x.p; }
  return pool[pool.length - 1].p;
}
// Атомарное изменение состояния колеса клиента (защита от двойного нажатия и гонок)
async function wheelUpdate(s, uid, fn) {
  const key = `wheel:${uid}`;
  for (let i = 0; i < 6; i++) {
    const r = await s.getWithMetadata(key, { type: 'json' }), w = r?.data || wheelNew(), out = fn(w);
    if (!out) return null;
    if (out.skip) return out.res;
    const wr = await s.set(key, JSON.stringify(out.w), r?.etag ? { onlyIfMatch: r.etag } : { onlyIfNew: true });
    if (wr?.modified !== false) return out.res ?? out.w;
  }
  throw new Error('wheel_busy');
}
const grantSpin = (s, uid, n = 1) => !uid ? null : wheelUpdate(s, uid, w => ({ w: { ...w, extra: Math.min(20, (w.extra || 0) + n) } }));
function wheelView(w, cfg, now) {
  const cd = cfg.wheel_days * 86400000, can = !w.last || now - w.last >= cd, alive = !!w.last && now - w.last <= cd * 2, streak = alive ? w.streak : 0;
  return { on: !!cfg.wheel_on, prizes: WHEEL.map(wheelPub), can, next: can ? null : w.last + cd, extra: w.extra || 0, streak, cycle: streak % 4, gold: can && alive && streak % 4 === 3, days: cfg.wheel_days, valid: cfg.wheel_valid, spins: w.spins || 0, hist: (w.hist || []).slice(0, 6), now };
}
async function wheelSpin(s, uid, cfg, now = Date.now()) {
  const cd = cfg.wheel_days * 86400000;
  let prize = null, gold = false, weekly = false;
  const res = await wheelUpdate(s, uid, w => {
    const can = !w.last || now - w.last >= cd;
    if (!can && !(w.extra > 0)) return { skip: true, res: { ok: false, reason: 'wait', next: w.last + cd } };
    const alive = !!w.last && now - w.last <= cd * 2, nw = { ...w, hist: [...(w.hist || [])] };
    weekly = can;
    if (can) { nw.streak = alive ? w.streak + 1 : 1; nw.last = now; gold = nw.streak % 4 === 0; } else nw.extra = w.extra - 1;
    prize = pickPrize(can ? nw.streak : alive ? w.streak : 0, gold);
    nw.spins = (w.spins || 0) + 1;
    if (prize.kind === 'spin') nw.extra = Math.min(20, (nw.extra || 0) + 1);
    return { w: nw, res: { ok: true } };
  });
  if (!res?.ok) return res;
  let code = null, exp = null;
  try {
    if (prize.kind !== 'spin') {
      exp = now + cfg.wheel_valid * 86400000;
      code = await mkPromo(s, { percent: prize.kind === 'pct' ? prize.pct : 0, perk: prize.perk, title: 'wheel', owner_uid: uid, kind: 'wheel', expires_at: exp });
    }
  } catch (e) { // приз не выдан — возвращаем вращение
    await wheelUpdate(s, uid, w => ({ w: { ...w, extra: (w.extra || 0) + 1, spins: Math.max(0, (w.spins || 0) - 1) } })).catch(() => {});
    throw e;
  }
  const v = await wheelUpdate(s, uid, w => ({ w: { ...w, hist: [{ at: now, id: prize.id, code, gold }, ...(w.hist || [])].slice(0, 12) } }));
  const view = wheelView(v, cfg, now);
  return { ok: true, index: WHEEL.findIndex(x => x.id === prize.id), prize: wheelPub(prize), code, expires_at: exp, gold, weekly, state: view };
}

/* ---------- Аналитика ---------- */
async function computeStats(s) {
  const all = await listOrders(s), live = all.filter(o => o.status !== 'REJECTED'), done = all.filter(o => o.status === 'COMPLETED');
  const sum = (a, f) => a.reduce((x, o) => x + (Number(f(o)) || 0), 0);
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 86400000).toISOString().slice(0, 10));
  const st = await Promise.all(days.map(d => getJ(s, `stat:${d}`)));
  const funnel = { open: 0, form: 0, submit: 0 }; st.forEach(x => x && Object.keys(funnel).forEach(k => funnel[k] += (x[k] || []).length));
  const resp = all.filter(o => o.first_reply_at).map(o => o.first_reply_at - o.created_at), rated = all.filter(o => o.review?.rating), src = {};
  all.forEach(o => { const k = o.source || 'direct'; src[k] = (src[k] || 0) + 1; });
  return {
    total: all.length, by_status: Object.fromEntries(STATUSES.map(k => [k, all.filter(o => o.status === k).length])),
    budget_total: sum(live, o => o.budget), paid_total: sum(all, o => o.paid), outstanding: sum(live, o => Math.max((o.budget || 0) - (o.paid || 0), 0)), revenue_done: sum(done, o => o.budget),
    avg_response_min: resp.length ? Math.round(resp.reduce((a, b) => a + b, 0) / resp.length / 60000) : null,
    rating: { avg: rated.length ? Math.round(sum(rated, o => o.review.rating) / rated.length * 10) / 10 : null, count: rated.length },
    sources: src, funnel, days, orders_by_day: days.map(d => all.filter(o => new Date(o.created_at).toISOString().slice(0, 10) === d).length),
    referred: all.filter(o => o.ref_by).length, hours: Math.round(sum(all, o => o.time_total) / 6) / 10, promo_orders: all.filter(o => o.promo).length, urgent: live.filter(o => o.priority === 'urgent' && o.status !== 'COMPLETED').length,
  };
}

function verifyTgLogin(d) { // данные виджета «Войти через Telegram»: проверяем подпись токеном бота
  try {
    if (!d || !d.hash || !d.id || !d.auth_date) return null;
    const { hash, ...rest } = d;
    const check = Object.keys(rest).sort().map(k => `${k}=${rest[k]}`).join('\n');
    const calc = crypto.createHmac('sha256', crypto.createHash('sha256').update(BOT_TOKEN).digest()).update(check).digest('hex');
    const a = Buffer.from(calc), b = Buffer.from(String(hash));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    if (Date.now() / 1000 - Number(d.auth_date) > 86400) return null;
    return { id: Number(d.id), username: rest.username || null };
  } catch { return null; }
}

/* ---------- API ---------- */
const uidOf = new WeakMap();
const handle = async (req) => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api/, '').replace(/\/$/, '') || '/';

  if (path === '/webhook' && req.method === 'POST') return webhook(req);

  /* ---------- Заявки с лендинга: сразу создают заказ (публичный эндпоинт) ---------- */
  if (path === '/lead') {
    const allow = String(process.env.SITE_ORIGIN || '*').split(',').map(x => x.trim()).filter(Boolean);
    const origin = req.headers.get('origin') || '';
    const cors = { 'Access-Control-Allow-Origin': allow.includes('*') ? '*' : (allow.includes(origin) ? origin : allow[0]), 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const jr = (d, st = 200) => { const r = json(d, st); Object.entries(cors).forEach(([k, v]) => r.headers.set(k, v)); return r; };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return jr({ error: 'method' }, 405);
    if (!allow.includes('*') && origin && !allow.includes(origin)) return jr({ error: 'forbidden' }, 403);
    const b = await req.json().catch(() => ({}));
    if (b.website) return jr({ ok: true }); // honeypot: бот заполнил скрытое поле
    const name = clip(b.name, 80), contact = clip(b.contact, 80), niche = clip(b.niche, 80), message = clip(b.message, 1500), calc = clip(b.calc, 400), page = clip(b.page, 200);
    if (!name || contact.length < 5) return jr({ error: 'invalid_fields' }, 400);
    const s = store();
    const ip = (req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();
    const rk = 'rl:lead:' + crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16), rl = (await getJ(s, rk)) || { n: 0, t: Date.now() };
    if (Date.now() - rl.t > 600000) { rl.n = 0; rl.t = Date.now(); }
    if (++rl.n > 5) return jr({ error: 'rate_limit' }, 429);
    await putJ(s, rk, rl);
    const handleM = contact.match(/^(?:@|(?:https?:\/\/)?t\.me\/)([A-Za-z0-9_]{4,32})$/i);
    const isPhone = /^\+?[\d\s()\-]{6,20}$/.test(contact);
    const description = [message, calc && `🧮 ${calc}`, page && `🌐 ${page}`].filter(Boolean).join('\n\n') || 'Заявка с сайта (без описания)';
    const tgu = verifyTgLogin(b.tg); // вошёл через Telegram — заказ сразу принадлежит его аккаунту
    const o = await createOrder(s, { user_id: tgu ? tgu.id : null, username: tgu ? tgu.username : (handleM ? handleM[1] : null), name, phone: contact, service_type: niche || 'Заявка с сайта', description, contact: { via: isPhone ? 'phone' : 'telegram', time: 'any' }, source: 'site',
      ref_by: null, status: 'NEW', priority: 'normal', tags: [], assignee: null, promo: null, created_at: Date.now() });
    let bind = null, bn = null;
    if (!tgu) { bind = crypto.randomBytes(6).toString('hex'); await putJ(s, `bind:${bind}`, { order: o.id, at: Date.now() }); bn = await botName(s); }
    const link = bind && bn ? `\n\n🔗 Ссылка для клиента (чат в приложении, 7 дней):\nhttps://t.me/${bn}?start=ord_${bind}` : '';
    const txt = `🔔 <b>Новый заказ #${o.id}</b> · 🌐 с сайта${tgu ? ' · вход через Telegram' : ''}\n\n👤 ${esc(name)}\n📞 ${esc(contact)}${o.username ? `\n✈️ @${esc(o.username)}` : ''}\n💼 ${esc(o.service_type)}\n\n📝 ${esc(description)}${link}`;
    const team = await getTeam(s);
    for (const uid of writers(team)) { await send(uid, txt, adminKb(o)); await pushNt(s, uid, { type: 'order', order: o.id, text: `Новый заказ #${o.id} · ${name} (сайт)` }); }
    if (tgu) { const l = (await getUser(s, tgu.id))?.lang || 'ru'; await send(tgu.id, tr(l, 'order_ok', { id: o.id }), chatKb(o.id, l)); }
    return jr({ ok: true, id: o.id, bind, bot: bn });
  }

  if (path === '/setup') { // разово после деплоя: /api/setup?key=<WEBHOOK_SECRET>
    const plain = (o, st = 200) => new Response(JSON.stringify(o, null, 1), { status: st, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (!WEBHOOK_SECRET || url.searchParams.get('key') !== WEBHOOK_SECRET) return plain({ error: 'forbidden', secret_set: !!WEBHOOK_SECRET, token_set: !!BOT_TOKEN, admin_set: !!ADMIN_ID, url_set: !!WEBAPP_URL }, 403);
    const r = {};
    r.webhook = (await tg('setWebhook', { url: `${WEBAPP_URL}/api/webhook`, secret_token: WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'] })).ok;
    r.menu = (await tg('setChatMenuButton', { menu_button: { type: 'web_app', text: 'MAISONAX', web_app: { url: WEBAPP_URL } } })).ok;
    const cm = l => ['start', 'new', 'orders', 'lang', 'help'].map(c => ({ command: c, description: { start: { ru: 'Открыть MAISONAX', en: 'Open MAISONAX', hy: 'Բացել MAISONAX' }, new: { ru: 'Новая заявка', en: 'New request', hy: 'Նոր հայտ' }, orders: { ru: 'Мои заказы', en: 'My orders', hy: 'Իմ պատվերները' }, lang: { ru: 'Язык', en: 'Language', hy: 'Լեզու' }, help: { ru: 'Помощь', en: 'Help', hy: 'Օգնություն' } }[c][l] }));
    r.commands = (await tg('setMyCommands', { commands: cm('ru') })).ok;
    r.commands_en = (await tg('setMyCommands', { language_code: 'en', commands: cm('en') })).ok;
    r.commands_hy = (await tg('setMyCommands', { language_code: 'hy', commands: cm('hy') })).ok;
    r.staff_commands = (await tg('setMyCommands', { scope: { type: 'chat', chat_id: ADMIN_ID }, commands: [{ command: 'start', description: 'Панель' }, { command: 'orders', description: 'Все заказы' }, { command: 'stats', description: 'Статистика' }, { command: 'help', description: 'Помощь' }] })).ok;
    r.description = (await tg('setMyDescription', { description: 'MAISONAX — сайты, чат-боты и автоматизация для бизнеса. Оставьте заявку и общайтесь с командой прямо в Telegram.' })).ok;
    r.description_en = (await tg('setMyDescription', { language_code: 'en', description: 'MAISONAX — websites, chatbots and business automation. Submit a request and chat with the team right in Telegram.' })).ok;
    r.description_hy = (await tg('setMyDescription', { language_code: 'hy', description: 'MAISONAX — կայքեր, չաթ-բոտեր և բիզնեսի ավտոմատացում։ Թողեք հայտ և շփվեք թիմի հետ անմիջապես Telegram-ում։' })).ok;
    r.short = (await tg('setMyShortDescription', { short_description: 'Заявки и чат с командой MAISONAX' })).ok;
    r.bot = await botName(store());
    return plain(r);
  }

  if (path === '/cron') { // ручной запуск автоматики для проверки: /api/cron?key=<WEBHOOK_SECRET>
    if (!WEBHOOK_SECRET || url.searchParams.get('key') !== WEBHOOK_SECRET) return json({ error: 'forbidden' }, 403);
    return json(await runCron(Number(url.searchParams.get('now')) || Date.now()));
  }
  // Скачивание файла по подписанной ссылке (живёт 10 минут): отдаётся как attachment, чтобы WebView не «открывал» архив как текст
  const dlSig = (fid, exp) => crypto.createHmac('sha256', BOT_TOKEN || '').update(`dl:${fid}:${exp}`).digest('hex').slice(0, 32);
  const dm = path.match(/^\/dl\/([0-9a-f]{24})$/);
  if (dm) {
    const exp = Number(url.searchParams.get('e')), sg = url.searchParams.get('k') || '';
    if (!exp || exp < Date.now() || sg.length !== 32 || !crypto.timingSafeEqual(Buffer.from(sg), Buffer.from(dlSig(dm[1], exp)))) return json({ error: 'forbidden' }, 403);
    const f = await store().getWithMetadata(`file:${dm[1]}`, { type: 'arrayBuffer' });
    if (!f) return json({ error: 'not_found' }, 404);
    const nm = String(f.metadata.name || 'file').replace(/[\r\n"]/g, '_');
    return new Response(f.data, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${nm.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(nm)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
  }
  const tu = verifyInitData(req.headers.get('x-init-data'));
  if (!tu) return json({ error: 'unauthorized' }, 401);
  uidOf.set(req, tu.id);
  const s = store(), team = await getTeam(s), role = roleOf(tu.id, team);
  const staff = !!role, write = role === 'owner' || role === 'manager', owner = role === 'owner';
  const actor = { uid: tu.id, name: tu.first_name || 'user', staff };
  const isJson = (req.headers.get('content-type') || '').includes('json');
  const body = ['POST', 'PATCH', 'PUT'].includes(req.method) && isJson ? await req.json().catch(() => ({})) : {};
  const deny = () => json({ error: 'forbidden' }, 403);

  if (path === '/me') {
    if (req.method === 'PATCH') {
      const p = {}; if (LANGS.includes(body.lang)) p.lang = body.lang; if (typeof body.sub === 'boolean') p.sub = body.sub;
      await touchUser(s, tu, p);
    }
    const [u] = await touchUser(s, tu);
    const rs = (await getJ(s, `refstat:${tu.id}`)) || { invited: 0, completed: 0 }, bn = await botName(s);
    return json({ id: tu.id, name: tu.first_name, role, staff, write, owner, lang: u.lang, sub: !!u.sub, phone: u.phone || null, ref: { link: bn ? `https://t.me/${bn}?start=ref_${tu.id}` : null, ...rs } });
  }
  if (path === '/track' && req.method === 'POST') {
    const [u] = await touchUser(s, tu); if (body.param) await applyParam(s, u, body.param);
    if (['open', 'form'].includes(body.e) && !staff) await track(s, tu.id, body.e);
    if (body.e === 'form' && !staff) await touchUser(s, tu, { form_at: Date.now() }); // для напоминания о брошенной заявке
    return json({ ok: true });
  }
  if (path === '/notifications') {
    const k = `nt:${tu.id}`, a = (await getJ(s, k)) || [];
    if (req.method === 'POST') { a.forEach(x => { x.read = true; }); await putJ(s, k, a); return json({ ok: true }); }
    return json({ list: a, unread: a.filter(x => !x.read).length });
  }
  if (path === '/team') {
    if (!staff) return deny();
    if (req.method === 'POST') {
      if (!owner) return deny();
      const id = Number(body.id), r = body.role;
      if (!id || id === ADMIN_ID || !['manager', 'viewer'].includes(r)) return json({ error: 'invalid' }, 400);
      const known = await getUser(s, id);
      team[id] = { role: r, name: clip(body.name, 40) || known?.name || 'ID ' + id, added_at: Date.now() };
      await saveTeam(s, team); await audit(s, actor, 'team_add', null, `${id} ${r}`);
      return json({ ok: true });
    }
    const ow = (await getUser(s, ADMIN_ID))?.name || 'Владелец';
    return json([{ id: ADMIN_ID, name: ow, role: 'owner' }, ...Object.entries(team).map(([id, v]) => ({ id: Number(id), name: v.name, role: v.role }))]);
  }
  if (path === '/team/remove' && req.method === 'POST') {
    if (!owner) return deny();
    delete team[Number(body.id)]; await saveTeam(s, team); await audit(s, actor, 'team_remove', null, String(body.id));
    return json({ ok: true });
  }
  if (path === '/stats') return write ? json(await computeStats(s)) : deny();
  if (path === '/audit') {
    if (!owner) return deny();
    const { blobs } = await s.list({ prefix: 'audit:' });
    const keys = blobs.map(b => b.key).sort().reverse().slice(0, 80);
    return json((await Promise.all(keys.map(k => getJ(s, k)))).filter(Boolean));
  }

  if (path === '/broadcast') {
    if (!owner) return deny();
    const { blobs } = await s.list({ prefix: 'usr:' });
    const ids = (await Promise.all(blobs.map(b => getJ(s, b.key)))).filter(u => u?.sub).map(u => u.id);
    if (req.method === 'POST') {
      const text = clip(body.text, 3500);
      if (!text || !ids.length) return json({ error: 'empty' }, 400);
      await putJ(s, 'bcast', { text, ids, idx: 0, sent: 0, failed: 0, at: Date.now() });
      await audit(s, actor, 'broadcast', null, `${ids.length} получателей: ${text.slice(0, 60)}`);
    }
    const job = await getJ(s, 'bcast');
    return json({ subscribers: ids.length, job: job ? { total: job.ids.length, idx: job.idx, sent: job.sent, failed: job.failed, done: job.idx >= job.ids.length } : null });
  }
  if (path === '/broadcast/run' && req.method === 'POST') {
    if (!owner) return deny();
    const job = await getJ(s, 'bcast');
    if (!job || job.idx >= job.ids.length) return json({ done: true });
    const t0 = Date.now();
    while (job.idx < job.ids.length && Date.now() - t0 < 6500) {
      const chunk = job.ids.slice(job.idx, job.idx + 20);
      const res = await Promise.all(chunk.map(async uid => { const l = (await getUser(s, uid))?.lang; return (await send(uid, `${esc(job.text)}\n\n${tr(l, 'unsub_hint')}`)).ok; }));
      res.forEach(ok => ok ? job.sent++ : job.failed++); job.idx += chunk.length;
      await sleep(900);
    }
    await putJ(s, 'bcast', job);
    return json({ total: job.ids.length, idx: job.idx, sent: job.sent, failed: job.failed, done: job.idx >= job.ids.length });
  }

  if (path === '/templates') {
    if (!staff) return deny();
    if (req.method === 'PUT') {
      if (!write) return deny();
      const list = (Array.isArray(body.list) ? body.list : []).slice(0, 30).map(x => ({ id: clip(x.id, 12) || crypto.randomBytes(3).toString('hex'), title: clip(x.title, 30), text: clip(x.text, 1000) })).filter(x => x.title && x.text);
      await putJ(s, 'tpl', list); await audit(s, actor, 'templates', null, `${list.length} шт.`);
      return json(list);
    }
    return json((await getJ(s, 'tpl')) ?? DEFAULT_TPL);
  }
  if (path === '/cfg') {
    if (!owner) return deny();
    if (req.method === 'PUT') {
      const n = x => Math.min(90, Math.max(0, Math.round(Number(x) || 0)));
      const PH = /^[+\d\s()\-]{5,30}$/, pb = clip(body.pay_bank, 40), pp = clip(body.pay_phone, 30), ph = clip(body.pay_holder, 40);
      if (pp && !PH.test(pp)) return json({ error: 'bad_phone' }, 400);
      const c = { pay_bank: pb || DEFCFG.pay_bank, pay_phone: pp || DEFCFG.pay_phone, pay_holder: ph || DEFCFG.pay_holder, sla_min: Math.min(1440, Math.max(0, Math.round(Number(body.sla_min) || 0))), auto_aband: !!body.auto_aband, auto_review: !!body.auto_review, auto_holiday: !!body.auto_holiday, hol_gift_on: body.hol_gift_on === undefined ? true : !!body.hol_gift_on, ref_reward_pct: n(body.ref_reward_pct), ref_welcome_pct: n(body.ref_welcome_pct),
        wheel_on: body.wheel_on === undefined ? true : !!body.wheel_on, wheel_push: body.wheel_push === undefined ? true : !!body.wheel_push,
        wheel_days: Math.min(30, Math.max(1, Math.round(Number(body.wheel_days) || 7))), wheel_valid: Math.min(90, Math.max(3, Math.round(Number(body.wheel_valid) || 21))) };
      await putJ(s, 'cfg', c); await audit(s, actor, 'cfg', null, JSON.stringify(c));
      return json(c);
    }
    return json(await getCfg(s));
  }
  if (path === '/holiday/custom') { // акции владельца: название, процент, срок
    if (!owner) return deny();
    const list = (await getJ(s, 'hgx')) || [], day = 864e5, D = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? Date.parse(v + 'T00:00:00Z') - TZ * 3600000 : NaN;
    if (req.method === 'POST' && !body.op) {
      const name = clip(body.name, 40), pct = Math.round(Number(body.percent)), from = D(String(body.from || '')), to = D(String(body.to || '')) + day;
      if (!name) return json({ error: 'bad_name' }, 400);
      if (!(pct >= 1 && pct <= 90)) return json({ error: 'bad_percent' }, 400);
      if (!(from > 0) || !(to > from)) return json({ error: 'bad_date' }, 400);
      if (to - from > 366 * day) return json({ error: 'too_long' }, 400);
      if (to < Date.now()) return json({ error: 'past_date' }, 400);
      if (list.length >= 40) return json({ error: 'limit' }, 400);
      list.push({ id: crypto.randomBytes(4).toString('hex'), name, pct, from, to, on: true });
      await putJ(s, 'hgx', list); await audit(s, actor, 'promo', null, `акция «${name}» −${pct}%`);
    } else if (req.method === 'POST' && (body.op === 'toggle' || body.op === 'delete')) {
      const i = list.findIndex(x => x.id === body.id); if (i < 0) return json({ error: 'not_found' }, 404);
      if (body.op === 'delete') list.splice(i, 1); else list[i].on = !list[i].on;
      await putJ(s, 'hgx', list);
    }
    return json(list.slice().reverse());
  }
  if (path === '/holiday' && !staff) return json(await holGift(s, tu.id, (await getJ(s, `usr:${tu.id}`))?.lang || 'ru', await getCfg(s), false));
  if (path === '/holiday/claim' && req.method === 'POST' && !staff) return json(await holGift(s, tu.id, (await getJ(s, `usr:${tu.id}`))?.lang || 'ru', await getCfg(s), true));
  if (path === '/wheel') {
    const cfg = await getCfg(s), w = (await getJ(s, `wheel:${tu.id}`)) || wheelNew();
    return json({ ...wheelView(w, cfg, Date.now()), staff_demo: staff });
  }
  if (path === '/wheel/spin' && req.method === 'POST') {
    const cfg = await getCfg(s); if (!cfg.wheel_on) return json({ error: 'off' }, 403);
    if (staff) { const p = pickPrize(0, false); return json({ ok: true, demo: true, index: WHEEL.findIndex(x => x.id === p.id), prize: wheelPub(p) }); } // тест для команды: ничего не списывается и не выдаётся
    const r = await wheelSpin(s, tu.id, cfg);
    return r.ok ? json(r) : json(r, 409);
  }
  if (path === '/promo/check' && req.method === 'POST') {
    const rk = `pchk:${tu.id}`, rl = (await getJ(s, rk)) || { n: 0, t: 0 };
    if (Date.now() - rl.t > 600000) { rl.n = 0; rl.t = Date.now(); }
    if (rl.n >= 15) return json({ error: 'rate_limit' }, 429); // защита от подбора кодов
    const pr = await getJ(s, `promo:${clip(body.code, 24).toUpperCase()}`), st = promoState(pr, tu.id);
    if (st === 'ok') return json({ ok: true, code: pr.code, percent: pr.percent, perk: pr.perk || null, title: pr.title });
    rl.n++; await putJ(s, rk, rl);
    return json({ ok: false, reason: st });
  }
  if (path === '/promo/banners') {
    const list = (await Promise.all(((await getJ(s, 'pubidx')) || []).map(c => getJ(s, `promo:${c}`)))).filter(p => p && p.banner && promoState(p, tu.id) === 'ok');
    return json(list.map(p => ({ code: p.code, percent: p.percent, title: p.title, expires_at: p.expires_at })));
  }
  if (path === '/promo/my') {
    const list = (await Promise.all(((await getJ(s, `pmy:${tu.id}`)) || []).map(c => getJ(s, `promo:${c}`)))).filter(Boolean);
    return json(list.map(p => { const st = promoState(p, tu.id); return { code: p.code, percent: p.percent, kind: p.kind, perk: p.perk || null, expires_at: p.expires_at || null, active: st === 'ok', state: st }; }).reverse());
  }
  if (path === '/promos') {
    if (!owner) return deny();
    if (req.method === 'POST') {
      const percent = Math.round(Number(body.percent));
      if (!(percent >= 1 && percent <= 90)) return json({ error: 'invalid' }, 400);
      const raw = String(body.code || '').trim().toUpperCase(), code = raw.replace(/[^A-Z0-9_-]/g, '');
      if (raw && (code !== raw || code.length < 3 || code.length > 20)) return json({ error: 'bad_code' }, 400);
      if (code && await getJ(s, `promo:${code}`)) return json({ error: 'exists' }, 409);
      let exp = null;
      if (body.expires) {
        const t0 = /^\d{4}-\d{2}-\d{2}$/.test(body.expires) ? Date.parse(body.expires + 'T23:59:59Z') : NaN;
        if (Number.isNaN(t0) || new Date(t0).toISOString().slice(0, 10) !== body.expires) return json({ error: 'bad_date' }, 400); // 31 февраля и т.п.
        exp = t0 - TZ * 3600000;
        if (exp < Date.now()) return json({ error: 'past_date' }, 400);
      }
      const mode = ['single', 'per_user', 'multi'].includes(body.mode) ? body.mode : 'multi'; // разовый / один раз на клиента / многоразовый
      const lim = Math.round(Number(body.max_uses)) > 0 ? Math.round(Number(body.max_uses)) : null;
      const c = await mkPromo(s, { code, percent, title: clip(body.title, 40), expires_at: exp, max_uses: mode === 'single' ? 1 : lim, mode, per_user: mode === 'per_user', banner: !!body.banner });
      await audit(s, actor, 'promo', null, `${c} −${percent}%`);
    }
    return json((await Promise.all(((await getJ(s, 'pubidx')) || []).map(c => getJ(s, `promo:${c}`)))).filter(Boolean).map(p => ({ ...p, state: promoState(p, -1) })).reverse());
  }
  if ((path === '/promos/toggle' || path === '/promos/delete') && req.method === 'POST') {
    if (!owner) return deny();
    const code = clip(body.code, 24).toUpperCase(), pr = await getJ(s, `promo:${code}`);
    if (!pr || pr.owner_uid) return json({ error: 'not_found' }, 404);
    if (path.endsWith('delete')) { await s.delete(`promo:${code}`); await putJ(s, 'pubidx', (((await getJ(s, 'pubidx')) || []).filter(c => c !== code))); }
    else { pr.active = !pr.active; await putJ(s, `promo:${code}`, pr); }
    await audit(s, actor, 'promo', null, `${code} ${path.endsWith('delete') ? 'удалён' : pr.active ? 'включён' : 'выключен'}`);
    return json({ ok: true });
  }
  if (path === '/ref/top') {
    const { blobs } = await s.list({ prefix: 'refstat:' });
    const rows = await Promise.all(blobs.map(async b => { const id = Number(b.key.split(':')[1]), r = await getJ(s, b.key), u = await getUser(s, id); return { id, name: String(u?.name || 'ID').split(' ')[0], invited: r?.invited || 0, completed: r?.completed || 0 }; }));
    rows.sort((a, b) => b.completed - a.completed || b.invited - a.invited);
    return json({ top: rows.slice(0, 10).map(({ id, ...r }) => ({ ...r, me: id === tu.id })), my: rows.findIndex(r => r.id === tu.id) + 1 || null });
  }
  if (path === '/teamchat') {
    if (!staff) return deny();
    if (req.method === 'POST') {
      if (!write) return deny();
      const text = clip(body.text, 1000); if (!text) return json({ error: 'empty' }, 400);
      const cid = clip(body.cid, 40);
      if (cid) { const ex = await getJ(s, `cid:team:${cid}`); if (ex) { const old = await getJ(s, ex.key); if (old) return json(old); } }
      const id = Date.now() * 10 + crypto.randomInt(10), key = `tm:${String(id).padStart(16, '0')}`, msg = { id, uid: tu.id, name: actor.name, text, at: Date.now() };
      await putJ(s, key, msg); if (cid) await putJ(s, `cid:team:${cid}`, { key });
      await bump(s, 'ver:team');
      await notifyMentions(s, actor, text, { inline_keyboard: [[appBtn('💬 Чат команды', 'tchat')]] }, 'в чате команды');
      return json(msg);
    }
    const after = Number(url.searchParams.get('after')) || 0, v = await waitVer(s, 'ver:team', url.searchParams.get('v'), Number(url.searchParams.get('wait')) || 0);
    const { blobs } = await s.list({ prefix: 'tm:' });
    let keys = blobs.map(b => b.key).filter(k => Number(k.slice(3)) > after).sort(); if (!after) keys = keys.slice(-60);
    return json({ m: (await Promise.all(keys.map(k => getJ(s, k)))).filter(Boolean), v });
  }

  if (path === '/search') {
    const q = clip(url.searchParams.get('q'), 60).toLowerCase();
    if (q.length < 2) return json([]);
    const allowed = staff ? null : new Set((await listOrders(s)).filter(o => o.user_id === tu.id).map(o => o.id));
    const { blobs } = await s.list({ prefix: 'msg:' });
    const keys = blobs.map(b => b.key).filter(k => !allowed || allowed.has(Number(k.split(':')[1]))).sort((a, b) => Number(b.split(':')[2]) - Number(a.split(':')[2])).slice(0, 400);
    const hits = [];
    for (const m of await Promise.all(keys.map(k => getJ(s, k)))) if (m && (staff || !m.internal) && (m.text || '').toLowerCase().includes(q)) hits.push({ order_id: m.order_id, id: m.id, text: m.text.slice(0, 90), at: m.created_at });
    return json(hits.slice(0, 30));
  }

  if (path === '/orders' && req.method === 'POST') {
    const name = clip(body.name, 80), phone = clip(body.phone, 30), service_type = clip(body.service_type, 80), description = clip(body.description, 2000);
    const via = VIA.includes(body.contact_via) ? body.contact_via : 'telegram', time = TIMES.includes(body.contact_time) ? body.contact_time : 'any';
    if (!name || !/^\+?[\d\s()\-]{6,20}$/.test(phone) || !service_type || !description) return json({ error: 'invalid_fields' }, 400);
    const mine = (await listOrders(s)).filter(o => o.user_id === tu.id);
    if (!staff && mine.filter(o => Date.now() - o.created_at < 600000).length >= 3) return json({ error: 'rate_limit' }, 429);
    const [u] = await touchUser(s, tu, typeof body.sub === 'boolean' ? { sub: body.sub } : {});
    let promo = null; const pcode = clip(body.promo, 24).toUpperCase();
    if (pcode) { // код занимается атомарно ДО создания заказа
      const c = await claimPromo(s, pcode, tu.id);
      if (!c.ok) return c.reason === 'busy' ? json({ error: 'busy' }, 503) : json({ error: 'bad_promo', reason: c.reason }, 400);
      promo = { code: c.pr.code, percent: c.pr.percent, ...(c.pr.perk ? { perk: c.pr.perk } : {}) };
    }
    let o;
    try {
      o = await createOrder(s, { user_id: tu.id, username: tu.username || null, name, phone, service_type, description, contact: { via, time }, source: u.src || null, ref_by: u.ref || null,
        status: 'NEW', priority: promo?.perk === 'priority' ? 'high' : 'normal', tags: [], assignee: null, promo, created_at: Date.now() });
    } catch (e) { if (promo) await adjustPromo(s, promo.code, tu.id, -1).catch(() => {}); throw e; }
    await track(s, tu.id, 'submit');
    const txt = `🔔 <b>Новый заказ #${o.id}</b>\n\n👤 ${esc(name)}\n📞 ${esc(phone)}\n✈️ ${o.username ? '@' + esc(o.username) : 'без username'}\n💼 ${esc(service_type)}\n📲 Связь: ${VIA_RU[via]}, ${TIME_RU[time]}${o.source ? `\n🏷 Источник: ${esc(o.source)}` : ''}${o.ref_by ? '\n🎁 По приглашению клиента' : ''}${promo ? (promo.perk ? `\n🎡 Приз колеса: ${PERK.ru[promo.perk]} (${promo.code})${promo.perk === 'priority' ? ' — заказу автоматически поставлен высокий приоритет' : ' — не забудьте предложить клиенту время'}` : `\n🏷 Промокод ${promo.code} (−${promo.percent}%)`) : ''}\n\n📝 ${esc(description)}`;
    for (const uid of writers(team)) { await send(uid, txt, adminKb(o)); await pushNt(s, uid, { type: 'order', order: o.id, text: `Новый заказ #${o.id} · ${name}` }); }
    await send(tu.id, tr(u.lang, 'order_ok', { id: o.id }), chatKb(o.id, u.lang));
    return json(pub(o, staff));
  }
  if (path === '/orders/my') return json((await listOrders(s)).filter(o => o.user_id === tu.id).map(o => pub(o, false)));
  if (path === '/orders/admin') return staff ? json(await listOrders(s)) : deny();

  if (path === '/orders/bulk' && req.method === 'POST') {
    if (!write) return deny();
    const ids = [...new Set((body.ids || []).map(Number))].filter(Boolean).slice(0, 50), v = body.value;
    let n = 0;
    for (const id of ids) {
      if (body.action === 'status' && STATUSES.includes(v)) { const reason = clip(body.reason, 500); if (v === 'REJECTED' && !reason) return json({ error: 'reason_required' }, 400); if (await setStatus(s, id, v, reason, actor)) n++; }
      else if (body.action === 'priority' && PRIOR.includes(v)) { if (await patchOrder(s, id, x => { x.priority = v; })) n++; }
      else if (body.action === 'assign') {
        const a = v ? { id: Number(v), name: v == ADMIN_ID ? ((await getUser(s, ADMIN_ID))?.name || 'Владелец') : team[v]?.name } : null;
        if (a && (!a.name || team[a.id]?.role === 'viewer')) continue;
        if (await patchOrder(s, id, x => { x.assignee = a; logEv(x, { e: 'assign', to: a?.name || null, by: actor?.name }); })) n++;
      }
    }
    await audit(s, actor, 'bulk_' + body.action, null, `${n} заказов → ${v ?? ''}`);
    return json({ ok: n });
  }

  const lm = path.match(/^\/files\/([0-9a-f]{24})\/link$/);
  if (lm) {
    const f = await s.getWithMetadata(`file:${lm[1]}`, { type: 'arrayBuffer' });
    if (!f) return json({ error: 'not_found' }, 404);
    const fo = await getOrder(s, f.metadata.order_id);
    if (!fo || (!staff && fo.user_id !== tu.id)) return deny();
    const exp = Date.now() + 10 * 60 * 1000;
    return json({ path: `/api/dl/${lm[1]}?e=${exp}&k=${dlSig(lm[1], exp)}`, name: f.metadata.name || 'file' });
  }
  // Аватарка клиента из Telegram-профиля (если скрыта/нет — 404, клиент рисует букву)
  const am = path.match(/^\/avatar\/(\d+)$/);
  if (am) {
    const uid = Number(am[1]);
    if (!staff && uid !== tu.id) return deny();
    const key = `avatar:${uid}`, c = await s.getWithMetadata(key, { type: 'arrayBuffer' }).catch(() => null);
    const fresh = c && Date.now() - (c.metadata?.at || 0) < (c.metadata?.none ? 3600e3 : 6 * 3600e3);
    const img = d => new Response(d.data, { headers: { 'Content-Type': d.metadata.type || 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
    if (fresh) return c.metadata.none ? json({ error: 'no_avatar' }, 404) : img(c);
    try {
      const ph = await tg('getUserProfilePhotos', { user_id: uid, limit: 1 });
      const sizes = ph.result?.photos?.[0];
      if (!sizes?.length) throw new Error('none');
      const pick = sizes.find(x => x.width >= 160) || sizes[sizes.length - 1];
      const fi = await tg('getFile', { file_id: pick.file_id });
      const r = await fetch(`https://api.telegram.org/file/bot${BOT_TOKEN}/${fi.result.file_path}`);
      if (!r.ok) throw new Error('file');
      const buf = await r.arrayBuffer(), type = r.headers.get('content-type') || 'image/jpeg';
      await s.set(key, buf, { metadata: { type, at: Date.now() } });
      return img({ data: buf, metadata: { type } });
    } catch {
      await s.set(key, new ArrayBuffer(1), { metadata: { none: true, at: Date.now() } }).catch(() => {});
      return json({ error: 'no_avatar' }, 404);
    }
  }

  const fm = path.match(/^\/files\/([0-9a-f]{24})$/);
  if (fm) {
    const f = await s.getWithMetadata(`file:${fm[1]}`, { type: 'arrayBuffer' });
    if (!f) return json({ error: 'not_found' }, 404);
    const fo = await getOrder(s, f.metadata.order_id);
    if (!fo || (!staff && fo.user_id !== tu.id)) return deny();
    return new Response(f.data, { headers: { 'Content-Type': f.metadata.type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=86400' } });
  }

  const rx = path.match(/^\/orders\/(\d+)\/messages\/(\d+)\/react$/);
  const mm = path.match(/^\/orders\/(\d+)\/messages\/(\d+)$/);
  const m = rx ? [null, rx[1], 'react'] : mm && ['PATCH', 'DELETE'].includes(req.method) ? [null, mm[1], 'msgmod'] : path.match(/^\/orders\/(\d+)(?:\/(status|messages|upload|note|meta|assign|pin|typing|review|tasks|time|pay))?$/);
  if (!m) return json({ error: 'not_found' }, 404);
  const o = await getOrder(s, m[1]);
  if (!o) return json({ error: 'not_found' }, 404);
  if (!staff && o.user_id !== tu.id) return deny();
  const side = staff ? 'admin' : 'client';

  if (!m[2]) return json(pub(o, staff));

  if (m[2] === 'status' && req.method === 'PATCH') {
    if (!write) return deny();
    if (!STATUSES.includes(body.status)) return json({ error: 'bad_status' }, 400);
    const reason = clip(body.reason, 500);
    if (body.status === 'REJECTED' && !reason) return json({ error: 'reason_required' }, 400);
    return json(pub(await setStatus(s, o.id, body.status, reason, actor), staff));
  }
  if (m[2] === 'note' && req.method === 'PATCH') {
    if (!write) return deny();
    const note = clip(body.note, 1000);
    await patchOrder(s, o.id, x => { if (note) x.note = note; else delete x.note; });
    await audit(s, actor, 'note', o.id);
    return json({ ok: true });
  }
  if (m[2] === 'meta' && req.method === 'PATCH') {
    if (!write) return deny();
    const tags = Array.isArray(body.tags) ? [...new Set(body.tags.map(x => clip(x, 20)).filter(Boolean))].slice(0, 5) : [];
    const upd = { priority: PRIOR.includes(body.priority) ? body.priority : 'normal', tags, budget: num(body.budget), paid: num(body.paid), deadline: /^\d{4}-\d{2}-\d{2}$/.test(body.deadline || '') ? body.deadline : null };
    const r = await patchOrder(s, o.id, x => Object.assign(x, upd));
    await audit(s, actor, 'meta', o.id, `приоритет ${upd.priority}, бюджет ${upd.budget ?? '—'}, оплачено ${upd.paid ?? '—'}`);
    return json(r);
  }
  if (m[2] === 'pay') {
    if (!write) return deny();
    if (req.method === 'GET') {
      const cfg = await getCfg(s);
      return json({ pay: o.pay || null, promo: o.promo || null, status: o.status, budget: o.budget ?? null, defaults: { bank: cfg.pay_bank, phone: cfg.pay_phone, holder: cfg.pay_holder } });
    }
    if (req.method === 'POST') { // завершить заказ + выставить сумму (или изменить уже выставленную)
      const base = num(body.amount); // сумма, которую ввёл менеджер (до скидки)
      if (!base || base <= 0) return json({ error: 'bad_amount' }, 400);
      const pct = Math.min(100, Math.max(0, Number(o.promo?.percent) || 0)), useP = pct > 0 && body.apply_promo !== false;
      const amount = useP ? Math.round(base * (100 - pct)) / 100 : base; // к оплате с учётом промокода заказа
      if (!(amount > 0)) return json({ error: 'bad_amount' }, 400);
      const cfg = await getCfg(s), bank = clip(body.bank, 40) || cfg.pay_bank, phone = clip(body.phone, 30) || cfg.pay_phone, holder = clip(body.holder, 40) || cfg.pay_holder, note = clip(body.note, 300);
      if (!/^[+\d\s()\-]{5,30}$/.test(phone)) return json({ error: 'bad_phone' }, 400);
      const prev = o.pay, now = Date.now(), pay = { amount, ...(useP ? { base_amount: base, discount_pct: pct, promo_code: o.promo.code } : {}), bank, phone, holder, note, status: prev?.status || 'unpaid', requested_at: prev?.requested_at || now, requested_by: prev?.requested_by || actor.name, msg_id: prev?.msg_id };
      if (!prev) {
        if (o.status !== 'COMPLETED') await setStatus(s, o.id, 'COMPLETED', '', actor, true); // уведомление клиенту будет одно — с реквизитами
        const msg = await putSysMsg(s, o, 'pay', payText(pay), { pay: paySnap(pay) });
        pay.msg_id = msg.id;
        const fresh = await patchOrder(s, o.id, x => { x.pay = pay; x.budget = amount; x.unread_client = true; (x.notif ||= {}).client = now; x.last = { at: now, from: 'SYSTEM', text: '💳 ' + fmtSum(amount) }; });
        await bump(s, `ver:${o.id}`);
        await notifyPay(s, fresh, 'pay_req');
        await audit(s, actor, 'pay', o.id, `завершён, к оплате ${fmtSum(amount)}`);
        return json({ ok: true, pay: fresh.pay, msg });
      }
      const same = prev.amount === amount && prev.base_amount === pay.base_amount && prev.discount_pct === pay.discount_pct && prev.bank === bank && prev.phone === phone && prev.holder === holder && (prev.note || '') === note;
      if (same) return json({ ok: true, pay: prev });
      if (prev.status === 'paid' && prev.amount !== amount) { pay.status = 'unpaid'; } // сумма изменилась — прежняя оплата не считается
      const fresh = await patchOrder(s, o.id, x => {
        x.pay = { ...pay }; x.budget = amount;
        if (pay.status === 'unpaid') { if (x.paid === prev.amount) x.paid = null; }
        x.unread_client = true; (x.notif ||= {}).client = now; x.last = { at: now, from: 'SYSTEM', text: '✏️ ' + fmtSum(amount) };
      });
      await updPayMsg(s, fresh, { pay: paySnap(fresh.pay), text: payText(fresh.pay), edited_at: now });
      await bump(s, `ver:${o.id}`);
      await notifyPay(s, fresh, 'pay_upd');
      await audit(s, actor, 'pay', o.id, `изменено: ${fmtSum(amount)}, ${bank}, ${phone}`);
      return json({ ok: true, pay: fresh.pay });
    }
    if (req.method === 'PATCH') { // подтвердить / снять отметку об оплате
      if (!o.pay) return json({ error: 'no_pay' }, 404);
      const paid = !!body.paid;
      if ((o.pay.status === 'paid') === paid) return json({ ok: true, pay: o.pay });
      const now = Date.now();
      const fresh = await patchOrder(s, o.id, x => {
        x.pay.status = paid ? 'paid' : 'unpaid';
        if (paid) { x.pay.paid_at = now; x.pay.paid_by = actor.name; x.paid = x.pay.amount; }
        else { delete x.pay.paid_at; delete x.pay.paid_by; if (x.paid === x.pay.amount) x.paid = null; }
      });
      await updPayMsg(s, fresh, { pay: paySnap(fresh.pay) });
      if (paid) {
        await putSysMsg(s, fresh, 'paid', 'Оплата получена. Спасибо!');
        await patchOrder(s, o.id, x => { x.unread_client = true; (x.notif ||= {}).client = now; x.last = { at: now, from: 'SYSTEM', text: '💚 ' + fmtSum(x.pay.amount) }; });
      }
      await bump(s, `ver:${o.id}`);
      if (paid) await notifyPay(s, fresh, 'pay_ok');
      await audit(s, actor, 'pay', o.id, paid ? 'оплата подтверждена' : 'отметка об оплате снята');
      return json({ ok: true, pay: fresh.pay });
    }
  }
  if (m[2] === 'assign' && req.method === 'PATCH') {
    if (!write) return deny();
    const aid = body.id ? Number(body.id) : null;
    const arole = aid ? roleOf(aid, team) : null;
    if (aid && !(arole === 'owner' || arole === 'manager')) return json({ error: 'invalid' }, 400);
    const a = aid ? { id: aid, name: aid === ADMIN_ID ? ((await getUser(s, ADMIN_ID))?.name || 'Владелец') : team[aid].name } : null;
    const r = await patchOrder(s, o.id, x => { x.assignee = a; logEv(x, { e: 'assign', to: a?.name || null, by: actor?.name }); });
    await audit(s, actor, 'assign', o.id, a ? a.name : 'снято');
    if (a && a.id !== tu.id) { await send(a.id, `📌 Вам назначен заказ <b>#${o.id}</b> · ${esc(o.name)}`, chatKb(o.id)); await pushNt(s, a.id, { type: 'assign', order: o.id, text: `Вам назначен заказ #${o.id}` }); }
    return json(r);
  }
  if (m[2] === 'pin' && req.method === 'PATCH') {
    if (!write) return deny();
    let pinned = null;
    if (body.id) {
      const pm = await getJ(s, mkey(o.id, Number(body.id)));
      if (!pm) return json({ error: 'not_found' }, 404);
      pinned = { id: pm.id, text: (pm.text || pm.file?.name || '').slice(0, 100), internal: !!pm.internal };
    }
    await patchOrder(s, o.id, x => { if (pinned) x.pinned = pinned; else delete x.pinned; });
    await audit(s, actor, pinned ? 'pin' : 'unpin', o.id); await bump(s, `ver:${o.id}`);
    return json({ ok: true, pinned });
  }
  if (m[2] === 'review' && req.method === 'POST') {
    if (staff || o.status !== 'COMPLETED') return deny();
    const rating = Math.round(Number(body.rating));
    if (!(rating >= 1 && rating <= 5)) return json({ error: 'invalid' }, 400);
    const review = { rating, text: clip(body.text, 500), at: Date.now() }, firstReview = !o.review;
    await patchOrder(s, o.id, x => { x.review = review; });
    if (firstReview) { const cf = await getCfg(s); if (cf.wheel_on) { await grantSpin(s, o.user_id, 1).catch(() => {}); await pushNt(s, o.user_id, { type: 'wheel', text: tr((await getUser(s, o.user_id))?.lang, 'ntn_wheel') }); } } await bump(s, `ver:${o.id}`);
    for (const uid of await staffTargets(s, o)) { await send(uid, `⭐ Отзыв по заказу <b>#${o.id}</b>: ${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}${review.text ? '\n' + esc(review.text) : ''}`, chatKb(o.id)); await pushNt(s, uid, { type: 'review', order: o.id, text: `Отзыв ${rating}/5 · заказ #${o.id}` }); }
    return json({ ok: true, review });
  }
  if (m[2] === 'typing' && req.method === 'POST') {
    if (staff && !write) return json({ ok: true });
    await putJ(s, `typ:${o.id}:${side}`, Date.now()); await bump(s, `ver:${o.id}`);
    return json({ ok: true });
  }
  if (m[2] === 'react' && req.method === 'PATCH') {
    if (staff && !write) return deny();
    const key = mkey(o.id, Number(rx[2])), msg = await getJ(s, key);
    if (!msg || (msg.internal && !staff)) return json({ error: 'not_found' }, 404);
    msg.reactions ||= {};
    if (EMOJI.includes(body.emoji) && msg.reactions[tu.id] !== body.emoji) msg.reactions[tu.id] = body.emoji; else delete msg.reactions[tu.id];
    await putJ(s, key, msg);
    const mk = `mod:${o.id}`, mods = (await getJ(s, mk)) || [];
    mods.push({ id: msg.id, at: Date.now(), reactions: msg.reactions }); await putJ(s, mk, mods.slice(-40)); await bump(s, `ver:${o.id}`);
    return json({ ok: true, reactions: msg.reactions });
  }

  if (m[2] === 'tasks' && req.method === 'PATCH') {
    if (!write) return deny();
    const tasks = (Array.isArray(body.tasks) ? body.tasks : []).slice(0, 30).map(x => ({ id: clip(x.id, 12) || crypto.randomBytes(4).toString('hex'), text: clip(x.text, 120), done: !!x.done })).filter(x => x.text);
    await patchOrder(s, o.id, x => { x.tasks = tasks; });
    return json({ ok: true, tasks });
  }
  if (m[2] === 'time' && req.method === 'POST') {
    if (!write) return deny();
    let entry = null;
    const r = await patchOrder(s, o.id, x => {
      x.time_log ||= [];
      if (body.remove) x.time_log = x.time_log.filter(e => e.id !== body.remove);
      else { const min = Math.round(Number(body.minutes)); if (min >= 1 && min <= 1440) { entry = { id: crypto.randomBytes(4).toString('hex'), uid: tu.id, name: actor.name, min, note: clip(body.note, 80), at: Date.now() }; x.time_log = [...x.time_log, entry].slice(-200); } }
      x.time_total = x.time_log.reduce((a, e) => a + e.min, 0);
    });
    if (!body.remove && !entry) return json({ error: 'invalid' }, 400);
    await audit(s, actor, 'time', o.id, body.remove ? 'удалена запись' : `+${entry.min} мин`);
    return json({ time_log: r.time_log, time_total: r.time_total });
  }

  if (m[2] === 'upload' && req.method === 'POST') {
    if (staff && !write) return deny();
    if (Number(req.headers.get('content-length')) > MAX_FILE + 2048) return json({ error: 'size' }, 413);
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > MAX_FILE) return json({ error: 'size' }, 413);
    const dec = h => { try { return decodeURIComponent(req.headers.get(h) || ''); } catch { return ''; } };
    const name = clip(dec('x-file-name') || 'file', 100).replace(/[\r\n"]/g, '');
    const origType = clip(req.headers.get('x-file-type'), 100).toLowerCase() || 'application/octet-stream';
    const silent = !staff && req.headers.get('x-silent') === '1' && Date.now() - o.created_at < 600000; // файлы к только что созданной заявке
    return json(await attach(s, o, actor, buf, origType, name, clip(dec('x-caption'), 1000), { silent }));
  }

  if (m[2] === 'msgmod') { // изменить / удалить своё сообщение
    if (staff && !write) return deny();
    const key = mkey(o.id, Number(mm[2])), msg = await getJ(s, key);
    if (!msg || msg.sender_type === 'SYSTEM' || (msg.internal && !staff)) return json({ error: 'not_found' }, 404);
    const mine = staff ? msg.sender_type === 'ADMIN' && msg.sender_id === actor.uid : msg.sender_type === 'CLIENT';
    if (!mine) return deny();
    if (msg.deleted) return json({ error: 'gone' }, 410);
    const lastTxt = x => x.text ? x.text.slice(0, 80) : '📎 ' + (x.file?.name || 'file'), oldLast = lastTxt(msg), now = Date.now();
    const pushMod = async mod => { const mk = `mod:${o.id}`, mods = (await getJ(s, mk)) || []; mods.push({ id: msg.id, at: now, ...mod }); await putJ(s, mk, mods.slice(-40)); };
    if (req.method === 'PATCH') {
      if (now - msg.created_at > 48 * 3600 * 1000) return json({ error: 'too_old' }, 403);
      const text = clip(body.text, 2000);
      if (!text && !msg.file) return json({ error: 'empty' }, 400);
      if (text === msg.text) return json({ ok: true, text: msg.text, edited_at: msg.edited_at || null });
      msg.text = text; msg.edited_at = now; await putJ(s, key, msg);
      await patchOrder(s, o.id, x => {
        if (!msg.internal && x.last && x.last.from === msg.sender_type && x.last.text === oldLast) x.last = { ...x.last, text: lastTxt(msg) };
        if (x.pinned?.id === msg.id) x.pinned = { ...x.pinned, text: (msg.text || msg.file?.name || '').slice(0, 100) };
      });
      await pushMod({ text: msg.text, edited_at: now }); await bump(s, `ver:${o.id}`);
      return json({ ok: true, text: msg.text, edited_at: now });
    }
    if (msg.file?.id) await s.delete(`file:${msg.file.id}`).catch(() => {});
    msg.deleted = true; msg.deleted_at = now; msg.text = ''; delete msg.file; delete msg.reactions; await putJ(s, key, msg);
    await patchOrder(s, o.id, x => {
      if (!msg.internal && x.last && x.last.from === msg.sender_type && x.last.text === oldLast) x.last = { ...x.last, text: '🗑' };
      if (x.pinned?.id === msg.id) delete x.pinned;
    });
    await pushMod({ deleted: true }); await bump(s, `ver:${o.id}`);
    return json({ ok: true });
  }

  if (m[2] === 'messages') {
    if (req.method === 'GET') {
      const after = Number(url.searchParams.get('after')) || 0, since = Number(url.searchParams.get('since')) || 0;
      let ver = await waitVer(s, `ver:${o.id}`, url.searchParams.get('v'), Number(url.searchParams.get('wait')) || 0);
      const fo = (await getOrder(s, o.id)) || o;
      const { blobs } = await s.list({ prefix: `msg:${o.id}:` });
      const keys = blobs.map(b => b.key).filter(k => Number(k.split(':')[2]) > after).sort();
      const msgs = (await Promise.all(keys.map(k => getJ(s, k)))).filter(x => x && (staff || !x.internal));
      const flag = 'unread_' + side;
      if (role !== 'viewer' && (fo[flag] || msgs.some(x => x.sender_type !== (staff ? 'ADMIN' : 'CLIENT')))) {
        await patchOrder(s, o.id, x => { x[flag] = false; x['read_' + side + '_at'] = Date.now(); });
        ver = await bump(s, `ver:${o.id}`);
      }
      const tt = await getJ(s, `typ:${o.id}:${staff ? 'client' : 'admin'}`);
      const mods = ((await getJ(s, `mod:${o.id}`)) || []).filter(x => x.at > since);
      const fo2 = (await getOrder(s, o.id)) || fo;
      return json({ m: msgs, typing: !!tt && Date.now() - tt < 7000, mods, now: Date.now(), v: ver, st: `${fo2.status}|${fo2.reject_reason || ''}|${fo2.review ? 1 : 0}|${fo2.assignee?.id || 0}|${fo2.pay?.status || ''}|${fo2.pay?.amount || ''}`, read: staff ? fo2.read_client_at || 0 : fo2.read_admin_at || 0, pinned: pub(fo2, staff).pinned || null });
    }
    if (req.method === 'POST') {
      if (staff && !write) return deny();
      const text = clip(body.text, 2000);
      if (!text) return json({ error: 'empty' }, 400);
      const internal = !!body.internal && write;
      let reply = null;
      if (body.reply_to) { const rm = await getJ(s, mkey(o.id, Number(body.reply_to))); if (rm && (staff || !rm.internal)) reply = { id: rm.id, from: rm.sender_type, name: rm.sender_name || '', text: (rm.text || rm.file?.name || '').slice(0, 80) }; }
      const cid = clip(body.cid, 40);
      if (cid) { const ex = await getJ(s, `cid:${o.id}:${cid}`); if (ex) { const old = await getJ(s, ex.key); if (old) return json(old); } } // повторная отправка из офлайн-очереди не создаёт дубль
      const msg = await addMsg(s, o, actor, text, { internal, reply });
      if (cid) await putJ(s, `cid:${o.id}:${cid}`, { key: mkey(o.id, msg.id) });
      return json(msg);
    }
  }
  return json({ error: 'not_found' }, 404);
};

/* ---------- Автоматика по расписанию (раз в 10 минут, см. cron.mjs) ---------- */
const HOL = [{ md: '01-01', k: 'hol_ny' }, { md: '03-08', k: 'hol_w' }, { md: '01-06', k: 'hol_xm', langs: ['hy'] }];
const fmtMin = m => { m = Math.max(1, Math.round(m)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), r = m % 60; return d ? `${d} дн${h ? ' ' + h + ' ч' : ''}` : h ? `${h} ч${r ? ' ' + r + ' мин' : ''}` : `${m} мин`; };
export async function runCron(now = Date.now()) {
  const s = store(), cfg = await getCfg(s), out = { sla: 0, aband: 0, review: 0, holiday: 0 };
  const orders = await listOrders(s);
  const users = (await Promise.all((await s.list({ prefix: 'usr:' })).blobs.map(b => getJ(s, b.key)))).filter(Boolean);
  if (cfg.sla_min > 0) { // контроль скорости ответа
    const lim = cfg.sla_min * 60000; let n = 0;
    for (const o of orders) {
      if (n >= 15 || ['COMPLETED', 'REJECTED'].includes(o.status)) continue;
      let why = '';
      if (!o.first_reply_at && !o.sla_alert && now - o.created_at > lim) { why = `заявка без ответа уже ${fmtMin((now - o.created_at) / 60000)}`; await patchOrder(s, o.id, x => { x.sla_alert = now; }); }
      else if (o.unread_admin && o.last?.from === 'CLIENT' && now - o.last.at > lim && (!o.sla_msg || now - o.sla_msg > 2 * 3600000)) { why = `клиент ждёт ответа уже ${fmtMin((now - o.last.at) / 60000)}`; await patchOrder(s, o.id, x => { x.sla_msg = now; }); }
      if (!why) continue;
      n++; out.sla++;
      for (const uid of new Set([ADMIN_ID, ...(o.assignee?.id ? [o.assignee.id] : [])])) { await send(uid, `⏰ <b>Заказ #${o.id}</b> · ${esc(o.name)}: ${why}`, chatKb(o.id)); await pushNt(s, uid, { type: 'sla', order: o.id, text: `⏰ Заказ #${o.id}: ${why}` }); }
    }
  }
  if (cfg.auto_aband) { // напоминание о брошенной заявке
    let n = 0;
    for (const u of users) {
      if (n >= 20 || !u.form_at || u.aband_for === u.form_at) continue;
      const age = now - u.form_at; if (age < 3 * 3600000 || age > 3 * 86400000) continue;
      if (orders.some(o => o.user_id === u.id && o.created_at > u.form_at)) continue;
      n++; out.aband++;
      await send(u.id, tr(u.lang, 'aband'), { inline_keyboard: [[appBtn(tr(u.lang, 'new_btn'), 'new', 'success')]] });
      await putJ(s, `usr:${u.id}`, { ...u, aband_for: u.form_at });
    }
  }
  if (cfg.auto_review) { // просьба об отзыве через неделю после выполнения
    let n = 0;
    for (const o of orders) {
      if (n >= 15 || o.status !== 'COMPLETED' || o.review || o.review_asked) continue;
      const at = [...(o.history || [])].reverse().find(h => h.s === 'COMPLETED')?.at;
      if (!at || now - at < 7 * 86400000) continue;
      n++; out.review++;
      const l = users.find(u => u.id === o.user_id)?.lang || 'ru';
      await patchOrder(s, o.id, x => { x.review_asked = now; });
      await send(o.user_id, tr(l, 'review_ask', { id: o.id }), chatKb(o.id, l));
    }
  }
  if (cfg.auto_holiday) { // поздравления подписчикам в 10:00–11:00 по времени команды
    const lt = new Date(now + TZ * 3600000), md = `${String(lt.getUTCMonth() + 1).padStart(2, '0')}-${String(lt.getUTCDate()).padStart(2, '0')}`, yr = lt.getUTCFullYear(), h = HOL.find(x => x.md === md);
    if (h && lt.getUTCHours() === 10) {
      let n = 0;
      for (const u of users) {
        if (n >= 30 || !u.sub || (h.langs && !h.langs.includes(u.lang)) || u.hol?.[`${yr}-${h.md}`]) continue;
        n++; out.holiday++;
        await send(u.id, `${tr(u.lang, h.k)}\n\n${tr(u.lang, 'unsub_hint')}`);
        await putJ(s, `usr:${u.id}`, { ...u, hol: { ...(u.hol || {}), [`${yr}-${h.md}`]: 1 } });
      }
    }
  }
  if (cfg.wheel_on && cfg.wheel_push) { // колесо удачи: «ваше вращение готово» (подписчикам) и «приз скоро сгорит»
    out.wheel = 0; let n = 0; const hr = new Date(now + TZ * 3600000).getUTCHours(), cd = cfg.wheel_days * 86400000;
    for (const b of (await s.list({ prefix: 'wheel:' })).blobs) {
      if (n >= 25) break;
      const uid = Number(b.key.split(':')[1]), u = users.find(x => x.id === uid), w = await getJ(s, b.key);
      if (!u || !w) continue;
      if (u.sub && hr >= 10 && hr < 20 && w.last && now - w.last >= cd && now - w.last < 21 * 86400000 && w.rem !== w.last) {
        n++; out.wheel++;
        await wheelUpdate(s, uid, x => ({ w: { ...x, rem: x.last } }));
        await send(uid, tr(u.lang, 'wheel_ready'), { inline_keyboard: [[appBtn(tr(u.lang, 'wheel_btn'), 'wheel', 'success')]] });
      }
      for (const h of (w.hist || []).slice(0, 3)) {
        if (!h.code || n >= 25) continue;
        const pr = await getJ(s, `promo:${h.code}`);
        if (!pr || !pr.active || !pr.expires_at || pr.rem || pr.expires_at < now || pr.expires_at - now > 3 * 86400000) continue;
        n++; out.wheel++;
        const left = pr.expires_at - now, days = left > 86400000 ? `${Math.ceil(left / 86400000)} ${u.lang === 'en' ? 'd' : u.lang === 'hy' ? 'օր' : 'дн'}` : `${Math.max(1, Math.round(left / 3600000))} ${u.lang === 'en' ? 'h' : u.lang === 'hy' ? 'ժ' : 'ч'}`;
        const label = pr.perk ? (PERK[u.lang] || PERK.ru)[pr.perk] : `−${pr.percent}%`;
        await putJ(s, `promo:${h.code}`, { ...pr, rem: 1 });
        await send(uid, tr(u.lang, 'wheel_exp', { prize: label, code: h.code, days }), { inline_keyboard: [[appBtn(tr(u.lang, 'new_btn'), 'new', 'success')]] });
      }
    }
  }
  return out;
}

export default async (req) => {
  try {
    let r = await handle(req);
    const uid = uidOf.get(req);
    if (uid && r.status === 200 && (r.headers.get('content-type') || '').includes('json')) { // число непрочитанных уведомлений — в заголовке ответа
      const n = ((await getJ(store(), `nt:${uid}`)) || []).filter(x => !x.read).length;
      r = new Response(r.body, { status: 200, headers: { ...Object.fromEntries(r.headers), 'X-NT': String(n) } });
    }
    return r;
  } catch (e) { console.error(e); await send(ADMIN_ID, '⚠️ Ошибка сервера: ' + esc(e.message)); return json({ error: 'server' }, 500); }
};

export const config = { path: '/api/*' };
