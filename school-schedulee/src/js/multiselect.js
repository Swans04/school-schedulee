// ==================== MULTISELECT С ЧЕКБОКСАМИ ====================

// Порядок, в котором учителя были выбраны. Именно он сохраняется в урок.
let teacherSelectionOrder = [];

// Открыть / закрыть выпадающий список
function toggleMultiselect(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('open');
}

// Закрыть все мультиселекты при клике вне
document.addEventListener('click', (e) => {
    document.querySelectorAll('.multiselect.open').forEach(ms => {
        if (!ms.contains(e.target)) ms.classList.remove('open');
    });
});

// Сверить порядок выбора с текущими чекбоксами.
// Снятые убираем, отмеченные вне списка добавляем в конец.
function syncTeacherSelectionOrder() {
    const el = document.getElementById('teacherMultiselect');
    if (!el) return [];

    const checked = Array.from(el.querySelectorAll('input[type="checkbox"]:checked')).map(c => c.value);
    const checkedSet = new Set(checked);
    teacherSelectionOrder = teacherSelectionOrder.filter(value => checkedSet.has(value));
    checked.forEach(value => {
        if (!teacherSelectionOrder.includes(value)) teacherSelectionOrder.push(value);
    });
    return teacherSelectionOrder.slice();
}

function handleTeacherCheckboxChange(input) {
    const value = input.value;
    if (input.checked) {
        if (!teacherSelectionOrder.includes(value)) teacherSelectionOrder.push(value);
    } else {
        teacherSelectionOrder = teacherSelectionOrder.filter(item => item !== value);
    }
    updateMultiselectText('teacherMultiselect');
    if (typeof scheduleAdminDraftSave === 'function') scheduleAdminDraftSave();
}

// Заполнить список учителей чекбоксами
function renderTeacherMultiselect(selectedArray) {
    teacherSelectionOrder = Array.from(new Set((selectedArray || []).filter(Boolean)));

    const dropdown = document.getElementById('teacherMultiselectDropdown');
    if (!dropdown) return;
    dropdown.innerHTML = '';
    teachersList.forEach(t => {
        const id = 'tch_' + Math.random().toString(36).slice(2, 8);
        const checked = teacherSelectionOrder.includes(t) ? 'checked' : '';
        const row = document.createElement('label');
        row.className = 'multiselect-item';
        row.innerHTML =
            '<input type="checkbox" value="' + escapeHtml(t) + '" ' + checked + ' onchange="handleTeacherCheckboxChange(this)">' +
            '<span>' + escapeHtml(t) + '</span>';
        dropdown.appendChild(row);
    });
    updateMultiselectText('teacherMultiselect');
}

// Обновить подпись на кнопке — сколько выбрано
function updateMultiselectText(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const textEl = el.querySelector('.multiselect-text');

    let values;
    if (id === 'teacherMultiselect') {
        values = syncTeacherSelectionOrder();
    } else {
        values = Array.from(el.querySelectorAll('input[type="checkbox"]:checked')).map(c => c.value);
    }

    if (values.length === 0) {
        textEl.textContent = el.dataset.placeholder || 'Выберите';
    } else if (values.length <= 2) {
        textEl.textContent = values.join(', ');
    } else {
        textEl.textContent = 'Выбрано: ' + values.length;
    }
}

// Получить массив выбранных учителей в порядке кликов
function getSelectedTeachers() {
    const el = document.getElementById('teacherMultiselect');
    if (!el) return [];
    return syncTeacherSelectionOrder();
}

// Установить выбор учителей из массива (для редактирования)
function setSelectedTeachers(arr) {
    renderTeacherMultiselect(arr || []);
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    toggleMultiselect, renderTeacherMultiselect, updateMultiselectText,
    handleTeacherCheckboxChange, getSelectedTeachers, setSelectedTeachers
});
