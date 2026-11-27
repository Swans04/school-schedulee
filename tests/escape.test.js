const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(
    path.join(__dirname, '..', 'school-schedulee', 'public', 'js', 'escape.js'),
    'utf8'
);
const context = {};
vm.createContext(context);
vm.runInContext(source, context);
const { escapeHtml } = context;

test('экранирует угловые скобки', () => {
    assert.equal(
        escapeHtml('<script>alert(1)</script>'),
        '&lt;script&gt;alert(1)&lt;/script&gt;'
    );
});

test('экранирует кавычки', () => {
    assert.equal(escapeHtml('"a" \'b\''), '&quot;a&quot; &#39;b&#39;');
});

test('амперсанд экранируется раньше остальных символов', () => {
    assert.equal(escapeHtml('&lt;'), '&amp;lt;');
});

test('null и undefined дают пустую строку', () => {
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
});
