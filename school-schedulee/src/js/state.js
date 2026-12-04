// ==================== СОСТОЯНИЕ ПРИЛОЖЕНИЯ ====================
// Состояние лежит в глобальной области намеренно: его читают и меняют
// почти все модули, а объект-обёртка потребовал бы правок в сотнях мест.
const GLOBAL = typeof window !== 'undefined' ? window : globalThis;

GLOBAL.currentUser = null;
GLOBAL.currentSchoolId = null;   // определяется из URL; null = лендинг
GLOBAL.schoolName = '';          // имя школы из schools/{id}
GLOBAL.currentDay = 0;
GLOBAL.currentDate = null;       // выбранная дата YYYY-MM-DD; null = шаблон недели
GLOBAL.scheduleData = [];
GLOBAL.overridesData = [];
GLOBAL.bellTimes = [];
GLOBAL.bellTimesByDay = {};
GLOBAL.bellTimesByClass = {};
GLOBAL.bellTimesByClassDay = {};
GLOBAL.teachersList = [];
GLOBAL.subjectsList = [];
GLOBAL.lessonsPerDay = 7;
GLOBAL.holidaysData = [];
GLOBAL.scheduleStatus = 'idle'; // idle | loading | ready | error
GLOBAL.publicRevision = 0;      // версия публичных данных для автообновления
GLOBAL.todayOverridesCount = 0;
GLOBAL.clipboardLesson = null;
GLOBAL.contextTarget = null;
