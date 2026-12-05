/* MAISONAX · Служба поддержки (Mini App)
   Подключается в index.html ПЕРЕД основным скриптом. На верхнем уровне здесь только объявления функций:
   всё, что использует глобальные api / me / t / D / go и т.д., вызывается позже, когда основной скрипт уже выполнился.
   Для сотрудников (основатель / оператор): список тикетов, фильтры, переписка, быстрые ответы, передача, закрытие.
   Для клиентов: вкладка «Поддержка» — вызов оператора, чат, оценка. */

const SUP_TX = {
  ru: {
    sp_title: 'Служба поддержки', sp_tab: 'Поддержка', sp_new: 'новый ответ', sp_f_all: 'Все', sp_f_waiting: 'Ждут оператора', sp_f_active: 'В работе', sp_f_mine: 'Мои', sp_f_closed: 'Закрытые',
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
    sp_s_wait: 'Ждёт', sp_s_work: 'В работе', sp_s_rate: 'Оценка', sp_s_done: 'Закрыт',
    sp_i_client: 'Клиент', sp_i_chan: 'Канал', sp_i_page: 'Страница', sp_i_op: 'Оператор', sp_i_created: 'Создан', sp_i_rate: 'Оценка', sp_i_hand: 'Передача', sp_i_st: 'Статус',
    sp_nab_w: 'Клиент ждёт оператора', sp_nab_wc: 'Оператор скоро подключится', sp_nab_a: 'Клиент ждёт ответа', sp_ip_t: 'Диалог', sp_you: 'Вы', sp_note: 'Заметка',
    sp_h_btn: 'Мои обращения', sp_h_sub: 'История Ваших обращений', sp_h_cnt: 'Всего: {n}',
    sp_h_f_all: 'Все', sp_h_f_open: 'Открытые', sp_h_f_closed: 'Завершённые',
    sp_h_search: 'Номер или текст обращения', sp_h_none: 'Ничего не найдено', sp_h_empty: 'Обращений пока нет',
    sp_h_empty_p: 'Когда вы обратитесь в поддержку, обращение и его номер появятся здесь.', sp_h_empty_f: 'В этом разделе пусто',
    sp_h_more: 'Показать ещё', sp_h_earlier: 'Показать более ранние сообщения', sp_h_cur: 'Текущее обращение',
    sp_h_open_chat: 'Открыть чат', sp_h_untitled: 'Обращение в поддержку', sp_h_you: 'Вы', sp_h_op: 'Оператор',
    sp_h_ro: 'Обращение завершено. Переписка доступна только для чтения', sp_h_again: 'Новое обращение',
    sp_h_ref: 'По обращению #T{n}: ', sp_h_copied: '{n} скопирован', sp_h_created: 'Обращение #T{n} создано',
    sp_h_err: 'Не удалось загрузить обращения', sp_h_nf: 'Обращение не найдено', sp_h_retry: 'Повторить',
    sp_i_num: 'Номер', sp_i_taken: 'Принято в работу', sp_i_closed: 'Завершено', sp_i_rate_my: 'Ваша оценка', sp_i_msgs: 'Сообщений',
  },
  en: {
    sp_title: 'Support desk', sp_tab: 'Support', sp_new: 'new reply', sp_f_all: 'All', sp_f_waiting: 'Waiting', sp_f_active: 'In progress', sp_f_mine: 'Mine', sp_f_closed: 'Closed',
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
    sp_s_wait: 'Waiting', sp_s_work: 'In progress', sp_s_rate: 'Rating', sp_s_done: 'Closed',
    sp_i_client: 'Client', sp_i_chan: 'Channel', sp_i_page: 'Page', sp_i_op: 'Operator', sp_i_created: 'Created', sp_i_rate: 'Rating', sp_i_hand: 'Handoff', sp_i_st: 'Status',
    sp_nab_w: 'Client is waiting for an operator', sp_nab_wc: 'An operator will join shortly', sp_nab_a: 'Client is waiting for a reply', sp_ip_t: 'Chat', sp_you: 'You', sp_note: 'Note',
    sp_h_btn: 'My requests', sp_h_sub: 'Your request history', sp_h_cnt: 'Total: {n}',
    sp_h_f_all: 'All', sp_h_f_open: 'Open', sp_h_f_closed: 'Completed',
    sp_h_search: 'Number or request text', sp_h_none: 'Nothing found', sp_h_empty: 'No requests yet',
    sp_h_empty_p: 'Once you contact support, your request and its number will appear here.', sp_h_empty_f: 'Nothing in this section',
    sp_h_more: 'Show more', sp_h_earlier: 'Show earlier messages', sp_h_cur: 'Current request',
    sp_h_open_chat: 'Open chat', sp_h_untitled: 'Support request', sp_h_you: 'You', sp_h_op: 'Operator',
    sp_h_ro: 'This request is completed. The chat is read-only', sp_h_again: 'New request',
    sp_h_ref: 'Regarding #T{n}: ', sp_h_copied: '{n} copied', sp_h_created: 'Request #T{n} created',
    sp_h_err: 'Could not load your requests', sp_h_nf: 'Request not found', sp_h_retry: 'Retry',
    sp_i_num: 'Number', sp_i_taken: 'Taken to work', sp_i_closed: 'Completed', sp_i_rate_my: 'Your rating', sp_i_msgs: 'Messages',
  },
  hy: {
    sp_tab: 'Աջակցություն', sp_new: 'նոր պատասխան', sp_c_intro: 'Օգնությո՞ւն է պետք։ Կանչեք օպերատոր․ նա կպատասխանի հենց այստեղ՝ հավելվածում։', sp_c_ph0: 'Նկարագրեք ձեր հարցը (ոչ պարտադիր)', sp_call: 'Կանչել օպերատոր',
    sp_c_wait: 'Սպասեք․ օպերատորը շուտով կմիանա', sp_c_ph: 'Հաղորդագրություն օպերատորին…', sp_end: 'Ավարտել զրույցը', sp_end_q: 'Ավարտե՞լ օպերատորի հետ զրույցը։',
    sp_rate_t: 'Խնդրում ենք գնահատել աջակցության որակը', sp_rate_c: 'Մեկնաբանություն (ոչ պարտադիր)', sp_rate_go: 'Ուղարկել', sp_skip: 'Բաց թողնել',
    sp_thanks: 'Շնորհակալություն գնահատականի համար։ 💙', sp_c_rate_ph: 'Նախ գնահատեք զրույցը', sp_c_err: 'Չհաջողվեց կանչել օպերատոր։ Փորձեք ավելի ուշ', sp_c_limit: 'Չափազանց հաճախ է։ Սպասեք', sp_retry: 'Չուղարկվեց', sp_cancel: 'Չեղարկել',
    sp_s_wait: 'Սպասում է', sp_s_work: 'Ընթացքում', sp_s_rate: 'Գնահատում', sp_s_done: 'Փակված',
    sp_h_btn: 'Իմ դիմումները', sp_h_sub: 'Ձեր դիմումների պատմությունը', sp_h_cnt: 'Ընդամենը՝ {n}',
    sp_h_f_all: 'Բոլորը', sp_h_f_open: 'Բաց', sp_h_f_closed: 'Ավարտված',
    sp_h_search: 'Համար կամ տեքստ', sp_h_none: 'Ոչինչ չի գտնվել', sp_h_empty: 'Դիմումներ դեռ չկան',
    sp_h_empty_p: 'Երբ դիմեք աջակցությանը, դիմումը և նրա համարը կհայտնվեն այստեղ։', sp_h_empty_f: 'Այս բաժնում դատարկ է',
    sp_h_more: 'Ցույց տալ ավելին', sp_h_earlier: 'Ցույց տալ ավելի վաղ հաղորդագրությունները', sp_h_cur: 'Ընթացիկ դիմում',
    sp_h_open_chat: 'Բացել զրույցը', sp_h_untitled: 'Դիմում աջակցությանը', sp_h_you: 'Դուք', sp_h_op: 'Օպերատոր',
    sp_h_ro: 'Դիմումն ավարտված է։ Զրույցը միայն կարդալու համար է', sp_h_again: 'Նոր դիմում',
    sp_h_ref: '#T{n} դիմման վերաբերյալ՝ ', sp_h_copied: '{n}-ը պատճենվեց', sp_h_created: '#T{n} դիմումը ստեղծվեց',
    sp_h_err: 'Չհաջողվեց բեռնել դիմումները', sp_h_nf: 'Դիմումը չի գտնվել', sp_h_retry: 'Կրկնել',
    sp_i_num: 'Համար', sp_i_taken: 'Ընդունվել է աշխատանքի', sp_i_closed: 'Ավարտվել է', sp_i_rate_my: 'Ձեր գնահատականը', sp_i_msgs: 'Հաղորդագրություններ',
    sp_title: 'Աջակցության ծառայություն',
    sp_f_all: 'Բոլորը',
    sp_f_waiting: 'Սպասում են օպերատորի',
    sp_f_active: 'Ընթացքում',
    sp_f_mine: 'Իմները',
    sp_f_closed: 'Փակվածները',
    sp_empty: 'Այստեղ դեռ դատարկ է',
    sp_empty_w: 'Հերթում հաճախորդներ չկան',
    sp_chan_site: 'Կայք',
    sp_chan_bot: 'Բոտ',
    sp_chan_app: 'Mini App',
    sp_take: 'Վերցնել աշխատանքի',
    sp_takeover: 'Վերցնել ինձ մոտ',
    sp_transfer: 'Փոխանցել',
    sp_close: 'Փակել',
    sp_locked: 'Զրույցը վարում է՝ {n}',
    sp_locked_note: 'Դուք տեսնում եք նամակագրությունը, սակայն պատասխանել կարող է միայն՝ {n}։ Զրույցը փոխանցել կարող է նա ինքը կամ հիմնադիրը։',
    sp_ph: 'Պատասխան հաճախորդին…',
    sp_quick: 'Արագ պատասխաններ',
    sp_bot_tr: 'Հաճախորդի նամակագրությունը բոտի հետ',
    sp_tr_title: 'Փոխանցել զրույցը',
    sp_tr_to: 'Ում փոխանցել',
    sp_tr_note: 'Նշում նոր օպերատորի համար (հաճախորդը չի տեսնի)',
    sp_tr_go: 'Փոխանցել',
    sp_tr_none: 'Այլ օպերատորներ չկան',
    sp_close_q: 'Փակե՞լ զրույցը։ Հաճախորդին կառաջարկվի գնահատել աջակցությունը։',
    sp_close_go: 'Փակել զրույցը',
    sp_e_taken: 'Զրույցն արդեն վարում է՝ {n}',
    sp_e_closed: 'Զրույցն արդեն փակված է',
    sp_e_same: 'Զրույցն արդեն այս օպերատորի մոտ է',
    sp_e_gen: 'Չհաջողվեց։ Փորձեք կրկին',
    sp_ok_take: 'Դուք միացել եք զրույցին',
    sp_ok_tr: 'Զրույցը փոխանցվեց՝ {n}',
    sp_ok_close: 'Զրույցը փակվեց',
    sp_back: 'Ցանկին',
    sp_await: 'սպասում է պատասխանի',
    sp_banner_w: 'սպասում են՝ {n}',
    sp_banner_a: 'իմները՝ {n}',
    sp_rating: 'Գնահատական՝ {v}/5',
    sp_sys_hand: 'Փոխանցում',
    sp_i_client: 'Հաճախորդ',
    sp_i_chan: 'Ալիք',
    sp_i_page: 'Էջ',
    sp_i_op: 'Օպերատոր',
    sp_i_created: 'Ստեղծվել է',
    sp_i_rate: 'Գնահատական',
    sp_i_hand: 'Փոխանցում',
    sp_i_st: 'Կարգավիճակ',
    sp_nab_w: 'Հաճախորդը սպասում է օպերատորի',
    sp_nab_wc: 'Օպերատորը շուտով կմիանա',
    sp_nab_a: 'Հաճախորդը սպասում է պատասխանի',
    sp_ip_t: 'Զրույց',
    sp_you: 'Դուք',
    sp_note: 'Նշում',
  },
};

