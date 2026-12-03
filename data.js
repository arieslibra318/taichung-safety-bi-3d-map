// Auto-generated from real Taichung City Open Data (data/taichung_safety_29.json)
export const HEX_R = 2.02;
export const HEX_SPACING = 2.34;

export const CITY_SUMMARY = {
  "generatedAt": "2026-12-03T07:41:56.101642+00:00",
  "totals": {
    "aed": 1539,
    "hospitals": 23,
    "air_stations": 1165,
    "shelters": 10354,
    "shelter_capacity": 6460652,
    "hydrants": 20763,
    "accidents": 12268,
    "disaster_parks": 40,
    "evac_maps": 623
  },
  "avgPm25": 22.8,
  "districtCount": 29,
  "flowCount": 18,
  "datasets": {
    "aed": {
      "name": "臺中市AED救助設置地點位置資訊",
      "rid": "758ca407-49ec-4bdd-b71e-5678cf4ff45b"
    },
    "hospitals": {
      "name": "臺中市急救責任醫院",
      "rid": "d254ce32-ef55-464b-92f4-9d0f9f8c14a1"
    },
    "air": {
      "name": "臺中市空氣品質微型感測資料",
      "rid": "5a16b622-95ca-4e80-9d9f-e62a42962f4e"
    },
    "shelters": {
      "name": "臺中市113年防空疏散避難設施位置",
      "rid": "662dbb8c-a6f8-480b-8f8d-2822363988de"
    },
    "hydrants": {
      "name": "臺中市消防栓水源位置資料",
      "rid": "5956bfc1-f99e-4558-b84b-c0f1b943164c"
    },
    "accidents": {
      "name": "臺中市政府警察局115年09月份交通事故資料",
      "rid": "b4dcb7e3-a539-4fcc-bcd8-bea0b7f6aaf5"
    },
    "disaster_parks": {
      "name": "臺中市防災公園地圖",
      "rid": "67d7a6e1-c672-4e5c-8d34-6a702ae7143f"
    },
    "evac_maps": {
      "name": "臺中市各區各里簡易疏散避難地圖",
      "rid": "8f6a4140-ba48-47c2-b8b5-d773f8161c53"
    }
  }
};

