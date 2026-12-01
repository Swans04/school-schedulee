// ==================== РЕДАКТОР ЗВОНКОВ ====================
// Общий шаблон лежит в bellTimes, переопределения по дням — в bellTimesByDay
// (объект { "0": [...], "1": [...] }; отсутствующий день = общий шаблон).

function initBellDaySelect() {
    const select = document.getElementById('bellDaySelect');
    if (!select || select.options.length) return select;

    const common = document.createElement('option');
    common.value = '';
    common.textContent = 'Общий шаблон (все дни)';
    select.appendChild(common);

    DAYS.forEach((name, day) => {
        const option = document.createElement('option');
        option.value = String(day);
        option.textContent = name;
        select.appendChild(option);
    });
    return select;
}

function getSelectedBellDay() {
    const select = document.getElementById('bellDaySelect');
    if (!select || select.value === '') return null;
    const day = parseInt(select.value, 10);
    return Number.isInteger(day) && day >= 0 && day < 5 ? day : null;
}

function bellTimesForEditor(day) {
    if (day === null) {
        return Array.isArray(bellTimes) && bellTimes.length ? bellTimes : DEFAULT_BELL_TIMES;
    }
    return getBellTimesForDay(day);
}

function renderBellTimesEditor() {
    const grid = document.getElementById('bellTimesGrid');
    if (!grid) return;

    initBellDaySelect();
    const day = getSelectedBellDay();
    const times = bellTimesForEditor(day);

    grid.innerHTML = '';
    for (let i = 0; i < lessonsPerDay; i++) {
        const row = document.createElement('div');
        row.className = 'bell-time-row';
        const time = times[i] || DEFAULT_BELL_TIMES[i] || '';
        const parts = time.split(' - ');
        row.innerHTML =
            '<label>' + (i + 1) + ' урок:</label>' +
            '<input type="text" id="bellStart' + i + '" value="' + escapeHtml(parts[0] || '') + '" placeholder="08:00">' +
            '<span>—</span>' +
            '<input type="text" id="bellEnd' + i + '" value="' + escapeHtml(parts[1] || '') + '" placeholder="08:40">';
        grid.appendChild(row);
    }

    const hint = document.getElementById('bellDayHint');
    if (hint) {
        if (day === null) {
            hint.textContent = 'Один шаблон для всех дней, у которых нет своих звонков.';
        } else if (bellTimesByDay && Array.isArray(bellTimesByDay[String(day)]) && bellTimesByDay[String(day)].length) {
            hint.textContent = 'Свои звонки для этого дня.';
        } else {
            hint.textContent = 'Пока используется общий шаблон. Измените время и сохраните.';
        }
    }

    const resetBtn = document.getElementById('resetBellBtn');
    if (resetBtn) {
        resetBtn.textContent = day === null ? 'Сбросить всё' : 'Сбросить день';
    }
}

function onBellDayChange() {
    renderBellTimesEditor();
}

const BELL_TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;

function normalizeBellTime(value) {
    const match = String(value || '').trim().match(BELL_TIME_RE);
    if (!match) return null;
    const [h, m] = String(value).trim().split(':');
    return h.padStart(2, '0') + ':' + m;
}

function readBellTimesFromEditor() {
    const times = [];
    for (let i = 0; i < lessonsPerDay; i++) {
        const startEl = document.getElementById('bellStart' + i);
        const endEl = document.getElementById('bellEnd' + i);
        if (!startEl || !endEl) continue;

        const start = startEl.value.trim();
        const end = endEl.value.trim();
        if (!start || !end) {
            showNotification('Заполните все интервалы', 'error');
            return null;
        }

        const startNorm = normalizeBellTime(start);
        const endNorm = normalizeBellTime(end);
        if (!startNorm || !endNorm) {
            showNotification('Неверный формат времени в ' + (i + 1) + '-м уроке (ЧЧ:ММ)', 'error');
            return null;
        }
        if (startNorm >= endNorm) {
            showNotification('В ' + (i + 1) + '-м уроке конец раньше начала', 'error');
            return null;
        }
        times.push(startNorm + ' - ' + endNorm);
    }
    return times;
}

async function saveBellTimes() {
    if (!checkAdmin()) return;

    const day = getSelectedBellDay();
    const newTimes = readBellTimesFromEditor();
    if (!newTimes) return;

    const previousCommon = bellTimes;
    const previousByDay = bellTimesByDay;

    if (day === null) {
        bellTimes = newTimes;
    } else {
        const next = normalizeBellTimesByDay(bellTimesByDay);
        next[String(day)] = newTimes;
        bellTimesByDay = next;
    }

    try {
        await saveSettingsToFirestore(
            day === null
                ? { bellTimes, lessonsPerDay }
                : { bellTimesByDay, lessonsPerDay }
        );
    } catch (e) {
        console.error('Ошибка сохранения звонков:', e);
        bellTimes = previousCommon;
        bellTimesByDay = previousByDay;
        showNotification('Не удалось сохранить звонки', 'error');
        return;
    }

    renderBellTimesEditor();
    renderSchedule();
    renderMobileSchedule();
    showNotification(
        day === null
            ? 'Общие звонки сохранены'
            : 'Звонки на ' + DAYS[day].toLowerCase() + ' сохранены',
        'success'
    );
}

async function resetBellTimes() {
    if (!checkAdmin()) return;

    const day = getSelectedBellDay();
    const question = day === null
        ? 'Сбросить общий шаблон и все звонки по дням?'
        : 'Сбросить звонки на ' + DAYS[day].toLowerCase() + '? Будет использован общий шаблон.';
    if (!confirm(question)) return;

    const previousCommon = bellTimes;
    const previousByDay = bellTimesByDay;

    if (day === null) {
        bellTimes = [...DEFAULT_BELL_TIMES];
        bellTimesByDay = normalizeBellTimesByDay({});
    } else {
        const next = normalizeBellTimesByDay(bellTimesByDay);
        next[String(day)] = [];
        bellTimesByDay = next;
    }

    try {
        await saveSettingsToFirestore({ bellTimes, bellTimesByDay, lessonsPerDay });
    } catch (e) {
        console.error('Ошибка сброса звонков:', e);
        bellTimes = previousCommon;
        bellTimesByDay = previousByDay;
        showNotification('Не удалось сбросить звонки', 'error');
        return;
    }

    renderBellTimesEditor();
    renderSchedule();
    renderMobileSchedule();
    showNotification(
        day === null ? 'Общие звонки сброшены' : 'Звонки на день сброшены',
        'success'
    );
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    initBellDaySelect, getSelectedBellDay, bellTimesForEditor, renderBellTimesEditor,
    onBellDayChange, saveBellTimes, resetBellTimes
});
