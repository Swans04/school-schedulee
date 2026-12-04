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

// ==================== ПУБЛИЧНОЕ ЧТЕНИЕ ЧЕРЕЗ REST ====================
// Гость не грузит Firebase SDK: читаем те же документы обычным fetch.
const REST_BASE = 'https://firestore.googleapis.com/v1/projects/school-schedulee/databases/(default)/documents';
const PUBLIC_CACHE_TTL = 60 * 1000;

function decodeFsValue(value) {
    if (!value) return null;
    if ('stringValue' in value) return value.stringValue;
    if ('integerValue' in value) return Number(value.integerValue);
    if ('doubleValue' in value) return Number(value.doubleValue);
    if ('booleanValue' in value) return value.booleanValue;
    if ('timestampValue' in value) return value.timestampValue;
    if ('nullValue' in value) return null;
    if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeFsValue);
    if ('mapValue' in value) return decodeFsFields(value.mapValue.fields || {});
    return null;
}

function decodeFsFields(fields) {
    const data = {};
    Object.keys(fields || {}).forEach(key => {
        data[key] = decodeFsValue(fields[key]);
    });
    return data;
}

function decodeFsDoc(doc) {
    if (!doc || !doc.name) return null;
    return {
        id: doc.name.split('/').pop(),
        ...decodeFsFields(doc.fields || {})
    };
}

function publicCacheKey(part) {
    return 'schedule.cache.' + currentSchoolId + '.' + part;
}

function readPublicCache(part, maxAge) {
    try {
        const raw = localStorage.getItem(publicCacheKey(part));
        if (!raw) return null;
        const entry = JSON.parse(raw);
        if (maxAge != null && Date.now() - entry.ts > maxAge) return null;
        return entry.data;
    } catch (e) {
        return null;
    }
}

function writePublicCache(part, data) {
    try {
        localStorage.setItem(publicCacheKey(part), JSON.stringify({ ts: Date.now(), data: data }));
    } catch (e) {
        /* приватный режим или переполнение */
    }
}

function clearPublicCacheOnly() {
    try {
        Object.keys(localStorage)
            .filter(key => key.startsWith('schedule.cache.'))
            .forEach(key => localStorage.removeItem(key));
    } catch (e) { /* приватный режим */ }
}

function clearPublicCache() {
    clearPublicCacheOnly();
    if (typeof schedulePublicUpdateNotification === 'function') {
        schedulePublicUpdateNotification();
    }
}

async function restGetDoc(path) {
    const response = await fetch(REST_BASE + '/' + path, { cache: 'no-store' });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Firestore REST ' + response.status);
    return decodeFsDoc(await response.json());
}

async function restGetCollection(path) {
    const response = await fetch(REST_BASE + '/' + path);
    if (response.status === 404) return [];
    if (!response.ok) throw new Error('Firestore REST ' + response.status);
    const body = await response.json();
    return (body.documents || []).map(decodeFsDoc).filter(Boolean);
}

