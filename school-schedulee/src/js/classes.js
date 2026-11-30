// ==================== КЛАССЫ ====================
// Список классов хранится в settings/classes и меняется из панели школы.

const CLASS_NAME_RE = /^\d{1,2}[А-Яа-яЁёA-Za-z]{0,2}$/;
const MAX_CLASSES = 40;

function sortClasses(list) {
    return [...list].sort((a, b) =>
        a.localeCompare(b, 'ru', { numeric: true, sensitivity: 'base' })
    );
}

// Приводит список к нормальному виду: обрезает пробелы, убирает дубли и мусор.
function normalizeClasses(raw) {
    const seen = new Set();
    const result = [];

    (Array.isArray(raw) ? raw : []).forEach(value => {
        const name = String(value || '').trim();
        if (!CLASS_NAME_RE.test(name)) return;

        const key = name.toLowerCase();
        if (seen.has(key)) return;

        seen.add(key);
        result.push(name);
    });

    return sortClasses(result);
}

// Применяет список из базы. Пустой или битый документ не должен оставлять школу без классов.
function applyClasses(raw) {
    const normalized = normalizeClasses(raw);
    CLASSES = normalized.length > 0 ? normalized : [...DEFAULT_CLASSES];
    return CLASSES;
}

async function saveClassesToFirestore() {
    await settingsCol().doc('classes').set({ list: CLASSES });
    clearPublicCache();
}

// ---------- Редактор ----------

function renderClassesEditor() {
    const container = document.getElementById('classesEditorList');
    if (!container) return;

    container.innerHTML = '';
    CLASSES.forEach((cls, i) => {
        const row = document.createElement('div');
        row.className = 'list-edit-row';
        row.innerHTML =
            '<span class="list-edit-value">' + escapeHtml(cls) + '</span>' +
            '<button class="btn btn-danger btn-small" onclick="removeClass(' + i + ')">Удалить</button>';
        container.appendChild(row);
    });
}

async function addClass() {
    if (!checkAdmin()) return;

    const input = document.getElementById('newClassInput');
    const name = input.value.trim();

    if (!name) { showNotification('Введите название класса', 'error'); return; }
    if (!CLASS_NAME_RE.test(name)) {
        showNotification('Класс: 1–2 цифры и до двух букв, например 5В', 'error');
        return;
    }
    if (CLASSES.some(c => c.toLowerCase() === name.toLowerCase())) {
        showNotification('Такой класс уже есть', 'error');
        return;
    }
    if (CLASSES.length >= MAX_CLASSES) {
        showNotification('Больше ' + MAX_CLASSES + ' классов нельзя', 'error');
        return;
    }

    CLASSES = sortClasses([...CLASSES, name]);
    try {
        await saveClassesToFirestore();
    } catch (e) {
        console.error('Ошибка сохранения классов:', e);
        CLASSES = CLASSES.filter(c => c !== name);
        showNotification('Не удалось сохранить класс', 'error');
        return;
    }

    input.value = '';
    renderClassesEditor();
    refreshClassViews();
    showNotification('Класс добавлен', 'success');
}

async function removeClass(index) {
    if (!checkAdmin()) return;

    const name = CLASSES[index];
    if (!name) return;
    if (CLASSES.length <= 1) {
        showNotification('Должен остаться хотя бы один класс', 'error');
        return;
    }
    if (!confirm('Удалить класс "' + name + '"? Уроки этого класса останутся в базе и вернутся, если добавить класс обратно.')) {
        return;
    }

    const previous = CLASSES;
    CLASSES = CLASSES.filter((_, i) => i !== index);
    try {
        await saveClassesToFirestore();
    } catch (e) {
        console.error('Ошибка сохранения классов:', e);
        CLASSES = previous;
        showNotification('Не удалось удалить класс', 'error');
        return;
    }

    renderClassesEditor();
    refreshClassViews();
    showNotification('Класс удалён', 'success');
}

// После изменения списка пересобираем все селекты и таблицу.
function refreshClassViews() {
    initAdminSelects();
    initOverrideSelects();
    initMobileClassSelect();
    initFilters();
    updateStats();
    updateConflicts();
    renderSchedule();
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    CLASS_NAME_RE, MAX_CLASSES, sortClasses, normalizeClasses, applyClasses, saveClassesToFirestore, renderClassesEditor, addClass, removeClass, refreshClassViews
});
