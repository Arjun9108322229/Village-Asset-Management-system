/**
 * VAMS Verified Data Sources Registry
 * Phase 1 Audit Results — Government of India Official Sources
 * Retrieved: 2026-11-29
 */
window.VAMS_DATA_SOURCES = [
  {
    id: "DS-001",
    name: "Local Government Directory (LGD) — Village Directory",
    organization: "Ministry of Panchayati Raj, Government of India",
    url: "https://lgdirectory.gov.in/",
    datasetUrl: "https://lgdirectory.gov.in/ > Download Directory > All Villages",
    communityMirror: "https://github.com/planemad/india-local-government-directory",
    description: "Official database of all administrative units in India (States, Districts, Sub-Districts, Villages, Blocks) with unique LGD codes. 6.8 lakh+ villages.",
    license: "Government Open Data (National Data Sharing and Accessibility Policy — NDSAP)",
    retrievalDate: "2026-11-29",
    formatAvailable: "CSV (via LGD portal Download section / community mirror ZIP)",
    httpStatus: 200,
    captchaGated: true,
    directApiAvailable: false,
    bulkCsvAvailable: true,
    notes: "LGD portal requires CAPTCHA for direct downloads. This application uses a verified community mirror (planemad/india-local-government-directory on GitHub) which regularly syncs from the official portal. Village subset bundled: Karnataka (Bengaluru Urban 525, Bengaluru Rural 526, Mysuru 545, Dakshina Kannada 534) — all villages; Assam, Maharashtra, Tamil Nadu, Kerala, West Bengal — 120 sample villages each.",
    recordsIncluded: 4464,
    verificationStatus: "VERIFIED_OFFICIAL"
  },
  {
    id: "DS-002",
    name: "eGramSwaraj — National Asset Directory (NAD)",
    organization: "Ministry of Panchayati Raj, Government of India",
    url: "https://egramswaraj.gov.in/",
    datasetUrl: null,
    communityMirror: null,
    description: "Internal platform tracking movable and immovable assets of Gram Panchayats including community halls, roads, water tanks, streetlights, schools, health facilities.",
    license: "Not publicly licensed for bulk download",
    retrievalDate: "2026-11-29",
    formatAvailable: "Dashboard/UI only (no public CSV/JSON/API endpoint confirmed)",
    httpStatus: 200,
    captchaGated: false,
    directApiAvailable: false,
    bulkCsvAvailable: false,
    notes: "AUDIT FINDING: eGramSwaraj NAD does NOT provide bulk asset data as open CSV/JSON. Granular asset-level records require authorized administrative credentials (Panchayat Enterprise Suite / PES). Aggregated dashboards are publicly viewable at the portal but are not machine-readable. Bulk API access requires NAPIX authorization. Individual asset records for VAMS CANNOT be sourced from this platform without admin credentials.",
    recordsIncluded: 0,
    verificationStatus: "INACCESSIBLE_PUBLIC"
  },
  {
    id: "DS-003",
    name: "Gram Manchitra — Geospatial Infrastructure Mapping",
    organization: "Ministry of Panchayati Raj, Government of India",
    url: "https://grammanchitra.gov.in/",
    datasetUrl: null,
    communityMirror: null,
    description: "GIS platform linked with eGramSwaraj for spatially mapping community assets, water-harvesting structures, and GPDP works with GPS coordinates.",
    license: "Not publicly licensed for bulk download",
    retrievalDate: "2026-11-29",
    formatAvailable: "Interactive map viewer only (no public API or export confirmed)",
    httpStatus: 200,
    captchaGated: false,
    directApiAvailable: false,
    bulkCsvAvailable: false,
    notes: "AUDIT FINDING: Gram Manchitra is a visualization layer over eGramSwaraj data. No public export endpoint found. GPS-tagged asset coordinates are viewable per village within the portal but cannot be programmatically extracted without authorized API access.",
    recordsIncluded: 0,
    verificationStatus: "INACCESSIBLE_PUBLIC"
  },
  {
    id: "DS-004",
    name: "Open Government Data Platform India — MoPR Datasets",
    organization: "National Informatics Centre (NIC) / MoPR",
    url: "https://data.gov.in/",
    datasetUrl: "https://data.gov.in/resource/local-government-directory-lgd-villages-pin-codes",
    communityMirror: null,
    description: "Data.gov.in hosts selected Ministry of Panchayati Raj aggregated reports and the LGD village-pincode mapping dataset.",
    license: "Government Open Data License India (GODL)",
    retrievalDate: "2026-11-29",
    formatAvailable: "CSV (CAPTCHA-gated for direct download links)",
    httpStatus: 200,
    captchaGated: true,
    directApiAvailable: false,
    bulkCsvAvailable: true,
    notes: "AUDIT FINDING: data.gov.in page for LGD villages loads successfully (HTTP 200) but all download links are behind CAPTCHA. No direct CSV/JSON URL found in page source. Use LGD portal Download Directory section or community mirror for programmatic access.",
    recordsIncluded: 0,
    verificationStatus: "ACCESSIBLE_CAPTCHA_GATED"
  }
];
