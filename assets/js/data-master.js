/**
 * SIAKAD ADMIN PANEL - DATA MASTER SISWA SCRIPT
 * CRUD via REST API backend (SQLite). Guru hanya bisa mengedit nilai, bukan data master siswa.
 */

let currentDeleteNisn = null;
let allStudentsCache = [];
let mapelCache = [];
let guruMapelIds = null;

onReady(async () => {
  if (!window.currentUser) return;
  mapelCache = await apiGet("/api/nilai/mata-pelajaran");
  if (window.currentUser.role === "guru") {
    const assignments = await apiGet("/api/guru-mapel");
    guruMapelIds = new Set(assignments.map((a) => a.id_mapel));
  }
  await loadAndRenderStudents();
  setupFilters();
  setupModals();
  if (window.currentUser.role === "guru") {
    hideStudentWriteControls();
  }
});

function hideStudentWriteControls() {
  const ids = ["btnTambahBaruHeader", "btnTambahSiswaBaru"];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "none";
  });
}

async function loadAndRenderStudents() {
  allStudentsCache = await apiGet("/api/siswa");
  renderStudentTable(allStudentsCache);
}

// Render Data Tabel Siswa
function renderStudentTable(dataToRender) {
  const students = dataToRender || allStudentsCache;
  const tableBody = document.getElementById("studentTableBody");
  const totalCountEl = document.getElementById("totalRecordCount");
  const isGuru = window.currentUser && window.currentUser.role === "guru";

  if (!tableBody) return;

  if (totalCountEl) {
    totalCountEl.textContent = `${students.length} Data Siswa`;
  }

  if (students.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 36px; margin-bottom: 12px; display: block; opacity: 0.5;"></i>
          Tidak ada data siswa yang cocok dengan filter atau pencarian.
        </td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = students.map((student, index) => {
    const initials = student.nama
      .split(" ")
      .map(n => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

    const badgeClass = student.status === "Aktif" ? "badge-success" : "badge-danger";
    const genderBadge = student.gender === "L"
      ? '<span class="badge badge-cyan"><i class="fa-solid fa-mars"></i> L</span>'
      : '<span class="badge" style="background: rgba(247, 37, 133, 0.15); color: #f72585; border: 1px solid rgba(247, 37, 133, 0.35);"><i class="fa-solid fa-venus"></i> P</span>';

    const deleteButton = isGuru ? "" : `
            <button class="btn-action delete" title="Hapus Data" onclick="confirmDeleteStudent('${student.nisn}')">
              <i class="fa-solid fa-trash-can"></i>
            </button>`;
    const editTitle = isGuru ? "Edit Nilai" : "Edit Data";
    const editIcon = isGuru ? "fa-list-check" : "fa-pen-to-square";

    return `
      <tr>
        <td data-label="No" style="font-weight: 600; color: var(--text-muted); width: 40px;">${index + 1}</td>
        <td data-label="Profil Siswa">
          <div class="student-meta">
            <div class="student-meta-avatar">${initials}</div>
            <div>
              <div class="student-name">${escapeHtml(student.nama)}</div>
              <div class="student-nisn">NISN: ${escapeHtml(student.nisn)}</div>
            </div>
          </div>
        </td>
        <td data-label="L/P">${genderBadge}</td>
        <td data-label="Kelas & Jurusan">
          <div style="font-weight: 600; color: #fff;">${escapeHtml(student.kelas)}</div>
          <div style="font-size: 11.5px; color: var(--text-muted);">${escapeHtml(student.jurusan)}</div>
        </td>
        <td data-label="No. Telepon">
          <i class="fa-solid fa-phone" style="font-size: 11px; margin-right: 6px; color: var(--accent-cyan);"></i>
          ${escapeHtml(student.no_hp || "-")}
        </td>
        <td data-label="Status">
          <span class="badge ${badgeClass}">
            <i class="fa-solid ${student.status === "Aktif" ? "fa-circle-check" : "fa-circle-xmark"}"></i>
            ${escapeHtml(student.status)}
          </span>
        </td>
        <td data-label="Aksi">
          <div class="action-buttons">
            <button class="btn-action edit" title="${editTitle}" onclick="${isGuru ? `openNilaiModal('${student.nisn}')` : `openEditModal('${student.nisn}')`}">
              <i class="fa-solid ${editIcon}"></i>
            </button>${deleteButton}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

// Setup Fitur Filter dan Pencarian Real-Time
function setupFilters() {
  const searchInput = document.getElementById("searchStudentInput");
  const filterJurusan = document.getElementById("filterJurusan");
  const filterStatus = document.getElementById("filterStatus");

  function applyFilters() {
    const query = searchInput ? searchInput.value.toLowerCase().trim() : "";
    const selectedJurusan = filterJurusan ? filterJurusan.value : "";
    const selectedStatus = filterStatus ? filterStatus.value : "";

    const filtered = allStudentsCache.filter(student => {
      const matchQuery = student.nama.toLowerCase().includes(query) || student.nisn.includes(query);
      const matchJurusan = !selectedJurusan || student.jurusan === selectedJurusan;
      const matchStatus = !selectedStatus || student.status === selectedStatus;
      return matchQuery && matchJurusan && matchStatus;
    });

    renderStudentTable(filtered);
  }

  if (searchInput) searchInput.addEventListener("input", applyFilters);
  if (filterJurusan) filterJurusan.addEventListener("change", applyFilters);
  if (filterStatus) filterStatus.addEventListener("change", applyFilters);
}

// Setup Modal Konfirmasi Hapus & Edit
function setupModals() {
  // Modal Hapus
  const deleteModal = document.getElementById("deleteModal");
  const btnCancelDelete = document.getElementById("btnCancelDelete");
  const btnConfirmDelete = document.getElementById("btnConfirmDelete");

  if (btnCancelDelete && deleteModal) {
    btnCancelDelete.addEventListener("click", () => {
      deleteModal.classList.remove("active");
      currentDeleteNisn = null;
    });
  }

  if (btnConfirmDelete && deleteModal) {
    btnConfirmDelete.addEventListener("click", async () => {
      if (currentDeleteNisn) {
        await apiDelete(`/api/siswa/${currentDeleteNisn}`);
        deleteModal.classList.remove("active");
        currentDeleteNisn = null;
        await loadAndRenderStudents();
        showToast("Data siswa berhasil dihapus dari sistem.", "danger");
      }
    });
  }

  // Modal Edit (admin: data master siswa)
  const editModal = document.getElementById("editModal");
  const btnCancelEdit = document.getElementById("btnCancelEdit");
  const editForm = document.getElementById("editStudentForm");

  if (btnCancelEdit && editModal) {
    btnCancelEdit.addEventListener("click", () => {
      editModal.classList.remove("active");
    });
  }

  if (editForm) {
    editForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nisn = document.getElementById("editId").value;
      const nama = document.getElementById("editNama").value.trim();
      const gender = document.getElementById("editGender").value;
      const kelas = document.getElementById("editKelas").value;
      const jurusan = document.getElementById("editJurusan").value;
      const no_hp = document.getElementById("editNoHp").value.trim();
      const status = document.getElementById("editStatus").value;

      if (!nama || !nisn || !kelas || !jurusan) {
        showToast("Mohon lengkapi semua bidang wajib!", "warning");
        return;
      }

      const existing = allStudentsCache.find(s => s.nisn === nisn) || {};
      await apiPut(`/api/siswa/${nisn}`, { nama, gender, kelas, jurusan, no_hp, alamat: existing.alamat, status });
      editModal.classList.remove("active");
      await loadAndRenderStudents();
      showToast("Perubahan data siswa berhasil disimpan!", "success");
    });
  }

  // Modal Nilai (guru: hanya edit nilai, tidak bisa ubah/hapus data master)
  const nilaiModal = document.getElementById("nilaiModal");
  document.querySelectorAll("#btnCancelNilai").forEach(btn => {
    btn.addEventListener("click", () => nilaiModal && nilaiModal.classList.remove("active"));
  });
  const btnSimpanNilai = document.getElementById("btnSimpanNilai");
  if (btnSimpanNilai) {
    btnSimpanNilai.addEventListener("click", async () => {
      const rows = document.querySelectorAll("#nilaiModalList [data-nilai-id]");
      for (const row of rows) {
        const id = row.getAttribute("data-nilai-id");
        const tugas = Number(row.querySelector(".nilai-tugas").value);
        const uts = Number(row.querySelector(".nilai-uts").value);
        const uas = Number(row.querySelector(".nilai-uas").value);
        const akhir = Math.round(tugas * 0.3 + uts * 0.3 + uas * 0.4);
        const predikat = akhir >= 90 ? "A" : akhir >= 80 ? "B" : akhir >= 75 ? "C" : "D";
        await apiPut(`/api/nilai/${id}`, { nilai_tugas: tugas, nilai_uts: uts, nilai_uas: uas, nilai_akhir: akhir, predikat });
      }
      nilaiModal.classList.remove("active");
      showToast("Nilai berhasil disimpan!", "success");
    });
  }
}

// Buka Modal Konfirmasi Hapus
function confirmDeleteStudent(nisn) {
  const student = allStudentsCache.find(s => s.nisn === nisn);
  if (!student) return;

  currentDeleteNisn = nisn;
  const deleteTargetName = document.getElementById("deleteTargetName");
  if (deleteTargetName) {
    deleteTargetName.textContent = student.nama;
  }

  const deleteModal = document.getElementById("deleteModal");
  if (deleteModal) {
    deleteModal.classList.add("active");
  }
}

// Buka Modal Edit Siswa (admin)
function openEditModal(nisn) {
  const student = allStudentsCache.find(s => s.nisn === nisn);
  if (!student) return;

  document.getElementById("editId").value = student.nisn;
  document.getElementById("editNama").value = student.nama;
  document.getElementById("editNisn").value = student.nisn;
  document.getElementById("editGender").value = student.gender || "L";
  document.getElementById("editKelas").value = student.kelas;
  document.getElementById("editJurusan").value = student.jurusan;
  document.getElementById("editNoHp").value = student.no_hp || "";
  document.getElementById("editStatus").value = student.status || "Aktif";

  const editModal = document.getElementById("editModal");
  if (editModal) {
    editModal.classList.add("active");
  }
}

// Buka Modal Edit Nilai (guru)
async function openNilaiModal(nisn) {
  const student = allStudentsCache.find(s => s.nisn === nisn);
  if (!student) return;

  const allNilaiRows = await apiGet(`/api/nilai?nisn=${nisn}`);
  const nilaiRows = guruMapelIds ? allNilaiRows.filter((row) => guruMapelIds.has(row.id_mapel)) : allNilaiRows;
  const nameEl = document.getElementById("nilaiModalSiswaNama");
  if (nameEl) nameEl.textContent = `- ${student.nama}`;

  const list = document.getElementById("nilaiModalList");
  if (nilaiRows.length === 0) {
    list.innerHTML = `<p style="color: var(--text-muted); padding: 8px 0;">Anda tidak mengajar mata pelajaran apa pun untuk siswa ini.</p>`;
    const nilaiModal = document.getElementById("nilaiModal");
    if (nilaiModal) nilaiModal.classList.add("active");
    return;
  }
  list.innerHTML = nilaiRows.map(row => {
    const mapel = mapelCache.find(m => m.id === row.id_mapel);
    const mapelNama = mapel ? mapel.nama : row.id_mapel;
    return `
      <div class="form-group" data-nilai-id="${row.id}" style="border-bottom: 1px solid var(--glass-border); padding-bottom: 12px; margin-bottom: 12px;">
        <label class="form-label">${escapeHtml(mapelNama)}</label>
        <div style="display: flex; gap: 8px;">
          <input type="number" class="form-control nilai-tugas" value="${row.nilai_tugas}" placeholder="Tugas" title="Nilai Tugas">
          <input type="number" class="form-control nilai-uts" value="${row.nilai_uts}" placeholder="UTS" title="Nilai UTS">
          <input type="number" class="form-control nilai-uas" value="${row.nilai_uas}" placeholder="UAS" title="Nilai UAS">
        </div>
      </div>
    `;
  }).join("");

  const nilaiModal = document.getElementById("nilaiModal");
  if (nilaiModal) nilaiModal.classList.add("active");
}

// Helper Sanitasi HTML
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
