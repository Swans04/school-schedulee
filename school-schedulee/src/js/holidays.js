// ==================== КАНИКУЛЫ И НЕРАБОЧИЕ ДНИ ====================
// Диапазоны дат хранятся в settings/holidays: { ranges: [{ start, end, name }] }.

const HOLIDAY_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeHolidays(raw) {
    const ranges = [];

    (Array.isArray(raw) ? raw : []).forEach(item => {
        if (!item) return;
        const start = String(item.start || '');
        const end = String(item.end || '');
        if (!HOLIDAY_DATE_RE.test(start) || !HOLIDAY_DATE_RE.test(end)) return;
        if (start > end) return;

        ranges.push({
            start,
            end,
            name: String(item.name || 'Каникулы').trim() || 'Каникулы'
        });
    });

    return ranges.sort((a, b) => a.start.localeCompare(b.start));
}

// Возвращает диапазон, в который попадает дата, или null.
function holidayForDate(iso) {
    if (!iso) return null;
    return holidaysData.find(item => iso >= item.start && iso <= item.end) || null;
}

async function saveHolidaysToFirestore() {
    await settingsCol().doc('holidays').set({ ranges: holidaysData });
    clearPublicCache();
}

// ---------- Редактор ----------

function renderHolidaysEditor() {
    const container = document.getElementById('holidaysEditorList');
    if (!container) return;

    container.innerHTML = '';
    if (holidaysData.length === 0) {
        container.innerHTML = '<div class="list-edit-row"><span class="list-edit-value">Нет каникул</span></div>';
        return;
    }

    holidaysData.forEach((item, i) => {
        const row = document.createElement('div');
        row.className = 'list-edit-row';
        const label = formatDateRu(item.start) + ' — ' + formatDateRu(item.end) + ' · ' + item.name;
        row.innerHTML =
            '<span class="list-edit-value">' + escapeHtml(label) + '</span>' +
            '<button class="btn btn-danger btn-small" onclick="removeHoliday(' + i + ')">Удалить</button>';
        container.appendChild(row);
    });
}

async function addHoliday() {
    if (!checkAdmin()) return;

    const start = document.getElementById('holidayStart').value;
    const end = document.getElementById('holidayEnd').value;
    const name = document.getElementById('holidayName').value.trim() || 'Каникулы';

    if (!start || !end) { showNotification('Укажите начало и конец', 'error'); return; }
    if (!HOLIDAY_DATE_RE.test(start) || !HOLIDAY_DATE_RE.test(end)) {
        showNotification('Неверная дата', 'error');
        return;
    }
    if (start > end) { showNotification('Начало позже конца', 'error'); return; }

    const previous = holidaysData;
    holidaysData = normalizeHolidays([...holidaysData, { start, end, name }]);

    try {
        await saveHolidaysToFirestore();
    } catch (e) {
        console.error('Ошибка сохранения каникул:', e);
        holidaysData = previous;
        showNotification('Не удалось сохранить каникулы', 'error');
        return;
    }

    document.getElementById('holidayName').value = '';
    renderHolidaysEditor();
    updateScheduleTitles();
    renderSchedule();
    renderMobileSchedule();
    showNotification('Каникулы добавлены', 'success');
}

async function removeHoliday(index) {
    if (!checkAdmin()) return;

    const item = holidaysData[index];
    if (!item) return;
    if (!confirm('Удалить «' + item.name + '» с ' + formatDateRu(item.start) + ' по ' + formatDateRu(item.end) + '?')) {
        return;
    }

    const previous = holidaysData;
    holidaysData = holidaysData.filter((_, i) => i !== index);

    try {
        await saveHolidaysToFirestore();
    } catch (e) {
        console.error('Ошибка сохранения каникул:', e);
        holidaysData = previous;
        showNotification('Не удалось удалить каникулы', 'error');
        return;
    }

    renderHolidaysEditor();
    updateScheduleTitles();
    renderSchedule();
    renderMobileSchedule();
    showNotification('Каникулы удалены', 'success');
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    HOLIDAY_DATE_RE, normalizeHolidays, holidayForDate, saveHolidaysToFirestore, renderHolidaysEditor, addHoliday, removeHoliday
});
