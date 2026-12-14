/**
 * VAMS Dashboard Module
 * Computes dynamic KPIs, Chart.js visualizations, and activity/alert lists.
 */
const VamsDashboard = {
  charts: {
    category: null,
    condition: null,
    expenditure: null
  },

  render() {
    const assets = VamsStorage.getAssets();
    const maintenance = VamsStorage.getMaintenance();
    const settings = VamsStorage.getSettings();

    this.renderKpis(assets, maintenance);
    this.renderCharts(assets, maintenance);
    this.renderLists(assets, maintenance, settings);
  },

  renderKpis(assets, maintenance) {
    const total = assets.length;
    const functional = assets.filter((a) => a.status === "Functional").length;
    const repairNeeded = assets.filter(
      (a) => a.condition === "Needs Attention" || a.status === "Damaged"
    ).length;
    const underMaint = assets.filter((a) => a.status === "Under Maintenance").length;
    const critical = assets.filter((a) => a.condition === "Critical").length;
    const totalSpend = maintenance.reduce((sum, m) => sum + (Number(m.actualCost) || 0), 0);

    const kpis = [
      { label: t("kpi_total_assets"), value: total, icon: "bi-building", cls: "" },
      { label: t("kpi_functional_assets"), value: functional, icon: "bi-check-circle", cls: "kpi-green" },
      { label: t("kpi_repair_needed"), value: repairNeeded, icon: "bi-wrench-adjustable", cls: "kpi-saffron" },
      { label: t("kpi_under_maintenance"), value: underMaint, icon: "bi-tools", cls: "kpi-info" },
      { label: t("kpi_critical_assets"), value: critical, icon: "bi-exclamation-octagon", cls: "kpi-danger" },
      {
        label: t("kpi_total_expenditure"),
        value: `₹${totalSpend.toLocaleString("en-IN")}`,
        icon: "bi-currency-rupee",
        cls: ""
      }
    ];

    const row = document.getElementById("dashboardKpiRow");
    if (!row) return;
    row.innerHTML = kpis
      .map(
        (k) => `
      <div class="col-6 col-md-4 col-xl-2">
        <div class="card vams-card vams-kpi-card ${k.cls} h-100">
          <div class="card-body py-3 px-3">
            <div class="d-flex justify-content-between align-items-start">
              <div class="small text-muted fw-semibold lh-sm">${k.label}</div>
              <i class="bi ${k.icon} text-vams-navy opacity-75"></i>
            </div>
            <div class="fs-4 fw-bold text-vams-navy mt-2">${k.value}</div>
          </div>
        </div>
      </div>`
      )
      .join("");
  },

  renderCharts(assets, maintenance) {
    if (typeof Chart === "undefined") return;

    // 1. Category Distribution
    const catCounts = {};
    VAMS_CONSTANTS.CATEGORIES.forEach((c) => (catCounts[c] = 0));
    assets.forEach((a) => {
      catCounts[a.category] = (catCounts[a.category] || 0) + 1;
    });

    const catCtx = document.getElementById("categoryChart");
    if (catCtx) {
      if (this.charts.category) this.charts.category.destroy();
      this.charts.category = new Chart(catCtx, {
        type: "bar",
        data: {
          labels: Object.keys(catCounts).map((c) => t(`cat_${c}`)),
          datasets: [
            {
              label: t("kpi_total_assets"),
              data: Object.values(catCounts),
              backgroundColor: "#0f2d52",
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
        }
      });
    }

    // 2. Condition Doughnut
    const condCounts = VAMS_CONSTANTS.CONDITIONS.map(
      (cond) => assets.filter((a) => a.condition === cond).length
    );
    const condCtx = document.getElementById("conditionChart");
    if (condCtx) {
      if (this.charts.condition) this.charts.condition.destroy();
      this.charts.condition = new Chart(condCtx, {
        type: "doughnut",
        data: {
          labels: VAMS_CONSTANTS.CONDITIONS.map((c) => t(`cond_${c}`)),
          datasets: [
            {
              data: condCounts,
              backgroundColor: ["#198754", "#0d6efd", "#ffc107", "#dc3545"]
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom", labels: { boxWidth: 12 } } }
        }
      });
    }

    // 3. Monthly Maintenance Expenditure
    const monthlyMap = {};
    maintenance.forEach((m) => {
      const dateStr = m.completionDate || m.scheduledDate || m.reportedDate;
      const cost = Number(m.actualCost) || 0;
      if (!dateStr || cost <= 0) return;
      const ym = dateStr.slice(0, 7);
      monthlyMap[ym] = (monthlyMap[ym] || 0) + cost;
    });
    const sortedMonths = Object.keys(monthlyMap).sort();

    const expCtx = document.getElementById("expenditureChart");
    if (expCtx) {
      if (this.charts.expenditure) this.charts.expenditure.destroy();
      this.charts.expenditure = new Chart(expCtx, {
        type: "bar",
        data: {
          labels: sortedMonths.length ? sortedMonths : ["No Spend"],
          datasets: [
            {
              label: "₹",
              data: sortedMonths.length ? sortedMonths.map((m) => monthlyMap[m]) : [0],
              backgroundColor: "#138808",
              borderRadius: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } }
        }
      });
    }
  },

  renderLists(assets, maintenance, settings) {
    // Recent assets (latest 5 by array end / installation)
    const recentAssets = [...assets].slice(-5).reverse();
    const recentAssetsEl = document.getElementById("recentAssetsList");
    if (recentAssetsEl) {
      recentAssetsEl.innerHTML = recentAssets.length
        ? `<div class="list-group list-group-flush small">${recentAssets
            .map(
              (a) => `
          <div class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-semibold">${this.esc(a.name)}</div>
              <div class="text-muted">${this.esc(a.id)} • ${t(`cat_${a.category}`)}</div>
            </div>
            <span class="badge ${this.condBadge(a.condition)}">${t(`cond_${a.condition}`)}</span>
          </div>`
            )
            .join("")}</div>`
        : `<p class="p-3 text-muted small mb-0">${t("no_records")}</p>`;
    }

    // Recent maintenance
    const recentMaint = [...maintenance].slice(-5).reverse();
    const recentMaintEl = document.getElementById("recentMaintenanceList");
    if (recentMaintEl) {
      recentMaintEl.innerHTML = recentMaint.length
        ? `<div class="list-group list-group-flush small">${recentMaint
            .map(
              (m) => `
          <div class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-semibold">${this.esc(m.id)} — ${t(`mtype_${m.type}`)}</div>
              <div class="text-muted">${this.esc(m.assetId)} • ${this.esc(m.scheduledDate)}</div>
            </div>
            <span class="badge bg-light text-dark border">${t(`mstat_${m.status}`)}</span>
          </div>`
            )
            .join("")}</div>`
        : `<p class="p-3 text-muted small mb-0">${t("no_records")}</p>`;
    }

    // Upcoming reminders
    const today = new Date().toISOString().split("T")[0];
    const windowDays = Number(settings.inspectionAlertDays) || 14;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + windowDays);
    const cutoff = cutoffDate.toISOString().split("T")[0];

    const reminders = [];
    assets.forEach((a) => {
      if (a.nextInspectionDate && a.nextInspectionDate <= cutoff) {
        reminders.push({
          title: a.name,
          sub: `${a.id} • ${t("next_inspection")}: ${a.nextInspectionDate}`,
          overdue: a.nextInspectionDate < today
        });
      }
    });
    maintenance
      .filter((m) => m.status === "Scheduled" || m.status === "Pending")
      .forEach((m) => {
        reminders.push({
          title: `${m.id} (${t(`mtype_${m.type}`)})`,
          sub: `${m.assetId} • ${t("scheduled_date")}: ${m.scheduledDate}`,
          overdue: m.scheduledDate < today
        });
      });

    const remEl = document.getElementById("upcomingRemindersList");
    if (remEl) {
      remEl.innerHTML = reminders.length
        ? `<div class="list-group list-group-flush small">${reminders
            .slice(0, 5)
            .map(
              (r) => `
          <div class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-semibold">${this.esc(r.title)}</div>
              <div class="text-muted">${this.esc(r.sub)}</div>
            </div>
            <span class="badge ${r.overdue ? "bg-danger" : "bg-warning text-dark"}">${
                r.overdue ? t("overdue_badge") : t("mstat_Scheduled")
              }</span>
          </div>`
            )
            .join("")}</div>`
        : `<p class="p-3 text-muted small mb-0">${t("no_records")}</p>`;
    }

    // Critical alerts
    const criticalAssets = assets.filter((a) => a.condition === "Critical" || a.status === "Damaged");
    const critEl = document.getElementById("criticalAlertsList");
    if (critEl) {
      critEl.innerHTML = criticalAssets.length
        ? `<div class="list-group list-group-flush small">${criticalAssets
            .slice(0, 5)
            .map(
              (a) => `
          <div class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-semibold text-danger">${this.esc(a.name)}</div>
              <div class="text-muted">${this.esc(a.id)} • ${this.esc(a.location)}</div>
            </div>
            <button class="btn btn-outline-danger btn-sm py-0 px-2" onclick="VamsAssets.openDetailModal('${this.esc(
              a.id
            )}')">${t("view")}</button>
          </div>`
            )
            .join("")}</div>`
        : `<p class="p-3 text-muted small mb-0">${t("no_records")}</p>`;
    }
  },

  condBadge(cond) {
    if (cond === "Excellent") return "badge-condition-excellent";
    if (cond === "Good") return "badge-condition-good";
    if (cond === "Needs Attention") return "badge-condition-needs";
    return "badge-condition-critical";
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
