/**
 * VAMS Maintenance Management Module
 * Full CRUD, filtering, and automatic asset status/condition synchronization on completion.
 */
const VamsMaintenance = {
  init() {
    this.populateSelectOptions();
    this.bindEvents();
    this.renderTable();
  },

  populateSelectOptions() {
    const fill = (id, items, prefix, includeAll = false) => {
      const el = document.getElementById(id);
      if (!el) return;
      const cur = el.value;
      let html = includeAll ? `<option value="">${t("all")}</option>` : "";
      html += items.map((v) => `<option value="${v}">${t(`${prefix}${v}`)}</option>`).join("");
      el.innerHTML = html;
      if (cur && [...el.options].some((o) => o.value === cur)) el.value = cur;
    };

    fill("maintFilterStatus", VAMS_CONSTANTS.MAINT_STATUSES, "mstat_", true);
    fill("maintFilterPriority", VAMS_CONSTANTS.PRIORITIES, "prio_", true);
    fill("maintTypeInput", VAMS_CONSTANTS.MAINT_TYPES, "mtype_", false);
    fill("maintPriorityInput", VAMS_CONSTANTS.PRIORITIES, "prio_", false);
    fill("maintStatusInput", VAMS_CONSTANTS.MAINT_STATUSES, "mstat_", false);

    const assetSel = document.getElementById("maintAssetInput");
    if (assetSel) {
      const cur = assetSel.value;
      const assets = VamsStorage.getAssets();
      assetSel.innerHTML = assets
        .map((a) => `<option value="${this.esc(a.id)}">${this.esc(a.id)} — ${this.esc(a.name)}</option>`)
        .join("");
      if (cur && [...assetSel.options].some((o) => o.value === cur)) assetSel.value = cur;
    }
  },

  bindEvents() {
    ["maintSearchInput", "maintFilterStatus", "maintFilterPriority"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener(id === "maintSearchInput" ? "input" : "change", () => this.renderTable());
      }
    });

    const addBtn = document.getElementById("addMaintenanceBtn");
    if (addBtn) addBtn.addEventListener("click", () => this.openFormModal());

    const form = document.getElementById("maintenanceForm");
    if (form) form.addEventListener("submit", (e) => this.handleFormSubmit(e));
  },

  renderTable() {
    const tbody = document.getElementById("maintenanceTableBody");
    if (!tbody) return;

    const query = (document.getElementById("maintSearchInput")?.value || "").trim().toLowerCase();
    const stat = document.getElementById("maintFilterStatus")?.value || "";
    const prio = document.getElementById("maintFilterPriority")?.value || "";

    const assets = VamsStorage.getAssets();
    const assetMap = Object.fromEntries(assets.map((a) => [a.id, a]));

    const list = VamsStorage.getMaintenance().filter((m) => {
      if (stat && m.status !== stat) return false;
      if (prio && m.priority !== prio) return false;
      if (query) {
        const aName = assetMap[m.assetId]?.name || "";
        const hay = `${m.id} ${m.assetId} ${aName} ${m.personnel} ${m.description}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">${t("no_records")}</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((m) => {
        const assetName = assetMap[m.assetId]?.name || m.assetId;
        const cost = Number(m.actualCost) > 0 ? m.actualCost : m.estimatedCost;
        return `
        <tr>
          <td class="fw-semibold text-vams-navy">${this.esc(m.id)}</td>
          <td>
            <div class="fw-semibold">${this.esc(assetName)}</div>
            <div class="text-muted" style="font-size: 0.75rem;">${this.esc(m.assetId)}</div>
          </td>
          <td>${t(`mtype_${m.type}`)}</td>
          <td>${this.esc(m.scheduledDate)}</td>
          <td><span class="badge ${this.prioBadge(m.priority)}">${t(`prio_${m.priority}`)}</span></td>
          <td><span class="badge ${this.statBadge(m.status)}">${t(`mstat_${m.status}`)}</span></td>
          <td>₹${Number(cost || 0).toLocaleString("en-IN")}</td>
          <td class="text-end text-nowrap">
            <button class="btn btn-outline-secondary btn-sm py-0 px-2" title="${t("edit")}" onclick="VamsMaintenance.openFormModal('${this.esc(m.id)}')">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-outline-danger btn-sm py-0 px-2" title="${t("delete")}" onclick="VamsMaintenance.confirmDelete('${this.esc(m.id)}')">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>`;
      })
      .join("");
  },

  generateNextMaintId() {
    const list = VamsStorage.getMaintenance();
    let max = 0;
    list.forEach((m) => {
      const match = /MNT-\d{4}-(\d+)/i.exec(m.id);
      if (match) max = Math.max(max, parseInt(match[1], 10));
    });
    const yr = new Date().getFullYear();
    return `MNT-${yr}-${String(max + 1).padStart(3, "0")}`;
  },

  openFormModal(maintId = null) {
    this.populateSelectOptions();
    const form = document.getElementById("maintenanceForm");
    const err = document.getElementById("maintFormError");
    err.classList.add("d-none");
    form.classList.remove("was-validated");

    const isEdit = Boolean(maintId);
    document.getElementById("maintEditMode").value = isEdit ? "edit" : "create";
    document.getElementById("maintenanceFormModalTitle").textContent = isEdit
      ? t("edit_maintenance")
      : t("add_maintenance");
    document.getElementById("maintIdInput").readOnly = isEdit;

    if (isEdit) {
      const m = VamsStorage.getMaintenance().find((x) => x.id === maintId);
      if (!m) return;
      document.getElementById("maintIdInput").value = m.id;
      document.getElementById("maintAssetInput").value = m.assetId;
      document.getElementById("maintTypeInput").value = m.type;
      document.getElementById("maintPriorityInput").value = m.priority;
      document.getElementById("maintStatusInput").value = m.status;
      document.getElementById("maintDescInput").value = m.description;
      document.getElementById("maintReportedInput").value = m.reportedDate;
      document.getElementById("maintScheduledInput").value = m.scheduledDate;
      document.getElementById("maintCompletedInput").value = m.completionDate || "";
      document.getElementById("maintEstCostInput").value = m.estimatedCost ?? 0;
      document.getElementById("maintActualCostInput").value = m.actualCost ?? 0;
      document.getElementById("maintPersonnelInput").value = m.personnel;
    } else {
      form.reset();
      const today = new Date().toISOString().split("T")[0];
      document.getElementById("maintIdInput").value = this.generateNextMaintId();
      document.getElementById("maintReportedInput").value = today;
      document.getElementById("maintScheduledInput").value = today;
      document.getElementById("maintPriorityInput").value = "Medium";
      document.getElementById("maintStatusInput").value = "Pending";
      document.getElementById("maintActualCostInput").value = 0;
    }

    bootstrap.Modal.getOrCreateInstance(document.getElementById("maintenanceFormModal")).show();
  },

  handleFormSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const err = document.getElementById("maintFormError");
    err.classList.add("d-none");
    form.classList.add("was-validated");

    const mode = document.getElementById("maintEditMode").value;
    const id = document.getElementById("maintIdInput").value.trim();
    const assetId = document.getElementById("maintAssetInput").value;
    const type = document.getElementById("maintTypeInput").value;
    const priority = document.getElementById("maintPriorityInput").value;
    const status = document.getElementById("maintStatusInput").value;
    const description = document.getElementById("maintDescInput").value.trim();
    const reportedDate = document.getElementById("maintReportedInput").value;
    const scheduledDate = document.getElementById("maintScheduledInput").value;
    const completionDate = document.getElementById("maintCompletedInput").value;
    const estimatedCost = Number(document.getElementById("maintEstCostInput").value);
    const actualCost = Number(document.getElementById("maintActualCostInput").value) || 0;
    const personnel = document.getElementById("maintPersonnelInput").value.trim();

    if (!id || !assetId || !description || !reportedDate || !scheduledDate || !personnel || isNaN(estimatedCost)) {
      err.textContent = t("err_required_fields");
      err.classList.remove("d-none");
      return;
    }

    const list = VamsStorage.getMaintenance();
    if (mode === "create" && list.some((m) => m.id.toLowerCase() === id.toLowerCase())) {
      err.textContent = t("err_duplicate_maint_id");
      err.classList.remove("d-none");
      return;
    }

    const finalCompletion = status === "Completed" && !completionDate
      ? new Date().toISOString().split("T")[0]
      : completionDate;

    const record = {
      id,
      assetId,
      type,
      description,
      reportedDate,
      scheduledDate,
      completionDate: finalCompletion,
      estimatedCost,
      actualCost,
      personnel,
      priority,
      status
    };

    if (mode === "edit") {
      const idx = list.findIndex((m) => m.id === id);
      if (idx !== -1) list[idx] = record;
    } else {
      list.push(record);
    }

    VamsStorage.saveMaintenance(list);

    // Sync associated asset status/condition when maintenance is Completed or In Progress
    let synced = false;
    const assets = VamsStorage.getAssets();
    const assetIdx = assets.findIndex((a) => a.id === assetId);
    if (assetIdx !== -1) {
      const asset = assets[assetIdx];
      if (status === "Completed") {
        if (asset.status === "Under Maintenance" || asset.status === "Damaged") {
          asset.status = "Functional";
        }
        if (
          (type === "Repair" || type === "Replacement" || type === "Emergency Maintenance" || type === "Preventive Maintenance") &&
          (asset.condition === "Critical" || asset.condition === "Needs Attention")
        ) {
          asset.condition = "Good";
        }
        if (type === "Inspection" || type === "Preventive Maintenance") {
          asset.lastInspectionDate = finalCompletion;
        }
        assets[assetIdx] = asset;
        VamsStorage.saveAssets(assets);
        synced = true;
      } else if (status === "In Progress" && asset.status === "Functional") {
        asset.status = "Under Maintenance";
        assets[assetIdx] = asset;
        VamsStorage.saveAssets(assets);
      }
    }

    bootstrap.Modal.getInstance(document.getElementById("maintenanceFormModal")).hide();
    VamsApp.showToast(synced ? t("msg_maint_completed_sync") : t("msg_maint_saved"), "success");
    VamsApp.refreshAll();
  },

  confirmDelete(maintId) {
    VamsApp.confirm(t("confirm_delete_maint"), () => {
      const list = VamsStorage.getMaintenance().filter((m) => m.id !== maintId);
      VamsStorage.saveMaintenance(list);
      VamsApp.refreshAll();
    });
  },

  prioBadge(p) {
    if (p === "Urgent") return "bg-danger";
    if (p === "High") return "bg-warning text-dark";
    if (p === "Medium") return "bg-info text-dark";
    return "bg-secondary";
  },

  statBadge(s) {
    if (s === "Completed") return "bg-success";
    if (s === "In Progress") return "bg-primary";
    if (s === "Scheduled") return "bg-info text-dark";
    return "bg-warning text-dark";
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