const SUP_CSS = `
.sp-banner{flex:none;display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;border-radius:16px;cursor:pointer;
  background:linear-gradient(135deg,rgba(var(--a1),.14),rgba(var(--a3),.12));border:1px solid rgba(var(--a1),.32);color:var(--text);margin-bottom:10px;position:relative;overflow:hidden}
.sp-banner svg.ic{width:22px;height:22px;color:var(--cyan);flex:none}
.sp-banner b{display:block;font-weight:800;letter-spacing:.02em}.sp-banner small{display:block;color:var(--muted);font-family:var(--mono);font-size:.68rem;letter-spacing:.06em;margin-top:2px}
.sp-banner .n{margin-left:auto;min-width:26px;height:26px;border-radius:13px;padding:0 8px;display:grid;place-items:center;font:800 .78rem var(--mono);background:var(--new);color:#1a1400;box-shadow:0 0 14px rgba(255,216,77,.5)}
.sp-banner .n[hidden]{display:none}
.sp-h{display:flex;align-items:center;gap:12px;margin:2px 0 14px}.sp-h h3{font-size:1.25rem;line-height:1.2;margin:0}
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
.sp-quick{flex:none;display:flex;gap:6px;overflow-x:auto;padding:8px 10px 0;background:rgba(var(--bg-rgb),.92)}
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
.msg.hit{outline:1px solid rgba(var(--a1),.65);outline-offset:1px}
body.kb #bn .path,body.kb #bn .sp-lock{display:none}
.sp-bn{display:flex;flex-direction:column;gap:6px}
.sp-ipa{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.sp-ipa .btn{width:100%}
.sp-tr2{margin-top:14px;border:1px solid var(--line);border-radius:14px;background:rgba(255,255,255,.03);padding:10px 12px;font-size:.82rem;color:var(--muted);line-height:1.5}
.sp-tr2 b{display:block;font:700 .66rem var(--mono);letter-spacing:.1em;text-transform:uppercase;margin-bottom:6px}
.msg.g.sp-err{margin-top:0}
/* --- «Мои обращения» --- */
.sp-banner .n.c{background:rgba(var(--a1),.12);color:var(--cyan);box-shadow:none;border:1px solid var(--line)}
.sp-banner .chv{margin-left:auto;display:flex;align-items:center;gap:8px;flex:none}.sp-banner .chv svg.ic{width:16px;height:16px;color:var(--muted)}
.sp-banner .chv .n{margin-left:0}
.sp-hh{flex:none;display:flex;align-items:center;gap:10px;margin:0 0 10px}
.sp-hh .tt{flex:1;min-width:0}.sp-hh h3{font-size:1.1rem;line-height:1.2}.sp-hh small{display:block;color:var(--muted);font-family:var(--mono);font-size:.66rem;letter-spacing:.06em;margin-top:2px}
.sp-hs{margin-bottom:8px}
.sp-pin{font-family:var(--mono);font-size:.64rem;letter-spacing:.14em;text-transform:uppercase;color:var(--cyan);margin:2px 2px 0;display:flex;align-items:center;gap:6px}
.sp-hc{text-align:left;width:100%}
.sp-hc.cur{border-color:rgba(var(--a1),.55);box-shadow:0 0 24px rgba(var(--a1),.16)}
.sp-hc .ttl{font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-hc .row .sub{flex:none}
.sp-hc .num .oi{margin-left:2px}
.sp-hc .go{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px;padding-top:8px;border-top:1px dashed rgba(var(--a1),.25);color:var(--cyan);font:700 .72rem var(--mono);letter-spacing:.08em;text-transform:uppercase}
.sp-hc .go svg.ic{width:16px;height:16px}
.sp-hc .tag.rt{color:var(--new);border-color:rgba(255,216,77,.4)}
.sp-more{margin-top:4px}
.sp-ro{flex:none;display:flex;flex-direction:column;gap:10px;padding:10px 12px calc(10px + var(--sab,0px));border-top:1px solid rgba(var(--a1),.1)}
.sp-ro small{display:flex;align-items:center;gap:6px;justify-content:center;color:var(--muted);font-size:.74rem;text-align:center;line-height:1.35}
.sp-ro small svg.ic{width:14px;height:14px;flex:none}
.sp-ro .ra{display:flex;gap:8px}.sp-ro .ra .btn{flex:1;padding:.8rem .6rem;font-size:.82rem;letter-spacing:.03em}
.sp-cpy{display:inline-flex;align-items:center;gap:7px;background:none;border:0;padding:0;color:var(--cyan);font:700 .88rem var(--mono);letter-spacing:.05em;cursor:pointer}
.sp-cpy svg.ic{width:14px;height:14px}
.sp-err2{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:30px 14px;color:var(--muted);font-size:.9rem}
.sp-err2 .btn{max-width:220px}
.sp-st5{color:var(--new);letter-spacing:.1em}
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
  const id = window.__supOpen; window.__supOpen = null;
  if (me.staff) return id && id !== 'my' ? supTicket(id) : supList();
  if (id === 'my') return supHistory(); // ссылка #support=my из бота (/mytickets)
  return /^[a-z0-9]{6,16}$/.test(id || '') ? supHistoryTicket(id) : supClient();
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
  main.innerHTML = `<div class="sp-h"><button class="ib" id="sp-back" type="button" aria-label="${esc(t('sp_back'))}">${ic('back')}</button><h3>${t('sp_title')}</h3></div><div class="sp-fil" id="spf"></div><div class="lst" id="spl"><div class="skel"></div><div class="skel"></div></div>`;
  $('#sp-back').onclick = () => go('orders');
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
// отправка файла в чат поддержки: проценты, отмена, защита от «зависания» сети — как uploadFile в чате заказа
function supUploadFile(url, f, extra = {}, onProgress, ctl) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest(); let failed = false, stall = 0;
    x.open('POST', '/api' + url);
    x.setRequestHeader('X-Init-Data', tg?.initData || ''); x.setRequestHeader('X-File-Name', encodeURIComponent(f.name)); x.setRequestHeader('X-File-Type', f.type || 'application/octet-stream');
    x.setRequestHeader('Content-Type', 'application/octet-stream'); // сервер читает тело как файл, даже если это .json
    for (const [k, v] of Object.entries(extra)) x.setRequestHeader(k, v);
    const fail = () => { failed = true; x.abort(); };
    const arm = () => { clearTimeout(stall); stall = setTimeout(fail, 20000); };
    const done = () => { clearTimeout(stall); window.removeEventListener('offline', fail); };
    window.addEventListener('offline', fail); arm();
    x.upload.onprogress = (e) => { arm(); if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
    x.onload = () => { done(); resolve({ ok: x.status >= 200 && x.status < 300, status: x.status, json: async () => JSON.parse(x.responseText || 'null') }); };
    x.onerror = x.ontimeout = () => { done(); reject(new Error('network')); };
    x.onabort = () => { done(); reject(failed ? new Error('network') : Object.assign(new Error('cancelled'), { cancelled: true })); };
    x.timeout = 120000; if (ctl) ctl.abort = () => x.abort();
    x.send(f);
  });
}
const supClip = () => `<button class="btn clip" id="clip" type="button" aria-label="${esc(t('c_attach'))}">${ic('clip')}</button><input type="file" id="file" hidden>`;

function supConv(o) {
  // o: { url(after, v, wait), post(text, cid) -> Promise, mine(m) -> bool, onData(r), canSend() -> bool, uploadUrl — адрес отправки файлов }
  const chat = $('#chat'), seen = new Set(), pend = new Map();
  let last = 0, ver = 0, busy = false, lastAct = Date.now(), lastDay = '', stop = false, grp = null;
  const fab = $('#fab'), syncFab = () => { if (fab) fab.hidden = chat.dataset.stick === '1'; };
  const toBottom = () => { chat.scrollTop = chat.scrollHeight; chat.dataset.stick = '1'; syncFab(); };
  chat.addEventListener('scroll', () => { chat.dataset.stick = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80 ? '1' : '0'; syncFab(); }, { passive: true });
  if (fab) fab.onclick = toBottom;
  window.__onVp = () => { if (chat.dataset.stick === '1') chat.scrollTop = chat.scrollHeight; };
  const day = (ms) => { if (dayKey(ms) !== lastDay) { lastDay = dayKey(ms); grp = null; chat.insertAdjacentHTML('beforeend', `<div class="day">${dayLabel(ms)}</div>`); } };
  const add = (m) => {
    if (seen.has(m.id)) return; seen.add(m.id); last = Math.max(last, m.id); lastAct = Date.now();
    chat.querySelector('.empty')?.remove();
    if (m.cid && pend.has(m.cid)) { pend.get(m.cid).remove(); pend.delete(m.cid); }
    day(m.ts);
    const el = document.createElement('div');
    if (m.from === 'system') {
      grp = null; el.className = 'sp-sys' + (m.internal ? ' int' : ''); el.textContent = (m.internal ? '↪ ' : '') + m.text;
    } else {
      const mine = o.mine(m), key = (mine ? 'me' : 'them') + ':' + (m.from === 'client' ? 'c' : (m.opId || m.op || 'o')), g = grp && grp.key === key && m.ts - grp.ts < 120000;
      grp = { key, ts: m.ts };
      el.className = 'msg ' + (mine ? 'me' : 'them') + (g ? ' g' : ''); el.dataset.id = m.id;
      el.dataset.s = key; el.dataset.at = m.ts;
      el.innerHTML = (mine || !m.op && m.from === 'client' && !o.showClient ? '' : `<div class="nm">${esc(m.from === 'client' ? o.clientName || '' : m.op || '')}</div>`) + (m.file ? '<div class="att"></div>' : '') + supHl(m.text) + `<small>${hm(m.ts)}</small>`;
    }
    chat.appendChild(el);
    if (m.file && m.from !== 'system') { // вложение: фото/видео/голос/PDF/файл — тот же вывод, что в чате заказа
      renderFile(m.file, el.querySelector('.att'), chat);
      if (m.file.type.startsWith('image/') && !m.text) { el.classList.add('imgonly'); mosaic(chat); }
    }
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
  const sendFile = (file, caption) => {
    if (!o.canSend() || !o.uploadUrl) return;
    const cid = newCid(), el = document.createElement('div'); el.className = 'msg me pend upl'; el.dataset.cid = cid;
    chat.querySelector('.empty')?.remove(); chat.appendChild(el); pend.set(cid, el); toBottom();
    const ctl = {}; let cancelled = false;
    const gone = () => { pend.delete(cid); el.remove(); };
    const paint = (state, pct = 0) => {
      el.innerHTML = state === 'fail'
        ? `<div class="uname">${ic('file', 's')} ${esc(file.name)}</div><div class="ust bad">${t('c_file_fail')}</div><div class="uact"><button type="button" data-a="retry">${t('retry')}</button><button type="button" data-a="x" aria-label="cancel">${ic('close', 's')}</button></div>`
        : `<div class="uname">${ic('file', 's')} ${esc(file.name)} <small>${sizeStr(file.size)}</small></div><div class="bar"><i style="width:${pct}%"></i></div><div class="uact"><span class="ust">${state === 'prep' ? t('up_prep') : t('up_sending', { p: pct })}</span><button type="button" data-a="x" aria-label="cancel">${ic('close', 's')}</button></div>`;
      el.querySelector('[data-a=x]').onclick = () => { cancelled = true; ctl.abort?.(); gone(); };
      el.querySelector('[data-a=retry]')?.addEventListener('click', run);
    };
    const run = async () => {
      cancelled = false; paint('prep');
      try {
        const f = await prepFile(file); if (cancelled) return;
        if (f.size > MAX_FILE) { gone(); toast(t('f_big'), 'error'); return; }
        paint('send', 0);
        const r = await supUploadFile(o.uploadUrl, f, { 'X-Caption': encodeURIComponent(caption), 'X-Cid': cid }, (p) => { const b = el.querySelector('.bar i'); if (b) b.style.width = p + '%'; const s = el.querySelector('.ust'); if (s) s.textContent = t('up_sending', { p }); }, ctl);
        if (!r.ok) { let e = '', by; try { const j0 = await r.json(); e = j0?.error || ''; by = j0?.by?.name; } catch {} if (r.status === 413 || e === 'size') { gone(); toast(t('f_big'), 'error'); return; } if (r.status === 429 || e === 'rate') { gone(); toast(supErr({ message: 'rate' }), 'error'); return; } if (e && e !== 'server') { gone(); toast(supErr({ message: e }, by), 'error'); poll(true); return; } throw new Error('http'); }
        const j = await r.json(); lastAct = Date.now();
        const ta = $('#txt'); if (caption && ta && ta.value.trim() === caption) { ta.value = ''; ta.style.height = ''; }
        if (j?.msg) add(j.msg); // add убирает «ожидающую» плашку по cid
        else { await poll(true); if (el.isConnected) gone(); }
        toBottom();
      } catch (err) { if (err.cancelled || cancelled) return; paint('fail'); toast(t('c_file_fail'), 'error'); }
    };
    run();
  };
  const bindInput = () => {
    const ta = $('#txt'); if (!ta) return;
    const clip = $('#clip'), fi = $('#file');
    if (clip && fi) { clip.onclick = () => fi.click(); fi.onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) sendFile(f, ta.value.trim()); }; }
    $('#go').addEventListener('pointerdown', (e) => e.preventDefault());
    $('#go').onclick = () => send(ta);
    ta.addEventListener('input', () => { lastAct = Date.now(); ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 110) + 'px'; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) { e.preventDefault(); send(ta); } });
  };
  window.__tick = () => poll(true);
  return { poll, add, bindInput, toBottom, stopAll: () => { stop = true; }, run: async () => { await poll(true); addTimer(() => poll(false), () => (Date.now() - lastAct < 300000 ? 3000 : 12000)); } };
}

/* ================= ОБЩАЯ ОБОЛОЧКА ЧАТА =================
   Та же шапка (.chead), индикатор шагов (.path), панель «i» (.ipanel), поиск и кнопка «вниз», что и в чате заказа:
   при открытом чате шапка и меню приложения скрываются (#app:has(.chead)), клавиатура не сдвигает вёрстку. */
const SUP_STEPS = [['sp_s_wait', 'clock'], ['sp_s_work', 'play'], ['sp_s_rate', 'star'], ['sp_s_done', 'okc']];
const supIx = (T) => (T.status === 'waiting' ? 0 : T.status === 'active' ? 1 : T.status === 'rating' ? 2 : 4);
const supBadge = (T) => `<span class="badge ${T.status === 'waiting' ? 'NEW' : T.status === 'active' ? 'IN_PROGRESS' : 'COMPLETED'}">${esc(t(SUP_STEPS[Math.min(supIx(T), 3)][0]))}</span>`;
const supPath = (T) => { const ix = supIx(T); return `<div class="path"><div class="tr"><i class="fill" style="--p:${Math.min(ix, 3)}"></i>${SUP_STEPS.map(([k, i], n) => `<div class="s ${n < ix ? 'ok' : n === ix ? 'now' : ''}"><div class="d">${ic(i)}</div>${t(k)}</div>`).join('')}</div></div>`; };
const supMd = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); // бот-ассистент иногда присылает **жирный** — показываем как жирный
const supShell = () => `<div class="chead" id="sph"></div><div id="bn"></div>
  <div class="chatcard"><div class="csearch" id="cs" hidden><input id="cs-i" placeholder="${esc(t('c_search'))}"><small id="cs-n"></small><button id="cs-p" type="button" aria-label="prev">${ic('up')}</button><button id="cs-x" type="button" aria-label="next">${ic('down')}</button></div>
    <div class="cwrap"><div class="chat" id="chat" data-stick="1"><div class="empty">${t('c_empty')}</div></div><button class="fab" id="fab" type="button" hidden aria-label="down">${ic('down')}</button></div>
    <div class="nab" id="na" hidden></div><div class="sp-quick" id="spq" hidden></div><div class="send" id="spsend"></div></div>
  <div class="ipanel" id="ip" hidden><div class="ip-in"><div class="ip-h"><span class="num">${t('sp_ip_t')}</span><button class="ib" id="ip-x" type="button" aria-label="close">${ic('close')}</button></div><div id="ip-b"></div></div></div>`;
function supSearch() { // поиск по сообщениям чата; возвращает функцию «показать/скрыть строку поиска»
  const box = $('#cs'), inp = $('#cs-i'), cnt = $('#cs-n'); let hits = [], cur = -1;
  const show = () => {
    cnt.textContent = hits.length ? `${cur + 1}/${hits.length}` : inp.value.trim() ? t('c_none') : '';
    const e = hits[cur]; if (e) { e.scrollIntoView({ block: 'center' }); e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 900); }
  };
  const run = () => {
    const q = inp.value.trim().toLowerCase(); $$('#chat .msg.hit').forEach((x) => x.classList.remove('hit'));
    hits = q ? $$('#chat .msg').filter((x) => x.textContent.toLowerCase().includes(q)) : []; hits.forEach((x) => x.classList.add('hit')); cur = hits.length - 1; show();
  };
  inp.oninput = run;
  $('#cs-p').onclick = () => { if (hits.length) { cur = (cur - 1 + hits.length) % hits.length; show(); } };
  $('#cs-x').onclick = () => { if (hits.length) { cur = (cur + 1) % hits.length; show(); } };
  return () => { box.hidden = !box.hidden; if (box.hidden) { inp.value = ''; run(); } else inp.focus(); };
}
function supPanel() { // панель «i»: открывается снизу, закрывается крестиком и тапом по фону
  const ip = $('#ip'); $('#ip-x').onclick = () => { ip.hidden = true; }; ip.addEventListener('click', (e) => { if (e.target === ip) ip.hidden = true; });
  return { open: () => { document.activeElement?.blur?.(); ip.hidden = false; }, close: () => { ip.hidden = true; }, isOpen: () => !ip.hidden };
}
const supRow = (k, v) => (v ? `<dt>${t(k)}</dt><dd>${v}</dd>` : '');
const supAvatar = (c) => `<div class="cav"${c.uid ? ` data-uid="${c.uid}"` : ''} style="background:${avBg({ user_id: c.uid, name: c.name })}">${esc((String(c.name || '?').trim()[0] || '?').toUpperCase())}</div>`;

/* ================= ТИКЕТ (сотрудники) ================= */
async function supTicket(id) {
  clearTimers(); window.__tick = null;
  const main = $('#main'); main.className = 'chatmode';
  main.innerHTML = supShell();
  window.__fit?.();
  const goBack = () => { window.__back = null; supList(); };
  window.__back = goBack; tg?.BackButton?.show();
  let T = null, quick = [], ops = [], qOpen = false, mounted = false, hsig = '', bsig = '';
  const isMine = () => T?.assignee?.id === me.id, isLive = () => T && (T.status === 'waiting' || T.status === 'active');
  const canSend = () => isLive() && (!T.assignee || isMine());
  const canManage = () => isLive() && (!T.assignee || isMine() || me.sp_role === 'founder');
  const toggleSearch = supSearch(), panel = supPanel();
  const conv = supConv({
    url: (after, v, wait) => `/support/tickets/${id}?after=${after}&v=${v}&wait=${wait}`,
    post: (text, cid) => api(`/support/tickets/${id}/reply`, { method: 'POST', body: { text, cid } }), uploadUrl: `/support/tickets/${id}/upload`,
    mine: (m) => m.from === 'operator' && m.opId === me.id, canSend, showClient: false,
    get clientName() { return T?.client?.name; },
    onData: (r) => { T = r.t; quick = r.quick || quick; paintAll(); },
  });
  const act = async (path, body, okMsg) => {
    try { const r = await api(`/support/tickets/${id}/${path}`, { method: 'POST', body }); T = r.t; paintAll(); conv.poll(true); if (okMsg) toast(okMsg, 'success'); return r; }
    catch (e) {
      let by = ''; if (String(e.message) === 'taken') { try { const r = await api(`/support/tickets/${id}`); T = r.t; by = T.assignee?.name; paintAll(); } catch {} }
      toast(supErr(e, by), 'error'); return null;
    }
  };
  const take = (force) => act('take', force ? { force: true } : {}, t('sp_ok_take'));

  function paintHead() {
    const h = $('#sph'); if (!h || !T) return;
    const fin = !isLive() ? '' : !T.assignee ? 'take' : canManage() ? 'close' : '';
    const sg = JSON.stringify([T.client, T.status, T.assignee?.id, T.assignee?.name, T.num, T.channel, fin, L]); if (sg === hsig) return; hsig = sg;
    const lb = fin ? t(fin === 'take' ? 'sp_take' : 'sp_close') : '';
    h.innerHTML = `<button class="ib" id="back" type="button" aria-label="${esc(t('sp_back'))}">${ic('back')}</button>${supAvatar(T.client)}<div class="ct"><b>${esc(T.client.name || '—')}</b><div class="csub">${supBadge(T)}<span class="sv">#T${T.num} · ${esc(t('sp_chan_' + T.channel))}${T.assignee ? ' · ' + esc(T.assignee.name) : ''}</span></div></div><button class="ib" id="sbtn" type="button" aria-label="${esc(t('c_search'))}">${ic('search')}</button><button class="ib" id="ibtn" type="button" aria-label="info">${ic('info')}</button>${fin ? `<button class="ib fin" id="fbtn" type="button" aria-label="${esc(lb)}" title="${esc(lb)}">${ic('check')}</button>` : ''}`;
    if (T.client.uid) loadAvatars(h);
  }
  function paintBn() {
    const b = $('#bn'); if (!b || !T) return;
    const other = isLive() && T.assignee && !isMine();
    const sg = JSON.stringify([T.status, T.assignee?.id, T.handoff, T.rating, other, L]); if (sg === bsig) return; bsig = sg;
    let h = supPath(T);
    if (T.handoff && T.status === 'active') h += `<div class="sp-lock" style="border-style:solid">↪ ${esc(T.handoff.from || '—')} → ${esc(T.assignee?.name || '—')}${T.handoff.note ? ` · ${esc(T.handoff.note)}` : ''}</div>`;
    if (other) h += `<div class="sp-lock">${esc(t('sp_locked_note', { n: T.assignee.name }))}</div>`;
    if (!isLive() && T.rating?.value) h += `<div class="sp-lock" style="border-style:solid;color:var(--text)">${esc(t('sp_rating', { v: T.rating.value }))}${T.rating.comment ? ' · ' + esc(T.rating.comment) : ''}</div>`;
    b.innerHTML = h;
  }
  function paintNab() {
    const n = $('#na'); if (!n || !T) return;
    const show = T.status === 'waiting' && !T.assignee; n.hidden = !show; if (!show) return;
    n.classList.toggle('over', Date.now() - T.created_at > 300000);
    n.innerHTML = `<div class="ico">${ic('user')}</div><div class="tx"><b>${t('sp_nab_w')}</b><small>${esc(ago(T.created_at))}</small></div><div class="go"><span class="p" role="button" data-a="take">${t('sp_take')}</span></div>`;
  }
  function paintSend() {
    const s = $('#spsend'); if (!s || !T) return;
    if (!isLive()) { s.hidden = true; $('#spq').hidden = true; return; }
    s.hidden = false;
    const can = canSend(), has = s.querySelector('#txt');
    if (has && has.disabled === !can) return; // перерисовываем поле ввода только при смене прав — чтобы не терять набранный текст
    const val = has ? has.value : '';
    s.innerHTML = `${T.channel === 'app' ? supClip() : ''}<button class="btn tpl ${qOpen ? 'on' : ''}" id="sp-q" type="button" aria-label="${esc(t('sp_quick'))}" ${can ? '' : 'disabled'}>${ic('bolt')}</button><textarea id="txt" rows="1" maxlength="1000" enterkeyhint="send" ${can ? '' : 'disabled'} placeholder="${esc(can ? t('sp_ph') : t('sp_locked', { n: T.assignee?.name || '' }))}">${esc(val)}</textarea><button class="btn" id="go" type="button" aria-label="send" ${can ? '' : 'disabled'}>${ic('send')}</button>`;
    conv.bindInput();
    $('#sp-q').addEventListener('pointerdown', (e) => e.preventDefault());
    $('#sp-q').onclick = () => {
      qOpen = !qOpen; $('#sp-q').classList.toggle('on', qOpen); const q = $('#spq'); q.hidden = !qOpen;
      q.innerHTML = quick.map((x, i) => `<button type="button" data-i="${i}">${esc(x.title)}</button>`).join('');
      $$('#spq button').forEach((b) => b.onclick = () => { const ta = $('#txt'); ta.value = quick[+b.dataset.i].text; ta.focus(); ta.dispatchEvent(new Event('input')); });
      setTimeout(() => window.__onVp?.(), 30);
    };
    if (!qOpen) $('#spq').hidden = true;
  }
  function paintInfo() {
    const b = $('#ip-b'); if (!b || !T) return;
    const mine = isMine(), other = T.assignee && !mine, founder = me.sp_role === 'founder';
    const page = T.page ? esc(String(T.page).replace(/^https?:\/\//, '').slice(0, 60)) : '';
    const hand = T.handoff && T.status === 'active' ? `${esc(T.handoff.from || '—')} → ${esc(T.assignee?.name || '—')}${T.handoff.note ? `<br>${esc(T.handoff.note)}` : ''}` : '';
    const rate = T.rating?.value ? `⭐ ${T.rating.value}/5${T.rating.comment ? '<br>' + esc(T.rating.comment) : ''}` : '';
    b.innerHTML = `<dl class="info">${supRow('sp_i_st', esc(T.status_text))}${supRow('sp_i_client', supWho(T.client))}${supRow('sp_i_chan', esc(t('sp_chan_' + T.channel)) + (T.client.lang ? ' · ' + esc(String(T.client.lang).toUpperCase()) : ''))}${supRow('sp_i_page', page)}${supRow('sp_i_op', T.assignee ? esc(T.assignee.name) : '')}${supRow('sp_i_hand', hand)}${supRow('sp_i_created', `${esc(dayLabel(T.created_at))}, ${hm(T.created_at)}`)}${supRow('sp_i_rate', rate)}</dl>
      ${isLive() ? `<div class="sp-ipa">${!T.assignee ? `<button class="btn" id="ip-take" type="button">${t('sp_take')}</button>` : other && founder ? `<button class="btn" id="ip-tf" type="button">${ic('bolt', 's')} ${t('sp_takeover')}</button>` : ''}${canManage() ? `<button class="btn line" id="ip-tr" type="button">${t('sp_transfer')}</button><button class="btn danger" id="ip-cl" type="button">${t('sp_close')}</button>` : ''}</div>` : ''}`;
    $('#ip-take')?.addEventListener('click', () => { panel.close(); take(false); });
    $('#ip-tf')?.addEventListener('click', () => { panel.close(); take(true); });
    $('#ip-tr')?.addEventListener('click', () => { panel.close(); openTransfer(); });
    $('#ip-cl')?.addEventListener('click', () => { panel.close(); openClose(); });
  }
  function mountTr() { // переписка клиента с ботом — сворачиваемый блок в начале чата
    if (mounted || !T) return; mounted = true;
    if (T.transcript?.length) $('#chat').insertAdjacentHTML('afterbegin', `<details class="sp-tr" style="margin:0 0 6px"><summary>${t('sp_bot_tr')}</summary><div>${T.transcript.map((x) => `${x[0] === 'me' ? '👤' : '🤖'} ${supMd(x[1])}`).join('<br>')}</div></details>`);
  }
  function paintAll() { paintHead(); paintBn(); paintNab(); paintSend(); mountTr(); if (panel.isOpen()) paintInfo(); }

  $('#sph').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !T) return;
    if (b.id === 'back') goBack();
    else if (b.id === 'sbtn') toggleSearch();
    else if (b.id === 'ibtn') { paintInfo(); panel.open(); }
    else if (b.id === 'fbtn') { if (!T.assignee) take(false); else openClose(); }
  });
  $('#na').addEventListener('click', (e) => { if (e.target.closest('[data-a="take"]')) take(false); });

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
  SUP.cleanup?.(); SUP.cleanup = null; clearTimers(); window.__tick = null; tg?.BackButton?.hide();
  const main = $('#main'); main.className = ''; window.__fit?.();
  let r;
  try { r = await api('/support/my?h=1'); } catch (e) { return errorScreen(errKind(e) === 'network' ? 'network' : 'session', () => supClient()); }
  if (!r.ticket) return supCall(main, { hist: r.hist });
  supChat(main);
}
/* кнопка «Мои обращения»: тот же вид, что у баннера сотрудников; n — число обращений (если известно) */
const supHistBtn = (n) => `<button class="sp-banner" id="sp-hbtn" type="button" style="margin:12px 0 0">${ic('journal')}<span><b>${t('sp_h_btn')}</b><small>${t('sp_h_sub')}</small></span><span class="chv"><span class="n c" id="sp-hn" ${n ? '' : 'hidden'}>${n || 0}</span>${ic('chev')}</span></button>`;
function supCall(main, opts = {}) {
  SUP.cleanup?.(); SUP.cleanup = null; window.__back = null; tg?.BackButton?.hide(); main.className = ''; window.__fit?.();
  main.innerHTML = `<div class="card sp-call"><h3>${t('sp_tab')}</h3><p>${t('sp_c_intro')}</p><textarea id="sp-first" maxlength="1000" placeholder="${esc(t('sp_c_ph0'))}">${esc(opts.ref ? t('sp_h_ref', { n: opts.ref }) : '')}</textarea><button class="btn" id="sp-call" type="button">${ic('chat', 's')} ${t('sp_call')}</button></div>${supHistBtn(opts.hist)}`;
  $('#sp-hbtn').onclick = () => supHistory();
  const setCnt = (n) => { const b = $('#sp-hn'); if (b && n != null) { b.textContent = n; b.hidden = !n; } };
  if (opts.hist === undefined) api('/support/my?h=1').then((r) => { if (!r.ticket) setCnt(r.hist); }).catch(() => {}); // число обращений подгружается, если экран открыт не из supClient
  if (opts.ref) { const ta = $('#sp-first'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  $('#sp-call').onclick = async () => {
    const b = $('#sp-call'); b.disabled = true;
    try { const r = await api('/support/call', { method: 'POST', body: { text: $('#sp-first').value.trim() } }); if (r.ticket?.num && !r.existing) toast(t('sp_h_created', { n: r.ticket.num }), 'success'); supChat(main); }
    catch (e) { b.disabled = false; toast(String(e.message) === 'rate' ? t('sp_c_limit') : t('sp_c_err'), 'error'); }
  };
}
function supChat(main) {
  clearTimers(); main.className = 'chatmode';
  main.innerHTML = supShell();
  window.__fit?.();
  const goBack = () => { window.__back = null; go('orders'); };
  window.__back = goBack;
  let T = null, rateShown = false, fin = false, hsig = '', ackAt = 0;
  const ack = () => { // чат на экране: подтверждаем прочтение (гасит точку на вкладке «Поддержка»)
    const at = T?.unread_at; if (!at || at === ackAt || tab !== 'sup' || document.hidden) return;
    ackAt = at; api('/support/read', { method: 'POST', body: { at } }).catch(() => { ackAt = 0; });
  };
  const isLive = () => T && (T.status === 'waiting' || T.status === 'active');
  const toggleSearch = supSearch(), panel = supPanel();
  const conv = supConv({
    url: (after, v, wait) => `/support/my?after=${after}&v=${v}&wait=${wait}`,
    post: (text, cid) => api('/support/send', { method: 'POST', body: { text, cid } }), uploadUrl: '/support/upload',
    mine: (m) => m.from === 'client', canSend: () => isLive(), showClient: true,
    onData: (r) => {
      if (fin) return;
      if (!r.ticket) { fin = true; conv.stopAll(); clearTimers(); return supCall($('#main')); }
      T = r.ticket; paintAll(); ack(); if (T.status === 'rating') showRate();
    },
  });
  const endChat = () => {
    const sh = sheet(`<h3>${t('sp_end')}</h3><p style="color:var(--muted);font-size:.9rem;margin:6px 0 14px">${t('sp_end_q')}</p><div class="acts"><button class="btn ghost" id="sp-no" type="button">${t('sp_cancel')}</button><button class="btn danger" id="sp-go" type="button">${t('sp_end')}</button></div>`, { center: true });
    sh.el.querySelector('#sp-no').onclick = () => sh.close();
    sh.el.querySelector('#sp-go').onclick = async () => { sh.el.querySelector('#sp-go').disabled = true; try { await api('/support/close', { method: 'POST', body: {} }); } catch {} sh.close(); conv.poll(true); };
  };
  function paintHead() {
    const h = $('#sph'); if (!h || !T) return;
    const sg = JSON.stringify([T.status, T.operator, T.num, L]); if (sg === hsig) return; hsig = sg;
    h.innerHTML = `<button class="ib" id="back" type="button" aria-label="back">${ic('back')}</button><div class="cav">M</div><div class="ct"><b>#T${T.num} · ${t('sp_tab')}</b><div class="csub">${supBadge(T)}<span class="sv">${esc(T.operator || '')}</span></div></div><button class="ib" id="sbtn" type="button" aria-label="${esc(t('c_search'))}">${ic('search')}</button><button class="ib" id="hbtn" type="button" aria-label="${esc(t('sp_h_btn'))}" title="${esc(t('sp_h_btn'))}">${ic('journal')}</button><button class="ib" id="ibtn" type="button" aria-label="info">${ic('info')}</button>`;
  }
  function paintBn() { const b = $('#bn'); if (!b || !T) return; const sg = T.status; if (b.dataset.sg === sg) return; b.dataset.sg = sg; b.innerHTML = supPath(T); }
  function paintNab() {
    const n = $('#na'); if (!n || !T) return; const show = T.status === 'waiting'; n.hidden = !show; if (!show) return;
    n.innerHTML = `<div class="ico">${ic('clock')}</div><div class="tx"><b>${t('sp_c_wait')}</b></div>`;
  }
  function paintSend() {
    const s = $('#spsend'); if (!s || !T) return;
    const can = isLive(), has = s.querySelector('#txt');
    if (has && has.disabled === !can) return;
    const val = has ? has.value : '';
    s.innerHTML = `${supClip()}<textarea id="txt" rows="1" maxlength="1000" enterkeyhint="send" ${can ? '' : 'disabled'} placeholder="${esc(can ? t('sp_c_ph') : t('sp_c_rate_ph'))}">${esc(val)}</textarea><button class="btn" id="go" type="button" aria-label="send" ${can ? '' : 'disabled'}>${ic('send')}</button>`;
    conv.bindInput();
  }
  function paintInfo() {
    const b = $('#ip-b'); if (!b || !T) return;
    b.innerHTML = `<dl class="info">${supRow('sp_i_num', supCopyNum(T.num))}${supRow('sp_i_st', esc(T.status_text))}${supRow('sp_i_op', T.operator ? esc(T.operator) : '')}${supRow('sp_i_created', `${esc(dayLabel(T.created_at))}, ${hm(T.created_at)}`)}</dl><div class="sp-ipa">${isLive() ? `<button class="btn danger" id="ip-end" type="button">${t('sp_end')}</button>` : ''}<button class="btn line" id="ip-hist" type="button">${ic('journal', 's')} ${t('sp_h_btn')}</button></div>`;
    supBindCopy(b);
    $('#ip-end')?.addEventListener('click', () => { panel.close(); endChat(); });
    $('#ip-hist')?.addEventListener('click', () => { panel.close(); supHistory(); });
  }
  function paintAll() { paintHead(); paintBn(); paintNab(); paintSend(); if (panel.isOpen()) paintInfo(); }
  $('#sph').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'back') goBack(); else if (b.id === 'sbtn') toggleSearch(); else if (b.id === 'hbtn') supHistory(); else if (b.id === 'ibtn') { paintInfo(); panel.open(); }
  });
  SUP.cleanup = () => { fin = true; conv.stopAll(); };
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

