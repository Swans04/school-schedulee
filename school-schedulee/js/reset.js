// ==================== ПОЛНЫЙ СБРОС ====================
async function resetAllData() {
    if (!checkAdmin()) return;
    if (!confirm('Сбросить всё расписание и настройки?')) return;
    if (!confirm('Точно? Данные будут удалены безвозвратно.')) return;

    try {
        const snapshot = await db.collection('schedule').get();
        const batch = db.batch();
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();

        bellTimes = [...DEFAULT_BELL_TIMES];
        teachersList = [...DEFAULT_TEACHERS];
        subjectsList = [...DEFAULT_SUBJECTS];
        lessonsPerDay = 7;
        scheduleData = [];

        await saveSettingsToFirestore();
        await saveTeachersToFirestore();
        await saveSubjectsToFirestore();

        refreshUI();
        showNotification('Данные сброшены', 'success');
    } catch (e) {
        console.error(e);
        showNotification('Ошибка сброса', 'error');
    }
}