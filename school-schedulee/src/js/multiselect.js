// ==================== MULTISELECT С ЧЕКБОКСАМИ ====================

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

// Заполнить список учителей чекбоксами
function renderTeacherMultiselect(selectedArray) {
    const dropdown = document.getElementById('teacherMultiselectDropdown');
    if (!dropdown) return;
    dropdown.innerHTML = '';
    teachersList.forEach(t => {
        const id = 'tch_' + Math.random().toString(36).slice(2, 8);
        const checked = selectedArray.includes(t) ? 'checked' : '';
        const row = document.createElement('label');
        row.className = 'multiselect-item';
        row.innerHTML =
            '<input type="checkbox" value="' + escapeHtml(t) + '" ' + checked + ' onchange="updateMultiselectText(\'teacherMultiselect\')">' +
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
    const checked = el.querySelectorAll('input[type="checkbox"]:checked');
    if (checked.length === 0) {
        textEl.textContent = el.dataset.placeholder || 'Выберите';
    } else if (checked.length <= 2) {
        textEl.textContent = Array.from(checked).map(c => c.value).join(', ');
    } else {
        textEl.textContent = 'Выбрано: ' + checked.length;
    }
}

// Получить массив выбранных учителей
function getSelectedTeachers() {
    const el = document.getElementById('teacherMultiselect');
    if (!el) return [];
    return Array.from(el.querySelectorAll('input[type="checkbox"]:checked')).map(c => c.value);
}

// Установить выбор учителей из массива (для редактирования)
function setSelectedTeachers(arr) {
    renderTeacherMultiselect(arr || []);
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    toggleMultiselect, renderTeacherMultiselect, updateMultiselectText, getSelectedTeachers, setSelectedTeachers
});