async function restQuery(collectionId, fieldPath, value) {
    const body = {
        structuredQuery: {
            from: [{ collectionId: collectionId }],
            where: {
                fieldFilter: {
                    field: { fieldPath: fieldPath },
                    op: 'EQUAL',
                    value: value
                }
            }
        }
    };

    const response = await fetch(REST_BASE + '/schools/' + currentSchoolId + ':runQuery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error('Firestore REST ' + response.status);

    const rows = await response.json();
    return rows
        .filter(row => row.document)
        .map(row => decodeFsDoc(row.document));
}

function applySettingsData(settings) {
    schoolName = settings.schoolName || '';
    bellTimes = settings.bellTimes && settings.bellTimes.length
        ? settings.bellTimes
        : [...DEFAULT_BELL_TIMES];
    bellTimesByDay = normalizeBellTimesByDay(settings.bellTimesByDay);
    bellTimesByClass = normalizeBellTimesByClass(settings.bellTimesByClass);
    bellTimesByClassDay = normalizeBellTimesByClassDay(settings.bellTimesByClassDay);
    lessonsPerDay = settings.lessonsPerDay || 7;
    publicRevision = settings.publicRevision != null ? Number(settings.publicRevision) : 0;
    teachersList = settings.teachers || [...DEFAULT_TEACHERS];
    subjectsList = settings.subjects || [...DEFAULT_SUBJECTS];
    CLASSES = settings.classes && settings.classes.length
        ? applyClasses(settings.classes)
        : [...DEFAULT_CLASSES];
    holidaysData = normalizeHolidays(settings.holidays || []);
}

// --- Загрузка всех данных при входе админа (только чтение, без автосоздания) ---
async function loadAllFromFirestore() {
    try {
        const schoolDoc = await schoolRoot().get();
        if (schoolDoc.exists) schoolName = schoolDoc.data().name || '';

        // settings/main — только читаем
        const settingsDoc = await settingsCol().doc('main').get();
        if (settingsDoc.exists) {
            const data = settingsDoc.data();
            bellTimes = data.bellTimes || [...DEFAULT_BELL_TIMES];
            bellTimesByDay = normalizeBellTimesByDay(data.bellTimesByDay);
            bellTimesByClass = normalizeBellTimesByClass(data.bellTimesByClass);
            bellTimesByClassDay = normalizeBellTimesByClassDay(data.bellTimesByClassDay);
            lessonsPerDay = data.lessonsPerDay || 7;
            publicRevision = data.publicRevision != null ? Number(data.publicRevision) : 0;
        } else {
            // Нет документа — используем дефолты в памяти, НЕ пишем в базу
            bellTimes = [...DEFAULT_BELL_TIMES];
            bellTimesByDay = {};
            bellTimesByClass = {};
            bellTimesByClassDay = {};
            lessonsPerDay = 7;
            publicRevision = 0;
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

        if (typeof cleanupExpiredOverrides === 'function') {
            await cleanupExpiredOverrides();
        }

        await loadScheduleForDay(currentDay);
        writePublicCache('settings', {
            schoolName: schoolName,
            bellTimes: bellTimes,
            bellTimesByDay: bellTimesByDay,
            bellTimesByClass: bellTimesByClass,
            bellTimesByClassDay: bellTimesByClassDay,
            lessonsPerDay: lessonsPerDay,
            publicRevision: publicRevision,
            teachers: teachersList,
            subjects: subjectsList,
            classes: CLASSES,
            holidays: holidaysData
        });
        await loadTodayOverridesCount();
    } catch (e) {
        console.error('Ошибка загрузки из Firestore:', e);
        showNotification('Ошибка загрузки данных', 'error');
    }
}

// --- Загрузка данных для гостя: REST, без Firebase SDK ---
async function loadPublicData() {
    try {
        let settings = readPublicCache('settings', PUBLIC_CACHE_TTL);

        if (!settings) {
            const [docs, school] = await Promise.all([
                restGetCollection('schools/' + currentSchoolId + '/settings'),
                restGetDoc('schools/' + currentSchoolId)
            ]);
            const byId = {};
            docs.forEach(doc => { byId[doc.id] = doc; });

            const main = byId.main || {};
            const teachers = byId.teachers || {};
            const subjects = byId.subjects || {};
            const classes = byId.classes || {};
            const holidays = byId.holidays || {};

            settings = {
                schoolName: school && school.name ? school.name : '',
                bellTimes: main.bellTimes ? main.bellTimes : [...DEFAULT_BELL_TIMES],
                bellTimesByDay: normalizeBellTimesByDay(main.bellTimesByDay),
                bellTimesByClass: normalizeBellTimesByClass(main.bellTimesByClass),
                bellTimesByClassDay: normalizeBellTimesByClassDay(main.bellTimesByClassDay),
                lessonsPerDay: main.lessonsPerDay ? main.lessonsPerDay : 7,
                publicRevision: main.publicRevision != null ? Number(main.publicRevision) : 0,
                teachers: teachers.list ? teachers.list : [...DEFAULT_TEACHERS],
                subjects: subjects.list ? subjects.list : [...DEFAULT_SUBJECTS],
                classes: classes.list ? classes.list : [...DEFAULT_CLASSES],
                holidays: holidays.ranges ? holidays.ranges : []
            };
            writePublicCache('settings', settings);
        } else if (!settings.schoolName) {
            const school = await restGetDoc('schools/' + currentSchoolId);
            if (school && school.name) {
                settings.schoolName = school.name;
                writePublicCache('settings', settings);
            }
        }

        applySettingsData(settings);
        const todayCount = loadTodayOverridesCount();
        await loadScheduleForDay(currentDay);
        await todayCount;
    } catch (e) {
        console.error('Ошибка загрузки публичных данных:', e);
        bellTimes = [...DEFAULT_BELL_TIMES];
        bellTimesByDay = {};
        bellTimesByClass = {};
        bellTimesByClassDay = {};
        teachersList = [...DEFAULT_TEACHERS];
        subjectsList = [...DEFAULT_SUBJECTS];
        CLASSES = [...DEFAULT_CLASSES];
        holidaysData = [];
        scheduleData = [];
        scheduleStatus = 'error';
        publicRevision = 0;
    }
}

// Сколько замен на сегодня — для подсказки в шаблоне недели.
async function loadTodayOverridesCount() {
    try {
        const today = todayISO();
        let rows;
        if (window.__firebaseReady && typeof db !== 'undefined' && db) {
            const snapshot = await overridesCol().where('date', '==', today).get();
            rows = snapshot.docs;
        } else {
            rows = await restQuery('overrides', 'date', { stringValue: today });
        }
        todayOverridesCount = rows.length;
    } catch (e) {
        todayOverridesCount = 0;
    }
    updateDayStatus();
}

// --- Загрузка расписания на конкретный день ---
async function loadScheduleForDay(day, force) {
    scheduleStatus = 'loading';
    scheduleData = [];
    refreshScheduleViews();

    try {
        // После входа админ читает через SDK. Гость — через REST и кеш.
        if (window.__firebaseReady && typeof db !== 'undefined' && db) {
            try {
                const snapshot = await scheduleCol().where('day', '==', day).get();
                scheduleData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
                writePublicCache('day.' + day, scheduleData);
                scheduleStatus = 'ready';
            } catch (error) {
                const cached = readPublicCache('day.' + day, null);
                if (cached) {
                    scheduleData = cached;
                    scheduleStatus = 'ready';
                } else {
                    throw error;
                }
            }
            refreshScheduleViews();
            return;
        }

        const cachePart = 'day.' + day;
        const cached = force ? null : readPublicCache(cachePart, null);
        if (cached) {
            scheduleData = cached;
            scheduleStatus = 'ready';
            refreshScheduleViews();

            // Показываем кеш сразу, свежее подтягиваем в фоне.
            restQuery('schedule', 'day', { integerValue: String(day) })
                .then(fresh => {
                    if (currentDay !== day) return;
                    writePublicCache(cachePart, fresh);
                    scheduleData = fresh;
                    scheduleStatus = 'ready';
                    refreshScheduleViews();
                })
                .catch(error => console.warn('Фоновое обновление не удалось:', error));
            return;
        }

        const rows = await restQuery('schedule', 'day', { integerValue: String(day) });
        writePublicCache(cachePart, rows);
        scheduleData = rows;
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
    await loadScheduleForDay(currentDay, true);
    if (currentDate) await loadOverridesForDate(currentDate);
    refreshScheduleViews();
}

// --- Сохранение настроек ---
// merge: true — два админа, меняющие разные поля, не перетирают друг друга.
async function saveSettingsToFirestore(patch) {
    const data = patch || {
        bellTimes: bellTimes,
        bellTimesByDay: bellTimesByDay,
        bellTimesByClass: bellTimesByClass,
        bellTimesByClassDay: bellTimesByClassDay,
        lessonsPerDay: lessonsPerDay
    };
    await settingsCol().doc('main').set(data, { merge: true });
    clearPublicCache();
}

// --- Сохранение учителей ---
async function saveTeachersToFirestore() {
    await settingsCol().doc('teachers').set({ list: teachersList });
    clearPublicCache();
}

// --- Сохранение предметов ---
async function saveSubjectsToFirestore() {
    await settingsCol().doc('subjects').set({ list: subjectsList });
    clearPublicCache();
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
    clearPublicCache();
}

// --- Удаление занятия ---
async function deleteLessonFromFirestore(day, lesson, cls) {
    const docId = day + '_' + lesson + '_' + cls;
    await scheduleCol().doc(docId).delete();
    clearPublicCache();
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
    clearPublicCache();
}

async function deleteOverrideFromFirestore(date, lesson, cls) {
    const docId = date + '_' + lesson + '_' + cls;
    await overridesCol().doc(docId).delete();
    clearPublicCache();
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    schoolRoot, settingsCol, scheduleCol, overridesCol, restGetDoc, restGetCollection, restQuery, clearPublicCache, clearPublicCacheOnly, loadAllFromFirestore, loadPublicData, loadScheduleForDay, loadTodayOverridesCount, retrySchedule, saveSettingsToFirestore, saveTeachersToFirestore, saveSubjectsToFirestore, conflictError, isConflictError, sameVersion, saveLessonToFirestore, deleteLessonFromFirestore, saveOverrideToFirestore, deleteOverrideFromFirestore
});