/* ================= МОИ ОБРАЩЕНИЯ (клиент) =================
   Список всех обращений клиента с номерами (#T1042), статусом, оператором и оценкой; открытое обращение ведёт в живой чат,
   завершённое — в просмотр переписки только для чтения. Данные приходят с сервера только по Telegram ID клиента. */
const supStars = (v) => '★'.repeat(v) + '☆'.repeat(5 - v);
const supDt = (ts) => `${dayLabel(ts)}, ${hm(ts)}`;
const supDl = (ts) => { const d = new Date(ts), n = new Date(), z = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), k = Math.round((z(n) - z(d)) / 864e5); return k <= 0 ? 'd_today' : k === 1 ? 'd_yest' : k < 7 ? 'd_week' : 'd_old'; };
const supMini = (x) => { const ix = supIx(x); return `<span class="mprog${ix === 4 ? ' full' : ''}" aria-hidden="true">${[0, 1, 2, 3].map((k) => `<i class="${k < ix ? 'on' : k === ix ? 'now' : ''}"></i>${k < 3 ? `<u class="${k < ix - 1 ? 'on' : ''}"></u>` : ''}`).join('')}</span>`; };
const supCopyNum = (n) => `<button type="button" class="sp-cpy" data-cp="#T${n}">#T${n} ${ic('copy', 's')}</button>`;
async function supCopy(txt) {
  try { await navigator.clipboard.writeText(txt); }
  catch { const x = document.createElement('textarea'); x.value = txt; x.style.cssText = 'position:fixed;opacity:0;top:0'; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); } catch {} x.remove(); }
  try { tg?.HapticFeedback?.impactOccurred?.('light'); } catch {}
  toast(t('sp_h_copied', { n: txt }), 'success');
}
const supBindCopy = (root) => root.querySelectorAll('[data-cp]').forEach((b) => { b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); supCopy(b.dataset.cp); }; });

