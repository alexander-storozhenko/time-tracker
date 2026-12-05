import type { Accent, AppLanguage } from '@shared/types'

/**
 * The whole UI's wording, both languages side by side. A typed dictionary
 * instead of string keys: a missing translation is a compile error, and every
 * parametrised phrase is a function, so word order stays free per language.
 */

export type Lang = 'ru' | 'en'

export interface Dict {
  // Generic chrome
  close: string
  cancel: string
  save: string
  done: string
  settings: string
  notifications: string

  // Theme
  themeDark: string
  themeLight: string

  // Topbar / statistics column
  stats: string
  statsShow: string
  statsHide: string
  statsSheetDesc: string
  today: string
  yesterday: string
  loading: string

  // Recovery toast
  recoveredTitle: string
  recoveredBody: (duration: string) => string

  // Sleep-pause toast
  sleepPausedTitle: string
  sleepPausedBody: string
  sleepResumedTitle: string
  sleepResumedBody: string

  // Timer stage
  timer: string
  noLimit: string
  overLimit: (limit: string) => string
  ofLimit: (limit: string) => string
  addTask: string
  timeUp: string
  timeUpBody: (title: string, limit: string) => string
  resume: string
  startTask: string
  start: string
  pause: string
  finishTask: string
  finishHint: string
  spaceKey: string
  queueEmpty: string
  srPaused: (title: string) => string
  srOver: (title: string, time: string) => string
  srRunning: (title: string, time: string) => string
  srLeft: (title: string, time: string) => string

  // Queue
  queueAria: string
  queueEmptyWord: string
  queueSummary: (count: number, plan: string) => string
  clearDone: (count: number) => string
  dropHere: string
  editTaskTitle: string
  editTaskSubtitle: string
  currentTaskSr: string
  noStop: string
  restartTask: string
  makeCurrent: string
  actionWith: (action: string, title: string) => string
  edit: string
  removeFromQueue: (title: string) => string

  // Templates rail
  templates: string
  newTemplate: string
  createTemplate: string
  railEmpty: string
  tplAria: (title: string, limit: string, overrun: boolean) => string
  editTemplateAria: (title: string) => string
  deleteTemplateAria: (title: string) => string
  templateMenuAria: (title: string) => string
  deleteWord: string
  editTemplateTitle: string
  newTemplateTitle: string
  create: string
  overrunShort: string

  // Template dialog
  tplDialogSubtitle: string
  nameLabel: string
  namePlaceholder: string
  nameError: string
  descLabel: string
  descPlaceholder: string
  limitLabel: string
  minShort: (n: number) => string
  limitAria: string
  limitError: string
  limitHint: string
  unlimited: string
  unlimitedHint: string
  overrunLabel: string
  overrunNoLimit: string
  overrunHint: string
  iconLabel: string
  iconNone: string
  iconOption: (emoji: string) => string
  colorLabel: string
  accent: Record<Accent, string>

  // Settings dialog
  settingsDesc: string
  autoAdvanceLabel: string
  autoAdvanceHint: string
  soundLabel: string
  soundHint: string
  notifLabel: string
  notifHint: string
  pauseOnSleepLabel: string
  pauseOnSleepHint: string
  resumeAfterSleepLabel: string
  resumeAfterSleepHint: string
  languageLabel: string
  languageHint: string
  langSystem: string
  dbPath: string

  // Export dialog
  exportWord: string
  exportTitle: string
  exportDesc: string
  period: string
  days7: string
  days30: string
  allTime: string
  customPeriod: string
  fromAria: string
  toAria: string
  tasksLabel: string
  selectAll: string
  deselectAll: string
  noRecords: string
  format: string
  pdfReport: string
  contents: string
  byDays: string
  byHours: string
  allRuns: string
  saved: string
  showInFolder: string
  emptyPeriod: string
  runsCount: (n: number) => string
  nothingSelected: string
  deleteTaskAria: (title: string) => string
  deleteConfirm: string
  exportFailed: string
  deleteFailed: string
  exporting: string
  exportBtn: string

