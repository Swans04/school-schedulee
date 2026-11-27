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
    DAYS, DAYS_ACCUSATIVE, DEFAULT_BELL_TIMES, DEFAULT_CLASSES, GLOBAL, DEFAULT_TEACHERS, DEFAULT_SUBJECTS
});
