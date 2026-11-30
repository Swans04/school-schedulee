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
    renderMobileSchedule();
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
    updateUrlState();
    renderMobileSchedule();
}

// ==================== ОТРИСОВКА МОБИЛЬНОГО СПИСКА ====================
function renderMobileSchedule() {
    const list = document.getElementById('mobileScheduleList');
    const sel = document.getElementById('mobileClassSelect');
    if (!list || !sel) return;

    if (scheduleStatus === 'loading') {
        list.innerHTML = '<div class="mobile-empty">Загружаем расписание…</div>';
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
        const time = bellTimes[num] || DEFAULT_BELL_TIMES[num] || '';
        html += '<div class="mobile-lesson-card">';
        html +=   '<div class="mobile-lesson-head">';
        html +=     '<div class="mobile-lesson-num">' + (num + 1) + '</div>';
        html +=     '<div class="mobile-lesson-time">' + escapeHtml(formatTimeRange(time)) + '</div>';
        html +=   '</div>';
        html +=   '<div class="mobile-lesson-body">';
        byLesson[num].forEach(l => {
            const badge = l.override
                ? '<span class="override-badge">' + (l.cancel ? 'Отмена' : 'Замена') + '</span>'
                : '';
            html += '<div class="mobile-lesson-item' + (l.override ? ' is-override' : '') + '">';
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
        tbody.innerHTML = stateRow('Загружаем расписание…');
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
        const timeStr = bellTimes[lessonNum] || (DEFAULT_BELL_TIMES[lessonNum] || '');
        numCell.innerHTML = '<div class="lesson-number-cell">' + (lessonNum + 1) + '</div><div class="lesson-time-cell">' + escapeHtml(formatTimeRange(timeStr)) + '</div>';
        row.appendChild(numCell);

        classesToShow.forEach(cls => {
            const cell = document.createElement('td');
            cell.className = 'lesson-cell';

            let filtered = lessonsForCell(lessonNum, cls);

            if (filterTeacher) filtered = filtered.filter(l => lessonHasTeacher(l, filterTeacher));
            if (filterSubject) filtered = filtered.filter(l => l.subject === filterSubject);

            if (filtered.length > 0) {
                cell.innerHTML = filtered.map(l => {
                    const badge = l.override
                        ? '<span class="override-badge">' + (l.cancel ? 'Отмена' : 'Замена') + '</span>'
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
                    return '<div class="lesson-subject">' + badge + escapeHtml(l.subject) + '</div>' +
                           teacherHtml +
                           roomHtml +
                           original;
                }).join('<hr class="lesson-separator">');
                if (filterTeacher) cell.classList.add('teacher-match');
                if (filtered.some(l => l.override)) cell.classList.add('override');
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
                document.getElementById('adminPanel').scrollIntoView({ behavior: 'smooth' });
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
    syncDayButtons, selectDay, updateScheduleTitles, formatTeachers, lessonHasTeacher, formatTimeRange, setDateControls, initMobileClassSelect, renderMobileSchedule, renderSchedule, getSavedClass, saveClassChoice, onMobileClassChange
});
