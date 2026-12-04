// ==================== ЗАМЕНЫ НА ДАТУ ====================

// Слияние шаблона урока с заменой. Чистая функция, покрыта тестами.
function applyOverride(baseLessons, override) {
    if (!override) return baseLessons;

    if (override.cancel) {
        const original = baseLessons[0] || null;
        return [{
            cancel: true,
            override: true,
            subject: 'Отмена урока',
            teacher: '',
            room: '',
            originalSubject: original && original.subject ? original.subject : '',
            originalTeacher: original && original.teacher ? original.teacher : ''
        }];
    }

    const original = baseLessons[0] || null;
    return [{
        subject: override.subject || (original ? original.subject : ''),
        teacher: override.teacher || (original ? original.teacher : ''),
        room: override.room || (original ? original.room : ''),
        override: true,
        originalSubject: original && original.subject ? original.subject : ''
    }];
}

function getOverrideFor(lesson, cls) {
    if (!currentDate) return null;
    return overridesData.find(o => o.lesson === lesson && o.class === cls) || null;
}

function lessonsForCell(lesson, cls) {
    const base = scheduleData.filter(l =>
        l.day === currentDay && l.lesson === lesson && l.class === cls
    );
    return applyOverride(base, getOverrideFor(lesson, cls));
}

// Все уроки выбранного дня после замен. Нужны для проверки конфликтов.
function currentDayLessons() {
    const lessons = [];
    CLASSES.forEach(cls => {
        for (let n = 0; n < lessonsPerDay; n++) {
            lessonsForCell(n, cls).forEach(l => {
                if (!l.cancel) lessons.push({ ...l, class: cls, lesson: n });
            });
        }
    });
    return lessons;
}

function refreshScheduleViews() {
    renderSchedule();
    renderMobileSchedule();
    updateStats();
    updateDayStatus();
    updateConflicts();
}

// ---------- Загрузка ----------

async function loadOverridesForDate(date) {
    if (!date) {
        overridesData = [];
        return;
    }
    // Замены действуют только на свою дату. После неё — снова шаблон.
    if (date < todayISO()) {
        overridesData = [];
        return;
    }
    try {
        let rows;
        if (window.__firebaseReady && typeof db !== 'undefined' && db) {
            const snapshot = await overridesCol().where('date', '==', date).get();
            rows = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } else {
            rows = await restQuery('overrides', 'date', { stringValue: date });
        }
        overridesData = rows;
    } catch (e) {
        console.error('Ошибка загрузки замен:', e);
        overridesData = [];
    }
}

// Удаляет замены, чья дата уже прошла. Публичная страница и без этого
// показывает шаблон для прошедших дат, а админ чистит базу при входе.
async function cleanupExpiredOverrides() {
    if (!window.__firebaseReady || typeof db === 'undefined' || !db) return 0;

    try {
        const today = todayISO();
        const snapshot = await overridesCol().where('date', '<', today).get();
        if (snapshot.empty) return 0;

        const batch = db.batch();
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        clearPublicCache();
        return snapshot.size;
    } catch (e) {
        console.error('Не удалось удалить просроченные замены:', e);
        return 0;
    }
}

// ---------- Выбор даты ----------
async function selectDate(iso) {
    const nextDate = iso || null;
    if (nextDate !== currentDate) overridesData = [];
    currentDate = nextDate;

    // Режим переключаем сразу, не дожидаясь сети.
    const chip = document.getElementById('modeChip');
    if (chip) {
        chip.textContent = currentDate ? 'Режим: дата' : 'Режим: шаблон';
        chip.classList.toggle('is-date', !!currentDate);
    }

    if (currentDate) {
        currentDay = weekdayIndex(currentDate);
    } else if (currentDay > 4) {
        currentDay = 0;
    }

    syncDayButtons();

    const picker = document.getElementById('datePicker');
    if (picker) picker.value = currentDate || '';

    await loadScheduleForDay(currentDay);
    await loadOverridesForDate(currentDate);

    updateScheduleTitles();
    setDateControls();
    updateUrlState();
    refreshScheduleViews();

    const adminDaySel = document.getElementById('adminDay');
    if (adminDaySel) adminDaySel.value = currentDay;
    updateAdminContext();
}

// Переключение на предыдущий/следующий день от выбранной даты.
function shiftDate(delta) {
    if (!currentDate) return;
    const next = addDaysISO(currentDate, delta);
    if (next) selectDate(next);
}

function initOverrideSelects() {
    const lessonSel = document.getElementById('overrideLesson');
    if (lessonSel) {
        const current = lessonSel.value;
        lessonSel.innerHTML = '';
        for (let i = 0; i < lessonsPerDay; i++) {
            const opt = document.createElement('option');
            opt.value = i;
            opt.textContent = (i + 1) + ' урок';
            lessonSel.appendChild(opt);
        }
        if (current) lessonSel.value = current;
    }

    const classSel = document.getElementById('overrideClass');
    if (classSel) {
        const current = classSel.value;
        classSel.innerHTML = '';
        CLASSES.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = c;
            classSel.appendChild(opt);
        });
        if (current) classSel.value = current;
    }
}