  // Report written by hand
  sourceTracker: string
  sourceManual: string
  manualReportLabel: string
  manualNamePlaceholder: string
  manualDefaultName: (date: string) => string
  manualUnsaved: string
  manualSaved: string
  manualLibraryAria: string
  manualNewReport: string
  manualNoReports: string
  manualDeleteReportAria: (name: string) => string
  manualSaveFailed: string
  manualEntriesLabel: string
  manualEmpty: string
  manualNewEntry: string
  manualEditEntry: string
  manualTitlePlaceholder: string
  manualTitleError: string
  manualHoursError: (min: number, max: number) => string
  manualHint: string
  manualDateAria: string
  manualStartAria: string
  manualHoursAria: string
  manualFrom: string
  manualDescPlaceholder: string
  manualDescAria: string
  manualIconAria: string
  manualColorAria: string
  manualAdd: string
  manualEditAria: (title: string) => string
  manualDeleteAria: (title: string) => string
  manualCount: (n: number) => string
  manualNothing: string

  // Statistics panel
  todayEmptyText: string
  yesterdayEmptyText: string
  vsYesterday: string
  byLimitKpi: string
  streakDays: string
  longestKpi: string
  runsKpi: string
  restRow: (n: number) => string
  hoursAria: (spoken: string) => string
  hoursEmpty: string

  // Time units
  unitH: string
  unitMin: string
  lessThanMin: string
  zeroMin: string

  notes: NotesDict
}

/** Colours offered for text and highlights; values live in `NoteToolbar`. */
export type NoteColor = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'pink' | 'gray'

/** The notes section, its editor and the task ↔ note links. */
export interface NotesDict {
  viewTracker: string
  viewNotes: string
  viewSwitchAria: string
  sectionAria: string
  listAria: string
  search: string
  newNote: string
  untitled: string
  titlePlaceholder: string
  bodyPlaceholder: string
  empty: string
  emptyHint: string
  noMatch: string
  noneSelected: string
  deleteNote: string
  deleteConfirm: string
  edited: (when: string) => string
  tasks: string
  linkTask: string
  taskSearch: string
  noTasks: string
  unlinkAria: (title: string) => string
  openAria: (title: string) => string
  taskNotes: string
  taskNotesAria: (title: string, count: number) => string
  taskNotesNone: string
  attachExisting: string
  noteSearch: string
  noOtherNotes: string
  imageFailed: string
  imageUnsupported: string
  backToTimer: string
  toolbarAria: string
  paragraph: string
  heading: (level: number) => string
  bold: string
  italic: string
  underline: string
  strike: string
  code: string
  textColor: string
  highlight: string
  noColor: string
  colors: Record<NoteColor, string>
  bulletList: string
  orderedList: string
  taskList: string
  quote: string
  codeBlock: string
  rule: string
  link: string
  linkPlaceholder: string
  linkApply: string
  linkRemove: string
  image: string
  undo: string
  redo: string
}

