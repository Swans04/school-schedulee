// ==================== СОСТОЯНИЕ ПРИЛОЖЕНИЯ ====================
let currentUser = null;
let currentSchoolId = null;   // определяется из URL; null = лендинг
let currentDay = 0;
let currentDate = null;       // выбранная дата YYYY-MM-DD; null = шаблон недели
let scheduleData = [];
let overridesData = [];
let bellTimes = [];
let teachersList = [];
let subjectsList = [];
let lessonsPerDay = 7;
let clipboardLesson = null;
let contextTarget = null;