// Подставляет урок из таблицы в форму замены.
function fillOverrideForm(lesson, cls) {
    const set = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.value = value;
    };

    const override = getOverrideFor(lesson, cls);
    const base = scheduleData.find(l =>
        l.day === currentDay && l.lesson === lesson && l.class === cls
    ) || {};

    set('overrideDate', currentDate || todayISO());
    set('overrideLesson', lesson);
    set('overrideClass', cls);
    set('overrideType', override && override.cancel ? 'cancel' : 'replace');
    set('overrideSubject', override && !override.cancel ? override.subject : (base.subject || ''));
    set('overrideTeacher', override && !override.cancel ? override.teacher : (base.teacher || ''));
    set('overrideRoom', override && !override.cancel ? override.room : (base.room || ''));
}

// ---------- Сохранение ----------

async function saveOverride() {
    if (!checkAdmin()) return;

    const date = document.getElementById('overrideDate').value;
    const lesson = parseInt(document.getElementById('overrideLesson').value);
    const cls = document.getElementById('overrideClass').value;
    const cancel = document.getElementById('overrideType').value === 'cancel';
    const subject = document.getElementById('overrideSubject').value.trim();
    const teacher = document.getElementById('overrideTeacher').value.trim();
    const room = document.getElementById('overrideRoom').value.trim();

    if (!date) { showNotification('Укажите дату замены', 'error'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { showNotification('Неверная дата', 'error'); return; }
    if (date < todayISO()) { showNotification('Прошедшую дату менять нельзя', 'error'); return; }
    if (!CLASSES.includes(cls)) { showNotification('Выберите класс', 'error'); return; }
    if (!Number.isInteger(lesson) || lesson < 0 || lesson >= lessonsPerDay) {
        showNotification('Выберите урок', 'error');
        return;
    }
    if (!cancel && !subject) { showNotification('Укажите предмет', 'error'); return; }

    try {
        // Если эта дата открыта, знаем версию замены и ловим одновременную правку.
        let expected;
        if (currentDate === date) {
            const current = overridesData.find(o => o.lesson === lesson && o.class === cls);
            expected = current ? (current.updatedAt || null) : null;
        }

        await saveOverrideToFirestore({
            date, lesson, class: cls, cancel, subject, teacher, room
        }, expected);
        if (date === todayISO()) await loadTodayOverridesCount();
        if (currentDate === date) {
            await loadOverridesForDate(date);
            refreshScheduleViews();
        }
        showNotification('Замена сохранена', 'success');
    } catch (e) {
        console.error('Ошибка сохранения замены:', e);
        if (isConflictError(e)) {
            if (currentDate === date) {
                await loadOverridesForDate(date);
                refreshScheduleViews();
            }
            showNotification('Замену уже изменил другой администратор. Данные обновлены, попробуйте снова.', 'error');
            return;
        }
        showNotification('Ошибка сохранения замены', 'error');
    }
}

async function deleteOverride() {
    if (!checkAdmin()) return;

    const date = document.getElementById('overrideDate').value;
    const lesson = parseInt(document.getElementById('overrideLesson').value);
    const cls = document.getElementById('overrideClass').value;

    if (!date) { showNotification('Укажите дату', 'error'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { showNotification('Неверная дата', 'error'); return; }
    if (!CLASSES.includes(cls)) { showNotification('Выберите класс', 'error'); return; }
    if (!Number.isInteger(lesson) || lesson < 0 || lesson >= lessonsPerDay) {
        showNotification('Выберите урок', 'error');
        return;
    }

    try {
        const docId = date + '_' + lesson + '_' + cls;
        const snap = await overridesCol().doc(docId).get();
        if (!snap.exists) {
            showNotification('Замены на эту дату нет', 'error');
            return;
        }
        const existing = snap.data();
        if (!confirm('Удалить замену ' + cls + ' на ' + formatDateRu(date) + ', ' + (lesson + 1) + '-й урок?')) return;

        await deleteOverrideFromFirestore(date, lesson, cls);
        if (date === todayISO()) await loadTodayOverridesCount();
        if (currentDate === date) {
            await loadOverridesForDate(date);
            refreshScheduleViews();
        }
        showNotification('Замена удалена', 'success', {
            label: 'Вернуть',
            onClick: async () => {
                await saveOverrideToFirestore({
                    date: date,
                    lesson: lesson,
                    class: cls,
                    cancel: !!existing.cancel,
                    subject: existing.subject || '',
                    teacher: existing.teacher || '',
                    room: existing.room || ''
                }, null);
                if (currentDate === date) {
                    await loadOverridesForDate(date);
                    refreshScheduleViews();
                }
                showNotification('Замена восстановлена', 'success');
            }
        });
    } catch (e) {
        console.error('Ошибка удаления замены:', e);
        showNotification('Не удалось удалить замену', 'error');
    }
}

// ---------- Конфликты ----------

function updateConflicts() {
    const box = document.getElementById('conflictsBox');
    if (!box) return;

    if (!currentUser) {
        box.style.display = 'none';
        box.innerHTML = '';
        return;
    }

    const conflicts = findConflicts(currentDayLessons());
    if (conflicts.length === 0) {
        box.style.display = 'none';
        box.innerHTML = '';
        return;
    }

    box.style.display = 'block';
    box.innerHTML =
        '<div class="conflicts-title">Конфликты в расписании</div>' +
        '<ul>' + conflicts.map(c => '<li>' + escapeHtml(conflictText(c)) + '</li>').join('') + '</ul>';
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    applyOverride, getOverrideFor, lessonsForCell, currentDayLessons, refreshScheduleViews, loadOverridesForDate, cleanupExpiredOverrides, selectDate, shiftDate, initOverrideSelects, fillOverrideForm, saveOverride, deleteOverride, updateConflicts
});
