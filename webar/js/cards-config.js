/**
 * Konfigurasi 5 Kartu Flashcard Hardware Smartphone — ovelia.ar
 * Oleh Novelia Harlinda (NIM 24050530030)
 * Vektor explode dalam koordinat glTF (+Y Up, +Z menghadap penonton).
 * arRotX: Math.PI / 2 agar model berdiri tegak di atas kartu pada pelacakan AR (MindAR +Z normal).
 */
export const CREATOR = {
  name: "Novelia Harlinda",
  nim: "24050530030",
  brand: "ovelia.ar",
  course: "Pembelajaran Hardware Smartphone",
  defaultDomain: "https://ovelia-ar.vercel.app"
};

export const CARDS = [
  {
    id: "CARD-01",
    targetIndex: 0,
    code: "01",
    slug: "smartphone",
    shortName: "Isi Dalam HP",
    title: "iPhone 18 Pro Max (Burgundy)",
    category: "Susunan Dalam Ponsel",
    accent: "#88293D",
    emissive: "#A62F47",
    animSummary: "Animasi layar & kaca belakang Burgundy membuka perlahan",
    glb: "./models/CARD-01_smartphone.glb",
    markerImg: "./markers/CARD-01_smartphone.png",
    previewScale: 1.35,
    arScale: 0.90,
    arRotX: Math.PI / 2,
    xrayNames: ["Part_Display_Panel", "Part_Back_Glass", "Shell_DisplayGlass", "Shell_BackGlass"],
    summary: "Di balik bodi tipisnya, layar, rangka, mesin utama, baterai, kumparan cas, dan kamera tersusun bertumpuk rapi seperti lapis kue.",
    parts: {
      Part_Display_Panel: {
        title: "Layar Depan & Dynamic Island",
        description: "Kaca depan dan layar OLED yang menampilkan gambar sekaligus menampung kamera selfie dan sensor wajah di bagian atas.",
        explode: [0.0, 0.0, 0.56]
      },
      Part_Midframe_Alloy: {
        title: "Rangka Titanium Burgundy",
        description: "Bingkai logam kokoh berwarna burgundy yang menopang seluruh komponen agar HP tidak mudah bengkok.",
        explode: [0.0, 0.0, 0.0]
      },
      Part_Logic_Board: {
        title: "Papan Mesin Utama (Otak HP)",
        description: "Papan sirkuit tempat chip prosesor, memori penyimpanan foto/aplikasi, dan pengolah data bekerja.",
        explode: [0.24, 0.10, -0.18]
      },
      Part_Battery_Cell: {
        title: "Baterai Penyimpan Daya",
        description: "Sel baterai utama pembungkus foil sebagai sumber tenaga listrik agar ponsel dapat menyala seharian.",
        explode: [-0.22, -0.06, -0.20]
      },
      Part_Wireless_Coil: {
        title: "Kumparan Cas Nirkabel",
        description: "Gulungan kawat tembaga tipis di balik kaca belakang untuk menangkap energi dari tatakan cas tanpa kabel.",
        explode: [0.0, 0.0, -0.40]
      },
      Part_Camera_Array: {
        title: "Susunan Tiga Kamera Belakang",
        description: "Modul tiga kamera lensa jernih lengkap dengan sensor pengukur jarak agar hasil foto tajam dan cepat fokus.",
        explode: [0.0, 0.24, -0.52]
      },
      Part_Back_Glass: {
        title: "Kaca Penutup Belakang Burgundy",
        description: "Penutup kaca matte burgundy berlingkaran magnet untuk mengepaskan posisi HP saat ditempel ke charger nirkabel.",
        explode: [0.0, 0.0, -0.68]
      }
    }
  },
  {
    id: "CARD-02",
    targetIndex: 1,
    code: "02",
    slug: "touchscreen",
    shortName: "Layar Sentuh",
    title: "Layar Sentuh & Gambar AMOLED",
    category: "Cara Layar Merespons Jari",
    accent: "#235A75",
    emissive: "#287296",
    animSummary: "Simulasi ketukan jari & gelombang pelacak titik sentuh pada layar",
    glb: "./models/CARD-02_touchscreen.glb",
    markerImg: "./markers/CARD-02_touchscreen.png",
    previewScale: 1.42,
    arScale: 0.95,
    arRotX: Math.PI / 2,
    xrayNames: ["Part_Cover_Glass", "Shell_CoverGlass"],
    summary: "Lapisan kaca beningnya membawa jaring halus yang langsung mendeteksi sentuhan jari, lalu jutaan titik warna menyala membentuk gambar.",
    parts: {
      Part_Cover_Glass: {
        title: "Kaca Pelindung Anti Gores",
        description: "Lapisan kaca paling luar yang melindungi layar dari goresan serta meneruskan sentuhan jari ke sensor di bawahnya.",
        explode: [0.0, 0.0, 0.44]
      },
      Part_ITO_Capacitive_Grid: {
        title: "Jaring Pendeteksi Sentuhan",
        description: "Jaring kawat bening tak kasatmata yang membaca titik koordinat jari saat menyentuh atau menggeser layar.",
        explode: [0.0, 0.0, 0.16]
      },
      Part_AMOLED_Emissive: {
        title: "Lapisan Jutaan Titik Warna",
        description: "Jutaan lampu merah, hijau, dan biru super kecil yang menyala sendiri tanpa lampu belakang agar gambar tajam & hemat baterai.",
        explode: [0.0, 0.0, -0.14]
      },
      Part_Display_Flex_IC: {
        title: "Kabel Pita & Chip Pengatur Layar",
        description: "Pita fleksibel penghubung layar ke mesin utama beserta chip kecil pengubah data menjadi tampilan visual.",
        explode: [0.0, -0.14, -0.36]
      }
    }
  },
  {
    id: "CARD-03",
    targetIndex: 2,
    code: "03",
    slug: "battery",
    shortName: "Baterai HP",
    title: "Baterai & Pengaman Daya",
    category: "Sumber Daya & Keamanan",
    accent: "#235F49",
    emissive: "#297A5C",
    animSummary: "Gerak aliran energi antar lapisan & indikator sirkuit pengaman",
    glb: "./models/CARD-03_battery.glb",
    markerImg: "./markers/CARD-03_battery.png",
    previewScale: 1.42,
    arScale: 0.95,
    arRotX: Math.PI / 2,
    xrayNames: ["Part_Pouch_Casing", "Shell_PouchOuter"],
    summary: "Tempat menyimpan energi listrik agar HP menyala seharian, lengkap dengan pengaman otomatis supaya tidak panas atau kelebihan daya.",
    parts: {
      Part_Pouch_Casing: {
        title: "Kantong Pembungkus Foil",
        description: "Lapisan pembungkus tipis kedap udara untuk menjaga cairan & bahan kimia baterai tetap aman di dalam HP.",
        explode: [0.0, 0.0, 0.42]
      },
      Part_Anode_Cathode_Stack: {
        title: "Lapisan Penyimpan Listrik",
        description: "Susunan lempeng tipis tempat muatan energi mengalir bolak-balik saat HP diisi ulang maupun digunakan.",
        explode: [0.0, 0.0, 0.0]
      },
      Part_BMS_Circuit_Board: {
        title: "Papan Pengaman Otomatis",
        description: "Sirkuit pintar yang memutus arus listrik bila baterai sudah 100% penuh atau mendeteksi korsleting.",
        explode: [0.0, 0.24, -0.16]
      },
      Part_Thermal_NTC_Flex: {
        title: "Kabel Daya & Sensor Suhu",
        description: "Pita penghantar listrik dilengkapi sensor pengukur suhu agar pengisian cepat tidak membuat baterai terlalu panas.",
        explode: [0.22, 0.18, 0.16]
      }
    }
  },
  {
    id: "CARD-04",
    targetIndex: 3,
    code: "04",
    slug: "camera",
    shortName: "Kamera HP",
    title: "Kamera & Penstabil Foto",
    category: "Penangkap Cahaya & Fokus",
    accent: "#4E3B70",
    emissive: "#654C91",
    animSummary: "Gerak maju-mundur fokus lensa & penstabil anti-goyang",
    glb: "./models/CARD-04_camera.glb",
    markerImg: "./markers/CARD-04_camera.png",
    previewScale: 1.38,
    arScale: 0.92,
    arRotX: Math.PI / 2,
    xrayNames: ["Part_VCM_OIS_Actuator", "Shell_SteelCan"],
    summary: "Beberapa lensa bening bekerja memfokuskan cahaya dan meredam goyangan tangan agar foto tetap tajam sebelum direkam oleh sensor kamera.",
    parts: {
      Part_Lens_Optics_Stack: {
        title: "Susunan Kaca Lensa",
        description: "Tumpukan lensa lengkung presisi untuk mengumpulkan dan memfokuskan cahaya agar objek tampak tajam.",
        explode: [0.0, 0.0, 0.56]
      },
      Part_VCM_OIS_Actuator: {
        title: "Penggerak Fokus & Peredam Getar",
        description: "Motor magnet super mungil yang menggeser posisi lensa guna menajamkan fokus serta meredam goyangan tangan.",
        explode: [0.0, 0.0, 0.16]
      },
      Part_IR_Cut_Filter: {
        title: "Kaca Penyaring Cahaya",
        description: "Filter kaca tipis untuk menyaring sinar inframerah tak kasatmata supaya warna hasil jepretan tampak alami.",
        explode: [0.0, 0.0, -0.18]
      },
      Part_CMOS_Sensor_Die: {
        title: "Sensor Penangkap Gambar",
        description: "Keping elektronik peka cahaya yang mengubah pantulan objek menjadi file foto atau rekaman video digital.",
        explode: [0.0, 0.0, -0.50]
      }
    }
  },
  {
    id: "CARD-05",
    targetIndex: 4,
    code: "05",
    slug: "wireless",
    shortName: "Cas Nirkabel",
    title: "Pengisian Daya Tanpa Kabel",
    category: "Mengisi Daya Melalui Magnet",
    accent: "#8E4C1B",
    emissive: "#B35E1E",
    animSummary: "Pancaran gelombang magnet menembus bodi iPhone Burgundy hingga mengisi baterai",
    glb: "./models/CARD-05_wireless.glb",
    markerImg: "./markers/CARD-05_wireless.png",
    previewScale: 1.25,
    arScale: 0.88,
    arRotX: Math.PI / 2,
    xrayNames: ["Part_Qi_Tx_Charging_Pad", "Shell_TxPadTop", "Part_iPhone_Housing", "Shell_PhoneBackGlass", "Shell_PhoneScreenOLED"],
    summary: "Tatakan pengisi daya memancarkan gelombang magnet menembus kaca belakang iPhone Burgundy untuk menyalurkan listrik ke baterai secara aman.",
    parts: {
      Part_Qi_Tx_Charging_Pad: {
        title: "Tatakan Charger (Pemancar)",
        description: "Wadah pengisi daya di meja yang menerima listrik dari kabel colokan untuk diubah menjadi gelombang magnet.",
        explode: [0.0, -0.34, 0.0]
      },
      Part_Copper_Tx_Coil: {
        title: "Kumparan Tembaga Pemancar",
        description: "Lingkaran kawat tembaga di dalam tatakan yang memancarkan medan magnet ke atas saat HP diletakkan.",
        explode: [0.0, -0.16, 0.0]
      },
      Part_Copper_Rx_Coil: {
        title: "Kumparan Penerima di HP",
        description: "Gulungan tembaga di dalam iPhone yang menangkap medan magnet lalu mengubahnya kembali menjadi arus listrik.",
        explode: [0.0, 0.14, 0.0]
      },
      Part_Ferrite_Shield_Sheet: {
        title: "Lapisan Perisai Pelindung",
        description: "Lembaran pelindung khusus agar pancaran magnet terpusat ke kumparan penerima tanpa mengganggu komponen lain.",
        explode: [0.0, 0.28, 0.0]
      },
      Part_Rectifier_PMIC: {
        title: "Chip Penyesuai Arus Listrik",
        description: "Rangkaian kecil pengubah arus bolak-balik hasil tangkapan menjadi arus baterai yang stabil dan aman.",
        explode: [0.26, 0.24, 0.0]
      },
      Part_iPhone_Housing: {
        title: "iPhone 18 Pro Max (Burgundy)",
        description: "Unit HP yang diletakkan di atas tatakan; kaca belakangnya dapat ditembus gelombang magnet hingga layar menampilkan ikon cas.",
        explode: [0.0, 0.56, 0.0]
      }
    }
  }
];
