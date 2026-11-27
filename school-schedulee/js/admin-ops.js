// ==================== ОПЕРАЦИИ АДМИНИСТРАТОРА ====================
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
        await saveLessonToFirestore({
            class: cls, day: day, lesson: lesson,
            subject: subject,
            teacher: teacher,
            room: room
        });
        if (currentDay === day) {
            await loadScheduleForDay(currentDay);
        }
        updateFilterOptions();
        renderSchedule();
        renderMobileSchedule();
        updateStats();
        showNotification('Занятие сохранено', 'success');
    } catch (e) {
        console.error(e);
        showNotification('Ошибка сохранения', 'error');
    }
}

async function updateLesson() {
    if (!checkAdmin()) return;
    await addLesson();
}

async function deleteLesson() {
    if (!checkAdmin()) return;
    const day = parseInt(document.getElementById('adminDay').value);
    const lesson = parseInt(document.getElementById('adminLesson').value);
    const cls = document.getElementById('adminClass').value;

    try {
        await deleteLessonFromFirestore(day, lesson, cls);
        if (currentDay === day) {
            await loadScheduleForDay(currentDay);
        }
        updateStats();
        renderSchedule();
        clearAdminForm();
        showNotification('Занятие удалено', 'success');
    } catch (e) {
        console.error(e);
        showNotification('Ошибка удаления', 'error');
    }
}

function clearAdminForm() {
    document.getElementById('adminSubject').value = '';
    document.getElementById('adminRoom').value = '';
    setSelectedTeachers([]);
}