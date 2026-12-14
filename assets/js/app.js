/**
 * VAMS Main Application Controller
 * Coordinates authentication check, navigation, language switching, settings, and module refreshes.
 */
const VamsApp = {
  activeSection: "dashboard",
  confirmCallback: null,
  deferredInstallPrompt: null,

  init() {
    if (!VamsAuth.requireAuth()) return;

    VamsStorage.initSeedIfEmpty();
    this.initPwa();
    this.bindShellEvents();
    this.loadSettingsForm();

    // Initialize modules
    VamsAssets.init();
    VamsMaintenance.init();
    VamsMap.init();
    VamsQR.init();
    VamsNotifications.init();
    VamsReports.init();

    // Apply language
    const langSel = document.getElementById("langSelect");
    if (langSel) {
      langSel.value = getCurrentLang();
      langSel.addEventListener("change", (e) => {
        setCurrentLang(e.target.value);
        this.applyLanguage();
      });
    }

    this.applyLanguage();
    this.handleInitialRoute();
  },

  initPwa() {
    this.updateNetworkStatus();
    window.addEventListener("online", () => this.updateNetworkStatus());
    window.addEventListener("offline", () => this.updateNetworkStatus());

    const installBtn = document.getElementById("installPwaBtn");
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      if (installBtn) installBtn.classList.remove("d-none");
    });

    if (installBtn) {
      installBtn.addEventListener("click", async () => {
        if (!this.deferredInstallPrompt) return;
        this.deferredInstallPrompt.prompt();
        await this.deferredInstallPrompt.userChoice;
        this.deferredInstallPrompt = null;
        installBtn.classList.add("d-none");
      });
    }

    window.addEventListener("appinstalled", () => {
      this.deferredInstallPrompt = null;
      if (installBtn) installBtn.classList.add("d-none");
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("./sw.js")
        .then((reg) => {
          if (reg.installing) {
            reg.installing.addEventListener("statechange", (evt) => {
              if (evt.target.state === "installed" && !navigator.serviceWorker.controller) {
                this.showToast(t("offline_ready_msg"), "info");
              }
            });
          }
        })
        .catch(() => {
          // Ignore SW registration failure on unsupported origins
        });
    }
  },

  updateNetworkStatus() {
    const badge = document.getElementById("networkStatusBadge");
    if (!badge) return;
    const isOnline = navigator.onLine !== false;
    badge.className = isOnline
      ? "badge rounded-pill bg-success-subtle text-success border border-success-subtle d-none d-sm-inline-flex align-items-center gap-1"
      : "badge rounded-pill bg-warning-subtle text-dark border border-warning d-inline-flex align-items-center gap-1";
    badge.innerHTML = isOnline
      ? `<i class="bi bi-wifi"></i><span>${t("online_badge")}</span>`
      : `<i class="bi bi-wifi-off"></i><span>${t("offline_badge")}</span>`;
  },

  bindShellEvents() {
    // Sidebar navigation links
    document.querySelectorAll(".vams-nav-link[data-section]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        this.navigateTo(link.getAttribute("data-section"));
        this.closeMobileSidebar();
      });
    });

    // Dashboard "View All" buttons
    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => this.navigateTo(btn.getAttribute("data-goto")));
    });

    // Mobile sidebar drawer
    const openBtn = document.getElementById("openSidebarBtn");
    const closeBtn = document.getElementById("closeSidebarBtn");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (openBtn) openBtn.addEventListener("click", () => this.openMobileSidebar());
    if (closeBtn) closeBtn.addEventListener("click", () => this.closeMobileSidebar());
    if (backdrop) backdrop.addEventListener("click", () => this.closeMobileSidebar());

    // Topbar notification bell
    const notifBtn = document.getElementById("topbarNotifBtn");
    if (notifBtn) notifBtn.addEventListener("click", () => this.navigateTo("notifications"));

    // Logout
    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) logoutBtn.addEventListener("click", () => VamsAuth.logout());

    // Global search -> filters Asset Registry and navigates there on Enter
    const globalSearch = document.getElementById("globalSearchInput");
    if (globalSearch) {
      globalSearch.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const assetSearch = document.getElementById("assetSearchInput");
          if (assetSearch) assetSearch.value = globalSearch.value;
          this.navigateTo("assets");
          VamsAssets.currentPage = 1;
          VamsAssets.renderTable();
        }
      });
    }

    // Settings form
    const settingsForm = document.getElementById("settingsForm");
    if (settingsForm) {
      settingsForm.addEventListener("submit", (e) => {
        e.preventDefault();
        settingsForm.classList.add("was-validated");
        if (!settingsForm.checkValidity()) return;
        const newSettings = {
          panchayatName: document.getElementById("settingPanchayatName").value.trim(),
          villageName: document.getElementById("settingVillageName").value.trim(),
          mapCenterLat: parseFloat(document.getElementById("settingLat").value),
          mapCenterLng: parseFloat(document.getElementById("settingLng").value),
          inspectionAlertDays: parseInt(document.getElementById("settingAlertDays").value, 10)
        };
        VamsStorage.saveSettings(newSettings);
        this.updatePanchayatLabel();
        this.showToast(t("msg_settings_saved"), "success");
        this.refreshAll();
      });
    }

    // Reset Demo Data
    const resetBtn = document.getElementById("resetDemoDataBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        this.confirm(t("confirm_reset_demo"), () => {
          VamsStorage.resetDemoData();
          this.loadSettingsForm();
          this.showToast(t("msg_demo_reset"), "info");
          this.refreshAll();
        });
      });
    }

    // Confirm modal OK button
    const confirmOkBtn = document.getElementById("confirmModalOkBtn");
    if (confirmOkBtn) {
      confirmOkBtn.addEventListener("click", () => {
        const modal = bootstrap.Modal.getInstance(document.getElementById("confirmModal"));
        if (modal) modal.hide();
        if (typeof this.confirmCallback === "function") {
          this.confirmCallback();
          this.confirmCallback = null;
        }
      });
    }
  },

  handleInitialRoute() {
    const hash = window.location.hash || "#dashboard";
    if (hash.startsWith("#asset=")) {
      const assetId = decodeURIComponent(hash.replace("#asset=", ""));
      this.navigateTo("qr");
      VamsQR.selectAsset(assetId);
      return;
    }
    const section = hash.replace("#", "");
    const valid = ["dashboard", "assets", "map", "qr", "maintenance", "health", "notifications", "reports", "settings"];
    this.navigateTo(valid.includes(section) ? section : "dashboard");
  },

  navigateTo(section) {
    this.activeSection = section;
    document.querySelectorAll(".vams-section").forEach((sec) => {
      sec.classList.toggle("d-none", sec.id !== `section-${section}`);
    });
    document.querySelectorAll(".vams-nav-link[data-section]").forEach((link) => {
      link.classList.toggle("active", link.getAttribute("data-section") === section);
    });

    const titleKey = `nav_${section}`;
    const pageTitle = document.getElementById("pageTitle");
    const pageBreadcrumb = document.getElementById("pageBreadcrumb");
    if (pageTitle) {
      pageTitle.setAttribute("data-i18n", titleKey);
      pageTitle.textContent = t(titleKey);
    }
    if (pageBreadcrumb) {
      pageBreadcrumb.setAttribute("data-i18n", titleKey);
      pageBreadcrumb.textContent = t(titleKey);
    }

    if (section === "map") {
      VamsMap.ensureMapInitialized();
    } else if (section === "health") {
      VamsAssets.renderHealth();
    } else if (section === "dashboard") {
      VamsDashboard.render();
    } else if (section === "reports") {
      VamsReports.renderPreview();
    } else if (section === "notifications") {
      VamsNotifications.render();
    }
  },

  refreshAll() {
    VamsDashboard.render();
    VamsAssets.renderTable();
    VamsAssets.renderHealth();
    VamsMaintenance.populateSelectOptions();
    VamsMaintenance.renderTable();
    VamsMap.renderMarkers();
    VamsQR.populateAssetSelect();
    VamsNotifications.render();
    VamsReports.renderPreview();
  },

  applyLanguage() {
    applyTranslations();
    VamsAssets.populateSelectOptions();
    VamsMaintenance.populateSelectOptions();
    VamsMap.populateFilters();
    VamsMap.renderLegend();
    VamsQR.populateAssetSelect();
    this.refreshAll();
    this.navigateTo(this.activeSection);
  },

  loadSettingsForm() {
    const s = VamsStorage.getSettings();
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v;
    };
    setVal("settingPanchayatName", s.panchayatName);
    setVal("settingVillageName", s.villageName);
    setVal("settingLat", s.mapCenterLat);
    setVal("settingLng", s.mapCenterLng);
    setVal("settingAlertDays", s.inspectionAlertDays);
    this.updatePanchayatLabel();
  },

  updatePanchayatLabel() {
    const s = VamsStorage.getSettings();
    const el = document.getElementById("sidebarPanchayatName");
    if (el) el.textContent = s.panchayatName;
  },

  openMobileSidebar() {
    document.getElementById("vamsSidebar")?.classList.add("show");
    document.getElementById("sidebarBackdrop")?.classList.add("show");
  },

  closeMobileSidebar() {
    document.getElementById("vamsSidebar")?.classList.remove("show");
    document.getElementById("sidebarBackdrop")?.classList.remove("show");
  },

  confirm(message, onConfirm) {
    this.confirmCallback = onConfirm;
    const body = document.getElementById("confirmModalBody");
    if (body) body.textContent = message;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("confirmModal")).show();
  },

  showToast(message, variant = "primary") {
    const container = document.getElementById("vamsToastContainer");
    if (!container) return;
    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center text-bg-${variant} border-0`;
    toastEl.setAttribute("role", "alert");
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body small">${message}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>`;
    container.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl, { delay: 3200 });
    toast.show();
    toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
  }
};

document.addEventListener("DOMContentLoaded", () => VamsApp.init());
