const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function load(relativePath, extra = {}) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'school-schedulee', 'src', 'js', relativePath), 'utf8');
    const context = { ...extra };
    vm.createContext(context);
    vm.runInContext(source, context);
    return context;
}

const dates = load('date-utils.js');
const conflicts = load('conflicts.js');
const overrides = load('overrides.js');
const holidays = load('holidays.js', { holidaysData: [] });

test('parseISODate не сдвигает дату', () => {
    const d = dates.parseISODate('2026-12-01');
    assert.equal(d.getFullYear(), 2026);
    assert.equal(d.getMonth(), 11);
    assert.equal(d.getDate(), 1);
});

test('toISODate и parseISODate обратимы', () => {
    assert.equal(dates.toISODate(dates.parseISODate('2026-03-09')), '2026-03-09');
});

test('weekdayIndex: понедельник 0, воскресенье 6', () => {
    assert.equal(dates.weekdayIndex('2026-11-30'), 0);
    assert.equal(dates.weekdayIndex('2026-11-27'), 4);
    assert.equal(dates.weekdayIndex('2026-11-29'), 6);
});

test('formatDateRu пишет месяц словами', () => {
    assert.equal(dates.formatDateRu('2026-12-01'), '1 декабря 2026');
});

test('applyOverride без замены возвращает шаблон как есть', () => {
    const base = [{ subject: 'Математика', teacher: 'Иванов И.И.', room: '305' }];
    assert.equal(overrides.applyOverride(base, null), base);
});

test('applyOverride отменяет урок', () => {
    const result = overrides.applyOverride([{ subject: 'Математика' }], { cancel: true });
    assert.equal(result.length, 1);
    assert.equal(result[0].cancel, true);
    assert.equal(result[0].subject, 'Отмена урока');
    assert.equal(result[0].originalSubject, 'Математика');
});

test('applyOverride заменяет все поля', () => {
    const result = overrides.applyOverride(
        [{ subject: 'Математика', teacher: 'Иванов И.И.', room: '305' }],
        { subject: 'Физика', teacher: 'Петров П.П.', room: '201' }
    );
    assert.equal(result[0].subject, 'Физика');
    assert.equal(result[0].teacher, 'Петров П.П.');
    assert.equal(result[0].room, '201');
    assert.equal(result[0].override, true);
    assert.equal(result[0].originalSubject, 'Математика');
});

test('applyOverride берёт недостающие поля из шаблона', () => {
    const result = overrides.applyOverride(
        [{ subject: 'Математика', teacher: 'Иванов И.И.', room: '305' }],
        { teacher: 'Петров П.П.' }
    );
    assert.equal(result[0].subject, 'Математика');
    assert.equal(result[0].room, '305');
});

test('конфликт учителя: один учитель в двух классах на одном уроке', () => {
    const result = conflicts.findConflicts([
        { lesson: 2, class: '7А', teacher: 'Иванов И.И.', room: '305' },
        { lesson: 2, class: '7Б', teacher: 'Иванов И.И.', room: '306' }
    ]);
    assert.equal(result.length, 1);
    assert.equal(result[0].type, 'teacher');
    assert.equal(result[0].classes.join(','), '7А,7Б');
});

test('конфликт кабинета', () => {
    const result = conflicts.findConflicts([
        { lesson: 1, class: '5А', teacher: 'Иванов И.И.', room: '201' },
        { lesson: 1, class: '5Б', teacher: 'Петров П.П.', room: '201' }
    ]);
    assert.equal(result.length, 1);
    assert.equal(result[0].type, 'room');
});

test('учителя через слэш проверяются по одному', () => {
    const result = conflicts.findConflicts([
        { lesson: 0, class: '9А', teacher: 'Иванов И.И. / Петров П.П.', room: '1' },
        { lesson: 0, class: '9Б', teacher: 'Петров П.П.', room: '2' }
    ]);
    assert.equal(result.length, 1);
    assert.equal(result[0].value, 'Петров П.П.');
});

test('разные уроки не конфликтуют', () => {
    const result = conflicts.findConflicts([
        { lesson: 0, class: '7А', teacher: 'Иванов И.И.', room: '305' },
        { lesson: 1, class: '7Б', teacher: 'Иванов И.И.', room: '305' }
    ]);
    assert.equal(result.length, 0);
});

test('отменённый урок не участвует в конфликтах', () => {
    const result = conflicts.findConflicts([
        { lesson: 0, class: '7А', teacher: 'Иванов И.И.', room: '305', cancel: true },
        { lesson: 0, class: '7Б', teacher: 'Иванов И.И.', room: '305' }
    ]);
    assert.equal(result.length, 0);
});


test('addDaysISO переходит через месяц', () => {
    assert.equal(dates.addDaysISO('2026-11-30', 1), '2026-12-01');
    assert.equal(dates.addDaysISO('2026-12-01', -1), '2026-11-30');
});

test('addDaysISO переходит через год', () => {
    assert.equal(dates.addDaysISO('2026-12-31', 1), '2027-01-01');
});

test('normalizeHolidays отбрасывает кривые диапазоны', () => {
    const result = holidays.normalizeHolidays([
        { start: '2026-12-27', end: '2027-01-10', name: 'Зимние' },
        { start: '2026-11-01', end: '2026-10-01', name: 'Наоборот' },
        { start: 'мусор', end: '2027-01-10' },
        { start: '2026-10-26', end: '2026-11-01' }
    ]);
    assert.equal(result.length, 2);
    assert.equal(result[0].name, 'Каникулы');
});

test('holidayForDate включает границы', () => {
    holidays.holidaysData = [
        { start: '2026-12-27', end: '2027-01-10', name: 'Зимние' }
    ];
    assert.equal(holidays.holidayForDate('2026-12-27').name, 'Зимние');
    assert.equal(holidays.holidayForDate('2027-01-10').name, 'Зимние');
    assert.equal(holidays.holidayForDate('2027-01-11'), null);
    assert.equal(holidays.holidayForDate(''), null);
});