function supHistCard(x) {
  const pv = x.preview ? `${x.preview.from === 'client' ? t('sp_h_you') : (x.operator || t('sp_h_op'))}: ${x.preview.text}` : '', unr = x.open && x.unread;
  return `<button type="button" class="card order sp-hc ${x.open ? 'cur' : ''}" data-id="${x.id}" data-open="${x.open ? 1 : 0}">
    <div class="row"><span class="num">#T${x.num}<span class="oi" role="button" tabindex="0" data-cp="#T${x.num}" aria-label="${esc(t('sp_i_num'))}">${ic('copy')}</span>${unr ? '<i class="dot"></i>' : ''}</span><span class="rr">${supMini(x)}${supBadge(x)}</span></div>
    <div class="row"><b class="ttl">${esc(x.title || t('sp_h_untitled'))}</b><span class="sub">${ago(x.updated_at)}</span></div>
    ${pv ? `<div class="prev ${unr ? 'new' : ''}">${esc(pv)}</div>` : ''}
    <div class="meta"><span class="tag">${esc(t('sp_chan_' + x.channel))}</span>${x.operator ? `<span class="tag as">${ic('user', 's')}${esc(x.operator)}</span>` : ''}${x.rating?.value ? `<span class="tag rt">${supStars(x.rating.value)}</span>` : ''}</div>
    ${x.open ? `<div class="go"><span>${t('sp_h_open_chat')}</span>${ic('chev')}</div>` : ''}</button>`;
}

