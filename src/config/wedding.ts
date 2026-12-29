export interface CouplePerson {
  fullName: string;
  nickname: string;
  roleLabel: string;
  childOrder: string;
  parentsText: string;
  origin: string;
  photo: string;
  photoAlt: string;
  instagramHandle?: string;
  instagramUrl?: string;
}

export type InvitationSide = "bride" | "groom";

export interface WeddingEventItem {
  id: "akad" | "resepsi";
  title: string;
  subtitle: string;
  dateLabel: string;
  timeLabel: string;
  timezoneLabel: string;
  startIso: string;
  endIso: string;
  venueName: string;
  address: string;
  mapsUrl: string;
  notes?: string;
}

export interface LoveStoryItem {
  id: string;
  period: string;
  title: string;
  description: string;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface GiftConfig {
  eyebrow: string;
  heading: string;
  description: string;
  accounts: BankAccount[];
  qris: {
    label: string;
    merchantName: string;
    imageSrc: string;
    note: string;
  };
  physicalAddress: {
    recipient: string;
    phone: string;
    address: string;
    note: string;
  };
}

export interface NavigationItem {
  id: "beranda" | "mempelai" | "acara" | "galeri" | "rsvp";
  label: string;
}

export type PhotoFilterPreset =
  | "none"
  | "warm-editorial"
  | "soft-film"
  | "golden-hour"
  | "royal-warm"
  | "sage-matte"
  | "vintage-sepia"
  | "classic-bw"
  | "custom";

export interface PhotoFilterConfig {
  preset: PhotoFilterPreset;
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
  vignette: number;
  applyToCover: boolean;
  applyToHero: boolean;
  applyToCouple: boolean;
  applyToGallery: boolean;
}

export interface WeddingConfig {
  site: {
    defaultUrl: string;
    monogram: string;
    coupleShortName: string;
    title: string;
    description: string;
    city: string;
    defaultGuestName: string;
    audioSrc: string;
    audioTitle: string;
  };
  date: {
    primaryIso: string;
    displayDay: string;
    displayDate: string;
    displayShort: string;
    locationShort: string;
  };
  cover: {
    eyebrow: string;
    guestPrefix: string;
    openButtonLabel: string;
    note: string;
    imageSrc: string;
    imageAlt: string;
  };
  hero: {
    eyebrow: string;
    summary: string;
    imageSrc: string;
    imageAlt: string;
    caption: string;
  };
  quote: {
    text: string;
    source: string;
  };
  couple: {
    eyebrow: string;
    heading: string;
    intro: string;
    groom: CouplePerson;
    bride: CouplePerson;
  };
  events: {
    eyebrow: string;
    heading: string;
    intro: string;
    defaultSide: InvitationSide;
    showAkadForBride: boolean;
    showAkadForGroom: boolean;
    items: WeddingEventItem[];
    groomReception: WeddingEventItem;
  };
  story: {
    eyebrow: string;
    heading: string;
    intro: string;
    items: LoveStoryItem[];
  };
  gallery: {
    eyebrow: string;
    heading: string;
    intro: string;
    photos: GalleryPhoto[];
  };
  photoFilter: PhotoFilterConfig;
  rsvp: {
    eyebrow: string;
    heading: string;
    intro: string;
    maxGuests: number;
  };
  gift: GiftConfig;
  footer: {
    closingText: string;
    signaturePrefix: string;
    familiesNote: string;
  };
  navigation: NavigationItem[];
  generator: {
    defaultGreeting: string;
    greetingPresets: string[];
    defaultTemplate: string;
  };
}

export const WEDDING_CONFIG: WeddingConfig = {
  site: {
    defaultUrl: "https://wedding.khoirulibad.web.id",
    monogram: "I & A",
    coupleShortName: "Ibad & Afita",
    title: "Undangan Pernikahan Ibad & Afita",
    description:
      "Dengan penuh rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada hari bahagia pernikahan M. Khoirul Ibad, S.Kom. & Afita Budya Ningrum, S.Kep., Ns. di Kabupaten Bojonegoro.",
    city: "Kabupaten Bojonegoro",
    defaultGuestName: "Tamu Undangan",
    // TODO: ganti sebelum rilis — letakkan file MP3 Anda di public/audio/music.mp3
    audioSrc: "/audio/music.mp3",
    audioTitle: "Instrumen Akustik Pernikahan",
  },

  date: {
    // TODO: ganti sebelum rilis — sesuaikan jam acara jika diperlukan (format ISO +07:00 WIB)
    primaryIso: "2027-03-24T08:00:00+07:00",
    displayDay: "Rabu",
    displayDate: "24 Maret 2027",
    displayShort: "24 . 03 . 2027",
    locationShort: "Kabupaten Bojonegoro, Jawa Timur",
  },

  cover: {
    eyebrow: "Undangan Pernikahan",
    guestPrefix: "Kepada Yth. Bapak/Ibu/Saudara/i",
    openButtonLabel: "Buka Undangan",
    note: "Mohon maaf apabila terdapat kesalahan penulisan nama dan gelar.",
    // TODO: ganti sebelum rilis — ganti dengan foto editorial potret/prewedding Anda di public/images/
    imageSrc: "/images/cover-editorial.svg",
    imageAlt: "Potret editorial pernikahan Ibad dan Afita",
  },

  hero: {
    eyebrow: "The Wedding Of",
    summary:
      "Dua langkah yang dipertemukan oleh waktu, kini bersiap menyatukan niat baik dalam ikatan pernikahan yang hangat dan penuh syukur.",
    // TODO: ganti sebelum rilis — ganti dengan foto utama mempelai di public/images/
    imageSrc: "/images/hero-editorial.svg",
    imageAlt: "Momen kebersamaan Ibad dan Afita",
    caption: "Kabupaten Bojonegoro — Maret 2027",
  },

  quote: {
    // TODO: ganti sebelum rilis — dapat diganti dengan doa, kutipan sastra, atau pesan keluarga pilihan mempelai
    text: "Semoga setiap langkah yang kami mulai bersama senantiasa dinaungi ketenangan, saling pengertian, dan rasa syukur yang tumbuh di sepanjang usia.",
    source: "Doa & Harapan Mempelai",
  },

  couple: {
    eyebrow: "Mempelai",
    heading: "Yang Berbahagia",
    intro:
      "Dengan memohon rahmat dan restu dari keluarga serta sahabat tercinta, kami bermaksud menyelenggarakan pernikahan putra-putri kami:",
    groom: {
      fullName: "M. Khoirul Ibad, S.Kom.",
      nickname: "Ibad",
      roleLabel: "Mempelai Pria",
      childOrder: "Putra dari",
      parentsText: "Bapak Munari & Ibu Masyrofah",
      origin: "Kabupaten Bojonegoro",
      // TODO: ganti sebelum rilis — ganti dengan foto mempelai pria di public/images/
      photo: "/images/groom-portrait.svg",
      photoAlt: "Potret M. Khoirul Ibad, S.Kom.",
      // TODO: ganti sebelum rilis — opsional, kosongkan jika tidak ingin ditampilkan
      instagramHandle: "@khoirulibad",
      instagramUrl: "https://instagram.com/khoirulibad",
    },
    bride: {
      fullName: "Afita Budya Ningrum, S.Kep., Ns.",
      nickname: "Afita",
      roleLabel: "Mempelai Wanita",
      childOrder: "Putri dari",
      parentsText: "Bapak Budi Doyo & Ibu Karning",
      origin: "Kabupaten Bojonegoro",
      // TODO: ganti sebelum rilis — ganti dengan foto mempelai wanita di public/images/
      photo: "/images/bride-portrait.svg",
      photoAlt: "Potret Afita Budya Ningrum, S.Kep., Ns.",
      // TODO: ganti sebelum rilis — opsional, kosongkan jika tidak ingin ditampilkan
      instagramHandle: "@afitabudya",
      instagramUrl: "https://instagram.com/afitabudya",
    },
  },

  events: {
    eyebrow: "Rangkaian Acara",
    heading: "Waktu & Tempat",
    intro:
      "Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.",
    defaultSide: "bride",
    showAkadForBride: true,
    showAkadForGroom: true,
    items: [
      {
        id: "akad",
        title: "Akad Nikah",
        subtitle: "Prosesi Ijab Kabul",
        // TODO: ganti sebelum rilis — sesuaikan jam, lokasi, dan tautan Google Maps Akad Nikah
        dateLabel: "Rabu, 24 Maret 2027",
        timeLabel: "08.00 – 10.00",
        timezoneLabel: "WIB",
        startIso: "2027-03-24T08:00:00+07:00",
        endIso: "2027-03-24T10:00:00+07:00",
        venueName: "Kediaman Mempelai Wanita",
        address:
          "Jl. Panglima Sudirman No. 48, Kec. Bojonegoro, Kabupaten Bojonegoro, Jawa Timur 62111",
        mapsUrl: "https://maps.google.com/?q=Alun+Alun+Bojonegoro+Jawa+Timur",
        notes: "Prosesi dilaksanakan secara khidmat bersama keluarga dan kerabat.",
      },
      {
        id: "resepsi",
        title: "Resepsi Pernikahan",
        subtitle: "Ramah Tamah & Doa Restu",
        // TODO: ganti sebelum rilis — sesuaikan jam, lokasi, dan tautan Google Maps Resepsi Pihak Wanita
        dateLabel: "Rabu, 24 Maret 2027",
        timeLabel: "11.00 – 14.00",
        timezoneLabel: "WIB",
        startIso: "2027-03-24T11:00:00+07:00",
        endIso: "2027-03-24T14:00:00+07:00",
        venueName: "Kediaman Mempelai Wanita",
        address:
          "Jl. Panglima Sudirman No. 48, Kec. Bojonegoro, Kabupaten Bojonegoro, Jawa Timur 62111",
        mapsUrl: "https://maps.google.com/?q=Alun+Alun+Bojonegoro+Jawa+Timur",
        notes: "Tersedia area parkir luas di sekitar lokasi acara.",
      },
    ],
    groomReception: {
      id: "resepsi",
      title: "Resepsi / Ngunduh Mantu",
      subtitle: "Ramah Tamah Keluarga Mempelai Pria",
      // TODO: ganti sebelum rilis — sesuaikan tanggal, jam, lokasi, dan tautan Google Maps Resepsi Pihak Pria
      dateLabel: "Rabu, 24 Maret 2027",
      timeLabel: "13.00 – 16.00",
      timezoneLabel: "WIB",
      startIso: "2027-03-24T13:00:00+07:00",
      endIso: "2027-03-24T16:00:00+07:00",
      venueName: "Kediaman Mempelai Pria",
      address:
        "Jl. Veteran No. 12, Sukorejo, Kec. Bojonegoro, Kabupaten Bojonegoro, Jawa Timur 62115",
      mapsUrl: "https://maps.google.com/?q=Kabupaten+Bojonegoro+Jawa+Timur",
      notes: "Tersedia area parkir luas di sisi utara lokasi.",
    },
  },

  story: {
    eyebrow: "Kisah Kami",
    heading: "Jejak Perjalanan",
    intro:
      "Beberapa penggalan cerita sederhana yang mengantarkan kami pada hari yang dinanti.",
    // TODO: ganti sebelum rilis — sesuaikan tahun dan cerita pertemuan Ibad & Afita
    items: [
      {
        id: "first-meet",
        period: "2022",
        title: "Pertemuan Pertama",
        description:
          "Berawal dari perkenalan sederhana di sebuah kegiatan komunitas di Bojonegoro. Percakapan singkat hari itu meninggalkan kesan hangat yang sulit dilupakan.",
      },
      {
        id: "getting-closer",
        period: "2023",
        title: "Saling Mengenal",
        description:
          "Komunikasi yang awalnya sebatas bertukar kabar perlahan tumbuh menjadi ruang berbagi cerita, impian, dan dukungan dalam keseharian masing-masing.",
      },
      {
        id: "commitment",
        period: "2025",
        title: "Memantapkan Niat",
        description:
          "Setelah melewati berbagai musim dan pembelajaran bersama, kami sepakat membawa hubungan ini ke jenjang yang lebih serius dengan melibatkan kedua keluarga.",
      },
      {
        id: "engagement",
        period: "2026 – 2027",
        title: "Lamaran & Menuju Akad",
        description:
          "Dengan restu hangat kedua orang tua, prosesi khitbah berlangsung penuh kekeluargaan. Kini kami bersiap melangkah ke babak baru sebagai pasangan suami istri.",
      },
    ],
  },

  gallery: {
    eyebrow: "Galeri",
    heading: "Potret Kebersamaan",
    intro: "Kumpulan momen tenang yang kami abadikan menjelang hari bahagia.",
    // TODO: ganti sebelum rilis — ganti seluruh src dengan foto asli di public/images/
    photos: [
      {
        id: "gal-1",
        src: "/images/gallery-01.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 01",
        caption: "Pagi yang tenang di beranda kayu",
        width: 900,
        height: 1200,
      },
      {
        id: "gal-2",
        src: "/images/gallery-02.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 02",
        caption: "Langkah seirama di penghujung senja",
        width: 900,
        height: 1200,
      },
      {
        id: "gal-3",
        src: "/images/gallery-03.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 03",
        caption: "Senyum sederhana di sela perbincangan",
        width: 900,
        height: 1200,
      },
      {
        id: "gal-4",
        src: "/images/gallery-04.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 04",
        caption: "Detail cincin dan catatan kecil kami",
        width: 900,
        height: 1200,
      },
      {
        id: "gal-5",
        src: "/images/gallery-05.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 05",
        caption: "Teduh di bawah cahaya sore Bojonegoro",
        width: 900,
        height: 1200,
      },
      {
        id: "gal-6",
        src: "/images/gallery-06.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 06",
        caption: "Hangatnya tawa sebelum hari besar",
        width: 900,
        height: 1200,
      },
      {
        id: "gal-7",
        src: "/images/gallery-07.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 07",
        caption: "Nuansa klasik bernuansa gading dan zaitun",
        width: 900,
        height: 1200,
      },
      {
        id: "gal-8",
        src: "/images/gallery-08.svg",
        alt: "Potret pra-pernikahan Ibad dan Afita 08",
        caption: "Menyambut babak baru penuh syukur",
        width: 900,
        height: 1200,
      },
    ],
  },

  photoFilter: {
    preset: "none",
    brightness: 100,
    contrast: 100,
    saturate: 100,
    sepia: 0,
    grayscale: 0,
    vignette: 0,
    applyToCover: true,
    applyToHero: true,
    applyToCouple: true,
    applyToGallery: true,
  },

  rsvp: {
    eyebrow: "RSVP & Buku Tamu",
    heading: "Konfirmasi Kehadiran & Doa",
    intro:
      "Bantu kami mempersiapkan penyambutan terbaik dengan mengonfirmasi kehadiran serta menuliskan doa restu bagi kedua mempelai.",
    maxGuests: 4,
  },

  gift: {
    eyebrow: "Tanda Kasih",
    heading: "Amplop Digital & Kado Fisik",
    description:
      "Doa restu dan kehadiran Anda merupakan hadiah terindah bagi kami. Namun, apabila berkenan memberikan tanda kasih secara jarak jauh, berikut informasi yang dapat digunakan:",
    // TODO: ganti sebelum rilis — isi dengan nomor rekening & nama pemilik rekening asli
    accounts: [
      {
        id: "bca",
        bankName: "Bank BCA",
        accountNumber: "1234567890",
        accountHolder: "M. Khoirul Ibad",
      },
      {
        id: "bri",
        bankName: "Bank BRI",
        accountNumber: "001201045678509",
        accountHolder: "Afita Budya Ningrum",
      },
    ],
    // TODO: ganti sebelum rilis — ganti file public/images/qris-placeholder.svg dengan gambar QRIS asli
    qris: {
      label: "QRIS Amplop Digital",
      merchantName: "Ibad & Afita Wedding",
      imageSrc: "/images/qris-placeholder.svg",
      note: "Pindai kode QRIS melalui aplikasi mobile banking atau dompet digital pilihan Anda.",
    },
    // TODO: ganti sebelum rilis — ganti dengan alamat pengiriman kado fisik yang benar
    physicalAddress: {
      recipient: "M. Khoirul Ibad / Afita Budya Ningrum",
      phone: "0812-3456-7890",
      address:
        "Jl. Panglima Sudirman No. 48, Kel. Kepatihan, Kec. Bojonegoro, Kabupaten Bojonegoro, Jawa Timur 62111",
      note: "Mohon sertakan nama pengirim pada paket agar kami dapat menyampaikan terima kasih.",
    },
  },

  footer: {
    closingText:
      "Atas kehadiran, doa restu, dan kehangatan yang Bapak/Ibu/Saudara/i berikan, kami mengucapkan terima kasih yang sebesar-besarnya.",
    signaturePrefix: "Kami yang berbahagia,",
    familiesNote: "Keluarga Besar Mempelai Pria & Mempelai Wanita — Kabupaten Bojonegoro",
  },

  navigation: [
    { id: "beranda", label: "Beranda" },
    { id: "mempelai", label: "Mempelai" },
    { id: "acara", label: "Acara" },
    { id: "galeri", label: "Galeri" },
    { id: "rsvp", label: "RSVP" },
  ],

  generator: {
    defaultGreeting: "Bapak/Ibu/Saudara/i",
    greetingPresets: [
      "Bapak/Ibu/Saudara/i",
      "Bapak/Ibu",
      "Mas/Mbak",
      "Sahabat",
      "Rekan",
      "",
    ],
    defaultTemplate: `Kepada Yth.
{sapaan_lengkap}

Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami:

*M. Khoirul Ibad, S.Kom.*
&
*Afita Budya Ningrum, S.Kep., Ns.*

Informasi lengkap rangkaian acara, peta lokasi, serta konfirmasi kehadiran dapat diakses melalui tautan berikut:
{link}

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.
Hormat kami,
*Ibad & Afita*`,
  },
};

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) {
    return "http://localhost:3000";
  }
  return raw.replace(/\/+$/, "");
}
