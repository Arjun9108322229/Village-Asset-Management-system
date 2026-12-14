/**
 * VAMS Data Import Module
 * Supports CSV and JSON import with field validation, duplicate detection,
 * LGD code verification, preview, and classified import summary.
 *
 * Required columns (CSV / JSON keys):
 *   ID, Name, Category, Village, State, District, SubDistrict, Location,
 *   Condition, Status, VerificationStatus
 *   Optional: LGDVillageCode, LGDDistrictCode, LGDStateCode, LGDSubDistrictCode,
 *             Latitude, Longitude, InstallationDate, EstimatedValue, Department,
 *             Description, LastInspectionDate, NextInspectionDate,
 *             SourceOrg, SourceUrl, DatasetName, RetrievalDate,
 *             ProjectID, CompletionStatus
 */
const VamsImport = {
  REQUIRED_FIELDS: ["ID", "Name", "Category", "Village", "State", "Location", "Condition", "Status", "VerificationStatus"],
  VALID_CATEGORIES: new Set(VAMS_CONSTANTS.CATEGORIES),
  VALID_CONDITIONS: new Set(VAMS_CONSTANTS.CONDITIONS),
  VALID_STATUSES: new Set(VAMS_CONSTANTS.STATUSES),
  VALID_VERIF: new Set(["VERIFIED_OFFICIAL", "DEMONSTRATION", "UNVERIFIED"]),

  pendingRows: [],

  init() {
    document.getElementById("importFileInput")?.addEventListener("change", (e) => this.handleFileSelect(e));
    document.getElementById("importConfirmBtn")?.addEventListener("click", () => this.confirmImport());
    document.getElementById("downloadAssetTemplateBtn")?.addEventListener("click", () => this.downloadTemplate());
    this.renderHistory();
    this.renderSources();
  },

  handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target.result;
      try {
        if (file.name.toLowerCase().endsWith(".json")) {
          this.parseJson(text);
        } else {
          this.parseCsv(text);
        }
      } catch (err) {
        this.showImportStatus(`Parse error: ${err.message}`, "danger");
      }
    };
    reader.readAsText(file, "utf-8");
  },

  parseCsv(text) {
    // Strip UTF-8 BOM if present
    const clean = text.replace(/^\uFEFF/, "");
    const lines = clean.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) { this.showImportStatus("CSV has no data rows.", "warning"); return; }

    const headers = this.splitCsvRow(lines[0]);
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const vals = this.splitCsvRow(lines[i]);
      const obj = {};
      headers.forEach((h, idx) => { obj[h.trim()] = (vals[idx] ?? "").trim(); });
      rows.push(obj);
    }
    this.preview(rows);
  },

  splitCsvRow(line) {
    const result = [];
    let cur = "";
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') { cur += '"'; i++; }
        else { inQuote = !inQuote; }
      } else if (ch === "," && !inQuote) {
        result.push(cur); cur = "";
      } else {
        cur += ch;
      }
    }
    result.push(cur);
    return result;
  },

  parseJson(text) {
    const data = JSON.parse(text);
    const rows = Array.isArray(data) ? data : data.assets || data.records || Object.values(data);
    this.preview(rows);
  },

  isValidIsoDate(value) {
    const str = String(value || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const [y, m, d] = str.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  },

  validateDates(row) {
    const warnings = [];
    const dateFields = ["InstallationDate", "LastInspectionDate", "NextInspectionDate", "RetrievalDate"];
    const validDates = {};

    dateFields.forEach((field) => {
      const val = String(row[field] || "").trim();
      if (!val) return;
      if (!this.isValidIsoDate(val)) {
        warnings.push(`Invalid ISO date in ${field}: "${val}" (expected YYYY-MM-DD)`);
      } else {
        validDates[field] = val;
      }
    });

    if (
      validDates.LastInspectionDate &&
      validDates.NextInspectionDate &&
      validDates.NextInspectionDate < validDates.LastInspectionDate
    ) {
      warnings.push(
        `NextInspectionDate (${validDates.NextInspectionDate}) is earlier than LastInspectionDate (${validDates.LastInspectionDate})`
      );
    }

    if (
      validDates.InstallationDate &&
      validDates.LastInspectionDate &&
      validDates.LastInspectionDate < validDates.InstallationDate
    ) {
      warnings.push(
        `LastInspectionDate (${validDates.LastInspectionDate}) is earlier than InstallationDate (${validDates.InstallationDate})`
      );
    }

    if (
      validDates.InstallationDate &&
      validDates.NextInspectionDate &&
      validDates.NextInspectionDate < validDates.InstallationDate
    ) {
      warnings.push(
        `NextInspectionDate (${validDates.NextInspectionDate}) is earlier than InstallationDate (${validDates.InstallationDate})`
      );
    }

    return warnings;
  },

  preview(rows) {
    const existing = VamsStorage.getAssets();
    const existingIds = new Set(existing.map((a) => a.id.toLowerCase()));
    const lgdSet = new Set((window.VAMS_OFFICIAL_VILLAGES || []).map((v) => v.lgdCode));

    const valid = [], rejected = [];

    rows.forEach((row, idx) => {
      const errors = [];
      const id = String(row.ID || "").trim();
      const name = String(row.Name || "").trim();
      const cat = String(row.Category || "").trim();
      const cond = String(row.Condition || "").trim();
      const stat = String(row.Status || "").trim();
      const verif = String(row.VerificationStatus || "DEMONSTRATION").trim();

      this.REQUIRED_FIELDS.forEach((f) => { if (!row[f] || !String(row[f]).trim()) errors.push(`Missing: ${f}`); });
      if (id && existingIds.has(id.toLowerCase())) errors.push(`Duplicate ID: ${id}`);
      if (cat && !this.VALID_CATEGORIES.has(cat)) errors.push(`Unknown category: ${cat}`);
      if (cond && !this.VALID_CONDITIONS.has(cond)) errors.push(`Unknown condition: ${cond}`);
      if (stat && !this.VALID_STATUSES.has(stat)) errors.push(`Unknown status: ${stat}`);
      if (verif && !this.VALID_VERIF.has(verif)) errors.push(`Unknown verificationStatus: ${verif}`);

      const lgdCode = String(row.LGDVillageCode || "").trim();
      const lgdValid = !lgdCode || lgdSet.has(lgdCode);
      if (lgdCode && !lgdValid) errors.push(`LGD code ${lgdCode} not found in bundled LGD dataset`);

      const warnings = this.validateDates(row);

      if (errors.length) {
        rejected.push({ row: idx + 2, id, name, errors });
      } else {
        valid.push({ row, lgdValid, verif, warnings });
      }
    });

    this.pendingRows = valid;
    this.renderPreview(valid, rejected);
  },

  renderPreview(valid, rejected) {
    const el = document.getElementById("importPreviewArea");
    if (!el) return;

    const official = valid.filter((r) => r.verif === "VERIFIED_OFFICIAL").length;
    const demo = valid.filter((r) => r.verif === "DEMONSTRATION").length;
    const unverif = valid.filter((r) => r.verif === "UNVERIFIED").length;
    const flagged = valid.filter((r) => r.warnings && r.warnings.length > 0);

    el.innerHTML = `
      <div class="alert alert-info small mb-3">
        <strong>Import Preview:</strong>
        ${valid.length} valid row(s) ready —
        <span class="badge bg-success">${official} Verified Official</span>
        <span class="badge bg-secondary">${demo} Demonstration</span>
        <span class="badge bg-warning text-dark">${unverif} Unverified</span>
        ${flagged.length ? `<span class="badge bg-warning text-dark border border-dark">${flagged.length} Date Warning(s)</span>` : ""}
        &nbsp;|&nbsp;
        <span class="badge bg-danger">${rejected.length} Rejected</span>
      </div>
      ${valid.length ? `
        <div class="table-responsive mb-3">
          <table class="table table-sm table-bordered small">
            <thead class="table-light">
              <tr><th>ID</th><th>Name</th><th>Category</th><th>Village</th><th>LGD Code</th><th>Classification</th><th>Warnings</th></tr>
            </thead>
            <tbody>
              ${valid.slice(0, 50).map((r) => `
                <tr class="${r.warnings.length ? "table-warning" : ""}">
                  <td>${this.esc(r.row.ID)}</td>
                  <td>${this.esc(r.row.Name)}</td>
                  <td>${this.esc(r.row.Category)}</td>
                  <td>${this.esc(r.row.Village)}</td>
                  <td>${this.esc(r.row.LGDVillageCode || "—")}</td>
                  <td><span class="badge ${this.verifBadge(r.verif)}">${r.verif}</span></td>
                  <td>${r.warnings.length ? r.warnings.map((w) => `<span class="badge bg-warning text-dark me-1">${this.esc(w)}</span>`).join("") : `<span class="text-muted">—</span>`}</td>
                </tr>`).join("")}
            </tbody>
          </table>
          ${valid.length > 50 ? `<p class="text-muted small">Showing 50 of ${valid.length} valid rows.</p>` : ""}
        </div>` : ""}
      ${flagged.length ? `
        <div class="alert alert-warning small mb-3">
          <i class="bi bi-exclamation-triangle me-1"></i>
          <strong>${flagged.length} valid record(s) have date warnings</strong> (they can still be imported, or you can correct the dates before importing).
        </div>` : ""}
      ${rejected.length ? `
        <div class="card border-danger mb-3">
          <div class="card-header bg-danger text-white small fw-semibold">Rejected Records (${rejected.length})</div>
          <div class="table-responsive">
            <table class="table table-sm mb-0 small">
              <thead class="table-light"><tr><th>CSV Row</th><th>ID</th><th>Reason(s)</th></tr></thead>
              <tbody>
                ${rejected.map((r) => `<tr><td>${r.row}</td><td>${this.esc(r.id)}</td><td>${r.errors.map((e) => `<span class="badge bg-warning text-dark me-1">${this.esc(e)}</span>`).join("")}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>` : ""}
      ${valid.length ? `
        <button class="btn btn-vams-primary btn-sm" id="importConfirmBtn">
          <i class="bi bi-cloud-upload me-1"></i>Import ${valid.length} Record(s) into VAMS
        </button>` : ""}
    `;

    document.getElementById("importConfirmBtn")?.addEventListener("click", () => this.confirmImport());
  },

  confirmImport() {
    if (!this.pendingRows.length) return;
    const assets = VamsStorage.getAssets();
    const existingIds = new Set(assets.map((a) => a.id.toLowerCase()));
    let imported = 0, skipped = 0;

    this.pendingRows.forEach(({ row, verif }) => {
      const id = String(row.ID || "").trim();
      if (existingIds.has(id.toLowerCase())) { skipped++; return; }
      assets.push({
        id,
        name: row.Name,
        category: row.Category,
        description: row.Description || "",
        village: row.Village,
        location: row.Location || "",
        lat: row.Latitude ? parseFloat(row.Latitude) : null,
        lng: row.Longitude ? parseFloat(row.Longitude) : null,
        installationDate: row.InstallationDate || "",
        estimatedValue: row.EstimatedValue ? Number(row.EstimatedValue) : 0,
        department: row.Department || "",
        condition: row.Condition,
        status: row.Status,
        lastInspectionDate: row.LastInspectionDate || "",
        nextInspectionDate: row.NextInspectionDate || "",
        image: "",
        // Extended geography / provenance fields
        state: row.State || "",
        stateCode: row.LGDStateCode || row.StateCode || "",
        district: row.District || "",
        districtCode: row.LGDDistrictCode || row.DistrictCode || "",
        subdistrict: row.SubDistrict || "",
        subdistrictCode: row.LGDSubDistrictCode || row.SubDistrictCode || "",
        lgdCode: row.LGDVillageCode || "",
        dataClassification: verif,
        sourceOrg: row.SourceOrg || "Manual Import",
        sourceUrl: row.SourceUrl || "",
        datasetName: row.DatasetName || "",
        retrievalDate: row.RetrievalDate || new Date().toISOString().split("T")[0],
        projectId: row.ProjectID || "",
        completionStatus: row.CompletionStatus || ""
      });
      existingIds.add(id.toLowerCase());
      imported++;
    });

    if (!VamsStorage.saveAssets(assets)) {
      VamsApp.showToast(t("err_storage_quota"), "danger");
      this.showImportStatus(t("err_storage_quota"), "danger");
      return;
    }

    VamsStorage.addImportRecord({
      date: new Date().toISOString(),
      imported,
      skipped,
      total: this.pendingRows.length
    });

    this.pendingRows = [];
    document.getElementById("importPreviewArea").innerHTML = `
      <div class="alert alert-success"><i class="bi bi-check-circle me-2"></i>Imported <strong>${imported}</strong> record(s). Skipped <strong>${skipped}</strong> duplicates.</div>`;

    VamsApp.showToast(`Imported ${imported} records.`, "success");
    VamsApp.refreshAll();
    this.renderHistory();
  },

  renderHistory() {
    const el = document.getElementById("importHistoryList");
    if (!el) return;
    const history = VamsStorage.getImportHistory();
    if (!history.length) { el.innerHTML = `<p class="text-muted small p-3 mb-0">No imports yet.</p>`; return; }
    el.innerHTML = history.map((h) => `
      <div class="list-group-item small">
        <div class="fw-semibold">${new Date(h.date).toLocaleString()}</div>
        <div class="text-muted">Imported: ${h.imported} | Skipped: ${h.skipped} | Total: ${h.total}</div>
      </div>`).join("");
  },

  renderSources() {
    const el = document.getElementById("dataSourcesList");
    if (!el) return;
    const sources = window.VAMS_DATA_SOURCES || [];
    el.innerHTML = sources.map((s) => `
      <div class="card vams-card mb-3">
        <div class="card-header bg-white d-flex justify-content-between align-items-center">
          <span class="fw-semibold text-vams-navy small">${this.esc(s.name)}</span>
          <span class="badge ${this.dsStatusBadge(s.verificationStatus)}">${s.verificationStatus}</span>
        </div>
        <div class="card-body small">
          <div class="mb-1"><strong>Organization:</strong> ${this.esc(s.organization)}</div>
          <div class="mb-1"><strong>URL:</strong> <a href="${this.esc(s.url)}" target="_blank" rel="noopener">${this.esc(s.url)}</a></div>
          <div class="mb-1"><strong>Format:</strong> ${this.esc(s.formatAvailable)}</div>
          <div class="mb-1"><strong>Records Included:</strong> ${s.recordsIncluded.toLocaleString()}</div>
          <div class="mb-1"><strong>Retrieved:</strong> ${s.retrievalDate}</div>
          <div class="text-muted mt-2">${this.esc(s.notes)}</div>
        </div>
      </div>`).join("");
  },

  downloadTemplate() {
    const url = "assets/data/import_template_assets.csv";
    const a = document.createElement("a");
    a.href = url; a.download = "VAMS_import_template.csv"; a.click();
  },

  verifBadge(v) {
    if (v === "VERIFIED_OFFICIAL") return "bg-success";
    if (v === "UNVERIFIED") return "bg-warning text-dark";
    return "bg-secondary";
  },

  dsStatusBadge(v) {
    if (v === "VERIFIED_OFFICIAL") return "bg-success";
    if (v === "INACCESSIBLE_PUBLIC") return "bg-danger";
    if (v === "ACCESSIBLE_CAPTCHA_GATED") return "bg-warning text-dark";
    return "bg-secondary";
  },

  showImportStatus(msg, type) {
    const el = document.getElementById("importPreviewArea");
    if (el) el.innerHTML = `<div class="alert alert-${type} small">${this.esc(msg)}</div>`;
  },

  esc(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
};
