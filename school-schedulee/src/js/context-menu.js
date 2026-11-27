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

    // В режиме даты копирование шаблона не имеет смысла.
    const copy = document.getElementById('ctxCopy');
    const paste = document.getElementById('ctxPaste');
    if (copy) copy.classList.toggle('disabled', !!currentDate);
    if (paste) paste.classList.toggle('disabled', !!currentDate);

    const menu = document.getElementById('contextMenu');
    menu.style.left = e.pageX + 'px';
    menu.style.top = e.pageY + 'px';
    menu.classList.add('active');
}

function editFromContext() {
    if (!contextTarget) return;
    document.getElementById('contextMenu').classList.remove('active');

    if (currentDate) {
        fillOverrideForm(contextTarget.lesson, contextTarget.cls);
        document.getElementById('adminPanel').scrollIntoView({ behavior: 'smooth' });
        showNotification('Замена подставлена в форму. Измените и нажмите "Сохранить замену"');
        return;
    }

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

    document.getElementById('adminPanel').scrollIntoView({ behavior: 'smooth' });
    showNotification('Данные подставлены в форму. Измените и нажмите "Добавить"');
}

async function deleteFromContext() {
    if (!contextTarget) return;
    document.getElementById('contextMenu').classList.remove('active');

    if (currentDate) {
        if (!checkAdmin()) return;
        try {
            await deleteOverrideFromFirestore(currentDate, contextTarget.lesson, contextTarget.cls);
            await loadOverridesForDate(currentDate);
            refreshScheduleViews();
            showNotification('Замена удалена', 'success');
        } catch (e) {
            console.error('Ошибка удаления замены:', e);
            showNotification('Ошибка удаления замены', 'error');
        }
        return;
    }

    document.getElementById('adminDay').value = contextTarget.day;
    document.getElementById('adminLesson').value = contextTarget.lesson;
    document.getElementById('adminClass').value = contextTarget.cls;
    deleteLesson();
}

function copyLesson() {
    if (!contextTarget) return;
    if (currentDate) {
        showNotification('В режиме даты копирование недоступно', 'error');
        document.getElementById('contextMenu').classList.remove('active');
        return;
    }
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
    if (currentDate) {
        showNotification('В режиме даты вставка недоступна', 'error');
        document.getElementById('contextMenu').classList.remove('active');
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

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    setupContextMenu, showContextMenu, editFromContext, deleteFromContext, copyLesson, pasteLesson
});
