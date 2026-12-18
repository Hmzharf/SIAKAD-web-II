/**
 * SIAKAD ADMIN PANEL - LAPORAN & RAPOR SCRIPT
 * Data nilai/presensi dari REST API (role-scoped), ekspor CSV, dan
 * verifikasi keaslian rapor via QR code saat dicetak.
 */

let laporanSiswaList = [];
let laporanNilaiAll = [];
let laporanMapel = [];
let laporanSelectedNisn = null;

onReady(async () => {
  if (!window.currentUser) return;

  const tanggalEl = document.getElementById("raporTanggalCetak");
  if (tanggalEl) {
    tanggalEl.textContent = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }

  laporanMapel = await apiGet("/api/nilai/mata-pelajaran");

  const user = window.currentUser;
  if (user.role === "siswa") {
    laporanSiswaList = await apiGet("/api/siswa");
    laporanNilaiAll = await apiGet(`/api/nilai?nisn=${user.nisn}`);
    laporanSelectedNisn = user.nisn;
  } else {
    laporanSiswaList = await apiGet("/api/siswa");
    laporanNilaiAll = await apiGet("/api/nilai");
    setupSiswaPicker();
  }

  renderLaporanTable();
  renderLaporanStats();

  const btnCetak = document.getElementById("btnCetakRapor");
  if (btnCetak) {
    btnCetak.addEventListener("click", handleCetakRapor);
  }
});

function setupSiswaPicker() {
  const picker = document.getElementById("raporSiswaPicker");
  if (!picker) return;
  picker.innerHTML = laporanSiswaList.map(s => `<option value="${s.nisn}">${escapeHtmlLaporan(s.nama)}</option>`).join("");
  picker.style.display = "inline-block";
  laporanSelectedNisn = laporanSiswaList[0] ? laporanSiswaList[0].nisn : null;
  picker.addEventListener("change", () => { laporanSelectedNisn = picker.value; });
}

function nilaiForSiswa(nisn) {
  return laporanNilaiAll.filter(n => n.nisn === nisn);
}

function buildRowData(siswa) {
  const rows = nilaiForSiswa(siswa.nisn);
  const byMapel = {};
  rows.forEach(r => { byMapel[r.id_mapel] = r; });
  const perMapelAkhir = laporanMapel.map(m => (byMapel[m.id] ? byMapel[m.id].nilai_akhir : null));
  const validScores = perMapelAkhir.filter(v => v !== null);
  const avg = validScores.length ? validScores.reduce((a, b) => a + b, 0) / validScores.length : 0;
  const predikat = avg >= 90 ? "A" : avg >= 80 ? "B" : avg >= 75 ? "C" : "D";
  const tuntas = laporanMapel.every(m => {
    const v = byMapel[m.id] ? byMapel[m.id].nilai_akhir : null;
    return v !== null && v >= m.kkm;
  });
  return { siswa, byMapel, avg, predikat, tuntas };
}

function renderLaporanTable() {
  const tbody = document.getElementById("laporanTableBody");
  if (!tbody) return;

  const siswaToShow = window.currentUser.role === "siswa"
    ? laporanSiswaList.filter(s => s.nisn === window.currentUser.nisn)
    : laporanSiswaList;

  tbody.innerHTML = siswaToShow.map((siswa, index) => {
    const data = buildRowData(siswa);
    const mapelCells = laporanMapel.map(m => {
      const v = data.byMapel[m.id];
      return `<td data-label="${escapeHtmlLaporan(m.nama)}">${v ? v.nilai_akhir : "-"}</td>`;
    }).join("");
    const ketuntasanBadge = data.tuntas
      ? '<span class="badge badge-success">Tuntas</span>'
      : '<span class="badge badge-danger">Remedial</span>';
    const predikatBadgeClass = data.predikat === "A" ? "badge-cyan" : data.predikat === "D" ? "badge-danger" : "badge-warning";

    return `
      <tr>
        <td data-label="No">${index + 1}</td>
        <td data-label="Nama Siswa / NISN">
          <div style="font-weight: 600; color: #fff;">${escapeHtmlLaporan(siswa.nama)}</div>
          <div style="font-size: 11px; color: var(--text-muted);">NISN: ${escapeHtmlLaporan(siswa.nisn)}</div>
        </td>
        ${mapelCells}
        <td data-label="Nilai Akhir" style="font-weight: 700; color: var(--accent-cyan);">${data.avg.toFixed(1)}</td>
        <td data-label="Predikat"><span class="badge ${predikatBadgeClass}">${data.predikat}</span></td>
        <td data-label="Ketuntasan">${ketuntasanBadge}</td>
      </tr>
    `;
  }).join("");
}

