/**
 * VAMS Asset Registry & Health Monitoring Module
 * Complete CRUD, filtering, sorting, pagination, detail view, and rule-based health monitoring.
 */
const VamsAssets = {
  currentPage: 1,
  pageSize: 8,
  pendingImageData: "",
  imageProcessingPromise: null,
  MAX_IMAGE_UPLOAD_BYTES: 5 * 1024 * 1024,
  MAX_STORED_IMAGE_CHARS: 420 * 1024,

  init() {
    this.populateSelectOptions();
    this.bindEvents();
    this.renderTable();
  },

  populateSelectOptions() {
    const fill = (id, items, prefix, includeAll = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      const current = el.value;
      let html = includeAll ? `<option value="">${t("all")}</option>` : "";
      html += items.map((v) => `<option value="${v}">${t(`${prefix}${v}`)}</option>`).join("");
      el.innerHTML = html;
      if (current && [...el.options].some((o) => o.value === current)) {
        el.value = current;
      }
    };

    fill("assetFilterCategory", VAMS_CONSTANTS.CATEGORIES, "cat_", true);
    fill("assetFilterCondition", VAMS_CONSTANTS.CONDITIONS, "cond_", true);
    fill("assetFilterStatus", VAMS_CONSTANTS.STATUSES, "stat_", true);
    fill("healthConditionFilter", VAMS_CONSTANTS.CONDITIONS, "cond_", true);

    fill("assetCategoryInput", VAMS_CONSTANTS.CATEGORIES, "cat_", false);
    fill("assetConditionInput", VAMS_CONSTANTS.CONDITIONS, "cond_", false);
    fill("assetStatusInput", VAMS_CONSTANTS.STATUSES, "stat_", false);
  },

  bindEvents() {
    const onFilterChange = () => {
      this.currentPage = 1;
      this.renderTable();
    };

    ["assetSearchInput", "assetFilterCategory", "assetFilterCondition", "assetFilterStatus", "assetSortSelect"].forEach(
      (id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener(id === "assetSearchInput" ? "input" : "change", onFilterChange);
      }
    );

    const addBtn = document.getElementById("addAssetBtn");
    if (addBtn) addBtn.addEventListener("click", () => this.openFormModal());

    const healthFilter = document.getElementById("healthConditionFilter");
    if (healthFilter) healthFilter.addEventListener("change", () => this.renderHealth());

    const imgInput = document.getElementById("assetImageInput");
    if (imgInput) {
      imgInput.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.type && !file.type.startsWith("image/")) {
          VamsApp.showToast("Please select a valid image file.", "warning");
          e.target.value = "";
          return;
        }
        if (file.size > this.MAX_IMAGE_UPLOAD_BYTES) {
          VamsApp.showToast("Image file must be under 5 MB before compression.", "warning");
          e.target.value = "";
          return;
        }
        this.imageProcessingPromise = VamsStorage.compressImageFile(file, 900, 0.72, this.MAX_IMAGE_UPLOAD_BYTES)
          .then((compressedDataUrl) => {
            if (compressedDataUrl && compressedDataUrl.length > this.MAX_STORED_IMAGE_CHARS) {
              VamsApp.showToast(t("err_storage_quota"), "warning");
              e.target.value = "";
              return;
            }
            this.pendingImageData = compressedDataUrl;
          })
          .catch((err) => {
            VamsApp.showToast(err?.message || "Unable to process selected image.", "warning");
            e.target.value = "";
          })
          .finally(() => {
            this.imageProcessingPromise = null;
          });
      });
    }

    const form = document.getElementById("assetForm");
    if (form) form.addEventListener("submit", (e) => this.handleFormSubmit(e));
  },

  getFilteredAssets() {
    const query = (document.getElementById("assetSearchInput")?.value || "").trim().toLowerCase();
    const cat = document.getElementById("assetFilterCategory")?.value || "";
    const cond = document.getElementById("assetFilterCondition")?.value || "";
    const stat = document.getElementById("assetFilterStatus")?.value || "";
    const sort = document.getElementById("assetSortSelect")?.value || "id_asc";

    let list = VamsStorage.getAssets().filter((a) => {
      if (cat && a.category !== cat) return false;
      if (cond && a.condition !== cond) return false;
      if (stat && a.status !== stat) return false;
      if (query) {
        const hay = `${a.id} ${a.name} ${a.village} ${a.location} ${a.department}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sort === "name_asc") return a.name.localeCompare(b.name);
      if (sort === "value_desc") return (Number(b.estimatedValue) || 0) - (Number(a.estimatedValue) || 0);
      if (sort === "inspection_asc") return (a.nextInspectionDate || "9999").localeCompare(b.nextInspectionDate || "9999");
      return a.id.localeCompare(b.id);
    });

    return list;
  },

  renderTable() {
    const tbody = document.getElementById("assetsTableBody");
    if (!tbody) return;
    const list = this.getFilteredAssets();
    const totalPages = Math.max(1, Math.ceil(list.length / this.pageSize));
    if (this.currentPage > totalPages) this.currentPage = totalPages;

    const start = (this.currentPage - 1) * this.pageSize;
    const pageItems = list.slice(start, start + this.pageSize);

    if (!pageItems.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">${t("no_records")}</td></tr>`;
    } else {
      tbody.innerHTML = pageItems
        .map(
          (a) => `
        <tr>
          <td class="fw-semibold text-vams-navy">${this.esc(a.id)}</td>
          <td>
            <div class="fw-semibold">${this.esc(a.name)}</div>
            <div class="text-muted" style="font-size: 0.75rem;">${this.esc(a.location)}</div>
          </td>
          <td>${t(`cat_${a.category}`)}</td>
          <td>${this.esc(a.village)}</td>
          <td><span class="badge ${this.condBadge(a.condition)}">${t(`cond_${a.condition}`)}</span></td>
          <td><span class="badge ${this.statusBadge(a.status)}">${t(`stat_${a.status}`)}</span></td>
          <td>${this.esc(a.nextInspectionDate || "—")}</td>
          <td class="text-end text-nowrap">
            <button class="btn btn-outline-primary btn-sm py-0 px-2" title="${t("view")}" onclick="VamsAssets.openDetailModal('${this.esc(a.id)}')">
              <i class="bi bi-eye"></i>
            </button>
            <button class="btn btn-outline-secondary btn-sm py-0 px-2" title="${t("edit")}" onclick="VamsAssets.openFormModal('${this.esc(a.id)}')">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-outline-danger btn-sm py-0 px-2" title="${t("delete")}" onclick="VamsAssets.confirmDelete('${this.esc(a.id)}')">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>`
        )
        .join("");
    }

    const info = document.getElementById("assetsPaginationInfo");
    if (info) {
      info.textContent = `${list.length ? start + 1 : 0}–${Math.min(start + this.pageSize, list.length)} / ${list.length}`;
    }

    const pag = document.getElementById("assetsPagination");
    if (pag) {
      let html = "";
      for (let p = 1; p <= totalPages; p++) {
        html += `<li class="page-item ${p === this.currentPage ? "active" : ""}">
          <button class="page-link" onclick="VamsAssets.goToPage(${p})">${p}</button>
        </li>`;
      }
      pag.innerHTML = html;
    }
  },

  goToPage(p) {
    this.currentPage = p;
    this.renderTable();
  },

  generateNextAssetId() {
    const assets = VamsStorage.getAssets();
    let max = 0;
    assets.forEach((a) => {
      const m = /VAMS-AST-(\d+)/i.exec(a.id);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return `VAMS-AST-${String(max + 1).padStart(3, "0")}`;
  },

  openFormModal(assetId = null) {
    const form = document.getElementById("assetForm");
    const err = document.getElementById("assetFormError");
    err.classList.add("d-none");
    form.classList.remove("was-validated");
    this.populateSelectOptions();

    const settings = VamsStorage.getSettings();
    const isEdit = Boolean(assetId);
    document.getElementById("assetEditMode").value = isEdit ? "edit" : "create";
    document.getElementById("assetFormModalTitle").textContent = isEdit ? t("edit_asset") : t("add_asset");
    document.getElementById("assetIdInput").readOnly = isEdit;
    document.getElementById("assetImageInput").value = "";
    this.imageProcessingPromise = null;

    if (isEdit) {
      const a = VamsStorage.getAssetById(assetId);
      if (!a) return;
      document.getElementById("assetIdInput").value = a.id;
      document.getElementById("assetNameInput").value = a.name;
      document.getElementById("assetCategoryInput").value = a.category;
      document.getElementById("assetVillageInput").value = a.village;
      document.getElementById("assetDeptInput").value = a.department;
      document.getElementById("assetDescInput").value = a.description || "";
      document.getElementById("assetLocationInput").value = a.location;
      document.getElementById("assetLatInput").value = a.lat ?? "";
      document.getElementById("assetLngInput").value = a.lng ?? "";
      document.getElementById("assetInstallDateInput").value = a.installationDate || "";
      document.getElementById("assetValueInput").value = a.estimatedValue ?? 0;
      document.getElementById("assetConditionInput").value = a.condition;
      document.getElementById("assetStatusInput").value = a.status;
      document.getElementById("assetLastInspInput").value = a.lastInspectionDate || "";
      document.getElementById("assetNextInspInput").value = a.nextInspectionDate || "";
      this.pendingImageData = a.image || "";
    } else {
      form.reset();
      document.getElementById("assetIdInput").value = this.generateNextAssetId();
      document.getElementById("assetVillageInput").value = settings.villageName || "Nandigrama";
      document.getElementById("assetConditionInput").value = "Good";
      document.getElementById("assetStatusInput").value = "Functional";
      this.pendingImageData = "";
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById("assetFormModal")).show();
  },

  async handleFormSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const err = document.getElementById("assetFormError");
    err.classList.add("d-none");
    form.classList.add("was-validated");

    const mode = document.getElementById("assetEditMode").value;
    const id = document.getElementById("assetIdInput").value.trim();
    const name = document.getElementById("assetNameInput").value.trim();
    const category = document.getElementById("assetCategoryInput").value;
    const village = document.getElementById("assetVillageInput").value.trim();
    const department = document.getElementById("assetDeptInput").value.trim();
    const location = document.getElementById("assetLocationInput").value.trim();
    const installationDate = document.getElementById("assetInstallDateInput").value;
    const estimatedValue = Number(document.getElementById("assetValueInput").value);

    if (!id || !name || !category || !village || !department || !location || !installationDate || isNaN(estimatedValue)) {
      err.textContent = t("err_required_fields");
      err.classList.remove("d-none");
      return;
    }

    const assets = VamsStorage.getAssets();
    if (mode === "create" && assets.some((a) => a.id.toLowerCase() === id.toLowerCase())) {
      err.textContent = t("err_duplicate_asset_id");
      err.classList.remove("d-none");
      return;
    }

    if (this.imageProcessingPromise) {
      await this.imageProcessingPromise;
    }

    const latRaw = document.getElementById("assetLatInput").value.trim();
    const lngRaw = document.getElementById("assetLngInput").value.trim();

    const record = {
      id,
      name,
      category,
      description: document.getElementById("assetDescInput").value.trim(),
      village,
      location,
      lat: latRaw !== "" ? parseFloat(latRaw) : null,
      lng: lngRaw !== "" ? parseFloat(lngRaw) : null,
      installationDate,
      estimatedValue,
      department,
      condition: document.getElementById("assetConditionInput").value,
      status: document.getElementById("assetStatusInput").value,
      lastInspectionDate: document.getElementById("assetLastInspInput").value,
      nextInspectionDate: document.getElementById("assetNextInspInput").value,
      image: this.pendingImageData || ""
    };

    if (mode === "edit") {
      const idx = assets.findIndex((a) => a.id === id);
      if (idx !== -1) assets[idx] = { ...assets[idx], ...record };
    } else {
      assets.push(record);
    }

    if (!VamsStorage.saveAssets(assets)) {
      err.textContent = t("err_storage_quota");
      err.classList.remove("d-none");
      VamsApp.showToast(t("err_storage_quota"), "danger");
      return;
    }

    bootstrap.Modal.getInstance(document.getElementById("assetFormModal")).hide();
    VamsApp.showToast(t("msg_asset_saved"), "success");
    VamsApp.refreshAll();
  },

  confirmDelete(assetId) {
    VamsApp.confirm(t("confirm_delete_asset"), () => {
      const assets = VamsStorage.getAssets().filter((a) => a.id !== assetId);
      if (!VamsStorage.saveAssets(assets)) {
        VamsApp.showToast(t("err_storage_quota"), "danger");
        return;
      }
      VamsApp.showToast(t("msg_asset_deleted"), "info");
      VamsApp.refreshAll();
    });
  },

  openDetailModal(assetId) {
    const a = VamsStorage.getAssetById(assetId);
    if (!a) return;
    const history = VamsStorage.getMaintenance().filter((m) => m.assetId === a.id);

    const body = document.getElementById("assetDetailBody");
    body.innerHTML = `
      <div class="row g-3">
        <div class="col-12 col-md-8">
          <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
            <span class="badge bg-vams-navy">${this.esc(a.id)}</span>
            <span class="badge ${this.condBadge(a.condition)}">${t(`cond_${a.condition}`)}</span>
            <span class="badge ${this.statusBadge(a.status)}">${t(`stat_${a.status}`)}</span>
          </div>
          <h5 class="fw-bold text-vams-navy">${this.esc(a.name)}</h5>
          <p class="small text-muted">${this.esc(a.description || "—")}</p>
          <div class="row g-2 small">
            <div class="col-6"><strong>${t("category")}:</strong> ${t(`cat_${a.category}`)}</div>
            <div class="col-6"><strong>${t("village")}:</strong> ${this.esc(a.village)}</div>
            <div class="col-6"><strong>${t("location")}:</strong> ${this.esc(a.location)}</div>
            <div class="col-6"><strong>${t("department")}:</strong> ${this.esc(a.department)}</div>
            <div class="col-6"><strong>${t("installation_date")}:</strong> ${this.esc(a.installationDate)}</div>
            <div class="col-6"><strong>${t("estimated_value")}:</strong> ₹${Number(a.estimatedValue || 0).toLocaleString("en-IN")}</div>
            <div class="col-6"><strong>${t("last_inspection")}:</strong> ${this.esc(a.lastInspectionDate || "—")}</div>
            <div class="col-6"><strong>${t("next_inspection")}:</strong> ${this.esc(a.nextInspectionDate || "—")}</div>
            <div class="col-12"><strong>GPS (Fictional):</strong> ${a.lat !== null && a.lng !== null ? `${a.lat}, ${a.lng}` : "Not Set"}</div>
          </div>
        </div>
        <div class="col-12 col-md-4 text-center">
          <div class="border rounded p-2 bg-light">
            <div id="detailQrContainer" class="vams-qr-box mb-2"></div>
            <div class="small fw-semibold">${this.esc(a.id)}</div>
            <button class="btn btn-outline-primary btn-sm mt-2" onclick="VamsQR.openForAsset('${this.esc(a.id)}')">
              <i class="bi bi-qr-code me-1"></i>${t("nav_qr")}
            </button>
          </div>
          ${a.image ? `<img src="${a.image}" alt="${this.esc(a.name)}" class="img-fluid rounded mt-2 border" style="max-height:140px;">` : ""}
        </div>
      </div>
      <hr>
      <h6 class="fw-semibold text-vams-navy">${t("rep_maint_history")} (${history.length})</h6>
      ${
        history.length
          ? `<div class="table-responsive"><table class="table table-sm table-bordered small mb-0">
              <thead class="table-light"><tr><th>${t("maint_id")}</th><th>${t("maint_type")}</th><th>${t("scheduled_date")}</th><th>${t("status")}</th><th>${t("actual_cost")}</th></tr></thead>
              <tbody>${history
                .map(
                  (m) => `<tr><td>${this.esc(m.id)}</td><td>${t(`mtype_${m.type}`)}</td><td>${this.esc(m.scheduledDate)}</td><td>${t(`mstat_${m.status}`)}</td><td>₹${Number(m.actualCost || m.estimatedCost || 0).toLocaleString("en-IN")}</td></tr>`
                )
                .join("")}</tbody>
            </table></div>`
          : `<p class="small text-muted mb-0">${t("no_records")}</p>`
      }
    `;

    bootstrap.Modal.getOrCreateInstance(document.getElementById("assetDetailModal")).show();
    if (typeof VamsQR !== "undefined") {
      VamsQR.renderQrCode("detailQrContainer", a.id, 120);
    }
  },

  renderHealth() {
    const assets = VamsStorage.getAssets();
    const today = new Date().toISOString().split("T")[0];
    const filterCond = document.getElementById("healthConditionFilter")?.value || "";

    const summaryEl = document.getElementById("healthSummaryCards");
    if (summaryEl) {
      summaryEl.innerHTML = VAMS_CONSTANTS.CONDITIONS.map((c) => {
        const count = assets.filter((a) => a.condition === c).length;
        return `
          <div class="col-6 col-md-3">
            <div class="card vams-card h-100">
              <div class="card-body py-3">
                <span class="badge ${this.condBadge(c)} mb-2">${t(`cond_${c}`)}</span>
                <div class="fs-3 fw-bold text-vams-navy">${count}</div>
              </div>
            </div>
          </div>`;
      }).join("");
    }

    const filtered = assets.filter((a) => !filterCond || a.condition === filterCond);
    const tbody = document.getElementById("healthTableBody");
    if (!tbody) return;

    tbody.innerHTML = filtered.length
      ? filtered
          .map((a) => {
            const isOverdue = Boolean(a.nextInspectionDate && a.nextInspectionDate < today);
            let actionKey = "act_good";
            if (a.condition === "Critical") actionKey = "act_critical";
            else if (isOverdue) actionKey = "act_overdue";
            else if (a.condition === "Needs Attention") actionKey = "act_needs_attention";
            else if (a.condition === "Excellent") actionKey = "act_excellent";

            return `
              <tr class="${a.condition === "Critical" ? "table-danger" : isOverdue ? "table-warning" : ""}">
                <td class="fw-semibold">${this.esc(a.id)}</td>
                <td>${this.esc(a.name)}</td>
                <td><span class="badge ${this.condBadge(a.condition)}">${t(`cond_${a.condition}`)}</span></td>
                <td>${this.esc(a.lastInspectionDate || "—")}</td>
                <td>
                  ${this.esc(a.nextInspectionDate || "—")}
                  ${isOverdue ? `<span class="badge bg-danger ms-1">${t("overdue_badge")}</span>` : ""}
                </td>
                <td>${t(actionKey)}</td>
                <td class="text-end">
                  <button class="btn btn-outline-primary btn-sm py-0 px-2" onclick="VamsAssets.openDetailModal('${this.esc(a.id)}')">${t("view")}</button>
                </td>
              </tr>`;
          })
          .join("")
      : `<tr><td colspan="7" class="text-center text-muted py-4">${t("no_records")}</td></tr>`;
  },

  condBadge(cond) {
    if (cond === "Excellent") return "badge-condition-excellent";
    if (cond === "Good") return "badge-condition-good";
    if (cond === "Needs Attention") return "badge-condition-needs";
    return "badge-condition-critical";
  },

  statusBadge(stat) {
    if (stat === "Functional") return "badge-status-functional";
    if (stat === "Under Maintenance") return "badge-status-maintenance";
    if (stat === "Damaged") return "badge-status-damaged";
    return "badge-status-inactive";
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
