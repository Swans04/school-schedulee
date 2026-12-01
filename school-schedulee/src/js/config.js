// ==================== КОНФИГУРАЦИЯ ====================
const DAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница'];
// Винительный падеж: «расписание на среду», «на пятницу».
const DAYS_ACCUSATIVE = ['понедельник', 'вторник', 'среду', 'четверг', 'пятницу'];

const DEFAULT_BELL_TIMES = [
    '08:00 - 08:40',
    '08:50 - 09:30',
    '09:50 - 10:30',
    '10:50 - 11:30',
    '11:40 - 12:20',
    '12:30 - 13:10',
    '13:20 - 14:00',
    '14:10 - 14:50',
    '15:00 - 15:40',
    '15:50 - 16:30'
];

const BELL_INTERVAL_RE = /^([01]?\d|2[0-3]):([0-5]\d)\s*-\s*([01]?\d|2[0-3]):([0-5]\d)$/;

function normalizeBellInterval(value) {
    const match = String(value || '').trim().match(BELL_INTERVAL_RE);
    if (!match) return null;
    const pad = part => String(part).padStart(2, '0');
    return pad(match[1]) + ':' + match[2] + ' - ' + pad(match[3]) + ':' + match[4];
}

// Звонки по дням: объект { "0": [...], "1": [...] }. Дни без своего
// расписания отсутствуют и используют общий шаблон.
function normalizeBellTimesByDay(raw) {
    const result = { '0': [], '1': [], '2': [], '3': [], '4': [] };
    if (!raw || typeof raw !== 'object') return result;

    for (let day = 0; day < 5; day++) {
        const value = Array.isArray(raw) ? raw[day] : (raw[day] ?? raw[String(day)]);
        if (!Array.isArray(value) || value.length === 0) continue;
        const times = value.map(normalizeBellInterval).filter(Boolean);
        if (times.length) result[String(day)] = times;
    }
    return result;
}

function getBellTimesForDay(day) {
    return getBellTimesForClassDay(null, day);
}

function normalizeBellTimesByClass(raw) {
    const result = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;

    Object.keys(raw).forEach(cls => {
        const value = raw[cls];
        if (!Array.isArray(value) || value.length === 0) return;
        const times = value.map(normalizeBellInterval).filter(Boolean);
        if (times.length) result[cls] = times;
    });
    return result;
}

function normalizeBellTimesByClassDay(raw) {
    const result = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;

    Object.keys(raw).forEach(cls => {
        const value = raw[cls];
        if (!value || typeof value !== 'object' || Array.isArray(value)) return;
        const days = { '0': [], '1': [], '2': [], '3': [], '4': [] };
        for (let day = 0; day < 5; day++) {
            const list = value[day] ?? value[String(day)];
            if (!Array.isArray(list) || list.length === 0) continue;
            const times = list.map(normalizeBellInterval).filter(Boolean);
            if (times.length) days[String(day)] = times;
        }
        result[cls] = days;
    });
    return result;
}

// Приоритет: класс+день → класс → день → общий шаблон → дефолт.
function getBellTimesForClassDay(cls, day) {
    const classKey = cls ? String(cls) : null;
    const dayKey = day === null || day === undefined || day === '' ? null : String(Number(day));

    if (classKey && dayKey) {
        const classDay = GLOBAL.bellTimesByClassDay && GLOBAL.bellTimesByClassDay[classKey];
        const own = classDay ? classDay[dayKey] : null;
        if (Array.isArray(own) && own.length) return own;
    }

    if (classKey) {
        const own = GLOBAL.bellTimesByClass ? GLOBAL.bellTimesByClass[classKey] : null;
        if (Array.isArray(own) && own.length) return own;
    }

    if (dayKey) {
        const own = GLOBAL.bellTimesByDay ? GLOBAL.bellTimesByDay[dayKey] : null;
        if (Array.isArray(own) && own.length) return own;
    }

    const common = GLOBAL.bellTimes;
    if (Array.isArray(common) && common.length) return common;
    return DEFAULT_BELL_TIMES;
}

const DEFAULT_CLASSES = [];
for (let g = 5; g <= 9; g++) {
    DEFAULT_CLASSES.push(g + 'А');
    DEFAULT_CLASSES.push(g + 'Б');
}
DEFAULT_CLASSES.push('10');
DEFAULT_CLASSES.push('11');

// Список классов школы. Живёт в глобальной области, потому что его меняют
// несколько модулей: загрузка из Firestore, редактор классов, отрисовка.
const GLOBAL = typeof window !== 'undefined' ? window : globalThis;
GLOBAL.DEFAULT_CLASSES = DEFAULT_CLASSES;
GLOBAL.CLASSES = [...DEFAULT_CLASSES];

const DEFAULT_TEACHERS = [
    'Иванова А.П.','Петров С.В.','Сидорова М.К.','Кузнецов Д.А.',
    'Смирнова Е.Л.','Васильев Н.И.','Попова О.В.','Новиков А.С.',
    'Морозова Т.В.','Козлов И.П.','Лебедева А.Н.','Соловьев В.М.'
];

const DEFAULT_SUBJECTS = [
    'Математика','Русский язык','Литература','Физика','Химия',
    'Биология','История','Обществознание','География','Информатика',
    'Английский язык','Физкультура','Музыка','ИЗО','Технология',
    'ОБЖ','Алгебра','Геометрия'
];

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    DAYS, DAYS_ACCUSATIVE, DEFAULT_BELL_TIMES, DEFAULT_CLASSES, GLOBAL, DEFAULT_TEACHERS, DEFAULT_SUBJECTS,
    normalizeBellInterval, normalizeBellTimesByDay, getBellTimesForDay,
    normalizeBellTimesByClass, normalizeBellTimesByClassDay, getBellTimesForClassDay
});
