// ==================== ВЫБОР ДНЯ ====================
function syncDayButtons() {
    const today = weekdayIndex(todayISO());
    document.querySelectorAll('.day-btn').forEach(btn => {
        const day = parseInt(btn.dataset.day);
        const active = day === currentDay;
        btn.classList.toggle('active', active);
        btn.classList.toggle('is-today', day === today);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    syncStickyControls();

    // На телефоне активный день может быть за краем: подкручиваем только полосу дней.
    const active = document.querySelector('.day-btn.active');
    if (active && active.parentElement) {
        const strip = active.parentElement;
        const left = active.offsetLeft;
        const right = left + active.offsetWidth;
        if (left < strip.scrollLeft) {
            strip.scrollLeft = Math.max(0, left - 8);
        } else if (right > strip.scrollLeft + strip.clientWidth) {
            strip.scrollLeft = right - strip.clientWidth + 8;
        }
    }
}

// Стрелки дат работают только в режиме даты, не в шаблоне недели.
function setDateControls() {
    document.querySelectorAll('.date-bar [data-date-shift]').forEach(btn => {
        btn.disabled = !currentDate;
        btn.setAttribute('aria-disabled', currentDate ? 'false' : 'true');
    });
}

function formatTimeRange(value) {
    return String(value || '').replace(' - ', '–');
}

async function selectDay(day) {
    currentDay = day;
    currentDate = null;
    const picker = document.getElementById('datePicker');
    if (picker) picker.value = '';

    syncDayButtons();
    setDateControls();

    await loadScheduleForDay(day);
    overridesData = [];

    updateScheduleTitles();
    renderSchedule();
    renderMobileSchedule();
    updateStats();
    updateConflicts();
    updateUrlState();

    const adminDaySel = document.getElementById('adminDay');
    if (adminDaySel) adminDaySel.value = day;
    updateAdminContext();
}

// ==================== СТАТУС ДНЯ ====================
function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
}

function updateDayStatus() {
    const parts = [];
    const holiday = currentDate ? holidayForDate(currentDate) : null;

    if (currentDate) {
        parts.push(holiday ? (holiday.name || 'Каникулы') : formatDateRu(currentDate));
        if (!holiday && weekdayIndex(currentDate) > 4 && scheduleStatus === 'ready' && scheduleData.length === 0) {
            parts.push('выходной день');
        }
    } else if (currentDay > 4) {
        parts.push('Выходной день');
    } else {
        parts.push(DAYS[currentDay]);
    }

    if (!holiday && scheduleStatus === 'ready' && scheduleData.length > 0) {
        const dayLessons = new Set(scheduleData.map(l => l.lesson)).size;
        parts.push(dayLessons + ' ' + plural(dayLessons, 'урок', 'урока', 'уроков'));
    }
    if (currentDate && overridesData.length > 0) {
        parts.push(overridesData.length + ' ' + plural(overridesData.length, 'замена', 'замены', 'замен'));
    }
    if (!currentDate && currentDay <= 4) {
        parts.push('шаблон недели');
    }
    if (!currentDate && todayOverridesCount > 0) {
        parts.push(todayOverridesCount + ' ' + plural(todayOverridesCount, 'замена', 'замены', 'замен') + ' сегодня');
    }

    const text = parts.join(' · ');
    const action = (!currentDate && todayOverridesCount > 0)
        ? ' <button type="button" class="day-status-action" onclick="selectDate(todayISO())">Открыть</button>'
        : '';
    const html = escapeHtml(text) + action;

    const desktop = document.getElementById('dayStatus');
    if (desktop) desktop.innerHTML = html;
    const mobile = document.getElementById('dayStatusMobile');
    if (mobile) mobile.innerHTML = html;
}

// ==================== ЗАГОЛОВКИ ====================
function updateScheduleTitles() {
    let titleText;
    if (currentDate) {
        const holiday = holidayForDate(currentDate);
        titleText = holiday
            ? (holiday.name || 'Каникулы') + ' — ' + formatDateRu(currentDate)
            : 'Расписание на ' + formatDateRu(currentDate);
    } else if (currentDay > 4) {
        titleText = 'Выходной день';
    } else {
        titleText = 'Расписание на ' + (DAYS_ACCUSATIVE[currentDay] || DAYS[currentDay].toLowerCase());
        if (currentDay === weekdayIndex(todayISO())) titleText += ' · сегодня';
    }

    const title = document.getElementById('scheduleTitle');
    if (title) title.textContent = titleText;
    const titleMobile = document.getElementById('scheduleTitleMobile');
    if (titleMobile) titleMobile.textContent = titleText;

    if (schoolName) document.title = schoolName + ' — ' + titleText;
    updateDayStatus();
    syncStickyControls();

    const chip = document.getElementById('modeChip');
    if (chip) {
        chip.textContent = currentDate ? 'Режим: дата' : 'Режим: шаблон';
        chip.classList.toggle('is-date', !!currentDate);
    }
    setDateControls();
}

// ==================== ФОРМАТИРОВАНИЕ УЧИТЕЛЕЙ ====================
// Превращает "Васильев Н.И. / Петрова М.С." в две строки
function formatTeachers(str) {
    if (!str) return '';
    return str.split('/').map(s => escapeHtml(s.trim())).filter(Boolean).join('<br>');
}

// Проверяет, входит ли учитель в список (даже если их несколько через /)
function lessonHasTeacher(lesson, teacherName) {
    if (!lesson.teacher || !teacherName) return false;
    return lesson.teacher.split('/').map(s => s.trim()).includes(teacherName);
}

// ==================== ИНИЦИАЛИЗАЦИЯ МОБИЛЬНОГО СЕЛЕКТОРА ====================
function initMobileClassSelect() {
    const sel = document.getElementById('mobileClassSelect');
    if (!sel) return;
    sel.innerHTML = '';
    CLASSES.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        sel.appendChild(opt);
    });
    const saved = getSavedClass();
    if (saved && CLASSES.includes(saved)) sel.value = saved;
    syncStickyClassOptions();
    renderMobileSchedule();
}

