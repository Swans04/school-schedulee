// ==================== ИНИЦИАЛИЗАЦИЯ ====================

// Определяем ID школы из URL: /school-xxx → school-xxx, иначе null (лендинг)
function detectSchoolId() {
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    if (!path || path === 'index' || path === 'index.html' || path === 'migrate.html') {
        return null;
    }
    const first = path.split('/')[0].replace(/\.html$/, '');
    if (!first || first === 'register' || first === 'superadmin') return null;
    return first;
}

document.addEventListener('DOMContentLoaded', async () => {
    currentSchoolId = detectSchoolId();

    // Если это лендинг или специальная страница — не запускаем приложение
    if (!currentSchoolId) {
        console.log('Лендинг');
        return;
    }

    console.log('Школа:', currentSchoolId);

    // По умолчанию показываем сегодняшний день недели.
    const todayIndex = weekdayIndex(todayISO());
    currentDay = todayIndex <= 4 ? todayIndex : 0;

    initAdminSelects();
    initOverrideSelects();
    initMobileClassSelect();
    initFilters();
    setupContextMenu();
    setupKeyboard();
    syncDayButtons();

    await loadPublicData();
    refreshUI();
});

function initAdminSelects() {
    const daySel = document.getElementById('adminDay');
    daySel.innerHTML = '';
    DAYS.forEach((d, i) => {
        const opt = document.createElement('option');
        opt.value = i; opt.textContent = d;
        daySel.appendChild(opt);
    });

    renderAdminLessonSelect();

    const classSel = document.getElementById('adminClass');
    classSel.innerHTML = '';
    CLASSES.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        classSel.appendChild(opt);
    });
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    detectSchoolId, initAdminSelects
});
