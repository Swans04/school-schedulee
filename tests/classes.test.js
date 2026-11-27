const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const jsDir = path.join(__dirname, '..', 'school-schedulee', 'public', 'js');

function loadContext(files) {
    const context = {};
    vm.createContext(context);
    files.forEach(file => {
        vm.runInContext(fs.readFileSync(path.join(jsDir, file), 'utf8'), context);
    });
    return context;
}

// Массивы из vm-контекста имеют чужой прототип: сравниваем через JSON.
function plain(value) {
    return JSON.parse(JSON.stringify(value));
}

const classes = loadContext(['config.js', 'classes.js']);
const db = loadContext(['db.js']);

test('normalizeClasses обрезает пробелы и убирает дубли', () => {
    assert.deepEqual(
        plain(classes.normalizeClasses([' 5А ', '5А', '10', '10'])),
        ['5А', '10']
    );
});

test('normalizeClasses отбрасывает мусор', () => {
    assert.deepEqual(
        plain(classes.normalizeClasses(['5А', '', null, 'класс', '5АБВ', '11'])),
        ['5А', '11']
    );
});

test('normalizeClasses сортирует по числам, а не строками', () => {
    assert.deepEqual(
        plain(classes.normalizeClasses(['11', '9Б', '10', '5А'])),
        ['5А', '9Б', '10', '11']
    );
});

test('normalizeClasses не путает кириллицу и латиницу', () => {
    assert.equal(classes.normalizeClasses(['5A', '5а']).length, 2);
});

test('applyClasses на пустом списке возвращает классы по умолчанию', () => {
    const defaults = plain(vm.runInContext('DEFAULT_CLASSES', classes));
    const result = plain(classes.applyClasses([]));
    assert.ok(result.length > 0);
    assert.deepEqual(result, defaults);
});

test('applyClasses сохраняет нормальный список', () => {
    assert.deepEqual(plain(classes.applyClasses(['11', '5А'])), ['5А', '11']);
});

test('sameVersion: две пустые версии совпадают', () => {
    assert.equal(db.sameVersion(null, null), true);
    assert.equal(db.sameVersion(undefined, null), true);
});

test('sameVersion: появившаяся версия не совпадает с пустой', () => {
    assert.equal(db.sameVersion({ toMillis: () => 1 }, null), false);
});

test('sameVersion: одинаковые метки времени совпадают', () => {
    assert.equal(db.sameVersion({ toMillis: () => 123 }, { toMillis: () => 123 }), true);
    assert.equal(db.sameVersion({ toMillis: () => 123 }, { toMillis: () => 124 }), false);
});

test('isConflictError распознаёт конфликт', () => {
    const e = db.conflictError();
    assert.equal(e.code, 'schedule-conflict');
    assert.equal(db.isConflictError(e), true);
    assert.equal(db.isConflictError(new Error('другое')), false);
});
