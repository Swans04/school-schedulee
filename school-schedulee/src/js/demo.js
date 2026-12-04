// ==================== ДЕМО-РЕЖИМ ====================
// Публичная демонстрация без Firestore. Данные лежат в /demo/demo-backup.json
// и не затрагивают реальные школы. Включается только на /demo.
//
// Зачем это нужно:
// - работодатель открывает ссылку и сразу видит живое расписание;
// - не нужен вход администратора и реальная база;
// - демо можно показывать на созвоне и в видео.

const DEMO_PATH = 'demo';
const DEMO_DATA_URL = '/demo/demo-backup.json';

function isDemoMode() {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    const first = path.split('/')[0];
    return first === DEMO_PATH;
}

let demoDataPromise = null;
let demoData = null;

async function loadDemoData() {
    if (demoData) return demoData;
    if (!demoDataPromise) {
        demoDataPromise = fetch(DEMO_DATA_URL, { cache: 'no-store' })
            .then(response => {
                if (!response.ok) throw new Error('demo data: ' + response.status);
                return response.json();
            })
            .then(raw => {
                demoData = prepareDemoData(raw);
                return demoData;
            })
            .catch(error => {
                demoDataPromise = null;
                throw error;
            });
    }
    return demoDataPromise;
}

function prepareDemoData(raw) {
    const schedule = Array.isArray(raw.schedule) ? raw.schedule : [];
    return {
        schoolName: raw.schoolName || 'Демо-школа',
        schedule,
        overrides: buildDemoOverrides(schedule),
        classes: Array.isArray(raw.classes) ? raw.classes : [],
        holidays: Array.isArray(raw.holidays) ? raw.holidays : [],
        bellTimes: Array.isArray(raw.bellTimes) ? raw.bellTimes : [],
        bellTimesByDay: raw.bellTimesByDay || {},
        bellTimesByClass: raw.bellTimesByClass || {},
        bellTimesByClassDay: raw.bellTimesByClassDay || {},
        teachers: Array.isArray(raw.teachers) ? raw.teachers : [],
        subjects: Array.isArray(raw.subjects) ? raw.subjects : [],
        lessonsPerDay: Number.isInteger(raw.lessonsPerDay) ? raw.lessonsPerDay : 7
    };
}

// Демо всегда показывает замены на ближайший учебный день, а не на дату
// экспорта файла: иначе через неделю демо выглядело бы пустым.
function demoAnchorDate() {
    const today = todayISO();
    const index = weekdayIndex(today);
    if (index >= 0 && index <= 4) return today;
    return addDaysISO(today, index === 5 ? 2 : 1) || today;
}

function buildDemoOverrides(schedule) {
    const date = demoAnchorDate();
    const day = weekdayIndex(date);
    const pick = (lesson, cls) => schedule.find(item =>
        item.day === day && item.lesson === lesson && item.class === cls
    ) || schedule.find(item => item.day === day && item.lesson === lesson) || null;

    const replacement = pick(2, '5А');
    const cancelled = pick(4, '6Б');
    const list = [];

    if (replacement) {
        list.push({
            date,
            lesson: replacement.lesson,
            class: replacement.class,
            cancel: false,
            subject: 'Физика',
            teacher: 'Сапарова С.Б.',
            room: '204'
        });
    }

    if (cancelled) {
        list.push({
            date,
            lesson: cancelled.lesson,
            class: cancelled.class,
            cancel: true,
            subject: '',
            teacher: '',
            room: ''
        });
    }

    return list;
}

function applyDemoData(data) {
    schoolName = data.schoolName;
    bellTimes = data.bellTimes.length ? data.bellTimes : [...DEFAULT_BELL_TIMES];
    bellTimesByDay = normalizeBellTimesByDay(data.bellTimesByDay);
    bellTimesByClass = normalizeBellTimesByClass(data.bellTimesByClass);
    bellTimesByClassDay = normalizeBellTimesByClassDay(data.bellTimesByClassDay);
    lessonsPerDay = data.lessonsPerDay;
    teachersList = data.teachers.length ? data.teachers : [...DEFAULT_TEACHERS];
    subjectsList = data.subjects.length ? data.subjects : [...DEFAULT_SUBJECTS];
    CLASSES = data.classes.length ? applyClasses(data.classes) : [...DEFAULT_CLASSES];
    holidaysData = normalizeHolidays(data.holidays);
    publicRevision = 1;
}

