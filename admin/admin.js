// ===========================
// SCAM DETECTOR — admin.js
// Admin / Review Panel Logic
// ===========================

// ── Config (same as frontend) ─────────────────────────────────────────────────
const CONFIG = {
  APPSHEET_APP_ID: "YOUR_APPSHEET_APP_ID",
  APPSHEET_API_KEY: "YOUR_APPSHEET_API_KEY",
  APPSHEET_TABLE_RECORDS:  "ScamRecords",
  APPSHEET_TABLE_REPORTS:  "PendingReports",
  APPSHEET_BASE_URL: "https://api.appsheet.com/api/v2/apps",
  DEMO_MODE: true,
};

// ── Demo Data ─────────────────────────────────────────────────────────────────
let PENDING_REPORTS = [
  {
    id: "P001",
    reporterName: "สมศรี วงศ์ดี",
    reporterContact: "0861234567",
    suspectName: "ฉลาด ลวงคน",
    suspectPhone: "0898881234",
    suspectAccount: "9988776655",
    suspectBank: "กสิกรไทย",
    scamType: "ซื้อขายออนไลน์",
    scamDetail: "ประกาศขายกระเป๋าแบรนด์เนมราคาถูก รับโอนเงินแล้วบล็อก ไม่ส่งสินค้า มีหลักฐานการโอนเงิน 3,500 บาท",
    amountLost: 3500,
    incidentDate: "2025-05-01",
    hasPoliceReport: true,
    evidence: ["สลิปโอนเงิน.jpg", "บทสนทนา.png"],
    submittedAt: "2025-05-02T09:15:00Z",
    status: "pending",
  },
  {
    id: "P002",
    reporterName: "-",
    reporterContact: "-",
    suspectName: "นายหน้าลงทุน",
    suspectPhone: "0765432198",
    suspectAccount: "1144225533",
    suspectBank: "ไทยพาณิชย์",
    scamType: "ลงทุนปลอม",
    scamDetail: "ชักชวนลงทุนในหุ้นต่างประเทศผ่าน Line กลุ่ม บอกว่ากำไร 50% ใน 2 สัปดาห์ พอโอนไป 20,000 บาทก็หายไป",
    amountLost: 20000,
    incidentDate: "2025-04-28",
    hasPoliceReport: false,
    evidence: ["สกรีนLine.jpg"],
    submittedAt: "2025-04-30T14:22:00Z",
    status: "pending",
  },
  {
    id: "P003",
    reporterName: "วิชัย ทดสอบ",
    reporterContact: "wichai@email.com",
    suspectName: "เพจขายของปลอม",
    suspectPhone: "0612349876",
    suspectAccount: "",
    suspectBank: "",
    scamType: "ซื้อขายออนไลน์",
    scamDetail: "เปิดเพจขายสินค้าราคาถูก ส่งของปลอม ติดต่อขอคืนเงินไม่ได้ บล็อก",
    amountLost: 800,
    incidentDate: "2025-05-03",
    hasPoliceReport: false,
    evidence: ["รูปสินค้าปลอม.jpg", "หลักฐาน2.jpg"],
    submittedAt: "2025-05-04T10:00:00Z",
    status: "pending",
  },
];

let VERIFIED_RECORDS = [
  {
    id: "R001", suspectName: "สมชาย ใจดำ", suspectPhone: "0812345678",
    suspectAccount: "1234567890", suspectBank: "กสิกรไทย",
    scamType: "ซื้อขายออนไลน์", reportCount: 15, date: "2025-04-10",
    status: "approved", scamDetail: "ประกาศขายโทรศัพท์มือถือ รับเงินโอนแล้วหายไป",
    showOnFeed: true,
  },
  {
    id: "R002", suspectName: "มิจฉาชีพ CallCenter", suspectPhone: "0898765432",
    suspectAccount: "0987654321", suspectBank: "ไทยพาณิชย์",
    scamType: "Call Center", reportCount: 42, date: "2025-03-22",
    status: "approved", scamDetail: "แอบอ้างเป็นเจ้าหน้าที่ตำรวจ บอกว่าบัญชีเกี่ยวข้องคดียาเสพติด",
    showOnFeed: true,
  },
  {
    id: "R003", suspectName: "-", suspectPhone: "0765000123",
    suspectAccount: "5566778899", suspectBank: "กรุงเทพ",
    scamType: "ลงทุนปลอม", reportCount: 7, date: "2025-04-01",
    status: "rejected", scamDetail: "ข้อมูลไม่เพียงพอ / หลักฐานไม่ชัดเจน",
    showOnFeed: false,
  },
];

