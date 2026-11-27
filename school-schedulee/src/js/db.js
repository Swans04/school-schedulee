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

        // Классы — только читаем
        const classesDoc = await settingsCol().doc('classes').get();
        CLASSES = classesDoc.exists ? applyClasses(classesDoc.data().list) : [...DEFAULT_CLASSES];

        // Каникулы — только читаем
        const holidaysDoc = await settingsCol().doc('holidays').get();
        holidaysData = holidaysDoc.exists ? normalizeHolidays(holidaysDoc.data().ranges) : [];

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

        const classesDoc = await settingsCol().doc('classes').get();
        CLASSES = classesDoc.exists ? applyClasses(classesDoc.data().list) : [...DEFAULT_CLASSES];

        const holidaysDoc = await settingsCol().doc('holidays').get();
        holidaysData = holidaysDoc.exists ? normalizeHolidays(holidaysDoc.data().ranges) : [];

        await loadScheduleForDay(currentDay);
    } catch (e) {
        console.error('Ошибка загрузки публичных данных:', e);
        bellTimes = [...DEFAULT_BELL_TIMES];
        teachersList = [...DEFAULT_TEACHERS];
        subjectsList = [...DEFAULT_SUBJECTS];
        CLASSES = [...DEFAULT_CLASSES];
        holidaysData = [];
        scheduleData = [];
        scheduleStatus = 'error';
    }
}

// --- Загрузка расписания на конкретный день ---
async function loadScheduleForDay(day) {
    scheduleStatus = 'loading';
    scheduleData = [];
    refreshScheduleViews();

    try {
        const snapshot = await scheduleCol().where('day', '==', day).get();
        scheduleData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        scheduleStatus = 'ready';
    } catch (e) {
        console.error('Ошибка загрузки расписания:', e);
        scheduleData = [];
        scheduleStatus = 'error';
    }
    refreshScheduleViews();
}

// Повторная загрузка после ошибки.
async function retrySchedule() {
    await loadScheduleForDay(currentDay);
    if (currentDate) await loadOverridesForDate(currentDate);
    refreshScheduleViews();
}

// --- Сохранение настроек ---
// merge: true — два админа, меняющие разные поля, не перетирают друг друга.
async function saveSettingsToFirestore(patch) {
    const data = patch || { bellTimes: bellTimes, lessonsPerDay: lessonsPerDay };
    await settingsCol().doc('main').set(data, { merge: true });
}

// --- Сохранение учителей ---
async function saveTeachersToFirestore() {
    await settingsCol().doc('teachers').set({ list: teachersList });
}

// --- Сохранение предметов ---
async function saveSubjectsToFirestore() {
    await settingsCol().doc('subjects').set({ list: subjectsList });
}

// --- Версии документов и конфликты ---
function conflictError() {
    const e = new Error('CONFLICT');
    e.code = 'schedule-conflict';
    return e;
}

function isConflictError(e) {
    return !!e && e.code === 'schedule-conflict';
}

function sameVersion(a, b) {
    if (a == null && b == null) return true;
    if (a == null || b == null) return false;
    const av = typeof a.toMillis === 'function' ? a.toMillis() : a;
    const bv = typeof b.toMillis === 'function' ? b.toMillis() : b;
    return av === bv;
}

// --- Сохранение занятия ---
// expected: undefined — без проверки; null — документа быть не должно;
// Timestamp — документ должен быть той же версии.
async function saveLessonToFirestore(lesson, expected) {
    const docId = lesson.day + '_' + lesson.lesson + '_' + lesson.class;
    const ref = scheduleCol().doc(docId);

    await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);

        if (expected !== undefined) {
            const current = snap.exists ? (snap.data().updatedAt || null) : null;
            if (!sameVersion(current, expected)) throw conflictError();
        }

        tx.set(ref, {
            class: lesson.class,
            day: lesson.day,
            lesson: lesson.lesson,
            subject: lesson.subject,
            teacher: lesson.teacher,
            room: lesson.room,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    });
}

// --- Удаление занятия ---
async function deleteLessonFromFirestore(day, lesson, cls) {
    const docId = day + '_' + lesson + '_' + cls;
    await scheduleCol().doc(docId).delete();
}

// --- Замены на дату ---
async function saveOverrideToFirestore(override, expected) {
    const docId = override.date + '_' + override.lesson + '_' + override.class;
    const ref = overridesCol().doc(docId);

    await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);

        if (expected !== undefined) {
            const current = snap.exists ? (snap.data().updatedAt || null) : null;
            if (!sameVersion(current, expected)) throw conflictError();
        }

        tx.set(ref, {
            date: override.date,
            lesson: override.lesson,
            class: override.class,
            cancel: !!override.cancel,
            subject: override.subject || '',
            teacher: override.teacher || '',
            room: override.room || '',
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    });
}

async function deleteOverrideFromFirestore(date, lesson, cls) {
    const docId = date + '_' + lesson + '_' + cls;
    await overridesCol().doc(docId).delete();
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    schoolRoot, settingsCol, scheduleCol, overridesCol, loadAllFromFirestore, loadPublicData, loadScheduleForDay, retrySchedule, saveSettingsToFirestore, saveTeachersToFirestore, saveSubjectsToFirestore, conflictError, isConflictError, sameVersion, saveLessonToFirestore, deleteLessonFromFirestore, saveOverrideToFirestore, deleteOverrideFromFirestore
});