async function demoLoadPublicData() {
    const data = await loadDemoData();
    applyDemoData(data);
    scheduleStatus = 'loading';
    scheduleData = data.schedule.filter(item => item.day === currentDay);
    scheduleStatus = 'ready';
    overridesData = currentDate
        ? data.overrides.filter(item => item.date === currentDate)
        : [];
    todayOverridesCount = data.overrides.filter(item => item.date === todayISO()).length;
    if (typeof updateDayStatus === 'function') updateDayStatus();
}

async function demoLoadScheduleForDay(day) {
    const data = await loadDemoData();
    if (!schoolName) applyDemoData(data);
    scheduleData = data.schedule.filter(item => item.day === day);
    scheduleStatus = 'ready';
}

async function demoLoadOverridesForDate(date) {
    const data = await loadDemoData();
    // В демо не скрываем замены по дате: иначе свежая ссылка выглядела бы пустой.
    overridesData = date
        ? data.overrides.filter(item => item.date === date)
        : [];
}

async function demoLoadTodayOverridesCount() {
    const data = await loadDemoData();
    todayOverridesCount = data.overrides.filter(item => item.date === todayISO()).length;
    if (typeof updateDayStatus === 'function') updateDayStatus();
}

function installDemoBanner(data) {
    if (document.getElementById('demoBanner')) return;
    const main = document.querySelector('.main-container');
    if (!main) return;

    const date = demoAnchorDate();
    const banner = document.createElement('div');
    banner.id = 'demoBanner';
    banner.className = 'demo-banner';
    banner.innerHTML =
        '<div class="demo-banner-text">' +
            '<strong>Демо-режим.</strong> ' +
            '<span>Данные из локального файла. Реальная база школы не затрагивается.</span>' +
        '</div>' +
        '<div class="demo-banner-actions">' +
            '<a class="btn btn-secondary btn-small" href="/demo?date=' + date + '">Показать замены</a>' +
            '<a class="btn btn-secondary btn-small" href="/">На главную</a>' +
        '</div>';
    main.insertBefore(banner, main.firstChild);

    document.body.classList.add('demo-mode');
    document.title = 'Демо — Школьное расписание';

    // В демо не показываем вход: он ведёт в Firebase и сбивает с толку.
    const login = document.getElementById('loginBtn');
    if (login) login.style.display = 'none';
}

function installDemoHooks() {
    if (!isDemoMode() || window.__demoInstalled) return;
    window.__demoInstalled = true;
    window.__demoMode = true;

    // Подменяем только сетевое чтение. Логика отрисовки, фильтров и дат остаётся прежней.
    window.loadPublicData = demoLoadPublicData;
    window.loadScheduleForDay = demoLoadScheduleForDay;
    window.loadOverridesForDate = demoLoadOverridesForDate;
    window.loadTodayOverridesCount = demoLoadTodayOverridesCount;
    window.startPublicSync = () => {};
    window.checkPublicRevision = async () => {};
    window.cleanupExpiredOverrides = async () => 0;
    window.loadAllFromFirestore = async () => {};

    const showBanner = () => {
        loadDemoData()
            .then(data => installDemoBanner(data))
            .catch(error => {
                console.error('Демо-данные не загрузились:', error);
                if (typeof showNotification === 'function') {
                    showNotification('Не удалось загрузить демо-данные', 'error');
                }
            });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', showBanner);
    } else {
        showBanner();
    }
}

installDemoHooks();

Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    isDemoMode,
    loadDemoData,
    demoAnchorDate
});
