/**
 * VAMS QR Code Identification Module
 * Generates unique QR tags per asset, supports PNG download, printing, manual lookup, and optional camera scan.
 */
const VamsQR = {
  currentAssetId: null,
  stream: null,
  scanTimer: null,

  init() {
    this.populateAssetSelect();
    this.bindEvents();
  },

  populateAssetSelect() {
    const sel = document.getElementById("qrAssetSelect");
    if (!sel) return;
    const assets = VamsStorage.getAssets();
    const cur = sel.value;
    sel.innerHTML =
      `<option value="">-- ${t("select_asset")} --</option>` +
      assets.map((a) => `<option value="${this.esc(a.id)}">${this.esc(a.id)} — ${this.esc(a.name)}</option>`).join("");
    if (cur && [...sel.options].some((o) => o.value === cur)) sel.value = cur;
  },

  bindEvents() {
    const sel = document.getElementById("qrAssetSelect");
    if (sel) {
      sel.addEventListener("change", (e) => {
        if (e.target.value) this.selectAsset(e.target.value);
      });
    }

    const lookupBtn = document.getElementById("qrLookupBtn");
    const manualInput = document.getElementById("qrManualIdInput");
    const doLookup = () => {
      const raw = (manualInput?.value || "").trim();
      const cleaned = raw.replace(/^.*#asset=/i, "").replace(/^VAMS:/i, "").trim();
      const asset = VamsStorage.getAssets().find((a) => a.id.toLowerCase() === cleaned.toLowerCase());
      if (asset) {
        this.selectAsset(asset.id);
      } else {
        VamsApp.showToast(t("qr_not_found"), "warning");
      }
    };
    if (lookupBtn) lookupBtn.addEventListener("click", doLookup);
    if (manualInput) {
      manualInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          doLookup();
        }
      });
    }

    const dlBtn = document.getElementById("downloadQrBtn");
    if (dlBtn) dlBtn.addEventListener("click", () => this.downloadPng());

    const printBtn = document.getElementById("printQrBtn");
    if (printBtn) printBtn.addEventListener("click", () => window.print());

    const startScanBtn = document.getElementById("startCameraScanBtn");
    const stopScanBtn = document.getElementById("stopCameraScanBtn");
    if (startScanBtn) startScanBtn.addEventListener("click", () => this.startCameraScan());
    if (stopScanBtn) stopScanBtn.addEventListener("click", () => this.stopCameraScan());
  },

  openForAsset(assetId) {
    const detailModalEl = document.getElementById("assetDetailModal");
    const modalInstance = bootstrap.Modal.getInstance(detailModalEl);
    if (modalInstance) modalInstance.hide();
    VamsApp.navigateTo("qr");
    this.selectAsset(assetId);
  },

  selectAsset(assetId) {
    const asset = VamsStorage.getAssetById(assetId);
    if (!asset) return;
    this.currentAssetId = asset.id;

    const sel = document.getElementById("qrAssetSelect");
    if (sel) sel.value = asset.id;

    const preview = document.getElementById("qrPreviewBody");
    const settings = VamsStorage.getSettings();
    preview.innerHTML = `
      <div id="qrPrintArea">
        <div class="vams-qr-card">
          <div class="fw-bold text-vams-navy small mb-1">VAMS — ${this.esc(settings.villageName)}</div>
          <div id="mainQrCanvas" class="vams-qr-box my-2"></div>
          <div class="fw-bold text-vams-navy">${this.esc(asset.id)}</div>
          <div class="small fw-semibold">${this.esc(asset.name)}</div>
          <div class="text-muted" style="font-size: 0.75rem;">${t(`cat_${asset.category}`)} • ${this.esc(asset.location)}</div>
        </div>
      </div>
      <div class="mt-3">
        <button class="btn btn-outline-primary btn-sm" onclick="VamsAssets.openDetailModal('${this.esc(asset.id)}')">
          <i class="bi bi-eye me-1"></i>${t("asset_details")}
        </button>
      </div>
    `;

    this.renderQrCode("mainQrCanvas", asset.id, 180);
    document.getElementById("downloadQrBtn").disabled = false;
    document.getElementById("printQrBtn").disabled = false;
  },

  renderQrCode(containerId, assetId, size = 160) {
    const el = document.getElementById(containerId);
    if (!el || typeof QRCode === "undefined") return;
    el.innerHTML = "";
    const payload = `VAMS:${assetId}`;
    new QRCode(el, {
      text: payload,
      width: size,
      height: size,
      colorDark: "#0f2d52",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });
  },

  downloadPng() {
    const box = document.getElementById("mainQrCanvas");
    if (!box || !this.currentAssetId) return;
    const canvas = box.querySelector("canvas");
    const img = box.querySelector("img");
    const dataUrl = canvas ? canvas.toDataURL("image/png") : img ? img.src : null;
    if (!dataUrl) return;

    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${this.currentAssetId}-QR.png`;
    a.click();
  },

  async startCameraScan() {
    const statusEl = document.getElementById("qrScannerStatus");
    const container = document.getElementById("qrScannerContainer");
    const video = document.getElementById("qrVideo");

    if (!navigator.mediaDevices?.getUserMedia || typeof BarcodeDetector === "undefined") {
      if (statusEl) statusEl.textContent = t("qr_camera_unavailable");
      return;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      video.srcObject = this.stream;
      await video.play();
      container.classList.remove("d-none");
      if (statusEl) statusEl.textContent = "";

      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      this.scanTimer = setInterval(async () => {
        try {
          const codes = await detector.detect(video);
          if (codes.length > 0) {
            const raw = codes[0].rawValue || "";
            const cleaned = raw.replace(/^.*#asset=/i, "").replace(/^VAMS:/i, "").trim();
            const match = VamsStorage.getAssets().find((a) => a.id.toLowerCase() === cleaned.toLowerCase());
            if (match) {
              this.stopCameraScan();
              this.selectAsset(match.id);
            }
          }
        } catch {
          // ignore frame detection errors
        }
      }, 450);
    } catch {
      if (statusEl) statusEl.textContent = t("qr_camera_unavailable");
      this.stopCameraScan();
    }
  },

  stopCameraScan() {
    if (this.scanTimer) {
      clearInterval(this.scanTimer);
      this.scanTimer = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((tr) => tr.stop());
      this.stream = null;
    }
    const container = document.getElementById("qrScannerContainer");
    if (container) container.classList.add("d-none");
  },

  esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};