async function supHistory() {
  supInit(); SUP.cleanup?.(); SUP.cleanup = null; clearTimers(); window.__tick = null;
  const main = $('#main'); main.className = ''; window.__fit?.();
  const goBack = () => { window.__back = null; supClient(); };
  window.__back = goBack; tg?.BackButton?.show();
  main.innerHTML = `<div class="sp-hh"><button class="ib" id="sph-b" type="button" aria-label="back">${ic('back')}</button><div class="tt"><h3>${t('sp_h_btn')}</h3><small id="sph-s">${t('sp_h_sub')}</small></div></div>
    <input class="search sp-hs" id="sph-q" type="search" placeholder="${esc(t('sp_h_search'))}" autocomplete="off" enterkeyhint="search">
    <div class="sp-fil" id="sph-f"></div><div class="lst" id="sph-l"><div class="skel"></div><div class="skel"></div></div>`;
  $('#sph-b').onclick = goBack;
  const S = { f: 'all', q: '', list: [], counts: null, more: false, next: 0, err: false, loaded: false };
  let seq = 0, sig = '';
  const paint = () => {
    const L2 = $('#sph-l'); if (!L2) return;
    const c = S.counts || { all: 0, open: 0, closed: 0 };
    $('#sph-s').textContent = S.counts ? t('sp_h_cnt', { n: c.all }) : t('sp_h_sub');
    $('#sph-f').innerHTML = ['all', 'open', 'closed'].map((k) => `<button type="button" class="chip ${S.f === k ? 'on' : ''}" data-f="${k}">${t('sp_h_f_' + k)}${S.counts ? `<b>${c[k]}</b>` : ''}</button>`).join('');
    $$('#sph-f .chip').forEach((b) => b.onclick = () => { if (S.f === b.dataset.f) return; S.f = b.dataset.f; S.next = 0; S.list = []; S.loaded = false; S.err = false; sig = ''; paint(); load(); });
    if (S.err) {
      L2.innerHTML = `<div class="sp-err2"><div>${t('sp_h_err')}</div><button class="btn line small" id="sph-r" type="button">${t('sp_h_retry')}</button></div>`;
      $('#sph-r').onclick = () => { S.err = false; S.loaded = false; paint(); load(); }; return;
    }
    if (!S.loaded) { L2.innerHTML = '<div class="skel"></div><div class="skel"></div>'; return; }
    if (!S.list.length) {
      L2.innerHTML = S.q ? `<div class="emptyx"><div class="eic">${ic('search')}</div><div>${t('sp_h_none')}</div></div>`
        : c.all === 0 ? `<div class="emptyx"><div class="eic">${ic('journal')}</div><b style="color:var(--text);font-size:1.05rem">${t('sp_h_empty')}</b><div>${t('sp_h_empty_p')}</div><button class="btn" id="sph-new" type="button">${ic('chat', 's')} ${t('sp_call')}</button></div>`
        : `<div class="emptyx"><div class="eic">${ic('folder')}</div><div>${t('sp_h_empty_f')}</div></div>`;
      $('#sph-new')?.addEventListener('click', () => supClient()); return;
    }
    const dc = {}; S.list.forEach((x) => { if (!x.open) { const k = supDl(x.created_at); dc[k] = (dc[k] || 0) + 1; } });
    let h = '', lastK = '';
    S.list.forEach((x, i) => {
      if (x.open) { if (!i || !S.list[i - 1].open) h += `<div class="sp-pin">${ic('chat', 's')} ${t('sp_h_cur')}</div>`; }
      else { const k = supDl(x.created_at); if (k !== lastK) { lastK = k; h += `<div class="dgh"><span class="dgl">${t(k)}</span><i></i><em>${dc[k]}</em></div>`; } }
      h += supHistCard(x);
    });
    if (S.more) h += `<button class="btn line small sp-more" id="sph-m" type="button">${t('sp_h_more')}</button>`;
    L2.innerHTML = h;
    supBindCopy(L2);
    $$('#sph-l .sp-hc').forEach((b) => b.onclick = () => (b.dataset.open === '1' ? supClient() : supHistoryTicket(b.dataset.id)));
    $('#sph-m')?.addEventListener('click', () => { $('#sph-m').disabled = true; load(true); });
  };
  const load = async (append = false) => {
    const my = ++seq;
    try {
      const qs = new URLSearchParams({ f: S.f, limit: append ? 15 : Math.min(50, Math.max(15, S.list.length)) });
      if (S.q) qs.set('q', S.q);
      if (append && S.next) qs.set('before', S.next);
      const r = await api('/support/history?' + qs);
      if (my !== seq || !$('#sph-l')) return;
      S.list = append ? S.list.concat(r.list) : r.list; S.counts = r.counts; S.more = r.more; S.next = r.next; S.err = false; S.loaded = true;
      const s2 = JSON.stringify([S.f, S.q, r.counts, r.more, S.list.map((x) => [x.id, x.status, x.updated_at, x.unread])]);
      if (append || s2 !== sig) { sig = s2; paint(); }
    } catch (e) { if (my !== seq || !$('#sph-l')) return; if (!S.loaded) { S.err = true; paint(); } else if (append) { const m = $('#sph-m'); if (m) m.disabled = false; } }
  };
  let tm; $('#sph-q').addEventListener('input', (e) => {
    clearTimeout(tm); tm = setTimeout(() => { const v = e.target.value.trim(); if (v === S.q) return; S.q = v; S.next = 0; S.list = []; S.loaded = false; S.err = false; sig = ''; paint(); load(); }, 300);
  });
  window.__tick = () => load();
  addTimer(() => load(), 20000);
  paint(); await load();
}

