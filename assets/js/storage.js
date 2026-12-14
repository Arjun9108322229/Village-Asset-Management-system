/**
 * VAMS Centralized Data Service Layer (LocalStorage)
 * Keys: vams_assets, vams_maintenance, vams_notifications, vams_settings
 * vams_villages, vams_data_sources, vams_import_history
 *
 * Demonstration records are clearly tagged dataClassification: "DEMONSTRATION".
 * Records sourced from verified government data are tagged "VERIFIED_OFFICIAL".
 */
const VAMS_STORAGE_KEYS = {
  ASSETS: "vams_assets",
  MAINTENANCE: "vams_maintenance",
  NOTIFICATIONS: "vams_notifications",
  SETTINGS: "vams_settings",
  VILLAGES: "vams_villages",
  DATA_SOURCES: "vams_data_sources",
  IMPORT_HISTORY: "vams_import_history"
};

const VAMS_CONSTANTS = {
  CATEGORIES: [
    "Education",
    "Water Supply",
    "Roads",
    "Electricity",
    "Healthcare",
    "Sanitation",
    "Public Buildings",
    "Agriculture",
    "Other"
  ],
  CONDITIONS: ["Excellent", "Good", "Needs Attention", "Critical"],
  STATUSES: ["Functional", "Under Maintenance", "Damaged", "Inactive"],
  MAINT_TYPES: [
    "Inspection",
    "Repair",
    "Preventive Maintenance",
    "Replacement",
    "Emergency Maintenance"
  ],
  MAINT_STATUSES: ["Pending", "Scheduled", "In Progress", "Completed"],
  PRIORITIES: ["Low", "Medium", "High", "Urgent"]
};

function offsetDateISO(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split("T")[0];
}

function getDefaultSettings() {
  return {
    panchayatName: "Nandigrama Gram Panchayat (Fictional)",
    villageName: "Nandigrama",
    mapCenterLat: 13.0827,
    mapCenterLng: 77.5877,
    inspectionAlertDays: 14
  };
}

