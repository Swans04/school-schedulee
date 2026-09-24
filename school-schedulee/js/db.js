// ==================== РАБОТА С FIRESTORE ====================

// Загрузка всех данных при входе админа
async function loadAllFromFirestore() {
    try {
        // Настройки
        const settingsDoc = await db.collection('settings').doc('main').get();
        if (settingsDoc.exists) {
            const data = settingsDoc.data();
            bellTimes = data.bellTimes || [...DEFAULT_BELL_TIMES];
            lessonsPerDay = data.lessonsPerDay || 7;
        } else {
            bellTimes = [...DEFAULT_BELL_TIMES];
            await db.collection('settings').doc('main').set({
                bellTimes: bellTimes,
                lessonsPerDay: lessonsPerDay
            });
        }

        // Учителя
        const teachersDoc = await db.collection('settings').doc('teachers').get();
        if (teachersDoc.exists) {
            teachersList = teachersDoc.data().list || [];
        } else {
            teachersList = [...DEFAULT_TEACHERS];
            await db.collection('settings').doc('teachers').set({ list: teachersList });
        }

        // Предметы
        const subjectsDoc = await db.collection('settings').doc('subjects').get();
        if (subjectsDoc.exists) {
            subjectsList = subjectsDoc.data().list || [];
        } else {
            subjectsList = [...DEFAULT_SUBJECTS];
            await db.collection('settings').doc('subjects').set({ list: subjectsList });
        }

        // Расписание на текущий день
        await loadScheduleForDay(currentDay);
    } catch (e) {
        console.error('Ошибка загрузки из Firestore:', e);
        showNotification('Ошибка загрузки данных', 'error');
    }
}

// Загрузка данных для гостя (только чтение, без записи дефолтов)
async function loadPublicData() {
    try {
        // Настройки
        const settingsDoc = await db.collection('settings').doc('main').get();
        if (settingsDoc.exists) {
            const data = settingsDoc.data();
            bellTimes = data.bellTimes || [...DEFAULT_BELL_TIMES];
            lessonsPerDay = data.lessonsPerDay || 7;
        } else {
            bellTimes = [...DEFAULT_BELL_TIMES];
            lessonsPerDay = 7;
        }

        // Учителя
        const teachersDoc = await db.collection('settings').doc('teachers').get();
        if (teachersDoc.exists) {
            teachersList = teachersDoc.data().list || [];
        } else {
            teachersList = [...DEFAULT_TEACHERS];
        }

        // Предметы
        const subjectsDoc = await db.collection('settings').doc('subjects').get();
        if (subjectsDoc.exists) {
            subjectsList = subjectsDoc.data().list || [];
        } else {
            subjectsList = [...DEFAULT_SUBJECTS];
        }

        // Расписание на текущий день
        await loadScheduleForDay(currentDay);
    } catch (e) {
        console.error('Ошибка загрузки публичных данных:', e);
        // Не показываем уведомление гостю, просто молча используем дефолты
        bellTimes = [...DEFAULT_BELL_TIMES];
        teachersList = [...DEFAULT_TEACHERS];
        subjectsList = [...DEFAULT_SUBJECTS];
        scheduleData = [];
    }
}

// Загрузка расписания на конкретный день
async function loadScheduleForDay(day) {
    try {
        const snapshot = await db.collection('schedule')
            .where('day', '==', day)
            .get();
        scheduleData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
        console.error('Ошибка загрузки расписания:', e);
        scheduleData = [];
    }
}

// Сохранение настроек
async function saveSettingsToFirestore() {
    await db.collection('settings').doc('main').set({
        bellTimes: bellTimes,
        lessonsPerDay: lessonsPerDay
    });
}

// Сохранение учителей
async function saveTeachersToFirestore() {
    await db.collection('settings').doc('teachers').set({ list: teachersList });
}

// Сохранение предметов
async function saveSubjectsToFirestore() {
    await db.collection('settings').doc('subjects').set({ list: subjectsList });
}

// Сохранение занятия
async function saveLessonToFirestore(lesson) {
    const docId = lesson.day + '_' + lesson.lesson + '_' + lesson.class;
    await db.collection('schedule').doc(docId).set({
        class: lesson.class,
        day: lesson.day,
        lesson: lesson.lesson,
        subject: lesson.subject,
        teacher: lesson.teacher,
        room: lesson.room,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
}

// Удаление занятия
async function deleteLessonFromFirestore(day, lesson, cls) {
    const docId = day + '_' + lesson + '_' + cls;
    await db.collection('schedule').doc(docId).delete();
}