/**
 * SIAKAD ADMIN PANEL - MAIN APPLICATION SCRIPT
 * Mata Kuliah: Pemrograman Web 2 (Client-Side Programming)
 * Fitur: Manajemen Data LocalStorage (Siswa, Guru, Kelas), Sidebar Mobile Drawer & Backdrop, Toast Notification, Global Utilities
 */

// ==========================================================================
// 3. TOAST NOTIFICATION
// ==========================================================================

function showToast(message, type = "success") {
  let toastContainer = document.querySelector(".toast-container");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.className = "toast-container";
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;

  const iconClass = type === "success" 
    ? "fa-circle-check text-success" 
    : type === "danger" 
    ? "fa-circle-xmark text-danger" 
    : "fa-triangle-exclamation text-warning";

  toast.innerHTML = `
    <i class="fa-solid ${iconClass}"></i>
    <div>
      <div style="font-weight: 600; font-size: 13px;">${message}</div>
    </div>
  `;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ==========================================================================
// 4. INISIALISASI & SIDEBAR MOBILE DRAWER
// ==========================================================================

document.addEventListener("DOMContentLoaded", async () => {
  const user = await guardPageAccess();
  if (!user) return;

  // Setup Mobile Drawer & Backdrop
  setupMobileDrawer();

  // Highlight menu aktif sesuai URL
  highlightActiveMenu();

  // Setup tombol logout
  setupLogoutButton();

  // Setup navigasi AJAX sidebar (tanpa reload penuh)
  initAjaxNav();
});

// ==========================================================================
// 5. NAVIGASI AJAX (Sidebar) - Ganti konten halaman tanpa reload penuh
// ==========================================================================

// Jalankan fn segera jika dokumen sudah siap, atau tunggu DOMContentLoaded
// jika belum. Dipakai oleh script khusus tiap halaman agar tetap berjalan
// saat di-load ulang via navigasi AJAX (DOMContentLoaded hanya terjadi sekali).
function onReady(fn) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", fn);
  } else {
    fn();
  }
}

let ajaxNavInFlight = false;
const AJAX_SKIP_SCRIPT_SRC = ["/assets/js/api.js", "/assets/js/main.js"];

function initAjaxNav() {
  const sidebar = document.querySelector(".sidebar");
  if (!sidebar) return;

  sidebar.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;

    const link = e.target.closest(".nav-link");
    if (!link || link.id === "btnLogout") return;
    if (link.target && link.target !== "_self") return;

    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || /^[a-z]+:/i.test(href)) return;
    if (!href.endsWith(".html")) return;

    let targetUrl;
    try {
      targetUrl = new URL(href, window.location.href);
    } catch (err) {
      return;
    }
    if (targetUrl.origin !== window.location.origin) return;

    e.preventDefault();
    if (targetUrl.pathname === window.location.pathname) return;

    const targetFile = targetUrl.pathname.split("/").pop();
    const allowedRoles = NAV_RULES[targetFile];
    if (allowedRoles && window.currentUser && !allowedRoles.includes(window.currentUser.role)) {
      window.location.href = targetUrl.href;
      return;
    }

    navigateToPage(targetUrl.href);
  });

  window.addEventListener("popstate", () => {
    navigateToPage(window.location.href, { skipPush: true });
  });
}

