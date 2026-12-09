import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CustomSelect from "../../components/CustomSelect";

// Konfigurasi URL API Backend
const API_URL = import.meta.env.VITE_API_URL;

function DaftarPengajuan() {
  const navigate = useNavigate();

  const [dataPengajuan, setDataPengajuan] = useState([]);
  const [pencarian, setPencarian] = useState("");
  const [status, setStatus] = useState("semua");
  const [urutan, setUrutan] = useState("terbaru");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function ambilData() {
      try {
        setLoading(true);
        setError("");

        if (!API_URL) {
          throw new Error(
            "VITE_API_URL belum dikonfigurasi. Periksa Environment Variables Vercel."
          );
        }

        const response = await fetch(
          `${API_URL}/admin/pengajuan`
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Gagal mengambil daftar pengajuan."
          );
        }

        setDataPengajuan(
          Array.isArray(result.pengajuan)
            ? result.pengajuan
            : []
        );
      } catch (err) {
        console.error("Gagal mengambil daftar pengajuan:", err);
        setError(err.message || "Terjadi kesalahan.");
      } finally {
        setLoading(false);
      }
    }

    ambilData();
  }, []);

  const pilihanStatus = useMemo(
    () => [
      ...new Set(
        dataPengajuan
          .map((item) => item.status_pengajuan)
          .filter(Boolean)
      ),
    ],
    [dataPengajuan]
  );

  const daftarTampil = useMemo(() => {
    const kata = pencarian.trim().toLowerCase();

    const hasil = dataPengajuan.filter((item) => {
      const cocokCari = [
        item.nomor_pengajuan,
        item.nama_lengkap,
        item.nik,
      ].some((nilai) =>
        String(nilai || "").toLowerCase().includes(kata)
      );

      const cocokStatus =
        status === "semua" ||
        item.status_pengajuan === status;

      return cocokCari && cocokStatus;
    });

    hasil.sort((a, b) => {
      if (urutan === "nama") {
        return String(a.nama_lengkap || "").localeCompare(
          String(b.nama_lengkap || ""),
          "id"
        );
      }

      const tanggalA = new Date(a.created_at || 0).getTime();
      const tanggalB = new Date(b.created_at || 0).getTime();

      return urutan === "terlama"
        ? tanggalA - tanggalB
        : tanggalB - tanggalA;
    });

    return hasil;
  }, [dataPengajuan, pencarian, status, urutan]);

  // Format tanggal
  function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    const date = new Date(tanggal);

    if (Number.isNaN(date.getTime())) {
      return "-";
    }

    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  // Format status
  function formatStatus(nilai) {
    if (!nilai) return "Belum ditentukan";

    return String(nilai)
      .replaceAll("_", " ")
      .replace(/\b\w/g, (huruf) => huruf.toUpperCase());
  }

  // Class status
  function classStatus(nilai) {
    const statusFormat = String(nilai || "")
      .toLowerCase()
      .replaceAll("_", "-");

    return `pengajuan-status-badge status-${statusFormat}`;
  }

  const opsiStatus = [
    {
      value: "semua",
      label: "Semua Status",
    },
    ...pilihanStatus.map((nilai) => ({
      value: nilai,
      label: formatStatus(nilai),
    })),
  ];

  const opsiUrutan = [
    { value: "terbaru", label: "Terbaru" },
    { value: "terlama", label: "Terlama" },
    { value: "nama", label: "Nama A–Z" },
  ];

  return (
    <main className="daftar-pengajuan-page">
      <header className="daftar-pengajuan-header">
        <h1>Daftar Calon Mustahik</h1>
        <p>Kelola dan periksa pengajuan calon mustahik.</p>
      </header>

      <div className="pengajuan-toolbar">
        <input
          type="search"
          placeholder="Cari nomor pengajuan, nama, atau NIK..."
          value={pencarian}
          onChange={(event) => setPencarian(event.target.value)}
          aria-label="Cari calon mustahik"
        />

        <CustomSelect
          id="filter-status"
          value={status}
          options={opsiStatus}
          onChange={setStatus}
        />

        <CustomSelect
          id="filter-urutan"
          value={urutan}
          options={opsiUrutan}
          onChange={setUrutan}
        />
      </div>

      {!loading && !error && (
        <div className="pengajuan-table-card">
          <div className="pengajuan-table-heading">
            <div>
              <h2>Data Pengajuan Mustahik</h2>
              <p>
                Daftar calon mustahik yang telah mengajukan permohonan.
              </p>
            </div>

            <span className="pengajuan-count">
              {daftarTampil.length} Pengajuan
            </span>
          </div>

          {daftarTampil.length === 0 ? (
            <div className="pengajuan-empty">
              <h3>Tidak ada pengajuan ditemukan</h3>
              <p>
                {dataPengajuan.length === 0
                  ? "Belum ada data pengajuan."
                  : "Coba ubah pencarian atau filter status."}
              </p>
            </div>
          ) : (
            <div className="pengajuan-table-wrapper">
              <table className="pengajuan-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Nomor Pengajuan</th>
                    <th>Nama Calon Mustahik</th>
                    <th>NIK</th>
                    <th>Tanggal Pengajuan</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {daftarTampil.map((item, index) => (
                    <tr
                      key={
                        item.nik ||
                        item.nomor_pengajuan ||
                        index
                      }
                    >
                      <td>{index + 1}</td>

                      <td className="pengajuan-nomor-cell">
                        {item.nomor_pengajuan || "-"}
                      </td>

                      <td className="pengajuan-nama-cell">
                        {item.nama_lengkap || "Nama belum tersedia"}
                      </td>

                      <td>{item.nik || "-"}</td>

                      <td>{formatTanggal(item.created_at)}</td>

                      <td>
                        <span className={classStatus(item.status_pengajuan)}>
                          {formatStatus(item.status_pengajuan)}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="pengajuan-detail-button"
                          onClick={() => {
                            if (!item.nik) {
                              console.error(
                                "NIK pengajuan tidak tersedia:",
                                item
                              );
                              return;
                            }

                            navigate(
                              `/admin/pengajuan/${encodeURIComponent(item.nik)}`
                            );
                          }}
                        >
                          Lihat Rincian
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {loading && (
        <p className="pengajuan-info">
          Memuat daftar calon mustahik...
        </p>
      )}

      {!loading && error && (
        <p className="pengajuan-error" role="alert">
          Gagal mengambil data pengajuan: {error}
        </p>
      )}
    </main>
  );
}

export default DaftarPengajuan;
