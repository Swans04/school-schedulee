// ==================== РЕДАКТОР ЗВОНКОВ ====================
// Общий шаблон — bellTimes. Переопределения:
//   bellTimesByDay      — для всех классов в конкретный день;
//   bellTimesByClass    — для класса на все дни;
//   bellTimesByClassDay — для класса в конкретный день (самый точный).
// Приоритет: класс+день → класс → день → общий шаблон.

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

function initBellClassSelect() {
    const select = document.getElementById('bellClassSelect');
    if (!select) return select;

    const current = select.value;
    select.innerHTML = '';

    const all = document.createElement('option');
    all.value = '';
    all.textContent = 'Все классы';
    select.appendChild(all);

    CLASSES.forEach(cls => {
        const option = document.createElement('option');
        option.value = cls;
        option.textContent = cls;
        select.appendChild(option);
    });

    select.value = CLASSES.includes(current) ? current : '';
    return select;
}

function initBellSelectors() {
    initBellDaySelect();
    initBellClassSelect();
}

function getSelectedBellClass() {
    const select = document.getElementById('bellClassSelect');
    const value = select ? select.value : '';
    return value || null;
}

function getSelectedBellDay() {
    const select = document.getElementById('bellDaySelect');
    if (!select || select.value === '') return null;
    const day = parseInt(select.value, 10);
    return Number.isInteger(day) && day >= 0 && day < 5 ? day : null;
}

function emptyBellDayMap() {
    return { '0': [], '1': [], '2': [], '3': [], '4': [] };
}

function clearedBellTimesByClass() {
    const result = {};
    CLASSES.forEach(cls => { result[cls] = []; });
    return result;
}

function clearedBellTimesByClassDay() {
    const result = {};
    CLASSES.forEach(cls => { result[cls] = emptyBellDayMap(); });
    return result;
}

function slotHasOwnTimes(cls, day) {
    if (!cls && day === null) return true;
    if (cls && day !== null) {
        const classDays = bellTimesByClassDay ? bellTimesByClassDay[cls] : null;
        return !!(classDays && Array.isArray(classDays[String(day)]) && classDays[String(day)].length);
    }
    if (cls) {
        const own = bellTimesByClass ? bellTimesByClass[cls] : null;
        return !!(Array.isArray(own) && own.length);
    }
    const own = bellTimesByDay ? bellTimesByDay[String(day)] : null;
    return !!(Array.isArray(own) && own.length);
}

function bellScopeLabel(cls, day) {
    if (!cls && day === null) return 'общий шаблон';
    if (cls && day !== null) return 'для ' + cls + ' на ' + DAYS[day].toLowerCase();
    if (cls) return 'для ' + cls;
    return 'на ' + DAYS[day].toLowerCase();
}

function renderBellTimesEditor() {
    const grid = document.getElementById('bellTimesGrid');
    if (!grid) return;

    initBellSelectors();
    const cls = getSelectedBellClass();
    const day = getSelectedBellDay();
    const times = getBellTimesForClassDay(cls, day);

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
        if (!cls && day === null) {
            hint.textContent = 'Один шаблон для всех классов и дней.';
        } else if (slotHasOwnTimes(cls, day)) {
            hint.textContent = 'Свои звонки ' + bellScopeLabel(cls, day) + '.';
        } else {
            hint.textContent = 'Пока используется расписание более общего уровня. Измените время и сохраните.';
        }
    }

    const resetBtn = document.getElementById('resetBellBtn');
    if (resetBtn) {
        if (!cls && day === null) resetBtn.textContent = 'Сбросить всё';
        else if (cls && day !== null) resetBtn.textContent = 'Сбросить класс+день';
        else if (cls) resetBtn.textContent = 'Сбросить класс';
        else resetBtn.textContent = 'Сбросить день';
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

    const cls = getSelectedBellClass();
    const day = getSelectedBellDay();
    const newTimes = readBellTimesFromEditor();
    if (!newTimes) return;

    const previous = {
        common: bellTimes,
        byDay: bellTimesByDay,
        byClass: bellTimesByClass,
        byClassDay: bellTimesByClassDay
    };

    let patch;
    if (!cls && day === null) {
        bellTimes = newTimes;
        patch = { bellTimes, lessonsPerDay };
    } else if (!cls) {
        const next = normalizeBellTimesByDay(bellTimesByDay);
        next[String(day)] = newTimes;
        bellTimesByDay = next;
        patch = { bellTimesByDay, lessonsPerDay };
    } else if (day === null) {
        const next = normalizeBellTimesByClass(bellTimesByClass);
        next[cls] = newTimes;
        bellTimesByClass = next;
        patch = { bellTimesByClass, lessonsPerDay };
    } else {
        const next = normalizeBellTimesByClassDay(bellTimesByClassDay);
        if (!next[cls]) next[cls] = emptyBellDayMap();
        next[cls][String(day)] = newTimes;
        bellTimesByClassDay = next;
        patch = { bellTimesByClassDay, lessonsPerDay };
    }

    try {
        await saveSettingsToFirestore(patch);
    } catch (e) {
        console.error('Ошибка сохранения звонков:', e);
        bellTimes = previous.common;
        bellTimesByDay = previous.byDay;
        bellTimesByClass = previous.byClass;
        bellTimesByClassDay = previous.byClassDay;
        showNotification('Не удалось сохранить звонки', 'error');
        return;
    }

    renderBellTimesEditor();
    renderSchedule();
    renderMobileSchedule();
    showNotification(
        !cls && day === null
            ? 'Общие звонки сохранены'
            : 'Звонки ' + bellScopeLabel(cls, day) + ' сохранены',
        'success'
    );
}

