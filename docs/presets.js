/**
 * SDI · Studio Forge — Core Data, Presets & Monetization Engine
 * Generates full C# WPF (.NET 10 / .NET 8) Visual Studio projects as downloadable ZIPs
 * + ГОСТ 7.32-2017 Explanatory Note reports + Interactive Live Simulator.
 */

window.SDI_PRESETS = {
  rpg: {
    id: "rpg",
    badge: "Хит сдачи РПМ / СДИ",
    title: "Редактор и магазин персонажей",
    subtitle: "Управление отрядом героев, прокачка характеристик и покупка новых бойцов",
    entitySingular: "Персонаж",
    entityPlural: "Персонажи",
    nav1: "1.1 Персонажи",
    nav2: "1.2 Магазин",
    nav3: "Конструктор",
    currencySymbol: "◊",
    currencyName: "кристаллов",
    defaultBalance: 6500,
    statLabels: ["Здоровье (HP)", "Атака (ATK)", "Защита (DEF)", "Скорость (SPD)"],
    categories: ["Страж", "Маг", "Убийца", "Берсерк", "Целитель", "Танк", "Огнестрел", "Некромант"],
    items: [
      { id: "c1", name: "Айронхарт", role: "Страж", level: 42, s1: 3200, s2: 540, s3: 780, s4: 120, price: 1800, owned: true, color: "#FFB347", desc: "Несокрушимый авангард цитадели. Принимает основной удар и защищает союзников щитом бастиона." },
      { id: "c2", name: "Лунара", role: "Маг", level: 38, s1: 2100, s2: 910, s3: 320, s4: 240, price: 2100, owned: true, color: "#7C6CFF", desc: "Верховная заклинательница звёздного пламени с сокрушительным уроном по площади." },
      { id: "c3", name: "Тенебра", role: "Убийца", level: 45, s1: 1850, s2: 1120, s3: 260, s4: 310, price: 2650, owned: true, color: "#4CD964", desc: "Мастер молниеносных критических атак из тени и мгновенного устранения целей." },
      { id: "c4", name: "Вулканус", role: "Берсерк", level: 40, s1: 2750, s2: 830, s3: 510, s4: 180, price: 1950, owned: true, color: "#FFD24C", desc: "Яростный воин пламени: чем дольше длится бой, тем сильнее его натиск." },
      { id: "c5", name: "Селестия", role: "Целитель", level: 35, s1: 2450, s2: 480, s3: 460, s4: 225, price: 1200, owned: false, color: "#7C6CFF", desc: "Хранительница света, восстанавливающая здоровье отряда и снимающая негативные эффекты." },
      { id: "c6", name: "Кратос", role: "Танк", level: 50, s1: 4100, s2: 790, s3: 960, s4: 135, price: 2400, owned: false, color: "#FF6B6B", desc: "Легендарный титан арены с максимальным запасом брони и контрударом." },
      { id: "c7", name: "Игнис", role: "Огнестрел", level: 33, s1: 1950, s2: 890, s3: 290, s4: 275, price: 980, owned: false, color: "#4CD964", desc: "Стрелок дальнего радиуса с пиротехническими боеприпасами и высокой мобильностью." },
      { id: "c8", name: "Ноктюрн", role: "Некромант", level: 47, s1: 2600, s2: 1060, s3: 430, s4: 215, price: 3150, owned: false, color: "#FFD24C", desc: "Повелитель эфира, похищающий жизненную силу врагов и призывающий стражей." }
    ]
  },
  auto: {
    id: "auto",
    badge: "Популярный вариант №2",
    title: "Автосалон и учёт автопарка",
    subtitle: "Каталог автомобилей в гараже, технические характеристики и закупка дилера",
    entitySingular: "Автомобиль",
    entityPlural: "Автомобили",
    nav1: "1.1 Автопарк",
    nav2: "1.2 Дилер",
    nav3: "Добавить авто",
    currencySymbol: "₽",
    currencyName: "тыс. руб.",
    defaultBalance: 9500,
    statLabels: ["Мощность (л.с.)", "Макс. км/ч", "Запас хода", "Комфорт"],
    categories: ["Седан", "Кроссовер", "Спорткар", "Электрокар", "Внедорожник"],
    items: [
      { id: "a1", name: "Porsche Taycan", role: "Электрокар", level: 24, s1: 680, s2: 260, s3: 480, s4: 95, price: 4200, owned: true, color: "#7C6CFF", desc: "Полноприводный спортивный электрокар с мгновенным ускорением и адаптивной пневмоподвеской." },
      { id: "a2", name: "BMW M5 Competition", role: "Спорткар", level: 23, s1: 625, s2: 305, s3: 550, s4: 90, price: 3900, owned: true, color: "#FFB347", desc: "Бизнес-седан с битурбированным двигателем V8 и системой полного привода M xDrive." },
      { id: "a3", name: "Toyota Land Cruiser", role: "Внедорожник", level: 22, s1: 415, s2: 210, s3: 780, s4: 92, price: 3400, owned: true, color: "#4CD964", desc: "Рамный флагманский внедорожник повышенной проходимости для любых климатических условий." },
      { id: "a4", name: "Zeekr 001 FR", role: "Электрокар", level: 25, s1: 1265, s2: 280, s3: 550, s4: 94, price: 2950, owned: false, color: "#FFD24C", desc: "Четырёхмоторный электрический шутинг-брейк с векторным распределением тяги." },
      { id: "a5", name: "Audi RS6 Avant", role: "Спорткар", level: 24, s1: 630, s2: 285, s3: 590, s4: 93, price: 3600, owned: false, color: "#FF6B6B", desc: "Культовый спортивный универсал Quattro с керамическими тормозами." }
    ]
  },
  warehouse: {
    id: "warehouse",
    badge: "Курсовая / Практика УП",
    title: "Склад электроники и закупки",
    subtitle: "Учёт складских позиций техники, контроль партий и витрина оптовых поставок",
    entitySingular: "Товар",
    entityPlural: "Товары",
    nav1: "1.1 На складе",
    nav2: "1.2 Поставки",
    nav3: "Карточка SKU",
    currencySymbol: "₽",
    currencyName: "бюджета",
    defaultBalance: 180000,
    statLabels: ["Остаток (шт.)", "Рейтинг SKU", "Гарантия (мес.)", "Маржа (%)"],
    categories: ["Ноутбуки", "Видеокарты", "Смартфоны", "Серверы", "Периферия"],
    items: [
      { id: "w1", name: "GeForce RTX 5080", role: "Видеокарты", level: 16, s1: 24, s2: 99, s3: 36, s4: 28, price: 98000, owned: true, color: "#4CD964", desc: "Флагманский графический ускоритель для ИИ-вычислений, рендеринга и 4K гейминга." },
      { id: "w2", name: "MacBook Pro M4", role: "Ноутбуки", level: 14, s1: 15, s2: 97, s3: 24, s4: 22, price: 145000, owned: true, color: "#7C6CFF", desc: "Профессиональная мобильная рабочая станция с дисплеем Liquid Retina XDR." },
      { id: "w3", name: "Ryzen 9 9950X Box", role: "Серверы", level: 16, s1: 42, s2: 96, s3: 36, s4: 31, price: 54000, owned: false, color: "#FFB347", desc: "16-ядерный процессор для высоконагруженных сборок и виртуализации." },
      { id: "w4", name: "ASUS ROG OLED 32\"", role: "Периферия", level: 24, s1: 18, s2: 95, s3: 36, s4: 26, price: 72000, owned: false, color: "#FFD24C", desc: "Игровой и дизайнерский монитор 240 Гц с идеальной цветопередачей DCI-P3." }
    ]
  },
  library: {
    id: "library",
    badge: "Классическая лаба ВУЗ/СПО",
    title: "Цифровая библиотека и каталог",
    subtitle: "Реестр книжного фонда, читательская ценность и комплектование новых изданий",
    entitySingular: "Книга",
    entityPlural: "Книги",
    nav1: "1.1 Книжный фонд",
    nav2: "1.2 Закупка книг",
    nav3: "Новое издание",
    currencySymbol: "₽",
    currencyName: "фонда",
    defaultBalance: 12500,
    statLabels: ["Страниц", "Индекс цитир.", "Экземпляров", "Рейтинг (x10)"],
    categories: ["Программирование", "Архитектура ПО", "Алгоритмы", "Базы данных", "Дизайн UI"],
    items: [
      { id: "b1", name: "Чистая архитектура", role: "Архитектура ПО", level: 5, s1: 352, s2: 940, s3: 18, s4: 98, price: 1400, owned: true, color: "#FFB347", desc: "Роберт Мартин. Принципы SOLID, границы компонентов и проектирование поддерживаемых систем." },
      { id: "b2", name: "Грокаем алгоритмы", role: "Алгоритмы", level: 3, s1: 288, s2: 870, s3: 25, s4: 96, price: 1150, owned: true, color: "#4CD964", desc: "Иллюстрированное руководство по структурам данных, графам и динамическому программированию." },
      { id: "b3", name: "CLR via C#", role: "Программирование", level: 9, s1: 896, s2: 990, s3: 12, s4: 99, price: 2400, owned: false, color: "#7C6CFF", desc: "Джеффри Рихтер. Глубокое устройство платформы .NET, сборщика мусора и многопоточности." },
      { id: "b4", name: "Интерфейс: Основы SDI/MDI", role: "Дизайн UI", level: 4, s1: 416, s2: 680, s3: 9, s4: 91, price: 1650, owned: false, color: "#FFD24C", desc: "Проектирование систем диалогового интерфейса, эргономика экранов и визуальных палитр." }
    ]
  },
  clinic: {
    id: "clinic",
    badge: "Индивидуальный вариант",
    title: "Медцентр: Врачи и оборудование",
    subtitle: "Штат специалистов клиники, показатели приёма и закупка медоборудования",
    entitySingular: "Специалист / Кабинет",
    entityPlural: "Отделения",
    nav1: "1.1 Штат и кабинеты",
    nav2: "1.2 Оснащение",
    nav3: "Редактор базы",
    currencySymbol: "₽",
    currencyName: "тыс. руб.",
    defaultBalance: 8500,
    statLabels: ["Приёмов/мес", "Квалификация", "Оснащённость", "Индекс доверия"],
    categories: ["Кардиология", "Хирургия", "Диагностика МРТ", "Стоматология", "Терапия"],
    items: [
      { id: "m1", name: "Кабинет МРТ Siemens", role: "Диагностика МРТ", level: 15, s1: 420, s2: 98, s3: 96, s4: 99, price: 3200, owned: true, color: "#7C6CFF", desc: "Высокопольная магнитно-резонансная томография 3 Тесла с цифровой расшифровкой снимков." },
      { id: "m2", name: "Кардио-блок Премиум", role: "Кардиология", level: 12, s1: 580, s2: 95, s3: 91, s4: 97, price: 2100, owned: true, color: "#4CD964", desc: "Суточный мониторинг ЭКГ, УЗИ сердца экспертного класса и приём ведущих кардиологов." },
      { id: "m3", name: "Цифровая стоматология 3D", role: "Стоматология", level: 14, s1: 390, s2: 96, s3: 98, s4: 98, price: 2800, owned: false, color: "#FFB347", desc: "Интраоральное 3D-сканирование и микроскопная эндодонтия последнего поколения." }
    ]
  }
};

