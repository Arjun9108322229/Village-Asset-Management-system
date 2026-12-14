/**
 * VAMS Dynamic Notifications Module
 * Generates alerts strictly from actual asset inspection dates, conditions, and maintenance records.
 */
const VamsNotifications = {
  init() {
    const markAllBtn = document.getElementById("markAllReadBtn");
    const clearBtn = document.getElementById("clearNotificationsBtn");
    if (markAllBtn) markAllBtn.addEventListener("click", () => this.markAllRead());
    if (clearBtn) clearBtn.addEventListener("click", () => this.clearRead());
    this.render();
  },

  computeAlerts() {
    const assets = VamsStorage.getAssets();
    const maintenance = VamsStorage.getMaintenance();
    const settings = VamsStorage.getSettings();
    const state = VamsStorage.getNotificationState();

    const today = new Date().toISOString().split("T")[0];
    const windowDays = Number(settings.inspectionAlertDays) || 14;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + windowDays);
    const cutoff = cutoffDate.toISOString().split("T")[0];

    const alerts = [];

    assets.forEach((a) => {
      if (a.condition === "Critical") {
        alerts.push({
          id: `crit-${a.id}`,
          type: "danger",
          titleKey: "notif_critical_asset",
          message: `${a.id} — ${a.name} (${a.location})`,
          date: a.lastInspectionDate || today,
          assetId: a.id
        });
      }
      if (a.nextInspectionDate) {
        if (a.nextInspectionDate < today) {
          alerts.push({
            id: `insp-over-${a.id}-${a.nextInspectionDate}`,
            type: "danger",
            titleKey: "notif_overdue_insp",
            message: `${a.id} — ${a.name} (${t("next_inspection")}: ${a.nextInspectionDate})`,
            date: a.nextInspectionDate,
            assetId: a.id
          });
        } else if (a.nextInspectionDate <= cutoff) {
          alerts.push({
            id: `insp-up-${a.id}-${a.nextInspectionDate}`,
            type: "warning",
            titleKey: "notif_upcoming_insp",
            message: `${a.id} — ${a.name} (${t("next_inspection")}: ${a.nextInspectionDate})`,
            date: a.nextInspectionDate,
            assetId: a.id
          });
        }
      }
    });

    maintenance.forEach((m) => {
      if (m.status === "Pending") {
        alerts.push({
          id: `mnt-pend-${m.id}`,
          type: "warning",
          titleKey: "notif_pending_maint",
          message: `${m.id} (${m.assetId}) — ${m.description}`,
          date: m.reportedDate,
          assetId: m.assetId
        });
      } else if (m.status === "Scheduled") {
        alerts.push({
          id: `mnt-sched-${m.id}-${m.scheduledDate}`,
          type: "info",
          titleKey: "notif_scheduled_maint",
          message: `${m.id} (${m.assetId}) — ${t("scheduled_date")}: ${m.scheduledDate}`,
          date: m.scheduledDate,
          assetId: m.assetId
        });
      }
    });

    return alerts
      .filter((al) => !state.dismissedIds.includes(al.id))
      .map((al) => ({
        ...al,
        read: state.readIds.includes(al.id)
      }));
  },

  render() {
    const alerts = this.computeAlerts();
    const unreadCount = alerts.filter((a) => !a.read).length;

    ["topbarNotifBadge", "sidebarNotifBadge"].forEach((id) => {
      const badge = document.getElementById(id);
      if (!badge) return;
      badge.textContent = unreadCount;
      badge.classList.toggle("d-none", unreadCount === 0);
    });

    const listEl = document.getElementById("notificationsList");
    if (!listEl) return;

    if (!alerts.length) {
      listEl.innerHTML = `<div class="p-4 text-center text-muted small">${t("no_notifications")}</div>`;
      return;
    }

    listEl.innerHTML = alerts
      .map(
        (al) => `
      <div class="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 ${
        al.read ? "bg-light text-muted" : ""
      }">
        <div class="d-flex align-items-start gap-2">
          <span class="badge bg-${al.type} mt-1">${t(al.titleKey)}</span>
          <div>
            <div class="small ${al.read ? "" : "fw-semibold text-dark"}">${this.esc(al.message)}</div>
            <div class="text-muted" style="font-size: 0.75rem;">${this.esc(al.date)}</div>
          </div>
        </div>
        <div class="d-flex gap-2">
          <button class="btn btn-outline-primary btn-sm py-0 px-2" onclick="VamsAssets.openDetailModal('${this.esc(
            al.assetId
          )}')">${t("view")}</button>
          ${
            !al.read
              ? `<button class="btn btn-outline-secondary btn-sm py-0 px-2" onclick="VamsNotifications.markRead('${this.esc(
                  al.id
                )}')">${t("mark_read")}</button>`
              : ""
          }
        </div>
      </div>`
      )
      .join("");
  },

  markRead(id) {
    const state = VamsStorage.getNotificationState();
    if (!state.readIds.includes(id)) {
      state.readIds.push(id);
      VamsStorage.saveNotificationState(state);
    }
    this.render();
  },

  markAllRead() {
    const alerts = this.computeAlerts();
    const state = VamsStorage.getNotificationState();
    alerts.forEach((a) => {
      if (!state.readIds.includes(a.id)) state.readIds.push(a.id);
    });
    VamsStorage.saveNotificationState(state);
    this.render();
  },

  clearRead() {
    const state = VamsStorage.getNotificationState();
    state.dismissedIds = Array.from(new Set([...state.dismissedIds, ...state.readIds]));
    VamsStorage.saveNotificationState(state);
    this.render();
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
