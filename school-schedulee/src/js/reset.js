// ==================== ПОЛНЫЙ СБРОС ====================
async function resetAllData() {
    if (!checkAdmin()) return;
    if (!confirm('Сбросить всё расписание и настройки этой школы?')) return;
    if (!confirm('Точно? Данные будут удалены безвозвратно.')) return;

    try {
        const snapshot = await scheduleCol().get();
        const overridesSnapshot = await overridesCol().get();
        const batch = db.batch();
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
        overridesSnapshot.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();

        bellTimes = [...DEFAULT_BELL_TIMES];
        bellTimesByDay = {};
        bellTimesByClass = {};
        bellTimesByClassDay = {};
        teachersList = [...DEFAULT_TEACHERS];
        subjectsList = [...DEFAULT_SUBJECTS];
        CLASSES = [...DEFAULT_CLASSES];
        holidaysData = [];
        lessonsPerDay = 7;
        scheduleData = [];
        overridesData = [];

        await saveSettingsToFirestore({ bellTimes, bellTimesByDay, bellTimesByClass, bellTimesByClassDay, lessonsPerDay });
        await saveTeachersToFirestore();
        await saveSubjectsToFirestore();
        await saveClassesToFirestore();
        await saveHolidaysToFirestore();

        refreshUI();
        showNotification('Данные сброшены', 'success');
    } catch (e) {
        console.error(e);
        showNotification('Ошибка сброса', 'error');
    }
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    resetAllData
});
