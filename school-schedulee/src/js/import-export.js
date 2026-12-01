// ==================== ИМПОРТ И ЭКСПОРТ ====================
// Бэкап содержит всё: расписание всех дней, замены, классы, каникулы,
// звонки, учителей, предметы и количество уроков.

const IMPORT_OVERRIDE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidImportLesson(l) {
    if (!l || typeof l !== 'object') return false;
    if (!Number.isInteger(l.day) || l.day < 0 || l.day > 6) return false;
    if (!Number.isInteger(l.lesson) || l.lesson < 0 || l.lesson > 20) return false;
    if (typeof l.class !== 'string' || !l.class.trim() || l.class.length > 30) return false;
    return true;
}

function isValidImportOverride(o) {
    if (!o || typeof o !== 'object') return false;
    if (!IMPORT_OVERRIDE_DATE_RE.test(String(o.date || ''))) return false;
    if (!Number.isInteger(o.lesson) || o.lesson < 0 || o.lesson > 20) return false;
    if (typeof o.class !== 'string' || !o.class.trim() || o.class.length > 30) return false;
    return true;
}

function lessonToBackup(doc) {
    const d = doc.data();
    return {
        class: d.class,
        day: d.day,
        lesson: d.lesson,
        subject: d.subject || '',
        teacher: d.teacher || '',
        room: d.room || ''
    };
}

function overrideToBackup(doc) {
    const d = doc.data();
    return {
        date: d.date,
        lesson: d.lesson,
        class: d.class,
        cancel: !!d.cancel,
        subject: d.subject || '',
        teacher: d.teacher || '',
        room: d.room || ''
    };
}

