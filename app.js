// ============================================================================
// Camp Registration Platform — app.js
// LocalStorage Persistence / Supabase Cloud DB · Pure JS SPA Router · Arabic RTL UI
// ============================================================================

// ─── Supabase Configuration ──────────────────────────────────────────────────
const SUPABASE_URL = "https://dsunytwatsggystrvsid.supabase.co"; 
const SUPABASE_KEY = "sb_publishable_gi_ofq5ZI7BhIzNQV0WsCQ_SArS21YS"; 

const isSupabaseConfigured = SUPABASE_URL !== "" && SUPABASE_URL !== "YOUR_SUPABASE_URL" && SUPABASE_KEY !== "" && SUPABASE_KEY !== "YOUR_SUPABASE_KEY";
let supabaseClient = null;

if (isSupabaseConfigured) {
  supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// ─── Initial Database Seed ──────────────────────────────────────────────────
const DEFAULT_ACTIVITIES = [
  {
    id: 1,
    name: "مخيم المغامرة الجبلية والغطاء الغابي (شريعة)",
    description: "مخيم في جبال الشريعة للنشاطات الجبلية والاستكشافية والرياضية.",
    availableSpots: 45,
    location: "الشريعة - البليدة",
    startDate: "2026-07-01",
    endDate: "2026-07-10",
    isActive: true
  },
  {
    id: 2,
    name: "المخيم الصيفي للروبوتات والذكاء الاصطناعي",
    description: "مخيم علمي تكنولوجي لتعليم أساسيات البرمجة، هندسة الروبوتات والذكاء الاصطناعي.",
    availableSpots: 25,
    location: "جامعة العلوم والتكنولوجيا - الجزائر العاصمة",
    startDate: "2026-07-15",
    endDate: "2026-07-25",
    isActive: true
  },
  {
    id: 3,
    name: "مخيم الغوص والرياضات المائية (فرسان البحر)",
    description: "مخيم بحري لتعليم مهارات السباحة والغطس والإنقاذ البحري.",
    availableSpots: 30,
    location: "شاطئ الحمدانية - تيبازة",
    startDate: "2026-08-01",
    endDate: "2026-08-10",
    isActive: true
  }
];

const DEFAULT_REGISTRATIONS = [
  {
    id: 1,
    referenceNumber: "REG-83921",
    fullName: "أحمد بن محمد",
    birthDate: "2005-05-12",
    gender: "male",
    phone: "+213 555 12 34 56",
    email: "ahmed@example.com",
    city: "الجزائر العاصمة",
    nationalId: "109837482912",
    activityId: 1,
    activityName: "مخيم المغامرة الجبلية والغطاء الغابي (شريعة)",
    status: "pending",
    bloodGroup: "O+",
    notes: "يعاني من حساسية خفيفة تجاه حبوب اللقاح.",
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(), // 1 day ago
    rejectionReason: null
  },
  {
    id: 2,
    referenceNumber: "REG-12948",
    fullName: "سارة بلقاسم",
    birthDate: "2007-09-22",
    gender: "female",
    phone: "+213 661 98 76 54",
    email: "sara@example.com",
    city: "وهران",
    nationalId: "208734918234",
    activityId: 2,
    activityName: "المخيم الصيفي للروبوتات والذكاء الاصطناعي",
    status: "accepted",
    bloodGroup: "A+",
    notes: "",
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(), // 12 hours ago
    rejectionReason: null
  }
];

// Initialize Storage
if (!localStorage.getItem("camp_activities")) {
  localStorage.setItem("camp_activities", JSON.stringify(DEFAULT_ACTIVITIES));
}
if (!localStorage.getItem("camp_registrations")) {
  localStorage.setItem("camp_registrations", JSON.stringify(DEFAULT_REGISTRATIONS));
}

// ─── Storage Accessors ──────────────────────────────────────────────────────
function getActivities() {
  return JSON.parse(localStorage.getItem("camp_activities")) || [];
}

function saveActivities(activities) {
  localStorage.setItem("camp_activities", JSON.stringify(activities));
}

async function getRegistrations() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabaseClient
      .from('registrations')
      .select('*');
    if (error) {
      console.error("Supabase error fetching registrations:", error);
      showToast("خطأ في الاتصال بقاعدة البيانات", "error");
      return [];
    }
    return data || [];
  } else {
    return JSON.parse(localStorage.getItem("camp_registrations")) || [];
  }
}

