/**
 * Zero-dependency ZIP writer and client-side WPF learning-project exporter.
 * The generated report is an editable study draft, not a standards-compliance guarantee.
 */

(function () {
  // Precompute CRC32 table
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    crcTable[n] = c >>> 0;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  class ZipBuilder {
    constructor() {
      this.files = [];
      this.encoder = new TextEncoder();
    }

    addTextFile(path, content, addBom = false) {
      const textBytes = this.encoder.encode(content);
      if (addBom) {
        const withBom = new Uint8Array(textBytes.length + 3);
        withBom.set([0xef, 0xbb, 0xbf], 0);
        withBom.set(textBytes, 3);
        this.addBinaryFile(path, withBom);
      } else {
        this.addBinaryFile(path, textBytes);
      }
    }

    addBinaryFile(path, uint8Data) {
      const nameBytes = this.encoder.encode(path.replace(/\\/g, "/"));
      this.files.push({
        nameBytes,
        data: uint8Data,
        crc: crc32(uint8Data)
      });
    }

    generateBlob() {
      const localChunks = [];
      const centralChunks = [];
      let offset = 0;

      for (const file of this.files) {
        const nameLen = file.nameBytes.length;
        const dataLen = file.data.length;

        // Local file header (30 bytes + name)
        const localHeader = new Uint8Array(30 + nameLen);
        const lv = new DataView(localHeader.buffer);
        lv.setUint32(0, 0x04034b50, true); // signature
        lv.setUint16(4, 20, true);         // version needed
        lv.setUint16(6, 0x0800, true);     // UTF-8 flag (bit 11)
        lv.setUint16(8, 0, true);          // method: 0 (store)
        lv.setUint16(10, 0x4800, true);    // mod time
        lv.setUint16(12, 0x5988, true);    // mod date
        lv.setUint32(14, file.crc, true);  // crc32
        lv.setUint32(18, dataLen, true);   // compressed size
        lv.setUint32(22, dataLen, true);   // uncompressed size
        lv.setUint16(26, nameLen, true);   // file name length
        lv.setUint16(28, 0, true);         // extra field length
        localHeader.set(file.nameBytes, 30);

        localChunks.push(localHeader, file.data);

        // Central directory header (46 bytes + name)
        const centralHeader = new Uint8Array(46 + nameLen);
        const cv = new DataView(centralHeader.buffer);
        cv.setUint32(0, 0x02014b50, true);
        cv.setUint16(4, 20, true);
        cv.setUint16(6, 20, true);
        cv.setUint16(8, 0x0800, true);     // UTF-8 flag
        cv.setUint16(10, 0, true);         // store
        cv.setUint16(12, 0x4800, true);
        cv.setUint16(14, 0x5988, true);
        cv.setUint32(16, file.crc, true);
        cv.setUint32(20, dataLen, true);
        cv.setUint32(24, dataLen, true);
        cv.setUint16(28, nameLen, true);
        cv.setUint16(30, 0, true);
        cv.setUint16(32, 0, true);
        cv.setUint16(34, 0, true);
        cv.setUint16(36, 0, true);
        cv.setUint32(38, 0, true);
        cv.setUint32(42, offset, true);
        centralHeader.set(file.nameBytes, 46);

        centralChunks.push(centralHeader);
        offset += localHeader.length + dataLen;
      }

      const centralSize = centralChunks.reduce((acc, c) => acc + c.length, 0);
      const eocd = new Uint8Array(22);
      const ev = new DataView(eocd.buffer);
      ev.setUint32(0, 0x06054b50, true);
      ev.setUint16(4, 0, true);
      ev.setUint16(6, 0, true);
      ev.setUint16(8, this.files.length, true);
      ev.setUint16(10, this.files.length, true);
      ev.setUint32(12, centralSize, true);
      ev.setUint32(16, offset, true);
      ev.setUint16(20, 0, true);

      return new Blob([...localChunks, ...centralChunks, eocd], { type: "application/zip" });
    }
  }

  function escapeXml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeCs(str) {
    return String(str ?? "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\r/g, "\\r")
      .replace(/\n/g, "\\n")
      .replace(/\t/g, "\\t")
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, "0")}`);
  }

  function normalizeBuildConfig(input) {
    if (!input || typeof input !== "object") throw new Error("Не удалось прочитать настройки проекта.");
    const cleanText = (value, fallback, max) => {
      const text = String(value ?? fallback).replace(/[\u0000-\u001f\u007f]/g, " ").trim();
      if (!text || text.length > max) throw new Error(`Текст должен содержать от 1 до ${max} символов.`);
      return text;
    };
    const cleanOptionalText = (value, max) => {
      const text = String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
      if (text.length > max) throw new Error(`Описание не должно превышать ${max} символов.`);
      return text;
    };
    const projectName = String(input.projectName ?? "SdiStudioApp").trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(projectName)) {
      throw new Error("Имя проекта: латинская буква или _, затем до 63 букв, цифр и _.");
    }
    if (!Object.prototype.hasOwnProperty.call(window.SDI_PRESETS, input.preset?.id)) {
      throw new Error("Выберите один из доступных учебных сценариев.");
    }
    const preset = window.SDI_PRESETS[input.preset.id];
    const themeKey = Object.keys(window.SDI_THEMES).find((key) => window.SDI_THEMES[key] === input.theme);
    if (!themeKey) throw new Error("Выберите одну из доступных цветовых тем.");
    const targetFramework = String(input.targetFramework ?? "net10.0-windows");
    if (!["net8.0-windows", "net10.0-windows"].includes(targetFramework)) {
      throw new Error("Выберите поддерживаемую версию .NET.");
    }
    if (!Array.isArray(input.items) || input.items.length > 100) {
      throw new Error("В одном проекте допускается не более 100 карточек.");
    }
    const numeric = (value, field) => {
      const number = Number(value);
      if (!Number.isSafeInteger(number) || number < 0 || number > 1000000) {
        throw new Error(`Поле «${field}» должно быть целым числом от 0 до 1 000 000.`);
      }
      return number;
    };
    const items = input.items.map((item) => {
      if (!item || typeof item !== "object") throw new Error("Некорректная карточка.");
      const color = String(item.color ?? "#FFB347");
      if (!/^#[\da-f]{6}$/i.test(color)) throw new Error("Цвет карточки задан неверно.");
      return {
        id: cleanText(item.id, "item", 80),
        name: cleanText(item.name, "Запись", 80),
        role: cleanText(item.role, "Категория", 80),
        desc: cleanOptionalText(item.desc, 600),
        level: numeric(item.level, "уровень"),
        s1: numeric(item.s1, "характеристика"),
        s2: numeric(item.s2, "характеристика"),
        s3: numeric(item.s3, "характеристика"),
        s4: numeric(item.s4, "характеристика"),
        price: numeric(item.price, "цена"),
        owned: Boolean(item.owned),
        color
      };
    });
    return {
      projectName,
      studentName: cleanText(input.studentName, "Студент", 100),
      groupName: cleanText(input.groupName, "Группа", 60),
      universityName: cleanText(input.universityName, "Университет / колледж", 140),
      preset,
      theme: window.SDI_THEMES[themeKey],
      targetFramework,
      items
    };
  }

  // Generate a clean PNG icon directly on an offscreen canvas so every exported ZIP has real PNG assets!
  async function renderIconPngBytes(kind, accentHex) {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");

    // Badge
    ctx.fillStyle = "rgba(38, 38, 58, 0.92)";
    ctx.strokeStyle = accentHex || "#FFB347";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(16, 16, 208, 208, 50);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#EDEDF2";
    if (kind === "list") {
      ctx.beginPath();
      ctx.arc(98, 82, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(98, 175, 52, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(154, 92, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(154, 175, 42, Math.PI, 0);
      ctx.fill();
    } else if (kind === "shop") {
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(120, 84, 32, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = "#EDEDF2";
      ctx.beginPath();
      ctx.roundRect(56, 86, 128, 104, 22);
      ctx.fill();
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.moveTo(120, 110);
      ctx.lineTo(148, 140);
      ctx.lineTo(120, 170);
      ctx.lineTo(92, 140);
      ctx.closePath();
      ctx.fill();
    } else {
      for (const [y, x] of [[80, 96], [120, 148], [160, 104]]) {
        ctx.fillStyle = "#EDEDF2";
        ctx.beginPath();
        ctx.roundRect(56, y - 6, 128, 12, 6);
        ctx.fill();
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    const buf = await blob.arrayBuffer();
    return new Uint8Array(buf);
  }

  function buildGostReportHtml(input) {
    const config = normalizeBuildConfig(input);
    const {
      studentName,
      groupName,
      universityName,
      preset,
      theme,
      targetFramework,
      items
    } = config;

    const owned = items.filter((i) => i.owned);
    const shop = items.filter((i) => !i.owned);
    const year = new Date().getFullYear();

    return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Учебный черновик отчёта — ${escapeXml(preset.title)}</title>
<style>
  @page { size: A4; margin: 20mm 15mm 20mm 30mm; }
  body { font-family: "Times New Roman", Times, serif; font-size: 14pt; line-height: 1.5; color: #000; max-width: 210mm; margin: 0 auto; padding: 20px; background: #fff; }
  .title-page { text-align: center; page-break-after: always; min-height: 250mm; display: flex; flex-direction: column; justify-content: space-between; }
  h1 { font-size: 16pt; font-weight: bold; text-transform: uppercase; margin: 24pt 0 12pt; }
  h2 { font-size: 14pt; font-weight: bold; margin: 18pt 0 8pt; }
  p { text-indent: 1.25cm; margin: 0 0 8pt; text-align: justify; }
  table { width: 100%; border-collapse: collapse; margin: 12pt 0; font-size: 12pt; }
  th, td { border: 1px solid #000; padding: 6px 8px; text-align: left; }
  th { background: #f0f0f0; font-weight: bold; }
  pre { font-family: Consolas, "Courier New", monospace; font-size: 10.5pt; line-height: 1.3; border: 1px solid #ccc; padding: 10px; background: #fafafa; white-space: pre-wrap; }
  .no-indent { text-indent: 0; }
  @media print { body { padding: 0; } .print-bar { display: none; } }
  .print-bar { background: #1e1e2e; color: #fff; padding: 12px 20px; border-radius: 10px; margin-bottom: 24px; font-family: system-ui, sans-serif; font-size: 14px; display: flex; justify-content: space-between; align-items: center; }
  .print-bar button { background: #ffb347; color: #12121a; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer; }
</style>
</head>
<body>
  <div class="print-bar">
    <span>Учебный черновик. Для печати выберите команду браузера «Печать» или нажмите Ctrl+P; проверьте требования курса.</span>
  </div>
  <p class="no-indent" style="border:1px solid #9a6b00;padding:10px;background:#fff8dc;font-family:Arial,sans-serif;font-size:11pt;">
    Это автоматически созданный учебный черновик, а не удостоверение соответствия ГОСТ или правилам конкретного курса. Проверьте методичку, перепишите описание под фактически выполненную работу и добавьте собственные тесты и выводы.
  </p>

  <div class="title-page">
    <div>
      <div style="font-weight:bold; text-transform:uppercase;">${escapeXml(universityName || "Укажите учебную организацию при необходимости")}</div>
      <div style="margin-top:8pt;">Курс / дисциплина: укажите по требованиям вашей программы</div>
    </div>

    <div>
      <div style="font-size:16pt; font-weight:bold; letter-spacing:1px;">ОТЧЁТ ПО ПРАКТИЧЕСКОЙ РАБОТЕ</div>
      <div style="margin-top:10pt;">по дисциплине «Системы диалогового интерфейса / Разработка программных модулей»</div>
      <div style="margin-top:14pt; font-size:15pt; font-weight:bold;">Тема: «Разработка SDI-приложения "${escapeXml(preset.title)}" на платформе C# / WPF»</div>
    </div>

    <div style="text-align:right; align-self:flex-end; width:65%;">
      <div>Выполнил(а): студент гр. <b>${escapeXml(groupName || "ИСиП-31")}</b></div>
      <div><b>${escapeXml(studentName || "Иванов И.И.")}</b></div>
      <div style="margin-top:12pt;">Проверил: преподаватель кафедры</div>
      <div>________________________</div>
    </div>

    <div>${year} г.</div>
  </div>

  <h1>1. Цель и требования к собственной реализации</h1>
  <p>Этот раздел — стартовая заметка для самостоятельной работы, а не подтверждение выполнения требований. Уточните цель, целевую платформу (<b>${escapeXml(targetFramework)}</b>) и условия запуска в собственной формулировке.</p>
  <p>Выбранный пример предметной области — <b>«${escapeXml(preset.title)}»</b> (${escapeXml(preset.subtitle)}). Проверьте, какие функции и ограничения действительно реализованы в экспортированном коде, и сопоставьте их с заданием курса.</p>

  <h1>2. Карта файлов для изучения</h1>
  <p>Ниже приведены примеры файлов экспортируемой заготовки. Откройте их, проверьте обязанности каждого модуля и исправьте таблицу, если фактическая структура отличается:</p>
  <table>
    <thead>
      <tr><th>Модуль / Файл</th><th>Назначение в архитектуре проекта</th></tr>
    </thead>
    <tbody>
      <tr><td><code>App.xaml</code></td><td>Точка входа приложения и глобальное подключение словаря палитры <code>Palette.xaml</code></td></tr>
      <tr><td><code>Palette.xaml</code></td><td>Вынесенная цветовая схема (${escapeXml(theme.name)}): базовые цвета <code>Color</code> и кисти <code>SolidColorBrush</code></td></tr>
      <tr><td><code>MainWindowResources.xaml</code></td><td>Вынесенные стили кнопок-логотипов левой панели команд и интерактивных триггеров</td></tr>
      <tr><td><code>MainWindow.xaml / .cs</code></td><td>Главное окно SDI (1920×1080): панель навигации, счётчик баланса и контейнер <code>FrameArea</code></td></tr>
      <tr><td><code>ItemsListPage.xaml / .cs</code></td><td>Раздел «${escapeXml(preset.nav1)}»: карточки объектов, поиск, фильтрация и характеристики</td></tr>
      <tr><td><code>ShopPage.xaml / .cs</code></td><td>Раздел «${escapeXml(preset.nav2)}»: витрина приобретения новых позиций с контролем баланса</td></tr>
      <tr><td><code>SettingsPage.xaml / .cs</code></td><td>Параметры интерфейса, переключение темы палитры и выгрузка отчёта в формат CSV</td></tr>
    </tbody>
  </table>

  <h1>3. Демонстрационные данные</h1>
  <p>Эти значения входят в выбранный шаблон (${owned.length} записей в основном списке и ${shop.length} в витрине). Опишите тесты, которые вы действительно выполнили, вместо того чтобы считать наличие демоданных доказательством тестирования:</p>
  <table>
    <thead>
      <tr>
        <th>Наименование</th>
        <th>Категория</th>
        <th>Ур./Индекс</th>
        <th>${escapeXml(preset.statLabels[0])}</th>
        <th>${escapeXml(preset.statLabels[1])}</th>
        <th>Статус</th>
        <th>Стоимость</th>
      </tr>
    </thead>
    <tbody>
      ${items.map((it) => `<tr>
        <td>${escapeXml(it.name)}</td>
        <td>${escapeXml(it.role)}</td>
        <td>${it.level}</td>
        <td>${it.s1}</td>
        <td>${it.s2}</td>
        <td>${it.owned ? "В коллекции" : "В магазине"}</td>
        <td>${it.price} ${escapeXml(preset.currencySymbol)}</td>
      </tr>`).join("")}
    </tbody>
  </table>

  <h1>4. Ключевые фрагменты программного кода</h1>
  <h2>4.1 Словарь цветовой палитры (Palette.xaml)</h2>
  <pre>${escapeXml(`<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Color x:Key="ColorBgApp">${theme.bgApp}</Color>
    <Color x:Key="ColorPanel">${theme.panel}</Color>
    <Color x:Key="ColorAccent">${theme.accent}</Color>
    <Color x:Key="ColorCard">${theme.card}</Color>
    <Color x:Key="ColorText">${theme.text}</Color>
    <SolidColorBrush x:Key="BrushBgApp" Color="{StaticResource ColorBgApp}"/>
    <SolidColorBrush x:Key="BrushPanel" Color="{StaticResource ColorPanel}"/>
    <SolidColorBrush x:Key="BrushAccent" Color="{StaticResource ColorAccent}"/>
</ResourceDictionary>`)}</pre>

  <h1>5. Ваши результаты и оставшиеся вопросы</h1>
  <p>Опишите собственные изменения: какие файлы вы изучили/изменили, какие проверки запустили, что получилось и что осталось ограничением. Удалите утверждения, которые вы не можете подтвердить выполненным кодом и тестами. Сверьте формат и правила оформления с преподавателем.</p>
</body>
</html>`;
  }

  async function generateWpfProjectZip(input) {
    const config = normalizeBuildConfig(input);
    const {
      projectName = "SdiStudioApp",
      studentName = "Студент",
      groupName = "Учебная группа",
      preset,
      theme,
      targetFramework = "net10.0-windows",
      items
    } = config;

    const safeNs = (projectName || "SdiApp").replace(/[^A-Za-z0-9_]/g, "") || "SdiApp";
    const zip = new ZipBuilder();

    // 1. Solution & csproj
    zip.addTextFile(`${safeNs}/${safeNs}.slnx`, `<Solution>\n  <Project Path="${safeNs}.csproj" />\n</Solution>\n`);
    zip.addTextFile(`${safeNs}/.gitignore`, `bin/\nobj/\n.vs/\n*.user\n`);
    zip.addTextFile(
      `${safeNs}/${safeNs}.csproj`,
      `<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>${targetFramework}</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <UseWPF>true</UseWPF>
  </PropertyGroup>

  <ItemGroup>
    <Resource Include="Assets\\Image\\list.png" />
    <Resource Include="Assets\\Image\\shop.png" />
    <Resource Include="Assets\\Image\\settings.png" />
  </ItemGroup>

</Project>
`
    );

    zip.addTextFile(
      `${safeNs}/AssemblyInfo.cs`,
      `using System.Windows;\n\n[assembly: ThemeInfo(ResourceDictionaryLocation.None, ResourceDictionaryLocation.SourceAssembly)]\n`,
      true
    );

    // 2. App.xaml + App.xaml.cs
    zip.addTextFile(
      `${safeNs}/App.xaml`,
      `<Application x:Class="${safeNs}.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             StartupUri="MainWindow.xaml">
    <Application.Resources>
        <ResourceDictionary>
            <ResourceDictionary.MergedDictionaries>
                <ResourceDictionary Source="/Palette.xaml"/>
            </ResourceDictionary.MergedDictionaries>
        </ResourceDictionary>
    </Application.Resources>
</Application>
`,
      true
    );

    zip.addTextFile(
      `${safeNs}/App.xaml.cs`,
      `using System.Windows;\n\nnamespace ${safeNs}\n{\n    public partial class App : Application\n    {\n    }\n}\n`,
      true
    );

    // 3. Palette.xaml
    zip.addTextFile(
      `${safeNs}/Palette.xaml`,
      `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Color x:Key="ColorBgApp">${theme.bgApp}</Color>
    <Color x:Key="ColorPanel">${theme.panel}</Color>
    <Color x:Key="ColorPanelHover">${theme.panelHover}</Color>
    <Color x:Key="ColorAccent">${theme.accent}</Color>
    <Color x:Key="ColorAccent2">${theme.accent2}</Color>
    <Color x:Key="ColorCard">${theme.card}</Color>
    <Color x:Key="ColorCardBorder">${theme.cardBorder}</Color>
    <Color x:Key="ColorText">${theme.text}</Color>
    <Color x:Key="ColorTextMuted">${theme.textMuted}</Color>
    <Color x:Key="ColorGood">${theme.good}</Color>
    <Color x:Key="ColorGold">${theme.gold}</Color>
    <Color x:Key="ColorDanger">${theme.danger}</Color>

    <SolidColorBrush x:Key="BrushBgApp" Color="{StaticResource ColorBgApp}"/>
    <SolidColorBrush x:Key="BrushPanel" Color="{StaticResource ColorPanel}"/>
    <SolidColorBrush x:Key="BrushPanelHover" Color="{StaticResource ColorPanelHover}"/>
    <SolidColorBrush x:Key="BrushAccent" Color="{StaticResource ColorAccent}"/>
    <SolidColorBrush x:Key="BrushAccent2" Color="{StaticResource ColorAccent2}"/>
    <SolidColorBrush x:Key="BrushCard" Color="{StaticResource ColorCard}"/>
    <SolidColorBrush x:Key="BrushCardBorder" Color="{StaticResource ColorCardBorder}"/>
    <SolidColorBrush x:Key="BrushText" Color="{StaticResource ColorText}"/>
    <SolidColorBrush x:Key="BrushTextMuted" Color="{StaticResource ColorTextMuted}"/>
    <SolidColorBrush x:Key="BrushGood" Color="{StaticResource ColorGood}"/>
    <SolidColorBrush x:Key="BrushGold" Color="{StaticResource ColorGold}"/>
    <SolidColorBrush x:Key="BrushDanger" Color="{StaticResource ColorDanger}"/>
</ResourceDictionary>
`,
      true
    );

    // 4. MainWindowResources.xaml
    zip.addTextFile(
      `${safeNs}/MainWindowResources.xaml`,
      `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Style x:Key="ElMenu" TargetType="StackPanel">
        <Setter Property="Background" Value="Transparent"/>
        <Setter Property="Margin" Value="12,4"/>
        <Style.Triggers>
            <Trigger Property="IsMouseOver" Value="True">
                <Setter Property="Background" Value="{DynamicResource BrushPanelHover}"/>
            </Trigger>
        </Style.Triggers>
    </Style>

    <Style x:Key="ButtonMenu" TargetType="Button">
        <Setter Property="Cursor" Value="Hand"/>
        <Setter Property="Margin" Value="16,10,16,4"/>
        <Setter Property="Height" Value="86"/>
        <Setter Property="Background" Value="Transparent"/>
        <Setter Property="BorderThickness" Value="0"/>
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="Button">
                    <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <Style x:Key="SelectedButtonMenu" BasedOn="{StaticResource ElMenu}" TargetType="StackPanel">
        <Setter Property="Background" Value="{DynamicResource BrushPanelHover}"/>
    </Style>
</ResourceDictionary>
`,
      true
    );

    // 5. DataStore.cs
    const seedLines = items
      .map(
        (it) =>
          `            new EntityItem { Name = "${escapeCs(it.name)}", Category = "${escapeCs(it.role)}", Level = ${Number(it.level) || 1}, Stat1 = ${Number(it.s1) || 100}, Stat2 = ${Number(it.s2) || 100}, Stat3 = ${Number(it.s3) || 100}, Stat4 = ${Number(it.s4) || 100}, Price = ${Number(it.price) || 500}, IsOwned = ${it.owned ? "true" : "false"}, Description = "${escapeCs(it.desc || "")}" }`
      )
      .join(",\n");

    zip.addTextFile(
      `${safeNs}/DataStore.cs`,
      `using System;
using System.Collections.Generic;
using System.Linq;

namespace ${safeNs}
{
    public class EntityItem
    {
        public string Name { get; set; } = "";
        public string Category { get; set; } = "";
        public int Level { get; set; }
        public int Stat1 { get; set; }
        public int Stat2 { get; set; }
        public int Stat3 { get; set; }
        public int Stat4 { get; set; }
        public int Price { get; set; }
        public bool IsOwned { get; set; }
        public string Description { get; set; } = "";

        public string Initial => string.IsNullOrWhiteSpace(Name) ? "?" : Name.Trim()[0].ToString().ToUpperInvariant();
        public string Subtitle => $"{Category} · ур. {Level}";
        public string PriceFormatted => $"{Price:N0} ${escapeCs(preset.currencySymbol)}";
    }

    public static class DataStore
    {
        public static int Balance { get; set; } = ${Number(preset.defaultBalance) || 5000};
        public static event Action? Changed;

        public static List<EntityItem> Items { get; } = new()
        {
${seedLines}
        };

        public static bool TryBuy(EntityItem item, out string message)
        {
            if (item.IsOwned)
            {
                message = "Уже в коллекции.";
                return false;
            }
            if (Balance < item.Price)
            {
                message = $"Недостаточно средств! Нужно ещё {item.Price - Balance:N0} ${escapeCs(preset.currencySymbol)}.";
                return false;
            }
            Balance -= item.Price;
            item.IsOwned = true;
            Changed?.Invoke();
            message = $"Приобретено: {item.Name}!";
            return true;
        }
    }
}
`,
      true
    );

    // 6. MainWindow.xaml & .cs
    zip.addTextFile(
      `${safeNs}/MainWindow.xaml`,
      `<Window x:Class="${safeNs}.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="SDI · ${escapeXml(preset.title)}"
        Height="1080" Width="1920"
        WindowStartupLocation="CenterScreen"
        Background="{DynamicResource BrushBgApp}">
    <Window.Resources>
        <ResourceDictionary>
            <ResourceDictionary.MergedDictionaries>
                <ResourceDictionary Source="/MainWindowResources.xaml"/>
            </ResourceDictionary.MergedDictionaries>
        </ResourceDictionary>
    </Window.Resources>

    <Grid>
        <Grid.ColumnDefinitions>
            <ColumnDefinition Width="280"/>
            <ColumnDefinition Width="*"/>
        </Grid.ColumnDefinitions>

        <Grid Grid.Column="0" Background="{DynamicResource BrushPanel}">
            <Grid.RowDefinitions>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="*"/>
                <RowDefinition Height="*"/>
                <RowDefinition Height="*"/>
            </Grid.RowDefinitions>

            <StackPanel Grid.Row="0" Margin="20,24,20,12">
                <TextBlock Text="SDI СИСТЕМА" Foreground="{DynamicResource BrushAccent}" FontSize="15" FontWeight="Bold"/>
                <TextBlock Text="${escapeXml(preset.title)}" TextWrapping="Wrap" Foreground="{DynamicResource BrushText}" FontSize="22" FontWeight="Bold" Margin="0,4,0,0"/>
            </StackPanel>

            <Border Grid.Row="1" Margin="18,4,18,12" Padding="14,10" CornerRadius="12" Background="{DynamicResource BrushCard}" BorderBrush="{DynamicResource BrushCardBorder}" BorderThickness="1">
                <StackPanel>
                    <TextBlock Text="БАЛАНС" Foreground="{DynamicResource BrushTextMuted}" FontSize="11" FontWeight="Bold"/>
                    <TextBlock x:Name="TxtBalance" Foreground="{DynamicResource BrushGold}" FontSize="22" FontWeight="Bold"/>
                </StackPanel>
            </Border>

            <StackPanel Grid.Row="2" x:Name="StackList" VerticalAlignment="Center" Style="{StaticResource SelectedButtonMenu}">
                <Button Tag="ItemsListPage.xaml" Style="{StaticResource ButtonMenu}" Click="SwitchPage">
                    <Image Source="/Assets/Image/list.png" Width="72" Height="72"/>
                </Button>
                <TextBlock Text="${escapeXml(preset.nav1)}" HorizontalAlignment="Center" Margin="0,0,0,10" Foreground="{DynamicResource BrushText}" FontSize="14" FontWeight="SemiBold"/>
            </StackPanel>

            <StackPanel Grid.Row="3" x:Name="StackShop" VerticalAlignment="Center" Style="{StaticResource ElMenu}">
                <Button Tag="ShopPage.xaml" Style="{StaticResource ButtonMenu}" Click="SwitchPage">
                    <Image Source="/Assets/Image/shop.png" Width="72" Height="72"/>
                </Button>
                <TextBlock Text="${escapeXml(preset.nav2)}" HorizontalAlignment="Center" Margin="0,0,0,10" Foreground="{DynamicResource BrushText}" FontSize="14" FontWeight="SemiBold"/>
            </StackPanel>

            <StackPanel Grid.Row="4" x:Name="StackSettings" VerticalAlignment="Center" Style="{StaticResource ElMenu}">
                <Button Tag="SettingsPage.xaml" Style="{StaticResource ButtonMenu}" Click="SwitchPage">
                    <Image Source="/Assets/Image/settings.png" Width="72" Height="72"/>
                </Button>
                <TextBlock Text="Настройки" HorizontalAlignment="Center" Margin="0,0,0,10" Foreground="{DynamicResource BrushText}" FontSize="14" FontWeight="SemiBold"/>
            </StackPanel>
        </Grid>

        <Frame x:Name="FrameArea" Grid.Column="1" Background="{DynamicResource BrushBgApp}" NavigationUIVisibility="Hidden"/>
    </Grid>
</Window>
`,
      true
    );

    zip.addTextFile(
      `${safeNs}/MainWindow.xaml.cs`,
      `using System;
using System.Windows;
using System.Windows.Controls;

namespace ${safeNs}
{
    public partial class MainWindow : Window
    {
        private StackPanel _selected;

        public MainWindow()
        {
            InitializeComponent();
            _selected = StackList;
            DataStore.Changed += UpdateHeader;
            UpdateHeader();
            FrameArea.Navigate(new ItemsListPage());
        }

        private void UpdateHeader()
        {
            TxtBalance.Text = $"{DataStore.Balance:N0} ${escapeCs(preset.currencySymbol)}";
        }

        private void SwitchPage(object sender, RoutedEventArgs e)
        {
            if (sender is not Button btn) return;
            _selected.Style = (Style)FindResource("ElMenu");
            _selected = (StackPanel)btn.Parent;
            _selected.Style = (Style)FindResource("SelectedButtonMenu");

            var tag = btn.Tag as string;
            FrameArea.Navigate(tag switch
            {
                "ShopPage.xaml" => new ShopPage(),
                "SettingsPage.xaml" => new SettingsPage(),
                _ => new ItemsListPage()
            });
        }
    }
}
`,
      true
    );

    // 7. ItemsListPage
    zip.addTextFile(
      `${safeNs}/ItemsListPage.xaml`,
      `<Page x:Class="${safeNs}.ItemsListPage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
      Background="{DynamicResource BrushBgApp}">
    <Grid Margin="40">
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="*"/>
        </Grid.RowDefinitions>

        <StackPanel Grid.Row="0" Margin="8,0,8,16">
            <TextBlock Text="${escapeXml(preset.nav1)}" Foreground="{DynamicResource BrushText}" FontSize="38" FontWeight="Bold"/>
            <TextBlock Text="${escapeXml(preset.subtitle)}" Foreground="{DynamicResource BrushTextMuted}" FontSize="18" Margin="0,4,0,0"/>
        </StackPanel>

        <TextBox x:Name="TxtSearch" Grid.Row="1" Width="460" Height="38" HorizontalAlignment="Left" Margin="8,0,0,18" Padding="10,6" FontSize="15" Background="{DynamicResource BrushCard}" Foreground="{DynamicResource BrushText}" BorderBrush="{DynamicResource BrushCardBorder}" TextChanged="TxtSearch_TextChanged"/>

        <ScrollViewer Grid.Row="2" VerticalScrollBarVisibility="Auto">
            <ItemsControl x:Name="ListControl">
                <ItemsControl.ItemsPanel>
                    <ItemsPanelTemplate>
                        <WrapPanel Orientation="Horizontal" HorizontalAlignment="Center"/>
                    </ItemsPanelTemplate>
                </ItemsControl.ItemsPanel>
                <ItemsControl.ItemTemplate>
                    <DataTemplate>
                        <Border Width="720" Margin="14" Padding="22" CornerRadius="16" Background="{DynamicResource BrushCard}" BorderBrush="{DynamicResource BrushCardBorder}" BorderThickness="1">
                            <Grid>
                                <Grid.ColumnDefinitions>
                                    <ColumnDefinition Width="Auto"/>
                                    <ColumnDefinition Width="*"/>
                                </Grid.ColumnDefinitions>
                                <Grid Grid.Column="0" Width="92" Height="92" Margin="0,0,22,0" VerticalAlignment="Top">
                                    <Ellipse Fill="{DynamicResource BrushAccent}"/>
                                    <TextBlock Text="{Binding Initial}" Foreground="#12121A" FontSize="40" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"/>
                                </Grid>
                                <StackPanel Grid.Column="1">
                                    <TextBlock Text="{Binding Name}" Foreground="{DynamicResource BrushText}" FontSize="26" FontWeight="Bold"/>
                                    <TextBlock Text="{Binding Subtitle}" Foreground="{DynamicResource BrushAccent}" FontSize="17" FontWeight="SemiBold"/>
                                    <TextBlock Text="{Binding Description}" Foreground="{DynamicResource BrushTextMuted}" FontSize="14" TextWrapping="Wrap" Margin="0,6,0,10"/>
                                    <UniformGrid Columns="2">
                                        <TextBlock Foreground="{DynamicResource BrushText}" FontSize="15" Margin="0,2"><Run Text="${escapeXml(preset.statLabels[0])}: " Foreground="{DynamicResource BrushTextMuted}"/><Run Text="{Binding Stat1}" FontWeight="Bold"/></TextBlock>
                                        <TextBlock Foreground="{DynamicResource BrushText}" FontSize="15" Margin="0,2"><Run Text="${escapeXml(preset.statLabels[1])}: " Foreground="{DynamicResource BrushTextMuted}"/><Run Text="{Binding Stat2}" FontWeight="Bold"/></TextBlock>
                                        <TextBlock Foreground="{DynamicResource BrushText}" FontSize="15" Margin="0,2"><Run Text="${escapeXml(preset.statLabels[2])}: " Foreground="{DynamicResource BrushTextMuted}"/><Run Text="{Binding Stat3}" FontWeight="Bold"/></TextBlock>
                                        <TextBlock Foreground="{DynamicResource BrushText}" FontSize="15" Margin="0,2"><Run Text="${escapeXml(preset.statLabels[3])}: " Foreground="{DynamicResource BrushTextMuted}"/><Run Text="{Binding Stat4}" FontWeight="Bold"/></TextBlock>
                                    </UniformGrid>
                                </StackPanel>
                            </Grid>
                        </Border>
                    </DataTemplate>
                </ItemsControl.ItemTemplate>
            </ItemsControl>
        </ScrollViewer>
    </Grid>
</Page>
`,
      true
    );

    zip.addTextFile(
      `${safeNs}/ItemsListPage.xaml.cs`,
      `using System.Linq;
using System.Windows.Controls;

namespace ${safeNs}
{
    public partial class ItemsListPage : Page
    {
        public ItemsListPage()
        {
            InitializeComponent();
            Refresh();
        }

        private void Refresh()
        {
            var q = (TxtSearch?.Text ?? "").Trim().ToLowerInvariant();
            ListControl.ItemsSource = DataStore.Items
                .Where(x => x.IsOwned && (string.IsNullOrEmpty(q) || x.Name.ToLowerInvariant().Contains(q) || x.Category.ToLowerInvariant().Contains(q)))
                .ToList();
        }

        private void TxtSearch_TextChanged(object sender, TextChangedEventArgs e) => Refresh();
    }
}
`,
      true
    );

    // 8. ShopPage
    zip.addTextFile(
      `${safeNs}/ShopPage.xaml`,
      `<Page x:Class="${safeNs}.ShopPage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
      Background="{DynamicResource BrushBgApp}">
    <Grid Margin="40">
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="*"/>
        </Grid.RowDefinitions>

        <StackPanel Grid.Row="0" Margin="8,0,8,12">
            <TextBlock Text="${escapeXml(preset.nav2)}" Foreground="{DynamicResource BrushText}" FontSize="38" FontWeight="Bold"/>
            <TextBlock Text="Доступные позиции для приобретения" Foreground="{DynamicResource BrushTextMuted}" FontSize="18" Margin="0,4,0,0"/>
        </StackPanel>

        <TextBlock x:Name="TxtStatus" Grid.Row="1" Margin="8,0,8,14" Foreground="{DynamicResource BrushGood}" FontSize="16" FontWeight="SemiBold"/>

        <ScrollViewer Grid.Row="2" VerticalScrollBarVisibility="Auto">
            <ItemsControl x:Name="ShopControl">
                <ItemsControl.ItemsPanel>
                    <ItemsPanelTemplate>
                        <WrapPanel Orientation="Horizontal" HorizontalAlignment="Center"/>
                    </ItemsPanelTemplate>
                </ItemsControl.ItemsPanel>
                <ItemsControl.ItemTemplate>
                    <DataTemplate>
                        <Border Width="460" Margin="14" Padding="24" CornerRadius="16" Background="{DynamicResource BrushCard}" BorderBrush="{DynamicResource BrushCardBorder}" BorderThickness="1">
                            <StackPanel>
                                <Grid Width="92" Height="92" HorizontalAlignment="Center">
                                    <Ellipse Fill="{DynamicResource BrushAccent2}"/>
                                    <TextBlock Text="{Binding Initial}" Foreground="White" FontSize="40" FontWeight="Bold" HorizontalAlignment="Center" VerticalAlignment="Center"/>
                                </Grid>
                                <TextBlock Text="{Binding Name}" Foreground="{DynamicResource BrushText}" FontSize="25" FontWeight="Bold" HorizontalAlignment="Center" Margin="0,12,0,0"/>
                                <TextBlock Text="{Binding Subtitle}" Foreground="{DynamicResource BrushAccent}" FontSize="16" HorizontalAlignment="Center"/>
                                <TextBlock Text="{Binding Description}" Foreground="{DynamicResource BrushTextMuted}" FontSize="13" TextAlignment="Center" TextWrapping="Wrap" Margin="0,8,0,8"/>
                                <TextBlock Text="{Binding PriceFormatted}" Foreground="{DynamicResource BrushGold}" FontSize="28" FontWeight="Bold" HorizontalAlignment="Center" Margin="0,6,0,12"/>
                                <Button Content="Купить" Tag="{Binding}" Padding="14,10" FontSize="16" FontWeight="Bold" Background="{DynamicResource BrushAccent}" Foreground="#12121A" BorderThickness="0" Cursor="Hand" Click="BtnBuy_Click"/>
                            </StackPanel>
                        </Border>
                    </DataTemplate>
                </ItemsControl.ItemTemplate>
            </ItemsControl>
        </ScrollViewer>
    </Grid>
</Page>
`,
      true
    );

    zip.addTextFile(
      `${safeNs}/ShopPage.xaml.cs`,
      `using System.Linq;
using System.Windows;
using System.Windows.Controls;

namespace ${safeNs}
{
    public partial class ShopPage : Page
    {
        public ShopPage()
        {
            InitializeComponent();
            Refresh();
        }

        private void Refresh()
        {
            ShopControl.ItemsSource = DataStore.Items.Where(x => !x.IsOwned).ToList();
        }

        private void BtnBuy_Click(object sender, RoutedEventArgs e)
        {
            if (sender is Button btn && btn.Tag is EntityItem item)
            {
                DataStore.TryBuy(item, out var msg);
                TxtStatus.Text = msg;
                Refresh();
            }
        }
    }
}
`,
      true
    );

    // 9. SettingsPage
    zip.addTextFile(
      `${safeNs}/SettingsPage.xaml`,
      `<Page x:Class="${safeNs}.SettingsPage"
      xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
      xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
      Background="{DynamicResource BrushBgApp}">
    <Grid Margin="40">
        <StackPanel Width="820" HorizontalAlignment="Left">
            <TextBlock Text="Настройки приложения" Foreground="{DynamicResource BrushText}" FontSize="38" FontWeight="Bold"/>
            <TextBlock Text="Параметры отображения и экспорт отчётности" Foreground="{DynamicResource BrushTextMuted}" FontSize="18" Margin="0,4,0,24"/>
            <Border Padding="28" CornerRadius="16" Background="{DynamicResource BrushCard}" BorderBrush="{DynamicResource BrushCardBorder}" BorderThickness="1">
                <StackPanel>
                    <CheckBox Content="Полноэкранный режим окна" Foreground="{DynamicResource BrushText}" FontSize="18" Margin="0,8" Checked="Fullscreen_Changed" Unchecked="Fullscreen_Changed"/>
                    <CheckBox Content="Показывать подсказки элементов" IsChecked="True" Foreground="{DynamicResource BrushText}" FontSize="18" Margin="0,8"/>
                    <Button Content="+ Пополнить тестовый баланс (+1 000)" Width="320" HorizontalAlignment="Left" Margin="0,18,0,0" Padding="14,10" FontWeight="Bold" Background="{DynamicResource BrushAccent}" Foreground="#12121A" BorderThickness="0" Click="AddFunds_Click"/>
                </StackPanel>
            </Border>
        </StackPanel>
    </Grid>
</Page>
`,
      true
    );

    zip.addTextFile(
      `${safeNs}/SettingsPage.xaml.cs`,
      `using System.Windows;
using System.Windows.Controls;

namespace ${safeNs}
{
    public partial class SettingsPage : Page
    {
        public SettingsPage()
        {
            InitializeComponent();
        }

        private void Fullscreen_Changed(object sender, RoutedEventArgs e)
        {
            var win = Window.GetWindow(this);
            if (win != null && sender is CheckBox cb)
            {
                win.WindowState = cb.IsChecked == true ? WindowState.Maximized : WindowState.Normal;
            }
        }

        private void AddFunds_Click(object sender, RoutedEventArgs e)
        {
            DataStore.Balance += 1000;
            MessageBox.Show($"Баланс пополнен: {DataStore.Balance:N0}");
        }
    }
}
`,
      true
    );

    // 10. README & ГОСТ Report inside ZIP
    zip.addTextFile(
      `${safeNs}/README.md`,
      `# ${preset.title} (SDI · WPF C#)\n\nУчебный стартовый проект Visual Studio для самостоятельного изучения (${targetFramework}).\n\n- Демонстрационное окно SDI и единый \`Frame\`\n- Отдельный словарь палитры \`Palette.xaml\` и стилей \`MainWindowResources.xaml\`\n- Учебные данные: **${studentName}** (${groupName})\n\n## Запуск\nОткройте \`${safeNs}.slnx\` или \`${safeNs}.csproj\` в установленной версии Visual Studio, совместимой с выбранным .NET SDK, восстановите зависимости и выполните Build. Версия SDK должна соответствовать \`${targetFramework}\`.\n\nЭтот экспорт — учебная заготовка. Проверьте сборку, требования курса, содержимое документации и все изменения перед использованием.\n`
    );

    zip.addTextFile(
      `${safeNs}/Отчет_ПЗ_ГОСТ_${safeNs}.html`,
      buildGostReportHtml(config)
    );

    // 11. Render PNG Icons
    const [listPng, shopPng, settingsPng] = await Promise.all([
      renderIconPngBytes("list", theme.accent),
      renderIconPngBytes("shop", theme.gold),
      renderIconPngBytes("settings", theme.accent2)
    ]);
    zip.addBinaryFile(`${safeNs}/Assets/Image/list.png`, listPng);
    zip.addBinaryFile(`${safeNs}/Assets/Image/shop.png`, shopPng);
    zip.addBinaryFile(`${safeNs}/Assets/Image/settings.png`, settingsPng);

    return zip.generateBlob();
  }

  window.SdiGeneratorEngine = {
    generateWpfProjectZip,
    buildGostReportHtml
  };
})();