async function exportData() {
    try {
        const [scheduleSnap, overridesSnap] = await Promise.all([
            scheduleCol().get(),
            overridesCol().get()
        ]);

        const data = {
            version: '4.0',
            schoolId: currentSchoolId,
            exportedAt: new Date().toISOString(),
            schedule: scheduleSnap.docs.map(lessonToBackup),
            overrides: overridesSnap.docs.map(overrideToBackup),
            classes: [...CLASSES],
            holidays: [...holidaysData],
            bellTimes: [...bellTimes],
            bellTimesByDay: normalizeBellTimesByDay(bellTimesByDay),
            bellTimesByClass: normalizeBellTimesByClass(bellTimesByClass),
            bellTimesByClassDay: normalizeBellTimesByClassDay(bellTimesByClassDay),
            teachers: [...teachersList],
            subjects: [...subjectsList],
            lessonsPerDay: lessonsPerDay
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'schedule_' + currentSchoolId + '_' + new Date().toISOString().split('T')[0] + '.json';
        a.click();
        URL.revokeObjectURL(url);
        showNotification('Бэкап сохранён', 'success');
    } catch (e) {
        console.error('Ошибка экспорта:', e);
        showNotification('Не удалось сделать бэкап', 'error');
    }
}

// Firestore принимает не больше 500 операций на batch.
async function commitInChunks(operations) {
    const LIMIT = 450;
    for (let i = 0; i < operations.length; i += LIMIT) {
        const batch = db.batch();
        operations.slice(i, i + LIMIT).forEach(add => add(batch));
        await batch.commit();
    }
}

async function importData(input) {
    const file = input.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!data.schedule || !Array.isArray(data.schedule)) throw new Error('Invalid');
            if (!data.schedule.every(isValidImportLesson)) throw new Error('Invalid lesson');
            if (Array.isArray(data.overrides) && !data.overrides.every(isValidImportOverride)) throw new Error('Invalid override');

            const overridesIncluded = Array.isArray(data.overrides);
            const classesIncluded = Array.isArray(data.classes);
            const holidaysIncluded = Array.isArray(data.holidays);

            const parts = [
                data.schedule.length + ' уроков',
                overridesIncluded ? data.overrides.length + ' замен' : null,
                classesIncluded ? data.classes.length + ' классов' : null,
                holidaysIncluded ? data.holidays.length + ' каникул' : null
            ].filter(Boolean);

            if (!confirm('Импортировать ' + parts.join(', ') + '? Текущие данные будут заменены.')) {
                input.value = '';
                return;
            }

            if (Array.isArray(data.bellTimes)) bellTimes = data.bellTimes.map(String);
            bellTimesByDay = normalizeBellTimesByDay(data.bellTimesByDay);
            if (Array.isArray(data.teachers)) teachersList = data.teachers.map(String);
            if (Array.isArray(data.subjects)) subjectsList = data.subjects.map(String);
            if (Number.isInteger(data.lessonsPerDay) && data.lessonsPerDay >= 1 && data.lessonsPerDay <= 10) lessonsPerDay = data.lessonsPerDay;
            if (classesIncluded) CLASSES = applyClasses(data.classes);
            if (holidaysIncluded) holidaysData = normalizeHolidays(data.holidays);

            const clearedClass = {};
            const clearedClassDay = {};
            CLASSES.forEach(cls => {
                clearedClass[cls] = [];
                clearedClassDay[cls] = { '0': [], '1': [], '2': [], '3': [], '4': [] };
            });
            bellTimesByClass = Object.assign(clearedClass, normalizeBellTimesByClass(data.bellTimesByClass));
            bellTimesByClassDay = Object.assign(clearedClassDay, normalizeBellTimesByClassDay(data.bellTimesByClassDay));

            // Расписание: сначала пишем новое, потом удаляем лишнее.
            const scheduleSnap = await scheduleCol().get();
            const incomingSchedule = new Set();
            const scheduleOps = [];

            data.schedule.forEach(l => {
                const docId = l.day + '_' + l.lesson + '_' + l.class;
                incomingSchedule.add(docId);
                scheduleOps.push(batch => batch.set(scheduleCol().doc(docId), {
                    class: l.class,
                    day: l.day,
                    lesson: l.lesson,
                    subject: l.subject || '',
                    teacher: l.teacher || '',
                    room: l.room || '',
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }));
            });
            scheduleSnap.docs.forEach(d => {
                if (!incomingSchedule.has(d.id)) {
                    scheduleOps.push(batch => batch.delete(d.ref));
                }
            });
            await commitInChunks(scheduleOps);

            // Замены: заменяем целиком, но только если они есть в файле.
            if (overridesIncluded) {
                const overridesSnap = await overridesCol().get();
                const incomingOverrides = new Set();
                const overrideOps = [];

                data.overrides.forEach(o => {
                    if (!o) return;
                    if (!IMPORT_OVERRIDE_DATE_RE.test(String(o.date || ''))) return;
                    if (!Number.isInteger(o.lesson)) return;
                    if (!CLASSES.includes(o.class)) return;
                    if (o.lesson >= lessonsPerDay) return;

                    const docId = o.date + '_' + o.lesson + '_' + o.class;
                    incomingOverrides.add(docId);
                    overrideOps.push(batch => batch.set(overridesCol().doc(docId), {
                        date: o.date,
                        lesson: o.lesson,
                        class: o.class,
                        cancel: !!o.cancel,
                        subject: o.subject || '',
                        teacher: o.teacher || '',
                        room: o.room || '',
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    }));
                });

                overridesSnap.docs.forEach(d => {
                    if (!incomingOverrides.has(d.id)) {
                        overrideOps.push(batch => batch.delete(d.ref));
                    }
                });
                await commitInChunks(overrideOps);
            }

            await saveSettingsToFirestore({ bellTimes, bellTimesByDay, bellTimesByClass, bellTimesByClassDay, lessonsPerDay });
            await saveTeachersToFirestore();
            await saveSubjectsToFirestore();
            if (classesIncluded) await saveClassesToFirestore();
            if (holidaysIncluded) await saveHolidaysToFirestore();

            await loadScheduleForDay(currentDay);
            if (currentDate) await loadOverridesForDate(currentDate);
            refreshUI();
            showNotification('Данные импортированы', 'success');
        } catch (err) {
            console.error('Ошибка импорта:', err);
            showNotification('Ошибка импорта: неверный формат', 'error');
        }
    };

    reader.readAsText(file);
    input.value = '';
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    isValidImportLesson, isValidImportOverride, lessonToBackup, overrideToBackup, commitInChunks, exportData, importData
});
