/**
 * VAMS Geography Module
 * Provides cascading State → District → Sub-District → Village selectors
 * backed by VERIFIED_OFFICIAL LGD data from window.VAMS_OFFICIAL_VILLAGES.
 *
 * Data Source: Ministry of Panchayati Raj, Local Government Directory (LGD)
 * Source URL:  https://lgdirectory.gov.in/
 * Retrieved:   2026-11-29
 * Status:      VERIFIED_OFFICIAL
 */
const VamsGeo = {
  // ---- cached index built once from VAMS_OFFICIAL_VILLAGES ----
  _states: null,
  _districtsByState: null,
  _subsByDistrict: null,
  _villagesBySub: null,

  _buildIndex() {
    if (this._states) return;
    const src = window.VAMS_OFFICIAL_VILLAGES || [];
    const states = {};
    const distByState = {};
    const subByDist = {};
    const vilBySub = {};

    src.forEach((v) => {
      if (!states[v.stateCode]) states[v.stateCode] = { code: v.stateCode, name: v.state };
      const dk = `${v.stateCode}:${v.districtCode}`;
      if (!distByState[v.stateCode]) distByState[v.stateCode] = {};
      distByState[v.stateCode][dk] = { code: v.districtCode, name: v.district, stateCode: v.stateCode };
      const sk = `${dk}:${v.subdistrictCode}`;
      if (!subByDist[dk]) subByDist[dk] = {};
      subByDist[dk][sk] = { code: v.subdistrictCode, name: v.subdistrict, districtCode: v.districtCode };
      if (!vilBySub[sk]) vilBySub[sk] = [];
      vilBySub[sk].push(v);
    });

    this._states = Object.values(states).sort((a, b) => a.name.localeCompare(b.name));
    this._districtsByState = distByState;
    this._subsByDistrict = subByDist;
    this._villagesBySub = vilBySub;
  },

  getStates() {
    this._buildIndex();
    return this._states || [];
  },

  getDistricts(stateCode) {
    this._buildIndex();
    return Object.values(this._districtsByState[stateCode] || {}).sort((a, b) => a.name.localeCompare(b.name));
  },

  getSubdistricts(stateCode, districtCode) {
    this._buildIndex();
    const dk = `${stateCode}:${districtCode}`;
    return Object.values(this._subsByDistrict[dk] || {}).sort((a, b) => a.name.localeCompare(b.name));
  },

  getVillages(stateCode, districtCode, subdistrictCode) {
    this._buildIndex();
    const sk = `${stateCode}:${districtCode}:${subdistrictCode}`;
    return (this._villagesBySub[sk] || []).slice().sort((a, b) => a.village.localeCompare(b.village));
  },

  findByLgdCode(code) {
    this._buildIndex();
    return (window.VAMS_OFFICIAL_VILLAGES || []).find((v) => v.lgdCode === String(code));
  },

  /**
   * Wire up four <select> elements for cascading geography selection.
   * @param {object} opts - { stateId, districtId, subId, villageId,
   *                          onSelect(villageRecord|null) }
   */
  wireSelectors(opts) {
    const { stateId, districtId, subId, villageId, onSelect } = opts;
    const $st = document.getElementById(stateId);
    const $di = document.getElementById(districtId);
    const $su = document.getElementById(subId);
    const $vi = document.getElementById(villageId);
    if (!$st) return;

    // Populate states
    const noOpt = `<option value="">— Select —</option>`;
    $st.innerHTML = noOpt + this.getStates().map((s) => `<option value="${s.code}">${this.esc(s.name)} (${s.code})</option>`).join("");
    if ($di) { $di.innerHTML = noOpt; $di.disabled = true; }
    if ($su) { $su.innerHTML = noOpt; $su.disabled = true; }
    if ($vi) { $vi.innerHTML = noOpt; $vi.disabled = true; }

    $st.addEventListener("change", () => {
      if ($di) {
        $di.innerHTML = noOpt + this.getDistricts($st.value).map((d) => `<option value="${d.code}">${this.esc(d.name)} (${d.code})</option>`).join("");
        $di.disabled = !$st.value;
      }
      if ($su) { $su.innerHTML = noOpt; $su.disabled = true; }
      if ($vi) { $vi.innerHTML = noOpt; $vi.disabled = true; }
      if (onSelect) onSelect(null);
    });

    if ($di) {
      $di.addEventListener("change", () => {
        if ($su) {
          $su.innerHTML = noOpt + this.getSubdistricts($st.value, $di.value).map((s) => `<option value="${s.code}">${this.esc(s.name)} (${s.code})</option>`).join("");
          $su.disabled = !$di.value;
        }
        if ($vi) { $vi.innerHTML = noOpt; $vi.disabled = true; }
        if (onSelect) onSelect(null);
      });
    }

    if ($su) {
      $su.addEventListener("change", () => {
        if ($vi) {
          $vi.innerHTML = noOpt + this.getVillages($st.value, $di?.value, $su.value).map((v) => `<option value="${v.lgdCode}">${this.esc(v.village)} (LGD: ${v.lgdCode})</option>`).join("");
          $vi.disabled = !$su.value;
        }
        if (onSelect) onSelect(null);
      });
    }

    if ($vi) {
      $vi.addEventListener("change", () => {
        const v = this.findByLgdCode($vi.value);
        if (onSelect) onSelect(v || null);
      });
    }
  },

  /**
   * Pre-select a saved state/district/sub/village in cascading selectors
   */
  restoreSelectors(opts, savedState, savedDistrict, savedSub, savedLgd) {
    const { stateId, districtId, subId, villageId } = opts;
    const $st = document.getElementById(stateId);
    const $di = document.getElementById(districtId);
    const $su = document.getElementById(subId);
    const $vi = document.getElementById(villageId);
    if (!$st || !savedState) return;

    $st.value = savedState;
    $st.dispatchEvent(new Event("change"));
    if ($di && savedDistrict) {
      $di.value = savedDistrict;
      $di.dispatchEvent(new Event("change"));
      if ($su && savedSub) {
        $su.value = savedSub;
        $su.dispatchEvent(new Event("change"));
        if ($vi && savedLgd) {
          $vi.value = savedLgd;
          $vi.dispatchEvent(new Event("change"));
        }
      }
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