// ── State ─────────────────────────────────────────────────────────────────────
let currentPanel = "dashboard";
let currentTheme = localStorage.getItem("sd_admin_theme") || "light";
let selectedReport = null;
let filterStatus = "pending";
let searchQ = "";

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  applyTheme(currentTheme);
  switchPanel("dashboard");
  renderStats();
  renderPendingTable();
  renderVerifiedTable();
  renderFeedAdmin();
  bindEvents();
});

// ── Theme ─────────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("sd_admin_theme", theme);
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
}

function toggleTheme() { applyTheme(currentTheme === "dark" ? "light" : "dark"); }

// ── Panel Navigation ──────────────────────────────────────────────────────────
function switchPanel(panel) {
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".sidebar-nav a").forEach(a => a.classList.remove("active"));

  const panelEl = document.getElementById("panel-" + panel);
  if (panelEl) panelEl.classList.add("active");

  const navLink = document.querySelector(`.sidebar-nav a[data-panel="${panel}"]`);
  if (navLink) navLink.classList.add("active");

  currentPanel = panel;

  const titles = {
    dashboard: "📊 แดชบอร์ด",
    pending: "⏳ รายงานรอตรวจสอบ",
    verified: "✅ ฐานข้อมูลที่ตรวจสอบแล้ว",
    feed: "📰 จัดการฟีด",
  };
  const header = document.getElementById("panelTitle");
  if (header) header.textContent = titles[panel] || "Admin";

  // Close mobile sidebar
  document.querySelector(".sidebar")?.classList.remove("open");
}

// ── Stats ─────────────────────────────────────────────────────────────────────
function renderStats() {
  const pending = PENDING_REPORTS.filter(r => r.status === "pending").length;
  const approved = VERIFIED_RECORDS.filter(r => r.status === "approved").length;
  const rejected = VERIFIED_RECORDS.filter(r => r.status === "rejected").length;
  const total = VERIFIED_RECORDS.length + PENDING_REPORTS.length;

  document.getElementById("statPending")?.innerHTML  = pending;
  document.getElementById("statApproved")?.innerHTML = approved;
  document.getElementById("statRejected")?.innerHTML = rejected;
  document.getElementById("statTotal")?.innerHTML    = total;

  // Update sidebar badge
  const badge = document.getElementById("pendingBadge");
  if (badge) { badge.textContent = pending; badge.style.display = pending > 0 ? "inline" : "none"; }
}

