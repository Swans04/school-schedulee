// ==================== ФИЛЬТРЫ ====================
function initFilters() {
    const classSel = document.getElementById('filterClass');
    classSel.innerHTML = '<option value="">Все классы</option>';
    CLASSES.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c; opt.textContent = c;
        classSel.appendChild(opt);
    });
    updateFilterOptions();
}

function updateFilterOptions() {
    const teacherSel = document.getElementById('filterTeacher');
    const subjectSel = document.getElementById('filterSubject');
    const subjectsDataList = document.getElementById('subjectsList');

    // Разбираем учителей с учётом подгрупп (разделитель "/")
    const teachersFromData = scheduleData.flatMap(l =>
        (l.teacher || '').split('/').map(s => s.trim()).filter(Boolean)
    );
    const allTeachers = [...new Set([...teachersList, ...teachersFromData])].filter(Boolean).sort();

    // Предметы — как раньше
    const subjectsFromData = scheduleData.map(l => l.subject).filter(Boolean);
    const allSubjects = [...new Set([...subjectsList, ...subjectsFromData])].filter(Boolean).sort();

    // Учителя в фильтре
    if (teacherSel) {
        const curT = teacherSel.value;
        teacherSel.innerHTML = '<option value="">Все учителя</option>';
        allTeachers.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t; opt.textContent = t;
            teacherSel.appendChild(opt);
        });
        teacherSel.value = curT;
    }

    // Предметы в фильтре
    if (subjectSel) {
        const curS = subjectSel.value;
        subjectSel.innerHTML = '<option value="">Все предметы</option>';
        allSubjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s; opt.textContent = s;
            subjectSel.appendChild(opt);
        });
        subjectSel.value = curS;
    }

    // datalist предметов (для формы админа)
    if (subjectsDataList) {
        subjectsDataList.innerHTML = '';
        allSubjects.forEach(s => {
            const o = document.createElement('option');
            o.value = s;
            subjectsDataList.appendChild(o);
        });
    }

    // datalist учителей (для формы замен)
    const teachersDataList = document.getElementById('teachersDatalist');
    if (teachersDataList) {
        teachersDataList.innerHTML = '';
        allTeachers.forEach(t => {
            const o = document.createElement('option');
            o.value = t;
            teachersDataList.appendChild(o);
        });
    }

    if (typeof renderSubjectCombo === 'function') renderSubjectCombo();
}

function applyFilters() {
    const classFilter = document.getElementById('filterClass');
    const mobileSel = document.getElementById('mobileClassSelect');
    if (classFilter && classFilter.value) {
        saveClassChoice(classFilter.value);
        if (mobileSel) mobileSel.value = classFilter.value;
    }
    updateUrlState();
    updateSchoolIdentity();
    renderSchedule();
    renderMobileSchedule();
}

function resetFilters() {
    document.getElementById('filterClass').value = '';
    document.getElementById('filterTeacher').value = '';
    document.getElementById('filterSubject').value = '';
    updateUrlState();
    updateSchoolIdentity();
    renderSchedule();
    renderMobileSchedule();
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    initFilters, updateFilterOptions, applyFilters, resetFilters
});