async function navigateToPage(url, opts = {}) {
  if (ajaxNavInFlight) {
    window.location.href = url;
    return;
  }
  ajaxNavInFlight = true;
  document.body.classList.add("ajax-loading");

  try {
    const res = await fetch(url, { credentials: "same-origin" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, "text/html");

    const newMain = doc.querySelector("main.content-area");
    const currentMain = document.querySelector("main.content-area");
    if (!newMain || !currentMain) throw new Error("Elemen .content-area tidak ditemukan");

    currentMain.replaceWith(newMain);

    const newFooter = doc.querySelector(".main-footer");
    const currentFooter = document.querySelector(".main-footer");
    if (newFooter && currentFooter) currentFooter.replaceWith(newFooter);

    document.querySelectorAll("body > .modal-overlay").forEach((m) => m.remove());
    doc.querySelectorAll("body > .modal-overlay").forEach((m) => document.body.appendChild(m));

    document.title = doc.title;
    if (!opts.skipPush) history.pushState({ ajaxNav: true }, "", url);

    highlightActiveMenu();
    window.scrollTo(0, 0);
    if (window.innerWidth <= 992) {
      document.querySelector(".sidebar")?.classList.remove("mobile-active");
      document.querySelector(".sidebar-backdrop")?.classList.remove("active");
      document.body.classList.remove("sidebar-open-locked");
    }

    await runPageScripts(doc);
  } catch (err) {
    console.error("Navigasi AJAX gagal, memuat ulang halaman penuh:", err);
    window.location.href = url;
    return;
  } finally {
    ajaxNavInFlight = false;
    document.body.classList.remove("ajax-loading");
  }
}

async function runPageScripts(doc) {
  const scripts = Array.from(doc.body.querySelectorAll("script"));
  for (const oldScript of scripts) {
    const src = oldScript.getAttribute("src");
    if (src && AJAX_SKIP_SCRIPT_SRC.some((skip) => src.includes(skip))) continue;

    const newScript = document.createElement("script");
    if (src) {
      newScript.src = src;
      await new Promise((resolve) => {
        newScript.onload = resolve;
        newScript.onerror = resolve;
        document.body.appendChild(newScript);
      });
    } else {
      newScript.textContent = oldScript.textContent;
      document.body.appendChild(newScript);
    }
  }
}

// ==========================================================================
// 0. ROLE-BASED ACCESS GUARD
// ==========================================================================

const NAV_RULES = {
  "dashboard.html": ["admin", "guru"],
  "data-master.html": ["admin", "guru"],
  "data-guru.html": ["admin"],
  "data-kelas.html": ["admin", "guru"],
  "form.html": ["admin"],
  "form-guru.html": ["admin"],
  "form-kelas.html": ["admin"],
  "laporan.html": ["admin", "guru", "siswa"],
  "portal-ortu.html": ["orangtua"],
  "log-aktivitas.html": ["admin"],
  "data-user.html": ["admin"],
  "pengampu.html": ["admin"]
};

function currentPageFile() {
  return window.location.pathname.split("/").pop() || "index.html";
}

async function guardPageAccess() {
  const user = await getCurrentUser();
  const loginPath = window.location.pathname.includes("/pages/") ? "../index.html" : "index.html";
  const onLoginPage = currentPageFile() === "index.html";

  if (onLoginPage) {
    // Halaman login tidak boleh redirect ke dirinya sendiri (pernah menyebabkan reload tanpa henti).
    if (user) {
      window.location.href = ROLE_HOME[user.role] || "pages/dashboard.html";
    }
    return null;
  }

  if (!user) {
    window.location.href = loginPath;
    return null;
  }

  const page = currentPageFile();
  const allowedRoles = NAV_RULES[page];
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const home = ROLE_HOME[user.role] || "dashboard.html";
    const prefix = window.location.pathname.includes("/pages/") ? "../" : "";
    window.location.href = prefix + home;
    return null;
  }

  window.currentUser = user;
  filterSidebarForRole(user.role);
  renderSidebarUserCard(user);
  return user;
}

const ROLE_LABELS = { admin: "Super Admin", guru: "Guru", siswa: "Siswa", orangtua: "Wali Murid" };
const BRAND_SUBTITLES = { admin: "Admin Portal", guru: "Portal Guru", siswa: "Portal Siswa", orangtua: "Portal Orang Tua" };

