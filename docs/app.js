/**
 * WPF Studio Forge — Clean Responsive UI Controller (Zero text overlap on 360px–1920px)
 */

(function () {
  const state = {
    presetKey: "rpg",
    themeKey: "obsidian",
    targetFramework: "net10.0-windows",
    projectName: "SdiCharacterStudio",
    studentName: "Учащийся",
    groupName: "Учебная группа",
    universityName: "Учебная организация",
    activeTab: "list",
    searchQuery: "",
    roleFilter: "ALL",
    balance: 6500,
    items: [],
    editingId: null
  };

  function cloneItems(preset) {
    return preset.items.map((x) => ({ ...x }));
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => el.classList.remove("show"), 3400);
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
          `<button class="preset-chip ${p.id === state.presetKey ? "active" : ""}" data-preset="${p.id}" type="button">
            ${escapeHtml(p.title)}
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
      `${preset.title} — ${state.projectName}.exe (${state.targetFramework})`;
    document.getElementById("simSidebarTitle").textContent = preset.title;
    document.getElementById("simBalance").textContent =
      `${state.balance.toLocaleString("ru-RU")} ${preset.currencySymbol}`;
    document.getElementById("simStatsLine").textContent =
      `В базе: ${ownedCount} · Витрина: ${shopCount}`;

    document.getElementById("lblNavList").textContent = preset.nav1;
    document.getElementById("lblNavShop").textContent = preset.nav2;
    document.getElementById("lblNavEditor").textContent = preset.nav3;

    document.querySelectorAll(".wpf-nav-btn").forEach((b) => {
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
      <div class="frame-top">
        <div>
          <h3>${escapeHtml(preset.nav1)}</h3>
          <p>${escapeHtml(preset.subtitle)} (${filtered.length} шт.)</p>
        </div>
        <button class="btn btn-primary btn-sm" id="btnGoCreate" type="button">+ Добавить запись</button>
      </div>

      <div class="sim-filter-bar">
        <input type="text" id="simSearch" placeholder="Поиск по названию или категории..." value="${escapeHtml(state.searchQuery)}" />
        <select id="simRoleFilter">
          ${roles
            .map(
              (r) =>
                `<option value="${escapeHtml(r)}" ${r === state.roleFilter ? "selected" : ""}>${
                  r === "ALL" ? "Все категории" : escapeHtml(r)
                }</option>`
            )
            .join("")}
        </select>
      </div>

      <div class="cards-grid">
        ${filtered
          .map(
            (it) => `
          <article class="entity-card">
            <div class="entity-head">
              <div class="entity-avatar" style="background:${it.color || "var(--sim-accent)"}">${escapeHtml((it.name[0] || "?").toUpperCase())}</div>
              <div class="entity-meta">
                <div class="entity-name">${escapeHtml(it.name)}</div>
                <div class="entity-sub">
                  <span>${escapeHtml(it.role)} · ур. ${it.level}</span>
                  <span class="power-pill">★ ${computePower(it)}</span>
                </div>
              </div>
            </div>

            <div class="entity-desc">${escapeHtml(it.desc)}</div>

            <div class="stat-rows">
              <div class="stat-box-mini">
                <span class="k">${escapeHtml(preset.statLabels[0])}</span>
                <span class="v">${it.s1.toLocaleString("ru-RU")}</span>
              </div>
              <div class="stat-box-mini">
                <span class="k">${escapeHtml(preset.statLabels[1])}</span>
                <span class="v">${it.s2.toLocaleString("ru-RU")}</span>
              </div>
              <div class="stat-box-mini">
                <span class="k">${escapeHtml(preset.statLabels[2])}</span>
                <span class="v">${it.s3.toLocaleString("ru-RU")}</span>
              </div>
              <div class="stat-box-mini">
                <span class="k">${escapeHtml(preset.statLabels[3])}</span>
                <span class="v">${it.s4.toLocaleString("ru-RU")}</span>
              </div>
            </div>

            <div class="card-footer">
              <button class="sim-action-btn" data-upgrade="${it.id}" type="button">↑ Улучшить (350 ${escapeHtml(preset.currencySymbol)})</button>
              <button class="sim-action-btn" data-edit="${it.id}" type="button">Изменить</button>
            </div>
          </article>`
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
          showToast(`Недостаточно средств! Нажмите «+ Пополнить баланс» в панели.`);
          return;
        }
        state.balance -= 350;
        item.level += 1;
        item.s1 = Math.round(item.s1 * 1.05 + 10);
        item.s2 = Math.round(item.s2 * 1.05 + 5);
        showToast(`${item.name}: уровень повышен до ${item.level}!`);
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
      <div class="frame-top">
        <div>
          <h3>${escapeHtml(preset.nav2)}</h3>
          <p>Доступно позиций для покупки в коллекцию: ${shopItems.length}</p>
        </div>
      </div>

      ${
        shopItems.length === 0
          ? `<div style="padding:36px 20px; text-align:center; color:var(--sim-muted); border:1px dashed var(--sim-border); border-radius:16px;">
              Все позиции приобретены и перенесены в «${escapeHtml(preset.nav1)}»! Добавьте новые лоты во вкладке «${escapeHtml(preset.nav3)}».
            </div>`
          : `<div class="cards-grid">
              ${shopItems
                .map(
                  (it) => `
                <article class="entity-card">
                  <div class="entity-head">
                    <div class="entity-avatar" style="background:${it.color || "var(--sim-accent2)"}">${escapeHtml((it.name[0] || "?").toUpperCase())}</div>
                    <div class="entity-meta">
                      <div class="entity-name">${escapeHtml(it.name)}</div>
                      <div class="entity-sub">${escapeHtml(it.role)} · ур. ${it.level}</div>
                    </div>
                  </div>
                  <div class="entity-desc">${escapeHtml(it.desc)}</div>
                  <div style="font-size:24px; font-weight:900; color:var(--sim-gold); margin-top:auto;">
                    ${it.price.toLocaleString("ru-RU")} ${escapeHtml(preset.currencySymbol)}
                  </div>
                  <button class="sim-buy-btn" data-buy="${it.id}" type="button">Купить в коллекцию</button>
                </article>`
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
          showToast(`Не хватает ${(item.price - state.balance).toLocaleString("ru-RU")} ${preset.currencySymbol}! Пополните баланс.`);
          return;
        }
        state.balance -= item.price;
        item.owned = true;
        showToast(`Куплено: «${item.name}» добавлен в «${preset.nav1}»!`);
        renderSimulator();
      });
    });
  }

  function renderEditorTab(frame, preset) {
    const existing = state.items.find((x) => x.id === state.editingId);
    const model = existing || {
      name: "Новая запись",
      role: preset.categories[0],
      level: 30,
      s1: 2200,
      s2: 680,
      s3: 440,
      s4: 195,
      price: 1600,
      owned: true,
      color: "#FFB347",
      desc: "Индивидуальная карточка объекта для демонстрации и выгрузки в C# WPF проект."
    };

    frame.innerHTML = `
      <div class="frame-top">
        <div>
          <h3>${existing ? `Редактирование: ${escapeHtml(existing.name)}` : escapeHtml(preset.nav3)}</h3>
          <p>Заполните поля — карточка сразу появится в программе и попадёт в ваш ZIP-архив</p>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; background:var(--sim-card); border:1px solid var(--sim-border); padding:18px; border-radius:16px;">
        <div class="field">
          <label>Наименование</label>
          <input id="edName" maxlength="80" required value="${escapeHtml(model.name)}" />
        </div>
        <div class="field">
          <label>Категория / Класс</label>
          <select id="edRole">
            ${preset.categories.map((c) => `<option value="${escapeHtml(c)}" ${c === model.role ? "selected" : ""}>${escapeHtml(c)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>Уровень / Индекс</label>
          <input id="edLevel" type="number" min="1" max="999" value="${model.level}" />
        </div>
        <div class="field">
          <label>Стоимость (${escapeHtml(preset.currencySymbol)})</label>
          <input id="edPrice" type="number" min="0" max="1000000" value="${model.price}" />
        </div>
        <div class="field">
          <label>${escapeHtml(preset.statLabels[0])}</label>
          <input id="edS1" type="number" min="0" max="1000000" value="${model.s1}" />
        </div>
        <div class="field">
          <label>${escapeHtml(preset.statLabels[1])}</label>
          <input id="edS2" type="number" min="0" max="1000000" value="${model.s2}" />
        </div>
        <div class="field">
          <label>${escapeHtml(preset.statLabels[2])}</label>
          <input id="edS3" type="number" min="0" max="1000000" value="${model.s3}" />
        </div>
        <div class="field">
          <label>${escapeHtml(preset.statLabels[3])}</label>
          <input id="edS4" type="number" min="0" max="1000000" value="${model.s4}" />
        </div>
        <div class="field" style="grid-column:1 / -1;">
          <label>Краткое описание</label>
          <input id="edDesc" maxlength="600" value="${escapeHtml(model.desc)}" />
        </div>
        <div class="field" style="grid-column:1 / -1;">
          <label>Раздел назначения</label>
          <select id="edOwned">
            <option value="true" ${model.owned ? "selected" : ""}>В основной список (${escapeHtml(preset.nav1)})</option>
            <option value="false" ${!model.owned ? "selected" : ""}>На витрину покупки (${escapeHtml(preset.nav2)})</option>
          </select>
        </div>
        <div style="grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:10px; margin-top:4px;">
          <button class="btn btn-primary btn-sm" id="btnSaveEntity" type="button">Сохранить карточку</button>
          ${existing ? `<button class="btn btn-ghost btn-sm" id="btnDeleteEntity" type="button" style="color:#ff6b6b;">Удалить</button>` : ""}
        </div>
      </div>
    `;

    frame.querySelector("#btnSaveEntity")?.addEventListener("click", () => {
      const numericFields = ["edLevel", "edPrice", "edS1", "edS2", "edS3", "edS4"];
      const parsed = Object.fromEntries(numericFields.map((id) => [id, Number(document.getElementById(id).value)]));
      if (!document.getElementById("edName").value.trim() || document.getElementById("edName").value.length > 80 ||
          document.getElementById("edDesc").value.length > 600 ||
          Object.values(parsed).some((value) => !Number.isSafeInteger(value) || value < 0 || value > 1000000) ||
          parsed.edLevel < 1 || parsed.edLevel > 999) {
        showToast("Проверьте название, описание и числовые поля (целые числа в допустимом диапазоне).");
        return;
      }
      const updated = {
        id: existing ? existing.id : "custom_" + Date.now(),
        name: document.getElementById("edName").value.trim() || "Объект",
        role: document.getElementById("edRole").value,
        level: parsed.edLevel,
        price: parsed.edPrice,
        s1: parsed.edS1,
        s2: parsed.edS2,
        s3: parsed.edS3,
        s4: parsed.edS4,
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
      showToast(`Сохранено: «${updated.name}»!`);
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

  function renderSettingsTab(frame) {
    frame.innerHTML = `
      <div class="frame-top">
        <div>
          <h3>Настройки палитры и выгрузка</h3>
          <p>Смените цветовую схему Palette.xaml или скачайте готовые файлы</p>
        </div>
      </div>

      <div style="background:var(--sim-card); border:1px solid var(--sim-border); border-radius:16px; padding:20px; max-width:640px; display:flex; flex-direction:column; gap:14px;">
        <div class="field">
          <label>Цветовая палитра приложения</label>
          <select id="simThemeSelect">
            ${Object.entries(window.SDI_THEMES)
              .map(([k, v]) => `<option value="${k}" ${k === state.themeKey ? "selected" : ""}>${escapeHtml(v.name)}</option>`)
              .join("")}
          </select>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:4px;">
          <button class="btn btn-primary btn-sm" id="btnSimDownloadZip" type="button">⬇ Скачать C# WPF (.ZIP)</button>
          <button class="btn btn-violet btn-sm" id="btnSimOpenGost" type="button">📄 Открыть отчёт ГОСТ</button>
          <button class="btn btn-ghost btn-sm" id="btnSimReset" type="button">Сбросить данные</button>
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
      showToast("Данные сброшены к начальному набору.");
    });
  }

  function gatherBuildConfig() {
    state.projectName = document.getElementById("inpProjectName")?.value.trim() || "SdiStudioApp";
    state.studentName = document.getElementById("inpStudent")?.value.trim() || "Учащийся";
    state.groupName = document.getElementById("inpGroup")?.value.trim() || "Учебная группа";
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
      showToast("Сборка архива C# WPF + иконок + отчёта ГОСТ...");
      const blob = await window.SdiGeneratorEngine.generateWpfProjectZip(cfg);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${cfg.projectName}_${cfg.preset.id}_WPF.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Архив ${a.download} успешно скачан!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Не удалось собрать ZIP. Проверьте поля и попробуйте ещё раз.");
    }
  }

  function triggerGostPreview() {
    try {
      const cfg = gatherBuildConfig();
      const html = window.SdiGeneratorEngine.buildGostReportHtml(cfg);
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Не удалось создать учебный черновик.");
    }
  }

  function resolveCheckoutUrl(key) {
    const value = window.SDI_CHECKOUT_LINKS?.[key];
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value);
      const allowedHost = url.hostname === "gumroad.com" || url.hostname.endsWith(".gumroad.com");
      if (url.protocol !== "https:" || !allowedHost || !url.pathname.startsWith("/l/")) return null;
      return url.href;
    } catch {
      return null;
    }
  }

  function setupCheckout() {
    const buttons = [...document.querySelectorAll("[data-checkout-key]")];
    let ready = 0;
    buttons.forEach((button) => {
      const url = resolveCheckoutUrl(button.dataset.checkoutKey);
      button.disabled = !url;
      button.setAttribute("aria-disabled", String(!url));
      if (!url) {
        button.title = "Checkout не настроен. Смотрите инструкцию в README.";
        return;
      }
      ready += 1;
      button.addEventListener("click", () => { window.location.assign(url); });
    });
    const notice = document.getElementById("checkoutNotice");
    if (notice && ready === buttons.length && ready > 0) {
      notice.textContent = "Платёж откроется на защищённой странице Gumroad. Перед покупкой проверьте состав и условия возврата, указанные продавцом.";
    } else if (notice && ready > 0) {
      notice.textContent = "Доступна одна платёжная ссылка; остальные наборы пока не настроены.";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll(".wpf-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        renderSimulator();
      });
    });

    document.getElementById("btnBonus500")?.addEventListener("click", () => {
      const p = window.SDI_PRESETS[state.presetKey];
      state.balance += 500;
      showToast(`+500 ${p.currencySymbol} добавлено на баланс!`);
      renderSimulator();
    });

    ["inpProjectName", "inpStudent", "inpGroup", "selFramework", "selTheme"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        state.themeKey = document.getElementById("selTheme").value;
        state.targetFramework = document.getElementById("selFramework").value;
        state.projectName = document.getElementById("inpProjectName").value.trim() || "SdiStudioApp";
        renderSimulator();
      });
    });

    document.getElementById("btnDownloadZipHero")?.addEventListener("click", triggerZipDownload);
    document.getElementById("btnDownloadZipBar")?.addEventListener("click", triggerZipDownload);
    document.getElementById("btnOpenGostHero")?.addEventListener("click", triggerGostPreview);
    document.getElementById("btnOpenGostBar")?.addEventListener("click", triggerGostPreview);

    setupCheckout();
    loadPreset("rpg");
  });
})();