export const ISLANDS = [
  {
    "id": "xitun",
    "num": "01",
    "name": "西屯區",
    "subtitle": "XITUN DISTRICT · 韌性 90.7 分（S 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": -1,
    "r": 0,
    "accentColor": "#db6a41",
    "deckColor": "#efe2d2",
    "landmarkStyle": "medical_hub",
    "transit": "🛡️ 安全評級 S 級（90.7 分）｜💨 PM2.5 25.5 μg/m³｜🌙 夜間事故佔比 25.7%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 90.7 分（S 級）。設有 2 家急救責任醫院（含重度級 2 家）、建置 159 處公共 AED 與 1,659 支消防栓；防空避難設施可容納 1,355,109 人，即時感測均 PM2.5 約 25.5 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 159 處 · 醫院 2 家",
        "desc": "急救醫院：臺中榮民總醫院(重度級)、澄清綜合醫院中港分院(重度級)。代表 AED 據點含 臺中市政府民政局、臺中市政府臺灣大道市政大樓 等共 159 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 1,355,109 人",
        "desc": "防空避難設施共 1,612 處、總容納 1,355,109 人；防災公園 1 座（西大墩公園，可容納 8,872 人），並完整建置 39 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 25.5 · 事故 1,569",
        "desc": "消防栓水源 1,659 支；115年9月交通事故 1,569 件（傷 950、亡 0，夜間佔 25.7%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 90.7,
      "grade": "S",
      "aedCount": 159,
      "hospitalCount": 2,
      "heavyHospitalCount": 2,
      "airStations": 158,
      "avgPm25": 25.5,
      "avgTemp": 27.3,
      "avgHum": 62.7,
      "shelterCount": 1612,
      "shelterCapacity": 1355109,
      "hydrantCount": 1659,
      "accidentCount": 1569,
      "accidentDeaths": 0,
      "accidentInjuries": 950,
      "accidentNightRatio": 25.7,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 1,
      "disasterParkCapacity": 8872,
      "evacMapVillages": 39
    }
  },
  {
    "id": "beitun",
    "num": "02",
    "name": "北屯區",
    "subtitle": "BEITUN DISTRICT · 韌性 84.9 分（S 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": 2,
    "r": -1,
    "accentColor": "#d45d48",
    "deckColor": "#ede0d5",
    "landmarkStyle": "fire_command",
    "transit": "🛡️ 安全評級 S 級（84.9 分）｜💨 PM2.5 22.5 μg/m³｜🌙 夜間事故佔比 25.2%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 84.9 分（S 級）。設有 1 家急救責任醫院、建置 115 處公共 AED 與 2,019 支消防栓；防空避難設施可容納 712,264 人，即時感測均 PM2.5 約 22.5 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 115 處 · 醫院 1 家",
        "desc": "急救醫院：臺中市立老人復健綜合醫院(委託財團法人中國醫藥大學興建經營)(一般級)。代表 AED 據點含 臺中市立圖書館興安分館、臺中市北屯區僑孝國民小學 等共 115 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 712,264 人",
        "desc": "防空避難設施共 1,034 處、總容納 712,264 人；防災公園 1 座（舊社公園，可容納 12,864 人），並完整建置 42 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 22.5 · 事故 1,415",
        "desc": "消防栓水源 2,019 支；115年9月交通事故 1,415 件（傷 754、亡 1，夜間佔 25.2%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 84.9,
      "grade": "S",
      "aedCount": 115,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 41,
      "avgPm25": 22.5,
      "avgTemp": 26.4,
      "avgHum": 77.0,
      "shelterCount": 1034,
      "shelterCapacity": 712264,
      "hydrantCount": 2019,
      "accidentCount": 1415,
      "accidentDeaths": 1,
      "accidentInjuries": 754,
      "accidentNightRatio": 25.2,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 1,
      "disasterParkCapacity": 12864,
      "evacMapVillages": 42
    }
  },
  {
    "id": "north",
    "num": "03",
    "name": "北區",
    "subtitle": "NORTH DISTRICT · 韌性 81.7 分（A 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": 0,
    "r": 0,
    "accentColor": "#c95360",
    "deckColor": "#eedfd9",
    "landmarkStyle": "medical_hub",
    "transit": "🛡️ 安全評級 A 級（81.7 分）｜💨 PM2.5 25.8 μg/m³｜🌙 夜間事故佔比 28.9%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 81.7 分（A 級）。設有 2 家急救責任醫院（含重度級 1 家）、建置 82 處公共 AED 與 627 支消防栓；防空避難設施可容納 599,156 人，即時感測均 PM2.5 約 25.8 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 82 處 · 醫院 2 家",
        "desc": "急救醫院：中國醫藥大學附設醫院(重度級)、國軍臺中總醫院中清分院附設民眾診療服務處(一般級)。代表 AED 據點含 臺中市政府地方稅務局(民權分局)、臺中市北區區公所 等共 82 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 599,156 人",
        "desc": "防空避難設施共 834 處、總容納 599,156 人；防災公園 4 座（中正公園、台中公園，可容納 55,930 人），並完整建置 36 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 25.8 · 事故 802",
        "desc": "消防栓水源 627 支；115年9月交通事故 802 件（傷 520、亡 0，夜間佔 28.9%），主因為「轉彎或變換車道未依規定」。"
      }
    ],
    "metrics": {
      "safetyScore": 81.7,
      "grade": "A",
      "aedCount": 82,
      "hospitalCount": 2,
      "heavyHospitalCount": 1,
      "airStations": 24,
      "avgPm25": 25.8,
      "avgTemp": 26.1,
      "avgHum": 48.5,
      "shelterCount": 834,
      "shelterCapacity": 599156,
      "hydrantCount": 627,
      "accidentCount": 802,
      "accidentDeaths": 0,
      "accidentInjuries": 520,
      "accidentNightRatio": 28.9,
      "topCause": "轉彎或變換車道未依規定",
      "disasterParkCount": 4,
      "disasterParkCapacity": 55930,
      "evacMapVillages": 36
    }
  },
  {
    "id": "nantun",
    "num": "04",
    "name": "南屯區",
    "subtitle": "NANTUN DISTRICT · 韌性 78.1 分（A 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": -1,
    "r": 1,
    "accentColor": "#c75d46",
    "deckColor": "#ebded4",
    "landmarkStyle": "green_park",
    "transit": "🛡️ 安全評級 A 級（78.1 分）｜💨 PM2.5 33.3 μg/m³｜🌙 夜間事故佔比 25.2%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 78.1 分（A 級）。設有 1 家急救責任醫院、建置 84 處公共 AED 與 1,201 支消防栓；防空避難設施可容納 799,845 人，即時感測均 PM2.5 約 33.3 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 84 處 · 醫院 1 家",
        "desc": "急救醫院：林新醫療社團法人林新醫院(中度級)。代表 AED 據點含 臺中市愛心家園、台中市南屯區鎮平國民小學 等共 84 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 799,845 人",
        "desc": "防空避難設施共 1,013 處、總容納 799,845 人；防災公園 3 座（文心森林公園、豐樂公園，可容納 61,036 人），並完整建置 25 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 33.3 · 事故 1,002",
        "desc": "消防栓水源 1,201 支；115年9月交通事故 1,002 件（傷 513、亡 0，夜間佔 25.2%），主因為「轉彎或變換車道未依規定」。"
      }
    ],
    "metrics": {
      "safetyScore": 78.1,
      "grade": "A",
      "aedCount": 84,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 53,
      "avgPm25": 33.3,
      "avgTemp": 27.1,
      "avgHum": 55.6,
      "shelterCount": 1013,
      "shelterCapacity": 799845,
      "hydrantCount": 1201,
      "accidentCount": 1002,
      "accidentDeaths": 0,
      "accidentInjuries": 513,
      "accidentNightRatio": 25.2,
      "topCause": "轉彎或變換車道未依規定",
      "disasterParkCount": 3,
      "disasterParkCapacity": 61036,
      "evacMapVillages": 25
    }
  },
  {
    "id": "west",
    "num": "05",
    "name": "西區",
    "subtitle": "WEST DISTRICT · 韌性 74.6 分（A 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": 0,
    "r": 1,
    "accentColor": "#db7d3b",
    "deckColor": "#efe4d1",
    "landmarkStyle": "civic_core",
    "transit": "🛡️ 安全評級 A 級（74.6 分）｜💨 PM2.5 31.1 μg/m³｜🌙 夜間事故佔比 28.2%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 74.6 分（A 級）。設有 1 家急救責任醫院、建置 79 處公共 AED 與 427 支消防栓；防空避難設施可容納 461,128 人，即時感測均 PM2.5 約 31.1 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 79 處 · 醫院 1 家",
        "desc": "急救醫院：衛生福利部臺中醫院(中度級)。代表 AED 據點含 臺中市大墩文化中心、臺中市中興地政事務所 等共 79 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 461,128 人",
        "desc": "防空避難設施共 1,094 處、總容納 461,128 人；防災公園 2 座（萬壽公園、東興公園，可容納 10,959 人），並完整建置 25 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 31.1 · 事故 628",
        "desc": "消防栓水源 427 支；115年9月交通事故 628 件（傷 345、亡 0，夜間佔 28.2%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 74.6,
      "grade": "A",
      "aedCount": 79,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 13,
      "avgPm25": 31.1,
      "avgTemp": 26.1,
      "avgHum": 64.6,
      "shelterCount": 1094,
      "shelterCapacity": 461128,
      "hydrantCount": 427,
      "accidentCount": 628,
      "accidentDeaths": 0,
      "accidentInjuries": 345,
      "accidentNightRatio": 28.2,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 10959,
      "evacMapVillages": 25
    }
  },
  {
    "id": "south",
    "num": "06",
    "name": "南區",
    "subtitle": "SOUTH DISTRICT · 韌性 74.4 分（A 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": 1,
    "r": 1,
    "accentColor": "#3f84bd",
    "deckColor": "#dfe8ef",
    "landmarkStyle": "medical_hub",
    "transit": "🛡️ 安全評級 A 級（74.4 分）｜💨 PM2.5 34.8 μg/m³｜🌙 夜間事故佔比 28.8%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 74.4 分（A 級）。設有 1 家急救責任醫院（含重度級 1 家）、建置 65 處公共 AED 與 507 支消防栓；防空避難設施可容納 306,177 人，即時感測均 PM2.5 約 34.8 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 65 處 · 醫院 1 家",
        "desc": "急救醫院：中山醫學大學附設醫院(重度級)。代表 AED 據點含 臺中市南區樹義國小、臺中市南區信義國民小學 等共 65 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 306,177 人",
        "desc": "防空避難設施共 458 處、總容納 306,177 人；防災公園 2 座（健康公園、半平厝公園，可容納 29,250 人），並完整建置 22 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 34.8 · 事故 497",
        "desc": "消防栓水源 507 支；115年9月交通事故 497 件（傷 327、亡 0，夜間佔 28.8%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 74.4,
      "grade": "A",
      "aedCount": 65,
      "hospitalCount": 1,
      "heavyHospitalCount": 1,
      "airStations": 17,
      "avgPm25": 34.8,
      "avgTemp": 27.6,
      "avgHum": 55.3,
      "shelterCount": 458,
      "shelterCapacity": 306177,
      "hydrantCount": 507,
      "accidentCount": 497,
      "accidentDeaths": 0,
      "accidentInjuries": 327,
      "accidentNightRatio": 28.8,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 29250,
      "evacMapVillages": 22
    }
  },
  {
    "id": "east",
    "num": "07",
    "name": "東區",
    "subtitle": "EAST DISTRICT · 韌性 65.7 分（B 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": 2,
    "r": 0,
    "accentColor": "#d46c3e",
    "deckColor": "#eee0d1",
    "landmarkStyle": "civic_core",
    "transit": "🛡️ 安全評級 B 級（65.7 分）｜💨 PM2.5 31.2 μg/m³｜🌙 夜間事故佔比 28.2%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 65.7 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 38 處公共 AED 與 537 支消防栓；防空避難設施可容納 168,134 人，即時感測均 PM2.5 約 31.2 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 38 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 38 處 AED（含 臺中市東區力行國民小學、臺中市東區樂業國民小學）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 168,134 人",
        "desc": "防空避難設施共 249 處、總容納 168,134 人；防災公園 2 座（樂成公園、東峰公園，可容納 25,117 人），並完整建置 17 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 31.2 · 事故 504",
        "desc": "消防栓水源 537 支；115年9月交通事故 504 件（傷 336、亡 2，夜間佔 28.2%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 65.7,
      "grade": "B",
      "aedCount": 38,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 19,
      "avgPm25": 31.2,
      "avgTemp": 27.6,
      "avgHum": 90.0,
      "shelterCount": 249,
      "shelterCapacity": 168134,
      "hydrantCount": 537,
      "accidentCount": 504,
      "accidentDeaths": 2,
      "accidentInjuries": 336,
      "accidentNightRatio": 28.2,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 25117,
      "evacMapVillages": 17
    }
  },
  {
    "id": "central",
    "num": "08",
    "name": "中區",
    "subtitle": "CENTRAL DISTRICT · 韌性 62.5 分（B 級）",
    "district": "市區核心",
    "category": "市區核心",
    "q": 1,
    "r": 0,
    "accentColor": "#d98634",
    "deckColor": "#f0e3cf",
    "landmarkStyle": "civic_core",
    "transit": "🛡️ 安全評級 B 級（62.5 分）｜💨 PM2.5 30.0 μg/m³｜🌙 夜間事故佔比 27.1%",
    "summary": "屬於「市區核心」，綜合生活安全韌性指標 62.5 分（B 級）。設有 1 家急救責任醫院、建置 26 處公共 AED 與 119 支消防栓；防空避難設施可容納 106,389 人，即時感測均 PM2.5 約 30.0 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 26 處 · 醫院 1 家",
        "desc": "急救醫院：澄清綜合醫院(中度級)。代表 AED 據點含 日新戲院、臺中市立圖書館中區分館 等共 26 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 106,389 人",
        "desc": "防空避難設施共 386 處、總容納 106,389 人；以鄰里學校及防空避難地下室為主，並完整建置 8 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 30.0 · 事故 133",
        "desc": "消防栓水源 119 支；115年9月交通事故 133 件（傷 91、亡 0，夜間佔 27.1%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 62.5,
      "grade": "B",
      "aedCount": 26,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 9,
      "avgPm25": 30.0,
      "avgTemp": 26.5,
      "avgHum": 55.8,
      "shelterCount": 386,
      "shelterCapacity": 106389,
      "hydrantCount": 119,
      "accidentCount": 133,
      "accidentDeaths": 0,
      "accidentInjuries": 91,
      "accidentNightRatio": 27.1,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 0,
      "disasterParkCapacity": 0,
      "evacMapVillages": 8
    }
  },
  {
    "id": "taiping",
    "num": "09",
    "name": "太平區",
    "subtitle": "TAIPING DISTRICT · 韌性 80.7 分（A 級）",
    "district": "屯區生活圈",
    "category": "屯區生活圈",
    "q": 3,
    "r": 0,
    "accentColor": "#4f9468",
    "deckColor": "#d7e6d2",
    "landmarkStyle": "green_park",
    "transit": "🛡️ 安全評級 A 級（80.7 分）｜💨 PM2.5 24.7 μg/m³｜🌙 夜間事故佔比 26.7%",
    "summary": "屬於「屯區生活圈」，綜合生活安全韌性指標 80.7 分（A 級）。設有 3 家急救責任醫院、建置 63 處公共 AED 與 1,154 支消防栓；防空避難設施可容納 334,985 人，即時感測均 PM2.5 約 24.7 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 63 處 · 醫院 3 家",
        "desc": "急救醫院：國軍臺中總醫院附設民眾診療服務處(中度級)、長安醫院(中度級)。代表 AED 據點含 臺中市太平區公所、臺中市太平區太平國民小學 等共 63 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 334,985 人",
        "desc": "防空避難設施共 342 處、總容納 334,985 人；防災公園 2 座（祥順運動公園、馬卡龍公園，可容納 27,464 人），並完整建置 38 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 24.7 · 事故 664",
        "desc": "消防栓水源 1,154 支；115年9月交通事故 664 件（傷 470、亡 0，夜間佔 26.7%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 80.7,
      "grade": "A",
      "aedCount": 63,
      "hospitalCount": 3,
      "heavyHospitalCount": 0,
      "airStations": 65,
      "avgPm25": 24.7,
      "avgTemp": 27.1,
      "avgHum": 74.8,
      "shelterCount": 342,
      "shelterCapacity": 334985,
      "hydrantCount": 1154,
      "accidentCount": 664,
      "accidentDeaths": 0,
      "accidentInjuries": 470,
      "accidentNightRatio": 26.7,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 27464,
      "evacMapVillages": 38
    }
  },
  {
    "id": "dali",
    "num": "10",
    "name": "大里區",
    "subtitle": "DALI DISTRICT · 韌性 77.1 分（A 級）",
    "district": "屯區生活圈",
    "category": "屯區生活圈",
    "q": 2,
    "r": 1,
    "accentColor": "#468c6e",
    "deckColor": "#d9e7d6",
    "landmarkStyle": "fire_command",
    "transit": "🛡️ 安全評級 A 級（77.1 分）｜💨 PM2.5 28.4 μg/m³｜🌙 夜間事故佔比 22.8%",
    "summary": "屬於「屯區生活圈」，綜合生活安全韌性指標 77.1 分（A 級）。設有 1 家急救責任醫院、建置 73 處公共 AED 與 1,233 支消防栓；防空避難設施可容納 268,287 人，即時感測均 PM2.5 約 28.4 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 73 處 · 醫院 1 家",
        "desc": "急救醫院：仁愛醫療財團法人大里仁愛醫院(中度級)。代表 AED 據點含 臺中市大里區大元國民小學、臺中市大里區永隆國民小學 等共 73 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 268,287 人",
        "desc": "防空避難設施共 447 處、總容納 268,287 人；防災公園 1 座（大里運動公園，可容納 19,948 人），並完整建置 27 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 28.4 · 事故 758",
        "desc": "消防栓水源 1,233 支；115年9月交通事故 758 件（傷 473、亡 1，夜間佔 22.8%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 77.1,
      "grade": "A",
      "aedCount": 73,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 68,
      "avgPm25": 28.4,
      "avgTemp": 26.3,
      "avgHum": 78.5,
      "shelterCount": 447,
      "shelterCapacity": 268287,
      "hydrantCount": 1233,
      "accidentCount": 758,
      "accidentDeaths": 1,
      "accidentInjuries": 473,
      "accidentNightRatio": 22.8,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 1,
      "disasterParkCapacity": 19948,
      "evacMapVillages": 27
    }
  },
  {
    "id": "wuri",
    "num": "11",
    "name": "烏日區",
    "subtitle": "WURI DISTRICT · 韌性 71.9 分（A 級）",
    "district": "屯區生活圈",
    "category": "屯區生活圈",
    "q": 0,
    "r": 2,
    "accentColor": "#5d9964",
    "deckColor": "#dce8d2",
    "landmarkStyle": "civic_core",
    "transit": "🛡️ 安全評級 A 級（71.9 分）｜💨 PM2.5 28.9 μg/m³｜🌙 夜間事故佔比 21.6%",
    "summary": "屬於「屯區生活圈」，綜合生活安全韌性指標 71.9 分（A 級）。設有 1 家急救責任醫院、建置 45 處公共 AED 與 968 支消防栓；防空避難設施可容納 110,231 人，即時感測均 PM2.5 約 28.9 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 45 處 · 醫院 1 家",
        "desc": "急救醫院：林新醫療社團法人烏日林新醫院(中度級)。代表 AED 據點含 台中市立光德國民中學、臺中市烏日區溪尾國民小學 等共 45 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 110,231 人",
        "desc": "防空避難設施共 119 處、總容納 110,231 人；防災公園 2 座（公兒九公園(朝天公園)、自治公園，可容納 8,086 人），並完整建置 16 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 28.9 · 事故 385",
        "desc": "消防栓水源 968 支；115年9月交通事故 385 件（傷 193、亡 0，夜間佔 21.6%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 71.9,
      "grade": "A",
      "aedCount": 45,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 28,
      "avgPm25": 28.9,
      "avgTemp": 27.3,
      "avgHum": 42.9,
      "shelterCount": 119,
      "shelterCapacity": 110231,
      "hydrantCount": 968,
      "accidentCount": 385,
      "accidentDeaths": 0,
      "accidentInjuries": 193,
      "accidentNightRatio": 21.6,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 8086,
      "evacMapVillages": 16
    }
  },
  {
    "id": "wufeng",
    "num": "12",
    "name": "霧峰區",
    "subtitle": "WUFENG DISTRICT · 韌性 72.3 分（A 級）",
    "district": "屯區生活圈",
    "category": "屯區生活圈",
    "q": 1,
    "r": 2,
    "accentColor": "#55945c",
    "deckColor": "#d5e6cc",
    "landmarkStyle": "green_park",
    "transit": "🛡️ 安全評級 A 級（72.3 分）｜💨 PM2.5 21.7 μg/m³｜🌙 夜間事故佔比 23.6%",
    "summary": "屬於「屯區生活圈」，綜合生活安全韌性指標 72.3 分（A 級）。設有 1 家急救責任醫院、建置 49 處公共 AED 與 519 支消防栓；防空避難設施可容納 68,286 人，即時感測均 PM2.5 約 21.7 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 49 處 · 醫院 1 家",
        "desc": "急救醫院：亞洲大學附屬醫院(中度級)。代表 AED 據點含 臺中市霧峰區公所、朝陽科技大學 等共 49 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 68,286 人",
        "desc": "防空避難設施共 89 處、總容納 68,286 人；以鄰里學校及防空避難地下室為主，並完整建置 20 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 21.7 · 事故 347",
        "desc": "消防栓水源 519 支；115年9月交通事故 347 件（傷 240、亡 0，夜間佔 23.6%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 72.3,
      "grade": "A",
      "aedCount": 49,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 34,
      "avgPm25": 21.7,
      "avgTemp": 27.1,
      "avgHum": 74.6,
      "shelterCount": 89,
      "shelterCapacity": 68286,
      "hydrantCount": 519,
      "accidentCount": 347,
      "accidentDeaths": 0,
      "accidentInjuries": 240,
      "accidentNightRatio": 23.6,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 0,
      "disasterParkCapacity": 0,
      "evacMapVillages": 20
    }
  },
  {
    "id": "fengyuan",
    "num": "13",
    "name": "豐原區",
    "subtitle": "FENGYUAN DISTRICT · 韌性 80.6 分（A 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 1,
    "r": -2,
    "accentColor": "#5d8e58",
    "deckColor": "#dae6d0",
    "landmarkStyle": "medical_hub",
    "transit": "🛡️ 安全評級 A 級（80.6 分）｜💨 PM2.5 17.5 μg/m³｜🌙 夜間事故佔比 24.1%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 80.6 分（A 級）。設有 1 家急救責任醫院、建置 67 處公共 AED 與 1,377 支消防栓；防空避難設施可容納 190,187 人，即時感測均 PM2.5 約 17.5 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 67 處 · 醫院 1 家",
        "desc": "急救醫院：衛生福利部豐原醫院(中度級)。代表 AED 據點含 臺中市政府陽明市政大樓、臺中市葫蘆墩文化中心 等共 67 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 190,187 人",
        "desc": "防空避難設施共 1,035 處、總容納 190,187 人；防災公園 2 座（慈濟公園、葫蘆墩公園，可容納 60,900 人），並完整建置 35 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 17.5 · 事故 522",
        "desc": "消防栓水源 1,377 支；115年9月交通事故 522 件（傷 321、亡 0，夜間佔 24.1%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 80.6,
      "grade": "A",
      "aedCount": 67,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 42,
      "avgPm25": 17.5,
      "avgTemp": 27.3,
      "avgHum": 62.4,
      "shelterCount": 1035,
      "shelterCapacity": 190187,
      "hydrantCount": 1377,
      "accidentCount": 522,
      "accidentDeaths": 0,
      "accidentInjuries": 321,
      "accidentNightRatio": 24.1,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 60900,
      "evacMapVillages": 35
    }
  },
  {
    "id": "tanzi",
    "num": "14",
    "name": "潭子區",
    "subtitle": "TANZI DISTRICT · 韌性 77.6 分（A 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 1,
    "r": -1,
    "accentColor": "#4f8d72",
    "deckColor": "#d8e8df",
    "landmarkStyle": "medical_hub",
    "transit": "🛡️ 安全評級 A 級（77.6 分）｜💨 PM2.5 20.5 μg/m³｜🌙 夜間事故佔比 22.9%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 77.6 分（A 級）。設有 1 家急救責任醫院（含重度級 1 家）、建置 46 處公共 AED 與 846 支消防栓；防空避難設施可容納 152,298 人，即時感測均 PM2.5 約 20.5 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 46 處 · 醫院 1 家",
        "desc": "急救醫院：佛教慈濟醫療財團法人台中慈濟醫院(重度級)。代表 AED 據點含 臺中市潭子區潭子國民小學、臺中市立潭子國民中學 等共 46 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 152,298 人",
        "desc": "防空避難設施共 181 處、總容納 152,298 人；防災公園 2 座（潭陽公園、潭子區運動公園，可容納 11,418 人），並完整建置 16 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 20.5 · 事故 367",
        "desc": "消防栓水源 846 支；115年9月交通事故 367 件（傷 242、亡 0，夜間佔 22.9%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 77.6,
      "grade": "A",
      "aedCount": 46,
      "hospitalCount": 1,
      "heavyHospitalCount": 1,
      "airStations": 52,
      "avgPm25": 20.5,
      "avgTemp": 26.7,
      "avgHum": 79.5,
      "shelterCount": 181,
      "shelterCapacity": 152298,
      "hydrantCount": 846,
      "accidentCount": 367,
      "accidentDeaths": 0,
      "accidentInjuries": 242,
      "accidentNightRatio": 22.9,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 11418,
      "evacMapVillages": 16
    }
  },
  {
    "id": "daya",
    "num": "15",
    "name": "大雅區",
    "subtitle": "DAYA DISTRICT · 韌性 73.4 分（A 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 0,
    "r": -1,
    "accentColor": "#7a8f5c",
    "deckColor": "#e3e7d5",
    "landmarkStyle": "fire_command",
    "transit": "🛡️ 安全評級 A 級（73.4 分）｜💨 PM2.5 22.7 μg/m³｜🌙 夜間事故佔比 25.1%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 73.4 分（A 級）。設有 1 家急救責任醫院、建置 44 處公共 AED 與 778 支消防栓；防空避難設施可容納 110,264 人，即時感測均 PM2.5 約 22.7 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 44 處 · 醫院 1 家",
        "desc": "急救醫院：清泉醫院(一般級)。代表 AED 據點含 臺中市立大雅國中、台中市大雅區上楓國小 等共 44 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 110,264 人",
        "desc": "防空避難設施共 128 處、總容納 110,264 人；防災公園 1 座（三和公園，可容納 5,835 人），並完整建置 15 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 22.7 · 事故 370",
        "desc": "消防栓水源 778 支；115年9月交通事故 370 件（傷 232、亡 0，夜間佔 25.1%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 73.4,
      "grade": "A",
      "aedCount": 44,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 26,
      "avgPm25": 22.7,
      "avgTemp": 27.0,
      "avgHum": 35.1,
      "shelterCount": 128,
      "shelterCapacity": 110264,
      "hydrantCount": 778,
      "accidentCount": 370,
      "accidentDeaths": 0,
      "accidentInjuries": 232,
      "accidentNightRatio": 25.1,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 1,
      "disasterParkCapacity": 5835,
      "evacMapVillages": 15
    }
  },
  {
    "id": "shengang",
    "num": "16",
    "name": "神岡區",
    "subtitle": "SHENGANG DISTRICT · 韌性 64.5 分（B 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 0,
    "r": -2,
    "accentColor": "#769454",
    "deckColor": "#e2e7d2",
    "landmarkStyle": "fire_command",
    "transit": "🛡️ 安全評級 B 級（64.5 分）｜💨 PM2.5 22.0 μg/m³｜🌙 夜間事故佔比 21.6%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 64.5 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 25 處公共 AED 與 727 支消防栓；防空避難設施可容納 31,462 人，即時感測均 PM2.5 約 22.0 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 25 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 25 處 AED（含 臺中市立神圳國中、臺中市神岡區岸裡國民小學）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 31,462 人",
        "desc": "防空避難設施共 55 處、總容納 31,462 人；防災公園 1 座（豐洲公園，可容納 5,856 人），並完整建置 16 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 22.0 · 事故 232",
        "desc": "消防栓水源 727 支；115年9月交通事故 232 件（傷 144、亡 0，夜間佔 21.6%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 64.5,
      "grade": "B",
      "aedCount": 25,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 57,
      "avgPm25": 22.0,
      "avgTemp": 26.9,
      "avgHum": 69.2,
      "shelterCount": 55,
      "shelterCapacity": 31462,
      "hydrantCount": 727,
      "accidentCount": 232,
      "accidentDeaths": 0,
      "accidentInjuries": 144,
      "accidentNightRatio": 21.6,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 1,
      "disasterParkCapacity": 5856,
      "evacMapVillages": 16
    }
  },
  {
    "id": "houli",
    "num": "17",
    "name": "后里區",
    "subtitle": "HOULI DISTRICT · 韌性 64.9 分（B 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 2,
    "r": -3,
    "accentColor": "#6a9650",
    "deckColor": "#dde7cf",
    "landmarkStyle": "green_park",
    "transit": "🛡️ 安全評級 B 級（64.9 分）｜💨 PM2.5 19.1 μg/m³｜🌙 夜間事故佔比 23.7%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 64.9 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 42 處公共 AED 與 441 支消防栓；防空避難設施可容納 10,805 人，即時感測均 PM2.5 約 19.1 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 42 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 42 處 AED（含 月眉國際開發股份有限公司麗寶樂園、臺中市立圖書館后里分館）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 10,805 人",
        "desc": "防空避難設施共 22 處、總容納 10,805 人；以鄰里學校及防空避難地下室為主，並完整建置 18 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 19.1 · 事故 156",
        "desc": "消防栓水源 441 支；115年9月交通事故 156 件（傷 90、亡 0，夜間佔 23.7%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 64.9,
      "grade": "B",
      "aedCount": 42,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 35,
      "avgPm25": 19.1,
      "avgTemp": 26.2,
      "avgHum": 74.8,
      "shelterCount": 22,
      "shelterCapacity": 10805,
      "hydrantCount": 441,
      "accidentCount": 156,
      "accidentDeaths": 0,
      "accidentInjuries": 90,
      "accidentNightRatio": 23.7,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 0,
      "disasterParkCapacity": 0,
      "evacMapVillages": 18
    }
  },
  {
    "id": "dongshi",
    "num": "18",
    "name": "東勢區",
    "subtitle": "DONGSHI DISTRICT · 韌性 72.0 分（A 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 3,
    "r": -2,
    "accentColor": "#4d8a55",
    "deckColor": "#cfe3c6",
    "landmarkStyle": "mountain_rescue",
    "transit": "🛡️ 安全評級 A 級（72.0 分）｜💨 PM2.5 13.0 μg/m³｜🌙 夜間事故佔比 16.9%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 72.0 分（A 級）。設有 1 家急救責任醫院、建置 37 處公共 AED 與 300 支消防栓；防空避難設施可容納 20,032 人，即時感測均 PM2.5 約 13.0 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 37 處 · 醫院 1 家",
        "desc": "急救醫院：東勢區農會附設農民醫院(一般級)。代表 AED 據點含 臺中市立東華國民中學、臺中市東勢區公所 等共 37 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 20,032 人",
        "desc": "防空避難設施共 34 處、總容納 20,032 人；防災公園 2 座（鯉魚伯公公園、大甲溪河濱公園，可容納 36,432 人），並完整建置 25 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 13.0 · 事故 83",
        "desc": "消防栓水源 300 支；115年9月交通事故 83 件（傷 49、亡 0，夜間佔 16.9%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 72.0,
      "grade": "A",
      "aedCount": 37,
      "hospitalCount": 1,
      "heavyHospitalCount": 0,
      "airStations": 25,
      "avgPm25": 13.0,
      "avgTemp": 26.6,
      "avgHum": 91.0,
      "shelterCount": 34,
      "shelterCapacity": 20032,
      "hydrantCount": 300,
      "accidentCount": 83,
      "accidentDeaths": 0,
      "accidentInjuries": 49,
      "accidentNightRatio": 16.9,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 36432,
      "evacMapVillages": 25
    }
  },
  {
    "id": "xinshe",
    "num": "19",
    "name": "新社區",
    "subtitle": "XINSHE DISTRICT · 韌性 61.9 分（B 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 3,
    "r": -1,
    "accentColor": "#569152",
    "deckColor": "#cfe2c7",
    "landmarkStyle": "mountain_rescue",
    "transit": "🛡️ 安全評級 B 級（61.9 分）｜💨 PM2.5 12.6 μg/m³｜🌙 夜間事故佔比 18.2%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 61.9 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 22 處公共 AED 與 173 支消防栓；防空避難設施可容納 2,880 人，即時感測均 PM2.5 約 12.6 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 22 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 22 處 AED（含 台中市新社區大南國民小學、臺中市新社區新社國民小學）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 2,880 人",
        "desc": "防空避難設施共 10 處、總容納 2,880 人；防災公園 1 座（復盛公園(復盛環保公園)，可容納 14,643 人），並完整建置 13 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 12.6 · 事故 44",
        "desc": "消防栓水源 173 支；115年9月交通事故 44 件（傷 23、亡 0，夜間佔 18.2%），主因為「未依規定讓車」。"
      }
    ],
    "metrics": {
      "safetyScore": 61.9,
      "grade": "B",
      "aedCount": 22,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 15,
      "avgPm25": 12.6,
      "avgTemp": 26.6,
      "avgHum": 53.2,
      "shelterCount": 10,
      "shelterCapacity": 2880,
      "hydrantCount": 173,
      "accidentCount": 44,
      "accidentDeaths": 0,
      "accidentInjuries": 23,
      "accidentNightRatio": 18.2,
      "topCause": "未依規定讓車",
      "disasterParkCount": 1,
      "disasterParkCapacity": 14643,
      "evacMapVillages": 13
    }
  },
  {
    "id": "shigang",
    "num": "20",
    "name": "石岡區",
    "subtitle": "SHIGANG DISTRICT · 韌性 57.7 分（C 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 2,
    "r": -2,
    "accentColor": "#63965b",
    "deckColor": "#d6e6cc",
    "landmarkStyle": "mountain_rescue",
    "transit": "🛡️ 安全評級 C 級（57.7 分）｜💨 PM2.5 16.2 μg/m³｜🌙 夜間事故佔比 23.3%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 57.7 分（C 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 15 處公共 AED 與 99 支消防栓；防空避難設施可容納 1,553 人，即時感測均 PM2.5 約 16.2 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 15 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 15 處 AED（含 臺中巿立圖書館石岡分館、臺中市石岡區公所）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 1,553 人",
        "desc": "防空避難設施共 2 處、總容納 1,553 人；防災公園 1 座（土牛休閒運動公園，可容納 24,750 人），並完整建置 10 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 16.2 · 事故 30",
        "desc": "消防栓水源 99 支；115年9月交通事故 30 件（傷 11、亡 0，夜間佔 23.3%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 57.7,
      "grade": "C",
      "aedCount": 15,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 10,
      "avgPm25": 16.2,
      "avgTemp": 26.4,
      "avgHum": 88.8,
      "shelterCount": 2,
      "shelterCapacity": 1553,
      "hydrantCount": 99,
      "accidentCount": 30,
      "accidentDeaths": 0,
      "accidentInjuries": 11,
      "accidentNightRatio": 23.3,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 1,
      "disasterParkCapacity": 24750,
      "evacMapVillages": 10
    }
  },
  {
    "id": "heping",
    "num": "21",
    "name": "和平區",
    "subtitle": "HEPING DISTRICT · 韌性 58.6 分（B 級）",
    "district": "山線聚落",
    "category": "山線聚落",
    "q": 4,
    "r": -2,
    "accentColor": "#3d7a4f",
    "deckColor": "#c7dec0",
    "landmarkStyle": "mountain_rescue",
    "transit": "🛡️ 安全評級 B 級（58.6 分）｜💨 PM2.5 12.1 μg/m³｜🌙 夜間事故佔比 9.5%",
    "summary": "屬於「山線聚落」，綜合生活安全韌性指標 58.6 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 61 處公共 AED 與 37 支消防栓；防空避難設施可容納 1,011 人，即時感測均 PM2.5 約 12.1 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 61 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 61 處 AED（含 雪霸國家公園武陵遊憩區、武陵國家森林遊樂區武陵山莊）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 1,011 人",
        "desc": "防空避難設施共 9 處、總容納 1,011 人；以鄰里學校及防空避難地下室為主，並完整建置 8 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 12.1 · 事故 21",
        "desc": "消防栓水源 37 支；115年9月交通事故 21 件（傷 9、亡 0，夜間佔 9.5%），主因為「轉彎或變換車道未依規定」。"
      }
    ],
    "metrics": {
      "safetyScore": 58.6,
      "grade": "B",
      "aedCount": 61,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 7,
      "avgPm25": 12.1,
      "avgTemp": 25.8,
      "avgHum": 94.8,
      "shelterCount": 9,
      "shelterCapacity": 1011,
      "hydrantCount": 37,
      "accidentCount": 21,
      "accidentDeaths": 0,
      "accidentInjuries": 9,
      "accidentNightRatio": 9.5,
      "topCause": "轉彎或變換車道未依規定",
      "disasterParkCount": 0,
      "disasterParkCapacity": 0,
      "evacMapVillages": 8
    }
  },
  {
    "id": "shalu",
    "num": "22",
    "name": "沙鹿區",
    "subtitle": "SHALU DISTRICT · 韌性 77.4 分（A 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": -1,
    "r": -1,
    "accentColor": "#3b88b8",
    "deckColor": "#dde8f0",
    "landmarkStyle": "medical_hub",
    "transit": "🛡️ 安全評級 A 級（77.4 分）｜💨 PM2.5 22.1 μg/m³｜🌙 夜間事故佔比 28.5%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 77.4 分（A 級）。設有 1 家急救責任醫院（含重度級 1 家）、建置 43 處公共 AED 與 1,095 支消防栓；防空避難設施可容納 147,827 人，即時感測均 PM2.5 約 22.1 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 43 處 · 醫院 1 家",
        "desc": "急救醫院：光田醫療社團法人光田綜合醫院向上院區(重度級)。代表 AED 據點含 臺中市政府警察局清水分局光華派出所、臺中市立北勢國民中學 等共 43 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 147,827 人",
        "desc": "防空避難設施共 304 處、總容納 147,827 人；防災公園 3 座（鎮立公園、鹿鳴公園，可容納 23,426 人），並完整建置 21 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 22.1 · 事故 445",
        "desc": "消防栓水源 1,095 支；115年9月交通事故 445 件（傷 253、亡 0，夜間佔 28.5%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 77.4,
      "grade": "A",
      "aedCount": 43,
      "hospitalCount": 1,
      "heavyHospitalCount": 1,
      "airStations": 56,
      "avgPm25": 22.1,
      "avgTemp": 29.0,
      "avgHum": 75.4,
      "shelterCount": 304,
      "shelterCapacity": 147827,
      "hydrantCount": 1095,
      "accidentCount": 445,
      "accidentDeaths": 0,
      "accidentInjuries": 253,
      "accidentNightRatio": 28.5,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 3,
      "disasterParkCapacity": 23426,
      "evacMapVillages": 21
    }
  },
  {
    "id": "qingshui",
    "num": "23",
    "name": "清水區",
    "subtitle": "QINGSHUI DISTRICT · 韌性 72.5 分（A 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": -1,
    "r": -2,
    "accentColor": "#2c8da8",
    "deckColor": "#d9eaec",
    "landmarkStyle": "port_wind",
    "transit": "🛡️ 安全評級 A 級（72.5 分）｜💨 PM2.5 21.1 μg/m³｜🌙 夜間事故佔比 23.1%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 72.5 分（A 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 57 處公共 AED 與 785 支消防栓；防空避難設施可容納 177,083 人，即時感測均 PM2.5 約 21.1 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 57 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 57 處 AED（含 臺中市清水區建國國民小學、臺中市政府警察局清水分局清水派出所）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 177,083 人",
        "desc": "防空避難設施共 169 處、總容納 177,083 人；以鄰里學校及防空避難地下室為主，並完整建置 32 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 21.1 · 事故 277",
        "desc": "消防栓水源 785 支；115年9月交通事故 277 件（傷 179、亡 1，夜間佔 23.1%），主因為「左轉彎未依規定」。"
      }
    ],
    "metrics": {
      "safetyScore": 72.5,
      "grade": "A",
      "aedCount": 57,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 37,
      "avgPm25": 21.1,
      "avgTemp": 26.8,
      "avgHum": 80.9,
      "shelterCount": 169,
      "shelterCapacity": 177083,
      "hydrantCount": 785,
      "accidentCount": 277,
      "accidentDeaths": 1,
      "accidentInjuries": 179,
      "accidentNightRatio": 23.1,
      "topCause": "左轉彎未依規定",
      "disasterParkCount": 0,
      "disasterParkCapacity": 0,
      "evacMapVillages": 32
    }
  },
  {
    "id": "dajia",
    "num": "24",
    "name": "大甲區",
    "subtitle": "DAJIA DISTRICT · 韌性 77.9 分（A 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": 0,
    "r": -3,
    "accentColor": "#3386b8",
    "deckColor": "#dce8ef",
    "landmarkStyle": "medical_hub",
    "transit": "🛡️ 安全評級 A 級（77.9 分）｜💨 PM2.5 22.6 μg/m³｜🌙 夜間事故佔比 22.6%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 77.9 分（A 級）。設有 2 家急救責任醫院（含重度級 1 家）、建置 47 處公共 AED 與 873 支消防栓；防空避難設施可容納 143,466 人，即時感測均 PM2.5 約 22.6 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 47 處 · 醫院 2 家",
        "desc": "急救醫院：光田醫療社團法人光田綜合醫院大甲院區(重度級)、李綜合醫療社團法人大甲李綜合醫院(中度級)。代表 AED 據點含 台中市立大甲國民中學、臺中市大甲區日南國民小學 等共 47 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 143,466 人",
        "desc": "防空避難設施共 224 處、總容納 143,466 人；防災公園 2 座（中山公園、日本南公園，可容納 8,644 人），並完整建置 29 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 22.6 · 事故 252",
        "desc": "消防栓水源 873 支；115年9月交通事故 252 件（傷 130、亡 0，夜間佔 22.6%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 77.9,
      "grade": "A",
      "aedCount": 47,
      "hospitalCount": 2,
      "heavyHospitalCount": 1,
      "airStations": 61,
      "avgPm25": 22.6,
      "avgTemp": 26.8,
      "avgHum": 52.8,
      "shelterCount": 224,
      "shelterCapacity": 143466,
      "hydrantCount": 873,
      "accidentCount": 252,
      "accidentDeaths": 0,
      "accidentInjuries": 130,
      "accidentNightRatio": 22.6,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 8644,
      "evacMapVillages": 29
    }
  },
  {
    "id": "wuqi",
    "num": "25",
    "name": "梧棲區",
    "subtitle": "WUQI DISTRICT · 韌性 75.0 分（A 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": -2,
    "r": -1,
    "accentColor": "#2581a6",
    "deckColor": "#d6e6ed",
    "landmarkStyle": "port_wind",
    "transit": "🛡️ 安全評級 A 級（75.0 分）｜💨 PM2.5 20.1 μg/m³｜🌙 夜間事故佔比 19.9%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 75.0 分（A 級）。設有 1 家急救責任醫院（含重度級 1 家）、建置 36 處公共 AED 與 659 支消防栓；防空避難設施可容納 103,694 人，即時感測均 PM2.5 約 20.1 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 36 處 · 醫院 1 家",
        "desc": "急救醫院：童綜合醫療社團法人童綜合醫院(重度級)。代表 AED 據點含 臺中市梧棲區永寧國民小學、臺中市梧棲區中港國民小學 等共 36 處。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 103,694 人",
        "desc": "防空避難設施共 330 處、總容納 103,694 人；防災公園 2 座（頂魚寮公園、情人公園，可容納 11,878 人），並完整建置 14 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 20.1 · 事故 246",
        "desc": "消防栓水源 659 支；115年9月交通事故 246 件（傷 154、亡 0，夜間佔 19.9%），主因為「變換車道或方向不當」。"
      }
    ],
    "metrics": {
      "safetyScore": 75.0,
      "grade": "A",
      "aedCount": 36,
      "hospitalCount": 1,
      "heavyHospitalCount": 1,
      "airStations": 107,
      "avgPm25": 20.1,
      "avgTemp": 27.0,
      "avgHum": 72.9,
      "shelterCount": 330,
      "shelterCapacity": 103694,
      "hydrantCount": 659,
      "accidentCount": 246,
      "accidentDeaths": 0,
      "accidentInjuries": 154,
      "accidentNightRatio": 19.9,
      "topCause": "變換車道或方向不當",
      "disasterParkCount": 2,
      "disasterParkCapacity": 11878,
      "evacMapVillages": 14
    }
  },
  {
    "id": "longjing",
    "num": "26",
    "name": "龍井區",
    "subtitle": "LONGJING DISTRICT · 韌性 67.2 分（B 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": -2,
    "r": 0,
    "accentColor": "#3c94a1",
    "deckColor": "#dceaea",
    "landmarkStyle": "port_wind",
    "transit": "🛡️ 安全評級 B 級（67.2 分）｜💨 PM2.5 20.6 μg/m³｜🌙 夜間事故佔比 23.6%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 67.2 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 37 處公共 AED 與 597 支消防栓；防空避難設施可容納 46,474 人，即時感測均 PM2.5 約 20.6 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 37 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 37 處 AED（含 台中市龍井區龍泉國小、臺中市立龍津高級中等學校）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 46,474 人",
        "desc": "防空避難設施共 97 處、總容納 46,474 人；防災公園 1 座（拍瀑拉水里社公園，可容納 5,334 人），並完整建置 16 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 20.6 · 事故 271",
        "desc": "消防栓水源 597 支；115年9月交通事故 271 件（傷 172、亡 1，夜間佔 23.6%），主因為「左轉彎未依規定」。"
      }
    ],
    "metrics": {
      "safetyScore": 67.2,
      "grade": "B",
      "aedCount": 37,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 52,
      "avgPm25": 20.6,
      "avgTemp": 27.0,
      "avgHum": 60.1,
      "shelterCount": 97,
      "shelterCapacity": 46474,
      "hydrantCount": 597,
      "accidentCount": 271,
      "accidentDeaths": 1,
      "accidentInjuries": 172,
      "accidentNightRatio": 23.6,
      "topCause": "左轉彎未依規定",
      "disasterParkCount": 1,
      "disasterParkCapacity": 5334,
      "evacMapVillages": 16
    }
  },
  {
    "id": "dadu",
    "num": "27",
    "name": "大肚區",
    "subtitle": "DADU DISTRICT · 韌性 66.0 分（B 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": -2,
    "r": 1,
    "accentColor": "#4e929e",
    "deckColor": "#dfe9ea",
    "landmarkStyle": "fire_command",
    "transit": "🛡️ 安全評級 B 級（66.0 分）｜💨 PM2.5 24.0 μg/m³｜🌙 夜間事故佔比 26.0%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 66.0 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 46 處公共 AED 與 447 支消防栓；防空避難設施可容納 26,819 人，即時感測均 PM2.5 約 24.0 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 46 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 46 處 AED（含 臺中市大肚區永順國民小學、台中市大肚區大道國中）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 26,819 人",
        "desc": "防空避難設施共 63 處、總容納 26,819 人；防災公園 2 座（大肚運動公園(大肚環保運動公園)、王田社區運動公園，可容納 12,530 人），並完整建置 17 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 24.0 · 事故 154",
        "desc": "消防栓水源 447 支；115年9月交通事故 154 件（傷 109、亡 0，夜間佔 26.0%），主因為「轉彎或變換車道未依規定」。"
      }
    ],
    "metrics": {
      "safetyScore": 66.0,
      "grade": "B",
      "aedCount": 46,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 29,
      "avgPm25": 24.0,
      "avgTemp": 26.8,
      "avgHum": 72.7,
      "shelterCount": 63,
      "shelterCapacity": 26819,
      "hydrantCount": 447,
      "accidentCount": 154,
      "accidentDeaths": 0,
      "accidentInjuries": 109,
      "accidentNightRatio": 26.0,
      "topCause": "轉彎或變換車道未依規定",
      "disasterParkCount": 2,
      "disasterParkCapacity": 12530,
      "evacMapVillages": 17
    }
  },
  {
    "id": "waipu",
    "num": "28",
    "name": "外埔區",
    "subtitle": "WAIPU DISTRICT · 韌性 58.2 分（B 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": 1,
    "r": -3,
    "accentColor": "#4c9699",
    "deckColor": "#ddebe8",
    "landmarkStyle": "green_park",
    "transit": "🛡️ 安全評級 B 級（58.2 分）｜💨 PM2.5 19.1 μg/m³｜🌙 夜間事故佔比 21.9%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 58.2 分（B 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 20 處公共 AED 與 344 支消防栓；防空避難設施可容納 4,057 人，即時感測均 PM2.5 約 19.1 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 20 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 20 處 AED（含 臺中市外埔區安定國民小學、臺中市外埔區衛生所）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 4,057 人",
        "desc": "防空避難設施共 12 處、總容納 4,057 人；以鄰里學校及防空避難地下室為主，並完整建置 11 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 19.1 · 事故 64",
        "desc": "消防栓水源 344 支；115年9月交通事故 64 件（傷 39、亡 0，夜間佔 21.9%），主因為「未注意車前狀態(行車疏失)」。"
      }
    ],
    "metrics": {
      "safetyScore": 58.2,
      "grade": "B",
      "aedCount": 20,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 12,
      "avgPm25": 19.1,
      "avgTemp": 26.6,
      "avgHum": 67.3,
      "shelterCount": 12,
      "shelterCapacity": 4057,
      "hydrantCount": 344,
      "accidentCount": 64,
      "accidentDeaths": 0,
      "accidentInjuries": 39,
      "accidentNightRatio": 21.9,
      "topCause": "未注意車前狀態(行車疏失)",
      "disasterParkCount": 0,
      "disasterParkCapacity": 0,
      "evacMapVillages": 11
    }
  },
  {
    "id": "daan",
    "num": "29",
    "name": "大安區",
    "subtitle": "DAAN DISTRICT · 韌性 53.4 分（C 級）",
    "district": "海線廊道",
    "category": "海線廊道",
    "q": -1,
    "r": -3,
    "accentColor": "#2d92ad",
    "deckColor": "#d8e9ec",
    "landmarkStyle": "port_wind",
    "transit": "🛡️ 安全評級 C 級（53.4 分）｜💨 PM2.5 17.0 μg/m³｜🌙 夜間事故佔比 10.0%",
    "summary": "屬於「海線廊道」，綜合生活安全韌性指標 53.4 分（C 級）。區內無急救責任醫院，仰賴跨區轉診支援、建置 16 處公共 AED 與 215 支消防栓；防空避難設施可容納 749 人，即時感測均 PM2.5 約 17.0 μg/m³。",
    "items": [
      {
        "title": "醫療急救與 AED 防線",
        "tag": "AED 16 處 · 醫院 0 家",
        "desc": "區內無急救責任醫院，由鄰近核心區提供轉診支援；區內建置 16 處 AED（含 臺中市大安區大安國民小學、臺中市立大安國民中學）。"
      },
      {
        "title": "防空避難與防災公園",
        "tag": "容納 749 人",
        "desc": "防空避難設施共 2 處、總容納 749 人；以鄰里學校及防空避難地下室為主，並完整建置 12 里簡易疏散避難圖。"
      },
      {
        "title": "消防水源・空品・交通風險",
        "tag": "PM2.5 17.0 · 事故 30",
        "desc": "消防栓水源 215 支；115年9月交通事故 30 件（傷 20、亡 0，夜間佔 10.0%），主因為「轉彎或變換車道未依規定」。"
      }
    ],
    "metrics": {
      "safetyScore": 53.4,
      "grade": "C",
      "aedCount": 16,
      "hospitalCount": 0,
      "heavyHospitalCount": 0,
      "airStations": 13,
      "avgPm25": 17.0,
      "avgTemp": 22.7,
      "avgHum": 94.8,
      "shelterCount": 2,
      "shelterCapacity": 749,
      "hydrantCount": 215,
      "accidentCount": 30,
      "accidentDeaths": 0,
      "accidentInjuries": 20,
      "accidentNightRatio": 10.0,
      "topCause": "轉彎或變換車道未依規定",
      "disasterParkCount": 0,
      "disasterParkCapacity": 0,
      "evacMapVillages": 12
    }
  }
];