function renderSidebarUserCard(user) {
  const nameEl = document.querySelector(".sidebar-footer .user-name");
  const roleEl = document.querySelector(".sidebar-footer .user-role");
  const avatarEl = document.querySelector(".sidebar-footer .user-avatar");
  const brandSubtitleEl = document.querySelector(".sidebar-brand .brand-text span");
  const displayName = user.nama || user.username;

  if (brandSubtitleEl) brandSubtitleEl.textContent = BRAND_SUBTITLES[user.role] || "";
  if (nameEl) nameEl.textContent = displayName;
  if (roleEl) roleEl.textContent = ROLE_LABELS[user.role] || user.role;
  if (avatarEl) {
    const initials = displayName
      .split(" ")
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase();
    avatarEl.textContent = initials || "?";
  }
}

function filterSidebarForRole(role) {
  const navLinks = document.querySelectorAll(".nav-link");
  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    if (!href) return;
    const linkFile = href.split("/").pop();
    const allowedRoles = NAV_RULES[linkFile];
    if (allowedRoles && !allowedRoles.includes(role)) {
      const li = link.closest("li");
      (li || link).style.display = "none";
    }
  });
}

function setupMobileDrawer() {
  const sidebar = document.querySelector(".sidebar");
  const sidebarToggleBtn = document.getElementById("sidebarToggleBtn");

  if (!sidebar) return;

  // Buat backdrop dinamis jika belum ada
  let backdrop = document.querySelector(".sidebar-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.className = "sidebar-backdrop";
    const container = document.querySelector(".app-layout") || document.body;
    container.appendChild(backdrop);
  }

  // Tambahkan tombol close (X) di dalam sidebar khusus mobile jika belum ada
  let sidebarBrand = sidebar.querySelector(".sidebar-brand");
  if (sidebarBrand && !sidebar.querySelector(".sidebar-mobile-close")) {
    const closeBtn = document.createElement("button");
    closeBtn.className = "sidebar-mobile-close";
    closeBtn.setAttribute("type", "button");
    closeBtn.setAttribute("aria-label", "Tutup Menu Navigasi");
    closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    closeBtn.setAttribute("title", "Tutup Menu");
    closeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeSidebar();
    });
    sidebarBrand.appendChild(closeBtn);
  }

  function openSidebar() {
    sidebar.classList.add("mobile-active");
    backdrop.classList.add("active");
    document.body.classList.add("sidebar-open-locked");
  }

  function closeSidebar() {
    sidebar.classList.remove("mobile-active");
    backdrop.classList.remove("active");
    document.body.classList.remove("sidebar-open-locked");
  }

  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (sidebar.classList.contains("mobile-active")) {
        closeSidebar();
      } else {
        openSidebar();
      }
    });
  }

  backdrop.addEventListener("click", (e) => {
    e.preventDefault();
    closeSidebar();
  });

  // Tutup sidebar jika salah satu link navigasi diklik di mobile setelah navigasi berjalan
  const navLinks = sidebar.querySelectorAll(".nav-link");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth <= 992) {
        setTimeout(() => {
          closeSidebar();
        }, 150);
      }
    });
  });

  // Tutup sidebar jika tekan tombol Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sidebar.classList.contains("mobile-active")) {
      closeSidebar();
    }
  });

  // Reset class jika ukuran layar di-resize ke desktop
  window.addEventListener("resize", () => {
    if (window.innerWidth > 992 && sidebar.classList.contains("mobile-active")) {
      closeSidebar();
    }
  });
}

function highlightActiveMenu() {
  const currentPath = window.location.pathname.split("/").pop();
  const navLinks = document.querySelectorAll(".nav-link");

  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    if (!href) return;

    link.classList.remove("active");

    const linkFile = href.split("/").pop();
    if (linkFile === currentPath || (currentPath === "" && linkFile === "dashboard.html")) {
      link.classList.add("active");
    }
  });
}

function setupLogoutButton() {
  const logoutBtn = document.getElementById("btnLogout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async (e) => {
      e.preventDefault();
      if (confirm("Apakah Anda yakin ingin keluar dari sistem SIAKAD?")) {
        await apiPost("/api/auth/logout", {});
        // Redirect ke login index.html
        if (window.location.pathname.includes("/pages/")) {
          window.location.href = "../index.html";
        } else {
          window.location.href = "index.html";
        }
      }
    });
  }
}
