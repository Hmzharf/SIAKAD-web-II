/**
 * SIAKAD - LOG AKTIVITAS SCRIPT (admin-only)
 * Kolom waktu/aksi memakai font monospace karena ini data mesin asli,
 * bukan label dekoratif.
 */

let logCache = [];

onReady(async () => {
  if (!window.currentUser) return;
  logCache = await apiGet("/api/logs");
  renderLogTable(logCache);

  const searchInput = document.getElementById("searchLogInput");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.toLowerCase().trim();
      const filtered = logCache.filter(l =>
        (l.username || "").toLowerCase().includes(q) || (l.aksi || "").toLowerCase().includes(q)
      );
      renderLogTable(filtered);
    });
  }
});

function renderLogTable(rows) {
  const tbody = document.getElementById("logTableBody");
  if (!tbody) return;

  if (rows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; padding: 40px; color: var(--text-muted);">
          <i class="fa-solid fa-folder-open" style="font-size: 36px; margin-bottom: 12px; display: block; opacity: 0.5;"></i>
          Belum ada aktivitas tercatat.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = rows.map(log => `
    <tr>
      <td data-label="Waktu" style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 12px; color: var(--text-muted);">${formatWaktu(log.waktu)}</td>
      <td data-label="Username">${escapeHtmlLog(log.username || "-")}</td>
      <td data-label="Aksi" style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 12px; color: var(--accent-cyan);">${escapeHtmlLog(log.aksi)}</td>
      <td data-label="Deskripsi" style="color: var(--text-secondary);">${escapeHtmlLog(log.deskripsi || "-")}</td>
    </tr>
  `).join("");
}

function formatWaktu(iso) {
  try {
    return new Date(iso).toLocaleString("id-ID");
  } catch (e) {
    return iso;
  }
}

function escapeHtmlLog(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