export const FLOWS = [
  {
    "id": "F1",
    "from": "heping",
    "to": "dongshi",
    "role": "山區救災隊",
    "resource": "急難救援物資",
    "color": "#3d7a4f",
    "title": "和平偏鄉→東勢防災前進基地",
    "description": "台8線山區易成孤島區域防救災聯防軸線，由和平區緊急後送與物資補給銜接東勢農民醫院與前進基地。"
  },
  {
    "id": "F2",
    "from": "dongshi",
    "to": "fengyuan",
    "role": "緊急救護員",
    "resource": "山線轉診支援",
    "color": "#4f8d72",
    "title": "東勢→石岡→豐原山線醫療線",
    "description": "串聯東勢、石岡至山線核心豐原醫院與豐原消防救災樞紐，強化山城緊急救護與消防水源調度。"
  },
  {
    "id": "F3",
    "from": "fengyuan",
    "to": "tanzi",
    "role": "重症救護車",
    "resource": "重度急救轉診",
    "color": "#3a9ea5",
    "title": "豐原→潭子慈濟重度急救線",
    "description": "山線重症患者經潭子區直達重度級急救責任醫院（台中慈濟醫院），縮短黃金救治時間。"
  },
  {
    "id": "F4",
    "from": "xinshe",
    "to": "beitun",
    "role": "防災巡檢員",
    "resource": "疏散避難圖資",
    "color": "#569152",
    "title": "新社→北屯山城防救聯防線",
    "description": "透過東山路與台74廊道，讓無急救醫院的新社區與北屯大型防災公園、消防水源群無縫支援。"
  },
  {
    "id": "F5",
    "from": "daan",
    "to": "dajia",
    "role": "海線巡迴醫護",
    "resource": "AED 急救包",
    "color": "#2d92ad",
    "title": "大安海濱→大甲重度急救線",
    "description": "大安區與外埔區濱海聚落仰賴大甲區重度級急救責任醫院（大甲光田與李綜合醫院）守護北台中海線。"
  },
  {
    "id": "F6",
    "from": "waipu",
    "to": "houli",
    "role": "農村防災員",
    "resource": "防災水源調度",
    "color": "#4c9699",
    "title": "外埔↔后里甲安埔聯防帶",
    "description": "銜接外埔與后里消防栓水源網與跨區疏散點，強化大安溪南岸農業區與工業區防救能量。"
  },
  {
    "id": "F7",
    "from": "wuqi",
    "to": "shalu",
    "role": "港區救護隊",
    "resource": "海線重症轉診",
    "color": "#2581a6",
    "title": "台中港梧棲→沙鹿重度醫療線",
    "description": "串聯台中港區梧棲童綜合與沙鹿光田重度急救體系，覆蓋港區、風電與台灣大道西段急救需求。"
  },
  {
    "id": "F8",
    "from": "qingshui",
    "to": "shalu",
    "role": "空品監測員",
    "resource": "PM2.5 感測流",
    "color": "#3b88b8",
    "title": "清水→沙鹿海線空品與救護軸",
    "description": "追蹤海風由清水、梧棲向內陸沙鹿與大雅吹送的 PM2.5 微型感測變化，同步聯動醫療救援。"
  },
  {
    "id": "F9",
    "from": "longjing",
    "to": "xitun",
    "role": "環境監測車",
    "resource": "即時空品數據",
    "color": "#3c94a1",
    "title": "龍井→西屯台灣大道空品醫療廊",
    "description": "橫跨大肚山串聯龍井與西屯兩大重度急救醫學中心（台中榮總、澄清中港），同時監測工業區空品擴散。"
  },
  {
    "id": "F10",
    "from": "dadu",
    "to": "nantun",
    "role": "交通安防員",
    "resource": "事故熱點預警",
    "color": "#4e929e",
    "title": "大肚→南屯工業區通勤安全線",
    "description": "針對精密園區與工業區上下班車流，串聯大肚與南屯進行交通事故預警與 AED 快速響應。"
  },
  {
    "id": "F11",
    "from": "xitun",
    "to": "north",
    "role": "醫學中心聯網",
    "resource": "急診滿載分流",
    "color": "#db6a41",
    "title": "西屯↔北區雙重度醫學中心軸",
    "description": "連結西屯（台中榮總）與北區（中國附醫）兩大重度級醫學中心與高密度防空避難網，構成市區核心防線。"
  },
  {
    "id": "F12",
    "from": "xitun",
    "to": "beitun",
    "role": "交通快反隊",
    "resource": "熱點安全稽查",
    "color": "#d45d48",
    "title": "西屯↔北屯台74事故熱點聯防",
    "description": "臺中市事故件數最高的兩大人口熱區（西屯與北屯），強化夜間照明、號誌與消防快速反應支援。"
  },
  {
    "id": "F13",
    "from": "central",
    "to": "north",
    "role": "舊城守護員",
    "resource": "避難容納調度",
    "color": "#d98634",
    "title": "中區↔北區高密度避難生活圈",
    "description": "舊城核心中區整合周邊西區、東區與北區密集防空避難室與公共 AED，形成步行可達的都會防護網。"
  },
  {
    "id": "F14",
    "from": "east",
    "to": "taiping",
    "role": "消防水務隊",
    "resource": "防災公園聯動",
    "color": "#4f9468",
    "title": "東區↔太平坪林防災公園軸",
    "description": "東區火車站生活圈銜接太平 3 座醫院與坪林大型防災公園，支援東台中高密度住宅避難需求。"
  },
  {
    "id": "F15",
    "from": "south",
    "to": "dali",
    "role": "急診救護隊",
    "resource": "南區轉診資源",
    "color": "#3f84bd",
    "title": "大里→南區中山附醫急救廊道",
    "description": "串聯大里高人口屯區與南區重度級急救責任醫院（中山附醫），並聯動大里區豐富消防栓水源網。"
  },
  {
    "id": "F16",
    "from": "wufeng",
    "to": "dali",
    "role": "屯區防災車",
    "resource": "社區避難物資",
    "color": "#55945c",
    "title": "霧峰↔大里國道3號防災支援線",
    "description": "由霧峰亞大附醫與防災公園銜接大里、南區，提供南台中地震斷層帶周邊的疏散與醫療後援。"
  },
  {
    "id": "F17",
    "from": "wuri",
    "to": "south",
    "role": "高鐵聯防隊",
    "resource": "公共AED巡檢",
    "color": "#5d9964",
    "title": "烏日高鐵→南區醫療通勤廊",
    "description": "串聯烏日高鐵轉運樞紐、林新烏日院區與南區中山附醫，守護南台中軌道交通與通勤安全。"
  },
  {
    "id": "F18",
    "from": "daya",
    "to": "shengang",
    "role": "工業區安檢隊",
    "resource": "消防水源巡檢",
    "color": "#7a8f5c",
    "title": "大雅↔神岡中科清泉崗安全帶",
    "description": "覆蓋中科周邊、清泉崗與神岡工業聚落，整合密集消防栓水源與 10 分鐘即時微型空品感測網。"
  }
];

