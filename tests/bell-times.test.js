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

test('normalizeBellTimesByClass и ByClassDay хранят звонки классов', () => {
    const classes = plain(config.normalizeBellTimesByClass({
        '5А': ['8:00 - 8:40'],
        '6Б': [],
        '7В': ['abc']
    }));
    assert.deepEqual(classes, { '5А': ['08:00 - 08:40'] });

    const classDays = plain(config.normalizeBellTimesByClassDay({
        '5А': { 0: ['8:40 - 9:20'], 1: [] }
    }));
    assert.deepEqual(classDays['5А']['0'], ['08:40 - 09:20']);
    assert.deepEqual(classDays['5А']['1'], []);
});

test('getBellTimesForClassDay: класс+день → класс → день → общий', () => {
    config.GLOBAL.bellTimes = ['08:00 - 08:40'];
    config.GLOBAL.bellTimesByDay = { '0': ['08:10 - 08:50'] };
    config.GLOBAL.bellTimesByClass = { '5А': ['08:20 - 09:00'] };
    config.GLOBAL.bellTimesByClassDay = { '5А': { '0': ['08:30 - 09:10'] } };

    assert.deepEqual(plain(config.getBellTimesForClassDay('5А', 0)), ['08:30 - 09:10']);
    assert.deepEqual(plain(config.getBellTimesForClassDay('5А', 1)), ['08:20 - 09:00']);
    assert.deepEqual(plain(config.getBellTimesForClassDay('5Б', 0)), ['08:10 - 08:50']);
    assert.deepEqual(plain(config.getBellTimesForClassDay('5Б', 1)), ['08:00 - 08:40']);
});

test('getBellTimesForClassDay без класса использует день и общий шаблон', () => {
    config.GLOBAL.bellTimes = ['08:00 - 08:40'];
    config.GLOBAL.bellTimesByDay = { '0': ['08:10 - 08:50'] };
    config.GLOBAL.bellTimesByClass = { '5А': ['08:20 - 09:00'] };
    config.GLOBAL.bellTimesByClassDay = { '5А': { '0': ['08:30 - 09:10'] } };

    assert.deepEqual(plain(config.getBellTimesForClassDay(null, 0)), ['08:10 - 08:50']);
    assert.deepEqual(plain(config.getBellTimesForClassDay('', 1)), ['08:00 - 08:40']);
});
