(function () {
  "use strict";

  const STORAGE_KEY = "nav_sites_v1";
  const AUTH_KEY = "nav_auth_v1";
  const THEME_KEY = "nav_theme_v1";

  const { PASSWORD, DEFAULT_SITES } = window.NAV_CONFIG;

  // DOM
  const loginMask = document.getElementById("login-mask");
  const loginForm = document.getElementById("login-form");
  const passwordInput = document.getElementById("password-input");
  const loginError = document.getElementById("login-error");

  const app = document.getElementById("app");
  const cardsEl = document.getElementById("cards");
  const emptyTip = document.getElementById("empty-tip");
  const searchInput = document.getElementById("search-input");

  const addBtn = document.getElementById("add-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const themeBtn = document.getElementById("theme-btn");

  const modal = document.getElementById("modal");
  const modalTitle = document.getElementById("modal-title");
  const siteForm = document.getElementById("site-form");
  const siteName = document.getElementById("site-name");
  const siteUrl = document.getElementById("site-url");
  const siteIcon = document.getElementById("site-icon");
  const cancelBtn = document.getElementById("cancel-btn");

  // State
  let sites = [];
  let editingId = null; // null = 添加, 否则 = 编辑

  // ========== 初始化 ==========
  function init() {
    applyTheme(localStorage.getItem(THEME_KEY) || "dark");

    if (sessionStorage.getItem(AUTH_KEY) === "1") {
      enterApp();
    } else {
      loginMask.classList.remove("hidden");
      app.classList.add("hidden");
      passwordInput.focus();
    }

    bindEvents();
  }

  function bindEvents() {
    loginForm.addEventListener("submit", onLogin);
    addBtn.addEventListener("click", () => openModal());
    logoutBtn.addEventListener("click", onLogout);
    themeBtn.addEventListener("click", toggleTheme);

    siteForm.addEventListener("submit", onSaveSite);
    cancelBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    searchInput.addEventListener("input", render);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) {
        closeModal();
      }
    });
  }

  // ========== 登录 ==========
  function onLogin(e) {
    e.preventDefault();
    const value = passwordInput.value;
    if (value === PASSWORD) {
      sessionStorage.setItem(AUTH_KEY, "1");
      loginError.textContent = "";
      enterApp();
    } else {
      loginError.textContent = "密码错误，请重试";
      passwordInput.select();
    }
  }

  function onLogout() {
    sessionStorage.removeItem(AUTH_KEY);
    location.reload();
  }

  function enterApp() {
    loginMask.classList.add("hidden");
    app.classList.remove("hidden");
    loadSites();
    render();
  }

  // ========== 主题 ==========
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  }

  // ========== 数据 ==========
  function loadSites() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        sites = JSON.parse(raw);
      } else {
        sites = DEFAULT_SITES.map((s) => ({ ...s, id: genId() }));
        saveSites();
      }
    } catch (err) {
      console.error("加载数据失败:", err);
      sites = [];
    }
  }

  function saveSites() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sites));
  }

  function genId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ========== 渲染 ==========
  function render() {
    const keyword = searchInput.value.trim().toLowerCase();
    const list = keyword
      ? sites.filter(
          (s) =>
            s.name.toLowerCase().includes(keyword) ||
            s.url.toLowerCase().includes(keyword)
        )
      : sites;

    cardsEl.innerHTML = "";

    if (list.length === 0) {
      emptyTip.classList.remove("hidden");
      emptyTip.textContent = keyword
        ? "没有匹配的网址"
        : "还没有收藏，点击右上角「+ 添加网址」开始吧";
      return;
    }
    emptyTip.classList.add("hidden");

    const frag = document.createDocumentFragment();
    list.forEach((site) => frag.appendChild(buildCard(site)));
    cardsEl.appendChild(frag);
  }

  function buildCard(site) {
    const card = document.createElement("a");
    card.className = "card";
    card.href = site.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";

    const iconHtml = renderIcon(site.icon, site.url);

    card.innerHTML = `
      <div class="card-actions">
        <button class="edit-btn" title="编辑" data-action="edit">✎</button>
        <button class="del-btn"  title="删除" data-action="del">✕</button>
      </div>
      <div class="card-icon">${iconHtml}</div>
      <div class="card-name"></div>
      <div class="card-url"></div>
    `;

    card.querySelector(".card-name").textContent = site.name;
    card.querySelector(".card-url").textContent = formatHost(site.url);

    card.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === "edit") openModal(site);
        if (action === "del") onDelete(site);
      });
    });

    return card;
  }

  function renderIcon(icon, url) {
    if (icon && /^https?:\/\//i.test(icon)) {
      return `<img src="${escapeHtml(icon)}" alt="" onerror="this.replaceWith(document.createTextNode('🌐'))" />`;
    }
    if (icon && icon.trim()) {
      return escapeHtml(icon.trim());
    }
    // 默认用网站首字母
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      return host.charAt(0).toUpperCase();
    } catch {
      return "🌐";
    }
  }

  function formatHost(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ========== 添加 / 编辑 / 删除 ==========
  function openModal(site) {
    editingId = site ? site.id : null;
    modalTitle.textContent = site ? "编辑网址" : "添加网址";
    siteName.value = site ? site.name : "";
    siteUrl.value = site ? site.url : "";
    siteIcon.value = site ? site.icon || "" : "";
    modal.classList.remove("hidden");
    setTimeout(() => siteName.focus(), 50);
  }

  function closeModal() {
    modal.classList.add("hidden");
    editingId = null;
    siteForm.reset();
  }

  function onSaveSite(e) {
    e.preventDefault();
    let url = siteUrl.value.trim();
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    const data = {
      name: siteName.value.trim(),
      url,
      icon: siteIcon.value.trim()
    };

    if (editingId) {
      const idx = sites.findIndex((s) => s.id === editingId);
      if (idx !== -1) sites[idx] = { ...sites[idx], ...data };
    } else {
      sites.push({ id: genId(), ...data });
    }

    saveSites();
    closeModal();
    render();
  }

  function onDelete(site) {
    if (!confirm(`确定删除「${site.name}」？`)) return;
    sites = sites.filter((s) => s.id !== site.id);
    saveSites();
    render();
  }

  // ========== Go ==========
  init();
})();
