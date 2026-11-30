// ==================== КОЛИЧЕСТВО УРОКОВ ====================
async function changeLessonsCount(delta) {
    if (!checkAdmin()) return;
    const newCount = lessonsPerDay + delta;
    if (newCount < 1 || newCount > 10) {
        showNotification('Количество уроков: от 1 до 10', 'error');
        return;
    }
    const previous = lessonsPerDay;
    lessonsPerDay = newCount;
    try {
        await saveSettingsToFirestore({ lessonsPerDay });
    } catch (e) {
        console.error('Ошибка сохранения количества уроков:', e);
        lessonsPerDay = previous;
        showNotification('Не удалось сохранить количество уроков', 'error');
        return;
    }
    updateLessonsCountUI();
    renderBellTimesEditor();
    renderAdminLessonSelect();
    initOverrideSelects();
    renderSchedule();
    updateStats();
    showNotification('Уроков в день: ' + lessonsPerDay, 'success');
}

function updateLessonsCountUI() {
    const el = document.getElementById('lessonsCountValue');
    if (el) el.textContent = lessonsPerDay;
}

function renderAdminLessonSelect() {
    const lessonSel = document.getElementById('adminLesson');
    if (!lessonSel) return;
    const cur = lessonSel.value;
    lessonSel.innerHTML = '';
    for (let i = 0; i < lessonsPerDay; i++) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = (i + 1) + ' урок';
        lessonSel.appendChild(opt);
    }
    if (parseInt(cur) < lessonsPerDay) lessonSel.value = cur;
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    changeLessonsCount, updateLessonsCountUI, renderAdminLessonSelect
});