// ── Pending Table ─────────────────────────────────────────────────────────────
function renderPendingTable(filter = "") {
  const tbody = document.getElementById("pendingTbody");
  if (!tbody) return;

  const data = PENDING_REPORTS.filter(r =>
    r.status === "pending" &&
    (!filter || JSON.stringify(r).toLowerCase().includes(filter.toLowerCase()))
  );

  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2.5rem;color:var(--text3)">✅ ไม่มีรายงานรอตรวจสอบ</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(r => `
    <tr>
      <td><span class="fw-600">${r.id}</span></td>
      <td>${r.suspectName || "-"}</td>
      <td>${r.suspectPhone || "-"}</td>
      <td><span class="pill pill-mid">${r.scamType}</span></td>
      <td>${r.amountLost ? "฿" + r.amountLost.toLocaleString() : "-"}</td>
      <td>${r.hasPoliceReport ? "✅" : "❌"}</td>
      <td><span class="pill pill-pending">⏳ รอตรวจสอบ</span></td>
      <td>
        <div style="display:flex;gap:5px">
          <button class="btn btn-outline btn-sm" onclick="openReviewModal('${r.id}')">🔍 ดู</button>
          <button class="btn btn-success btn-sm" onclick="quickApprove('${r.id}')">✅</button>
          <button class="btn btn-danger btn-sm" onclick="quickReject('${r.id}')">❌</button>
        </div>
      </td>
    </tr>`).join("");
}

// ── Verified Table ────────────────────────────────────────────────────────────
function renderVerifiedTable(filter = "") {
  const tbody = document.getElementById("verifiedTbody");
  if (!tbody) return;

  const data = VERIFIED_RECORDS.filter(r =>
    !filter || JSON.stringify(r).toLowerCase().includes(filter.toLowerCase())
  );

  if (!data.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:2.5rem;color:var(--text3)">ไม่พบข้อมูล</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(r => `
    <tr>
      <td><span class="fw-600">${r.id}</span></td>
      <td>${r.suspectName || "-"}</td>
      <td>${r.suspectPhone || "-"}</td>
      <td>${r.suspectAccount || "-"}</td>
      <td>${r.suspectBank || "-"}</td>
      <td><span class="pill pill-mid">${r.scamType}</span></td>
      <td>
        <span class="pill ${r.status === "approved" ? "pill-approved" : "pill-rejected"}">
          ${r.status === "approved" ? "✅ อนุมัติ" : "❌ ปฏิเสธ"}
        </span>
      </td>
      <td>
        <div style="display:flex;gap:5px">
          <button class="btn btn-outline btn-sm" onclick="openVerifiedModal('${r.id}')">✏️ แก้ไข</button>
          <button class="btn btn-danger btn-sm" onclick="deleteRecord('${r.id}')">🗑️</button>
        </div>
      </td>
    </tr>`).join("");
}

// ── Feed Admin ────────────────────────────────────────────────────────────────
function renderFeedAdmin() {
  const container = document.getElementById("feedAdminList");
  if (!container) return;

  const approved = VERIFIED_RECORDS.filter(r => r.status === "approved");

  if (!approved.length) {
    container.innerHTML = `<div class="empty-state"><div class="ei">📭</div><h3>ยังไม่มีข้อมูล</h3></div>`;
    return;
  }

  container.innerHTML = approved.map(r => `
    <div class="feed-admin-card">
      <div class="feed-admin-info">
        <div class="feed-chips">
          <span class="pill pill-mid">${r.scamType}</span>
          <span class="pill ${r.showOnFeed ? "pill-approved" : "pill-rejected"}">
            ${r.showOnFeed ? "📢 แสดงในฟีด" : "👁️ ซ่อนในฟีด"}
          </span>
        </div>
        <h4>${r.suspectName || "ไม่ระบุชื่อ"}</h4>
        <p>${r.scamDetail || "-"}</p>
        <div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap">
          ${r.suspectPhone ? `<span style="font-size:0.78rem;color:var(--text3)">📱 ${r.suspectPhone}</span>` : ""}
          ${r.suspectAccount ? `<span style="font-size:0.78rem;color:var(--text3)">🏦 ${r.suspectAccount}</span>` : ""}
          <span style="font-size:0.78rem;color:var(--text3)">📋 ${r.reportCount} ราย</span>
        </div>
      </div>
      <div class="feed-admin-actions">
        <button class="btn btn-sm ${r.showOnFeed ? "btn-danger" : "btn-success"}" onclick="toggleFeedVisibility('${r.id}')">
          ${r.showOnFeed ? "👁️ ซ่อน" : "📢 แสดง"}
        </button>
        <button class="btn btn-outline btn-sm" onclick="openVerifiedModal('${r.id}')">✏️ แก้ไข</button>
      </div>
    </div>`).join("");
}

// ── Toggle Feed Visibility ────────────────────────────────────────────────────
function toggleFeedVisibility(id) {
  const rec = VERIFIED_RECORDS.find(r => r.id === id);
  if (!rec) return;
  rec.showOnFeed = !rec.showOnFeed;
  renderFeedAdmin();
  showToast(rec.showOnFeed ? "📢 แสดงในฟีดแล้ว" : "👁️ ซ่อนจากฟีดแล้ว", rec.showOnFeed ? "success" : "info");
}

// ── Modal: Review Pending ─────────────────────────────────────────────────────
function openReviewModal(id) {
  selectedReport = PENDING_REPORTS.find(r => r.id === id);
  if (!selectedReport) return;

  const r = selectedReport;
  document.getElementById("modalTitle").textContent = `🔍 ตรวจสอบรายงาน #${r.id}`;

  document.getElementById("modalBody").innerHTML = `
    <div class="detail-grid">
      <div class="detail-item"><label>ผู้รายงาน</label><span>${r.reporterName || "-"}</span></div>
      <div class="detail-item"><label>ติดต่อผู้รายงาน</label><span>${r.reporterContact || "-"}</span></div>
      <div class="detail-item"><label>ชื่อผู้ต้องสงสัย</label><span>${r.suspectName || "-"}</span></div>
      <div class="detail-item"><label>เบอร์โทร</label><span>${r.suspectPhone || "-"}</span></div>
      <div class="detail-item"><label>เลขบัญชี</label><span>${r.suspectAccount || "-"}</span></div>
      <div class="detail-item"><label>ธนาคาร</label><span>${r.suspectBank || "-"}</span></div>
      <div class="detail-item"><label>ประเภทการโกง</label><span>${r.scamType}</span></div>
      <div class="detail-item"><label>มูลค่าความเสียหาย</label><span>${r.amountLost ? "฿" + r.amountLost.toLocaleString() : "-"}</span></div>
      <div class="detail-item"><label>วันที่เกิดเหตุ</label><span>${r.incidentDate || "-"}</span></div>
      <div class="detail-item"><label>มีใบแจ้งความ</label><span>${r.hasPoliceReport ? "✅ มี" : "❌ ไม่มี"}</span></div>
    </div>

    <div class="detail-item" style="margin-bottom:1rem">
      <label>รายละเอียดเหตุการณ์</label>
      <div style="background:var(--surface2);border-radius:var(--radius-sm);padding:12px 14px;font-size:0.88rem;color:var(--text2);margin-top:4px;line-height:1.6">
        ${r.scamDetail}
      </div>
    </div>

    ${r.evidence && r.evidence.length ? `
      <div class="detail-item" style="margin-bottom:1rem">
        <label>หลักฐาน (${r.evidence.length} ไฟล์)</label>
        ${r.evidence.map(e => `
          <div style="display:flex;align-items:center;gap:8px;padding:7px 10px;background:var(--surface2);border-radius:var(--radius-sm);margin-top:5px;font-size:0.83rem;">
            📎 ${e}
          </div>`).join("")}
      </div>` : ""}

    <div class="divider"></div>

    <label style="font-size:0.8rem;font-weight:700;color:var(--text3);letter-spacing:0.05em;display:block;margin-bottom:6px">หมายเหตุของผู้ตรวจสอบ (ไม่บังคับ)</label>
    <textarea class="review-note" id="reviewNote" placeholder="เหตุผลที่อนุมัติ / ปฏิเสธ..."></textarea>
  `;

  document.getElementById("modalFooter").innerHTML = `
    <button class="btn btn-ghost" onclick="closeModal()">ยกเลิก</button>
    <button class="btn btn-danger" onclick="rejectReport('${r.id}')">❌ ปฏิเสธ</button>
    <button class="btn btn-success" onclick="approveReport('${r.id}')">✅ อนุมัติและเพิ่มฐานข้อมูล</button>
  `;

  document.getElementById("reviewModal").style.display = "flex";
}

