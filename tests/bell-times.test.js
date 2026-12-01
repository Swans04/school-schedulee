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

const plain = value => JSON.parse(JSON.stringify(value));
const config = load('config.js');

const MONDAY = [
    '08:40 - 09:20',
    '09:30 - 10:10',
    '10:30 - 11:10'
];

test('normalizeBellTimesByDay хранит звонки по дням, пустые дни оставляет пустыми', () => {
    const result = plain(config.normalizeBellTimesByDay([MONDAY, null, undefined, [], null]));
    assert.deepEqual(result['0'], MONDAY);
    assert.deepEqual(result['1'], []);
    assert.deepEqual(result['3'], []);
    assert.deepEqual(result['4'], []);
});

test('normalizeBellTimesByDay принимает объект с ключами дней', () => {
    const result = plain(config.normalizeBellTimesByDay({ 0: MONDAY, 4: ['14:00 - 14:40'] }));
    assert.deepEqual(result['0'], MONDAY);
    assert.deepEqual(result['4'], ['14:00 - 14:40']);
    assert.deepEqual(result['1'], []);
});

test('normalizeBellTimesByDay нормализует время и отбрасывает мусор', () => {
    const result = plain(config.normalizeBellTimesByDay([['8:05 - 8:45', 'abc', '25:00 - 26:00']]));
    assert.deepEqual(result['0'], ['08:05 - 08:45']);
});

test('getBellTimesForDay берёт звонки дня, иначе общий шаблон', () => {
    config.GLOBAL.bellTimes = ['08:00 - 08:40', '08:50 - 09:30'];
    config.GLOBAL.bellTimesByDay = { 0: MONDAY };
    assert.deepEqual(plain(config.getBellTimesForDay(0)), MONDAY);
    assert.deepEqual(plain(config.getBellTimesForDay(1)), ['08:00 - 08:40', '08:50 - 09:30']);
    assert.deepEqual(plain(config.getBellTimesForDay(4)), ['08:00 - 08:40', '08:50 - 09:30']);
});

test('getBellTimesForDay возвращает дефолт, если нет ни дня, ни общего шаблона', () => {
    config.GLOBAL.bellTimes = [];
    config.GLOBAL.bellTimesByDay = {};
    assert.deepEqual(plain(config.getBellTimesForDay(2)), plain(config.DEFAULT_BELL_TIMES));
});