window.SDI_THEMES = {
  obsidian: {
    name: "Obsidian Gold (Тёмная RPG)",
    bgApp: "#12121A",
    panel: "#1E1E2E",
    panelHover: "#2A2A3C",
    accent: "#FFB347",
    accent2: "#7C6CFF",
    card: "#26263A",
    cardBorder: "#3A3A52",
    text: "#EDEDF2",
    textMuted: "#9A9AB0",
    good: "#4CD964",
    gold: "#FFD24C",
    danger: "#FF6B6B"
  },
  cyber: {
    name: "Cyber Neon (Кибер-синяя)",
    bgApp: "#090D16",
    panel: "#101726",
    panelHover: "#1B263B",
    accent: "#38BDF8",
    accent2: "#818CF8",
    card: "#131C2E",
    cardBorder: "#263B5E",
    text: "#EAF2FF",
    textMuted: "#8CA2C4",
    good: "#34D399",
    gold: "#FBBF24",
    danger: "#F87171"
  },
  emerald: {
    name: "Emerald Matrix (Изумрудная)",
    bgApp: "#0B1410",
    panel: "#12211B",
    panelHover: "#1A3027",
    accent: "#10B981",
    accent2: "#34D399",
    card: "#152820",
    cardBorder: "#264739",
    text: "#ECFDF5",
    textMuted: "#86EFAC",
    good: "#4ADE80",
    gold: "#FDE047",
    danger: "#FB7185"
  },
  daylight: {
    name: "Daylight Academic (Светлая ГОСТ)",
    bgApp: "#F4F6FB",
    panel: "#FFFFFF",
    panelHover: "#E8ECF6",
    accent: "#4F46E5",
    accent2: "#7C3AED",
    card: "#FFFFFF",
    cardBorder: "#D5DCEB",
    text: "#181B28",
    textMuted: "#5B637A",
    good: "#16A34A",
    gold: "#D97706",
    danger: "#DC2626"
  }
};

window.SELLER_CONFIG = {
  brandName: "WPF & Курсовые за 15 минут · Studio Zanime08",
  telegramHandle: "@Zanime08",
  githubRepoUrl: "https://github.com/Zanime08/Sdi",
  prices: {
    readyZip: 790,
    customVariant: 1490,
    turnkeyWithReport: 2490
  }
};
