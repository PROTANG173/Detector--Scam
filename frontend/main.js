// ===========================
// SCAM DETECTOR — main.js
// Frontend Platform Logic
// ===========================

// ── AppSheet Config ──────────────────────────────────────────────────────────
const CONFIG = {
  // 🔧 ตั้งค่า AppSheet API ตรงนี้
  APPSHEET_APP_ID: "YOUR_APPSHEET_APP_ID",
  APPSHEET_API_KEY: "YOUR_APPSHEET_API_KEY",
  APPSHEET_TABLE_RECORDS: "ScamRecords",       // ตารางข้อมูลที่ verified แล้ว
  APPSHEET_TABLE_REPORTS: "PendingReports",    // ตารางรายงานที่รอตรวจสอบ
  APPSHEET_BASE_URL: "https://api.appsheet.com/api/v2/apps",
  // เปิด DEMO_MODE = true เพื่อใช้ข้อมูลจำลองโดยไม่ต้องเชื่อม AppSheet จริง
  DEMO_MODE: true,
};

// ── Demo Data (ใช้ระหว่าง DEMO_MODE = true) ─────────────────────────────────
const DEMO_RECORDS = [
  {
    id: "R001",
    name: "สมชาย ใจดำ",
    phone: "0812345678",
    bankAccount: "1234567890",
    bankName: "กสิกรไทย",
    scamType: "ซื้อขายออนไลน์",
    detail: "ประกาศขายโทรศัพท์มือถือ รับเงินโอนแล้วหายไป ไม่ส่งสินค้า มีผู้เสียหายมากกว่า 15 ราย",
    reportCount: 15,
    status: "verified",
    date: "2025-04-10",
    evidence: ["สลิปโอนเงิน.jpg", "หลักฐานแชท.png"],
  },
  {
    id: "R002",
    name: "มิจฉาชีพ CallCenter",
    phone: "0898765432",
    bankAccount: "0987654321",
    bankName: "ไทยพาณิชย์",
    scamType: "Call Center",
    detail: "แอบอ้างเป็นเจ้าหน้าที่ตำรวจ บอกว่าบัญชีเกี่ยวข้องคดียาเสพติด ขอให้โอนเงินเข้าบัญชีกลาง",
    reportCount: 42,
    status: "verified",
    date: "2025-03-22",
    evidence: ["บันทึกเสียง.mp3", "เลขโทร.png"],
  },
  {
    id: "R003",
    name: "หน้าม้าลงทุน",
    phone: "0656781234",
    bankAccount: "1122334455",
    bankName: "กรุงเทพ",
    scamType: "ลงทุนปลอม",
    detail: "ชักชวนลงทุนในแอปแชร์ลูกโซ่ รับประกันกำไร 30% ต่อเดือน เปิดให้ถอนได้ 3 เดือนแรก แล้วปิดตัวหนี",
    reportCount: 87,
    status: "verified",
    date: "2025-02-14",
    evidence: ["หน้าเว็บปลอม.png", "สลิป.jpg", "ประวัติแชท.pdf"],
  },
  {
    id: "R004",
    name: "แอดมินเพจปลอม",
    phone: "0723456789",
    bankAccount: "5544332211",
    bankName: "กรุงไทย",
    scamType: "Romance Scam",
    detail: "ทำทีเข้าหาทางโซเชียลมีเดีย อ้างเป็นทหารต่างชาติ หลอกให้โอนเงินค่าส่งของขวัญ",
    reportCount: 9,
    status: "verified",
    date: "2025-04-28",
    evidence: ["โปรไฟล์ปลอม.jpg"],
  },
];

// ── State ────────────────────────────────────────────────────────────────────
let currentPage = "search";
let currentTheme = localStorage.getItem("sd_theme") || "light";
let searchResults = [];
let uploadedFile = null;

// ── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  applyTheme(currentTheme);
  navigateTo("search");
  renderFeed();
  bindEvents();
  updateNavActive("search");
});

// ── Theme ────────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("sd_theme", theme);
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
}

function toggleTheme() {
  applyTheme(currentTheme === "dark" ? "light" : "dark");
}