/* ----- просмотр завершённого обращения: переписка только для чтения + «Новое обращение» ----- */
async function supHistoryTicket(id, limit = 100) {
  supInit(); SUP.cleanup?.(); SUP.cleanup = null; clearTimers(); window.__tick = null;
  const main = $('#main'); main.className = ''; window.__fit?.();
  main.innerHTML = '<div class="skel"></div><div class="skel"></div>';
  tg?.BackButton?.show(); window.__back = () => { window.__back = null; supHistory(); };
  let r;
  try { r = await api(`/support/history/${id}?limit=${limit}`); }
  catch (e) { if (isNet(e)) return errorScreen('network', () => supHistoryTicket(id, limit)); toast(t('sp_h_nf'), 'error'); return supHistory(); }
  const T = r.ticket;
  if (T.open) return supClient(); // обращение ещё открыто — это живой чат
  main.className = 'chatmode'; main.innerHTML = supShell(); window.__fit?.();
  const goBack = () => { window.__back = null; supHistory(); };
  window.__back = goBack;
  const toggleSearch = supSearch(), panel = supPanel();
  const conv = supConv({ url: () => '', post: () => Promise.resolve(), mine: (m) => m.from === 'client', canSend: () => false, showClient: true, onData: () => {} });
  window.__tick = null; SUP.cleanup = () => conv.stopAll();
  $('#sph').innerHTML = `<button class="ib" id="back" type="button" aria-label="back">${ic('back')}</button><div class="cav">M</div><div class="ct"><b>#T${T.num} · ${t('sp_tab')}</b><div class="csub">${supBadge(T)}<span class="sv">${esc(T.operator || dayLabel(T.created_at))}</span></div></div><button class="ib" id="sbtn" type="button" aria-label="${esc(t('c_search'))}">${ic('search')}</button><button class="ib" id="ibtn" type="button" aria-label="info">${ic('info')}</button>`;
  $('#bn').innerHTML = supPath(T) + (T.rating?.value ? `<div class="sp-lock" style="border-style:solid;color:var(--text)">${esc(t('sp_i_rate_my'))}: <span class="sp-st5">${supStars(T.rating.value)}</span>${T.rating.comment ? ' · ' + esc(T.rating.comment) : ''}</div>` : '');
  r.msgs.forEach(conv.add); conv.toBottom();
  if (r.more) {
    $('#chat').insertAdjacentHTML('afterbegin', `<div style="text-align:center"><button class="sp-link" id="sph-e" type="button">${t('sp_h_earlier')}</button></div>`);
    $('#sph-e').onclick = () => supHistoryTicket(id, Math.min(400, limit * 2));
  }
  const ro = $('#spsend'); ro.className = 'sp-ro';
  ro.innerHTML = `<small>${ic('lock', 's')}<span>${t('sp_h_ro')}</span></small><div class="ra"><button class="btn line" id="ro-list" type="button">${t('sp_h_btn')}</button><button class="btn" id="ro-new" type="button">${ic('chat', 's')} ${t('sp_h_again')}</button></div>`;
  $('#ro-list').onclick = goBack;
  $('#ro-new').onclick = () => supCall($('#main'), { ref: T.num });
  const paintInfo = () => {
    $('#ip-b').innerHTML = `<dl class="info">${supRow('sp_i_num', supCopyNum(T.num))}${supRow('sp_i_st', esc(T.status_text))}${supRow('sp_i_op', T.operator ? esc(T.operator) : '')}${supRow('sp_i_chan', esc(t('sp_chan_' + T.channel)))}${supRow('sp_i_created', esc(supDt(T.created_at)))}${supRow('sp_i_taken', T.claimed_at ? esc(supDt(T.claimed_at)) : '')}${supRow('sp_i_closed', T.closed_at ? esc(supDt(T.closed_at)) : '')}${supRow('sp_i_rate_my', T.rating?.value ? `<span class="sp-st5">${supStars(T.rating.value)}</span> ${T.rating.value}/5${T.rating.comment ? '<br>' + esc(T.rating.comment) : ''}` : '')}</dl>`;
    supBindCopy($('#ip-b'));
  };
  $('#sph').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'back') goBack(); else if (b.id === 'sbtn') toggleSearch(); else if (b.id === 'ibtn') { paintInfo(); panel.open(); }
  });
}
