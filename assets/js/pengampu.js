let pengampuCache = [];
let pengampuGuruCache = [];
let pengampuMapelCache = [];
let pengampuKelasCache = [];

onReady(async () => {
  if (!window.currentUser) return;
  [pengampuCache, pengampuGuruCache, pengampuMapelCache, pengampuKelasCache] = await Promise.all([
    apiGet("/api/guru-mapel"),
    apiGet("/api/guru"),
    apiGet("/api/nilai/mata-pelajaran"),
    apiGet("/api/kelas"),
  ]);
  renderPengampuTable();
  setupPengampuModal();
});

function renderPengampuTable() {
  const tbody = document.getElementById("pengampuTableBody");
  if (!tbody) return;
  if (pengampuCache.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; padding: 40px; color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 36px; margin-bottom: 12px; display: block; opacity: 0.5;"></i>
          Belum ada penugasan mengajar.
        </td>
      </tr>
    `;
    return;
  }
  tbody.innerHTML = pengampuCache.map((p) => `
    <tr>
      <td data-label="Guru" style="font-weight:600;">${escapeHtmlPengampu(p.guru_nama)}</td>
      <td data-label="Mata Pelajaran">${escapeHtmlPengampu(p.mapel_nama)}</td>
      <td data-label="Kelas">${escapeHtmlPengampu(p.kelas_nama)}</td>
      <td data-label="Aksi">
        <div class="action-buttons">
          <button class="btn-action delete" title="Hapus Penugasan" onclick="deletePengampu(${p.id})">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

function setupPengampuModal() {
  const modal = document.getElementById("pengampuModal");
  document.getElementById("btnTambahPengampu").addEventListener("click", () => {
    document.getElementById("pengampuGuru").innerHTML = pengampuGuruCache.map((g) => `<option value="${g.nip}">${escapeHtmlPengampu(g.nama)}</option>`).join("");
    document.getElementById("pengampuMapel").innerHTML = pengampuMapelCache.map((m) => `<option value="${m.id}">${escapeHtmlPengampu(m.nama)}</option>`).join("");
    document.getElementById("pengampuKelas").innerHTML = pengampuKelasCache.map((k) => `<option value="${k.id}">${escapeHtmlPengampu(k.nama)}</option>`).join("");
    modal.classList.add("active");
  });
  [document.getElementById("btnCancelPengampu"), document.getElementById("btnCancelPengampu2")].forEach((btn) => {
    btn.addEventListener("click", () => modal.classList.remove("active"));
  });

  document.getElementById("pengampuForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const guru_nip = document.getElementById("pengampuGuru").value;
    const id_mapel = document.getElementById("pengampuMapel").value;
    const id_kelas = document.getElementById("pengampuKelas").value;
    await apiPost("/api/guru-mapel", { guru_nip, id_mapel, id_kelas });
    pengampuCache = await apiGet("/api/guru-mapel");
    renderPengampuTable();
    modal.classList.remove("active");
    showToast("Penugasan mengajar berhasil ditambahkan.", "success");
  });
}

async function deletePengampu(id) {
  await apiDelete(`/api/guru-mapel/${id}`);
  pengampuCache = await apiGet("/api/guru-mapel");
  renderPengampuTable();
  showToast("Penugasan mengajar dihapus.", "danger");
}

function escapeHtmlPengampu(str) {
  if (!str) return "";
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
