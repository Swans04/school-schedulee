// ==================== СОСТОЯНИЕ ПРИЛОЖЕНИЯ ====================
let currentUser = null;
let currentSchoolId = null;   // определяется из URL; null = лендинг
let currentDay = 0;
let scheduleData = [];
let bellTimes = [];
let teachersList = [];
let subjectsList = [];
let lessonsPerDay = 7;
let clipboardLesson = null;
let contextTarget = null;