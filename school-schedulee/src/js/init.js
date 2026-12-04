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
    setupKeyboard();

    // Если это лендинг или специальная страница — не запускаем приложение
    if (!currentSchoolId) {
        console.log('Лендинг');
        return;
    }

    console.log('Школа:', currentSchoolId);

    // День и дата из URL, иначе сегодняшний день.
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get('date');
    const dayParam = params.get('day');
    const resolvedDate = dateParam === 'today' ? todayISO() : dateParam;

    if (resolvedDate && parseISODate(resolvedDate)) {
        currentDate = resolvedDate;
        currentDay = weekdayIndex(resolvedDate);
    } else if (dayParam !== null && Number.isInteger(parseInt(dayParam)) && parseInt(dayParam) >= 0 && parseInt(dayParam) <= 4) {
        currentDay = parseInt(dayParam);
    } else {
        const todayIndex = weekdayIndex(todayISO());
        currentDay = todayIndex <= 4 ? todayIndex : 0;
    }

    initAdminSelects();
    initOverrideSelects();
    initMobileClassSelect();
    initMobileSticky();
    initFilters();
    setupContextMenu();
    bindAdminContext();
    updateAdminContext();
    foldAdminSections();
    syncDayButtons();
    setDateControls();

    await loadPublicData();

    const initialClass = params.get('class') || getSavedClass();
    if (initialClass && CLASSES.includes(initialClass)) {
        const mobileSel = document.getElementById('mobileClassSelect');
        if (mobileSel) mobileSel.value = initialClass;
        if (params.get('class')) {
            const classFilter = document.getElementById('filterClass');
            if (classFilter) classFilter.value = initialClass;
        }
        saveClassChoice(initialClass);
    }

    if (currentDate) {
        const picker = document.getElementById('datePicker');
        if (picker) picker.value = currentDate;
        await loadOverridesForDate(currentDate);
    }

    refreshUI();
    syncDayButtons();
    setDateControls();

    const adminDaySel = document.getElementById('adminDay');
    if (adminDaySel && currentDay <= 4) adminDaySel.value = currentDay;
    const adminClassSel = document.getElementById('adminClass');
    const preferredClass = params.get('class') || getSavedClass();
    if (adminClassSel && preferredClass && CLASSES.includes(preferredClass)) {
        adminClassSel.value = preferredClass;
    }
    updateAdminContext();

    if (typeof startPublicSync === 'function') startPublicSync();
});

// Состояние страницы в URL: день/дата и класс. ny=... сохраняется.
function updateUrlState() {
    if (!currentSchoolId) return;

    const params = new URLSearchParams(window.location.search);
    params.delete('day');
    params.delete('date');
    params.delete('class');

    if (currentDate) params.set('date', currentDate);
    else params.set('day', String(currentDay));

    const classFilter = document.getElementById('filterClass');
    const mobileSel = document.getElementById('mobileClassSelect');
    const cls = (classFilter && classFilter.value)
        || (window.innerWidth <= 768 && mobileSel ? mobileSel.value : '')
        || '';

    if (cls) params.set('class', cls);

    const qs = params.toString();
    history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : ''));
}

// Нечасто используемые секции панели сворачиваются, чтобы форма не растягивалась на 2000 px.
function foldAdminSections() {
    const panel = document.getElementById('adminPanel');
    if (!panel) return;

    const names = [
        'Расписание звонков',
        'Количество уроков в день',
        'Классы',
        'Каникулы и нерабочие дни',
        'Списки учителей и предметов'
    ];

    [...panel.querySelectorAll(':scope > .admin-section-title')].forEach(title => {
        if (!names.includes(title.textContent.trim())) return;

        const details = document.createElement('details');
        details.className = 'admin-block';
        const summary = document.createElement('summary');
        summary.className = 'admin-section-title';
        summary.textContent = title.textContent;
        details.appendChild(summary);

        let node = title.nextElementSibling;
        while (node) {
            if (node.classList.contains('admin-section-title')) break;
            if (node.classList.contains('admin-actions') && node.querySelector('[onclick*="exportData"]')) break;
            const next = node.nextElementSibling;
            details.appendChild(node);
            node = next;
        }

        panel.insertBefore(details, title);
        title.remove();
    });
}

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
    detectSchoolId, initAdminSelects, updateUrlState, foldAdminSections
});