// ── Modal: Edit Verified ──────────────────────────────────────────────────────
function openVerifiedModal(id) {
  const rec = VERIFIED_RECORDS.find(r => r.id === id);
  if (!rec) return;

  document.getElementById("modalTitle").textContent = `✏️ แก้ไขข้อมูล #${rec.id}`;

  document.getElementById("modalBody").innerHTML = `
    <div class="detail-grid">
      <div class="detail-item">
        <label>ชื่อผู้ต้องสงสัย</label>
        <input type="text" id="editName" value="${rec.suspectName || ""}" style="width:100%;padding:8px 12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font-size:0.88rem;outline:none" />
      </div>
      <div class="detail-item">
        <label>เบอร์โทร</label>
        <input type="text" id="editPhone" value="${rec.suspectPhone || ""}" style="width:100%;padding:8px 12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font-size:0.88rem;outline:none" />
      </div>
      <div class="detail-item">
        <label>เลขบัญชี</label>
        <input type="text" id="editAccount" value="${rec.suspectAccount || ""}" style="width:100%;padding:8px 12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font-size:0.88rem;outline:none" />
      </div>
      <div class="detail-item">
        <label>ธนาคาร</label>
        <input type="text" id="editBank" value="${rec.suspectBank || ""}" style="width:100%;padding:8px 12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font-size:0.88rem;outline:none" />
      </div>
    </div>
    <div class="detail-item" style="margin-top:0.75rem">
      <label>รายละเอียด</label>
      <textarea id="editDetail" style="width:100%;padding:8px 12px;border:1.5px solid var(--border);border-radius:var(--radius-sm);background:var(--bg);color:var(--text);font-size:0.88rem;min-height:90px;resize:vertical;outline:none">${rec.scamDetail || ""}</textarea>
    </div>
  `;

  document.getElementById("modalFooter").innerHTML = `
    <button class="btn btn-ghost" onclick="closeModal()">ยกเลิก</button>
    <button class="btn btn-primary" onclick="saveEdit('${rec.id}')">💾 บันทึก</button>
  `;

  document.getElementById("reviewModal").style.display = "flex";
}

