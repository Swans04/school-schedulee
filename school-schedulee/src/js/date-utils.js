// ==================== ДАТЫ ====================
// Даты храним строками YYYY-MM-DD и разбираем вручную, без UTC-сдвигов.

const MONTHS_RU = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
];

function parseISODate(iso) {
    const parts = String(iso || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
}

function todayISO() {
    return toISODate(new Date());
}

// 0 — понедельник, 6 — воскресенье.
function weekdayIndex(iso) {
    const date = parseISODate(iso);
    if (!date) return 0;
    const day = date.getDay();
    return day === 0 ? 6 : day - 1;
}

function formatDateRu(iso) {
    const date = parseISODate(iso);
    if (!date) return '';
    return date.getDate() + ' ' + MONTHS_RU[date.getMonth()] + ' ' + date.getFullYear();
}

// Сдвиг даты на N дней. Возвращает YYYY-MM-DD.
function addDaysISO(iso, delta) {
    const date = parseISODate(iso);
    if (!date) return '';
    date.setDate(date.getDate() + delta);
    return toISODate(date);
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    MONTHS_RU, parseISODate, toISODate, todayISO, weekdayIndex, formatDateRu, addDaysISO
});