// ── Navigation ───────────────────────────────────────────────────────────────
function navigateTo(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const el = document.getElementById("page-" + page);
  if (el) el.classList.add("active");
  currentPage = page;
  updateNavActive(page);
  window.scrollTo({ top: 0, behavior: "smooth" });
  // close mobile menu
  document.querySelector(".navbar-nav")?.classList.remove("open");
}

function updateNavActive(page) {
  document.querySelectorAll(".navbar-nav a").forEach(a => {
    a.classList.toggle("active", a.dataset.page === page);
  });
}

function toggleMobileMenu() {
  document.querySelector(".navbar-nav")?.classList.toggle("open");
}

// ── Tab switching (Search page) ───────────────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-pane").forEach(p => p.style.display = "none");
  document.querySelector(`.tab-btn[data-tab="${tab}"]`)?.classList.add("active");
  document.getElementById("tab-" + tab).style.display = "block";
}

// ── Search (Text) ────────────────────────────────────────────────────────────
async function doTextSearch() {
  const query = document.getElementById("searchInput").value.trim();
  if (!query) { showToast("⚠️ กรุณาใส่ข้อมูลที่ต้องการตรวจสอบ", "warning"); return; }

  setSearchLoading(true);

  try {
    let results;
    if (CONFIG.DEMO_MODE) {
      await delay(900);
      results = searchLocalRecords(query);
    } else {
      results = await fetchFromAppSheet(query);
    }
    renderSearchResults(results);
  } catch (e) {
    showToast("❌ ไม่สามารถค้นหาได้ กรุณาลองใหม่", "danger");
    console.error(e);
  } finally {
    setSearchLoading(false);
  }
}

function searchLocalRecords(query) {
  const q = query.toLowerCase().replace(/\s/g, "");
  return DEMO_RECORDS.filter(r =>
    r.name.toLowerCase().includes(q) ||
    r.phone.replace(/\D/g, "").includes(q.replace(/\D/g, "")) ||
    r.bankAccount.replace(/\D/g, "").includes(q.replace(/\D/g, ""))
  );
}

