/**
 * VAMS Reports & Analytics Module
 * Generates live previews, jsPDF reports, and CSV exports from actual LocalStorage records.
 */
const VamsReports = {
  init() {
    const sel = document.getElementById("reportTypeSelect");
    if (sel) sel.addEventListener("change", () => this.renderPreview());

    const pdfBtn = document.getElementById("downloadPdfBtn");
    if (pdfBtn) pdfBtn.addEventListener("click", () => this.downloadPdf());

    const assetsCsvBtn = document.getElementById("exportAssetsCsvBtn");
    if (assetsCsvBtn) assetsCsvBtn.addEventListener("click", () => this.exportAssetsCsv());

    const maintCsvBtn = document.getElementById("exportMaintCsvBtn");
    if (maintCsvBtn) maintCsvBtn.addEventListener("click", () => this.exportMaintenanceCsv());

    this.renderPreview();
  },

  buildReportData(type) {
    const assets = VamsStorage.getAssets();
    const maintenance = VamsStorage.getMaintenance();
    const settings = VamsStorage.getSettings();
    const today = new Date().toISOString().split("T")[0];

    let title = "";
    let summary = "";
    let headers = [];
    let rows = [];

    if (type === "inventory") {
      title = t("rep_inventory");
      const totalVal = assets.reduce((s, a) => s + (Number(a.estimatedValue) || 0), 0);
      summary = `${t("kpi_total_assets")}: ${assets.length} | ${t("estimated_value")}: ₹${totalVal.toLocaleString("en-IN")}`;
      headers = ["Asset ID", "Name", "Category", "Village", "Condition", "Status", "Value (INR)"];
      rows = assets.map((a) => [a.id, a.name, a.category, a.village, a.condition, a.status, Number(a.estimatedValue || 0).toLocaleString("en-IN")]);
    } else if (type === "category") {
      title = t("rep_category");
      summary = `${t("kpi_total_assets")}: ${assets.length}`;
      headers = ["Category", "Count", "Functional", "Total Value (INR)"];
      rows = VAMS_CONSTANTS.CATEGORIES.map((c) => {
        const list = assets.filter((a) => a.category === c);
        const func = list.filter((a) => a.status === "Functional").length;
        const val = list.reduce((s, a) => s + (Number(a.estimatedValue) || 0), 0);
        return [c, list.length, func, val.toLocaleString("en-IN")];
      });
    } else if (type === "condition") {
      title = t("rep_condition");
      summary = `${t("kpi_total_assets")}: ${assets.length}`;
      headers = ["Condition", "Asset Count", "Percentage"];
      rows = VAMS_CONSTANTS.CONDITIONS.map((c) => {
        const count = assets.filter((a) => a.condition === c).length;
        const pct = assets.length ? ((count / assets.length) * 100).toFixed(1) + "%" : "0%";
        return [c, count, pct];
      });
    } else if (type === "damaged") {
      title = t("rep_damaged");
      const list = assets.filter((a) => a.condition === "Critical" || a.condition === "Needs Attention" || a.status === "Damaged");
      summary = `Affected Assets: ${list.length}`;
      headers = ["Asset ID", "Name", "Category", "Location", "Condition", "Status"];
      rows = list.map((a) => [a.id, a.name, a.category, a.location, a.condition, a.status]);
    } else if (type === "maint_history") {
      title = t("rep_maint_history");
      summary = `Total Records: ${maintenance.length}`;
      headers = ["Maint ID", "Asset ID", "Type", "Scheduled", "Completed", "Priority", "Status", "Personnel"];
      rows = maintenance.map((m) => [m.id, m.assetId, m.type, m.scheduledDate, m.completionDate || "-", m.priority, m.status, m.personnel]);
    } else if (type === "maint_expenditure") {
      title = t("rep_maint_exp");
      const totalEst = maintenance.reduce((s, m) => s + (Number(m.estimatedCost) || 0), 0);
      const totalAct = maintenance.reduce((s, m) => s + (Number(m.actualCost) || 0), 0);
      summary = `Estimated Total: ₹${totalEst.toLocaleString("en-IN")} | Actual Spend: ₹${totalAct.toLocaleString("en-IN")}`;
      headers = ["Maint ID", "Asset ID", "Type", "Status", "Est. Cost (INR)", "Actual Cost (INR)"];
      rows = maintenance.map((m) => [
        m.id,
        m.assetId,
        m.type,
        m.status,
        Number(m.estimatedCost || 0).toLocaleString("en-IN"),
        Number(m.actualCost || 0).toLocaleString("en-IN")
      ]);
    } else if (type === "upcoming_inspections") {
      title = t("rep_upcoming_insp");
      const windowDays = Number(settings.inspectionAlertDays) || 14;
      const cutoffD = new Date();
      cutoffD.setDate(cutoffD.getDate() + windowDays);
      const cutoff = cutoffD.toISOString().split("T")[0];
      const list = assets.filter((a) => a.nextInspectionDate && a.nextInspectionDate <= cutoff);
      summary = `Due / Overdue Inspections: ${list.length}`;
      headers = ["Asset ID", "Name", "Location", "Last Inspection", "Next Inspection", "Flag"];
      rows = list.map((a) => [
        a.id,
        a.name,
        a.location,
        a.lastInspectionDate || "-",
        a.nextInspectionDate,
        a.nextInspectionDate < today ? "OVERDUE" : "UPCOMING"
      ]);
    }

    return { title, summary, headers, rows, settings, today };
  },

  renderPreview() {
    const type = document.getElementById("reportTypeSelect")?.value || "inventory";
    const data = this.buildReportData(type);

    const titleEl = document.getElementById("reportPreviewTitle");
    if (titleEl) titleEl.textContent = `${t("report_preview")}: ${data.title}`;

    const summaryEl = document.getElementById("reportSummaryBar");
    if (summaryEl) summaryEl.textContent = data.summary;

    const tableEl = document.getElementById("reportPreviewTable");
    if (!tableEl) return;

    const thead = `<thead class="table-light"><tr>${data.headers.map((h) => `<th>${this.esc(h)}</th>`).join("")}</tr></thead>`;
    const tbody = data.rows.length
      ? `<tbody>${data.rows
          .map((r) => `<tr>${r.map((c) => `<td>${this.esc(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody>`
      : `<tbody><tr><td colspan="${data.headers.length}" class="text-center text-muted py-3">${t("no_records")}</td></tr></tbody>`;
    tableEl.innerHTML = thead + tbody;
  },

  downloadPdf() {
    if (!window.jspdf?.jsPDF) {
      VamsApp.showToast("jsPDF library not loaded.", "danger");
      return;
    }
    const type = document.getElementById("reportTypeSelect")?.value || "inventory";
    const data = this.buildReportData(type);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: data.headers.length > 6 ? "landscape" : "portrait" });

    doc.setFontSize(15);
    doc.setTextColor(15, 45, 82);
    doc.text("VAMS - Village Asset Management System", 14, 16);

    doc.setFontSize(10);
    doc.setTextColor(80);
    doc.text(`Panchayat: ${data.settings.panchayatName} | Village: ${data.settings.villageName}`, 14, 23);
    doc.text(`Generated: ${data.today} | Academic Prototype (Fictional Data)`, 14, 29);

    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(data.title, 14, 38);

    doc.setFontSize(9);
    doc.setTextColor(60);
    doc.text(data.summary.replace(/₹/g, "INR "), 14, 44);

    doc.autoTable({
      startY: 49,
      head: [data.headers],
      body: data.rows.map((r) => r.map((c) => String(c).replace(/₹/g, "INR "))),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [15, 45, 82] }
    });

    doc.save(`VAMS-${type}-${data.today}.pdf`);
  },

  exportAssetsCsv() {
    const assets = VamsStorage.getAssets();
    const headers = [
      "ID",
      "Name",
      "Category",
      "Description",
      "Village",
      "Location",
      "Latitude",
      "Longitude",
      "InstallationDate",
      "EstimatedValue",
      "Department",
      "Condition",
      "Status",
      "LastInspectionDate",
      "NextInspectionDate"
    ];
    const rows = assets.map((a) => [
      a.id,
      a.name,
      a.category,
      a.description,
      a.village,
      a.location,
      a.lat ?? "",
      a.lng ?? "",
      a.installationDate,
      a.estimatedValue,
      a.department,
      a.condition,
      a.status,
      a.lastInspectionDate,
      a.nextInspectionDate
    ]);
    this.downloadCsv(`VAMS-Assets-${new Date().toISOString().split("T")[0]}.csv`, headers, rows);
  },

  exportMaintenanceCsv() {
    const list = VamsStorage.getMaintenance();
    const headers = [
      "MaintenanceID",
      "AssetID",
      "Type",
      "Description",
      "ReportedDate",
      "ScheduledDate",
      "CompletionDate",
      "EstimatedCost",
      "ActualCost",
      "Personnel",
      "Priority",
      "Status"
    ];
    const rows = list.map((m) => [
      m.id,
      m.assetId,
      m.type,
      m.description,
      m.reportedDate,
      m.scheduledDate,
      m.completionDate,
      m.estimatedCost,
      m.actualCost,
      m.personnel,
      m.priority,
      m.status
    ]);
    this.downloadCsv(`VAMS-Maintenance-${new Date().toISOString().split("T")[0]}.csv`, headers, rows);
  },

  downloadCsv(filename, headers, rows) {
    const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.map(csvEscape).join(","), ...rows.map((r) => r.map(csvEscape).join(","))];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