function getSeedAssets() {
  // Fictional coordinates centered near 13.0827, 77.5877 for demonstration only
  return [
    {
      id: "VAMS-AST-001",
      name: "Government Higher Primary School Block A",
      category: "Education",
      description: "Main 6-classroom masonry school building with drinking water tap and boundary wall.",
      village: "Nandigrama",
      location: "School Road, Ward 1",
      lat: 13.0842,
      lng: 77.5861,
      installationDate: "2018-06-15",
      estimatedValue: 1850000,
      department: "Education & Literacy",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-160),
      nextInspectionDate: offsetDateISO(10),
      image: ""
    },
    {
      id: "VAMS-AST-002",
      name: "Overhead Water Tank (50,000 L)",
      category: "Water Supply",
      description: "RCC elevated storage reservoir supplying Ward 1, 2, and 3 households.",
      village: "Nandigrama",
      location: "Tank Bund Circle, Ward 2",
      lat: 13.0855,
      lng: 77.5892,
      installationDate: "2019-03-10",
      estimatedValue: 1200000,
      department: "Rural Water Supply",
      condition: "Needs Attention",
      status: "Under Maintenance",
      lastInspectionDate: offsetDateISO(-190),
      nextInspectionDate: offsetDateISO(-5),
      image: ""
    },
    {
      id: "VAMS-AST-003",
      name: "Nandigrama–Hosur Concrete Approach Road (1.8 km)",
      category: "Roads",
      description: "CC road connecting main bus stop to eastern agricultural hamlet.",
      village: "Nandigrama",
      location: "East Main Road, Ward 3",
      lat: 13.0811,
      lng: 77.5914,
      installationDate: "2021-01-20",
      estimatedValue: 2400000,
      department: "Public Works",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-90),
      nextInspectionDate: offsetDateISO(45),
      image: ""
    },
    {
      id: "VAMS-AST-004",
      name: "Solar High-Mast Streetlight — Market Junction",
      category: "Electricity",
      description: "12m galvanized pole with 4x60W LED floodlights and lithium battery bank.",
      village: "Nandigrama",
      location: "Weekly Market Square, Ward 1",
      lat: 13.0830,
      lng: 77.5875,
      installationDate: "2023-04-12",
      estimatedValue: 165000,
      department: "Rural Energy",
      condition: "Excellent",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-40),
      nextInspectionDate: offsetDateISO(60),
      image: ""
    },
    {
      id: "VAMS-AST-005",
      name: "Primary Health Sub-Centre",
      category: "Healthcare",
      description: "Outpatient clinic, maternal care room, and cold-chain vaccine storage.",
      village: "Nandigrama",
      location: "Hospital Lane, Ward 2",
      lat: 13.0804,
      lng: 77.5858,
      installationDate: "2020-08-05",
      estimatedValue: 1450000,
      department: "Health & Family Welfare",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-120),
      nextInspectionDate: offsetDateISO(7),
      image: ""
    },
    {
      id: "VAMS-AST-006",
      name: "Community Solid Waste Segregation Shed",
      category: "Sanitation",
      description: "Swachhata complex with compost pits and dry-waste sorting bays.",
      village: "Nandigrama",
      location: "Outer Ring Road, Ward 4",
      lat: 13.0789,
      lng: 77.5889,
      installationDate: "2022-02-18",
      estimatedValue: 480000,
      department: "Sanitation & Hygiene",
      condition: "Needs Attention",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-175),
      nextInspectionDate: offsetDateISO(3),
      image: ""
    },
    {
      id: "VAMS-AST-007",
      name: "Gram Panchayat Sachivalaya Building",
      category: "Public Buildings",
      description: "Administrative office, meeting hall, and citizen service counter.",
      village: "Nandigrama",
      location: "Panchayat Circle, Ward 1",
      lat: 13.0827,
      lng: 77.5877,
      installationDate: "2017-11-11",
      estimatedValue: 2200000,
      department: "Panchayat Administration",
      condition: "Excellent",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-30),
      nextInspectionDate: offsetDateISO(90),
      image: ""
    },
    {
      id: "VAMS-AST-008",
      name: "Check Dam & Irrigation Weir — North Stream",
      category: "Agriculture",
      description: "Stone-masonry check dam supporting groundwater recharge for 45 acres.",
      village: "Hosur",
      location: "North Stream Valley",
      lat: 13.0871,
      lng: 77.5842,
      installationDate: "2016-05-22",
      estimatedValue: 950000,
      department: "Minor Irrigation",
      condition: "Critical",
      status: "Damaged",
      lastInspectionDate: offsetDateISO(-210),
      nextInspectionDate: offsetDateISO(-12),
      image: ""
    },
    {
      id: "VAMS-AST-009",
      name: "Anganwadi Centre — Ward 4",
      category: "Education",
      description: "Early childhood care centre with kitchen garden and play area.",
      village: "Nandigrama",
      location: "Ambedkar Colony, Ward 4",
      lat: 13.0796,
      lng: 77.5841,
      installationDate: "2021-09-01",
      estimatedValue: 720000,
      department: "Women & Child Development",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-80),
      nextInspectionDate: offsetDateISO(25),
      image: ""
    },
    {
      id: "VAMS-AST-010",
      name: "Borewell & Handpump #04",
      category: "Water Supply",
      description: "Deep-well Mark-II handpump serving western hamlet.",
      village: "Keregalli",
      location: "Temple Street, Keregalli",
      lat: 13.0819,
      lng: 77.5819,
      installationDate: "2015-04-10",
      estimatedValue: 85000,
      department: "Rural Water Supply",
      condition: "Critical",
      status: "Damaged",
      lastInspectionDate: offsetDateISO(-195),
      nextInspectionDate: offsetDateISO(-8),
      image: ""
    },
    {
      id: "VAMS-AST-011",
      name: "Village Digital Library & E-Seva Kendra",
      category: "Public Buildings",
      description: "Public reading room with 4 desktop terminals and broadband router.",
      village: "Nandigrama",
      location: "Panchayat Circle, Ward 1",
      lat: 13.0833,
      lng: 77.5882,
      installationDate: "2024-01-15",
      estimatedValue: 640000,
      department: "Panchayat Administration",
      condition: "Excellent",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-20),
      nextInspectionDate: offsetDateISO(120),
      image: ""
    },
    {
      id: "VAMS-AST-012",
      name: "Public Bio-Toilet Complex",
      category: "Sanitation",
      description: "6-unit community sanitation block near weekly market.",
      village: "Nandigrama",
      location: "Market Lane, Ward 2",
      lat: 13.0836,
      lng: 77.5869,
      installationDate: "2020-10-02",
      estimatedValue: 390000,
      department: "Sanitation & Hygiene",
      condition: "Needs Attention",
      status: "Under Maintenance",
      lastInspectionDate: offsetDateISO(-140),
      nextInspectionDate: offsetDateISO(12),
      image: ""
    },
    {
      id: "VAMS-AST-013",
      name: "Agricultural Grain Storage Godown",
      category: "Agriculture",
      description: "100-MT ventilated storage warehouse for local farmer cooperative.",
      village: "Hosur",
      location: "Mandi Road, Hosur",
      lat: 13.0862,
      lng: 77.5921,
      installationDate: "2019-11-28",
      estimatedValue: 1550000,
      department: "Agriculture & Co-op",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-100),
      nextInspectionDate: offsetDateISO(35),
      image: ""
    },
    {
      id: "VAMS-AST-014",
      name: "Distribution Transformer Yard (100 kVA)",
      category: "Electricity",
      description: "Fenced transformer substation feeding Ward 3 & Ward 4.",
      village: "Nandigrama",
      location: "Substation Cross, Ward 3",
      lat: 13.0801,
      lng: 77.5902,
      installationDate: "2018-08-19",
      estimatedValue: 410000,
      department: "Rural Energy",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-65),
      nextInspectionDate: offsetDateISO(50),
      image: ""
    },
    {
      id: "VAMS-AST-015",
      name: "Stormwater Box Culvert — Canal Crossing",
      category: "Roads",
      description: "Reinforced concrete box culvert across seasonal drainage channel.",
      village: "Keregalli",
      location: "Keregalli Link Road",
      lat: 13.0792,
      lng: 77.5825,
      installationDate: "2022-07-14",
      estimatedValue: 520000,
      department: "Public Works",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-75),
      nextInspectionDate: offsetDateISO(40),
      image: ""
    },
    {
      id: "VAMS-AST-016",
      name: "Community Passenger Bus Shelter",
      category: "Other",
      description: "Steel-frame covered bus waiting shelter with seating benches.",
      village: "Nandigrama",
      location: "State Highway Junction",
      lat: 13.0848,
      lng: 77.5906,
      installationDate: "2023-08-15",
      estimatedValue: 180000,
      department: "Public Works",
      condition: "Excellent",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-25),
      nextInspectionDate: offsetDateISO(95),
      image: ""
    },
    {
      id: "VAMS-AST-017",
      name: "Veterinary Aid Centre",
      category: "Healthcare",
      description: "Livestock vaccination and first-aid room for dairy farmers.",
      village: "Hosur",
      location: "Dairy Cross, Hosur",
      lat: null,
      lng: null,
      installationDate: "2021-05-03",
      estimatedValue: 540000,
      department: "Animal Husbandry",
      condition: "Good",
      status: "Functional",
      lastInspectionDate: offsetDateISO(-110),
      nextInspectionDate: offsetDateISO(5),
      image: ""
    }
  ];
}

