// ==================== АВТООБНОВЛЕНИЕ ПУБЛИЧНЫХ ДАННЫХ ====================
// После любого админского действия:
//  1) другие вкладки этого браузера обновляются через BroadcastChannel;
//  2) остальные устройства замечают новую publicRevision при опросе.
// Данные расписания и замен подтягиваются заново, без перезагрузки страницы.

const PUBLIC_SYNC_CHANNEL = 'school-schedule-public-sync';
let publicSyncTimer = null;
let publicSyncInFlight = false;
let publicSyncLastRevision = null;
let publicSyncLastDay = null;
let publicSyncChannel = null;
let publicBroadcastTimer = null;
let publicRevisionTimer = null;

function adminPanelIsOpen() {
    const panel = document.getElementById('adminPanel');
    return !!(panel && panel.classList.contains('open'));
}

function canRefreshPublicView() {
    if (!currentSchoolId) return false;

    // Панель админа не трогаем, пока он в ней работает.
    if (currentUser && adminPanelIsOpen()) return false;

    // Незавершённый черновик тоже не перезаписываем.
    if (currentUser && typeof readAdminDraft === 'function' && readAdminDraft()) return false;

    return true;
}

async function refreshPublicDataFromServer() {
    if (!canRefreshPublicView() || publicSyncInFlight) return false;

    publicSyncInFlight = true;
    try {
        if (typeof clearPublicCacheOnly === 'function') clearPublicCacheOnly();
        await loadPublicData();
        if (currentDate) await loadOverridesForDate(currentDate);
        refreshUI();
        updateScheduleTitles();
        publicSyncLastRevision = Number(publicRevision) || 0;
        return true;
    } catch (e) {
        console.error('Ошибка автообновления:', e);
        return false;
    } finally {
        publicSyncInFlight = false;
    }
}

function broadcastPublicRefresh() {
    if (!publicSyncChannel || !currentSchoolId) return;
    try {
        publicSyncChannel.postMessage({ type: 'refresh', schoolId: currentSchoolId });
    } catch (e) { /* канал закрыт */ }
}

async function bumpPublicRevision() {
    if (!currentUser || !currentSchoolId) return;
    if (!window.__firebaseReady || typeof settingsCol !== 'function' || typeof firebase === 'undefined') return;

    try {
        await settingsCol().doc('main').set({
            publicRevision: firebase.firestore.FieldValue.increment(1)
        }, { merge: true });
        publicRevision = (Number(publicRevision) || 0) + 1;
    } catch (e) {
        /* автообновление не должно ломать сохранение */
    }
}

// Вызывается из clearPublicCache после админских записей.
function schedulePublicUpdateNotification() {
    if (!currentUser || !currentSchoolId) return;

    if (publicBroadcastTimer) clearTimeout(publicBroadcastTimer);
    publicBroadcastTimer = setTimeout(broadcastPublicRefresh, 120);

    if (publicRevisionTimer) clearTimeout(publicRevisionTimer);
    publicRevisionTimer = setTimeout(bumpPublicRevision, 450);
}

async function checkPublicRevision() {
    if (!currentSchoolId || document.visibilityState === 'hidden' || publicSyncInFlight) return;

    // После полуночи возвращаем прошедшие замены к шаблону.
    const today = todayISO();
    if (publicSyncLastDay && publicSyncLastDay !== today) {
        publicSyncLastDay = today;
        if (canRefreshPublicView()) {
            await refreshPublicDataFromServer();
        }
        return;
    }

    try {
        const main = await restGetDoc('schools/' + currentSchoolId + '/settings/main');
        const revision = main && main.publicRevision != null ? Number(main.publicRevision) : 0;

        if (publicSyncLastRevision === null) {
            publicSyncLastRevision = Number(publicRevision) || 0;
        }
        if (revision === publicSyncLastRevision) return;

        if (!canRefreshPublicView()) return;
        publicSyncLastRevision = revision;
        await refreshPublicDataFromServer();
    } catch (e) {
        /* сеть пропала — попробуем на следующем тике */
    }
}

function startPublicSync() {
    if (!currentSchoolId || publicSyncTimer) return;

    publicSyncLastRevision = Number(publicRevision) || 0;
    publicSyncLastDay = todayISO();

    try {
        publicSyncChannel = new BroadcastChannel(PUBLIC_SYNC_CHANNEL);
        publicSyncChannel.onmessage = (event) => {
            const data = event.data;
            if (data && data.schoolId === currentSchoolId) refreshPublicDataFromServer();
        };
    } catch (e) {
        publicSyncChannel = null;
    }

    publicSyncTimer = setInterval(checkPublicRevision, 5000);

    window.addEventListener('focus', checkPublicRevision);
    window.addEventListener('online', checkPublicRevision);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkPublicRevision();
    });

    checkPublicRevision();
}

// --- экспорт для inline-обработчиков и соседних модулей ---
Object.assign(typeof window !== 'undefined' ? window : globalThis, {
    startPublicSync, checkPublicRevision, refreshPublicDataFromServer,
    schedulePublicUpdateNotification, bumpPublicRevision
});