async function addRegistration(newReg) {
  if (isSupabaseConfigured) {
    const { id, ...regWithoutId } = newReg;
    const { data, error } = await supabaseClient
      .from('registrations')
      .insert([regWithoutId])
      .select();
    if (error) {
      console.error("Supabase insert error:", error);
      showToast("خطأ في تسجيل البيانات على السيرفر", "error");
      throw error;
    }
    return data && data.length ? data[0] : newReg;
  } else {
    const registrations = await getRegistrations();
    registrations.push(newReg);
    await saveRegistrations(registrations);
    return newReg;
  }
}

async function saveRegistrations(registrations) {
  if (!isSupabaseConfigured) {
    localStorage.setItem("camp_registrations", JSON.stringify(registrations));
  }
}

// ─── SPA Router ─────────────────────────────────────────────────────────────
function navigate(hash) {
  window.location.hash = hash;
}

async function handleRoute() {
  const hash = window.location.hash || "#home";
  
  // Admin authentication guard
  const isAuthenticated = sessionStorage.getItem("admin_authenticated") === "true";
  if (hash === "#admin-dashboard" && !isAuthenticated) {
    window.location.hash = "#admin-login";
    return;
  }
  if (hash === "#admin-login" && isAuthenticated) {
    window.location.hash = "#admin-dashboard";
    return;
  }

  // Deactivate all section elements
  document.querySelectorAll(".page-section").forEach(sec => sec.classList.remove("active"));
  
  // Show target section
  const targetId = `page-${hash.replace("#", "")}`;
  const targetSec = document.getElementById(targetId);
  if (targetSec) {
    targetSec.classList.add("active");
  } else {
    // 404 fallback: go to home
    window.location.hash = "#home";
    return;
  }

  // Nav menu headers and footers visibility mapping
  const siteHeader = document.getElementById("site-header");
  const siteFooter = document.getElementById("site-footer");
  
  if (hash === "#admin-login" || hash === "#admin-dashboard") {
    siteHeader.classList.add("hidden");
    siteFooter.classList.add("hidden");
  } else {
    siteHeader.classList.remove("hidden");
    siteFooter.classList.remove("hidden");
  }

  // Close mobile menu if open
  document.getElementById("mobile-menu").classList.remove("open");

  // Update Nav links
  const routeName = hash.replace("#", "");
  document.querySelectorAll(".nav-desktop .nav-link, .mobile-menu .mobile-nav-link").forEach(link => {
    if (link.getAttribute("data-route") === routeName || link.getAttribute("onclick")?.includes(hash)) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });

  // Page Specific Init logic
  if (hash === "#register") {
    initRegisterPage();
  } else if (hash === "#status") {
    initStatusPage();
  } else if (hash === "#admin-dashboard") {
    await initAdminDashboard();
  }

  // Initialize Lucide Icons
  lucide.createIcons();
}

window.addEventListener("hashchange", async () => {
  await handleRoute();
});
window.addEventListener("DOMContentLoaded", async () => {
  // Mobile Hamburger toggle
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  if (hamburgerBtn && mobileMenu) {
    hamburgerBtn.addEventListener("click", () => {
      mobileMenu.classList.toggle("open");
    });
  }

  await handleRoute();
});