/** 1 задача, 2 задачи, 5 задач. */
const ruPlural = (count: number, one: string, few: string, many: string): string => {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

const RU: Dict = {
  close: 'Закрыть',
  cancel: 'Отмена',
  save: 'Сохранить',
  done: 'Готово',
  settings: 'Настройки',
  notifications: 'Уведомления',

  themeDark: 'Тёмная тема',
  themeLight: 'Светлая тема',

  stats: 'Статистика',
  statsShow: 'Показать статистику',
  statsHide: 'Скрыть статистику',
  statsSheetDesc: 'Сегодня и вчера.',
  today: 'Сегодня',
  yesterday: 'Вчера',
  loading: 'Загрузка данных',

  recoveredTitle: 'Таймер восстановлен',
  recoveredBody: (duration) =>
    `Прошлый запуск закрылся на ходу. Записал ${duration} до последней отметки и поставил таймер на паузу.`,

  sleepPausedTitle: 'Таймер на паузе',
  sleepPausedBody: 'Компьютер уходил в сон — время до засыпания сохранено, сон в работу не записан.',
  sleepResumedTitle: 'Таймер продолжен',
  sleepResumedBody: 'Компьютер уходил в сон — сон в работу не записан, отсчёт пошёл дальше.',

  timer: 'Таймер',
  noLimit: 'без лимита',
  overLimit: (limit) => `сверх ${limit}`,
  ofLimit: (limit) => `из ${limit}`,
  addTask: 'добавьте задачу',
  timeUp: 'Время вышло',
  timeUpBody: (title, limit) => `«${title}» — ${limit}`,
  resume: 'Продолжить',
  startTask: 'Начать задачу',
  start: 'Начать',
  pause: 'Пауза',
  finishTask: 'Завершить задачу',
  finishHint: 'Завершить и записать время',
  spaceKey: 'Пробел',
  queueEmpty: 'Очередь пуста',
  srPaused: (title) => `Пауза. ${title}`,
  srOver: (title, time) => `${title}: сверх лимита ${time}`,
  srRunning: (title, time) => `${title}: идёт ${time}`,
  srLeft: (title, time) => `${title}: осталось ${time}`,

  queueAria: 'Очередь задач',
  queueEmptyWord: 'пусто',
  queueSummary: (count, plan) =>
    `${count} ${ruPlural(count, 'задача', 'задачи', 'задач')} · план ${plan}`,
  clearDone: (count) => `Убрать завершённые (${count})`,
  dropHere: 'Перетащите сюда шаблон из левой колонки',
  editTaskTitle: 'Изменить задачу',
  editTaskSubtitle: 'Правки касаются только этой задачи в очереди — шаблон не изменится.',
  currentTaskSr: 'текущая задача:',
  noStop: 'без стопа',
  restartTask: 'Запустить заново',
  makeCurrent: 'Сделать текущей',
  actionWith: (action, title) => `${action}: ${title}`,
  edit: 'Изменить',
  removeFromQueue: (title) => `Убрать из очереди: ${title}`,

  templates: 'Шаблоны',
  newTemplate: 'Новый шаблон',
  createTemplate: 'Создать шаблон задачи',
  railEmpty: 'Пока пусто. Создайте первый шаблон — он станет кирпичиком дня.',
  tplAria: (title, limit, overrun) =>
    `${title}, ${limit}${overrun ? ', продолжает считать сверх лимита' : ''}. Добавить в очередь`,
  editTemplateAria: (title) => `Изменить шаблон «${title}»`,
  deleteTemplateAria: (title) => `Удалить шаблон «${title}»`,
  templateMenuAria: (title) => `Действия с шаблоном «${title}»`,
  deleteWord: 'Удалить',
  editTemplateTitle: 'Изменить шаблон',
  newTemplateTitle: 'Новый шаблон',
  create: 'Создать',
  overrunShort: 'сверх лимита',

  tplDialogSubtitle: 'Шаблон можно сколько угодно раз добавлять в очередь на день.',
  nameLabel: 'Название',
  namePlaceholder: 'Например, вёрстка навбара',
  nameError: 'Введите название задачи.',
  descLabel: 'Описание',
  descPlaceholder: 'Что именно сделать; ссылки, критерии готовности…',
  limitLabel: 'Лимит по времени',
  minShort: (n) => `${n} мин`,
  limitAria: 'Лимит в минутах',
  limitError: 'Укажите от 1 до 480 минут.',
  limitHint: 'Задача без лимита работает как секундомер.',
  unlimited: 'Без лимита',
  unlimitedHint: 'Считать время вверх, пока не остановлю.',
  overrunLabel: 'Продолжать после лимита',
  overrunNoLimit: 'Нечего превышать — у задачи нет лимита.',
  overrunHint:
    'Дойдя до лимита, задача не завершится: таймер продолжит считать время сверх плана.',
  iconLabel: 'Иконка',
  iconNone: 'Без иконки',
  iconOption: (emoji) => `Иконка ${emoji}`,
  colorLabel: 'Цвет',
  accent: {
    amber: 'Янтарный',
    lime: 'Лаймовый',
    green: 'Зелёный',
    emerald: 'Изумрудный',
    cyan: 'Бирюзовый',
    sky: 'Небесный',
    blue: 'Синий',
    violet: 'Фиолетовый',
    fuchsia: 'Фуксия',
    rose: 'Розовый',
    slate: 'Серый'
  },

  settingsDesc: 'Поведение таймера и хранение данных.',
  autoAdvanceLabel: 'Сразу брать следующую',
  autoAdvanceHint:
    'После завершения задачи запускать следующую в очереди без нажатия play. Не касается задач, которые продолжают считать сверх лимита.',
  soundLabel: 'Звук по лимиту',
  soundHint: 'Тихий двухнотный сигнал, когда задача переходит свой лимит.',
  notifLabel: 'Уведомления',
  notifHint: 'Системное уведомление и подсветка окна, когда время вышло.',
  pauseOnSleepLabel: 'Пауза при сне компьютера',
  pauseOnSleepHint:
    'Когда компьютер засыпает, таймер встаёт на паузу — сон не идёт в зачёт. Выключено — часы идут сквозь сон.',
  resumeAfterSleepLabel: 'Продолжать после пробуждения',
  resumeAfterSleepHint:
    'Проснулся компьютер — таймер сам идёт дальше с той же задачи. Если сон запирает экран, отсчёт ждёт разблокировки.',
  languageLabel: 'Язык',
  languageHint: 'Интерфейс, отчёты и меню.',
  langSystem: 'Системный',
  dbPath: 'База данных SQLite:',

  exportWord: 'Экспорт',
  exportTitle: 'Экспорт статистики',
  exportDesc: 'JSON — для своих скриптов и таблиц, PDF — готовый отчёт.',
  period: 'Период',
  days7: '7 дней',
  days30: '30 дней',
  allTime: 'Всё время',
  customPeriod: 'Период…',
  fromAria: 'Начало периода',
  toAria: 'Конец периода',
  tasksLabel: 'Задачи',
  selectAll: 'Выбрать все',
  deselectAll: 'Снять все',
  noRecords: 'За выбранный период записей нет.',
  format: 'Формат',
  pdfReport: 'PDF-отчёт',
  contents: 'Содержимое',
  byDays: 'Разбивка по дням',
  byHours: 'Распределение по часам',
  allRuns: 'Список всех подходов',
  saved: 'Сохранено',
  showInFolder: 'Показать в папке',
  emptyPeriod: 'Нет данных за выбранный период.',
  runsCount: (n) => `${n} ${ruPlural(n, 'подход', 'подхода', 'подходов')}`,
  nothingSelected: 'Ничего не выбрано',
  deleteTaskAria: (title) => `Удалить записи за период: ${title}`,
  deleteConfirm: 'Удалить?',
  exportFailed: 'Экспорт не удался — попробуйте ещё раз.',
  deleteFailed: 'Не получилось удалить записи.',
  exporting: 'Экспортирую…',
  exportBtn: 'Экспортировать',

  sourceTracker: 'Из трекера',
  sourceManual: 'Вручную',
  manualReportLabel: 'Отчёт',
  manualNamePlaceholder: 'Название отчёта',
  manualDefaultName: (date) => `Отчёт от ${date}`,
  manualUnsaved: 'не сохранён',
  manualSaved: 'сохранён',
  manualLibraryAria: 'Сохранённые отчёты',
  manualNewReport: 'Новый отчёт',
  manualNoReports: 'Сохранённых отчётов пока нет.',
  manualDeleteReportAria: (name) => `Удалить отчёт: ${name}`,
  manualSaveFailed: 'Не получилось сохранить отчёт.',
  manualEntriesLabel: 'Записи',
  manualEmpty: 'Пока ни одной записи. Заполните форму ниже — отчёт соберётся из этих строк.',
  manualNewEntry: 'Новая запись',
  manualEditEntry: 'Изменить запись',
  manualTitlePlaceholder: 'Например, созвон с командой',
  manualTitleError: 'Введите название задачи.',
  manualHoursError: (min, max) => `Укажите от ${min} до ${max} часов.`,
  manualHint:
    'Обязательны задача, дата и часы. Описание и время начала — по желанию: со временем запись встаёт в расписание дня и попадает в распределение по часам, без него остаются просто часы, а пустой график в отчёт не идёт. Дата, цвет и иконка переходят к следующей записи.',
  manualDateAria: 'Дата записи',
  manualStartAria: 'Время начала, необязательно',
  manualHoursAria: 'Сколько часов',
  manualFrom: 'с',
  manualDescPlaceholder: 'Что именно сделано — попадёт в список подходов',
  manualDescAria: 'Описание записи, необязательно',
  manualIconAria: 'Иконка записи',
  manualColorAria: 'Цвет записи',
  manualAdd: 'Добавить',
  manualEditAria: (title) => `Изменить запись: ${title}`,
  manualDeleteAria: (title) => `Удалить запись: ${title}`,
  manualCount: (n) => `${n} ${ruPlural(n, 'запись', 'записи', 'записей')}`,
  manualNothing: 'Нет записей',

  todayEmptyText: 'Сегодня ещё ничего не отсчитано.',
  yesterdayEmptyText: 'Вчера записей нет.',
  vsYesterday: 'к вчерашнему',
  byLimitKpi: 'по лимиту',
  streakDays: 'дней подряд',
  longestKpi: 'макс. отрезок',
  runsKpi: 'подходов',
  restRow: (n) => `Остальное (${n})`,
  hoursAria: (spoken) => `Распределение по часам: ${spoken}`,
  hoursEmpty: 'пусто',

  unitH: 'ч',
  unitMin: 'мин',
  lessThanMin: '<1 мин',
  zeroMin: '0 мин',

  notes: {
    viewTracker: 'Трекер',
    viewNotes: 'Заметки',
    viewSwitchAria: 'Раздел',
    sectionAria: 'Заметки',
    listAria: 'Список заметок',
    search: 'Поиск по заметкам',
    newNote: 'Новая заметка',
    untitled: 'Без названия',
    titlePlaceholder: 'Заголовок',
    bodyPlaceholder: 'Пишите… Markdown работает: # заголовок, **жирный**, - список, [ ] чек-лист',
    empty: 'Заметок пока нет',
    emptyHint: 'Создайте первую здесь — или прямо из задачи.',
    noMatch: 'Ничего не нашлось',
    noneSelected: 'Выберите заметку слева или создайте новую.',
    deleteNote: 'Удалить заметку',
    deleteConfirm: 'Точно удалить?',
    edited: (when) => `Изменено ${when}`,
    tasks: 'Задачи',
    linkTask: 'Привязать к задаче',
    taskSearch: 'Найти задачу',
    noTasks: 'Подходящих задач нет',
    unlinkAria: (title) => `Отвязать «${title}»`,
    openAria: (title) => `Открыть заметку «${title}»`,
    taskNotes: 'Заметки задачи',
    taskNotesAria: (title, count) =>
      count === 0
        ? `Заметки задачи «${title}»`
        : `Заметки задачи «${title}»: ${count} ${ruPlural(count, 'заметка', 'заметки', 'заметок')}`,
    taskNotesNone: 'К задаче пока ничего не привязано.',
    attachExisting: 'Прикрепить существующую',
    noteSearch: 'Найти заметку',
    noOtherNotes: 'Других заметок нет',
    imageFailed: 'Не удалось вставить картинку',
    imageUnsupported: 'Поддерживаются PNG, JPEG, GIF, WebP и AVIF до 25 МБ.',
    backToTimer: 'Вернуться к таймеру',
    toolbarAria: 'Форматирование',
    paragraph: 'Обычный текст',
    heading: (level) => `Заголовок ${level}`,
    bold: 'Жирный',
    italic: 'Курсив',
    underline: 'Подчёркнутый',
    strike: 'Зачёркнутый',
    code: 'Код в строке',
    textColor: 'Цвет текста',
    highlight: 'Выделение цветом',
    noColor: 'Без цвета',
    colors: {
      red: 'Красный',
      orange: 'Оранжевый',
      yellow: 'Жёлтый',
      green: 'Зелёный',
      teal: 'Бирюзовый',
      blue: 'Синий',
      purple: 'Фиолетовый',
      pink: 'Розовый',
      gray: 'Серый'
    },
    bulletList: 'Маркированный список',
    orderedList: 'Нумерованный список',
    taskList: 'Чек-лист',
    quote: 'Цитата',
    codeBlock: 'Блок кода',
    rule: 'Разделитель',
    link: 'Ссылка',
    linkPlaceholder: 'https://…',
    linkApply: 'Применить',
    linkRemove: 'Убрать ссылку',
    image: 'Вставить картинку',
    undo: 'Отменить',
    redo: 'Повторить'
  }
}

const EN: Dict = {
  close: 'Close',
  cancel: 'Cancel',
  save: 'Save',
  done: 'Done',
  settings: 'Settings',
  notifications: 'Notifications',

  themeDark: 'Dark theme',
  themeLight: 'Light theme',

  stats: 'Statistics',
  statsShow: 'Show statistics',
  statsHide: 'Hide statistics',
  statsSheetDesc: 'Today and yesterday.',
  today: 'Today',
  yesterday: 'Yesterday',
  loading: 'Loading data',

  recoveredTitle: 'Timer recovered',
  recoveredBody: (duration) =>
    `The previous run closed mid-flight. Logged ${duration} up to the last heartbeat and paused the timer.`,

  sleepPausedTitle: 'Timer paused',
  sleepPausedBody: 'The computer went to sleep — time up to that point was saved; the sleep itself was not logged.',
  sleepResumedTitle: 'Timer resumed',
  sleepResumedBody: 'The computer went to sleep — the sleep was not logged, and the clock is running again.',

  timer: 'Timer',
  noLimit: 'no limit',
  overLimit: (limit) => `over ${limit}`,
  ofLimit: (limit) => `of ${limit}`,
  addTask: 'add a task',
  timeUp: 'Time is up',
  timeUpBody: (title, limit) => `“${title}” — ${limit}`,
  resume: 'Resume',
  startTask: 'Start task',
  start: 'Start',
  pause: 'Pause',
  finishTask: 'Finish task',
  finishHint: 'Finish and log the time',
  spaceKey: 'Space',
  queueEmpty: 'Queue is empty',
  srPaused: (title) => `Paused. ${title}`,
  srOver: (title, time) => `${title}: ${time} over the limit`,
  srRunning: (title, time) => `${title}: ${time} on the clock`,
  srLeft: (title, time) => `${title}: ${time} left`,

  queueAria: 'Task queue',
  queueEmptyWord: 'empty',
  queueSummary: (count, plan) =>
    `${count} ${count === 1 ? 'task' : 'tasks'} · planned ${plan}`,
  clearDone: (count) => `Clear completed (${count})`,
  dropHere: 'Drag a template here from the left rail',
  editTaskTitle: 'Edit task',
  editTaskSubtitle: 'Changes apply to this queued task only — the template stays as is.',
  currentTaskSr: 'current task:',
  noStop: 'no stop',
  restartTask: 'Start again',
  makeCurrent: 'Make current',
  actionWith: (action, title) => `${action}: ${title}`,
  edit: 'Edit',
  removeFromQueue: (title) => `Remove from queue: ${title}`,

  templates: 'Templates',
  newTemplate: 'New template',
  createTemplate: 'Create a task template',
  railEmpty: 'Nothing here yet. Create the first template — the building block of a day.',
  tplAria: (title, limit, overrun) =>
    `${title}, ${limit}${overrun ? ', keeps counting past the limit' : ''}. Add to the queue`,
  editTemplateAria: (title) => `Edit template “${title}”`,
  deleteTemplateAria: (title) => `Delete template “${title}”`,
  templateMenuAria: (title) => `Actions for “${title}”`,
  deleteWord: 'Delete',
  editTemplateTitle: 'Edit template',
  newTemplateTitle: 'New template',
  create: 'Create',
  overrunShort: 'overrun',

  tplDialogSubtitle: 'A template can be added to the day’s queue any number of times.',
  nameLabel: 'Name',
  namePlaceholder: 'e.g. navbar layout',
  nameError: 'Enter a task name.',
  descLabel: 'Description',
  descPlaceholder: 'What exactly to do; links, definition of done…',
  limitLabel: 'Time limit',
  minShort: (n) => `${n} min`,
  limitAria: 'Limit in minutes',
  limitError: 'Enter 1 to 480 minutes.',
  limitHint: 'A task with no limit runs as a stopwatch.',
  unlimited: 'No limit',
  unlimitedHint: 'Count up until I stop it.',
  overrunLabel: 'Keep going past the limit',
  overrunNoLimit: 'Nothing to overrun — the task has no limit.',
  overrunHint:
    'At the limit the task does not finish: the clock keeps counting the overtime.',
  iconLabel: 'Icon',
  iconNone: 'No icon',
  iconOption: (emoji) => `Icon ${emoji}`,
  colorLabel: 'Colour',
  accent: {
    amber: 'Amber',
    lime: 'Lime',
    green: 'Green',
    emerald: 'Emerald',
    cyan: 'Cyan',
    sky: 'Sky',
    blue: 'Blue',
    violet: 'Violet',
    fuchsia: 'Fuchsia',
    rose: 'Rose',
    slate: 'Slate'
  },

  settingsDesc: 'Timer behaviour and data storage.',
  autoAdvanceLabel: 'Auto-advance',
  autoAdvanceHint:
    'When a task finishes, start the next one in the queue without pressing play. Does not apply to tasks that keep counting past their limit.',
  soundLabel: 'Sound at the limit',
  soundHint: 'A quiet two-note chime when a task crosses its limit.',
  notifLabel: 'Notifications',
  notifHint: 'A system notification and window highlight when time is up.',
  pauseOnSleepLabel: 'Pause when the computer sleeps',
  pauseOnSleepHint:
    'When the machine suspends, the timer pauses — sleep does not count. Off, the clock runs straight through.',
  resumeAfterSleepLabel: 'Resume after waking',
  resumeAfterSleepHint:
    'Once the machine is back, the timer carries on with the same task. Where sleep locks the screen, it waits for the unlock.',
  languageLabel: 'Language',
  languageHint: 'Interface, reports and the menu.',
  langSystem: 'System',
  dbPath: 'SQLite database:',

  exportWord: 'Export',
  exportTitle: 'Statistics export',
  exportDesc: 'JSON for your own scripts and sheets, PDF for a ready-made report.',
  period: 'Period',
  days7: '7 days',
  days30: '30 days',
  allTime: 'All time',
  customPeriod: 'Custom…',
  fromAria: 'Period start',
  toAria: 'Period end',
  tasksLabel: 'Tasks',
  selectAll: 'Select all',
  deselectAll: 'Deselect all',
  noRecords: 'No records in the selected period.',
  format: 'Format',
  pdfReport: 'PDF report',
  contents: 'Contents',
  byDays: 'Day-by-day breakdown',
  byHours: 'Hour-of-day distribution',
  allRuns: 'Every run listed',
  saved: 'Saved',
  showInFolder: 'Show in folder',
  emptyPeriod: 'No data for the selected period.',
  runsCount: (n) => `${n} ${n === 1 ? 'run' : 'runs'}`,
  nothingSelected: 'Nothing selected',
  deleteTaskAria: (title) => `Delete this period's records: ${title}`,
  deleteConfirm: 'Delete?',
  exportFailed: 'Export failed — try again.',
  deleteFailed: 'Could not delete the records.',
  exporting: 'Exporting…',
  exportBtn: 'Export',

  sourceTracker: 'From the tracker',
  sourceManual: 'By hand',
  manualReportLabel: 'Report',
  manualNamePlaceholder: 'Report name',
  manualDefaultName: (date) => `Report of ${date}`,
  manualUnsaved: 'unsaved',
  manualSaved: 'saved',
  manualLibraryAria: 'Saved reports',
  manualNewReport: 'New report',
  manualNoReports: 'No saved reports yet.',
  manualDeleteReportAria: (name) => `Delete report: ${name}`,
  manualSaveFailed: 'Could not save the report.',
  manualEntriesLabel: 'Entries',
  manualEmpty: 'No entries yet. Fill in the form below — the report is built from these lines.',
  manualNewEntry: 'New entry',
  manualEditEntry: 'Edit entry',
  manualTitlePlaceholder: 'e.g. call with the team',
  manualTitleError: 'Enter a task name.',
  manualHoursError: (min, max) => `Enter ${min} to ${max} hours.`,
  manualHint:
    'The task, the date and the hours are required. The description and the start time are optional: with a time the entry takes its place in the day and in the hour chart, without one there are simply the hours, and an empty chart is left out of the report. The date, colour and icon carry over to the next entry.',
  manualDateAria: 'Entry date',
  manualStartAria: 'Start time, optional',
  manualHoursAria: 'How many hours',
  manualFrom: 'from',
  manualDescPlaceholder: 'What was actually done — printed in the list of runs',
  manualDescAria: 'Entry description, optional',
  manualIconAria: 'Entry icon',
  manualColorAria: 'Entry colour',
  manualAdd: 'Add',
  manualEditAria: (title) => `Edit entry: ${title}`,
  manualDeleteAria: (title) => `Delete entry: ${title}`,
  manualCount: (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`,
  manualNothing: 'No entries',

  todayEmptyText: 'Nothing logged yet today.',
  yesterdayEmptyText: 'No records yesterday.',
  vsYesterday: 'vs yesterday',
  byLimitKpi: 'to the limit',
  streakDays: 'days in a row',
  longestKpi: 'longest run',
  runsKpi: 'runs',
  restRow: (n) => `Everything else (${n})`,
  hoursAria: (spoken) => `By hour of day: ${spoken}`,
  hoursEmpty: 'empty',

  unitH: 'h',
  unitMin: 'min',
  lessThanMin: '<1 min',
  zeroMin: '0 min',

  notes: {
    viewTracker: 'Tracker',
    viewNotes: 'Notes',
    viewSwitchAria: 'Section',
    sectionAria: 'Notes',
    listAria: 'Notes list',
    search: 'Search notes',
    newNote: 'New note',
    untitled: 'Untitled',
    titlePlaceholder: 'Title',
    bodyPlaceholder: 'Write… Markdown works: # heading, **bold**, - list, [ ] checklist',
    empty: 'No notes yet',
    emptyHint: 'Create the first one here — or straight from a task.',
    noMatch: 'Nothing found',
    noneSelected: 'Pick a note on the left or create a new one.',
    deleteNote: 'Delete note',
    deleteConfirm: 'Really delete?',
    edited: (when) => `Edited ${when}`,
    tasks: 'Tasks',
    linkTask: 'Attach to a task',
    taskSearch: 'Find a task',
    noTasks: 'No matching tasks',
    unlinkAria: (title) => `Detach “${title}”`,
    openAria: (title) => `Open note “${title}”`,
    taskNotes: 'Task notes',
    taskNotesAria: (title, count) =>
      count === 0
        ? `Notes for “${title}”`
        : `Notes for “${title}”: ${count} ${count === 1 ? 'note' : 'notes'}`,
    taskNotesNone: 'Nothing is attached to this task yet.',
    attachExisting: 'Attach an existing one',
    noteSearch: 'Find a note',
    noOtherNotes: 'No other notes',
    imageFailed: 'Could not insert the image',
    imageUnsupported: 'PNG, JPEG, GIF, WebP and AVIF up to 25 MB are supported.',
    backToTimer: 'Back to the timer',
    toolbarAria: 'Formatting',
    paragraph: 'Normal text',
    heading: (level) => `Heading ${level}`,
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strike: 'Strikethrough',
    code: 'Inline code',
    textColor: 'Text colour',
    highlight: 'Highlight',
    noColor: 'No colour',
    colors: {
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      teal: 'Teal',
      blue: 'Blue',
      purple: 'Purple',
      pink: 'Pink',
      gray: 'Grey'
    },
    bulletList: 'Bulleted list',
    orderedList: 'Numbered list',
    taskList: 'Checklist',
    quote: 'Quote',
    codeBlock: 'Code block',
    rule: 'Divider',
    link: 'Link',
    linkPlaceholder: 'https://…',
    linkApply: 'Apply',
    linkRemove: 'Remove link',
    image: 'Insert image',
    undo: 'Undo',
    redo: 'Redo'
  }
}

const DICTS: Record<Lang, Dict> = { ru: RU, en: EN }

export function resolveLang(setting: AppLanguage): Lang {
  if (setting === 'ru' || setting === 'en') return setting
  return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en'
}

/**
 * Module-level current language. The store provider stamps it on every render
 * (before any consumer renders), so plain helpers like the time formatters can
 * read it without threading a parameter through every call.
 */
let current: Lang = resolveLang('system')

export function setCurrentLang(lang: Lang): void {
  current = lang
}

export function currentLang(): Lang {
  return current
}

/** The active dictionary. Components re-render on settings changes (they all
 *  subscribe to the store), so reading it during render stays fresh. */
export function t(): Dict {
  return DICTS[current]
}