// Компактная липкая панель на телефоне: день, класс, дата.
function syncStickyClassOptions() {
    const sticky = document.getElementById('stickyClass');
    const source = document.getElementById('mobileClassSelect');
    if (!sticky || !source) return;

    sticky.innerHTML = '';
    CLASSES.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        sticky.appendChild(opt);
    });
    if (source.value && CLASSES.includes(source.value)) sticky.value = source.value;
}

function syncStickyControls() {
    const day = document.getElementById('stickyDay');
    if (day) day.value = String(currentDay);

    const cls = document.getElementById('stickyClass');
    const source = document.getElementById('mobileClassSelect');
    if (cls && source && source.value) cls.value = source.value;

    const date = document.getElementById('stickyDate');
    if (date) date.value = currentDate || '';
}

function initMobileSticky() {
    const day = document.getElementById('stickyDay');
    if (day) {
        day.innerHTML = '';
        DAYS.forEach((name, index) => {
            const opt = document.createElement('option');
            opt.value = index;
            opt.textContent = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'][index] || name;
            day.appendChild(opt);
        });
        day.onchange = () => selectDay(parseInt(day.value));
    }

    const cls = document.getElementById('stickyClass');
    if (cls) {
        syncStickyClassOptions();
        cls.onchange = () => {
            const mobile = document.getElementById('mobileClassSelect');
            if (mobile) mobile.value = cls.value;
            onMobileClassChange();
        };
    }

    const date = document.getElementById('stickyDate');
    if (date) date.onchange = () => selectDate(date.value);

    syncStickyControls();
}

// Выбранный класс запоминается и попадает в URL.
function getSavedClass() {
    try {
        const saved = localStorage.getItem('schedule.class');
        if (saved) return saved;
    } catch (e) { /* приватный режим */ }
    return '';
}