function saveEdit(id) {
  const rec = VERIFIED_RECORDS.find(r => r.id === id);
  if (!rec) return;
  rec.suspectName = document.getElementById("editName").value;
  rec.suspectPhone = document.getElementById("editPhone").value;
  rec.suspectAccount = document.getElementById("editAccount").value;
  rec.suspectBank = document.getElementById("editBank").value;
  rec.scamDetail = document.getElementById("editDetail").value;

  closeModal();
  renderVerifiedTable();
  renderFeedAdmin();
  renderStats();
  showToast("💾 บันทึกข้อมูลเรียบร้อย", "success");
}

// ── Approve / Reject ──────────────────────────────────────────────────────────
async function approveReport(id) {
  const report = PENDING_REPORTS.find(r => r.id === id);
  if (!report) return;

  const note = document.getElementById("reviewNote")?.value || "";

  // Move to verified
  const newRecord = {
    id: "R" + String(VERIFIED_RECORDS.length + 101),
    suspectName: report.suspectName,
    suspectPhone: report.suspectPhone,
    suspectAccount: report.suspectAccount,
    suspectBank: report.suspectBank,
    scamType: report.scamType,
    scamDetail: report.scamDetail,
    reportCount: 1,
    date: new Date().toISOString().split("T")[0],
    status: "approved",
    showOnFeed: true,
    reviewNote: note,
  };

  VERIFIED_RECORDS.push(newRecord);
  PENDING_REPORTS = PENDING_REPORTS.filter(r => r.id !== id);

  if (!CONFIG.DEMO_MODE) {
    try { await syncToAppSheet("add", newRecord); } catch(e) { console.error(e); }
  }

  closeModal();
  renderPendingTable();
  renderVerifiedTable();
  renderFeedAdmin();
  renderStats();
  showToast("✅ อนุมัติและเพิ่มเข้าฐานข้อมูลแล้ว", "success");
}

