let allUsersCache = [];
let allSiswaCache = [];
let allGuruCache = [];

onReady(async () => {
  if (!window.currentUser) return;
  [allUsersCache, allSiswaCache, allGuruCache] = await Promise.all([
    apiGet("/api/users"),
    apiGet("/api/siswa"),
    apiGet("/api/guru"),
  ]);
  renderUserTable();
  setupUserModal();
});

function roleLabel(role) {
  return { admin: "Admin", guru: "Guru", siswa: "Siswa", orangtua: "Orang Tua" }[role] || role;
}

function renderUserTable() {
  const tbody = document.getElementById("userTableBody");
  if (!tbody) return;

  if (allUsersCache.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 36px; margin-bottom: 12px; display: block; opacity: 0.5;"></i>
          Belum ada akun.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = allUsersCache.map((u) => {
    const terhubung = u.role === "orangtua"
      ? (u.anak.length ? u.anak.map((a) => escapeHtmlUser(a.nama)).join(", ") : "-")
      : u.role === "siswa" ? (u.nisn || "-")
      : u.role === "guru" ? (u.nip || "-")
      : "-";
    const badgeClass = u.status_aktif === "Aktif" ? "badge-success" : "badge-danger";
    return `
      <tr>
        <td data-label="Username" style="font-weight:600;">${escapeHtmlUser(u.username)}</td>
        <td data-label="Nama">${escapeHtmlUser(u.nama || "-")}</td>
        <td data-label="Role"><span class="badge badge-cyan">${roleLabel(u.role)}</span></td>
        <td data-label="Terhubung">${terhubung}</td>
        <td data-label="Status"><span class="badge ${badgeClass}">${u.status_aktif}</span></td>
        <td data-label="Aksi">
          <div class="action-buttons">
            <button class="btn-action edit" title="Edit / Reset Password" onclick="openUserEditModal(${u.id})">
              <i class="fa-solid fa-key"></i>
            </button>
            <button class="btn-action delete" title="${u.status_aktif === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan'}" onclick="toggleUserStatus(${u.id})">
              <i class="fa-solid ${u.status_aktif === 'Aktif' ? 'fa-user-slash' : 'fa-user-check'}"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function setupUserModal() {
  const modal = document.getElementById("userModal");
  const roleSelect = document.getElementById("userRole");
  const form = document.getElementById("userForm");

  document.getElementById("btnTambahAkun").addEventListener("click", () => openUserCreateModal());
  [document.getElementById("btnCancelUser"), document.getElementById("btnCancelUser2")].forEach((btn) => {
    btn.addEventListener("click", () => modal.classList.remove("active"));
  });

  roleSelect.addEventListener("change", () => updateUserFormFields(roleSelect.value));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("userId").value;
    const role = roleSelect.value;
    const username = document.getElementById("userUsername").value.trim();
    const nama = document.getElementById("userNama").value.trim();
    const password = document.getElementById("userPassword").value;
    const nisn = role === "siswa" ? document.getElementById("userNisn").value : null;
    const nip = role === "guru" ? document.getElementById("userNip").value : null;
    const anakNisn = role === "orangtua"
      ? Array.from(document.getElementById("userAnak").selectedOptions).map((o) => o.value)
      : undefined;

    if (!id && !password) {
      showToast("Password wajib diisi untuk akun baru.", "warning");
      return;
    }

    try {
      if (id) {
        const body = { nama, status_aktif: undefined };
        if (password) body.password = password;
        if (anakNisn) body.anakNisn = anakNisn;
        await apiPut(`/api/users/${id}`, body);
        showToast("Akun berhasil diperbarui.", "success");
      } else {
        await apiPost("/api/users", { username, password, role, nisn, nip, nama, anakNisn });
        showToast("Akun baru berhasil dibuat.", "success");
      }
    } catch (err) {
      showToast(err.message || "Gagal menyimpan akun.", "danger");
      return;
    }

    allUsersCache = await apiGet("/api/users");
    renderUserTable();
    modal.classList.remove("active");
  });
}

function updateUserFormFields(role) {
  document.getElementById("userGroupSiswa").style.display = role === "siswa" ? "" : "none";
  document.getElementById("userGroupGuru").style.display = role === "guru" ? "" : "none";
  document.getElementById("userGroupOrtu").style.display = role === "orangtua" ? "" : "none";

  const nisnSelect = document.getElementById("userNisn");
  nisnSelect.innerHTML = allSiswaCache.map((s) => `<option value="${s.nisn}">${escapeHtmlUser(s.nama)} (${s.nisn})</option>`).join("");

  const nipSelect = document.getElementById("userNip");
  nipSelect.innerHTML = allGuruCache.map((g) => `<option value="${g.nip}">${escapeHtmlUser(g.nama)} (${g.nip})</option>`).join("");

  const anakSelect = document.getElementById("userAnak");
  anakSelect.innerHTML = allSiswaCache.map((s) => `<option value="${s.nisn}">${escapeHtmlUser(s.nama)} (${s.nisn})</option>`).join("");
}

function openUserCreateModal() {
  document.getElementById("userForm").reset();
  document.getElementById("userId").value = "";
  document.getElementById("userModalTitle").innerHTML = '<i class="fa-solid fa-user-plus" style="color: var(--accent-cyan);"></i> Buat Akun Baru';
  document.getElementById("userUsername").disabled = false;
  document.getElementById("userRole").disabled = false;
  document.getElementById("userPasswordLabel").textContent = "Password";
  document.getElementById("userPassword").placeholder = "Minimal 6 karakter";
  updateUserFormFields("siswa");
  document.getElementById("userModal").classList.add("active");
}

function openUserEditModal(id) {
  const u = allUsersCache.find((x) => x.id === id);
  if (!u) return;
  document.getElementById("userForm").reset();
  document.getElementById("userId").value = u.id;
  document.getElementById("userModalTitle").innerHTML = `<i class="fa-solid fa-key" style="color: var(--accent-cyan);"></i> Edit Akun ${escapeHtmlUser(u.username)}`;
  document.getElementById("userRole").value = u.role;
  document.getElementById("userRole").disabled = true;
  document.getElementById("userUsername").value = u.username;
  document.getElementById("userUsername").disabled = true;
  document.getElementById("userNama").value = u.nama || "";
  document.getElementById("userPasswordLabel").textContent = "Password Baru (kosongkan jika tidak diganti)";
  document.getElementById("userPassword").placeholder = "Biarkan kosong jika tidak diganti";
  updateUserFormFields(u.role);
  if (u.role === "orangtua") {
    const anakSelect = document.getElementById("userAnak");
    const anakNisnSet = new Set(u.anak.map((a) => a.nisn));
    Array.from(anakSelect.options).forEach((opt) => { opt.selected = anakNisnSet.has(opt.value); });
  }
  document.getElementById("userModal").classList.add("active");
}

async function toggleUserStatus(id) {
  const u = allUsersCache.find((x) => x.id === id);
  if (!u) return;
  const nextStatus = u.status_aktif === "Aktif" ? "Nonaktif" : "Aktif";
  await apiPut(`/api/users/${id}`, { status_aktif: nextStatus });
  allUsersCache = await apiGet("/api/users");
  renderUserTable();
  showToast(`Akun ${u.username} sekarang ${nextStatus}.`, nextStatus === "Aktif" ? "success" : "danger");
}

function escapeHtmlUser(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
