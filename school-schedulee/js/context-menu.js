// ==================== КОНТЕКСТНОЕ МЕНЮ ====================
function setupContextMenu() {
    document.addEventListener('click', () => {
        document.getElementById('contextMenu').classList.remove('active');
    });
}

function showContextMenu(e, day, lesson, cls) {
    if (!currentUser) return;
    e.preventDefault();
    contextTarget = { day, lesson, cls };
    const menu = document.getElementById('contextMenu');
    menu.style.left = e.pageX + 'px';
    menu.style.top = e.pageY + 'px';
    menu.classList.add('active');
}

function editFromContext() {
    if (!contextTarget) return;
    const lesson = scheduleData.find(l =>
        l.day === contextTarget.day &&
        l.lesson === contextTarget.lesson &&
        l.class === contextTarget.cls
    );

    document.getElementById('adminDay').value = contextTarget.day;
    document.getElementById('adminLesson').value = contextTarget.lesson;
    document.getElementById('adminClass').value = contextTarget.cls;
    document.getElementById('adminSubject').value = lesson ? lesson.subject : '';
    document.getElementById('adminRoom').value = lesson ? lesson.room : '';

    // Разбираем "Васильев Н.И. / Петрова М.С." в массив
    const teachers = lesson && lesson.teacher
        ? lesson.teacher.split('/').map(s => s.trim()).filter(Boolean)
        : [];
    setSelectedTeachers(teachers);

    document.getElementById('contextMenu').classList.remove('active');
    document.getElementById('adminPanel').scrollIntoView({ behavior: 'smooth' });
    showNotification('Данные подставлены в форму. Измените и нажмите "Добавить"');
}

function deleteFromContext() {
    if (!contextTarget) return;
    document.getElementById('adminDay').value = contextTarget.day;
    document.getElementById('adminLesson').value = contextTarget.lesson;
    document.getElementById('adminClass').value = contextTarget.cls;
    document.getElementById('contextMenu').classList.remove('active');
    deleteLesson();
}

function copyLesson() {
    if (!contextTarget) return;
    const lesson = scheduleData.find(l =>
        l.day === contextTarget.day &&
        l.lesson === contextTarget.lesson &&
        l.class === contextTarget.cls
    );
    if (lesson) {
        clipboardLesson = { ...lesson };
        showNotification('Занятие скопировано');
    } else {
        showNotification('Нет занятия для копирования', 'error');
    }
    document.getElementById('contextMenu').classList.remove('active');
}

async function pasteLesson() {
    if (!contextTarget || !clipboardLesson) {
        showNotification('Нечего вставлять', 'error');
        return;
    }
    try {
        await saveLessonToFirestore({
            class: contextTarget.cls,
            day: contextTarget.day,
            lesson: contextTarget.lesson,
            subject: clipboardLesson.subject,
            teacher: clipboardLesson.teacher,
            room: clipboardLesson.room
        });
        if (currentDay === contextTarget.day) {
            await loadScheduleForDay(currentDay);
        }
        updateStats();
        renderSchedule();
        renderMobileSchedule();
        showNotification('Занятие вставлено', 'success');
    } catch (e) {
        console.error(e);
        showNotification('Ошибка вставки', 'error');
    }
    document.getElementById('contextMenu').classList.remove('active');
}