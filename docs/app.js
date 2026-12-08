/**
 * SDI · Studio Forge — Interactive UI Controller
 */

(function () {
  const state = {
    presetKey: "rpg",
    themeKey: "obsidian",
    targetFramework: "net10.0-windows",
    projectName: "SdiCharacterStudio",
    studentName: "Иванов И.И.",
    groupName: "ИСиП-31",
    universityName: "Колледж / Университет информационных технологий",
    activeTab: "list", // list | shop | editor | settings
    searchQuery: "",
    roleFilter: "ALL",
    balance: 6500,
    items: [],
    editingId: null,
    selectedPlan: null
  };

  function cloneItems(preset) {
    return preset.items.map((x) => ({ ...x }));
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
  }

  function applySimTheme() {
    const t = window.SDI_THEMES[state.themeKey] || window.SDI_THEMES.obsidian;
    const shell = document.getElementById("wpfShell");
    if (!shell) return;
    shell.style.setProperty("--sim-bg", t.bgApp);
    shell.style.setProperty("--sim-panel", t.panel);
    shell.style.setProperty("--sim-panel-hover", t.panelHover);
    shell.style.setProperty("--sim-accent", t.accent);
    shell.style.setProperty("--sim-accent2", t.accent2);
    shell.style.setProperty("--sim-card", t.card);
    shell.style.setProperty("--sim-border", t.cardBorder);
    shell.style.setProperty("--sim-text", t.text);
    shell.style.setProperty("--sim-muted", t.textMuted);
    shell.style.setProperty("--sim-good", t.good);
    shell.style.setProperty("--sim-gold", t.gold);
    shell.style.setProperty("--sim-danger", t.danger);
  }

  function loadPreset(key) {
    const p = window.SDI_PRESETS[key] || window.SDI_PRESETS.rpg;
    state.presetKey = p.id;
    state.balance = p.defaultBalance;
    state.items = cloneItems(p);
    state.searchQuery = "";
    state.roleFilter = "ALL";
    state.editingId = null;

    const projMap = {
      rpg: "SdiCharacterStudio",
      auto: "SdiAutoSalon",
      warehouse: "SdiWarehouseApp",
      library: "SdiLibraryCatalog",
      clinic: "SdiMedClinic"
    };
    state.projectName = projMap[p.id] || "SdiStudioApp";
    const projInput = document.getElementById("inpProjectName");
    if (projInput) projInput.value = state.projectName;

    renderPresetTabs();
    renderSimulator();
  }

  function renderPresetTabs() {
    const wrap = document.getElementById("presetTabs");
    if (!wrap) return;
    wrap.innerHTML = Object.values(window.SDI_PRESETS)
      .map(
        (p) =>
          `<button class="preset-tab ${p.id === state.presetKey ? "active" : ""}" data-preset="${p.id}">
            ${p.title}
          </button>`
      )
      .join("");

    wrap.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => loadPreset(btn.dataset.preset));
    });
  }

  function computePower(it) {
    return Math.round(it.s1 / 4 + it.s2 * 2 + it.s3 * 1.5 + it.s4 * 2 + it.level * 15);
  }

  function renderSimulator() {
    applySimTheme();
    const preset = window.SDI_PRESETS[state.presetKey];
    const ownedCount = state.items.filter((i) => i.owned).length;
    const shopCount = state.items.filter((i) => !i.owned).length;

    document.getElementById("simWindowTitle").textContent =
      `SDI · ${preset.title} (${state.projectName}.exe — 1920×1080 — ${state.targetFramework})`;
    document.getElementById("simSidebarTitle").textContent = preset.title.toUpperCase();
    document.getElementById("simBalance").textContent = `${state.balance.toLocaleString("ru-RU")} ${preset.currencySymbol}`;
    document.getElementById("simStatsLine").textContent = `В базе: ${ownedCount} · В магазине: ${shopCount}`;

    document.getElementById("lblNavList").textContent = preset.nav1;
    document.getElementById("lblNavShop").textContent = preset.nav2;
    document.getElementById("lblNavEditor").textContent = preset.nav3;

    document.querySelectorAll(".wpf-cmd-btn").forEach((b) => {
      b.classList.toggle("selected", b.dataset.tab === state.activeTab);
    });

    const frame = document.getElementById("wpfFrame");
    if (state.activeTab === "list") {
      renderListTab(frame, preset);
    } else if (state.activeTab === "shop") {
      renderShopTab(frame, preset);
    } else if (state.activeTab === "editor") {
      renderEditorTab(frame, preset);
    } else {
      renderSettingsTab(frame, preset);
    }
  }

  function renderListTab(frame, preset) {
    const roles = ["ALL", ...new Set(state.items.map((x) => x.role))];
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.items.filter((it) => {
      if (!it.owned) return false;
      if (state.roleFilter !== "ALL" && it.role !== state.roleFilter) return false;
      if (q && !it.name.toLowerCase().includes(q) && !it.role.toLowerCase().includes(q)) return false;
      return true;
    });

    frame.innerHTML = `
      <div class="frame-header">
        <div>
          <h3>${preset.nav1}</h3>
          <p>${preset.subtitle} · Найдено записей: ${filtered.length}</p>
        </div>
        <button class="btn btn-primary" id="btnGoCreate">+ Добавить (${preset.entitySingular})</button>
      </div>

      <div class="sim-toolbar">
        <input type="text" id="simSearch" placeholder="Поиск по названию или классу..." value="${state.searchQuery.replace(/"/g, "&quot;")}" style="min-width:260px;"/>
        <select id="simRoleFilter">
          ${roles.map((r) => `<option value="${r}" ${r === state.roleFilter ? "selected" : ""}>${r === "ALL" ? "Все категории" : r}</option>`).join("")}
        </select>
        <span style="font-size:12.5px; color:var(--sim-muted); margin-left:auto;">Все изменения сразу попадут в скачиваемый ZIP-проект C# WPF!</span>
      </div>

      <div class="cards-grid">
        ${filtered
          .map(
            (it) => `
          <div class="entity-card">
            <div class="entity-top">
              <div class="entity-avatar" style="background:${it.color || "var(--sim-accent)"}">${(it.name[0] || "?").toUpperCase()}</div>
              <div>
                <div class="entity-name">${it.name}</div>
                <div class="entity-role">${it.role} · ур. ${it.level}</div>
                <div style="font-size:12px; color:var(--sim-gold); font-weight:700; margin-top:2px;">Индекс мощи: ${computePower(it)}</div>
              </div>
            </div>
            <div class="entity-desc">${it.desc}</div>
            <div class="stats-mini-grid">
              <div><span class="k">${preset.statLabels[0]}</span><span class="v">${it.s1}</span></div>
              <div><span class="k">${preset.statLabels[1]}</span><span class="v">${it.s2}</span></div>
              <div><span class="k">${preset.statLabels[2]}</span><span class="v">${it.s3}</span></div>
              <div><span class="k">${preset.statLabels[3]}</span><span class="v">${it.s4}</span></div>
            </div>
            <div class="card-actions">
              <button class="sim-btn" data-upgrade="${it.id}">↑ Прокачать (350 ${preset.currencySymbol})</button>
              <button class="sim-btn" data-edit="${it.id}">Редактировать</button>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;

    frame.querySelector("#btnGoCreate")?.addEventListener("click", () => {
      state.editingId = null;
      state.activeTab = "editor";
      renderSimulator();
    });

    frame.querySelector("#simSearch")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderSimulator();
      const input = document.getElementById("simSearch");
      if (input) {
        input.focus();
        input.selectionStart = input.selectionEnd = input.value.length;
      }
    });

    frame.querySelector("#simRoleFilter")?.addEventListener("change", (e) => {
      state.roleFilter = e.target.value;
      renderSimulator();
    });

    frame.querySelectorAll("[data-upgrade]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.items.find((x) => x.id === btn.dataset.upgrade);
        if (!item) return;
        if (state.balance < 350) {
          showToast(`Недостаточно средств! Пополните баланс кнопкой +500 ${preset.currencySymbol} слева.`);
          return;
        }
        state.balance -= 350;
        item.level += 1;
        item.s1 = Math.round(item.s1 * 1.05 + 10);
        item.s2 = Math.round(item.s2 * 1.05 + 5);
        showToast(`${item.name} повышен до уровня ${item.level}!`);
        renderSimulator();
      });
    });

    frame.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.editingId = btn.dataset.edit;
        state.activeTab = "editor";
        renderSimulator();
      });
    });
  }

  function renderShopTab(frame, preset) {
    const shopItems = state.items.filter((i) => !i.owned);
    frame.innerHTML = `
      <div class="frame-header">
        <div>
          <h3>${preset.nav2}</h3>
          <p>Доступно позиций для приобретения: ${shopItems.length}</p>
        </div>
      </div>

      ${
        shopItems.length === 0
          ? `<div style="padding:48px; text-align:center; color:var(--sim-muted); border:1px dashed var(--sim-border); border-radius:16px;">
              Все позиции выкуплены и перенесены в раздел «${preset.nav1}»! Создайте новые лоты через «${preset.nav3}».
            </div>`
          : `<div class="cards-grid">
              ${shopItems
                .map(
                  (it) => `
                <div class="entity-card" style="text-align:center;">
                  <div class="entity-avatar" style="margin:0 auto; background:${it.color || "var(--sim-accent2)"}">${(it.name[0] || "?").toUpperCase()}</div>
                  <div class="entity-name">${it.name}</div>
                  <div class="entity-role">${it.role} · ур. ${it.level}</div>
                  <div class="entity-desc">${it.desc}</div>
                  <div style="font-size:26px; font-weight:900; color:var(--sim-gold);">${it.price.toLocaleString("ru-RU")} ${preset.currencySymbol}</div>
                  <button class="sim-btn buy" data-buy="${it.id}">Купить в коллекцию</button>
                </div>`
                )
                .join("")}
            </div>`
      }
    `;

    frame.querySelectorAll("[data-buy]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.items.find((x) => x.id === btn.dataset.buy);
        if (!item) return;
        if (state.balance < item.price) {
          showToast(`Не хватает ${(item.price - state.balance).toLocaleString("ru-RU")} ${preset.currencySymbol} для покупки «${item.name}»!`);
          return;
        }
        state.balance -= item.price;
        item.owned = true;
        showToast(`Куплено: «${item.name}» перенесён в раздел «${preset.nav1}»!`);
        renderSimulator();
      });
    });
  }

  function renderEditorTab(frame, preset) {
    const existing = state.items.find((x) => x.id === state.editingId);
    const model = existing || {
      name: "Орион Прайм",
      role: preset.categories[0],
      level: 30,
      s1: 2200,
      s2: 680,
      s3: 440,
      s4: 195,
      price: 1600,
      owned: true,
      color: "#FFB347",
      desc: "Уникальная карточка объекта, созданная в конструкторе SDI Studio."
    };

    frame.innerHTML = `
      <div class="frame-header">
        <div>
          <h3>${existing ? `Редактирование: ${existing.name}` : preset.nav3}</h3>
          <p>Измените параметры — карточка сохранится и войдёт в ваш C# WPF архив и отчёт ГОСТ</p>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:16px; background:var(--sim-card); border:1px solid var(--sim-border); padding:22px; border-radius:16px;">
        <div class="field">
          <label>Наименование (${preset.entitySingular})</label>
          <input id="edName" value="${model.name.replace(/"/g, "&quot;")}" />
        </div>
        <div class="field">
          <label>Категория / Класс</label>
          <select id="edRole">
            ${preset.categories.map((c) => `<option value="${c}" ${c === model.role ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>Уровень / Индекс (1–100)</label>
          <input id="edLevel" type="number" value="${model.level}" />
        </div>
        <div class="field">
          <label>Стоимость (${preset.currencySymbol})</label>
          <input id="edPrice" type="number" value="${model.price}" />
        </div>
        <div class="field">
          <label>${preset.statLabels[0]}</label>
          <input id="edS1" type="number" value="${model.s1}" />
        </div>
        <div class="field">
          <label>${preset.statLabels[1]}</label>
          <input id="edS2" type="number" value="${model.s2}" />
        </div>
        <div class="field">
          <label>${preset.statLabels[2]}</label>
          <input id="edS3" type="number" value="${model.s3}" />
        </div>
        <div class="field">
          <label>${preset.statLabels[3]}</label>
          <input id="edS4" type="number" value="${model.s4}" />
        </div>
        <div class="field" style="grid-column:1 / -1;">
          <label>Описание</label>
          <input id="edDesc" value="${model.desc.replace(/"/g, "&quot;")}" />
        </div>
        <div class="field">
          <label>Расположение карточки</label>
          <select id="edOwned">
            <option value="true" ${model.owned ? "selected" : ""}>Сразу в коллекции (${preset.nav1})</option>
            <option value="false" ${!model.owned ? "selected" : ""}>Выставить в витрину (${preset.nav2})</option>
          </select>
        </div>
        <div style="display:flex; align-items:flex-end; gap:10px;">
          <button class="btn btn-primary" id="btnSaveEntity">Сохранить в проект</button>
          ${existing ? `<button class="btn btn-secondary" id="btnDeleteEntity" style="color:#ff6b6b;">Удалить</button>` : ""}
        </div>
      </div>
    `;

    frame.querySelector("#btnSaveEntity")?.addEventListener("click", () => {
      const updated = {
        id: existing ? existing.id : "custom_" + Date.now(),
        name: document.getElementById("edName").value.trim() || "Объект",
        role: document.getElementById("edRole").value,
        level: Number(document.getElementById("edLevel").value) || 1,
        price: Number(document.getElementById("edPrice").value) || 500,
        s1: Number(document.getElementById("edS1").value) || 100,
        s2: Number(document.getElementById("edS2").value) || 100,
        s3: Number(document.getElementById("edS3").value) || 100,
        s4: Number(document.getElementById("edS4").value) || 100,
        desc: document.getElementById("edDesc").value.trim(),
        owned: document.getElementById("edOwned").value === "true",
        color: existing?.color || "#FFB347"
      };

      if (existing) {
        const idx = state.items.findIndex((x) => x.id === existing.id);
        state.items[idx] = updated;
      } else {
        state.items.unshift(updated);
      }

      state.editingId = null;
      state.activeTab = updated.owned ? "list" : "shop";
      showToast(`Сохранено: «${updated.name}» обновлён в проекте!`);
      renderSimulator();
    });

    frame.querySelector("#btnDeleteEntity")?.addEventListener("click", () => {
      state.items = state.items.filter((x) => x.id !== existing.id);
      state.editingId = null;
      state.activeTab = "list";
      showToast("Запись удалена.");
      renderSimulator();
    });
  }

  function renderSettingsTab(frame, preset) {
    frame.innerHTML = `
      <div class="frame-header">
        <div>
          <h3>Настройки палитры и экспорт</h3>
          <p>Переключайте тему Palette.xaml в реальном времени или выгружайте CSV / ГОСТ отчёт</p>
        </div>
      </div>

      <div style="background:var(--sim-card); border:1px solid var(--sim-border); border-radius:16px; padding:24px; max-width:720px; display:flex; flex-direction:column; gap:16px;">
        <div class="field">
          <label>Цветовая палитра (Palette.xaml)</label>
          <select id="simThemeSelect">
            ${Object.entries(window.SDI_THEMES)
              .map(([k, v]) => `<option value="${k}" ${k === state.themeKey ? "selected" : ""}>${v.name}</option>`)
              .join("")}
          </select>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:12px; margin-top:8px;">
          <button class="btn btn-primary" id="btnSimDownloadZip">Скачать готовый C# WPF проект (.ZIP)</button>
          <button class="btn btn-secondary" id="btnSimOpenGost">Открыть ПЗ по ГОСТу (Печать / PDF)</button>
          <button class="btn btn-secondary" id="btnSimReset">Сбросить демо-данные</button>
        </div>
      </div>
    `;

    frame.querySelector("#simThemeSelect")?.addEventListener("change", (e) => {
      state.themeKey = e.target.value;
      const topSelect = document.getElementById("selTheme");
      if (topSelect) topSelect.value = state.themeKey;
      renderSimulator();
    });

    frame.querySelector("#btnSimDownloadZip")?.addEventListener("click", triggerZipDownload);
    frame.querySelector("#btnSimOpenGost")?.addEventListener("click", triggerGostPreview);
    frame.querySelector("#btnSimReset")?.addEventListener("click", () => {
      loadPreset(state.presetKey);
      showToast("Данные восстановлены по умолчанию.");
    });
  }

  function gatherBuildConfig() {
    state.projectName = document.getElementById("inpProjectName")?.value.trim() || "SdiStudioApp";
    state.studentName = document.getElementById("inpStudent")?.value.trim() || "Иванов И.И.";
    state.groupName = document.getElementById("inpGroup")?.value.trim() || "ИСиП-31";
    state.targetFramework = document.getElementById("selFramework")?.value || "net10.0-windows";
    state.themeKey = document.getElementById("selTheme")?.value || "obsidian";

    return {
      projectName: state.projectName,
      studentName: state.studentName,
      groupName: state.groupName,
      universityName: state.universityName,
      preset: window.SDI_PRESETS[state.presetKey],
      theme: window.SDI_THEMES[state.themeKey],
      targetFramework: state.targetFramework,
      items: state.items
    };
  }

  async function triggerZipDownload() {
    try {
      const cfg = gatherBuildConfig();
      showToast("Сборка C# WPF решения + PNG иконок + ГОСТ отчёта...");
      const blob = await window.SdiGeneratorEngine.generateWpfProjectZip(cfg);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${cfg.projectName}_${cfg.preset.id}_WPF.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Готово! Архив ${a.download} скачан.`);
    } catch (err) {
      console.error(err);
      showToast("Ошибка генерации архива: " + err.message);
    }
  }

  function triggerGostPreview() {
    const cfg = gatherBuildConfig();
    const html = window.SdiGeneratorEngine.buildGostReportHtml(cfg);
    const win = window.open("", "_blank");
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Отчет_ГОСТ_${cfg.projectName}.html`;
      a.click();
    }
  }

  function openOrderModal(planTitle, priceRub) {
    state.selectedPlan = { planTitle, priceRub };
    document.getElementById("modalPlanTitle").textContent = `${planTitle} — ${priceRub} ₽`;
    updateOrderMessagePreview();
    document.getElementById("orderModal").classList.add("open");
  }

  function updateOrderMessagePreview() {
    const cfg = gatherBuildConfig();
    const customTask = document.getElementById("ordCustomTask")?.value.trim() || cfg.preset.title;
    const deadline = document.getElementById("ordDeadline")?.value || "Сегодня (срочно)";
    const text =
      `Привет! Хочу заказать проект C# WPF:\n` +
      `• Тариф: ${state.selectedPlan?.planTitle || "Индивидуальный вариант"} (${state.selectedPlan?.priceRub || 1490} ₽)\n` +
      `• Тема / Вариант: ${customTask}\n` +
      `• Платформа: ${cfg.targetFramework}, палитра: ${cfg.theme.name}\n` +
      `• ФИО и группа для титульника: ${cfg.studentName} (${cfg.groupName})\n` +
      `• Срок: ${deadline}`;
    const preview = document.getElementById("ordPreviewText");
    if (preview) preview.value = text;
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Wire sidebar commands
    document.querySelectorAll(".wpf-cmd-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        renderSimulator();
      });
    });

    document.getElementById("btnBonus500")?.addEventListener("click", () => {
      const p = window.SDI_PRESETS[state.presetKey];
      state.balance += 500;
      showToast(`+500 ${p.currencySymbol} начислено на баланс!`);
      renderSimulator();
    });

    // Top config inputs
    ["inpProjectName", "inpStudent", "inpGroup", "selFramework", "selTheme"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        state.themeKey = document.getElementById("selTheme").value;
        state.targetFramework = document.getElementById("selFramework").value;
        state.projectName = document.getElementById("inpProjectName").value.trim() || "SdiStudioApp";
        renderSimulator();
      });
    });

    // Action buttons
    document.getElementById("btnDownloadZipHero")?.addEventListener("click", triggerZipDownload);
    document.getElementById("btnDownloadZipBar")?.addEventListener("click", triggerZipDownload);
    document.getElementById("btnOpenGostHero")?.addEventListener("click", triggerGostPreview);
    document.getElementById("btnOpenGostBar")?.addEventListener("click", triggerGostPreview);

    // Pricing buttons
    document.querySelectorAll("[data-order-plan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openOrderModal(btn.dataset.orderPlan, btn.dataset.orderPrice);
      });
    });

    document.getElementById("btnCloseModal")?.addEventListener("click", () => {
      document.getElementById("orderModal").classList.remove("open");
    });

    ["ordCustomTask", "ordDeadline"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", updateOrderMessagePreview);
    });

    document.getElementById("btnCopyOrder")?.addEventListener("click", async () => {
      const txt = document.getElementById("ordPreviewText").value;
      await navigator.clipboard.writeText(txt);
      showToast("Заявка скопирована в буфер обмена! Отправьте её исполнителю в Telegram.");
    });

    loadPreset("rpg");
  });
})();
