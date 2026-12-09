import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;

const NAMA_ASNAF = {
  fakir: "Fakir",
  miskin: "Miskin",
  amil: "Amil",
  muallaf: "Muallaf",
  riqab: "Riqab",
  gharim: "Gharim",
  fisabilillah: "Fi Sabilillah",
  "ibnu-sabil": "Ibnu Sabil",
};

const KODE_ASNAF = {
  fakir: "F",
  miskin: "M",
  amil: "A",
  muallaf: "MU",
  riqab: "R",
  gharim: "G",
  fisabilillah: "FS",
  "ibnu-sabil": "IS",
};

const TIPE_JAWABAN = [
  { value: "singkat", label: "Isian singkat" },
  { value: "paragraf", label: "Isian panjang (paragraf)" },
  { value: "pilihan", label: "Pilihan ganda" },
  { value: "checkbox", label: "Checkbox (bisa pilih beberapa)" },
  { value: "dropdown", label: "Dropdown" },
  { value: "tanggal", label: "Tanggal" },
  { value: "waktu", label: "Waktu" },
  { value: "file", label: "Unggah file" },
  { value: "skala", label: "Skala penilaian 1–5" },
];

const TIPE_PILIHAN = ["pilihan", "checkbox", "dropdown"];

function buatId() {
  return `pertanyaan-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function nilaiBoolean(value) {
  return value === true || Number(value) === 1;
}

function buatKodeKriteria(asnaf, nomorUrut) {
  const awalan = KODE_ASNAF[asnaf] || "K";

  return `${awalan}${String(nomorUrut).padStart(2, "0")}`;
}

function buatPertanyaan() {
  return {
    id: buatId(),
    idDatabase: null,
    idKriteriaAsal: null,
    urutan: null,
    pertanyaan: "",
    tipeJawaban: "singkat",
    opsi: ["Pilihan 1", "Pilihan 2"],
    wajibDiisi: true,
    requireEvidence: false,
    tampilkanUploadJikaYa: false,
    labelUpload: "Unggah bukti pendukung",
  };
}

function ubahDataDatabase(item) {
  let opsi = item.opsi_jawaban;

  if (typeof opsi === "string") {
    try {
      opsi = JSON.parse(opsi);
    } catch {
      opsi = [];
    }
  }

  if (!Array.isArray(opsi)) {
    opsi = [];
  }

  return {
    id: buatId(),
    idDatabase: item.id_pertanyaan,
    idKriteriaAsal: String(item.id_kriteria),
    urutan: Number(item.urutan) || 1,
    pertanyaan: item.pertanyaan || "",
    tipeJawaban: item.tipe_jawaban || "singkat",
    opsi,
    wajibDiisi: nilaiBoolean(item.wajib_diisi),
    requireEvidence: nilaiBoolean(item.upload_wajib),
    tampilkanUploadJikaYa: nilaiBoolean(
      item.tampilkan_upload_jika_ya
    ),
    labelUpload:
      item.label_upload || "Unggah bukti pendukung",
  };
}

async function ambilJSON(response) {
  const hasil = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      hasil.message || "Terjadi kesalahan pada server."
    );
  }

  return hasil;
}

function FormKriteria() {
  const { asnaf, id } = useParams();
  const navigate = useNavigate();

  const namaAsnaf = NAMA_ASNAF[asnaf] || "Fakir";
  const modeEdit = Boolean(id);

  const [daftarNamaKriteria, setDaftarNamaKriteria] = useState([]);
  const [semuaPertanyaanDB, setSemuaPertanyaanDB] = useState([]);

  const [idKriteria, setIdKriteria] = useState("");
  const [namaKriteria, setNamaKriteria] = useState("");

  const [pertanyaan, setPertanyaan] = useState([
    buatPertanyaan(),
  ]);

  const [loadingKriteria, setLoadingKriteria] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesanError, setPesanError] = useState("");

  const daftarKriteriaUrut = [...daftarNamaKriteria].sort(
    (a, b) =>
      Number(a.id_kriteria) - Number(b.id_kriteria)
  );

  const nomorKriteria =
    daftarKriteriaUrut.findIndex(
      (item) =>
        String(item.id_kriteria) === String(idKriteria)
    ) + 1;

  const kodeKriteria = buatKodeKriteria(
    asnaf,
    nomorKriteria > 0 ? nomorKriteria : 1
  );

  useEffect(() => {
    let masihAktif = true;

    async function ambilData() {
      try {
        setLoadingKriteria(true);
        setPesanError("");

        const responseKriteria = await fetch(
          `${API_URL}/admin/kriteria?asnaf=${encodeURIComponent(asnaf)}`
        );

        const hasilKriteria = await ambilJSON(responseKriteria);

        const dataKriteria = Array.isArray(hasilKriteria.data)
          ? [...hasilKriteria.data].sort(
              (a, b) =>
                Number(a.id_kriteria) - Number(b.id_kriteria)
            )
          : [];

        if (!masihAktif) return;

        setDaftarNamaKriteria(dataKriteria);

        const semuaPertanyaan = [];

        for (const kriteria of dataKriteria) {
          const responsePertanyaan = await fetch(
            `${API_URL}/admin/pertanyaan?id_kriteria=${encodeURIComponent(
              kriteria.id_kriteria
            )}`
          );

          const hasilPertanyaan = await ambilJSON(
            responsePertanyaan
          );

          const dataPertanyaan = Array.isArray(
            hasilPertanyaan.data
          )
            ? hasilPertanyaan.data
            : [];

          dataPertanyaan.forEach((item) => {
            semuaPertanyaan.push({
              ...item,
              id_kriteria: kriteria.id_kriteria,
              nama_kriteria: kriteria.nama_kriteria,
            });
          });
        }

        if (!masihAktif) return;

        semuaPertanyaan.sort((a, b) => {
          const bedaKriteria =
            Number(a.id_kriteria) - Number(b.id_kriteria);

          if (bedaKriteria !== 0) return bedaKriteria;

          const bedaUrutan =
            Number(a.urutan || 0) - Number(b.urutan || 0);

          if (bedaUrutan !== 0) return bedaUrutan;

          return (
            Number(a.id_pertanyaan) -
            Number(b.id_pertanyaan)
          );
        });

        setSemuaPertanyaanDB(semuaPertanyaan);

        if (modeEdit) {
          const dataEdit = semuaPertanyaan.find(
            (item) =>
              String(item.id_pertanyaan) === String(id)
          );

          if (!dataEdit) {
            throw new Error(
              "Pertanyaan yang ingin diedit tidak ditemukan."
            );
          }

          setIdKriteria(String(dataEdit.id_kriteria));
          setNamaKriteria(dataEdit.nama_kriteria || "");

          setPertanyaan([
            ubahDataDatabase(dataEdit),
          ]);
        } else {
          if (dataKriteria.length > 0) {
            setIdKriteria(
              String(dataKriteria[0].id_kriteria)
            );

            setNamaKriteria(
              dataKriteria[0].nama_kriteria
            );
          } else {
            setIdKriteria("");
            setNamaKriteria("");
          }

          setPertanyaan([buatPertanyaan()]);
        }
      } catch (error) {
        if (masihAktif) {
          setPesanError(error.message);
        }
      } finally {
        if (masihAktif) {
          setLoadingKriteria(false);
        }
      }
    }

    ambilData();

    return () => {
      masihAktif = false;
    };
  }, [asnaf, id, modeEdit]);

  function ubahPertanyaan(idPertanyaan, perubahan) {
    setPertanyaan((dataLama) =>
      dataLama.map((item) =>
        item.id === idPertanyaan
          ? { ...item, ...perubahan }
          : item
      )
    );

    setPesanError("");
  }

  function tambahPertanyaan() {
    setPertanyaan((dataLama) => [
      ...dataLama,
      buatPertanyaan(),
    ]);

    setPesanError("");
  }

  function hapusPertanyaan(idPertanyaan) {
    if (pertanyaan.length === 1) {
      setPesanError(
        "Minimal harus ada satu pertanyaan."
      );
      return;
    }

    setPertanyaan((dataLama) =>
      dataLama.filter(
        (item) => item.id !== idPertanyaan
      )
    );
  }

  async function simpanKuesioner(event) {
    event.preventDefault();

    if (menyimpan) return;

    setPesanError("");

    if (!idKriteria) {
      setPesanError(
        "Silakan pilih nama kriteria terlebih dahulu."
      );
      return;
    }

    const kriteriaValid = daftarKriteriaUrut.some(
      (item) =>
        String(item.id_kriteria) === String(idKriteria)
    );

    if (!kriteriaValid) {
      setPesanError(
        "Kriteria yang dipilih tidak ditemukan di database."
      );
      return;
    }

    if (pertanyaan.length === 0) {
      setPesanError(
        "Tambahkan minimal satu pertanyaan."
      );
      return;
    }

    const pertanyaanKosong = pertanyaan.findIndex(
      (item) => !item.pertanyaan.trim()
    );

    if (pertanyaanKosong !== -1) {
      setPesanError(
        `Isi pertanyaan nomor ${pertanyaanKosong + 1} terlebih dahulu.`
      );
      return;
    }

    const dataSiapSimpan = pertanyaan.map((item) => ({
      ...item,
      pertanyaan: item.pertanyaan.trim(),
      opsi: TIPE_PILIHAN.includes(item.tipeJawaban)
        ? item.opsi
            .map((opsi) => String(opsi).trim())
            .filter(Boolean)
        : [],
    }));

    const pilihanTidakLengkap = dataSiapSimpan.some(
      (item) =>
        TIPE_PILIHAN.includes(item.tipeJawaban) &&
        item.opsi.length < 2
    );

    if (pilihanTidakLengkap) {
      setPesanError(
        "Pertanyaan pilihan harus memiliki minimal dua opsi."
      );
      return;
    }

    setMenyimpan(true);

    try {
      const pertanyaanKriteria = semuaPertanyaanDB.filter(
        (item) =>
          String(item.id_kriteria) === String(idKriteria)
      );

      const nomorTerakhir = pertanyaanKriteria.reduce(
        (terbesar, item) =>
          Math.max(
            terbesar,
            Number(item.urutan) || 0
          ),
        0
      );

      if (modeEdit) {
        const item = dataSiapSimpan[0];

        const kriteriaTidakBerubah =
          String(item.idKriteriaAsal) === String(idKriteria);

        const urutanBaru = kriteriaTidakBerubah
          ? Number(item.urutan) || 1
          : nomorTerakhir + 1;

        const payload = {
          id_kriteria: Number(idKriteria),
          pertanyaan: item.pertanyaan,
          tipe_jawaban: item.tipeJawaban,
          opsi_jawaban: TIPE_PILIHAN.includes(
            item.tipeJawaban
          )
            ? item.opsi
            : null,
          wajib_diisi: item.wajibDiisi ? 1 : 0,
          tampilkan_upload_jika_ya:
            item.tampilkanUploadJikaYa ? 1 : 0,
          upload_wajib: item.requireEvidence ? 1 : 0,
          label_upload:
            item.labelUpload ||
            "Unggah bukti pendukung",
          urutan: urutanBaru,
        };

        const response = await fetch(
          `${API_URL}/admin/pertanyaan/${id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        );

        await ambilJSON(response);
      } else {
        for (
          let index = 0;
          index < dataSiapSimpan.length;
          index++
        ) {
          const item = dataSiapSimpan[index];

          const payload = {
            id_kriteria: Number(idKriteria),
            pertanyaan: item.pertanyaan,
            tipe_jawaban: item.tipeJawaban,
            opsi_jawaban: TIPE_PILIHAN.includes(
              item.tipeJawaban
            )
              ? item.opsi
              : null,
            wajib_diisi: item.wajibDiisi ? 1 : 0,
            tampilkan_upload_jika_ya:
              item.tampilkanUploadJikaYa ? 1 : 0,
            upload_wajib: item.requireEvidence ? 1 : 0,
            label_upload:
              item.labelUpload ||
              "Unggah bukti pendukung",
            urutan: nomorTerakhir + index + 1,
          };

          const response = await fetch(
            `${API_URL}/admin/pertanyaan`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(payload),
            }
          );

          await ambilJSON(response);
        }
      }

      navigate(`/admin/kriteria/${asnaf}`);
    } catch (error) {
      setPesanError(
        error.message ||
          "Data pertanyaan gagal disimpan."
      );
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <section className="form-kriteria-page">
      <nav className="kriteria-breadcrumb">
        <button
          type="button"
          onClick={() => navigate("/admin/kriteria")}
        >
          Kelola Kriteria
        </button>

        <span>/</span>

        <button
          type="button"
          onClick={() =>
            navigate(`/admin/kriteria/${asnaf}`)
          }
        >
          {namaAsnaf}
        </button>

        <span>/</span>

        <span>
          {modeEdit ? "Edit Kriteria" : "Tambah Kriteria"}
        </span>
      </nav>

      <header className="form-kriteria-heading">
        <h1>
          {modeEdit ? "Edit Kriteria" : "Tambah Kriteria"}{" "}
          {kodeKriteria}
        </h1>

        <p>
          Atur informasi kriteria dan pertanyaan kuesioner
          untuk golongan {namaAsnaf}.
        </p>
      </header>

      {loadingKriteria ? (
        <div className="form-kriteria-panel">
          <p>Memuat data kriteria dan pertanyaan...</p>
        </div>
      ) : (
        <form onSubmit={simpanKuesioner}>
          <section className="form-kriteria-panel">
            <h2>Informasi Kriteria</h2>

            <div className="form-kriteria-info-grid">
              <div className="builder-field">
                <label htmlFor="kode-kriteria">
                  Kode Kriteria
                </label>

                <input
                  id="kode-kriteria"
                  value={kodeKriteria}
                  readOnly
                />
              </div>

              <div className="builder-field">
                <label htmlFor="nama-kriteria">
                  Nama Kriteria
                </label>

                <select
                  id="nama-kriteria"
                  value={idKriteria}
                  onChange={(event) => {
                    const idTerpilih = event.target.value;

                    setIdKriteria(idTerpilih);

                    const kriteriaTerpilih =
                      daftarKriteriaUrut.find(
                        (item) =>
                          String(item.id_kriteria) ===
                          idTerpilih
                      );

                    setNamaKriteria(
                      kriteriaTerpilih?.nama_kriteria || ""
                    );
                  }}
                  disabled={
                    daftarKriteriaUrut.length === 0
                  }
                >
                  {daftarKriteriaUrut.length === 0 ? (
                    <option value="">
                      Belum ada kriteria untuk asnaf ini
                    </option>
                  ) : (
                    daftarKriteriaUrut.map((item) => (
                      <option
                        key={item.id_kriteria}
                        value={String(item.id_kriteria)}
                      >
                        {item.nama_kriteria}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="builder-field">
                <label htmlFor="asnaf-kriteria">
                  Asnaf
                </label>

                <input
                  id="asnaf-kriteria"
                  value={namaAsnaf}
                  readOnly
                />
              </div>
            </div>
          </section>

          <section className="form-kriteria-panel">
            <h2>Pertanyaan Kuesioner</h2>

            {pertanyaan.map((item, index) => (
              <article
                className="form-question-item"
                key={item.id}
              >
                <div className="form-question-heading">
                  <div className="form-question-title">
                    <span>
                      Pertanyaan {index + 1}
                    </span>
                  </div>

                  {!modeEdit && pertanyaan.length > 1 && (
                    <button
                      type="button"
                      className="builder-delete-button"
                      onClick={() =>
                        hapusPertanyaan(item.id)
                      }
                    >
                      Hapus
                    </button>
                  )}
                </div>

                <div className="builder-field">
                  <label htmlFor={`pertanyaan-${item.id}`}>
                    Pertanyaan
                  </label>

                  <textarea
                    id={`pertanyaan-${item.id}`}
                    value={item.pertanyaan}
                    onChange={(event) =>
                      ubahPertanyaan(item.id, {
                        pertanyaan: event.target.value,
                      })
                    }
                    placeholder="Masukkan pertanyaan kuesioner"
                    rows={3}
                    required
                  />
                </div>

                <div className="builder-field">
                  <label htmlFor={`tipe-${item.id}`}>
                    Jenis Jawaban
                  </label>

                  <select
                    id={`tipe-${item.id}`}
                    value={item.tipeJawaban}
                    onChange={(event) =>
                      ubahPertanyaan(item.id, {
                        tipeJawaban: event.target.value,
                      })
                    }
                  >
                    {TIPE_JAWABAN.map((tipe) => (
                      <option
                        key={tipe.value}
                        value={tipe.value}
                      >
                        {tipe.label}
                      </option>
                    ))}
                  </select>
                </div>

                {TIPE_PILIHAN.includes(
                  item.tipeJawaban
                ) && (
                  <div className="builder-field">
                    <label>Opsi Jawaban</label>

                    {item.opsi.map(
                      (opsi, opsiIndex) => (
                        <div
                          className="form-option-row"
                          key={`${item.id}-${opsiIndex}`}
                        >
                          <input
                            value={opsi}
                            onChange={(event) => {
                              const opsiBaru = [
                                ...item.opsi,
                              ];

                              opsiBaru[opsiIndex] =
                                event.target.value;

                              ubahPertanyaan(item.id, {
                                opsi: opsiBaru,
                              });
                            }}
                            placeholder={`Pilihan ${
                              opsiIndex + 1
                            }`}
                          />

                          {item.opsi.length > 2 && (
                            <button
                              type="button"
                              className="form-remove-option"
                              onClick={() =>
                                ubahPertanyaan(item.id, {
                                  opsi: item.opsi.filter(
                                    (_, i) =>
                                      i !== opsiIndex
                                  ),
                                })
                              }
                            >
                              ×
                            </button>
                          )}
                        </div>
                      )
                    )}

                    <button
                      type="button"
                      className="form-add-option"
                      onClick={() =>
                        ubahPertanyaan(item.id, {
                          opsi: [
                            ...item.opsi,
                            `Pilihan ${
                              item.opsi.length + 1
                            }`,
                          ],
                        })
                      }
                    >
                      + Tambah opsi
                    </button>
                  </div>
                )}

                <div className="form-question-settings">
                  <label>
                    <input
                      type="checkbox"
                      checked={item.wajibDiisi}
                      onChange={(event) =>
                        ubahPertanyaan(item.id, {
                          wajibDiisi:
                            event.target.checked,
                        })
                      }
                    />

                    Wajib diisi
                  </label>

                  <label>
                    <input
                      type="checkbox"
                      checked={item.requireEvidence}
                      onChange={(event) =>
                        ubahPertanyaan(item.id, {
                          requireEvidence:
                            event.target.checked,
                          tampilkanUploadJikaYa:
                            event.target.checked,
                        })
                      }
                    />

                    Wajib unggah bukti pendukung
                  </label>
                </div>
              </article>
            ))}

            {!modeEdit && (
              <button
                type="button"
                className="form-add-question"
                onClick={tambahPertanyaan}
              >
                + Tambah pertanyaan
              </button>
            )}
          </section>

          {pesanError && (
            <p className="builder-error" role="alert">
              {pesanError}
            </p>
          )}

          <div className="form-kriteria-actions">
            <button
              type="button"
              className="form-cancel-button"
              onClick={() =>
                navigate(`/admin/kriteria/${asnaf}`)
              }
              disabled={menyimpan}
            >
              Batal
            </button>

            <button
              type="submit"
              className="form-save-button"
              disabled={
                menyimpan ||
                daftarKriteriaUrut.length === 0
              }
            >
              {menyimpan
                ? "Menyimpan..."
                : "Simpan Kriteria"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default FormKriteria;
