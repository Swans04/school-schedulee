// ==================== ВЫБОР ДНЯ ====================
function syncDayButtons() {
    document.querySelectorAll('.day-btn').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.day) === currentDay);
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

async function selectDay(day) {
    currentDay = day;
    currentDate = null;
    const picker = document.getElementById('datePicker');
    if (picker) picker.value = '';

    syncDayButtons();

    await loadScheduleForDay(day);
    overridesData = [];

    updateScheduleTitles();
    renderSchedule();
    renderMobileSchedule();
    updateStats();
    updateConflicts();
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
    }

    const title = document.getElementById('scheduleTitle');
    if (title) title.textContent = titleText;
    const titleMobile = document.getElementById('scheduleTitleMobile');
    if (titleMobile) titleMobile.textContent = titleText;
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
    renderMobileSchedule();
}

// ==================== ОТРИСОВКА МОБИЛЬНОГО СПИСКА ====================
function renderMobileSchedule() {
    const list = document.getElementById('mobileScheduleList');
    const sel = document.getElementById('mobileClassSelect');
    if (!list || !sel) return;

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

    const filterTeacher = document.getElementById('filterTeacher').value;
    const filterSubject = document.getElementById('filterSubject').value;

    let lessons = [];
    for (let n = 0; n < lessonsPerDay; n++) {
        lessonsForCell(n, cls).forEach(l => lessons.push({ ...l, lesson: n }));
    }

    if (filterTeacher) lessons = lessons.filter(l => lessonHasTeacher(l, filterTeacher));
    if (filterSubject) lessons = lessons.filter(l => l.subject === filterSubject);

    if (lessons.length === 0) {
        list.innerHTML = '<div class="mobile-empty">На этот день уроков нет</div>';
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
        html +=     '<div class="mobile-lesson-time">' + escapeHtml(time) + '</div>';
        html +=   '</div>';
        html +=   '<div class="mobile-lesson-body">';
        byLesson[num].forEach(l => {
            const badge = l.override
                ? '<span class="override-badge">' + (l.cancel ? 'Отмена' : 'Замена') + '</span>'
                : '';
            html += '<div class="mobile-lesson-item' + (l.override ? ' is-override' : '') + '">';
            html +=   '<div class="mobile-subject">' + badge + escapeHtml(l.subject) + '</div>';
            if (l.teacher) html += '<div class="mobile-teacher">' + formatTeachers(l.teacher) + '</div>';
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
    thNum.innerHTML = '<div class="th-num">№</div><div class="th-time">время</div>';
    headerRow.appendChild(thNum);

    classesToShow.forEach(cls => {
        const th = document.createElement('th');
        th.innerHTML = '<div class="class-header"><span class="class-name">' + escapeHtml(cls) + '</span></div>';
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);

    // Выходной без единой замены: таблицу не рисуем.
    if (currentDay > 4 && overridesData.length === 0) {
        tbody.innerHTML = '<tr><td class="empty-day" colspan="' + (classesToShow.length + 1) + '">Выходной день</td></tr>';
        return;
    }

    // Каникулы без замен: показываем название, уроки не рисуем.
    const holiday = currentDate ? holidayForDate(currentDate) : null;
    if (holiday && overridesData.length === 0) {
        tbody.innerHTML = '<tr><td class="empty-day" colspan="' + (classesToShow.length + 1) + '">' + escapeHtml(holiday.name || 'Каникулы') + '</td></tr>';
        return;
    }

    for (let lessonNum = 0; lessonNum < lessonsPerDay; lessonNum++) {
        const row = document.createElement('tr');
        row.className = 'lesson-row';

        const numCell = document.createElement('td');
        const timeStr = bellTimes[lessonNum] || (DEFAULT_BELL_TIMES[lessonNum] || '');
        numCell.innerHTML = '<div class="lesson-number-cell">' + (lessonNum + 1) + '</div><div class="lesson-time-cell">' + escapeHtml(timeStr) + '</div>';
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
            cell.addEventListener('contextmenu', (e) => showContextMenu(e, currentDay, lessonNum, cls));
            cell.addEventListener('click', () => {
                if (currentUser) {
                    if (currentDate) {
                        fillOverrideForm(lessonNum, cls);
                    } else {
                        document.getElementById('adminDay').value = currentDay;
                        document.getElementById('adminLesson').value = lessonNum;
                        document.getElementById('adminClass').value = cls;
                    }
                    document.getElementById('adminPanel').scrollIntoView({ behavior: 'smooth' });
                }
            });

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    }
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    syncDayButtons, selectDay, updateScheduleTitles, formatTeachers, lessonHasTeacher, initMobileClassSelect, renderMobileSchedule, renderSchedule
});
