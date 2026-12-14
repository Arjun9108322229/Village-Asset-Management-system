/**
 * VAMS Interactive Village Map Module (Leaflet.js + OpenStreetMap)
 * Uses fictional sample coordinates for demonstration purposes.
 */
const VamsMap = {
  map: null,
  markersLayer: null,

  CATEGORY_COLORS: {
    Education: "#0d6efd",
    "Water Supply": "#0dcaf0",
    Roads: "#6c757d",
    Electricity: "#ffc107",
    Healthcare: "#dc3545",
    Sanitation: "#20c997",
    "Public Buildings": "#0f2d52",
    Agriculture: "#198754",
    Other: "#6f42c1"
  },

  init() {
    this.populateFilters();
    this.bindEvents();
    this.renderLegend();
  },

  populateFilters() {
    const catSel = document.getElementById("mapFilterCategory");
    if (catSel) {
      const cur = catSel.value;
      catSel.innerHTML =
        `<option value="">${t("category")}: ${t("all")}</option>` +
        VAMS_CONSTANTS.CATEGORIES.map((c) => `<option value="${c}">${t(`cat_${c}`)}</option>`).join("");
      if (cur) catSel.value = cur;
    }

    const condSel = document.getElementById("mapFilterCondition");
    if (condSel) {
      const cur = condSel.value;
      condSel.innerHTML =
        `<option value="">${t("condition")}: ${t("all")}</option>` +
        VAMS_CONSTANTS.CONDITIONS.map((c) => `<option value="${c}">${t(`cond_${c}`)}</option>`).join("");
      if (cur) condSel.value = cur;
    }
  },

  bindEvents() {
    ["mapSearchInput", "mapFilterCategory", "mapFilterCondition"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener(id === "mapSearchInput" ? "input" : "change", () => this.renderMarkers());
      }
    });

    const resetBtn = document.getElementById("mapResetViewBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (!this.map) return;
        const s = VamsStorage.getSettings();
        this.map.setView([Number(s.mapCenterLat) || 13.0827, Number(s.mapCenterLng) || 77.5877], 15);
      });
    }
  },

  ensureMapInitialized() {
    if (typeof L === "undefined") return;
    const container = document.getElementById("villageMap");
    if (!container) return;

    const s = VamsStorage.getSettings();
    const center = [Number(s.mapCenterLat) || 13.0827, Number(s.mapCenterLng) || 77.5877];

    if (!this.map) {
      this.map = L.map("villageMap").setView(center, 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
      }).addTo(this.map);
      this.markersLayer = L.layerGroup().addTo(this.map);
    }

    setTimeout(() => {
      this.map.invalidateSize();
      this.renderMarkers();
    }, 100);
  },

  renderLegend() {
    const el = document.getElementById("mapLegend");
    if (!el) return;
    el.innerHTML = VAMS_CONSTANTS.CATEGORIES.map(
      (cat) => `
      <div class="d-flex align-items-center gap-2 mb-1">
        <span style="width:12px;height:12px;border-radius:50%;display:inline-block;background:${
          this.CATEGORY_COLORS[cat] || "#0f2d52"
        };"></span>
        <span>${t(`cat_${cat}`)}</span>
      </div>`
    ).join("");
  },

  renderMarkers() {
    if (!this.map || !this.markersLayer) return;
    this.markersLayer.clearLayers();

    const query = (document.getElementById("mapSearchInput")?.value || "").trim().toLowerCase();
    const cat = document.getElementById("mapFilterCategory")?.value || "";
    const cond = document.getElementById("mapFilterCondition")?.value || "";

    const assets = VamsStorage.getAssets().filter((a) => {
      if (cat && a.category !== cat) return false;
      if (cond && a.condition !== cond) return false;
      if (query && !`${a.id} ${a.name} ${a.location}`.toLowerCase().includes(query)) return false;
      return true;
    });

    const missing = [];
    assets.forEach((a) => {
      const lat = Number(a.lat);
      const lng = Number(a.lng);
      if (a.lat === null || a.lng === null || a.lat === "" || a.lng === "" || isNaN(lat) || isNaN(lng)) {
        missing.push(a);
        return;
      }

      const color = this.CATEGORY_COLORS[a.category] || "#0f2d52";
      const marker = L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: color,
        color: "#ffffff",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9
      });

      marker.bindPopup(`
        <div style="min-width:190px;">
          <div class="fw-bold text-vams-navy">${this.esc(a.name)}</div>
          <div class="small text-muted mb-1">${this.esc(a.id)}</div>
          <div class="small"><strong>${t("category")}:</strong> ${t(`cat_${a.category}`)}</div>
          <div class="small"><strong>${t("condition")}:</strong> ${t(`cond_${a.condition}`)}</div>
          <div class="small mb-2"><strong>${t("status")}:</strong> ${t(`stat_${a.status}`)}</div>
          <button class="btn btn-vams-primary btn-sm w-100 py-0" onclick="VamsAssets.openDetailModal('${this.esc(a.id)}')">${t("view")}</button>
        </div>
      `);

      marker.addTo(this.markersLayer);
    });

    const missingEl = document.getElementById("missingCoordsList");
    if (missingEl) {
      missingEl.innerHTML = missing.length
        ? `<div class="list-group list-group-flush">${missing
            .map(
              (a) => `
          <div class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-semibold">${this.esc(a.name)}</div>
              <div class="text-muted">${this.esc(a.id)}</div>
            </div>
            <button class="btn btn-outline-secondary btn-sm py-0 px-2" onclick="VamsAssets.openFormModal('${this.esc(a.id)}')">${t("edit")}</button>
          </div>`
            )
            .join("")}</div>`
        : `<p class="p-3 text-muted mb-0">${t("no_missing_coords")}</p>`;
    }
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
