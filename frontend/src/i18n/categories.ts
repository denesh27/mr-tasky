import type { Language } from "./types";

interface CategoryTranslation {
  ms: { name: string; desc: string };
  zh: { name: string; desc: string };
}

const CATEGORY_MAP: Record<string, CategoryTranslation> = {
  "car detailing": {
    ms: {
      name: "Perincian Kereta",
      desc: "Cucikan dalaman mendalam, pengilatan cat, salutan seramik dan penjagaan kereta.",
    },
    zh: {
      name: "汽车精洗美容",
      desc: "车厢深层清洁、车漆抛光打蜡、镀晶养护及全车美容服务。",
    },
  },
  "carpet & upholstery cleaning": {
    ms: {
      name: "Cucikan Permaidani & Sofa",
      desc: "Cucikan wap mendalam untuk permaidani, sofa fabrik, tilam dan kerusi.",
    },
    zh: {
      name: "地毯与布艺清洗",
      desc: "专业高温蒸汽除螨与污渍深层清洗地毯、布艺沙发及床垫。",
    },
  },
  electrical: {
    ms: {
      name: "Elektrik & Pendawaian",
      desc: "Baiki litar pintas, papan DB, pemasangan kipas, lampu dan soket bertauliah.",
    },
    zh: {
      name: "电工与电路维修",
      desc: "跳闸排查、配电箱检修、吊扇灯具安装及专业电路布线服务。",
    },
  },
  "flooring & tiling": {
    ms: {
      name: "Lantai & Pemasangan Jubin",
      desc: "Pemasangan jubin seramik, vinil SPC, pembaikan lantai dan kerja kemasan.",
    },
    zh: {
      name: "地板与瓷砖铺设",
      desc: "瓷砖铺贴修补、SPC 锁扣地板安装及室内地面翻新施工。",
    },
  },
  handyman: {
    ms: {
      name: "Tukang Serba Boleh",
      desc: "Pemasangan perabot, gerudi dinding, baiki engsel pintu dan kerja penyelenggaraan rumah.",
    },
    zh: {
      name: "居家杂项维修",
      desc: "家具组装、墙面钻孔挂架、门锁铰链调整及日常家居小修。",
    },
  },
  "house cleaning": {
    ms: {
      name: "Pembersihan Rumah",
      desc: "Pembersihan rutin, cucian pindah masuk/keluar dan pembersihan menyeluruh rumah.",
    },
    zh: {
      name: "居家保洁服务",
      desc: "日常钟点保洁、乔迁前后深度开荒清洁及全屋卫生整理。",
    },
  },
  "hvac services": {
    ms: {
      name: "Servis Aircond & HVAC",
      desc: "Cucikan kimia aircond, tambah gas, baiki kebocoran dan pemasangan unit baharu.",
    },
    zh: {
      name: "冷气清洗与维修",
      desc: "药水深层洗冷气、加雪种、漏水检修及新机安装保养。",
    },
  },
  "landscaping & gardening": {
    ms: {
      name: "Landskap & Taman",
      desc: "Reka bentuk taman, cantasan pokok, penanaman rumput dan penyelenggaraan halaman.",
    },
    zh: {
      name: "园艺与庭院设计",
      desc: "花园绿化布置、花木修剪、草坪铺设及庭院定期养护。",
    },
  },
  "lawn mowing & maintenance": {
    ms: {
      name: "Potong Rumput & Halaman",
      desc: "Khidmat potong rumput berkala, merumput dan pembersihan kawasan halaman.",
    },
    zh: {
      name: "草坪修剪与维护",
      desc: "住宅草坪定期割草、除杂草及户外庭院落叶清理。",
    },
  },
  locksmith: {
    ms: {
      name: "Tukang Kunci",
      desc: "Buka kunci kecemasan 24 jam, tukar kunci pintu, kunci pintar dan pendua kunci.",
    },
    zh: {
      name: "专业开锁与换锁",
      desc: "紧急上门开锁、更换门锁芯、安装智能指纹锁及配钥匙。",
    },
  },
  mechanic: {
    ms: {
      name: "Mekanik Kereta",
      desc: "Servis enjin berkala, penukaran bateri, brek dan diagnostik kerosakan kereta.",
    },
    zh: {
      name: "汽车维修技师",
      desc: "定期保养换油、上门换电瓶、刹车检修及电脑故障诊断。",
    },
  },
  "moving services": {
    ms: {
      name: "Perkhidmatan Pindah Rumah",
      desc: "Lori sewa, tenaga kerja profesional, pembungkusan perabot dan pemindahan pejabat.",
    },
    zh: {
      name: "搬家与货运服务",
      desc: "罗里运输、专业搬运团队、家具拆装打包及住宅办公室搬迁。",
    },
  },
  painter: {
    ms: {
      name: "Khidmat Mengecat",
      desc: "Mengecat dalaman dan luaran rumah, kerja dempul dinding dan salutan kalis air.",
    },
    zh: {
      name: "室内外油漆粉刷",
      desc: "墙面批灰修补、室内外乳胶漆粉刷及外墙防水涂层施工。",
    },
  },
  "pest control": {
    ms: {
      name: "Kawalan Serangga Perosak",
      desc: "Rawatan anai-anai, lipas, semut, tikus dan semburan pencegahan selamat.",
    },
    zh: {
      name: "专业除虫灭蚁",
      desc: "白蚁防治、蟑螂蚂蚁鼠害治理及环保安全居家消杀。",
    },
  },
  plumbing: {
    ms: {
      name: "Kerja Paip & Saliran",
      desc: "Baiki sinki tersumbat, kebocoran paip tersembunyi, pemasangan pemanas air dan tandas.",
    },
    zh: {
      name: "水喉与管道维修",
      desc: "疏通下水道、暗管漏水检测、热水器与洁具安装维修。",
    },
  },
  "pool & spa services": {
    ms: {
      name: "Penyelenggaraan Kolam Renang",
      desc: "Pembersihan kolam, imbangan kimia air, servis pam dan penyelenggaraan penapis.",
    },
    zh: {
      name: "泳池与水疗保养",
      desc: "泳池定期清洁、水质酸碱平衡、水泵及过滤系统维护。",
    },
  },
  "pressure washing": {
    ms: {
      name: "Cucikan Tekanan Tinggi",
      desc: "Menanggalkan lumut dan kotoran degil di anjung kereta, lantai luar dan dinding pagar.",
    },
    zh: {
      name: "高压水枪清洗",
      desc: "强力清除车房地砖青苔、外墙顽固污渍及庭院石板清洗。",
    },
  },
  "roofing & gutter services": {
    ms: {
      name: "Bumbung & Salur Hujan",
      desc: "Baiki bumbung bocor, kalis air bumbung konkrit dan pembersihan salur hujan.",
    },
    zh: {
      name: "屋顶防水与天沟清理",
      desc: "屋顶漏水修补、天台防水施工及雨水槽疏通维护。",
    },
  },
  "window cleaning": {
    ms: {
      name: "Cucikan Tingkap & Kaca",
      desc: "Pembersihan cermin tingkap, pintu gelangsar dan bingkai kaca tanpa kesan calar.",
    },
    zh: {
      name: "门窗玻璃清洁",
      desc: "落地窗、推拉门玻璃及窗框轨道专业无痕擦洗。",
    },
  },
  "windshield repair": {
    ms: {
      name: "Baiki Cermin Kereta",
      desc: "Baiki retakan batu pada cermin hadapan dan penggantian cermin kereta bertauliah.",
    },
    zh: {
      name: "汽车挡风玻璃修复",
      desc: "挡风玻璃石击裂纹无痕修补及原厂规格玻璃更换。",
    },
  },
};

export const getLocalizedCategory = (
  category: { categoryname: string; description?: string | null },
  lang: Language,
): { name: string; description: string } => {
  if (lang === "en") {
    return {
      name: category.categoryname,
      description: category.description || "",
    };
  }
  const key = category.categoryname.trim().toLowerCase();
  const entry = CATEGORY_MAP[key];
  if (entry) {
    return {
      name: entry[lang].name,
      description: entry[lang].desc,
    };
  }
  return {
    name: category.categoryname,
    description: category.description || "",
  };
};
