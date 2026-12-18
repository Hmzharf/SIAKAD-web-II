function getFlaggedSiswa(db, { nisnList } = {}) {
  const belowKkm = db.prepare(`
    SELECT DISTINCT n.nisn, s.nama
    FROM nilai n
    JOIN mata_pelajaran m ON m.id = n.id_mapel
    JOIN siswa s ON s.nisn = n.nisn
    WHERE n.nilai_akhir < m.kkm
  `).all();

  const alpaBerlebih = db.prepare(`
    SELECT p.nisn, s.nama, COUNT(*) c
    FROM presensi p
    JOIN siswa s ON s.nisn = p.nisn
    WHERE p.status = 'Alpa' AND p.tanggal >= date('now', '-30 days')
    GROUP BY p.nisn
    HAVING c >= 3
  `).all();

  const byNisn = new Map();
  for (const row of belowKkm) {
    byNisn.set(row.nisn, { nisn: row.nisn, nama: row.nama, reasons: ['nilai_di_bawah_kkm'] });
  }
  for (const row of alpaBerlebih) {
    if (byNisn.has(row.nisn)) {
      byNisn.get(row.nisn).reasons.push('alpa_berlebih');
    } else {
      byNisn.set(row.nisn, { nisn: row.nisn, nama: row.nama, reasons: ['alpa_berlebih'] });
    }
  }

  let result = Array.from(byNisn.values());
  if (nisnList) {
    const allowed = new Set(nisnList);
    result = result.filter(r => allowed.has(r.nisn));
  }
  return result;
}

module.exports = { getFlaggedSiswa };