function saveClassChoice(cls) {
    try {
        if (cls) localStorage.setItem('schedule.class', cls);
    } catch (e) { /* приватный режим */ }
}

function onMobileClassChange() {
    const sel = document.getElementById('mobileClassSelect');
    if (sel) {
        saveClassChoice(sel.value);
        const filter = document.getElementById('filterClass');
        if (filter) filter.value = '';
    }
    const sticky = document.getElementById('stickyClass');
    if (sticky && sel) sticky.value = sel.value;
    updateUrlState();
    renderMobileSchedule();
}

// ==================== ОТРИСОВКА МОБИЛЬНОГО СПИСКА ====================
function renderMobileSchedule() {
    const list = document.getElementById('mobileScheduleList');
    const sel = document.getElementById('mobileClassSelect');
    if (!list || !sel) return;

    if (scheduleStatus === 'loading') {
        list.innerHTML = Array.from({ length: 3 }, () =>
            '<div class="skeleton-card">' +
                '<div class="skeleton-rail"><span class="skeleton skeleton-num"></span><span class="skeleton skeleton-time"></span></div>' +
                '<div class="skeleton-body"><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line short"></span></div>' +
            '</div>'
        ).join('');
        return;
    }
    if (scheduleStatus === 'error') {
        list.innerHTML = '<div class="mobile-empty">Не удалось загрузить расписание.<br><button class="btn btn-secondary btn-small" onclick="retrySchedule()">Повторить</button></div>';
        return;
    }

    const cls = sel.value;
    if (!cls) {
        list.innerHTML = '<div class="mobile-empty">Выберите класс</div>';
        return;
    }

    if (currentDay > 4 && overridesData.length === 0) {
        list.innerHTML = '<div class="mobile-empty">Выходной день</div>';
        return;
    }

    const holiday = currentDate ? holidayForDate(currentDate) : null;
    if (holiday && overridesData.length === 0) {
        list.innerHTML = '<div class="mobile-empty">' + escapeHtml(holiday.name || 'Каникулы') + '</div>';
        return;
    }

    if (scheduleData.length === 0) {
        list.innerHTML = '<div class="mobile-empty">На этот день уроков нет</div>';
        return;
    }

    const filterTeacher = document.getElementById('filterTeacher').value;
    const filterSubject = document.getElementById('filterSubject').value;

    let lessons = [];
    for (let n = 0; n < lessonsPerDay; n++) {
        lessonsForCell(n, cls).forEach(l => lessons.push({ ...l, lesson: n }));
    }

    if (filterTeacher) lessons = lessons.filter(l => lessonHasTeacher(l, filterTeacher));
    if (filterSubject) lessons = lessons.filter(l => l.subject === filterSubject);

    if (lessons.length === 0) {
        const filtered = !!(filterTeacher || filterSubject);
        list.innerHTML = '<div class="mobile-empty">' + (filtered ? 'Нет уроков по выбранным фильтрам' : 'В этот день уроков нет') + '</div>';
        return;
    }

    const byLesson = {};
    lessons.forEach(l => {
        if (!byLesson[l.lesson]) byLesson[l.lesson] = [];
        byLesson[l.lesson].push(l);
    });

    const lessonNumbers = Object.keys(byLesson).map(Number).sort((a, b) => a - b);

    let html = '';
    lessonNumbers.forEach(num => {
        const time = getBellTimesForClassDay(cls, currentDay)[num] || DEFAULT_BELL_TIMES[num] || '';
        html += '<div class="mobile-lesson-card">';
        html +=   '<div class="mobile-lesson-head">';
        html +=     '<div class="mobile-lesson-num">' + (num + 1) + '</div>';
        html +=     '<div class="mobile-lesson-time">' + escapeHtml(formatTimeRange(time)) + '</div>';
        html +=   '</div>';
        html +=   '<div class="mobile-lesson-body">';
        byLesson[num].forEach(l => {
            const badge = l.override
                ? '<span class="override-badge' + (l.cancel ? ' cancel' : '') + '">' + (l.cancel ? 'Отмена' : 'Замена') + '</span>'
                : '';
            html += '<div class="mobile-lesson-item' + (l.override ? ' is-override' : '') + (l.cancel ? ' is-cancel' : '') + '">';
            html +=   '<div class="mobile-subject">' + badge + escapeHtml(l.subject) + '</div>';
            if (l.teacher) html += '<div class="mobile-teacher">' + formatTeachers(l.teacher) + '</div>';
            if (l.originalSubject) html += '<div class="mobile-teacher">было: ' + escapeHtml(l.originalSubject) + '</div>';
            if (l.room) html += '<div class="mobile-room">' + escapeHtml(l.room) + '</div>';
            html += '</div>';
        });
        html +=   '</div>';
        html += '</div>';
    });

    list.innerHTML = html;
}