function getSeedMaintenance() {
  return [
    {
      id: "MNT-2026-001",
      assetId: "VAMS-AST-002",
      type: "Repair",
      description: "Seal minor seepage on overhead tank outlet riser pipe and replace float valve.",
      reportedDate: offsetDateISO(-10),
      scheduledDate: offsetDateISO(2),
      completionDate: "",
      estimatedCost: 18500,
      actualCost: 0,
      personnel: "R. Mahesh (Plumbing Contractor)",
      priority: "High",
      status: "In Progress"
    },
    {
      id: "MNT-2026-002",
      assetId: "VAMS-AST-008",
      type: "Emergency Maintenance",
      description: "Repair eroded wing wall of check dam after heavy seasonal runoff.",
      reportedDate: offsetDateISO(-6),
      scheduledDate: offsetDateISO(4),
      completionDate: "",
      estimatedCost: 45000,
      actualCost: 0,
      personnel: "S. Kulkarni (Civil JE)",
      priority: "Urgent",
      status: "Pending"
    },
    {
      id: "MNT-2026-003",
      assetId: "VAMS-AST-010",
      type: "Replacement",
      description: "Replace worn-out cylinder assembly and connecting rods on Handpump #04.",
      reportedDate: offsetDateISO(-4),
      scheduledDate: offsetDateISO(1),
      completionDate: "",
      estimatedCost: 9200,
      actualCost: 0,
      personnel: "K. Venkatesh (Water Technician)",
      priority: "Urgent",
      status: "Scheduled"
    },
    {
      id: "MNT-2026-004",
      assetId: "VAMS-AST-012",
      type: "Repair",
      description: "Unclog drainage line and replace two damaged door latches in bio-toilet block.",
      reportedDate: offsetDateISO(-12),
      scheduledDate: offsetDateISO(-1),
      completionDate: "",
      estimatedCost: 6500,
      actualCost: 0,
      personnel: "Sanitation Maintenance Team",
      priority: "Medium",
      status: "In Progress"
    },
    {
      id: "MNT-2026-005",
      assetId: "VAMS-AST-001",
      type: "Preventive Maintenance",
      description: "Classroom roof waterproofing and electrical switchboard check.",
      reportedDate: offsetDateISO(-45),
      scheduledDate: offsetDateISO(-35),
      completionDate: offsetDateISO(-33),
      estimatedCost: 22000,
      actualCost: 21400,
      personnel: "N. Prakash (Panchayat Contractor)",
      priority: "Medium",
      status: "Completed"
    },
    {
      id: "MNT-2026-006",
      assetId: "VAMS-AST-003",
      type: "Repair",
      description: "Shoulder gravel filling along 300m stretch near culvert.",
      reportedDate: offsetDateISO(-70),
      scheduledDate: offsetDateISO(-62),
      completionDate: offsetDateISO(-60),
      estimatedCost: 15000,
      actualCost: 14200,
      personnel: "Public Works Gang",
      priority: "Low",
      status: "Completed"
    },
    {
      id: "MNT-2026-007",
      assetId: "VAMS-AST-007",
      type: "Inspection",
      description: "Annual fire-safety and electrical earthing audit of Panchayat Bhavan.",
      reportedDate: offsetDateISO(-32),
      scheduledDate: offsetDateISO(-30),
      completionDate: offsetDateISO(-30),
      estimatedCost: 3500,
      actualCost: 3500,
      personnel: "A. Deshmukh (Safety Inspector)",
      priority: "Medium",
      status: "Completed"
    },
    {
      id: "MNT-2026-008",
      assetId: "VAMS-AST-006",
      type: "Preventive Maintenance",
      description: "Repaint sorting shed gate and service compost shredder motor.",
      reportedDate: offsetDateISO(-3),
      scheduledDate: offsetDateISO(6),
      completionDate: "",
      estimatedCost: 7800,
      actualCost: 0,
      personnel: "M. Shivakumar (Technician)",
      priority: "Medium",
      status: "Scheduled"
    },
    {
      id: "MNT-2026-009",
      assetId: "VAMS-AST-004",
      type: "Inspection",
      description: "Quarterly solar panel cleaning and battery voltage test.",
      reportedDate: offsetDateISO(-95),
      scheduledDate: offsetDateISO(-90),
      completionDate: offsetDateISO(-90),
      estimatedCost: 2000,
      actualCost: 1800,
      personnel: "V. Nagaraj (Lineman)",
      priority: "Low",
      status: "Completed"
    }
  ];
}

