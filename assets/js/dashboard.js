/**
 * SIAKAD ADMIN PANEL - DASHBOARD SCRIPT
 * Integrasi Chart.js untuk visualisasi grafik client-side & sinkronisasi data statistik
 */

onReady(async () => {
  if (!window.currentUser) return;

  // 1. Update Counter Statistik dari API backend
  await updateDashboardStats();
  await renderEarlyWarningPanel();

  // 2. Inisialisasi Chart.js
  initAttendanceChart();
  initGradeDistributionChart();
});

async function updateDashboardStats() {
  const [students, teachers, classes, presensi] = await Promise.all([
    apiGet("/api/siswa"),
    apiGet("/api/guru"),
    apiGet("/api/kelas"),
    apiGet("/api/presensi")
  ]);

  const totalStudentsEl = document.getElementById("statTotalStudents");
  const activeStudentsEl = document.getElementById("statActiveStudents");
  const totalTeachersEl = document.getElementById("statTotalTeachers");
  const totalClassesEl = document.getElementById("statTotalClasses");
  const avgAttendanceEl = document.getElementById("statAvgAttendance");

  if (totalStudentsEl) {
    totalStudentsEl.textContent = students.length;
  }

  if (activeStudentsEl) {
    const activeCount = students.filter(s => s.status === "Aktif").length;
    activeStudentsEl.textContent = `${activeCount} Siswa Aktif`;
  }

  if (totalTeachersEl) {
    totalTeachersEl.textContent = teachers.length;
  }

  if (totalClassesEl) {
    totalClassesEl.textContent = classes.length;
  }

  if (avgAttendanceEl) {
    const hadirCount = presensi.filter(p => p.status === "Hadir").length;
    const rate = presensi.length > 0 ? (hadirCount / presensi.length) * 100 : 0;
    avgAttendanceEl.textContent = `${rate.toFixed(1)}%`;
  }
}

const EARLY_WARNING_LABELS = {
  nilai_di_bawah_kkm: "Nilai di bawah KKM",
  alpa_berlebih: "Alpa berlebih (≥ 3x dalam 30 hari)"
};

async function renderEarlyWarningPanel() {
  const panel = document.getElementById("earlyWarningPanel");
  const list = document.getElementById("earlyWarningList");
  if (!panel || !list) return;

  let flagged = [];
  try {
    flagged = await apiGet("/api/nilai/early-warning");
  } catch (e) {
    return;
  }

  if (!flagged.length) {
    panel.style.display = "none";
    return;
  }

  list.innerHTML = flagged.map(f => {
    const reasons = f.reasons.map(r => EARLY_WARNING_LABELS[r] || r).join(", ");
    return `<div class="early-warning-item"><strong>${f.nama}</strong> &mdash; ${reasons}</div>`;
  }).join("");
  panel.style.display = "block";
}

// Grafik 1: Tren Rata-rata Kehadiran Siswa (Line Chart)
function initAttendanceChart() {
  const ctx = document.getElementById("attendanceChart");
  if (!ctx) return;

  new Chart(ctx, {
    type: "line",
    data: {
      labels: ["Juli", "Agustus", "September", "Oktober", "November", "Desember"],
      datasets: [
        {
          label: "Tingkat Kehadiran (%)",
          data: [94.5, 96.2, 95.0, 97.8, 96.4, 98.1],
          borderColor: "#4cc9f0",
          backgroundColor: "rgba(76, 201, 240, 0.15)",
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: "#4cc9f0",
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7
        },
        {
          label: "Target Minimum (%)",
          data: [90, 90, 90, 90, 90, 90],
          borderColor: "rgba(255, 255, 255, 0.25)",
          borderDash: [5, 5],
          borderWidth: 2,
          fill: false,
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#cbd5e1",
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 }
          }
        },
        tooltip: {
          backgroundColor: "rgba(18, 28, 51, 0.9)",
          titleColor: "#fff",
          bodyColor: "#4cc9f0",
          borderColor: "rgba(255, 255, 255, 0.15)",
          borderWidth: 1,
          padding: 12
        }
      },
      scales: {
        x: {
          grid: { color: "rgba(255, 255, 255, 0.05)" },
          ticks: { color: "#94a3b8" }
        },
        y: {
          min: 80,
          max: 100,
          grid: { color: "rgba(255, 255, 255, 0.05)" },
          ticks: {
            color: "#94a3b8",
            callback: (val) => val + "%"
          }
        }
      }
    }
  });
}

// Grafik 2: Rata-Rata Nilai per Jurusan (Bar Chart)
function initGradeDistributionChart() {
  const ctx = document.getElementById("gradeChart");
  if (!ctx) return;

  new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["RPL", "TKJ", "Multimedia", "Akuntansi", "OTKP"],
      datasets: [
        {
          label: "Rata-rata Nilai Teori",
          data: [86.5, 83.2, 81.8, 85.0, 82.4],
          backgroundColor: "rgba(67, 97, 238, 0.7)",
          borderColor: "#4361ee",
          borderWidth: 1,
          borderRadius: 6
        },
        {
          label: "Rata-rata Nilai Praktik",
          data: [91.2, 88.0, 89.5, 84.5, 86.0],
          backgroundColor: "rgba(6, 214, 160, 0.7)",
          borderColor: "#06d6a0",
          borderWidth: 1,
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#cbd5e1",
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 11 }
          }
        },
        tooltip: {
          backgroundColor: "rgba(18, 28, 51, 0.9)",
          titleColor: "#fff",
          borderColor: "rgba(255, 255, 255, 0.15)",
          borderWidth: 1,
          padding: 10
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: "#94a3b8" }
        },
        y: {
          min: 60,
          max: 100,
          grid: { color: "rgba(255, 255, 255, 0.05)" },
          ticks: { color: "#94a3b8" }
        }
      }
    }
  });
}
