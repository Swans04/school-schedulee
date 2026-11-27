# Школьное Расписание

Веб-приложение для публикации и редактирования школьного расписания. Одна платформа обслуживает много школ: каждая школа живёт по адресу `/{schoolId}` и имеет свои данные в Firestore.

## Что умеет

- Публичная страница школы: расписание на день, звонки, фильтры по классу, учителю и предмету.
- Панель администратора школы: уроки, звонки, количество уроков в день, списки учителей и предметов.
- Мобильная версия: список уроков на день для выбранного класса.
- Тёмная и светлая темы.
- Регистрация школы по заявке и панель супер-админа платформы.
- Экспорт и импорт расписания в JSON.

## Стек

- Статический HTML, CSS, JavaScript без сборки.
- Firebase Hosting.
- Firebase Authentication (email и пароль).
- Cloud Firestore (compat SDK 10.7).
- Node.js нужен только для тестов.

## Структура

```
school-schedulee/
  index.html            страница школы и панель администратора
  register.html         заявка на регистрацию школы
  superadmin.html       панель платформы
  firebase.json         конфигурация Hosting и Firestore
  firestore.rules       правила доступа к базе
  firestore.indexes.json
  css/styles.css
  js/
    config.js           дни, классы, значения по умолчанию
    firebase-init.js    инициализация Firebase
    state.js            глобальное состояние
    db.js               чтение и запись Firestore
    auth.js             вход, выход, проверка статуса
    render.js           отрисовка расписания
    admin-ops.js        операции администратора
    escape.js           экранирование HTML
    ...
tests/                  тесты на Node.js
```

## Модель данных

```
schools/{schoolId}
  name, city, shortId, status, adminUid, createdAt

schools/{schoolId}/settings/main       { bellTimes, lessonsPerDay }
schools/{schoolId}/settings/teachers   { list: [] }
schools/{schoolId}/settings/subjects   { list: [] }
schools/{schoolId}/schedule/{day}_{lesson}_{class}
  { class, day, lesson, subject, teacher, room, updatedAt }
schools/{schoolId}/overrides/{date}_{lesson}_{class}
  замены поверх шаблона
schools/{schoolId}/private/contact     { adminEmail } — только супер-админ

users/{uid}       { email, role, status, schoolId }
superAdmins/{uid} { } — пустой документ, только признак роли
```

`day` — индекс дня недели от 0 до 4. `lesson` — индекс урока от 0. `class` — строка, например `7А`.

## Правила доступа

- Читать расписание и настройки школы может кто угодно: это публичные данные.
- Писать в свою школу может только её администратор со статусом `active`.
- Перечислять школы списком и читать пользователей может только супер-админ.
- Читать один документ школы можно по точному ID: это нужно форме регистрации.

## Локальный запуск

Сборки нет, нужен любой статический сервер:

```
npx serve school-schedulee
```

Firebase CLI нужен для деплоя:

```
cd school-schedulee
firebase deploy --only hosting,firestore:rules
```

## Тесты

```
node --test tests/*.test.js
```

## Безопасность

- Ключ Firebase в `js/firebase-init.js` публичный по дизайну. Доступ ограничивают правила `firestore.rules`.
- Контактный email администратора не хранится в публичном документе школы. Для старых записей есть кнопка миграции в панели супер-админа.
- Любые данные, попадающие в `innerHTML`, проходят через `escapeHtml()`.