// ─── Toast Notifications ────────────────────────────────────────────────────
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : ""}`;
  
  let icon = "check-circle-2";
  if (type === "error") icon = "alert-circle";
  
  toast.innerHTML = `
    <i data-lucide="${icon}" style="width: 1.25rem; height: 1.25rem;"></i>
    <span>${message}</span>
  `;
  
  container.appendChild(toast);
  lucide.createIcons();

  // Animation CSS styles matching toast
  toast.style.display = "flex";
  toast.style.alignItems = "center";
  toast.style.gap = "0.75rem";
  toast.style.background = type === "error" ? "var(--red-600)" : "var(--primary)";
  toast.style.color = "#fff";
  toast.style.padding = "0.75rem 1.25rem";
  toast.style.borderRadius = "var(--radius-xl)";
  toast.style.boxShadow = "var(--shadow-lg)";
  toast.style.fontSize = "0.875rem";
  toast.style.fontWeight = "600";
  toast.style.animation = "slideUp 200ms ease-out";

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 300ms ease-out";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ─── Registration Page Logic ────────────────────────────────────────────────
function initRegisterPage() {
  // Reset Form Screen
  document.getElementById("register-form-container").classList.remove("hidden");
  document.getElementById("register-success").classList.add("hidden");
  document.getElementById("register-form").reset();
  
  // Load activities in dropdown selection
  const selectActivity = document.getElementById("activityId");
  selectActivity.innerHTML = '<option value="" disabled selected>اختر المخيم المناسب</option>';
  
  const activities = getActivities().filter(a => a.isActive);
  activities.forEach(act => {
    const opt = document.createElement("option");
    opt.value = act.id;
    opt.textContent = act.name;
    selectActivity.appendChild(opt);
  });
}

// Handle registration submit
document.getElementById("register-form")?.addEventListener("submit", async function(e) {
  e.preventDefault();
  
  const fullName = document.getElementById("fullName").value.trim();
  const birthDate = document.getElementById("birthDate").value;
  const gender = document.querySelector('input[name="gender"]:checked')?.value || "male";
  const nationalId = document.getElementById("nationalId").value.trim();
  const city = document.getElementById("city").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const email = document.getElementById("email").value.trim();
  const activityId = parseInt(document.getElementById("activityId").value);
  const bloodGroup = document.getElementById("bloodGroup").value;
  const notes = document.getElementById("notes").value.trim();

  // Reset errors
  document.querySelectorAll(".form-error").forEach(el => el.textContent = "");

  let hasError = false;

  if (fullName.length < 3) {
    document.getElementById("err-fullName").textContent = "الاسم الكامل يجب أن يتكون من 3 أحرف على الأقل";
    hasError = true;
  }
  if (!birthDate) {
    document.getElementById("err-birthDate").textContent = "تاريخ الميلاد مطلوب";
    hasError = true;
  }
  if (city.length < 2) {
    document.getElementById("err-city").textContent = "المدينة مطلوبة";
    hasError = true;
  }
  if (phone.length < 8) {
    document.getElementById("err-phone").textContent = "رقم الهاتف غير صحيح";
    hasError = true;
  }
  if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
    document.getElementById("err-email").textContent = "البريد الإلكتروني غير صحيح";
    hasError = true;
  }
  if (!activityId) {
    document.getElementById("err-activityId").textContent = "يرجى اختيار النشاط أو المخيم";
    hasError = true;
  }
  if (!bloodGroup) {
    document.getElementById("err-bloodGroup").textContent = "يرجى اختيار زمرة الدم";
    hasError = true;
  }

  if (hasError) return;

  // Retrieve selected activity name and check spots
  const activities = getActivities();
  const activityIndex = activities.findIndex(a => a.id === activityId);
  if (activityIndex === -1) {
    showToast("النشاط المحدد غير موجود", "error");
    return;
  }
  const activity = activities[activityIndex];

  if (activity.availableSpots <= 0) {
    showToast("عذراً، لا توجد مقاعد شاغرة في هذا المخيم", "error");
    return;
  }

  // Generate unique registration ref: REG-XXXXX
  const registrations = await getRegistrations();
  let refNum = "";
  let isUnique = false;
  while (!isUnique) {
    const rand = Math.floor(10000 + Math.random() * 90000);
    refNum = `REG-${rand}`;
    if (!registrations.some(r => r.referenceNumber === refNum)) {
      isUnique = true;
    }
  }

  // Create registration object
  const newReg = {
    id: registrations.length ? Math.max(...registrations.map(r => r.id)) + 1 : 1,
    referenceNumber: refNum,
    fullName,
    birthDate,
    gender,
    phone,
    email,
    city,
    nationalId: nationalId || null,
    activityId,
    activityName: activity.name,
    status: "pending",
    bloodGroup,
    notes,
    createdAt: new Date().toISOString(),
    rejectionReason: null
  };

  // Decrement spots
  activities[activityIndex].availableSpots -= 1;
  saveActivities(activities);

  // Save registration (calls Supabase or localStorage fallback)
  try {
    await addRegistration(newReg);
    
    // Show Success Screen
    document.getElementById("register-form-container").classList.add("hidden");
    document.getElementById("register-success").classList.remove("hidden");
    document.getElementById("success-ref-number").textContent = refNum;
    
    showToast("تم إرسال طلبك بنجاح");
  } catch (err) {
    // Restore spot count if save failed
    activities[activityIndex].availableSpots += 1;
    saveActivities(activities);
    showToast("فشل التسجيل، يرجى المحاولة لاحقاً", "error");
  }
  
  lucide.createIcons();
});

// ─── Status Check Page Logic ────────────────────────────────────────────────
function initStatusPage() {
  document.getElementById("status-result").classList.add("hidden");
  document.getElementById("status-error").classList.add("hidden");
  document.getElementById("status-form").reset();
}

document.getElementById("status-form")?.addEventListener("submit", async function(e) {
  e.preventDefault();
  
  const query = document.getElementById("status-query").value.trim();
  if (!query) return;

  const registrations = await getRegistrations();
  // Find by reference number (case-insensitive) or email
  const match = registrations.find(r => 
    r.referenceNumber.toLowerCase() === query.toLowerCase() || 
    r.email.toLowerCase() === query.toLowerCase()
  );

  const resultBox = document.getElementById("status-result");
  const errorBox = document.getElementById("status-error");

  if (!match) {
    resultBox.classList.add("hidden");
    errorBox.classList.remove("hidden");
    return;
  }

  errorBox.classList.add("hidden");
  
  // Populate result details
  document.getElementById("result-ref").textContent = match.referenceNumber;
  document.getElementById("result-name").textContent = match.fullName;
  document.getElementById("result-activity-name").textContent = match.activityName;
  document.getElementById("result-phone").textContent = match.phone;
  document.getElementById("result-email").textContent = match.email;

  // Build Status Badge
  const badgeContainer = document.getElementById("result-status-badge");
  const msgBoxContainer = document.getElementById("result-status-msg-box");
  
  if (match.status === "accepted") {
    badgeContainer.innerHTML = `<span class="badge badge-green badge-lg"><i data-lucide="check-circle-2"></i> مقبول</span>`;
    msgBoxContainer.innerHTML = `
      <div class="status-msg accepted">
        <h4><i data-lucide="check-circle-2"></i> مرحباً بك معنا!</h4>
        <p>تم قبول طلب انضمامك بنجاح. سيتم إرسال رسالة إلى بريدك الإلكتروني تحتوي على تفاصيل البرنامج، قائمة الأدوات المطلوبة، وتعليمات التجمع قريباً.</p>
      </div>
    `;
  } else if (match.status === "rejected") {
    badgeContainer.innerHTML = `<span class="badge badge-red badge-lg"><i data-lucide="x-circle"></i> مرفوض</span>`;
    msgBoxContainer.innerHTML = `
      <div class="status-msg rejected">
        <h4><i data-lucide="x-circle"></i> نعتذر لعدم قبول الطلب</h4>
        ${match.rejectionReason ? `<p class="mb-2" style="font-weight: 600;">السبب: ${match.rejectionReason}</p>` : ""}
        <p>نظراً لعدم استيفاء الشروط أو اكتمال الطاقة الاستيعابية. يمكنك التقديم مجدداً في برامج أخرى مستقبلاً.</p>
        <button class="btn btn-outline btn-sm text-red-700 border-red-200 mt-4 bg-white" onclick="window.location.hash = '#register'" style="margin-top: 1rem;">إعادة التسجيل في مخيم آخر</button>
      </div>
    `;
  } else {
    // Pending
    badgeContainer.innerHTML = `<span class="badge badge-orange badge-lg"><i data-lucide="clock"></i> قيد المراجعة</span>`;
    msgBoxContainer.innerHTML = `
      <div class="status-msg pending">
        <h4><i data-lucide="clock"></i> طلبك قيد المعالجة</h4>
        <p>نقوم حالياً بمراجعة طلبك والتأكد من توفر الأماكن. سيتم تحديث حالة الطلب خلال 48 ساعة. شكراً لصبركم.</p>
      </div>
    `;
  }

  resultBox.classList.remove("hidden");
  lucide.createIcons();
});

// ─── Admin Login Page Logic ─────────────────────────────────────────────────
document.getElementById("login-form")?.addEventListener("submit", function(e) {
  e.preventDefault();
  
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  
  const errorBox = document.getElementById("login-error-msg");
  const errorText = document.getElementById("login-error-text");

  errorBox.classList.add("hidden");

  // Authentication check
  if (email === "admin@camps.dz" && password === "admin123") {
    sessionStorage.setItem("admin_authenticated", "true");
    sessionStorage.setItem("admin_email", email);
    window.location.hash = "#admin-dashboard";
    showToast("تم تسجيل الدخول بنجاح");
  } else {
    errorText.textContent = "البريد الإلكتروني أو كلمة المرور غير صحيحة";
    errorBox.classList.remove("hidden");
  }
});

// Admin Logout
document.getElementById("btn-admin-logout")?.addEventListener("click", function() {
  sessionStorage.removeItem("admin_authenticated");
  sessionStorage.removeItem("admin_email");
  window.location.hash = "#admin-login";
  showToast("تم تسجيل الخروج");
});

// ─── Clear All Registrations ─────────────────────────────────────────────────
function openClearModal() {
  document.getElementById("modal-clear-registrations").classList.remove("hidden");
  lucide.createIcons();
}

function closeClearModal() {
  document.getElementById("modal-clear-registrations").classList.add("hidden");
}

async function confirmClearRegistrations() {
  if (isSupabaseConfigured) {
    const { error } = await supabaseClient
      .from('registrations')
      .delete()
      .neq('id', 0); // Delete all rows
    if (error) {
      console.error("Supabase error clearing registrations:", error);
      showToast("خطأ في مسح البيانات", "error");
      return;
    }
  } else {
    localStorage.setItem("camp_registrations", JSON.stringify([]));
  }
  
  closeClearModal();
  
  // Refresh the dashboard
  await initAdminDashboard();
  
  showToast("تم مسح جميع المسجلين بنجاح");
}

// Close modal when clicking outside
document.getElementById("modal-clear-registrations")?.addEventListener("click", function(e) {
  if (e.target === this) closeClearModal();
});

// ─── Admin Dashboard Page Logic ─────────────────────────────────────────────
let activeAdminTab = "registrations";
let currentRejectId = null;

function switchAdminTab(tabName) {
  activeAdminTab = tabName;
  
  // Toggle triggers
  document.getElementById("tab-btn-registrations").classList.toggle("active", tabName === "registrations");
  document.getElementById("tab-btn-activities").classList.toggle("active", tabName === "activities");
  
  // Toggle contents
  document.getElementById("tab-content-registrations").classList.toggle("active", tabName === "registrations");
  document.getElementById("tab-content-activities").classList.toggle("active", tabName === "activities");
  
  lucide.createIcons();
}

async function initAdminDashboard() {
  // Update header email
  const emailVal = sessionStorage.getItem("admin_email") || "admin@camps.dz";
  document.getElementById("admin-session-email").textContent = emailVal;

  await renderStats();
  await renderRegistrationsTable();
  renderActivitiesList();
}

// Compute and render stats cards
async function renderStats() {
  const regs = await getRegistrations();
  const total = regs.length;
  const accepted = regs.filter(r => r.status === "accepted").length;
  const pending = regs.filter(r => r.status === "pending").length;
  const rejected = regs.filter(r => r.status === "rejected").length;

  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-accepted").textContent = accepted;
  document.getElementById("stat-pending").textContent = pending;
  document.getElementById("stat-rejected").textContent = rejected;
}

// Filters & search listeners
document.getElementById("admin-search-input")?.addEventListener("input", async () => {
  await renderRegistrationsTable();
});
document.getElementById("admin-filter-status")?.addEventListener("change", async () => {
  await renderRegistrationsTable();
});

// Render registrations list table
async function renderRegistrationsTable() {
  const body = document.getElementById("registrations-table-body");
  if (!body) return;

  const regs = await getRegistrations();
  const searchVal = (document.getElementById("admin-search-input")?.value || "").toLowerCase();
  const statusFilter = document.getElementById("admin-filter-status")?.value || "all";

  // Filter registrations
  const filtered = regs.filter(r => {
    const matchesSearch = r.fullName.toLowerCase().includes(searchVal) || r.referenceNumber.toLowerCase().includes(searchVal);
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Sort by date descending
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (filtered.length === 0) {
    body.innerHTML = `
      <tr>
        <td colspan="6" class="table-empty">
          <i data-lucide="alert-circle" style="width: 2.5rem; height: 2.5rem; margin: 0 auto 0.5rem; color: var(--fg-muted);"></i>
          <p>لا توجد طلبات مطابقة للبحث أو التصفية.</p>
        </td>
      </tr>
    `;
    lucide.createIcons();
    return;
  }

  body.innerHTML = "";
  filtered.forEach(r => {
    const tr = document.createElement("tr");

    // Status Badge HTML
    let badgeHTML = "";
    if (r.status === "accepted") {
      badgeHTML = `<span class="badge badge-green"><i data-lucide="check-circle-2"></i> مقبول</span>`;
    } else if (r.status === "rejected") {
      badgeHTML = `<span class="badge badge-red"><i data-lucide="x-circle"></i> مرفوض</span>`;
    } else {
      badgeHTML = `<span class="badge badge-orange"><i data-lucide="clock"></i> قيد الانتظار</span>`;
    }

    // National ID & City display
    const identitySub = r.nationalId ? r.nationalId : "بدون بطاقة";
    const regDate = new Date(r.createdAt).toLocaleDateString("ar-DZ", { year: "numeric", month: "short", day: "numeric" });

    // Buttons depending on status
    let actionButtons = "";
    if (r.status === "pending") {
      actionButtons = `
        <button class="btn btn-green-outline btn-sm btn-icon" onclick="approveRegistration(${r.id})" title="قبول الطلب">
          <i data-lucide="check" style="width: 1rem; height: 1rem;"></i>
        </button>
        <button class="btn btn-red-outline btn-sm btn-icon" onclick="openRejectModal(${r.id})" title="رفض الطلب">
          <i data-lucide="x" style="width: 1rem; height: 1rem;"></i>
        </button>
      `;
    }

    tr.innerHTML = `
      <td>
        <div class="table-cell-name">${r.fullName}</div>
        <div class="table-cell-sub">${r.email} | ${r.phone}</div>
      </td>
      <td>
        <div class="table-cell-name">${r.city}</div>
        <div class="table-cell-sub">${identitySub}</div>
      </td>
      <td style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
        ${r.activityName}
      </td>
      <td>${badgeHTML}</td>
      <td>${regDate}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-outline btn-sm btn-icon" onclick="viewRegistrationDetails(${r.id})" title="عرض التفاصيل">
            <i data-lucide="eye" style="width: 1rem; height: 1rem;"></i>
          </button>
          ${actionButtons}
        </div>
      </td>
    `;
    body.appendChild(tr);
  });

  lucide.createIcons();
}

// ─── Registration Actions (Accept / Reject / View) ──────────────────────────
// ─── Registration Actions (Accept / Reject / View) ──────────────────────────
async function approveRegistration(id) {
  if (isSupabaseConfigured) {
    const { error } = await supabaseClient
      .from('registrations')
      .update({ status: 'accepted', rejectionReason: null })
      .eq('id', id);
    if (error) {
      console.error("Supabase error approving registration:", error);
      showToast("حدث خطأ أثناء تحديث حالة الطلب", "error");
      return;
    }
  } else {
    const regs = await getRegistrations();
    const index = regs.findIndex(r => r.id === id);
    if (index === -1) return;

    regs[index].status = "accepted";
    regs[index].rejectionReason = null;
    await saveRegistrations(regs);
  }

  showToast("تم قبول طلب المشارك بنجاح");
  await renderStats();
  await renderRegistrationsTable();
}

function openRejectModal(id) {
  currentRejectId = id;
  const modal = document.getElementById("modal-reject");
  modal.classList.remove("hidden");
  document.getElementById("reject-reason-input").value = "";
  lucide.createIcons();
}

function closeRejectModal() {
  document.getElementById("modal-reject").classList.add("hidden");
  currentRejectId = null;
}

document.getElementById("btn-confirm-reject")?.addEventListener("click", async function() {
  if (currentRejectId === null) return;
  const reason = document.getElementById("reject-reason-input").value.trim();
  if (!reason) {
    showToast("يرجى كتابة سبب الرفض أولاً", "error");
    return;
  }

  const regs = await getRegistrations();
  const index = regs.findIndex(r => r.id === currentRejectId);
  if (index === -1) return;

  // Restore spot count if rejecting a previously accepted reservation
  const actId = regs[index].activityId;
  const statusBefore = regs[index].status;
  
  if (isSupabaseConfigured) {
    const { error } = await supabaseClient
      .from('registrations')
      .update({ status: 'rejected', rejectionReason: reason })
      .eq('id', currentRejectId);
    if (error) {
      console.error("Supabase error rejecting registration:", error);
      showToast("حدث خطأ أثناء تحديث حالة الطلب", "error");
      return;
    }
  } else {
    regs[index].status = "rejected";
    regs[index].rejectionReason = reason;
    await saveRegistrations(regs);
  }

  // If a previously accepted registration got rejected, return the spot
  if (statusBefore === "accepted") {
    const acts = getActivities();
    const actIdx = acts.findIndex(a => a.id === actId);
    if (actIdx !== -1) {
      acts[actIdx].availableSpots += 1;
      saveActivities(acts);
    }
  }

  showToast("تم رفض طلب المشارك بنجاح");
  closeRejectModal();
  await renderStats();
  await renderRegistrationsTable();
  renderActivitiesList(); // Refresh spot counts if any
});

async function viewRegistrationDetails(id) {
  const regs = await getRegistrations();
  const reg = regs.find(r => r.id === id);
  if (!reg) return;

  // Set detail text values
  document.getElementById("detail-fullName").textContent = reg.fullName;
  document.getElementById("detail-ref").textContent = reg.referenceNumber;
  document.getElementById("detail-gender").textContent = reg.gender === "male" ? "ذكر" : "أنثى";
  document.getElementById("detail-birthDate").textContent = reg.birthDate;
  document.getElementById("detail-email").textContent = reg.email;
  document.getElementById("detail-phone").textContent = reg.phone;
  document.getElementById("detail-city").textContent = reg.city;
  document.getElementById("detail-nationalId").textContent = reg.nationalId || "—";
  document.getElementById("detail-activityName").textContent = reg.activityName;
  
  const createdDate = new Date(reg.createdAt).toLocaleString("ar-DZ", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  document.getElementById("detail-createdAt").textContent = createdDate;

  // Set blood group
  document.getElementById("detail-bloodGroup").textContent = reg.bloodGroup || "—";

  // Handle optional notes
  const notesContainer = document.getElementById("detail-notes-container");
  if (reg.notes) {
    document.getElementById("detail-notes").textContent = reg.notes;
    notesContainer.classList.remove("hidden");
  } else {
    notesContainer.classList.add("hidden");
  }

  // Handle rejection reason
  const rejectContainer = document.getElementById("detail-reject-container");
  if (reg.status === "rejected" && reg.rejectionReason) {
    document.getElementById("detail-rejectionReason").textContent = reg.rejectionReason;
    rejectContainer.classList.remove("hidden");
  } else {
    rejectContainer.classList.add("hidden");
  }

  // Open details modal
  document.getElementById("modal-details").classList.remove("hidden");
  lucide.createIcons();
}

function closeDetailsModal() {
  document.getElementById("modal-details").classList.add("hidden");
}

// ─── Activities Management Tab Logic ────────────────────────────────────────
let editingActivityId = null;

// Render all activities in dashboard list
function renderActivitiesList() {
  const container = document.getElementById("activities-list-container");
  if (!container) return;

  const activities = getActivities();

  if (activities.length === 0) {
    container.innerHTML = `<div class="table-empty">لا توجد مخيمات مسجلة حالياً.</div>`;
    return;
  }

  container.innerHTML = "";
  activities.forEach(act => {
    const item = document.createElement("div");
    item.className = "activity-item";

    const isEditing = editingActivityId === act.id;

    let contentHTML = "";
    if (isEditing) {
      contentHTML = `
        <div class="inline-edit">
          <input type="text" id="edit-act-name-${act.id}" value="${act.name}">
          <button class="btn btn-primary btn-sm btn-icon" onclick="saveActivityEdit(${act.id})" title="حفظ">
            <i data-lucide="check" style="width: 0.875rem; height: 0.875rem;"></i>
          </button>
          <button class="btn btn-ghost btn-sm btn-icon" onclick="cancelActivityEdit()" title="إلغاء">
            <i data-lucide="x" style="width: 0.875rem; height: 0.875rem;"></i>
          </button>
        </div>
      `;
    } else {
      contentHTML = `
        <div class="activity-name ${!act.isActive ? 'inactive' : ''}" id="act-name-label-${act.id}">
          ${act.name}
        </div>
        <div class="activity-spots">
          <i data-lucide="users"></i>
          <span>${act.availableSpots} مقعد متاح</span>
        </div>
        <div class="activity-actions">
          <label class="toggle-switch" title="${act.isActive ? 'إلغاء التنشيط' : 'تنشيط'}">
            <input type="checkbox" ${act.isActive ? 'checked' : ''} onchange="toggleActivityStatus(${act.id})">
            <span class="toggle-track"></span>
          </label>
          <button class="btn btn-ghost btn-sm btn-icon" onclick="startActivityEdit(${act.id})" title="تعديل الاسم">
            <i data-lucide="edit-2" style="width: 0.875rem; height: 0.875rem;"></i>
          </button>
          <button class="btn btn-ghost btn-sm btn-icon text-red-600 hover:bg-red-50" onclick="deleteActivity(${act.id})" title="حذف">
            <i data-lucide="trash-2" style="width: 0.875rem; height: 0.875rem;"></i>
          </button>
        </div>
      `;
    }

    item.innerHTML = contentHTML;
    container.appendChild(item);
  });

  lucide.createIcons();
}

// Quick Add Activity
document.getElementById("btn-add-activity")?.addEventListener("click", function() {
  const nameInput = document.getElementById("quick-activity-name");
  const name = nameInput.value.trim();
  
  if (!name) {
    showToast("يرجى إدخال اسم المخيم أولاً", "error");
    return;
  }

  const activities = getActivities();
  const newId = activities.length ? Math.max(...activities.map(a => a.id)) + 1 : 1;

  const newActivity = {
    id: newId,
    name,
    description: name,
    availableSpots: 100, // default spots
    location: "—",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date(Date.now() + 365 * 24 * 3600000).toISOString().split("T")[0],
    isActive: true
  };

  activities.push(newActivity);
  saveActivities(activities);

  nameInput.value = "";
  showToast("تمت إضافة المخيم بنجاح");
  renderActivitiesList();
});

// Toggle Activity Active Status
function toggleActivityStatus(id) {
  const activities = getActivities();
  const idx = activities.findIndex(a => a.id === id);
  if (idx === -1) return;

  activities[idx].isActive = !activities[idx].isActive;
  saveActivities(activities);

  showToast(activities[idx].isActive ? "تم تنشيط المخيم" : "تم إلغاء تنشيط المخيم");
  renderActivitiesList();
}

// Edit Activity Inline Name
function startActivityEdit(id) {
  editingActivityId = id;
  renderActivitiesList();
}

function cancelActivityEdit() {
  editingActivityId = null;
  renderActivitiesList();
}

function saveActivityEdit(id) {
  const val = document.getElementById(`edit-act-name-${id}`).value.trim();
  if (!val) {
    showToast("اسم المخيم لا يمكن أن يكون فارغاً", "error");
    return;
  }

  const activities = getActivities();
  const idx = activities.findIndex(a => a.id === id);
  if (idx === -1) return;

  const oldName = activities[idx].name;
  activities[idx].name = val;
  saveActivities(activities);

  // Sync activityName in all registrations as well!
  const regs = getRegistrations();
  regs.forEach((r, rIdx) => {
    if (r.activityId === id) {
      regs[rIdx].activityName = val;
    }
  });
  saveRegistrations(regs);

  editingActivityId = null;
  showToast("تم تحديث اسم المخيم بنجاح");
  renderActivitiesList();
  renderRegistrationsTable(); // Sync table names
}

// Delete Activity
function deleteActivity(id) {
  if (!confirm("هل أنت متأكد من رغبتك في حذف هذا المخيم؟ لا يمكن التراجع عن هذا الإجراء.")) return;

  const activities = getActivities();
  const filtered = activities.filter(a => a.id !== id);
  saveActivities(filtered);

  showToast("تم حذف المخيم بنجاح");
  renderActivitiesList();
}

// ─── CSV Export Logic ───────────────────────────────────────────────────────
document.getElementById("btn-export-csv")?.addEventListener("click", function() {
  const regs = getRegistrations();
  if (regs.length === 0) {
    showToast("لا توجد بيانات لتصديرها", "error");
    return;
  }

  const headers = ["الرقم المرجعي", "الاسم الكامل", "البريد الإلكتروني", "رقم الهاتف", "الجنس", "تاريخ الميلاد", "المدينة", "رقم الهوية الوطنية", "النشاط/المخيم", "الحالة", "تاريخ التسجيل", "سبب الرفض"];
  
  const rows = regs.map(r => [
    r.referenceNumber,
    r.fullName,
    r.email,
    r.phone,
    r.gender === "male" ? "ذكر" : "أنثى",
    r.birthDate,
    r.city,
    r.nationalId || "—",
    r.activityName,
    r.status === "accepted" ? "مقبول" : r.status === "rejected" ? "مرفوض" : "قيد الانتظار",
    new Date(r.createdAt).toLocaleDateString("ar-DZ"),
    r.rejectionReason || "—"
  ]);

  // UTF-8 BOM byte marker so Excel opens it with Arabic characters correctly
  const csvContent = "\uFEFF" + [headers, ...rows].map(row => 
    row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")
  ).join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `registrations_export_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);

  showToast("تم تصدير ملف CSV بنجاح");
});
