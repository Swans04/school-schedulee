// ==================== РАБОТА С FIRESTORE (мультишкольная версия) ====================

// --- Пути в Firestore ---
function schoolRoot() {
    return db.collection('schools').doc(currentSchoolId);
}
function settingsCol() {
    return schoolRoot().collection('settings');
}
function scheduleCol() {
    return schoolRoot().collection('schedule');
}
function overridesCol() {
    return schoolRoot().collection('overrides');
}

// --- Загрузка всех данных при входе админа (только чтение, без автосоздания) ---
async function loadAllFromFirestore() {
    try {
        // settings/main — только читаем
        const settingsDoc = await settingsCol().doc('main').get();
        if (settingsDoc.exists) {
            const data = settingsDoc.data();
            bellTimes = data.bellTimes || [...DEFAULT_BELL_TIMES];
            lessonsPerDay = data.lessonsPerDay || 7;
        } else {
            // Нет документа — используем дефолты в памяти, НЕ пишем в базу
            bellTimes = [...DEFAULT_BELL_TIMES];
            lessonsPerDay = 7;
        }

        // Учителя — только читаем
        const teachersDoc = await settingsCol().doc('teachers').get();
        if (teachersDoc.exists) {
            teachersList = teachersDoc.data().list || [];
        } else {
            teachersList = [...DEFAULT_TEACHERS];
        }

        // Предметы — только читаем
        const subjectsDoc = await settingsCol().doc('subjects').get();
        if (subjectsDoc.exists) {
            subjectsList = subjectsDoc.data().list || [];
        } else {
            subjectsList = [...DEFAULT_SUBJECTS];
        }

        await loadScheduleForDay(currentDay);
    } catch (e) {
        console.error('Ошибка загрузки из Firestore:', e);
        showNotification('Ошибка загрузки данных', 'error');
    }
}

// --- Загрузка данных для гостя (только чтение) ---
async function loadPublicData() {
    try {
        const settingsDoc = await settingsCol().doc('main').get();
        if (settingsDoc.exists) {
            const data = settingsDoc.data();
            bellTimes = data.bellTimes || [...DEFAULT_BELL_TIMES];
            lessonsPerDay = data.lessonsPerDay || 7;
        } else {
            bellTimes = [...DEFAULT_BELL_TIMES];
            lessonsPerDay = 7;
        }

        const teachersDoc = await settingsCol().doc('teachers').get();
        if (teachersDoc.exists) {
            teachersList = teachersDoc.data().list || [];
        } else {
            teachersList = [...DEFAULT_TEACHERS];
        }

        const subjectsDoc = await settingsCol().doc('subjects').get();
        if (subjectsDoc.exists) {
            subjectsList = subjectsDoc.data().list || [];
        } else {
            subjectsList = [...DEFAULT_SUBJECTS];
        }

        await loadScheduleForDay(currentDay);
    } catch (e) {
        console.error('Ошибка загрузки публичных данных:', e);
        bellTimes = [...DEFAULT_BELL_TIMES];
        teachersList = [...DEFAULT_TEACHERS];
        subjectsList = [...DEFAULT_SUBJECTS];
        scheduleData = [];
    }
}

// --- Загрузка расписания на конкретный день ---
async function loadScheduleForDay(day) {
    try {
        const snapshot = await scheduleCol().where('day', '==', day).get();
        scheduleData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
        console.error('Ошибка загрузки расписания:', e);
        scheduleData = [];
    }
}

// --- Сохранение настроек ---
async function saveSettingsToFirestore() {
    await settingsCol().doc('main').set({
        bellTimes: bellTimes,
        lessonsPerDay: lessonsPerDay
    });
}

// --- Сохранение учителей ---
async function saveTeachersToFirestore() {
    await settingsCol().doc('teachers').set({ list: teachersList });
}

// --- Сохранение предметов ---
async function saveSubjectsToFirestore() {
    await settingsCol().doc('subjects').set({ list: subjectsList });
}

// --- Сохранение занятия ---
async function saveLessonToFirestore(lesson) {
    const docId = lesson.day + '_' + lesson.lesson + '_' + lesson.class;
    await scheduleCol().doc(docId).set({
        class: lesson.class,
        day: lesson.day,
        lesson: lesson.lesson,
        subject: lesson.subject,
        teacher: lesson.teacher,
        room: lesson.room,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
}

// --- Удаление занятия ---
async function deleteLessonFromFirestore(day, lesson, cls) {
    const docId = day + '_' + lesson + '_' + cls;
    await scheduleCol().doc(docId).delete();
}

// --- Замены на дату ---
async function saveOverrideToFirestore(override) {
    const docId = override.date + '_' + override.lesson + '_' + override.class;
    await overridesCol().doc(docId).set({
        date: override.date,
        lesson: override.lesson,
        class: override.class,
        cancel: !!override.cancel,
        subject: override.subject || '',
        teacher: override.teacher || '',
        room: override.room || '',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
}

async function deleteOverrideFromFirestore(date, lesson, cls) {
    const docId = date + '_' + lesson + '_' + cls;
    await overridesCol().doc(docId).delete();
}