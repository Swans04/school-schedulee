// ==================== MULTISELECT С ЧЕКБОКСАМИ ====================

// Порядок, в котором учителя были выбраны. Именно он сохраняется в урок.
let teacherSelectionOrder = [];
// Учителя, вписанные вручную и отсутствующие в общем списке.
let customTeacherNames = [];

function teacherKnownNames() {
    return Array.from(new Set([
        ...teachersList,
        ...customTeacherNames,
        ...teacherSelectionOrder
    ].filter(Boolean)));
}

function sortRu(list) {
    return list.slice().sort((a, b) => String(a).localeCompare(String(b), 'ru'));
}

// Открыть / закрыть выпадающий список
function toggleMultiselect(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('open');
    if (el.classList.contains('open') && id === 'teacherMultiselect') {
        const search = document.getElementById('teacherSearchInput');
        if (search) search.focus();
    }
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
        if (!teachersList.includes(value)) {
            customTeacherNames = customTeacherNames.filter(item => item !== value);
        }
    }
    updateMultiselectText('teacherMultiselect');
    if (typeof scheduleAdminDraftSave === 'function') scheduleAdminDraftSave();
}

function renderTeacherOptions(query) {
    const list = document.getElementById('teacherOptionsList');
    if (!list) return;

    const q = String(query || '').trim();
    const qLower = q.toLowerCase();
    const selected = teacherSelectionOrder.slice();
    const known = teacherKnownNames();

    const unselected = sortRu(known.filter(name =>
        !selected.includes(name) &&
        (!qLower || name.toLowerCase().includes(qLower))
    ));
    // Выбранные показываем первыми и не прячем при поиске — иначе сорвётся порядок.
    const names = [...selected, ...unselected];

    list.innerHTML = '';
    names.forEach(name => {
        const row = document.createElement('label');
        row.className = 'multiselect-item';
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = name;
        checkbox.checked = selected.includes(name);
        checkbox.addEventListener('change', () => handleTeacherCheckboxChange(checkbox));
        const text = document.createElement('span');
        text.textContent = name;
        row.appendChild(checkbox);
        row.appendChild(text);
        list.appendChild(row);
    });

    const hasExact = known.some(name => name.toLowerCase() === qLower);
    if (q && !hasExact) {
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'multiselect-add';
        add.textContent = 'Добавить «' + q + '»';
        add.addEventListener('click', () => addCustomTeacher(q));
        list.appendChild(add);
    }

    if (!names.length && !q) {
        list.innerHTML = '<div class="multiselect-empty">Список учителей пуст</div>';
    }
}

function renderTeacherMultiselect(selectedArray) {
    teacherSelectionOrder = Array.from(new Set((selectedArray || []).filter(Boolean)));
    customTeacherNames = Array.from(new Set([
        ...customTeacherNames,
        ...teacherSelectionOrder.filter(name => !teachersList.includes(name))
    ]));

    const dropdown = document.getElementById('teacherMultiselectDropdown');
    if (!dropdown) return;

    dropdown.innerHTML =
        '<div class="multiselect-search">' +
        '  <input type="text" id="teacherSearchInput" placeholder="Поиск или новый учитель" autocomplete="off" ' +
        '    oninput="filterTeacherOptions(this.value)" onkeydown="handleTeacherSearchKey(event)">' +
        '</div>' +
        '<div id="teacherOptionsList" class="multiselect-options"></div>';

    renderTeacherOptions('');
    updateMultiselectText('teacherMultiselect');
}

function filterTeacherOptions(value) {
    renderTeacherOptions(value);
}

function addCustomTeacher(name) {
    const value = String(name || '').trim();
    if (!value) return;

    if (!teachersList.includes(value) && !customTeacherNames.includes(value)) {
        customTeacherNames.push(value);
    }
    if (!teacherSelectionOrder.includes(value)) {
        teacherSelectionOrder.push(value);
    }

    const search = document.getElementById('teacherSearchInput');
    if (search) search.value = '';
    renderTeacherOptions('');
    updateMultiselectText('teacherMultiselect');
    if (typeof scheduleAdminDraftSave === 'function') scheduleAdminDraftSave();
}

function handleTeacherSearchKey(event) {
    if (event.key === 'Escape') {
        event.stopPropagation();
        const el = document.getElementById('teacherMultiselect');
        if (el) el.classList.remove('open');
        return;
    }
    if (event.key !== 'Enter') return;

    event.preventDefault();
    const value = event.target.value.trim();
    if (!value) return;

    const exact = teacherKnownNames().find(name => name.toLowerCase() === value.toLowerCase());
    if (exact) {
        if (!teacherSelectionOrder.includes(exact)) teacherSelectionOrder.push(exact);
        event.target.value = '';
        renderTeacherOptions('');
        updateMultiselectText('teacherMultiselect');
        if (typeof scheduleAdminDraftSave === 'function') scheduleAdminDraftSave();
    } else {
        addCustomTeacher(value);
    }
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
    handleTeacherCheckboxChange, filterTeacherOptions, handleTeacherSearchKey,
    addCustomTeacher, getSelectedTeachers, setSelectedTeachers
});
