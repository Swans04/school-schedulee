const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(
    path.join(__dirname, '..', 'school-schedulee', 'src', 'js', 'season.js'),
    'utf8'
);
const context = {};
vm.createContext(context);
vm.runInContext(source, context);

const isSeason = context.isNewYearSeason;
const isGreeting = context.isNewYearGreeting;

test('снег начинается 20 ноября', () => {
    assert.equal(isSeason(new Date(2026, 10, 19)), false);
    assert.equal(isSeason(new Date(2026, 10, 20)), true);
});

test('снег живёт всю зиму до конца февраля', () => {
    assert.equal(isSeason(new Date(2026, 11, 15)), true);
    assert.equal(isSeason(new Date(2027, 0, 20)), true);
    assert.equal(isSeason(new Date(2027, 1, 28)), true);
});

test('1 марта зимний дизайн выключается', () => {
    assert.equal(isSeason(new Date(2027, 2, 1)), false);
});

test('летом сезона нет', () => {
    assert.equal(isSeason(new Date(2027, 5, 1)), false);
});

test('приветствие с 20 ноября и до 20 января', () => {
    assert.equal(isGreeting(new Date(2026, 10, 19)), false);
    assert.equal(isGreeting(new Date(2026, 10, 20)), true);
    assert.equal(isGreeting(new Date(2026, 11, 1)), true);
    assert.equal(isGreeting(new Date(2027, 0, 20)), true);
    assert.equal(isGreeting(new Date(2027, 0, 21)), false);
    assert.equal(isGreeting(new Date(2027, 1, 10)), false);
});
