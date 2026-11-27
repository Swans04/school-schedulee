// ==================== ВЫБОР ДНЯ ====================
async function selectDay(day) {
    currentDay = day;
    document.querySelectorAll('.day-btn').forEach(btn => {
        btn.classList.toggle('active', parseInt(btn.dataset.day) === day);
    });

    const titleText = 'Расписание на ' + DAYS[day].toLowerCase();
    document.getElementById('scheduleTitle').textContent = titleText;
    const titleMobile = document.getElementById('scheduleTitleMobile');
    if (titleMobile) titleMobile.textContent = titleText;

    await loadScheduleForDay(day);
    renderSchedule();
    renderMobileSchedule();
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

    const filterTeacher = document.getElementById('filterTeacher').value;
    const filterSubject = document.getElementById('filterSubject').value;

    let lessons = scheduleData.filter(l =>
        l.day === currentDay && l.class === cls
    );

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
            html += '<div class="mobile-lesson-item">';
            html +=   '<div class="mobile-subject">' + escapeHtml(l.subject) + '</div>';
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
    thNum.innerHTML = '<div>№</div><div style="font-size:0.7rem;font-weight:400;">время</div>';
    headerRow.appendChild(thNum);

    classesToShow.forEach(cls => {
        const th = document.createElement('th');
        th.innerHTML = '<div class="class-header"><span class="class-name">' + escapeHtml(cls) + '</span></div>';
        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);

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

            const lessons = scheduleData.filter(l =>
                l.day === currentDay &&
                l.lesson === lessonNum &&
                l.class === cls
            );

            let filtered = lessons;
            if (filterTeacher) filtered = filtered.filter(l => lessonHasTeacher(l, filterTeacher));
            if (filterSubject) filtered = filtered.filter(l => l.subject === filterSubject);

            if (filtered.length > 0) {
                cell.innerHTML = filtered.map(l => {
                    const teacherHtml = l.teacher
                        ? '<div class="lesson-teacher">' + formatTeachers(l.teacher) + '</div>'
                        : '';
                    const roomHtml = l.room
                        ? '<div class="lesson-room">' + escapeHtml(l.room) + '</div>'
                        : '';
                    return '<div class="lesson-subject">' + escapeHtml(l.subject) + '</div>' +
                           teacherHtml +
                           roomHtml;
                }).join('<hr style="border:none;border-top:1px solid var(--color-border);margin:0.3rem 0;">');
                if (filterTeacher) cell.style.backgroundColor = '#D6E8F5';
            } else {
                cell.classList.add('empty');
                cell.innerHTML = '<span style="color:#ccc;font-size:0.8rem;">—</span>';
            }

            cell.dataset.day = currentDay;
            cell.dataset.lesson = lessonNum;
            cell.dataset.cls = cls;
            cell.addEventListener('contextmenu', (e) => showContextMenu(e, currentDay, lessonNum, cls));
            cell.addEventListener('click', () => {
                if (currentUser) {
                    document.getElementById('adminDay').value = currentDay;
                    document.getElementById('adminLesson').value = lessonNum;
                    document.getElementById('adminClass').value = cls;
                    document.getElementById('adminPanel').scrollIntoView({ behavior: 'smooth' });
                }
            });

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    }
}