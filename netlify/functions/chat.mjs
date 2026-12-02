// netlify/functions/chat.mjs
// Совместимый эндпоинт для виджета сайта: /.netlify/functions/chat?a=poll|operator|send|rate|health
// Вся логика живёт в службе поддержки (netlify/lib/support.mjs) и использует то же хранилище, бота и роли, что и Mini App.
// Прежний режим «супергруппа с темами» и отдельный бот CHAT_BOT_TOKEN больше не нужны: уведомления идут в личные чаты
// основателя и операторов основного бота, а работа с диалогами — в Mini App (раздел «Служба поддержки»).
import { SP } from './api.mjs';

export default (req) => SP.site(req);
