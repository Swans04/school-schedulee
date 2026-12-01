// ==================== ОПЕРАЦИИ АДМИНИСТРАТОРА ====================

function adminSelection() {
    return {
        day: parseInt(document.getElementById('adminDay').value),
        lesson: parseInt(document.getElementById('adminLesson').value),
        cls: document.getElementById('adminClass').value
    };
}

function findSelectedLesson() {
    const { day, lesson, cls } = adminSelection();
    return scheduleData.find(l => l.day === day && l.lesson === lesson && l.class === cls) || null;
}

function updateAdminContext() {
    const el = document.getElementById('adminContext');
    if (!el) return;

    const day = parseInt(document.getElementById('adminDay').value);
    const lesson = parseInt(document.getElementById('adminLesson').value);
    const cls = document.getElementById('adminClass').value;
    if (!Number.isInteger(day) || !DAYS[day] || !Number.isInteger(lesson) || !cls) {
        el.textContent = 'Новый урок';
        return;
    }

    const existing = findSelectedLesson();
    let text = cls + ' · ' + DAYS[day] + ' · ' + (lesson + 1) + '-й урок';
    text += existing && existing.subject ? ' · ' + existing.subject : ' · новый';
    el.textContent = text;
}

// Подставляет урок из ячейки в форму.
function prefillAdminForm(lesson, cls) {
    const existing = scheduleData.find(l =>
        l.day === currentDay && l.lesson === lesson && l.class === cls
    ) || null;

    document.getElementById('adminDay').value = currentDay;
    document.getElementById('adminLesson').value = lesson;
    document.getElementById('adminClass').value = cls;
    document.getElementById('adminSubject').value = existing ? existing.subject : '';
    document.getElementById('adminRoom').value = existing ? existing.room : '';
    setSelectedTeachers(existing && existing.teacher
        ? existing.teacher.split('/').map(s => s.trim()).filter(Boolean)
        : []);
    updateAdminContext();
}

function bindAdminContext() {
    ['adminDay', 'adminLesson', 'adminClass'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', updateAdminContext);
    });
}

async function addLesson() {
    if (!checkAdmin()) return;

    const day = parseInt(document.getElementById('adminDay').value);
    const lesson = parseInt(document.getElementById('adminLesson').value);
    const cls = document.getElementById('adminClass').value;
    const subject = document.getElementById('adminSubject').value.trim();
    const room = document.getElementById('adminRoom').value.trim();

    if (!Number.isInteger(day) || day < 0 || day > 6) {
        showNotification('Выберите день недели', 'error');
        return;
    }
    if (!Number.isInteger(lesson) || lesson < 0 || lesson >= lessonsPerDay) {
        showNotification('Выберите урок', 'error');
        return;
    }
    if (!CLASSES.includes(cls)) {
        showNotification('Выберите класс', 'error');
        return;
    }

    // Собираем учителей из чекбоксов
    const teachers = getSelectedTeachers();
    const teacher = teachers.join(' / ');

    if (!subject) {
        showNotification('Укажите предмет', 'error');
        return;
    }

    try {
        const existing = scheduleData.find(l =>
            l.day === day && l.lesson === lesson && l.class === cls
        );
        const expected = existing ? (existing.updatedAt || null) : null;

        await saveLessonToFirestore({
            class: cls, day: day, lesson: lesson,
            subject: subject,
            teacher: teacher,
            room: room
        }, expected);
        if (currentDay === day) {
            await loadScheduleForDay(currentDay);
        }
        updateFilterOptions();
        renderSchedule();
        renderMobileSchedule();
        updateStats();
        updateAdminContext();
        if (typeof clearAdminDraft === 'function') clearAdminDraft();
        showNotification('Урок сохранён', 'success');
    } catch (e) {
        console.error(e);
        if (isConflictError(e)) {
            if (currentDay === day) await loadScheduleForDay(currentDay);
            refreshScheduleViews();
            showNotification('Урок уже изменил другой администратор. Данные обновлены, попробуйте снова.', 'error');
            return;
        }
        showNotification('Не удалось сохранить урок', 'error');
    }
}

// Одна кнопка сохранения: и создаёт, и обновляет.
async function saveAdminLesson() {
    await addLesson();
}

async function deleteLesson() {
    if (!checkAdmin()) return;
    const { day, lesson, cls } = adminSelection();
    const existing = findSelectedLesson();

    if (!existing) {
        showNotification('В этой ячейке нет урока', 'error');
        return;
    }

    const label = cls + ' · ' + DAYS[day] + ' · ' + (lesson + 1) + '-й урок' +
        (existing.subject ? ' · ' + existing.subject : '');
    if (!confirm('Удалить урок «' + label + '»?')) return;

    try {
        await deleteLessonFromFirestore(day, lesson, cls);
        if (currentDay === day) {
            await loadScheduleForDay(currentDay);
        }
        updateStats();
        renderSchedule();
        renderMobileSchedule();
        clearAdminForm();
        updateAdminContext();

        showNotification('Урок удалён', 'success', {
            label: 'Вернуть',
            onClick: async () => {
                await saveLessonToFirestore({
                    class: cls,
                    day: day,
                    lesson: lesson,
                    subject: existing.subject || '',
                    teacher: existing.teacher || '',
                    room: existing.room || ''
                }, null);
                if (currentDay === day) await loadScheduleForDay(currentDay);
                renderSchedule();
                renderMobileSchedule();
                updateStats();
                showNotification('Урок восстановлен', 'success');
            }
        });
    } catch (e) {
        console.error(e);
        showNotification('Не удалось удалить урок', 'error');
    }
}

function clearAdminForm() {
    document.getElementById('adminSubject').value = '';
    document.getElementById('adminRoom').value = '';
    setSelectedTeachers([]);
    updateAdminContext();
    if (typeof clearAdminDraft === 'function') clearAdminDraft();
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    addLesson, saveAdminLesson, updateLesson: saveAdminLesson, deleteLesson, clearAdminForm,
    prefillAdminForm, updateAdminContext, bindAdminContext
});