async function rejectReport(id) {
  const report = PENDING_REPORTS.find(r => r.id === id);
  if (!report) return;

  PENDING_REPORTS = PENDING_REPORTS.filter(r => r.id !== id);
  VERIFIED_RECORDS.push({ ...report, status: "rejected", showOnFeed: false });

  closeModal();
  renderPendingTable();
  renderVerifiedTable();
  renderStats();
  showToast("❌ ปฏิเสธรายงานแล้ว", "info");
}

function quickApprove(id) {
  selectedReport = PENDING_REPORTS.find(r => r.id === id);
  approveReport(id);
}

function quickReject(id) {
  if (!confirm("ยืนยันการปฏิเสธรายงาน #" + id + "?")) return;
  rejectReport(id);
}

function deleteRecord(id) {
  if (!confirm("ยืนยันการลบข้อมูล #" + id + "? การกระทำนี้ไม่สามารถย้อนกลับได้")) return;
  VERIFIED_RECORDS = VERIFIED_RECORDS.filter(r => r.id !== id);
  renderVerifiedTable();
  renderFeedAdmin();
  renderStats();
  showToast("🗑️ ลบข้อมูลแล้ว", "danger");
}

// ── AppSheet Sync ─────────────────────────────────────────────────────────────
async function syncToAppSheet(action, data) {
  const url = `${CONFIG.APPSHEET_BASE_URL}/${CONFIG.APPSHEET_APP_ID}/tables/${CONFIG.APPSHEET_TABLE_RECORDS}/Action`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "ApplicationAccessKey": CONFIG.APPSHEET_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ Action: action === "add" ? "Add" : "Edit", Properties: { Locale: "th-TH" }, Rows: [data] }),
  });
  if (!res.ok) throw new Error("AppSheet sync error");
}

// ── Modal Close ───────────────────────────────────────────────────────────────
function closeModal() {
  document.getElementById("reviewModal").style.display = "none";
  selectedReport = null;
}

// ── Filters ───────────────────────────────────────────────────────────────────
function filterPending(e) { renderPendingTable(e.target.value); }
function filterVerified(e) { renderVerifiedTable(e.target.value); }

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg, type = "info") {
  const map = { info: "#6B8AFF", success: "#10B981", warning: "#F59E0B", danger: "#EF4444" };
  const icon = { info: "ℹ️", success: "✅", warning: "⚠️", danger: "❌" };
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.style.borderLeft = `3px solid ${map[type]}`;
  toast.innerHTML = `<span>${icon[type]}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = "0"; toast.style.transform = "translateY(8px)"; }, 3000);
  setTimeout(() => toast.remove(), 3400);
}

// ── Bind ──────────────────────────────────────────────────────────────────────
function bindEvents() {
  document.getElementById("pendingSearch")?.addEventListener("input", filterPending);
  document.getElementById("verifiedSearch")?.addEventListener("input", filterVerified);

  // Close modal on overlay click
  document.getElementById("reviewModal")?.addEventListener("click", e => {
    if (e.target === e.currentTarget) closeModal();
  });

  // Sidebar nav
  document.querySelectorAll(".sidebar-nav a[data-panel]").forEach(a => {
    a.addEventListener("click", e => { e.preventDefault(); switchPanel(a.dataset.panel); });
  });
}

// Expose
window.switchPanel = switchPanel;
window.toggleTheme = toggleTheme;
window.openReviewModal = openReviewModal;
window.openVerifiedModal = openVerifiedModal;
window.approveReport = approveReport;
window.rejectReport = rejectReport;
window.quickApprove = quickApprove;
window.quickReject = quickReject;
window.deleteRecord = deleteRecord;
window.saveEdit = saveEdit;
window.closeModal = closeModal;
window.toggleFeedVisibility = toggleFeedVisibility;
window.filterPending = filterPending;
window.filterVerified = filterVerified;