// ==================== ОТРИСОВКА ТАБЛИЦЫ (ДЕСКТОП) ====================
function renderSchedule() {
    const thead = document.getElementById('scheduleHead');
    const tbody = document.getElementById('scheduleBody');
    thead.innerHTML = '';
    tbody.innerHTML = '';

    const filterClass = document.getElementById('filterClass').value;
    const filterTeacher = document.getElementById('filterTeacher').value;
    const filterSubject = document.getElementById('filterSubject').value;

    let classesToShow = filterClass ? [filterClass] : CLASSES;

    const headerRow = document.createElement('tr');
    const thNum = document.createElement('th');
    thNum.scope = 'col';
    thNum.innerHTML = '<div class="th-num">№</div><div class="th-time">время</div>';
    headerRow.appendChild(thNum);

    classesToShow.forEach(cls => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.innerHTML = '<div class="class-header"><span class="class-name">' + escapeHtml(cls) + '</span></div>';
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);

    const colspan = classesToShow.length + 1;
    const stateRow = (html) => '<tr><td class="empty-day" colspan="' + colspan + '">' + html + '</td></tr>';

    if (scheduleStatus === 'loading') {
        let skeleton = '';
        for (let row = 0; row < 4; row++) {
            skeleton += '<tr class="skeleton-row"><td class="row-head"><span class="skeleton skeleton-num"></span></td>';
            classesToShow.forEach(() => {
                skeleton += '<td><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line short"></span></td>';
            });
            skeleton += '</tr>';
        }
        tbody.innerHTML = skeleton;
        return;
    }
    if (scheduleStatus === 'error') {
        tbody.innerHTML = stateRow('Не удалось загрузить расписание.<br><button class="btn btn-secondary btn-small" onclick="retrySchedule()">Повторить</button>');
        return;
    }

    // Выходной без единой замены: таблицу не рисуем.
    if (currentDay > 4 && overridesData.length === 0) {
        tbody.innerHTML = stateRow('Выходной день');
        return;
    }

    // Каникулы без замен: показываем название, уроки не рисуем.
    const holiday = currentDate ? holidayForDate(currentDate) : null;
    if (holiday && overridesData.length === 0) {
        tbody.innerHTML = stateRow(escapeHtml(holiday.name || 'Каникулы'));
        return;
    }

    if (scheduleData.length === 0) {
        const hint = currentUser ? ' Администратор может добавить урок в панели ниже.' : '';
        tbody.innerHTML = stateRow('На этот день уроков нет.' + hint);
        return;
    }

    const filterActive = !!(filterClass || filterTeacher || filterSubject);
    if (filterActive) {
        const hasMatch = scheduleData.some(l => {
            if (filterClass && l.class !== filterClass) return false;
            if (filterTeacher && !lessonHasTeacher(l, filterTeacher)) return false;
            if (filterSubject && l.subject !== filterSubject) return false;
            return true;
        });
        if (!hasMatch) {
            tbody.innerHTML = stateRow('Нет уроков по выбранным фильтрам.<br><button class="btn btn-secondary btn-small" onclick="resetFilters()">Сбросить фильтры</button>');
            return;
        }
    }

    for (let lessonNum = 0; lessonNum < lessonsPerDay; lessonNum++) {
        const row = document.createElement('tr');
        row.className = 'lesson-row';

        const numCell = document.createElement('th');
        numCell.scope = 'row';
        numCell.className = 'row-head';
        const timeStr = getBellTimesForDay(currentDay)[lessonNum] || (DEFAULT_BELL_TIMES[lessonNum] || '');
        numCell.innerHTML = '<div class="lesson-number-cell">' + (lessonNum + 1) + '</div><div class="lesson-time-cell">' + escapeHtml(formatTimeRange(timeStr)) + '</div>';
        row.appendChild(numCell);

        classesToShow.forEach(cls => {
            const cell = document.createElement('td');
            cell.className = 'lesson-cell';

            let filtered = lessonsForCell(lessonNum, cls);

            if (filterTeacher) filtered = filtered.filter(l => lessonHasTeacher(l, filterTeacher));
            if (filterSubject) filtered = filtered.filter(l => l.subject === filterSubject);

            if (filtered.length > 0) {
                const classTimeStr = getBellTimesForClassDay(cls, currentDay)[lessonNum] || '';
                const classTimeHtml = classTimeStr && classTimeStr !== timeStr
                    ? '<div class="lesson-class-time">' + escapeHtml(formatTimeRange(classTimeStr)) + '</div>'
                    : '';
                cell.innerHTML = filtered.map(l => {
                    const badge = l.override
                        ? '<span class="override-badge' + (l.cancel ? ' cancel' : '') + '">' + (l.cancel ? 'Отмена' : 'Замена') + '</span>'
                        : '';
                    const original = l.originalSubject
                        ? '<div class="lesson-original">было: ' + escapeHtml(l.originalSubject) + '</div>'
                        : '';
                    const teacherHtml = l.teacher
                        ? '<div class="lesson-teacher">' + formatTeachers(l.teacher) + '</div>'
                        : '';
                    const roomHtml = l.room
                        ? '<div class="lesson-room">' + escapeHtml(l.room) + '</div>'
                        : '';
                    return classTimeHtml +
                           '<div class="lesson-subject">' + badge + escapeHtml(l.subject) + '</div>' +
                           teacherHtml +
                           roomHtml +
                           original;
                }).join('<hr class="lesson-separator">');
                if (filterTeacher) cell.classList.add('teacher-match');
                if (filtered.some(l => l.override)) cell.classList.add('override');
                if (filtered.some(l => l.cancel)) cell.classList.add('cancel');
            } else {
                cell.classList.add('empty');
                cell.innerHTML = '<span class="cell-empty-mark">—</span>';
            }

            cell.dataset.day = currentDay;
            cell.dataset.lesson = lessonNum;
            cell.dataset.cls = cls;
            cell.setAttribute('aria-label', cls + ', ' + (lessonNum + 1) + '-й урок');
            if (currentUser) cell.tabIndex = 0;

            const openCell = () => {
                if (!currentUser) return;
                if (currentDate) {
                    fillOverrideForm(lessonNum, cls);
                } else {
                    prefillAdminForm(lessonNum, cls);
                }
                openAdminPanel();
            };

            cell.addEventListener('contextmenu', (e) => showContextMenu(e, currentDay, lessonNum, cls));
            cell.addEventListener('click', openCell);
            cell.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openCell();
                }
            });

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    }
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    syncDayButtons, selectDay, updateScheduleTitles, updateDayStatus, formatTeachers, lessonHasTeacher, formatTimeRange, setDateControls, initMobileClassSelect, initMobileSticky, syncStickyControls, renderMobileSchedule, renderSchedule, getSavedClass, saveClassChoice, onMobileClassChange
});