async function fetchFromAppSheet(query) {
  const url = `${CONFIG.APPSHEET_BASE_URL}/${CONFIG.APPSHEET_APP_ID}/tables/${CONFIG.APPSHEET_TABLE_RECORDS}/Action`;
  const body = {
    Action: "Find",
    Properties: { Locale: "th-TH" },
    Rows: [],
    Selector: `FILTER("${CONFIG.APPSHEET_TABLE_RECORDS}", OR(
      CONTAINS(LOWER([Name]), LOWER("${query}")),
      CONTAINS([Phone], "${query}"),
      CONTAINS([BankAccount], "${query}")
    ))`,
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "ApplicationAccessKey": CONFIG.APPSHEET_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("AppSheet error");
  const data = await res.json();
  return data.Rows || [];
}

function setSearchLoading(loading) {
  const btn = document.getElementById("searchBtn");
  if (!btn) return;
  btn.disabled = loading;
  btn.innerHTML = loading
    ? `<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> กำลังค้นหา...`
    : `<span>🔍</span> ตรวจสอบ`;
}

function renderSearchResults(results) {
  const container = document.getElementById("searchResults");
  if (!results || results.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">✅</div>
        <h3>ไม่พบข้อมูลในระบบ</h3>
        <p>ไม่พบประวัติการโกงสำหรับข้อมูลนี้<br>อย่างไรก็ตาม โปรดใช้วิจารณญาณในการทำธุรกรรมด้วยครับ</p>
      </div>`;
    return;
  }

  container.innerHTML = `
    <div class="alert alert-danger">
      <span>⚠️</span>
      <span>พบ <strong>${results.length} รายการ</strong> ที่ตรงกับข้อมูลที่ค้นหาในฐานข้อมูลการโกง</span>
    </div>
    ${results.map(r => buildResultCard(r)).join("")}`;
}

function buildResultCard(r) {
  const count = r.reportCount || r["ReportCount"] || 1;
  const riskLevel = count >= 20 ? "high" : count >= 5 ? "mid" : "low";
  const riskLabel = riskLevel === "high" ? "🔴 ความเสี่ยงสูง" : riskLevel === "mid" ? "🟡 ความเสี่ยงปานกลาง" : "🟠 ความเสี่ยงต่ำ";
  const evidenceList = (r.evidence || r["Evidence"] || []).map(e =>
    `<div class="evidence-item">📎 ${e}</div>`).join("");

  return `
    <div class="result-card">
      <div class="result-header">
        <span class="risk-badge risk-${riskLevel}">${riskLabel}</span>
        <span style="font-size:0.83rem;color:var(--text3)">รายงานโดยชุมชน: <strong style="color:var(--text)">${count} ราย</strong></span>
        <span style="font-size:0.83rem;color:var(--text3);margin-left:auto">${formatDate(r.date || r["Date"])}</span>
      </div>
      <div class="result-body">
        <div class="result-grid">
          <div class="result-item"><label>ชื่อ-นามสกุล</label><span>${r.name || r["Name"] || "-"}</span></div>
          <div class="result-item"><label>เบอร์โทรศัพท์</label><span>${r.phone || r["Phone"] || "-"}</span></div>
          <div class="result-item"><label>เลขบัญชี</label><span>${r.bankAccount || r["BankAccount"] || "-"}</span></div>
          <div class="result-item"><label>ธนาคาร</label><span>${r.bankName || r["BankName"] || "-"}</span></div>
          <div class="result-item"><label>ประเภทการโกง</label><span>${r.scamType || r["ScamType"] || "-"}</span></div>
        </div>
        <div style="background:var(--surface2);border-radius:var(--radius-sm);padding:12px 14px;font-size:0.88rem;color:var(--text2);margin-bottom:0.7rem;">
          <strong style="font-size:0.8rem;color:var(--text3);display:block;margin-bottom:4px;letter-spacing:0.05em;">รายละเอียด</strong>
          ${r.detail || r["Detail"] || "-"}
        </div>
        ${evidenceList ? `<div class="evidence-list"><div style="font-size:0.8rem;font-weight:600;color:var(--text3);margin-bottom:6px;letter-spacing:0.05em;">หลักฐาน</div>${evidenceList}</div>` : ""}
        <div class="alert alert-info mt-2" style="margin-bottom:0">
          <span>🤖</span>
          <span><strong>AI Note (เร็วๆ นี้):</strong> ระบบ AI จะวิเคราะห์และสรุปข้อมูลนี้ให้เข้าใจง่ายพร้อมแสดงเปอร์เซ็นต์ความน่าเชื่อถือ</span>
        </div>
      </div>
    </div>`;
}

// ── QR / Image Search ────────────────────────────────────────────────────────
function setupUploadArea(areaId, inputId, previewId) {
  const area = document.getElementById(areaId);
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  if (!area || !input) return;

  ["dragenter", "dragover"].forEach(e => area.addEventListener(e, ev => { ev.preventDefault(); area.classList.add("dragover"); }));
  ["dragleave", "drop"].forEach(e => area.addEventListener(e, ev => { ev.preventDefault(); area.classList.remove("dragover"); }));

  area.addEventListener("drop", ev => handleFile(ev.dataTransfer.files[0], preview, areaId));
  input.addEventListener("change", ev => handleFile(ev.target.files[0], preview, areaId));
}

function handleFile(file, previewEl, areaId) {
  if (!file || !file.type.startsWith("image/")) { showToast("⚠️ กรุณาเลือกไฟล์รูปภาพ", "warning"); return; }
  uploadedFile = file;
  const reader = new FileReader();
  reader.onload = e => {
    if (previewEl) { previewEl.src = e.target.result; previewEl.style.display = "block"; }
    showToast("📷 โหลดรูปภาพสำเร็จ", "success");
  };
  reader.readAsDataURL(file);
}

async function doImageSearch() {
  if (!uploadedFile) { showToast("⚠️ กรุณาเลือกรูปภาพก่อน", "warning"); return; }
  const btn = document.getElementById("imgSearchBtn");
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> กำลังวิเคราะห์...`;

  await delay(1500);

  document.getElementById("imgResults").innerHTML = `
    <div class="alert alert-info">
      <span>🤖</span>
      <span>ระบบกำลังพัฒนา: ฟีเจอร์วิเคราะห์ QR Code และสลิปด้วย AI จะพร้อมใช้งานในเร็วๆ นี้<br>
      ปัจจุบันข้อมูลจากภาพจะถูกตรวจสอบโดยทีมงานก่อน</span>
    </div>`;

  btn.disabled = false;
  btn.innerHTML = `<span>🔍</span> วิเคราะห์รูปภาพ`;
}

// ── Report Upload (Page 2) ───────────────────────────────────────────────────
async function submitReport(e) {
  e.preventDefault();
  const form = document.getElementById("reportForm");
  const submitBtn = document.getElementById("reportSubmitBtn");

  const reportData = {
    reporterName: document.getElementById("reporterName").value.trim(),
    reporterContact: document.getElementById("reporterContact").value.trim(),
    suspectName: document.getElementById("suspectName").value.trim(),
    suspectPhone: document.getElementById("suspectPhone").value.trim(),
    suspectAccount: document.getElementById("suspectAccount").value.trim(),
    suspectBank: document.getElementById("suspectBank").value.trim(),
    scamType: document.getElementById("scamType").value,
    scamDetail: document.getElementById("scamDetail").value.trim(),
    amountLost: document.getElementById("amountLost").value.trim(),
    incidentDate: document.getElementById("incidentDate").value,
    hasPoliceReport: document.getElementById("hasPoliceReport").checked,
    submittedAt: new Date().toISOString(),
    status: "pending",
  };

  if (!reportData.suspectPhone && !reportData.suspectAccount && !reportData.suspectName) {
    showToast("⚠️ กรุณาระบุอย่างน้อยหนึ่ง: ชื่อ / เบอร์โทร / เลขบัญชีผู้ต้องสงสัย", "warning");
    return;
  }

  if (!reportData.scamDetail) { showToast("⚠️ กรุณาอธิบายเหตุการณ์", "warning"); return; }

  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> กำลังส่งข้อมูล...`;

  try {
    if (CONFIG.DEMO_MODE) {
      await delay(1200);
      console.log("📋 Report submitted (DEMO):", reportData);
    } else {
      await sendReportToAppSheet(reportData);
    }

    // Success
    document.getElementById("reportFormWrap").style.display = "none";
    document.getElementById("reportSuccess").style.display = "block";
    showToast("✅ ส่งรายงานสำเร็จ ขอบคุณที่ช่วยปกป้องสังคม", "success");
  } catch (err) {
    showToast("❌ เกิดข้อผิดพลาด กรุณาลองใหม่", "danger");
    console.error(err);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = `📤 ส่งรายงาน`;
  }
}

async function sendReportToAppSheet(data) {
  const url = `${CONFIG.APPSHEET_BASE_URL}/${CONFIG.APPSHEET_APP_ID}/tables/${CONFIG.APPSHEET_TABLE_REPORTS}/Action`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "ApplicationAccessKey": CONFIG.APPSHEET_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ Action: "Add", Properties: { Locale: "th-TH" }, Rows: [data] }),
  });
  if (!res.ok) throw new Error("AppSheet add error");
}

function resetReportForm() {
  document.getElementById("reportFormWrap").style.display = "block";
  document.getElementById("reportSuccess").style.display = "none";
  document.getElementById("reportForm").reset();
}

// ── Feed (Page 3) ────────────────────────────────────────────────────────────
function renderFeed() {
  const container = document.getElementById("feedContainer");
  if (!container) return;

  const feedData = [...DEMO_RECORDS]
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  container.innerHTML = feedData.map(r => buildFeedCard(r)).join("");
}

function buildFeedCard(r) {
  const count = r.reportCount || 1;
  const tagClass = count >= 20 ? "tag-danger" : count >= 5 ? "tag-warning" : "tag-type";
  const riskLabel = count >= 20 ? "⚠️ ความเสี่ยงสูง" : count >= 5 ? "⚠️ ความเสี่ยงปานกลาง" : "📢 แจ้งเตือน";

  return `
    <div class="feed-card">
      <div class="feed-top">
        <div class="feed-tags">
          <span class="tag tag-type">${r.scamType}</span>
          <span class="tag ${tagClass}">${riskLabel}</span>
        </div>
        <span class="feed-meta">${formatDate(r.date)}</span>
      </div>
      <div class="feed-body">
        <h3>${r.scamType === "ซื้อขายออนไลน์" ? "⚠️ ระวัง! พบนักต้มตุ๋นในกลุ่มซื้อขาย" :
              r.scamType === "Call Center" ? "📞 แจ้งเตือน: Call Center หลอกลวง" :
              r.scamType === "ลงทุนปลอม" ? "💸 ระวัง! แชร์ลูกโซ่ลงทุนปลอม" : "❤️ ระวัง! Romance Scam"}</h3>
        <p>${r.detail}</p>
      </div>
      <div class="feed-info-row">
        ${r.phone ? `<span class="feed-info-chip">📱 ${r.phone}</span>` : ""}
        ${r.bankAccount ? `<span class="feed-info-chip">🏦 ${r.bankName} ${r.bankAccount}</span>` : ""}
        ${r.name ? `<span class="feed-info-chip">👤 ${r.name}</span>` : ""}
        <span class="feed-info-chip">📋 รายงาน ${count} ราย</span>
      </div>
    </div>`;
}

// ── Evidence Upload in Report Form ───────────────────────────────────────────
let evidenceFiles = [];

function handleEvidenceFiles(files) {
  const newFiles = Array.from(files);
  evidenceFiles.push(...newFiles);
  renderEvidenceList();
}

function renderEvidenceList() {
  const container = document.getElementById("evidenceList");
  if (!container) return;
  container.innerHTML = evidenceFiles.map((f, i) => `
    <div class="evidence-item">
      <span>${f.type.startsWith("image/") ? "🖼️" : "📄"}</span>
      <span style="flex:1;font-size:0.84rem">${f.name}</span>
      <span style="font-size:0.78rem;color:var(--text3)">${(f.size/1024).toFixed(1)} KB</span>
      <button onclick="removeEvidence(${i})" style="background:none;border:none;cursor:pointer;color:var(--danger);font-size:0.9rem">✕</button>
    </div>`).join("");
}

function removeEvidence(i) {
  evidenceFiles.splice(i, 1);
  renderEvidenceList();
}

// ── Utilities ────────────────────────────────────────────────────────────────
function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function formatDate(dateStr) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" });
}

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

  setTimeout(() => { toast.style.opacity = "0"; toast.style.transform = "translateY(8px)"; }, 3200);
  setTimeout(() => toast.remove(), 3600);
}

// ── Event Bindings ───────────────────────────────────────────────────────────
function bindEvents() {
  // Search enter key
  document.getElementById("searchInput")?.addEventListener("keydown", e => {
    if (e.key === "Enter") doTextSearch();
  });

  // Image search upload areas
  setupUploadArea("qrUploadArea", "qrFileInput", "qrPreview");
  setupUploadArea("evidenceUploadArea", "evidenceFileInput", null);

  // Evidence multiple files
  document.getElementById("evidenceFileInput")?.addEventListener("change", e => {
    handleEvidenceFiles(e.target.files);
  });

  // Report form submit
  document.getElementById("reportForm")?.addEventListener("submit", submitReport);

  // Tab buttons
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // Nav links
  document.querySelectorAll(".navbar-nav a[data-page]").forEach(a => {
    a.addEventListener("click", e => { e.preventDefault(); navigateTo(a.dataset.page); });
  });
}

// Expose functions for inline HTML calls
window.navigateTo = navigateTo;
window.toggleTheme = toggleTheme;
window.toggleMobileMenu = toggleMobileMenu;
window.switchTab = switchTab;
window.doTextSearch = doTextSearch;
window.doImageSearch = doImageSearch;
window.submitReport = submitReport;
window.resetReportForm = resetReportForm;
window.removeEvidence = removeEvidence;
