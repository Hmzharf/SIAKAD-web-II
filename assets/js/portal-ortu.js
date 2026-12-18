/**
 * SIAKAD - PORTAL ORANG TUA SCRIPT
 * Selektor anak (jika >1), rapor + presensi anak, dan early warning.
 */

let ortuAnakList = [];
let ortuMapel = [];
let ortuSelectedNisn = null;

const EARLY_WARNING_LABELS_ORTU = {
  nilai_di_bawah_kkm: "Nilai di bawah KKM",
  alpa_berlebih: "Alpa berlebih (≥ 3x dalam 30 hari)"
};

onReady(async () => {
  if (!window.currentUser) return;

  ortuMapel = await apiGet("/api/nilai/mata-pelajaran");
  ortuAnakList = await apiGet("/api/ortu/anak");

  const picker = document.getElementById("anakPicker");
  if (ortuAnakList.length > 1 && picker) {
    picker.innerHTML = ortuAnakList.map(a => `<option value="${a.nisn}">${escapeHtmlOrtu(a.nama)}</option>`).join("");
    picker.style.display = "inline-block";
    picker.addEventListener("change", () => loadAnakDetail(picker.value));
  }

  if (ortuAnakList.length > 0) {
    ortuSelectedNisn = ortuAnakList[0].nisn;
    await loadAnakDetail(ortuSelectedNisn);
  }
});

async function loadAnakDetail(nisn) {
  ortuSelectedNisn = nisn;
  const anak = ortuAnakList.find(a => a.nisn === nisn);
  const namaEl = document.getElementById("ortuNamaAnak");
  if (namaEl && anak) namaEl.textContent = `${anak.nama} — ${anak.kelas}`;

  const [nilaiRows, presensiRows, flagged] = await Promise.all([
    apiGet(`/api/ortu/anak/${nisn}/rapor`),
    apiGet(`/api/ortu/anak/${nisn}/presensi`),
    apiGet("/api/nilai/early-warning")
  ]);

  renderNilaiTable(nilaiRows);
  renderStats(nilaiRows, presensiRows);
  renderEarlyWarning(flagged.find(f => f.nisn === nisn));
}

function renderNilaiTable(nilaiRows) {
  const tbody = document.getElementById("ortuNilaiTableBody");
  if (!tbody) return;

  tbody.innerHTML = nilaiRows.map(row => {
    const mapel = ortuMapel.find(m => m.id === row.id_mapel);
    const mapelNama = mapel ? mapel.nama : row.id_mapel;
    const badgeClass = row.predikat === "A" ? "badge-cyan" : row.predikat === "D" ? "badge-danger" : "badge-warning";
    return `
      <tr>
        <td>${escapeHtmlOrtu(mapelNama)}</td>
        <td>${row.nilai_tugas}</td>
        <td>${row.nilai_uts}</td>
        <td>${row.nilai_uas}</td>
        <td style="font-weight: 700; color: var(--accent-cyan);">${row.nilai_akhir}</td>
        <td><span class="badge ${badgeClass}">${row.predikat}</span></td>
      </tr>
    `;
  }).join("");
}

function renderStats(nilaiRows, presensiRows) {
  const rataEl = document.getElementById("ortuStatRataRata");
  const hadirEl = document.getElementById("ortuStatHadir");
  const alpaEl = document.getElementById("ortuStatAlpa");

  if (rataEl) {
    const avg = nilaiRows.length ? nilaiRows.reduce((a, r) => a + r.nilai_akhir, 0) / nilaiRows.length : 0;
    rataEl.textContent = avg.toFixed(1);
  }
  if (hadirEl) {
    const hadirCount = presensiRows.filter(p => p.status === "Hadir").length;
    const pct = presensiRows.length ? (hadirCount / presensiRows.length) * 100 : 0;
    hadirEl.textContent = `${pct.toFixed(1)}%`;
  }
  if (alpaEl) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const alpaCount = presensiRows.filter(p => p.status === "Alpa" && new Date(p.tanggal) >= thirtyDaysAgo).length;
    alpaEl.textContent = `${alpaCount}x`;
  }
}

function renderEarlyWarning(flaggedEntry) {
  const panel = document.getElementById("earlyWarningPanel");
  const list = document.getElementById("earlyWarningList");
  if (!panel || !list) return;

  if (!flaggedEntry) {
    panel.style.display = "none";
    return;
  }

  const reasons = flaggedEntry.reasons.map(r => EARLY_WARNING_LABELS_ORTU[r] || r).join(", ");
  list.innerHTML = `<div class="early-warning-item">Ananda <strong>${escapeHtmlOrtu(flaggedEntry.nama)}</strong> butuh perhatian: ${reasons}.</div>`;
  panel.style.display = "block";
}

function escapeHtmlOrtu(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