const VamsStorage = {
  safeParse(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.warn(`VAMS Storage parse error for ${key}:`, e);
      return fallback;
    }
  },

  initSeedIfEmpty() {
    if (!localStorage.getItem(VAMS_STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(VAMS_STORAGE_KEYS.SETTINGS, JSON.stringify(getDefaultSettings()));
    }
    if (!localStorage.getItem(VAMS_STORAGE_KEYS.ASSETS)) {
      localStorage.setItem(VAMS_STORAGE_KEYS.ASSETS, JSON.stringify(getSeedAssets()));
    }
    if (!localStorage.getItem(VAMS_STORAGE_KEYS.MAINTENANCE)) {
      localStorage.setItem(VAMS_STORAGE_KEYS.MAINTENANCE, JSON.stringify(getSeedMaintenance()));
    }
    if (!localStorage.getItem(VAMS_STORAGE_KEYS.NOTIFICATIONS)) {
      localStorage.setItem(VAMS_STORAGE_KEYS.NOTIFICATIONS, JSON.stringify({ readIds: [], dismissedIds: [] }));
    }
    if (!localStorage.getItem(VAMS_STORAGE_KEYS.IMPORT_HISTORY)) {
      localStorage.setItem(VAMS_STORAGE_KEYS.IMPORT_HISTORY, JSON.stringify([]));
    }
    // Migrate existing assets that lack new fields
    this._migrateAssetsFields();
  },

  _migrateAssetsFields() {
    const assets = this.getAssets();
    let changed = false;
    assets.forEach((a) => {
      if (!a.dataClassification) { a.dataClassification = "DEMONSTRATION"; changed = true; }
      if (a.lgdCode === undefined) { a.lgdCode = ""; changed = true; }
      if (!a.state) { a.state = ""; changed = true; }
      if (!a.district) { a.district = ""; changed = true; }
      if (!a.subdistrict) { a.subdistrict = ""; changed = true; }
      if (!a.sourceOrg) { a.sourceOrg = ""; changed = true; }
      if (!a.sourceUrl) { a.sourceUrl = ""; changed = true; }
      if (!a.projectId) { a.projectId = ""; changed = true; }
      if (!a.completionStatus) { a.completionStatus = ""; changed = true; }
    });
    if (changed) this.saveAssets(assets);
  },

  resetDemoData() {
    localStorage.setItem(VAMS_STORAGE_KEYS.SETTINGS, JSON.stringify(getDefaultSettings()));
    localStorage.setItem(VAMS_STORAGE_KEYS.ASSETS, JSON.stringify(getSeedAssets()));
    localStorage.setItem(VAMS_STORAGE_KEYS.MAINTENANCE, JSON.stringify(getSeedMaintenance()));
    localStorage.setItem(VAMS_STORAGE_KEYS.NOTIFICATIONS, JSON.stringify({ readIds: [], dismissedIds: [] }));
    localStorage.setItem(VAMS_STORAGE_KEYS.IMPORT_HISTORY, JSON.stringify([]));
    this._migrateAssetsFields();
  },

  isQuotaError(err) {
    if (!err) return false;
    return (
      err.name === "QuotaExceededError" ||
      err.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      err.name === "QUOTA_EXCEEDED_ERR" ||
      err.code === 22 ||
      err.code === 1014
    );
  },

  safeSetItem(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (err) {
      if (this.isQuotaError(err)) {
        console.warn(`VAMS Storage quota exceeded for "${key}":`, err);
        return false;
      }
      throw err;
    }
  },

  /**
   * Compress an uploaded image file to a bounded JPEG data URL for LocalStorage persistence.
   * Keeps mobile camera photos lightweight while preserving clear inspection details.
   */
  compressImageFile(file, maxDim = 900, quality = 0.72, maxInputBytes = 5 * 1024 * 1024) {
    return new Promise((resolve, reject) => {
      if (!file) {
        resolve("");
        return;
      }
      if (file.type && !file.type.startsWith("image/")) {
        reject(new Error("Please select a valid image file."));
        return;
      }
      if (file.size > maxInputBytes) {
        reject(new Error("Image file exceeds 5 MB upload limit."));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read image file."));
      reader.onload = () => {
        const dataUrl = reader.result;
        if (file.type === "image/svg+xml") {
          if (file.size > 120 * 1024) {
            reject(new Error("SVG image must be under 120 KB."));
            return;
          }
          resolve(dataUrl);
          return;
        }
        const img = new Image();
        img.onerror = () => reject(new Error("Unable to decode image file."));
        img.onload = () => {
          let { width, height } = img;
          const needsResize = width > maxDim || height > maxDim;
          if (needsResize) {
            if (width >= height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(dataUrl);
            return;
          }
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          let compressed = canvas.toDataURL("image/jpeg", quality);
          if (compressed.length > 320 * 1024) {
            compressed = canvas.toDataURL("image/jpeg", Math.min(quality, 0.55));
          }
          if (!needsResize && dataUrl.length <= 140 * 1024 && dataUrl.length < compressed.length) {
            resolve(dataUrl);
            return;
          }
          resolve(compressed);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  },

  getAssets() {
    const data = this.safeParse(VAMS_STORAGE_KEYS.ASSETS, []);
    return Array.isArray(data) ? data : [];
  },

  saveAssets(assets) {
    return this.safeSetItem(VAMS_STORAGE_KEYS.ASSETS, JSON.stringify(assets));
  },

  getAssetById(id) {
    return this.getAssets().find((a) => a.id === id) || null;
  },

  getMaintenance() {
    const data = this.safeParse(VAMS_STORAGE_KEYS.MAINTENANCE, []);
    return Array.isArray(data) ? data : [];
  },

  saveMaintenance(records) {
    return this.safeSetItem(VAMS_STORAGE_KEYS.MAINTENANCE, JSON.stringify(records));
  },

  getSettings() {
    const data = this.safeParse(VAMS_STORAGE_KEYS.SETTINGS, getDefaultSettings());
    return Object.assign(getDefaultSettings(), data || {});
  },

  saveSettings(settings) {
    return this.safeSetItem(VAMS_STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  },

  getNotificationState() {
    const data = this.safeParse(VAMS_STORAGE_KEYS.NOTIFICATIONS, { readIds: [], dismissedIds: [] });
    return {
      readIds: Array.isArray(data?.readIds) ? data.readIds : [],
      dismissedIds: Array.isArray(data?.dismissedIds) ? data.dismissedIds : []
    };
  },

  saveNotificationState(state) {
    return this.safeSetItem(VAMS_STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(state));
  },

  // ---- New collections: Villages, Data Sources, Import History ----

  getVillagesStored() {
    const data = this.safeParse(VAMS_STORAGE_KEYS.VILLAGES, []);
    return Array.isArray(data) ? data : [];
  },

  saveVillagesStored(villages) {
    return this.safeSetItem(VAMS_STORAGE_KEYS.VILLAGES, JSON.stringify(villages));
  },

  getImportHistory() {
    const data = this.safeParse(VAMS_STORAGE_KEYS.IMPORT_HISTORY, []);
    return Array.isArray(data) ? data : [];
  },

  addImportRecord(record) {
    const history = this.getImportHistory();
    history.unshift(record);
    return this.safeSetItem(VAMS_STORAGE_KEYS.IMPORT_HISTORY, JSON.stringify(history.slice(0, 50)));
  }
};