function renderLaporanStats() {
  const siswaToShow = window.currentUser.role === "siswa"
    ? laporanSiswaList.filter(s => s.nisn === window.currentUser.nisn)
    : laporanSiswaList;

  const rowsData = siswaToShow.map(buildRowData);
  const avgAll = rowsData.length ? rowsData.reduce((a, r) => a + r.avg, 0) / rowsData.length : 0;
  const tuntasCount = rowsData.filter(r => r.tuntas).length;
  const ketuntasanPct = rowsData.length ? (tuntasCount / rowsData.length) * 100 : 0;

  const rataEl = document.getElementById("laporanStatRataRata");
  const predikatEl = document.getElementById("laporanStatPredikat");
  const ketuntasanEl = document.getElementById("laporanStatKetuntasan");
  if (rataEl) rataEl.textContent = avgAll.toFixed(1);
  if (predikatEl) {
    const p = avgAll >= 90 ? "Sangat Baik (A)" : avgAll >= 80 ? "Baik (B)" : avgAll >= 75 ? "Cukup (C)" : "Perlu Perbaikan (D)";
    predikatEl.textContent = `Predikat: ${p}`;
  }
  if (ketuntasanEl) ketuntasanEl.textContent = `${ketuntasanPct.toFixed(1)}%`;
}

async function handleCetakRapor() {
  const nisn = laporanSelectedNisn;
  if (!nisn) {
    window.print();
    return;
  }
  try {
    const today = new Date();
    const semester = "Ganjil";
    const tahunAjaran = "2026/2027";
    const { token } = await apiPost(`/api/laporan/${nisn}/verifikasi`, { semester, tahunAjaran });
    const verifyUrl = `${location.origin}/verify.html?token=${token}`;
    const canvas = document.getElementById("raporQrCanvas");
    if (canvas && window.QRCode) {
      await window.QRCode.toCanvas(canvas, verifyUrl, { width: 80, margin: 0 });
    }
  } catch (e) {
    showToast(e.message || "Gagal membuat verifikasi rapor", "warning");
  }
  window.print();
}

function exportReportToCSV() {
  const siswaToShow = window.currentUser.role === "siswa"
    ? laporanSiswaList.filter(s => s.nisn === window.currentUser.nisn)
    : laporanSiswaList;

  const header = ["No", "Nama Siswa", "NISN", ...laporanMapel.map(m => m.nama), "Nilai Akhir", "Predikat", "Ketuntasan"];
  const lines = [header.join(",")];

  siswaToShow.forEach((siswa, index) => {
    const data = buildRowData(siswa);
    const mapelValues = laporanMapel.map(m => (data.byMapel[m.id] ? data.byMapel[m.id].nilai_akhir : ""));
    const row = [
      index + 1, siswa.nama, siswa.nisn, ...mapelValues,
      data.avg.toFixed(1), data.predikat, data.tuntas ? "Tuntas" : "Remedial"
    ];
    lines.push(row.join(","));
  });

  const csvContent = "data:text/csv;charset=utf-8," + lines.join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "Rekap_Nilai_SIAKAD.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast("File Rekapitulasi CSV berhasil diunduh!", "success");
}

function escapeHtmlLaporan(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