export const DAY_PRESETS = {
  "dawn": {
    "label": "清晨",
    "zenith": "#6488b8",
    "horizon": "#f7c59f",
    "ground": "#e9c7b0",
    "sunPos": [
      34,
      14,
      18
    ],
    "sunColor": "#ffbe82",
    "sunIntensity": 1.45,
    "hemiSky": "#ffd9b8",
    "hemiGround": "#7e6d68",
    "hemiIntensity": 0.95,
    "waterColor": "#5c9aa8",
    "nightFactor": 0.15
  },
  "day": {
    "label": "白天",
    "zenith": "#7ab9d9",
    "horizon": "#f7efe3",
    "ground": "#e7d9cd",
    "sunPos": [
      22,
      32,
      18
    ],
    "sunColor": "#fff5e4",
    "sunIntensity": 2.15,
    "hemiSky": "#fffaf0",
    "hemiGround": "#8b7b70",
    "hemiIntensity": 1.15,
    "waterColor": "#5db1b6",
    "nightFactor": 0.0
  },
  "dusk": {
    "label": "黃昏",
    "zenith": "#464d7a",
    "horizon": "#ee8b68",
    "ground": "#9d6a64",
    "sunPos": [
      -30,
      12,
      16
    ],
    "sunColor": "#ff8e5c",
    "sunIntensity": 1.55,
    "hemiSky": "#ff9d78",
    "hemiGround": "#51414e",
    "hemiIntensity": 0.85,
    "waterColor": "#48798e",
    "nightFactor": 0.45
  },
  "night": {
    "label": "夜晚",
    "zenith": "#11192e",
    "horizon": "#263455",
    "ground": "#161c2c",
    "sunPos": [
      -16,
      22,
      -18
    ],
    "sunColor": "#9ab6ff",
    "sunIntensity": 0.72,
    "hemiSky": "#435a8a",
    "hemiGround": "#1b2030",
    "hemiIntensity": 0.58,
    "waterColor": "#214559",
    "nightFactor": 1.0
  }
};
