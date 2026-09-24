// ==================== ИМПОРТ И ЭКСПОРТ ====================
function exportData() {
    const data = {
        schedule: scheduleData,
        bellTimes: bellTimes,
        teachers: teachersList,
        subjects: subjectsList,
        lessonsPerDay: lessonsPerDay,
        schoolId: currentSchoolId,
        exportedAt: new Date().toISOString(),
        version: '3.0'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schedule_' + currentSchoolId + '_' + new Date().toISOString().split('T')[0] + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Данные экспортированы', 'success');
}

async function importData(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!data.schedule || !Array.isArray(data.schedule)) throw new Error('Invalid');

            if (!confirm('Импортировать ' + data.schedule.length + ' записей? Текущие данные будут заменены.')) {
                input.value = '';
                return;
            }

            if (data.bellTimes) bellTimes = data.bellTimes;
            if (data.teachers) teachersList = data.teachers;
            if (data.subjects) subjectsList = data.subjects;
            if (data.lessonsPerDay) lessonsPerDay = data.lessonsPerDay;

            await saveSettingsToFirestore();
            await saveTeachersToFirestore();
            await saveSubjectsToFirestore();

            // Удаляем старое расписание этой школы
            const snap = await scheduleCol().get();
            const batch = db.batch();
            snap.docs.forEach(d => batch.delete(d.ref));
            await batch.commit();

            // Записываем новое
            const batch2 = db.batch();
            data.schedule.forEach(l => {
                const docId = l.day + '_' + l.lesson + '_' + l.class;
                batch2.set(scheduleCol().doc(docId), {
                    class: l.class,
                    day: l.day,
                    lesson: l.lesson,
                    subject: l.subject,
                    teacher: l.teacher,
                    room: l.room
                });
            });
            await batch2.commit();

            await loadScheduleForDay(currentDay);
            refreshUI();
            showNotification('Данные импортированы', 'success');
        } catch (err) {
            console.error(err);
            showNotification('Ошибка импорта: неверный формат', 'error');
        }
    };
    reader.readAsText(file);
    input.value = '';
}