async function resetBellTimes() {
    if (!checkAdmin()) return;

    const cls = getSelectedBellClass();
    const day = getSelectedBellDay();
    let question;
    if (!cls && day === null) question = 'Сбросить общий шаблон и все звонки по дням и классам?';
    else if (cls && day !== null) question = 'Сбросить звонки для ' + cls + ' на ' + DAYS[day].toLowerCase() + '?';
    else if (cls) question = 'Сбросить звонки для ' + cls + '?';
    else question = 'Сбросить звонки на ' + DAYS[day].toLowerCase() + ' для всех классов?';
    if (!confirm(question)) return;

    const previous = {
        common: bellTimes,
        byDay: bellTimesByDay,
        byClass: bellTimesByClass,
        byClassDay: bellTimesByClassDay
    };

    let patch;
    if (!cls && day === null) {
        bellTimes = [...DEFAULT_BELL_TIMES];
        bellTimesByDay = normalizeBellTimesByDay({});
        bellTimesByClass = clearedBellTimesByClass();
        bellTimesByClassDay = clearedBellTimesByClassDay();
        patch = { bellTimes, bellTimesByDay, bellTimesByClass, bellTimesByClassDay, lessonsPerDay };
    } else if (!cls) {
        const next = normalizeBellTimesByDay(bellTimesByDay);
        next[String(day)] = [];
        bellTimesByDay = next;
        patch = { bellTimesByDay, lessonsPerDay };
    } else if (day === null) {
        const next = normalizeBellTimesByClass(bellTimesByClass);
        next[cls] = [];
        bellTimesByClass = next;
        patch = { bellTimesByClass, lessonsPerDay };
    } else {
        const next = normalizeBellTimesByClassDay(bellTimesByClassDay);
        if (!next[cls]) next[cls] = emptyBellDayMap();
        next[cls][String(day)] = [];
        bellTimesByClassDay = next;
        patch = { bellTimesByClassDay, lessonsPerDay };
    }

    try {
        await saveSettingsToFirestore(patch);
    } catch (e) {
        console.error('Ошибка сброса звонков:', e);
        bellTimes = previous.common;
        bellTimesByDay = previous.byDay;
        bellTimesByClass = previous.byClass;
        bellTimesByClassDay = previous.byClassDay;
        showNotification('Не удалось сбросить звонки', 'error');
        return;
    }

    renderBellTimesEditor();
    renderSchedule();
    renderMobileSchedule();
    showNotification(
        !cls && day === null
            ? 'Все звонки сброшены'
            : 'Звонки ' + bellScopeLabel(cls, day) + ' сброшены',
        'success'
    );
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    initBellDaySelect, initBellClassSelect, initBellSelectors, getSelectedBellClass,
    getSelectedBellDay, bellScopeLabel, renderBellTimesEditor, onBellDayChange,
    saveBellTimes, resetBellTimes
});
