/* AUTO-GENERATED bởi tools/build_bundles.js — KHÔNG sửa tay. Nguồn: data/*.json */
window.TENSURA_DATA_BUNDLE = {
 "generatedAt": "2026-12-01T14:32:48.823Z",
 "tables": {
  "chapters": {
   "_schema": {
    "cutscenes": "Kịch bản hội thoại. speaker = characterId trong characters.json, null = người dẫn truyện",
    "line.side": "left | right — phía hiển thị portrait",
    "onComplete": "Hành động khi kết thúc: setFlags, grantSkills, form, gotoScene + params",
    "locations": "Bản đồ cố định (chỉ còn Mê Cung). Phụ bản dùng ProceduralDungeonGenerator (stages.json), Làng dùng hub.json"
   },
   "version": 1,
   "chapters": {
    "ch1": {
     "title": "Chương 1 — Hang Động Phong Ấn & Làng Goblin",
     "startCutscene": "prologue",
     "cutscenes": {
      "prologue": {
       "title": "Chuyển Sinh Thành Slime",
       "background": "#05060c",
       "lines": [
        {
         "speaker": null,
         "text": "Tokyo. Mikami Satoru, 37 tuổi, nhân viên công ty xây dựng — bị một tên cướp đâm khi che chắn cho đàn em."
        },
        {
         "speaker": null,
         "text": "Máu chảy... lạnh dần... Trong cơn mê, những dòng chữ vô cảm vang lên trong đầu anh."
        },
        {
         "speaker": "great_sage",
         "text": "《Xác nhận. Kháng Đâm Chém, Kháng Đau... đã được tạo. Kỹ năng Độc Nhất \"Đại Hiền Giả\" đã được tạo.》"
        },
        {
         "speaker": "great_sage",
         "text": "《Kỹ năng Độc Nhất \"Bạo Thực Giả\" đã được tạo. Hoàn tất chuyển sinh.》"
        },
        {
         "speaker": null,
         "text": "Khi tỉnh lại, anh không còn mắt, tai hay tay chân... chỉ là một khối nhầy mềm mại giữa hang tối."
        },
        {
         "speaker": "rimuru",
         "text": "Khoan... mình... thành SLIME rồi á?!",
         "side": "left"
        }
       ],
       "onComplete": {
        "setFlags": {
         "prologueDone": true
        },
        "grantSkills": [
         "predator",
         "great_sage"
        ],
        "gotoScene": "DUNGEON_RUN",
        "params": {
         "stageId": "1-0"
        }
       }
      },
      "meet_veldora": {
       "title": "Bạo Phong Long Trong Kết Giới Vô Hạn",
       "background": "#0b1020",
       "lines": [
        {
         "speaker": "veldora",
         "text": "NGHE THẤY TA KHÔNG, NHÓC NHỎ?",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Ơ... một con rồng khổng lồ? Ngài... bị nhốt trong kết giới à?",
         "side": "left"
        },
        {
         "speaker": "veldora",
         "text": "Ta là Bạo Phong Long Veldora, một trong bốn Long Chủng! Anh hùng phong ấn ta vào \"Kết Giới Vô Hạn\" đã 300 năm rồi.",
         "side": "right"
        },
        {
         "speaker": "veldora",
         "text": "300 năm không ai trò chuyện... Kuhahaha! Ngươi là kẻ đầu tiên không bỏ chạy đấy.",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Vậy... làm bạn với tôi nhé? Kết bạn thì phải có cái tên chung — ta chọn họ \"Tempest\"!",
         "side": "left"
        },
        {
         "speaker": "veldora",
         "text": "Tempest... Bão Tố! Tên hay lắm! Đổi lại, ta ban cho ngươi cái tên: RIMURU. Từ nay ngươi là Rimuru Tempest!",
         "side": "right"
        },
        {
         "speaker": "great_sage",
         "text": "《Đề xuất: Thôn Phệ Veldora cùng kết giới vào \"Dạ Dày\" của Bạo Thực Giả, phân tích từ bên trong để giải phong ấn.》"
        },
        {
         "speaker": "veldora",
         "text": "Ngươi định nuốt ta? Kuhahaha! Thú vị! Ta tin ngươi, Rimuru — hãy giải phóng ta khỏi đây!",
         "side": "right"
        },
        {
         "speaker": "great_sage",
         "text": "《Đề xuất: lại gần Kết Giới Vô Hạn và dùng Bạo Thực Giả (nút Thôn Phệ) để đưa Veldora vào Dạ Dày.》"
        }
       ],
       "onComplete": {
        "setFlags": {
         "veldoraMet": true,
         "namedRimuru": true
        },
        "gotoScene": "DUNGEON_RUN",
        "params": {
         "resume": true
        }
       }
      },
      "village_arrival": {
       "title": "Ra Khỏi Hang — Gặp Rigurd",
       "background": "#0d1a10",
       "lines": [
        {
         "speaker": null,
         "text": "Ánh nắng đầu tiên sau bao ngày trong hang. Rừng Jura rộng mênh mông trước mắt."
        },
        {
         "speaker": "rigurd",
         "text": "Hỡi cường giả... ngài là ai? Luồng ma lực này... không phải Slime bình thường!",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Ta là Rimuru, một Slime... hơi đặc biệt. Các ngươi là Goblin à?",
         "side": "left"
        },
        {
         "speaker": "rigurd",
         "text": "Lão là trưởng làng Goblin. Bầy Sói Nha Lang sắp tấn công, thần hộ vệ của làng đã bỏ đi. Xin ngài cứu lấy chúng tôi!",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Được thôi. Dẫn ta về làng — và chuẩn bị hàng rào đi!",
         "side": "left"
        }
       ],
       "onComplete": {
        "setFlags": {
         "arrivedGoblinVillage": true
        },
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      },
      "naming_day": {
       "title": "Ngày Đặt Tên",
       "background": "#101a0c",
       "lines": [
        {
         "speaker": null,
         "text": "Thủ Lĩnh Nha Lang ngã xuống. Đứa con của nó cúi đầu trước Rimuru — cả bầy sói xin quy phục."
        },
        {
         "speaker": "rimuru",
         "text": "Từ nay chúng ta là đồng đội. Để dễ gọi, ta sẽ đặt tên cho mọi người!",
         "side": "left"
        },
        {
         "speaker": "great_sage",
         "text": "《Cảnh báo: Đặt Tên tiêu hao lượng lớn Ma Tố. Kẻ được đặt tên sẽ tiến hoá.》"
        },
        {
         "speaker": "rigurd",
         "text": "Được Rimuru-sama ban tên... thật là vinh dự vô ngần!",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Hãy đến Khu Đồng Hành ở Làng để Đặt Tên cho Sói Nha Lang (Ranga) và Gobta — chi phí bằng Ma Tố."
        }
       ],
       "onComplete": {
        "setFlags": {
         "namingDayIntro": true
        },
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      }
     }
    },
    "ch2": {
     "title": "Chương 2 — Vương Quốc Người Lùn & Ngọn Lửa Định Mệnh",
     "cutscenes": {
      "dwargon_recruit": {
       "title": "Những Người Thợ Rèn Dwargon",
       "background": "#14100a",
       "lines": [
        {
         "speaker": "kaijin",
         "text": "Slime nhỏ, ngươi dọn sạch hầm mỏ thật à? Lũ Dơi Ma Tố làm bọn ta mất cả tháng!",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Garm, Mildo và Dold — ba anh em thợ thủ công — ồ lên thán phục."
        },
        {
         "speaker": "vesta",
         "text": "...Ta từng hãm hại Kaijin vì ganh ghét. Bệ hạ Gazel đã cho ta cơ hội chuộc lỗi. Cho ta theo các người.",
         "side": "right"
        },
        {
         "speaker": "gazel",
         "text": "Kaijin. Hãy đi cùng gã Slime đó. Ta sẽ dõi theo ngươi... và cả Tempest.",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Tuyệt! Về làng ta sẽ dựng Xưởng Rèn và Phòng Pha Chế cho mọi người.",
         "side": "left"
        },
        {
         "speaker": null,
         "text": "Kaijin, ba anh em Người Lùn và Vesta gia nhập Làng Tempest. Đã mở Xưởng Rèn & Phòng Pha Chế!"
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      },
      "shizue_meet": {
       "title": "Người Phụ Nữ Đeo Mặt Nạ",
       "background": "#1a0c06",
       "lines": [
        {
         "speaker": "eren",
         "text": "Hú hồn... Cảm ơn cậu, Slime-san! Bầy kiến đó đáng sợ quá!",
         "side": "right"
        },
        {
         "speaker": "shizue",
         "text": "Cậu tên Rimuru à? Cậu... cũng đến từ Nhật Bản, phải không?",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Sao chị biết?! ...Chị cũng là người chuyển sinh à?",
         "side": "left"
        },
        {
         "speaker": "shizue",
         "text": "Tôi bị triệu hồi đến đây từ hồi chiến tranh... Bên trong tôi là Ifrit. Thời gian của tôi không còn nhiều nữa.",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Ngọn lửa trong Shizue bỗng bùng lên dữ dội. Chiếc Mặt Nạ Kháng Ma nứt vỡ..."
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      },
      "shizu_wish": {
       "title": "Tâm Nguyện Của Shizu",
       "background": "#120a10",
       "lines": [
        {
         "speaker": null,
         "text": "Ifrit tan biến. Shizue nằm yếu ớt, ngọn lửa trong người đã lụi tàn."
        },
        {
         "speaker": "shizue",
         "text": "Rimuru... cảm ơn cậu. Tôi có một tâm nguyện... Hãy nuốt tôi vào trong cậu, để tôi không phải nằm lại thế giới này.",
         "side": "right"
        },
        {
         "speaker": "shizue",
         "text": "Và nếu được... hãy giúp những đứa trẻ tôi chưa thể cứu. Mang theo chiếc mặt nạ này nhé.",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Ta hứa. Chị hãy yên nghỉ, Shizu-san.",
         "side": "left"
        },
        {
         "speaker": "great_sage",
         "text": "《Thôn Phệ hoàn tất. Đã có được hình dạng của Shizue Izawa. Mở khoá: Nhân Dạng. Kế thừa: Mặt Nạ Kháng Ma, Hắc Viêm.》"
        },
        {
         "speaker": null,
         "text": "Rimuru mang hình dạng người lần đầu tiên — mái tóc xanh bạc, đôi mắt vàng, và chiếc mặt nạ của Shizu."
        }
       ],
       "onComplete": {
        "setFlags": {
         "shizuWishSeen": true
        },
        "form": "human",
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      }
     }
    },
    "ch3": {
     "title": "Chương 3 — Loạn Lạc Đại Ngàn",
     "cutscenes": {
      "ogre_clash": {
       "title": "Sáu Đại Quỷ",
       "background": "#1a0a0a",
       "lines": [
        {
         "speaker": "benimaru",
         "text": "...Ta thua rồi. Ngươi không phải đồng bọn của lũ đã thiêu làng ta.",
         "side": "right"
        },
        {
         "speaker": "shuna",
         "text": "Anh trai, người này có Ma Tố trong lành... Ngài ấy không có ác ý.",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Làng các ngươi bị Orc tàn phá phải không? Về Tempest với ta đi. Ta sẽ đặt tên cho các ngươi.",
         "side": "left"
        },
        {
         "speaker": "hakurou",
         "text": "Một Slime ban tên cho Ogre... Hohoho, thú vị thật.",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Hãy tới Khu Đồng Hành để Đặt Tên cho 6 Đại Quỷ: Benimaru, Shuna, Souei, Shion, Hakurou, Kurobe."
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      },
      "swamp_alliance": {
       "title": "Liên Minh Đầm Lầy",
       "background": "#0a1a14",
       "lines": [
        {
         "speaker": "gabiru",
         "text": "Hahaha! Lũ Orc chạy rồi! Tất cả là nhờ sức mạnh của ta, Gabiru!",
         "side": "right"
        },
        {
         "speaker": "treyni",
         "text": "Rimuru-sama, Thụ Yêu Tinh xin nhờ ngài: hãy hạ Orc Disaster đang dẫn đầu đội quân này.",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Được. Liên minh Tempest — Thằn Lằn — Thụ Yêu Tinh, tiến lên!",
         "side": "left"
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      },
      "geld_end": {
       "title": "Bạo Thực Của Geld",
       "background": "#1a0e06",
       "lines": [
        {
         "speaker": null,
         "text": "Orc Disaster Geld ngã xuống, vẫn còn đói khát."
        },
        {
         "speaker": "rimuru",
         "text": "Ta sẽ gánh lấy tội lỗi của ngươi và của tất cả đồng bào ngươi. Hãy yên nghỉ.",
         "side": "left"
        },
        {
         "speaker": "great_sage",
         "text": "《Thôn Phệ hoàn tất. Bạo Thực Giả hợp nhất với \"Bạo Thực\" — tiến hoá thành công.》"
        },
        {
         "speaker": "rimuru",
         "text": "Các Orc còn sống... từ nay là người của Tempest. Người dẫn dắt các ngươi sẽ mang tên Geld.",
         "side": "left"
        },
        {
         "speaker": null,
         "text": "Hãy tới Khu Đồng Hành để Đặt Tên cho Geld (Thủ Hộ Orc)."
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      }
     }
    },
    "ch4": {
     "title": "Chương 4 — Milim & Charybdis",
     "cutscenes": {
      "milim_honey": {
       "title": "Mật Ong Cho Ma Vương",
       "background": "#1a0a14",
       "lines": [
        {
         "speaker": "milim",
         "text": "Hộc... ngươi đỡ được hết! Thú vị! Ngươi mạnh thật đấy, Rimuru!",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "(Phải dùng chiêu cuối thôi...) Này Milim, ăn thử cái này đi — mật ong đấy.",
         "side": "left"
        },
        {
         "speaker": "milim",
         "text": "NGỌT QUÁÁÁ! ...Được rồi! Từ hôm nay ta với ngươi là BẠN THÂN! Cấm nuốt lời đấy!",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Milim Nava trở thành bạn thân của Rimuru. (Khế ước Liên Minh Milim đã mở điều kiện.)"
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      },
      "charybdis_end": {
       "title": "Bão Tố Tan",
       "background": "#0a1420",
       "lines": [
        {
         "speaker": "milim",
         "text": "Hừ, con cá to này dám đến gần bạn thân của ta?! DRAGO NOVA!",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Phần thân còn lại của Charybdis tan thành bọt biển. Foobio — kẻ bị chiếm xác — được cứu sống."
        },
        {
         "speaker": "vesta",
         "text": "Trong lúc đó, ta đã hoàn thiện Full Potion! Phòng Pha Chế đã có công thức mới.",
         "side": "right"
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      }
     }
    },
    "ch5": {
     "title": "Chương 5 — Falmuth & Ma Vương Thức Tỉnh",
     "cutscenes": {
      "hinata_escape": {
       "title": "Thoát Khỏi Thánh Kỵ Sĩ",
       "background": "#101018",
       "lines": [
        {
         "speaker": null,
         "text": "Phân thân của Rimuru tan biến dưới Disintegration. Bản thể đã kịp thoát qua cổng."
        },
        {
         "speaker": "rimuru",
         "text": "Suýt chết... Nhưng có chuyện gì đó ở Tempest. Phải về ngay!",
         "side": "left"
        },
        {
         "speaker": null,
         "text": "Khi về tới nơi, Tempest đã bị quân Falmuth tấn công. Shion, Gobta... đã ngã xuống."
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      },
      "harvest_festival": {
       "title": "Lễ Thu Hoạch — Chân Ma Vương",
       "background": "#140810",
       "lines": [
        {
         "speaker": "great_sage",
         "text": "《Điều kiện tiến hoá đã thoả mãn. Bắt đầu \"Lễ Thu Hoạch\".》"
        },
        {
         "speaker": null,
         "text": "Mười ngàn linh hồn quân Falmuth hội tụ. Rimuru tiến hoá thành Chân Ma Vương — Slime Ma Tố."
        },
        {
         "speaker": "great_sage",
         "text": "《Đại Hiền Giả tiến hoá thành Kỹ năng Tối Thượng \"Raphael — Trí Tuệ Chi Vương\". Bạo Thực tiến hoá thành \"Beelzebuth\".》"
        },
        {
         "speaker": "rimuru",
         "text": "Raphael... phân tích Kết Giới Vô Hạn. Đã đến lúc thả Veldora ra rồi.",
         "side": "left"
        },
        {
         "speaker": "veldora",
         "text": "KUHAHAHA! TA ĐÃ TRỞ LẠI! Cảm ơn nhé, Rimuru!",
         "side": "right"
        },
        {
         "speaker": "diablo",
         "text": "Kufufufu... Một Ma Vương mới ra đời. Xin cho thần phục vụ ngài — thần, Diablo.",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Mở khoá: Nhánh Thức Tỉnh \"Chân Ma Vương\" · đồng hành Diablo & Veldora."
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      }
     }
    },
    "ch6": {
     "title": "Chương 6 — Dạ Tiệc Walpurgis",
     "cutscenes": {
      "walpurgis_end": {
       "title": "Bát Tinh Ma Vương",
       "background": "#140a18",
       "lines": [
        {
         "speaker": "clayman",
         "text": "Không thể nào... Ta... là Ma Vương... cơ mà...",
         "side": "right"
        },
        {
         "speaker": "milim",
         "text": "Hồi nãy ta chỉ giả vờ bị điều khiển thôi! Wahaha, bạn thân thắng rồi!",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Tám Ma Vương còn lại thành lập \"Bát Tinh Ma Vương\" (Octagram). Rimuru Tempest chính thức gia nhập."
        },
        {
         "speaker": "ramiris",
         "text": "Rimuru! Cho ta mở Mê Cung ở Tempest nhé? Đảm bảo vui lắm luôn!",
         "side": "right"
        },
        {
         "speaker": null,
         "text": "Danh hiệu: Bát Tinh Ma Vương · Cổng Mê Cung Ramiris (Endgame) đã mở ở Làng."
        }
       ],
       "onComplete": {
        "gotoScene": "VILLAGE_HUB",
        "params": {}
       }
      }
     }
    }
   },
   "locations": {
    "labyrinth": {
     "name": "Mê Cung Ramiris (Endgame)",
     "scene": "LABYRINTH_ENDGAME",
     "theme": "labyrinth",
     "size": [
      30,
      20
     ],
     "playerSpawn": [
      15,
      15
     ],
     "spawns": [
      {
       "monster": "labyrinth_guardian",
       "at": [
        15,
        9
       ]
      }
     ],
     "story": [],
     "exit": {
      "at": [
       15,
       18
      ],
      "gotoScene": "VILLAGE_HUB"
     }
    }
   },
   "dialogue": {
    "_note": "Lời chào ngắn khi bấm [E] với NPC trong làng. [HOOK BƯỚC 2+] thay bằng cây hội thoại / shop / khế ước",
    "rigurd": [
     "Rimuru-sama! Làng ta hôm nay vẫn bình yên.",
     "Khi Làng Tempest lên cấp, ta sẽ xây thêm công trình mới."
    ],
    "gobta": [
     "Hehe, Rimuru-sama, đi săn không ạ?",
     "Tôi đã luyện tập cưỡi sói rồi đó!"
    ],
    "ranga": [
     "Chủ nhân! Ranga luôn sẵn sàng!"
    ],
    "kaijin": [
     "Mang Mảnh Hồn Boss tới, ta rèn cho ngươi đồ bộ ra trò."
    ],
    "goblin_villager_1": [
     "Chào Ngài Slime!"
    ],
    "goblin_villager_2": [
     "Hôm nay trời đẹp quá."
    ],
    "goblin_villager_3": [
     "Làng mình đang lớn dần đó."
    ],
    "goblin_villager_4": [
     "Tôi đang đi tuần tra!"
    ],
    "kurobe": [
     "Bước 2 mới dựng xưởng thôi, mang Ma Thạch tới là ta rèn được!"
    ],
    "vesta": [
     "Full Potion... chỉ cần thêm Cỏ Hipokute là hoàn thiện!"
    ],
    "garm": [
     "Giáp này dày gấp đôi đồ Dwargon đấy!"
    ],
    "mildo": [
     "...(gật đầu, chỉ vào bản vẽ nhà mới)"
    ],
    "dold": [
     "Đá quý trong hầm mỏ hợp làm nhẫn lắm!"
    ]
   }
  },
  "characters": {
   "_schema": {
    "named": "true = nhân vật đã được ĐẶT TÊN → được phép hiện Anime Standing Portrait trong hộp thoại & bảng nhân vật",
    "portrait": "Đường dẫn Animated WebP / GIF nền trong suốt (có nhịp thở). File chưa có → tự hiện portrait Greybox",
    "modelId": "ID sprite trong AssetRegistry (32×32 front/back)",
    "nameFlag": "Tùy chọn: storyFlag cần bật thì mới coi là đã đặt tên (vd Ranga trước khi đặt tên chỉ là Sói Nha Lang)",
    "portraitId": "ID trong pack portrait (assets/packs/portraits_lite/master_manifest.json). Ưu tiên hơn 'portrait'. WebP có sẵn nhịp thở → game không chồng thêm CSS breathe",
    "companion": "Chỉ số AI đồng hành (Bước 4): atk, range melee|ranged, cd (giây/đòn), speed, passive (cộng vào chỉ số Rimuru khi ở trong đội), unison (Hợp Kích khi dẫn đầu đội)",
    "unnamedModelId": "Model trước khi Đặt Tên (đặt tên → đổi sang modelId / namedModelId)",
    "assets_ch3_4": "Bước 8.2: model từ assets/packs/chapter3_4_characters — *_ogre = trước Đặt Tên; geld_unnamed → geld_armored; gabiru_unnamed_green → gabiru_named_purple",
    "namedModelId": "model sau khi Đặt Tên / khi làm đồng hành (Veldora: dạng người \"veldora\")"
   },
   "version": 1,
   "entries": {
    "rimuru": {
     "name": "Rimuru Tempest",
     "title": "Slime Chuyển Sinh",
     "named": true,
     "modelId": "rimuru_slime",
     "humanModelId": "rimuru_human",
     "portrait": "assets/portraits/rimuru.webp",
     "color": "#5fb8e8",
     "portraitId": "rimuru_tempest"
    },
    "veldora": {
     "name": "Veldora Tempest",
     "title": "Bạo Phong Long",
     "named": true,
     "modelId": "veldora_dragon",
     "humanModelId": "veldora",
     "portrait": "assets/portraits/veldora.webp",
     "color": "#d9b13b",
     "portraitId": "veldora_tempest",
     "companion": {
      "icon": "🐉",
      "atk": 40,
      "range": "melee",
      "cd": 1.1,
      "speed": 90,
      "passive": {
       "hpMax": 100,
       "atk": 8
      },
      "passiveLabel": "Veldora: +100 HP, +8 ATK",
      "unison": {
       "name": "Bạo Phong Long Hống",
       "color": "#d9b13b",
       "lightning": true
      }
     },
     "namedModelId": "veldora"
    },
    "shizue": {
     "name": "Shizue Izawa",
     "title": "Anh Hùng Bộc Viêm",
     "named": true,
     "modelId": "shizue",
     "portrait": "assets/portraits/shizue.webp",
     "color": "#c85a4a",
     "portraitId": "shizue_izawa"
    },
    "great_sage": {
     "name": "Đại Hiền Giả",
     "title": "Kỹ Năng Độc Nhất",
     "named": false,
     "modelId": null,
     "portrait": null,
     "color": "#8fd3ff",
     "icon": "📘"
    },
    "ranga": {
     "name": "Ranga",
     "title": "Tinh Lang Tempest",
     "named": true,
     "nameFlag": "contract_ranga",
     "modelId": "ranga",
     "portrait": "assets/portraits/ranga.webp",
     "color": "#30344a",
     "portraitId": "ranga",
     "companion": {
      "icon": "🐺",
      "atk": 12,
      "range": "melee",
      "cd": 0.9,
      "speed": 96,
      "passive": {
       "spd": 0.1,
       "crit": 0.05
      },
      "passiveLabel": "Ranga: +10% tốc chạy, +5% chí mạng",
      "unison": {
       "name": "Hắc Lôi Bão Tố",
       "color": "#a080ff",
       "lightning": true
      }
     },
     "unnamedModelId": "direwolf",
     "unnamedName": "Sói Nha Lang (chưa đặt tên)"
    },
    "rigurd": {
     "name": "Rigurd",
     "title": "Trưởng Làng Goblin",
     "named": true,
     "nameFlag": "contract_rigurd",
     "modelId": "rigurd_elder_goblin",
     "namedModelId": "rigurd_hobgoblin",
     "portrait": "assets/portraits/rigurd.webp",
     "color": "#6f8f4a",
     "portraitId": "rigurd"
    },
    "gobta": {
     "name": "Gobta",
     "title": "Kỵ Sĩ Goblin",
     "named": true,
     "nameFlag": "contract_gobta",
     "modelId": "gobta",
     "portrait": "assets/portraits/gobta.webp",
     "color": "#7aa45a",
     "portraitId": "gobta",
     "companion": {
      "icon": "🪓",
      "atk": 7,
      "range": "melee",
      "cd": 0.8,
      "speed": 84,
      "passive": {
       "def": 2,
       "hpMax": 15
      },
      "passiveLabel": "Gobta: +2 DEF, +15 HP",
      "unison": {
       "name": "Lang Kỵ Xung Phong",
       "color": "#ffd86b"
      }
     },
     "unnamedModelId": "hair_01_spiky_brown"
    },
    "benimaru": {
     "name": "Benimaru",
     "title": "Hầu Tướng Quân",
     "named": true,
     "nameFlag": "contract_benimaru",
     "modelId": "benimaru",
     "portrait": "assets/portraits/benimaru.webp",
     "color": "#c8423a",
     "companion": {
      "icon": "🔥",
      "atk": 16,
      "range": "ranged",
      "cd": 1.3,
      "speed": 86,
      "projectile": "vfx_black_flame",
      "passive": {
       "atk": 5
      },
      "passiveLabel": "Benimaru: +5 ATK",
      "unison": {
       "name": "Hắc Viêm Ngục",
       "color": "#c070ff"
      }
     },
     "unnamedModelId": "benimaru_ogre",
     "unnamedName": "Đại Quỷ (chưa đặt tên)",
     "portraitId": "benimaru"
    },
    "shuna": {
     "name": "Shuna",
     "title": "Vu Nữ",
     "named": true,
     "nameFlag": "contract_shuna",
     "modelId": "shuna",
     "portrait": "assets/portraits/shuna.webp",
     "color": "#e7a2c4",
     "companion": {
      "icon": "🌸",
      "atk": 8,
      "range": "ranged",
      "cd": 1.4,
      "speed": 80,
      "passive": {
       "mpMax": 20,
       "mpRegen": 1
      },
      "passiveLabel": "Shuna: +20 MP, +1 hồi MP/giây",
      "unison": {
       "name": "Thánh Quang Thanh Tẩy",
       "color": "#ffc8e8"
      }
     },
     "unnamedModelId": "shuna_ogre",
     "unnamedName": "Đại Quỷ (chưa đặt tên)",
     "portraitId": "shuna"
    },
    "shion": {
     "name": "Shion",
     "title": "Thư Ký Kiêm Cận Vệ",
     "named": true,
     "nameFlag": "contract_shion",
     "modelId": "shion",
     "portrait": "assets/portraits/shion.webp",
     "color": "#7a4fb0",
     "companion": {
      "icon": "⚔",
      "atk": 18,
      "range": "melee",
      "cd": 1.2,
      "speed": 80,
      "passive": {
       "hpMax": 30
      },
      "passiveLabel": "Shion: +30 HP",
      "unison": {
       "name": "Cương Lực Trảm",
       "color": "#b080ff"
      }
     },
     "unnamedModelId": "shion_ogre",
     "unnamedName": "Đại Quỷ (chưa đặt tên)",
     "portraitId": "shion"
    },
    "souei": {
     "name": "Souei",
     "title": "Ẩn Mật",
     "named": true,
     "nameFlag": "contract_souei",
     "modelId": "souei",
     "portrait": "assets/portraits/souei.webp",
     "color": "#3b4a7a",
     "companion": {
      "icon": "🗡",
      "atk": 13,
      "range": "melee",
      "cd": 0.7,
      "speed": 100,
      "passive": {
       "crit": 0.08
      },
      "passiveLabel": "Souei: +8% chí mạng",
      "unison": {
       "name": "Ảnh Phân Thân Trảm",
       "color": "#6a7aff"
      }
     },
     "unnamedModelId": "souei_ogre",
     "unnamedName": "Đại Quỷ (chưa đặt tên)",
     "portraitId": "souei"
    },
    "hakurou": {
     "name": "Hakurou",
     "title": "Kiếm Sư",
     "named": true,
     "nameFlag": "contract_hakurou",
     "modelId": "hakurou",
     "portrait": "assets/portraits/hakurou.webp",
     "color": "#bfc4c8",
     "companion": {
      "icon": "🎋",
      "atk": 15,
      "range": "melee",
      "cd": 0.9,
      "speed": 90,
      "passive": {
       "crit": 0.05,
       "atk": 2
      },
      "passiveLabel": "Hakurou: +5% chí mạng, +2 ATK",
      "unison": {
       "name": "Kiếm Vũ Trúc Diệp",
       "color": "#c8f0c8"
      }
     },
     "unnamedModelId": "hakurou_ogre",
     "unnamedName": "Đại Quỷ (chưa đặt tên)",
     "portraitId": "hakurou"
    },
    "kurobe": {
     "name": "Kurobe",
     "title": "Thợ Rèn",
     "named": true,
     "nameFlag": "contract_kurobe",
     "modelId": "kurobe",
     "portrait": "assets/portraits/kurobe.webp",
     "color": "#5a4636",
     "unnamedModelId": "kurobe_ogre",
     "unnamedName": "Đại Quỷ (chưa đặt tên)"
    },
    "kaijin": {
     "name": "Kaijin",
     "title": "Thợ Rèn Người Lùn",
     "named": true,
     "modelId": "kaijin",
     "portrait": "assets/portraits/kaijin.webp",
     "color": "#9a6a3a"
    },
    "milim": {
     "name": "Milim Nava",
     "title": "Ma Vương Hủy Diệt",
     "named": true,
     "modelId": "milim",
     "portrait": "assets/portraits/milim.webp",
     "color": "#f07aa8",
     "companion": {
      "icon": "🌸",
      "atk": 38,
      "range": "melee",
      "cd": 0.7,
      "speed": 104,
      "passive": {
       "atk": 12
      },
      "passiveLabel": "Milim: +12 ATK",
      "unison": {
       "name": "Drago Nova",
       "color": "#f07aa8"
      }
     },
     "portraitId": "milim_nava"
    },
    "diablo": {
     "name": "Diablo",
     "title": "Ác Ma Nguyên Thủy",
     "named": true,
     "nameFlag": "contract_diablo",
     "modelId": "diablo",
     "portrait": "assets/portraits/diablo.webp",
     "color": "#2a2030",
     "companion": {
      "icon": "😈",
      "atk": 34,
      "range": "ranged",
      "cd": 1,
      "speed": 96,
      "projectile": "vfx_black_flame",
      "passive": {
       "atk": 10,
       "crit": 0.08
      },
      "passiveLabel": "Diablo: +10 ATK, +8% chí mạng",
      "unison": {
       "name": "Thánh Ma Diệt Tuyệt",
       "color": "#a01a3a"
      }
     }
    },
    "gazel": {
     "name": "Gazel Dwargo",
     "title": "Vua Người Lùn",
     "named": true,
     "modelId": "gazel_dwargo",
     "portrait": "assets/portraits/gazel.webp",
     "color": "#8a6a2a"
    },
    "vesta": {
     "name": "Vesta",
     "title": "Bộ Trưởng",
     "named": true,
     "modelId": "vesta",
     "portrait": "assets/portraits/vesta.webp",
     "color": "#6a6a8a"
    },
    "goblin_villager_1": {
     "name": "Goblin Dân Làng",
     "named": false,
     "modelId": "hair_01_spiky_brown",
     "portrait": null,
     "color": "#6f8f4a"
    },
    "goblin_villager_2": {
     "name": "Goblin Dân Làng",
     "named": false,
     "modelId": "hair_02_bob_black",
     "portrait": null,
     "color": "#6f8f4a"
    },
    "goblin_villager_3": {
     "name": "Goblin Dân Làng",
     "named": false,
     "modelId": "hair_03_topknot_grey",
     "portrait": null,
     "color": "#6f8f4a"
    },
    "goblin_villager_4": {
     "name": "Goblin Dân Làng",
     "named": false,
     "modelId": "hair_04_headband_red",
     "portrait": null,
     "color": "#6f8f4a"
    },
    "kabal": {
     "name": "Kabal",
     "title": "Mạo hiểm giả",
     "named": false,
     "modelId": null,
     "portrait": null,
     "color": "#8a6a4a"
    },
    "eren": {
     "name": "Elen",
     "title": "Mạo hiểm giả",
     "named": false,
     "modelId": null,
     "portrait": null,
     "color": "#6aa04a"
    },
    "gido": {
     "name": "Gido",
     "title": "Mạo hiểm giả",
     "named": false,
     "modelId": null,
     "portrait": null,
     "color": "#5a6a8a"
    },
    "garm": {
     "name": "Garm",
     "title": "Thợ Giáp",
     "named": true,
     "modelId": "garm",
     "portrait": null,
     "color": "#8a6a3a"
    },
    "mildo": {
     "name": "Mildo",
     "title": "Kiến Trúc Sư",
     "named": true,
     "modelId": "mildo",
     "portrait": null,
     "color": "#8a6a3a"
    },
    "dold": {
     "name": "Dold",
     "title": "Thợ Kim Hoàn",
     "named": true,
     "modelId": "dold",
     "portrait": null,
     "color": "#8a6a3a"
    },
    "gabiru": {
     "name": "Gabiru",
     "title": "Chiến Binh Thằn Lằn",
     "named": true,
     "modelId": "gabiru_named_purple",
     "portrait": null,
     "color": "#4a8a6a",
     "unnamedModelId": "gabiru_unnamed_green",
     "nameFlag": "gabiruEvolved",
     "unnamedName": "Gabiru",
     "_note": "Chưa tiến hoá: Lizardman xanh · sau Liên Minh (hạ Geld, cờ gabiruEvolved) → Dragonewt tím"
    },
    "treyni": {
     "name": "Treyni",
     "title": "Thụ Yêu Tinh Rừng Jura",
     "named": false,
     "modelId": "treyni",
     "portrait": null,
     "color": "#7ac87a"
    },
    "geld": {
     "name": "Geld",
     "title": "Thủ Hộ Orc",
     "named": true,
     "modelId": "geld_armored",
     "portrait": null,
     "color": "#8a6a3a",
     "nameFlag": "contract_geld",
     "companion": {
      "icon": "🛡",
      "atk": 20,
      "range": "melee",
      "cd": 1.3,
      "speed": 74,
      "passive": {
       "def": 6,
       "hpMax": 60
      },
      "passiveLabel": "Geld: +6 DEF, +60 HP",
      "unison": {
       "name": "Thiết Bích Bạo Thực",
       "color": "#c8a060"
      }
     },
     "unnamedModelId": "geld_unnamed",
     "unnamedName": "Orc (chưa đặt tên)"
    },
    "hinata": {
     "name": "Hinata Sakaguchi",
     "title": "Thánh Kỵ Sĩ Trưởng",
     "named": false,
     "modelId": "hinata",
     "portrait": null,
     "color": "#d8d8f0",
     "portraitId": "hinata_sakaguchi"
    },
    "razen": {
     "name": "Razen",
     "title": "Đại Pháp Sư Falmuth",
     "named": false,
     "modelId": "razen",
     "portrait": null,
     "color": "#5a4a9a"
    },
    "clayman": {
     "name": "Clayman",
     "title": "Ma Vương Rối",
     "named": false,
     "modelId": "clayman_normal",
     "portrait": null,
     "color": "#a04a8a"
    },
    "ramiris": {
     "name": "Ramiris",
     "title": "Ma Vương Tiểu Tiên",
     "named": false,
     "modelId": "ramiris",
     "portrait": null,
     "color": "#9ae0ff"
    },
    "zegion": {
     "name": "Zegion",
     "title": "Ma Trùng Chân Vương",
     "named": false,
     "modelId": "zegion",
     "portrait": null,
     "color": "#2a6a5a"
    },
    "apito": {
     "name": "Apito",
     "title": "Nữ Hoàng Ong",
     "named": false,
     "modelId": "apito",
     "portrait": null,
     "color": "#f0c030"
    },
    "adalman": {
     "name": "Adalman",
     "title": "Tử Linh Thánh Giả",
     "named": false,
     "modelId": null,
     "portrait": null,
     "color": "#7a6aa8"
    },
    "kumara": {
     "name": "Kumara",
     "title": "Cửu Vĩ Hồ",
     "named": false,
     "modelId": null,
     "portrait": null,
     "color": "#ffb04a"
    },
    "beretta": {
     "name": "Beretta",
     "title": "Ma Khôi",
     "named": false,
     "modelId": null,
     "portrait": null,
     "color": "#a0a0b0"
    },
    "guy_crimson": {
     "name": "Guy Crimson",
     "title": "Ma Vương Hắc Ám",
     "named": false,
     "modelId": "guy_crimson",
     "portrait": null,
     "color": "#c8203a"
    },
    "luminous": {
     "name": "Luminous Valentine",
     "title": "Ma Vương Ma Cà Rồng",
     "named": false,
     "modelId": "luminous",
     "portrait": null,
     "color": "#e8e0ff"
    },
    "leon": {
     "name": "Leon Cromwell",
     "title": "Ma Vương Bạch Kim",
     "named": false,
     "modelId": "leon",
     "portrait": null,
     "color": "#f0e0a0"
    },
    "dagruel": {
     "name": "Dagruel",
     "title": "Ma Vương Cự Nhân",
     "named": false,
     "modelId": "dagruel",
     "portrait": null,
     "color": "#8a5a2a"
    },
    "dino": {
     "name": "Dino",
     "title": "Ma Vương Đọa Thiên Sứ",
     "named": false,
     "modelId": "dino",
     "portrait": null,
     "color": "#7a8ab0"
    },
    "phobio": {
     "name": "Phobio",
     "title": "Thú Nhân Báo — kẻ bị Charybdis chiếm xác",
     "named": false,
     "modelId": "phobio",
     "portrait": null,
     "color": "#c8a040"
    },
    "tear": {
     "name": "Tear",
     "title": "Hội Hề Hoan Lạc (Moderate Harlequin Alliance)",
     "named": false,
     "modelId": "tear",
     "portrait": null,
     "color": "#7ab0ff"
    },
    "footman": {
     "name": "Footman",
     "title": "Hội Hề Hoan Lạc (Moderate Harlequin Alliance)",
     "named": false,
     "modelId": "footman",
     "portrait": null,
     "color": "#ff7a5a"
    }
   }
  },
  "classes": {
   "_schema": {
    "bases": "3 Định Hướng Gốc — chọn sau ải 1-0 (Đại Hiền Giả đề xuất). stats: cộng thẳng vào chỉ số; mods: hệ số cơ chế (js/systems/Prestige.js). icon = tên icon vector T.HudIcons; weapons = loại vũ khí Rimuru được mặc (Bước 13)",
    "tracks": "Nhánh thứ 2 chọn ở Lv 10: 3 nhánh cơ bản + Bão Tố / Triệu Hồi / Ẩn Thân / Ma Vương (khoá tới Chương 5)",
    "awakenings": "6 Nhánh Tiến Hoá Hợp Thành = cặp (định hướng gốc, nhánh thứ 2) — theo Kỹ Năng Độc Nhất & Danh Hiệu trong nguyên tác. signature = kỹ năng đặc trưng tự gắn vào thanh kỹ năng",
    "mods": "meleeMult · skillMult · cdMult · executeRatio · devourHeal · lifesteal · mpRegen · igniteChance · companionAtkMult · dashCrit"
   },
   "version": 1,
   "unlockLevel": 10,
   "respecCost": 500,
   "bases": {
    "swordsman": {
     "name": "Kiếm Đạo Nhất Tâm",
     "icon": "sword",
     "color": "#7DD3FC",
     "desc": "Kiếm thuật Triều Phong của Hakurou & bước chân rực lửa của Shizue: cận chiến tốc độ, combo mạnh, chịu đòn tốt.",
     "stats": {
      "atk": 4,
      "def": 2
     },
     "mods": {
      "meleeMult": 1.12
     },
     "weapons": [
      "sword",
      "dagger"
     ]
    },
    "mage": {
     "name": "Ma Tố Thao Túng",
     "icon": "crystal",
     "color": "#A78BFA",
     "desc": "Điều khiển Ma Tố xả phép nguyên tố Thủy / Lửa / Sét, hồi MP nhanh.",
     "stats": {
      "mpMax": 30,
      "skillPower": 0.15
     },
     "mods": {
      "mpRegen": 1
     },
     "weapons": [
      "staff"
     ]
    },
    "devourer": {
     "name": "Kẻ Săn Mồi (Predator)",
     "icon": "vortex",
     "color": "#C084FC",
     "desc": "Bản năng Bạo Thực Giả: Thôn Phệ sớm từ 25% HP, hút máu khi chém, cơ thể trâu bò.",
     "stats": {
      "hpMax": 20
     },
     "mods": {
      "executeRatio": 0.25,
      "devourHeal": 0.2,
      "lifesteal": 0.03
     },
     "weapons": [
      "heavy",
      "sword"
     ]
    }
   },
   "tracks": {
    "swordsman": {
     "name": "Kiếm Đạo",
     "icon": "sword"
    },
    "mage": {
     "name": "Ma Tố",
     "icon": "crystal"
    },
    "devourer": {
     "name": "Kẻ Săn Mồi",
     "icon": "vortex"
    },
    "storm": {
     "name": "Bão Tố",
     "icon": "bolt"
    },
    "summon": {
     "name": "Triệu Hồi",
     "icon": "paw"
    },
    "stealth": {
     "name": "Ẩn Thân",
     "icon": "butterfly"
    },
    "demon_lord": {
     "name": "Ma Vương",
     "icon": "crown",
     "requiresFlag": "trueDemonLord",
     "desc": "Raphael + Beelzebuth — Harvest Festival (mở ở Chương 5)"
    }
   },
   "awakenings": {
    "black_flame_swordsman": {
     "name": "Ma Kiếm Sĩ Hắc Viêm",
     "pair": [
      "swordsman",
      "mage"
     ],
     "icon": "flame",
     "color": "#a050ff",
     "desc": "Lưỡi kiếm tẩm Hắc Viêm của Benimaru: đòn chém kèm thiêu đốt, kỹ năng mạnh hơn.",
     "perk": "Đòn cận chiến 35% thiêu đốt kẻ địch",
     "stats": {
      "atk": 8,
      "skillPower": 0.15
     },
     "mods": {
      "meleeMult": 1.1,
      "skillMult": 1.15,
      "igniteChance": 0.35
     },
     "signature": "black_flame_slash",
     "weapons": [
      "sword",
      "staff"
     ]
    },
    "soul_reaper": {
     "name": "Bạo Thực Giả (Gluttony)",
     "pair": [
      "swordsman",
      "devourer"
     ],
     "icon": "vortex",
     "color": "#d06aff",
     "desc": "Chém để nuốt: hút HP mỗi nhát chém, Thôn Phệ tạo giáp ảo Ma Tố, nuốt từ 30% HP.",
     "perk": "Hút 5% sát thương · Thôn Phệ ≤30% tạo giáp ảo",
     "stats": {
      "atk": 6,
      "hpMax": 40
     },
     "mods": {
      "meleeMult": 1.1,
      "lifesteal": 0.05,
      "executeRatio": 0.3,
      "devourShield": 0.15
     },
     "signature": "soul_reaper",
     "weapons": [
      "heavy",
      "sword"
     ]
    },
    "elemental_sage": {
     "name": "Bạo Phong Hiền Giả",
     "pair": [
      "mage",
      "storm"
     ],
     "icon": "bolt",
     "color": "#5ae0ff",
     "desc": "Kế thừa sức mạnh Bạo Phong Long: giảm hồi chiêu phép thuật, tự hồi MP liên tục.",
     "perk": "Hồi chiêu −20% · +3 MP/giây",
     "stats": {
      "mpMax": 50,
      "skillPower": 0.25
     },
     "mods": {
      "cdMult": 0.8,
      "mpRegen": 3,
      "skillMult": 1.1
     },
     "signature": "elemental_storm",
     "weapons": [
      "staff"
     ]
    },
    "labyrinth_lord": {
     "name": "Chúa Tể Mê Cung",
     "pair": [
      "devourer",
      "summon"
     ],
     "icon": "crown",
     "color": "#e0b040",
     "desc": "Như Ramiris chỉ huy Mê Cung: triệu hồi sói linh hồn, đồng hành mạnh hơn hẳn.",
     "perk": "Đồng hành +30% sát thương",
     "stats": {
      "hpMax": 60,
      "def": 4
     },
     "mods": {
      "companionAtkMult": 1.3,
      "executeRatio": 0.25
     },
     "signature": "labyrinth_summon",
     "weapons": [
      "heavy",
      "sword"
     ]
    },
    "shadow_butterfly": {
     "name": "Ám Ảnh Nhẫn Đạo",
     "pair": [
      "swordsman",
      "stealth"
     ],
     "icon": "butterfly",
     "color": "#6a7aff",
     "desc": "Nhẫn thuật bóng tối của Souei: ẩn trong bóng, đòn đầu sau Slime Dash luôn chí mạng.",
     "perk": "Đòn đầu tiên sau Dash luôn chí mạng",
     "stats": {
      "crit": 0.15,
      "spd": 0.1
     },
     "mods": {
      "meleeMult": 1.05,
      "dashCrit": 1
     },
     "signature": "shadow_butterfly",
     "weapons": [
      "sword",
      "dagger"
     ]
    },
    "true_demon_lord": {
     "name": "Chân Ma Vương (Harvest Festival)",
     "pair": [
      "*",
      "demon_lord"
     ],
     "icon": "crown",
     "color": "#ff4a6a",
     "desc": "Thức tỉnh Ma Vương: Raphael tính toán mọi thứ, Beelzebuth nuốt mọi thứ. Dùng được MỌI loại vũ khí.",
     "perk": "Thôn Phệ ≤35% · Hồi chiêu −30% · Dùng mọi loại vũ khí",
     "stats": {
      "atk": 15,
      "hpMax": 120,
      "mpMax": 80,
      "def": 8,
      "crit": 0.1,
      "skillPower": 0.3
     },
     "mods": {
      "cdMult": 0.7,
      "executeRatio": 0.35,
      "devourHeal": 0.3,
      "skillMult": 1.2,
      "meleeMult": 1.15
     },
     "signature": "megiddo",
     "weapons": [
      "*"
     ]
    }
   }
  },
  "contracts": {
   "_schema": {
    "type": "naming (Đặt Tên) | alliance (Liên Minh) | hire (Thuê)",
    "magiculeCost": "Ma Tố tiêu hao khi ký khế ước",
    "requires": "flags (storyFlags phải = true), tempestLevel, level",
    "grants": "companion = thêm vào GameState.companions; skills = mở kỹ năng; tempestXp = điểm phát triển làng",
    "role": "[HOOK BƯỚC 2+] vai trò AI đồng hành: tank | dps | healer | support | mount",
    "naming": "Bước 5: Đặt Tên tại Khu Đồng Hành → tốn Ma Tố, chớp sáng tiến hoá, đổi model, mở Standing Portrait, đồng hành mạnh hơn (namedBonus) + mở kỹ năng grants.skills"
   },
   "version": 1,
   "entries": {
    "ranga": {
     "name": "Khế Ước Đặt Tên: Ranga",
     "type": "naming",
     "characterId": "ranga",
     "magiculeCost": 80,
     "requires": {
      "flags": [
       "rangaRecruited"
      ],
      "tempestLevel": 1,
      "level": 1
     },
     "grants": {
      "companion": "ranga",
      "skills": [
       "black_lightning"
      ],
      "tempestXp": 30
     },
     "role": "mount"
    },
    "rigurd": {
     "name": "Khế Ước Đặt Tên: Rigurd",
     "type": "naming",
     "characterId": "rigurd",
     "magiculeCost": 30,
     "requires": {
      "flags": [
       "stage_1_4"
      ],
      "tempestLevel": 1,
      "level": 1
     },
     "grants": {
      "companion": null,
      "tempestXp": 50,
      "npcForm": {
       "rigurd": "rigurd_hobgoblin"
      }
     },
     "role": "support"
    },
    "gobta": {
     "name": "Khế Ước Đặt Tên: Gobta",
     "type": "naming",
     "characterId": "gobta",
     "magiculeCost": 20,
     "requires": {
      "flags": [
       "gobtaRecruited"
      ],
      "tempestLevel": 1,
      "level": 1
     },
     "grants": {
      "companion": "gobta",
      "tempestXp": 20
     },
     "role": "dps"
    },
    "benimaru": {
     "name": "Khế Ước Đặt Tên: Benimaru",
     "type": "naming",
     "characterId": "benimaru",
     "magiculeCost": 200,
     "requires": {
      "flags": [
       "metOgres"
      ],
      "tempestLevel": 2,
      "level": 20
     },
     "grants": {
      "companion": "benimaru",
      "tempestXp": 80,
      "skills": [
       "dark_flame"
      ]
     },
     "role": "dps"
    },
    "shuna": {
     "name": "Khế Ước Đặt Tên: Shuna",
     "type": "naming",
     "characterId": "shuna",
     "magiculeCost": 180,
     "requires": {
      "flags": [
       "metOgres"
      ],
      "tempestLevel": 2,
      "level": 20
     },
     "grants": {
      "companion": "shuna",
      "tempestXp": 80
     },
     "role": "healer"
    },
    "shion": {
     "name": "Khế Ước Đặt Tên: Shion",
     "type": "naming",
     "characterId": "shion",
     "magiculeCost": 180,
     "requires": {
      "flags": [
       "metOgres"
      ],
      "tempestLevel": 2,
      "level": 20
     },
     "grants": {
      "companion": "shion",
      "tempestXp": 80
     },
     "role": "tank"
    },
    "souei": {
     "name": "Khế Ước Đặt Tên: Souei",
     "type": "naming",
     "characterId": "souei",
     "magiculeCost": 170,
     "requires": {
      "flags": [
       "metOgres"
      ],
      "tempestLevel": 2,
      "level": 20
     },
     "grants": {
      "companion": "souei",
      "tempestXp": 70
     },
     "role": "dps"
    },
    "hakurou": {
     "name": "Khế Ước Đặt Tên: Hakurou",
     "type": "naming",
     "characterId": "hakurou",
     "magiculeCost": 170,
     "requires": {
      "flags": [
       "metOgres"
      ],
      "tempestLevel": 2,
      "level": 20
     },
     "grants": {
      "companion": "hakurou",
      "tempestXp": 70
     },
     "role": "dps"
    },
    "kurobe": {
     "name": "Khế Ước Đặt Tên: Kurobe",
     "type": "naming",
     "characterId": "kurobe",
     "magiculeCost": 150,
     "requires": {
      "flags": [
       "metOgres"
      ],
      "tempestLevel": 2,
      "level": 20
     },
     "grants": {
      "companion": null,
      "tempestXp": 120,
      "unlockShop": "kurobe_forge"
     },
     "role": "support"
    },
    "dwarf_craftsmen": {
     "name": "Khế Ước Thuê: Kaijin & 3 Anh Em Người Lùn",
     "type": "hire",
     "characterId": "kaijin",
     "magiculeCost": 0,
     "goldCost": 500,
     "requires": {
      "flags": [
       "visitedDwargon"
      ],
      "tempestLevel": 1,
      "level": 5
     },
     "grants": {
      "companion": null,
      "tempestXp": 150,
      "unlockShop": "dwarf_workshop"
     },
     "role": "support"
    },
    "diablo": {
     "name": "Khế Ước Triệu Hồi: Diablo",
     "type": "naming",
     "characterId": "diablo",
     "magiculeCost": 999,
     "requires": {
      "flags": [
       "harvestFestival"
      ],
      "tempestLevel": 5,
      "level": 30
     },
     "grants": {
      "companion": "diablo",
      "tempestXp": 300
     },
     "role": "dps"
    },
    "milim_friendship": {
     "name": "Liên Minh Bạn Thân: Milim",
     "type": "alliance",
     "characterId": "milim",
     "magiculeCost": 0,
     "requires": {
      "flags": [
       "milimVisited"
      ],
      "tempestLevel": 3,
      "level": 15
     },
     "grants": {
      "companion": "milim",
      "tempestXp": 200
     },
     "role": "dps"
    },
    "geld": {
     "name": "Khế Ước Đặt Tên: Geld",
     "type": "naming",
     "characterId": "geld",
     "magiculeCost": 300,
     "requires": {
      "flags": [
       "geldRecruited"
      ],
      "tempestLevel": 2,
      "level": 20
     },
     "grants": {
      "companion": "geld",
      "tempestXp": 150
     },
     "role": "tank"
    }
   },
   "namedBonus": {
    "atkMult": 1.6,
    "cdMult": 0.8,
    "passiveMult": 1.5,
    "unisonMult": 1.5
   }
  },
  "endgame": {
   "_schema": {
    "labyrinth": "Mê Cung 100 tầng. monsterScale(tầng) = scale.base + scale.perFloor × tầng; HP quái = stats.hp × monsterScale × band.hpMult; ATK = stats.atk × (1 + (monsterScale−1) × 0.6)",
    "labyrinth.guardians": "Tầng chia hết cho 10 → phòng Boss có Thủ Hộ Mê Cung. Vượt tầng Thủ Hộ → mở điểm xuất phát (checkpoint) tầng kế tiếp",
    "labyrinth.mythic": "Tầng > fromFloor: mỗi món rơi có chance + perFloor×(tầng−fromFloor) thành Thần Thoại mang bộ cố định \"set\"; Thủ Hộ tầng > fromFloor luôn rơi 1 món Thần Thoại",
    "ultimates": "Mở khi kỷ lục Mê Cung ≥ ultimateUnlockFloor. Mỗi cấp tốn cost.magicules×cấp + cost.items×cấp. perLevel = hiệu ứng mỗi cấp",
    "raid": "Đột Kích Bát Tinh: lần lượt từng Ma Vương trong 1 đấu trường. scale = base + perLevel×Lv + perRound×vòng. Điểm/vòng = base + max(0, time.max − time.perSec×giây) + noHit×(1 − sát thương nhận / HP tối đa)",
    "resources": "Bước 8.2 — Ải Tài Nguyên (Cổng Thám Hiểm → tab Tài Nguyên): dailyRuns lượt/ngày; monsterScale = 1 + 0.12 × Lv; reward.* = [cơ bản, thêm mỗi cấp]"
   },
   "version": 1,
   "labyrinth": {
    "floors": 100,
    "unlock": {
     "chapterCleared": 6
    },
    "scale": {
     "base": 5,
     "perFloor": 0.11,
     "atkFactor": 0.4
    },
    "rooms": {
     "normal": [
      2,
      3
     ],
     "guardian": [
      2,
      2
     ]
    },
    "healPerFloor": 0.2,
    "bands": [
     {
      "to": 25,
      "theme": "cave",
      "name": "Tầng Hang Động",
      "hpMult": 1.8,
      "pool": [
       "black_spider",
       "black_serpent",
       "evil_centipede",
       "giant_ant",
       "magic_bat",
       "direwolf"
      ]
     },
     {
      "to": 50,
      "theme": "jura_burning",
      "name": "Tầng Rừng Hỏa Ngục",
      "hpMult": 1,
      "pool": [
       "orc_soldier",
       "high_orc",
       "orc_shaman",
       "lesser_fire_spirit",
       "direwolf"
      ]
     },
     {
      "to": 75,
      "theme": "dwarf_mine",
      "name": "Tầng Mỏ Ma Thạch",
      "hpMult": 0.9,
      "pool": [
       "falmuth_soldier",
       "falmuth_knight",
       "falmuth_mage",
       "undead_knight",
       "apito_bee"
      ]
     },
     {
      "to": 100,
      "theme": "jura",
      "name": "Tầng Thánh Vực Chân Long",
      "hpMult": 0.9,
      "pool": [
       "clayman_puppet",
       "demon_marionette",
       "falmuth_knight",
       "undead_knight",
       "raid_vampire"
      ]
     }
    ],
    "guardians": {
     "10": {
      "monster": "kumara",
      "intro": [
       {
        "speaker": "kumara",
        "text": "Kẻ xâm nhập mê cung của Ramiris-sama... Cửu Vĩ ta sẽ tiếp đón ngươi!",
        "side": "right"
       }
      ]
     },
     "20": {
      "monster": "labyrinth_geld",
      "intro": [
       {
        "speaker": "geld",
        "text": "Rimuru-sama? ...Lệnh của Ramiris-sama là thử thách mọi kẻ đến đây. Xin thứ lỗi!",
        "side": "right"
       }
      ]
     },
     "30": {
      "monster": "gozuru",
      "intro": [
       {
        "speaker": null,
        "text": "Ngưu Đầu Gozuru gầm lên, giương đại phủ chắn lối."
       }
      ]
     },
     "40": {
      "monster": "labyrinth_gabiru",
      "intro": [
       {
        "speaker": "gabiru",
        "text": "Hahaha! Tầng 40 do ta, Gabiru vĩ đại canh giữ! Rimuru-sama, xem ta tiến bộ đến đâu nhé!",
        "side": "right"
       }
      ]
     },
     "50": {
      "monster": "adalman",
      "intro": [
       {
        "speaker": "adalman",
        "text": "Thần Alice phù hộ... Hỡi kẻ thách đấu, hãy chứng minh ngươi xứng đáng vượt qua Tử Linh Thánh Điện.",
        "side": "right"
       }
      ]
     },
     "60": {
      "monster": "mezuru",
      "intro": [
       {
        "speaker": null,
        "text": "Mã Đầu Mezuru gõ thương xuống nền đá — trận chiến bắt đầu."
       }
      ]
     },
     "70": {
      "monster": "apito",
      "intro": [
       {
        "speaker": "apito",
        "text": "Nữ Hoàng Ong Apito xin được thử tài ngài. Đàn ong của ta sẽ không nương tay.",
        "side": "right"
       }
      ]
     },
     "80": {
      "monster": "zegion",
      "intro": [
       {
        "speaker": "zegion",
        "text": "...Sư phụ Veldora dạy ta: kẻ mạnh không cần nhiều lời. Đến đây.",
        "side": "right"
       },
       {
        "speaker": "great_sage",
        "text": "《Cảnh báo: Zegion là Thủ Hộ mạnh nhất Mê Cung. Đề xuất: giữ Dash cho Thứ Nguyên Trảm.》"
       }
      ]
     },
     "90": {
      "monster": "beretta",
      "intro": [
       {
        "speaker": "beretta",
        "text": "Thánh Ma Song Thể Beretta — người hầu của Ramiris-sama. Mời ngài.",
        "side": "right"
       }
      ]
     },
     "100": {
      "monster": "veldora_tempest",
      "intro": [
       {
        "speaker": "veldora",
        "text": "KUHAHAHA! Ngươi đã đến tầng 100! Rimuru, để ta — Bạo Phong Long Veldora Tempest — thử sức ngươi!",
        "side": "right"
       },
       {
        "speaker": "ramiris",
        "text": "Cố lên Rimuru! À mà... Sư phụ đừng phá hỏng mê cung của ta đấy nhé!!",
        "side": "right"
       }
      ]
     }
    },
    "rewards": {
     "perFloor": {
      "gold": [
       40,
       6
      ],
      "magicules": [
       20,
       4
      ],
      "exp": [
       200,
       30
      ]
     },
     "guardian": {
      "items": [
       {
        "id": "labyrinth_core",
        "qty": 1
       }
      ],
      "goldMult": 8,
      "magiculeMult": 6
     }
    },
    "mythic": {
     "fromFloor": 50,
     "chance": 0.04,
     "perFloor": 0.004,
     "set": "true_dragon_pressure",
     "guardianGuaranteed": true
    },
    "ultimateUnlockFloor": 50,
    "clearTitle": "Chúa Tể Mê Cung Ramiris",
    "genesis": {
     "guardians": {
      "veldora_tempest": 1,
      "zegion": 0.35
     },
     "floor100Bonus": 1
    }
   },
   "ultimates": {
    "raphael": {
     "name": "Raphael — Trí Tuệ Chi Vương",
     "icon": "🧠",
     "color": "#3a9ad0",
     "maxLevel": 5,
     "requiresSkill": "raphael",
     "desc": "Hồi chiêu mọi kỹ năng −4% mỗi cấp",
     "perLevel": {
      "cdMult": -0.04
     }
    },
    "beelzebuth": {
     "name": "Beelzebuth — Bạo Thực Chi Vương",
     "icon": "🌀",
     "color": "#a03a7a",
     "maxLevel": 5,
     "requiresSkill": "beelzebuth",
     "desc": "Ngưỡng Thôn Phệ +2% và hồi thêm 5% mỗi cấp",
     "perLevel": {
      "executeRatio": 0.02,
      "devourHeal": 0.05
     }
    },
    "uriel": {
     "name": "Uriel — Thệ Ước Chi Vương",
     "icon": "🛡",
     "color": "#e0c060",
     "maxLevel": 5,
     "requiresSkill": null,
     "grantSkill": "uriel",
     "desc": "Tuyệt Đối Phòng Ngự: giảm 5% sát thương nhận mỗi cấp",
     "perLevel": {
      "damageTaken": -0.05
     }
    },
    "megiddo_plus": {
     "name": "Thần Chi Nộ — Megiddo Cực Hạn",
     "icon": "☀",
     "color": "#ffd040",
     "maxLevel": 5,
     "requiresSkill": "megiddo",
     "desc": "Megiddo +15% sát thương mỗi cấp",
     "perLevel": {
      "megiddoMult": 0.15
     }
    }
   },
   "ultimateCost": {
    "magicules": 2500,
    "items": [
     {
      "id": "demon_lord_soul",
      "qty": 2
     },
     {
      "id": "labyrinth_core",
      "qty": 1
     }
    ]
   },
   "raid": {
    "unlock": {
     "level": 50
    },
    "theme": "cave",
    "bosses": [
     "raid_milim",
     "guy_crimson",
     "luminous",
     "leon",
     "dagruel",
     "dino"
    ],
    "intro": {
     "raid_milim": [
      {
       "speaker": "milim",
       "text": "Rimuru! Đánh với ta đi! Lần này không có mật ong cũng không tha đâu nhé! Wahaha!",
       "side": "right"
      }
     ],
     "guy_crimson": [
      {
       "speaker": "guy_crimson",
       "text": "Ma Vương mới à... Thử xem ngươi chịu được bao lâu trước Ma Vương cổ xưa nhất.",
       "side": "right"
      }
     ],
     "luminous": [
      {
       "speaker": "luminous",
       "text": "Ngươi dám bước vào lãnh địa của ta? Thật vô lễ.",
       "side": "right"
      }
     ],
     "leon": [
      {
       "speaker": "leon",
       "text": "Ta không có thù với ngươi, nhưng một trận đấu là cần thiết.",
       "side": "right"
      }
     ],
     "dagruel": [
      {
       "speaker": "dagruel",
       "text": "HAHAHA! Đã lâu rồi mới có kẻ đáng để ta vận động!",
       "side": "right"
      }
     ],
     "dino": [
      {
       "speaker": "dino",
       "text": "Haizz... Ta chỉ muốn ngủ thôi mà. Thôi được, nhanh lên nào.",
       "side": "right"
      }
     ]
    },
    "scale": {
     "base": 3.5,
     "perLevel": 0.08,
     "perRound": 0.5
    },
    "healBetween": 0.35,
    "score": {
     "base": 1000,
     "time": {
      "max": 1500,
      "perSec": 15
     },
     "noHit": 800,
     "clearBonus": 3000
    },
    "ranks": [
     {
      "id": "S",
      "min": 14000,
      "color": "#ffd84a",
      "shards": 5
     },
     {
      "id": "A",
      "min": 10000,
      "color": "#ff9a2a",
      "shards": 3
     },
     {
      "id": "B",
      "min": 6000,
      "color": "#b070ff",
      "shards": 2
     },
     {
      "id": "C",
      "min": 0,
      "color": "#c8d0f0",
      "shards": 1
     }
    ],
    "shardPerBoss": 1,
    "leaderboardSize": 10,
    "godChance": 0.3
   },
   "resources": [
    {
     "id": "res_magicule",
     "name": "Hầm Ma Tố",
     "desc": "Hút Ma Tố tinh khiết trong hang Veldora",
     "emblem": "crystal",
     "color": "#5ae0ff",
     "theme": "cave",
     "rooms": [
      2,
      3
     ],
     "monsters": [
      "magic_bat",
      "black_spider",
      "lesser_fire_spirit"
     ],
     "unlock": {
      "flag": "stage_1_4"
     },
     "lockText": "Hoàn thành ải 1-4 mở khóa",
     "dailyRuns": 3,
     "reward": {
      "magicules": [
       200,
       20
      ]
     }
    },
    {
     "id": "res_soul",
     "name": "Săn Mảnh Hồn",
     "desc": "Thôn Phệ quái để lấy Mảnh Hồn (Thẻ Hồn)",
     "emblem": "orb",
     "color": "#c890ff",
     "theme": "jura",
     "rooms": [
      2,
      3
     ],
     "monsters": [
      "direwolf",
      "giant_ant",
      "black_serpent",
      "evil_centipede"
     ],
     "boss": "direwolf_leader",
     "unlock": {
      "chapterCleared": 2
     },
     "lockText": "Hoàn thành Chương 2 mở khóa",
     "dailyRuns": 3,
     "reward": {
      "souls": [
       2,
       0.05
      ],
      "demonSoulChance": 0.25,
      "demonSoulLevel": 50
     }
    },
    {
     "id": "res_stone",
     "name": "Mỏ Đá Tinh Luyện",
     "desc": "Khai thác Đá Tinh Luyện trong mỏ Dwargon",
     "emblem": "pickaxe",
     "color": "#ffb04a",
     "theme": "dwarf_mine",
     "rooms": [
      2,
      3
     ],
     "monsters": [
      "giant_ant",
      "evil_centipede",
      "orc_soldier"
     ],
     "unlock": {
      "chapterCleared": 3
     },
     "lockText": "Hoàn thành Chương 3 mở khóa",
     "dailyRuns": 3,
     "reward": {
      "stones": [
       2,
       0.07
      ],
      "gold": [
       300,
       30
      ]
     }
    }
   ]
  },
  "equipment": {
   "_schema": {
    "slots": "6 ô trang bị (Bước 5): Vũ khí · Áo choàng · Mặt nạ/Mũ · Giày · Nhẫn · Dây chuyền",
    "weaponSprite": "ID vũ khí trong assets/packs/weapons_pack/weapons_manifest.json — gắn vào tay phải lúc vẽ (không vẽ sẵn trên nhân vật)",
    "formRestriction": "human = chỉ dạng Người; slime = chỉ dạng Slime (vũ khí phép bay quanh thân)",
    "entries": "Mẫu gốc (base) — mỗi món rơi ra là 1 BẢN THỂ riêng {uid, base, rarity, plus, sigils} trong GameState.data.gear. forgeOnly = chỉ rèn được",
    "weaponType": "Bước 13: sword (Kiếm/Katana/Thái Đao) · staff (Trượng/Sách/Ấn phép) · heavy (Búa/Chùy/Cự Đao/Giáo) · dagger (Dao/Nhẫn Đao/Vuốt) · potion (Bình thuốc/Hỗ trợ) — khoá trang bị theo Định Hướng của Rimuru & vai trò đồng hành"
   },
   "version": 1,
   "slots": {
    "weapon": {
     "name": "Vũ Khí",
     "icon": "🗡"
    },
    "cloak": {
     "name": "Áo Choàng",
     "icon": "🧥"
    },
    "mask": {
     "name": "Mặt Nạ / Mũ",
     "icon": "🎭"
    },
    "boots": {
     "name": "Giày",
     "icon": "👢"
    },
    "ring": {
     "name": "Nhẫn",
     "icon": "💍"
    },
    "necklace": {
     "name": "Dây Chuyền",
     "icon": "📿"
    }
   },
   "entries": {
    "tempest_katana": {
     "name": "Ma Cương Đao Tempest",
     "slot": "weapon",
     "rarity": "legend",
     "weaponSprite": "rimuru_tempest_katana",
     "formRestriction": "human",
     "stats": {
      "atk": 14,
      "attackSpeed": 0.1
     },
     "price": 800,
     "weaponType": "sword"
    },
    "water_blade_crest": {
     "name": "Thủy Nhận Ma Pháp",
     "slot": "weapon",
     "rarity": "unique",
     "weaponSprite": "rimuru_water_blade",
     "formRestriction": "slime",
     "stats": {
      "atk": 8,
      "skillPower": 0.1
     },
     "price": 0,
     "weaponType": "staff"
    },
    "gobta_club": {
     "name": "Chùy Gỗ Quấn Băng",
     "slot": "weapon",
     "rarity": "normal",
     "weaponSprite": "gobta_wrapped_club",
     "formRestriction": "human",
     "stats": {
      "atk": 4
     },
     "price": 30,
     "weaponType": "heavy"
    },
    "goblin_spear": {
     "name": "Giáo Săn Đầu Đá",
     "slot": "weapon",
     "rarity": "normal",
     "weaponSprite": "goblin_npc_spear",
     "formRestriction": "human",
     "stats": {
      "atk": 5
     },
     "price": 45,
     "weaponType": "heavy"
    },
    "goblin_dagger": {
     "name": "Dao Găm Rừng Sâu",
     "slot": "weapon",
     "rarity": "normal",
     "weaponSprite": "goblin_npc_dagger",
     "formRestriction": "human",
     "stats": {
      "atk": 3,
      "attackSpeed": 0.25,
      "crit": 0.05
     },
     "price": 40,
     "weaponType": "dagger"
    },
    "shuna_staff": {
     "name": "Pháp Trượng Vu Nữ",
     "slot": "weapon",
     "rarity": "rare",
     "weaponSprite": "shuna_miko_staff",
     "formRestriction": "human",
     "stats": {
      "atk": 3,
      "skillPower": 0.2,
      "mpMax": 20
     },
     "price": 420,
     "weaponType": "staff"
    },
    "souei_ninjato": {
     "name": "Ám Ảnh Nhẫn Đao",
     "slot": "weapon",
     "rarity": "rare",
     "weaponSprite": "souei_shadow_ninjato",
     "formRestriction": "human",
     "stats": {
      "atk": 10,
      "attackSpeed": 0.2,
      "crit": 0.08
     },
     "price": 520,
     "weaponType": "dagger"
    },
    "hakurou_katana": {
     "name": "Kiếm Thánh Trúc Diệp",
     "slot": "weapon",
     "rarity": "rare",
     "weaponSprite": "hakurou_master_katana",
     "formRestriction": "human",
     "stats": {
      "atk": 13,
      "crit": 0.1
     },
     "price": 600,
     "weaponType": "sword"
    },
    "benimaru_odachi": {
     "name": "Hồng Liên Thái Đao",
     "slot": "weapon",
     "rarity": "unique",
     "weaponSprite": "benimaru_guren_odachi",
     "formRestriction": "human",
     "stats": {
      "atk": 18
     },
     "price": 900,
     "weaponType": "sword"
    },
    "gorikimaru": {
     "name": "Cự Đao Gorikimaru",
     "slot": "weapon",
     "rarity": "unique",
     "weaponSprite": "shion_gorikimaru",
     "formRestriction": "human",
     "stats": {
      "atk": 22,
      "attackSpeed": -0.15
     },
     "price": 900,
     "weaponType": "heavy"
    },
    "kurobe_hammer": {
     "name": "Thần Chùy Rèn Đao",
     "slot": "weapon",
     "rarity": "special",
     "weaponSprite": "kurobe_forge_hammer",
     "formRestriction": "human",
     "stats": {
      "atk": 11,
      "attackSpeed": -0.1
     },
     "price": 350,
     "weaponType": "heavy"
    },
    "spider_silk_hood": {
     "name": "Mũ Trùm Tơ Nhện",
     "slot": "mask",
     "rarity": "normal",
     "stats": {
      "def": 2
     },
     "price": 40
    },
    "spider_silk_robe": {
     "name": "Áo Choàng Tơ Nhện",
     "slot": "cloak",
     "rarity": "normal",
     "stats": {
      "def": 4,
      "hpMax": 10
     },
     "price": 80
    },
    "wolf_fur_boots": {
     "name": "Giày Lông Sói",
     "slot": "boots",
     "rarity": "normal",
     "stats": {
      "spd": 0.1
     },
     "price": 60
    },
    "magicule_ring": {
     "name": "Nhẫn Tụ Ma Tố",
     "slot": "ring",
     "rarity": "special",
     "stats": {
      "mpMax": 20,
      "magiculeGain": 0.1
     },
     "price": 300
    },
    "storm_amulet": {
     "name": "Dây Chuyền Bão Tố",
     "slot": "necklace",
     "rarity": "rare",
     "stats": {
      "hpMax": 30,
      "def": 3
     },
     "price": 500
    },
    "goblin_war_mask": {
     "name": "Mặt Nạ Chiến Goblin",
     "slot": "mask",
     "rarity": "normal",
     "stats": {
      "def": 2,
      "crit": 0.03
     },
     "price": 0
    },
    "oni_horn_mask": {
     "name": "Mặt Nạ Sừng Quỷ",
     "slot": "mask",
     "rarity": "normal",
     "stats": {
      "atk": 3,
      "def": 1
     },
     "price": 0
    },
    "shadow_cloak": {
     "name": "Áo Choàng Ảnh",
     "slot": "cloak",
     "rarity": "normal",
     "stats": {
      "def": 3,
      "spd": 0.06
     },
     "price": 0
    },
    "dwarf_iron_boots": {
     "name": "Giày Sắt Người Lùn",
     "slot": "boots",
     "rarity": "normal",
     "stats": {
      "def": 3,
      "hpMax": 10
     },
     "price": 0
    },
    "ruby_ring": {
     "name": "Nhẫn Hồng Ngọc",
     "slot": "ring",
     "rarity": "normal",
     "stats": {
      "atk": 3,
      "crit": 0.03
     },
     "price": 0
    },
    "sage_pendant": {
     "name": "Dây Chuyền Hiền Giả",
     "slot": "necklace",
     "rarity": "normal",
     "stats": {
      "mpMax": 25,
      "skillPower": 0.08
     },
     "price": 0
    },
    "leader_fang_blade": {
     "name": "Nanh Lang Vương",
     "slot": "weapon",
     "rarity": "legend",
     "weaponSprite": "souei_shadow_ninjato",
     "formRestriction": "human",
     "stats": {
      "atk": 20,
      "crit": 0.08,
      "attackSpeed": 0.1
     },
     "price": 0,
     "forgeOnly": true,
     "weaponType": "dagger"
    },
    "leader_mane_cloak": {
     "name": "Áo Choàng Bờm Lang Vương",
     "slot": "cloak",
     "rarity": "legend",
     "stats": {
      "def": 6,
      "hpMax": 30,
      "spd": 0.08
     },
     "price": 0,
     "forgeOnly": true
    },
    "storm_scale_necklace": {
     "name": "Dây Chuyền Vảy Bão",
     "slot": "necklace",
     "rarity": "legend",
     "stats": {
      "hpMax": 40,
      "def": 4,
      "mpMax": 20
     },
     "price": 0,
     "forgeOnly": true
    },
    "serpent_eye_mask": {
     "name": "Mặt Nạ Mắt Xà Bão",
     "slot": "mask",
     "rarity": "legend",
     "stats": {
      "skillPower": 0.15,
      "crit": 0.06
     },
     "price": 0,
     "forgeOnly": true
    },
    "labyrinth_crown_ring": {
     "name": "Nhẫn Vương Miện Mê Cung",
     "slot": "ring",
     "rarity": "god",
     "stats": {
      "atk": 10,
      "skillPower": 0.2,
      "crit": 0.08
     },
     "price": 0,
     "forgeOnly": true
    },
    "anti_magic_mask": {
     "name": "Mặt Nạ Kháng Ma",
     "slot": "mask",
     "rarity": "god",
     "stats": {
      "def": 6,
      "mpMax": 30,
      "skillPower": 0.12
     },
     "price": 0,
     "forgeOnly": true,
     "description": "Di vật của Shizue Izawa — phong ấn ma lực của Ifrit."
    }
   },
   "items": {
    "_note": "Vật phẩm không trang bị được (nguyên liệu / tiêu hao) — nằm trong GameState.inventory",
    "healing_potion": {
     "name": "Hồi Phục Dược",
     "type": "consumable",
     "effect": {
      "hp": 50
     },
     "price": 25
    },
    "magic_potion": {
     "name": "Ma Lực Dược",
     "type": "consumable",
     "effect": {
      "mp": 30
     },
     "price": 30
    },
    "spider_silk": {
     "name": "Tơ Nhện Đen",
     "type": "material",
     "price": 5
    },
    "serpent_fang": {
     "name": "Nanh Rắn Độc",
     "type": "material",
     "price": 8
    },
    "centipede_shell": {
     "name": "Vỏ Rết",
     "type": "material",
     "price": 9
    },
    "ant_carapace": {
     "name": "Giáp Kiến",
     "type": "material",
     "price": 10
    },
    "magic_crystal_shard": {
     "name": "Mảnh Ma Thạch",
     "type": "material",
     "price": 15
    },
    "fire_essence": {
     "name": "Tinh Chất Lửa",
     "type": "material",
     "price": 18
    },
    "wolf_fang": {
     "name": "Nanh Sói",
     "type": "material",
     "price": 10
    },
    "storm_scale": {
     "name": "Vảy Bão Tố",
     "type": "material",
     "price": 120
    },
    "leader_mane": {
     "name": "Bờm Thủ Lĩnh",
     "type": "material",
     "price": 150
    },
    "hipokute_herb": {
     "name": "Cỏ Hipokute",
     "type": "material",
     "effect": {
      "hp": 15
     },
     "price": 12
    },
    "soul_black_spider": {
     "name": "Mảnh Hồn Nhện Đen",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 12
    },
    "soul_black_serpent": {
     "name": "Mảnh Hồn Rắn Độc Đen",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 12
    },
    "soul_evil_centipede": {
     "name": "Mảnh Hồn Rết Khổng Lồ",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 12
    },
    "soul_giant_ant": {
     "name": "Mảnh Hồn Kiến Khổng Lồ",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 12
    },
    "soul_magic_bat": {
     "name": "Mảnh Hồn Dơi Ma Tố",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 12
    },
    "soul_lesser_fire_spirit": {
     "name": "Mảnh Hồn Tinh Linh Lửa Nhỏ",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 12
    },
    "soul_direwolf": {
     "name": "Mảnh Hồn Sói Nha Lang",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 12
    },
    "soul_tempest_serpent": {
     "name": "Mảnh Hồn Rắn Bão Tố",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 40
    },
    "soul_direwolf_leader": {
     "name": "Mảnh Hồn Thủ Lĩnh Sói Nha Lang",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 40
    },
    "soul_labyrinth_guardian": {
     "name": "Mảnh Hồn Hộ Vệ Mê Cung",
     "type": "material",
     "description": "Chỉ rơi khi Thôn Phệ. [HOOK BƯỚC 5+] dùng để tiến hoá / ghép kỹ năng.",
     "price": 40
    },
    "magicule_stone": {
     "name": "Đá Tinh Luyện",
     "type": "material",
     "description": "Dùng tại Xưởng Rèn để tẩy lại dòng Khế Ước phụ.",
     "price": 50
    },
    "full_potion": {
     "name": "Full Potion",
     "type": "consumable",
     "effect": {
      "hp": 9999
     },
     "price": 300,
     "description": "Hồi đầy HP (công thức của Vesta). Bình máu tự dùng khi HP < 35%."
    },
    "demon_lord_soul": {
     "name": "Mảnh Hồn Ma Vương",
     "type": "material",
     "price": 0,
     "description": "Rơi từ Đột Kích Bát Tinh. Dùng nâng cấp Ultimate Skill."
    },
    "labyrinth_core": {
     "name": "Lõi Mê Cung",
     "type": "material",
     "price": 0,
     "description": "Rơi từ Thủ Hộ Mê Cung. Dùng nâng cấp Ultimate Skill."
    }
   }
  },
  "forge": {
   "_schema": {
    "rarities": "Bước 15 — 7 bậc chuẩn nguyên tác Tensura (thấp → cao): normal · special · rare · unique · legend · god · genesis. stats = số dòng chỉ số · sigils = [min,max] Khế Ước · mult = hệ số chỉ số · enhanceMax = cường hoá tối đa · bonus = hiệu ứng đặc biệt (cộng thêm) · weight = tỉ lệ rơi thường (0 = chỉ rơi từ nguồn đặc biệt). Save cũ: common→normal, elite→special, epic→unique, legendary→legend, mythic→god (GameState migrate v10).",
    "sets": "6 bộ Khế Ước Fatebound. tiers[\"2\"] kích hoạt khi đủ 2 món, tiers[\"3\"] khi đủ 3 món (mạnh hơn). Hiệu ứng code: js/systems/Gear.js + CombatSystem",
    "drops": "Tỉ lệ rơi trang bị: quái thường / boss / rương; rarityBoost dịch phẩm chất lên cao",
    "recipes": "Rèn bộ Boss tại Xưởng Rèn: tốn Mảnh Hồn Boss + Vàng → món Truyền Thuyết mang 1 Khế Ước CỐ ĐỊNH (không tẩy được) + 1 dòng phụ",
    "enhance": "Cường hoá +1..+10: mỗi cấp +10% chỉ số; chi phí & tỉ lệ thành công theo cấp. Thất bại không tụt cấp",
    "reroll": "Tẩy luyện: tốn Đá Tinh Luyện để đổi ngẫu nhiên các dòng Khế Ước PHỤ",
    "salvage": "Phân rã: nhận Ma Tố theo phẩm chất (+20%/cấp cường hoá); Sử Thi trở lên cho thêm Đá Tinh Luyện",
    "sets.rare": "Bước 8: bộ hiếm KHÔNG xuất hiện trong ấn ký ngẫu nhiên — chỉ có trên trang bị Thần Thoại từ Mê Cung tầng > 50 (hoặc đồ rèn cố định)",
    "rarities.mythic": "Bước 8: weight 0 → Thần Thoại (Đỏ) chỉ rơi ở Mê Cung Ramiris sau tầng 50 (endgame.json → labyrinth.mythic)"
   },
   "version": 1,
   "rarities": {
    "normal": {
     "name": "Thường",
     "color": "#94A3B8",
     "mult": 1,
     "stats": 1,
     "sigils": [
      0,
      0
     ],
     "enhanceMax": 4,
     "weight": 56
    },
    "special": {
     "name": "Đặc Biệt",
     "color": "#22C55E",
     "mult": 1.25,
     "stats": 1,
     "sigils": [
      1,
      1
     ],
     "enhanceMax": 6,
     "weight": 26
    },
    "rare": {
     "name": "Hiếm",
     "color": "#38BDF8",
     "mult": 1.4,
     "stats": 2,
     "sigils": [
      1,
      1
     ],
     "enhanceMax": 8,
     "weight": 11
    },
    "unique": {
     "name": "Độc Nhất",
     "color": "#818CF8",
     "mult": 1.6,
     "stats": 2,
     "sigils": [
      2,
      2
     ],
     "enhanceMax": 10,
     "weight": 5
    },
    "legend": {
     "name": "Truyền Thuyết",
     "color": "#F59E0B",
     "mult": 2,
     "stats": 3,
     "sigils": [
      2,
      2
     ],
     "enhanceMax": 10,
     "weight": 2,
     "glow": true,
     "bonus": {
      "crit": 0.03
     },
     "effect": "Hiệu ứng Truyền Thuyết: +3% Chí mạng"
    },
    "god": {
     "name": "Thần Thoại",
     "color": "#E11D48",
     "border": "#FBBF24",
     "mult": 2.6,
     "stats": 3,
     "sigils": [
      2,
      3
     ],
     "enhanceMax": 10,
     "weight": 0,
     "glow": true,
     "rareSets": true,
     "bonus": {
      "crit": 0.04,
      "skillPower": 0.06
     },
     "effect": "Thần lực: +4% Chí mạng · +6% Sức mạnh kỹ năng"
    },
    "genesis": {
     "name": "Khởi Nguyên",
     "color": "#F8FAFC",
     "border": "rainbow",
     "mult": 3.2,
     "stats": 4,
     "sigils": [
      3,
      3
     ],
     "enhanceMax": 10,
     "weight": 0,
     "glow": true,
     "rareSets": true,
     "bonus": {
      "crit": 0.05,
      "skillPower": 0.08,
      "attackSpeed": 0.05
     },
     "effect": "Khởi Nguyên: +5% Chí mạng · +8% Kỹ năng · +5% Tốc đánh"
    }
   },
   "sets": {
    "storm_twin_slash": {
     "name": "Song Trảm Bão Tố",
     "icon": "⚔",
     "color": "#7ad0ff",
     "tiers": {
      "2": {
       "desc": "Đòn cận chiến 30% chém bồi thêm 1 nhát",
       "chance": 0.3
      },
      "3": {
       "desc": "Đòn cận chiến 60% chém bồi thêm 1 nhát",
       "chance": 0.6
      }
     }
    },
    "black_flame_resonance": {
     "name": "Hắc Viêm Cộng Hưởng",
     "icon": "🖤",
     "color": "#a050ff",
     "tiers": {
      "2": {
       "desc": "Kỹ năng AoE 30% kích nổ thêm 1 lần",
       "chance": 0.3
      },
      "3": {
       "desc": "Kỹ năng AoE 60% kích nổ thêm 1 lần",
       "chance": 0.6
      }
     }
    },
    "sage_aegis": {
     "name": "Hộ Thuẫn Đại Hiền Giả",
     "icon": "🛡",
     "color": "#8fdcff",
     "tiers": {
      "2": {
       "desc": "Mỗi 6s tạo khiên 15% máu tối đa trong 3s",
       "interval": 6,
       "ratio": 0.15,
       "dur": 3
      },
      "3": {
       "desc": "Mỗi 4s tạo khiên 30% máu tối đa trong 3s",
       "interval": 4,
       "ratio": 0.3,
       "dur": 3
      }
     }
    },
    "gluttony_absorb": {
     "name": "Bạo Thực Hấp Thụ",
     "icon": "👄",
     "color": "#c890ff",
     "tiers": {
      "2": {
       "desc": "Hồi 4% HP & MP mỗi khi hạ gục / Thôn Phệ",
       "ratio": 0.04
      },
      "3": {
       "desc": "Hồi 8% HP & MP mỗi khi hạ gục / Thôn Phệ",
       "ratio": 0.08
      }
     }
    },
    "steel_thread_pierce": {
     "name": "Tơ Thép Xuyên Phá",
     "icon": "🧵",
     "color": "#d8e0f0",
     "tiers": {
      "2": {
       "desc": "Đòn bắn tầm xa tách thêm 2 tia phụ tự tìm mục tiêu",
       "count": 2
      },
      "3": {
       "desc": "Đòn bắn tầm xa tách thêm 4 tia phụ tự tìm mục tiêu",
       "count": 4
      }
     }
    },
    "true_dragon_pressure": {
     "name": "Uy Áp Chân Long",
     "icon": "🐉",
     "color": "#ffd84a",
     "tiers": {
      "2": {
       "desc": "+20% sát thương kỹ năng lên địch bị choáng / thiêu đốt",
       "bonus": 0.2
      },
      "3": {
       "desc": "+40% sát thương kỹ năng lên địch bị choáng / thiêu đốt",
       "bonus": 0.4
      }
     },
     "rare": true
    }
   },
   "drops": {
    "normal": 0.12,
    "elite": 0.25,
    "boss": 2,
    "chest": 1,
    "bossRarityBoost": 2,
    "chestRarityBoost": 1,
    "levelPerFloor": 1,
    "godFromChapter": 6,
    "godChance": 0.25,
    "_note": "Thần Thoại: Boss Chương 6 (godChance) · Mê Cung tầng 50+ (endgame.json labyrinth.mythic) · Đột Kích Bát Tinh (endgame.json raid.godChance). Khởi Nguyên: endgame.json labyrinth.genesis (Tầng 100 / Thủ Hộ Zegion & Veldora)."
   },
   "recipes": {
    "leader_fang_blade": {
     "name": "Nanh Lang Vương",
     "base": "leader_fang_blade",
     "fixedSigil": "storm_twin_slash",
     "rarity": "legend",
     "cost": {
      "soul_direwolf_leader": 3,
      "gold": 300
     }
    },
    "leader_mane_cloak": {
     "name": "Áo Choàng Bờm Lang Vương",
     "base": "leader_mane_cloak",
     "fixedSigil": "gluttony_absorb",
     "rarity": "legend",
     "cost": {
      "soul_direwolf_leader": 2,
      "leader_mane": 1,
      "gold": 250
     }
    },
    "storm_scale_necklace": {
     "name": "Dây Chuyền Vảy Bão",
     "base": "storm_scale_necklace",
     "fixedSigil": "sage_aegis",
     "rarity": "legend",
     "cost": {
      "soul_tempest_serpent": 3,
      "gold": 350
     }
    },
    "serpent_eye_mask": {
     "name": "Mặt Nạ Mắt Xà Bão",
     "base": "serpent_eye_mask",
     "fixedSigil": "true_dragon_pressure",
     "rarity": "legend",
     "cost": {
      "soul_tempest_serpent": 2,
      "storm_scale": 1,
      "gold": 300
     }
    },
    "labyrinth_crown_ring": {
     "name": "Nhẫn Vương Miện Mê Cung",
     "base": "labyrinth_crown_ring",
     "fixedSigil": "black_flame_resonance",
     "rarity": "god",
     "cost": {
      "soul_labyrinth_guardian": 3,
      "gold": 1500
     }
    }
   },
   "enhance": {
    "max": 10,
    "statPerLevel": 0.1,
    "gold": [
     40,
     60,
     90,
     130,
     180,
     250,
     340,
     460,
     620,
     850
    ],
    "magicules": [
     5,
     8,
     12,
     18,
     25,
     35,
     50,
     70,
     95,
     130
    ],
    "successRate": [
     1,
     1,
     1,
     1,
     1,
     0.8,
     0.7,
     0.6,
     0.5,
     0.4
    ]
   },
   "reroll": {
    "stoneItem": "magicule_stone",
    "cost": 1,
    "stoneExchangeMagicules": 100
   },
   "salvage": {
    "magicules": {
     "normal": 5,
     "special": 12,
     "rare": 20,
     "unique": 30,
     "legend": 80,
     "god": 200,
     "genesis": 500
    },
    "stoneFrom": "unique"
   }
  },
  "hub": {
   "_schema": {
    "layout": "Mỗi ký tự = 1 ô 16×16. Xem 'legend'. Công trình KHÔNG vẽ trong layout mà đặt bằng 'zones'/'decor' (chiếm ô đặc theo footprint)",
    "zones.unlock": "chapter = progress.maxChapter ≥ N | chapterCleared = progress.chapterCleared ≥ N | flag = storyFlags[flag] = true",
    "zones.action": "stage_select | quest_board | forge | alchemy | companions | labyrinth | plaza (hồi đầy HP/MP + lưu) | storage (mở Túi) | dummy (xem Lực chiến)",
    "tiers": "Hình thái làng theo GameState.tempest.level: Làng Goblin → Thị Trấn Tempest",
    "zones.sprite": "Bước 8.3: công trình 2.5D 4 lớp (assets/packs/tempest_town): at = [px, py] góc trên-trái (1x); hitbox = collision_box_1x; cửa = giữa mép dưới hitbox; sign:false = không biển tên",
    "groundStyle": "Bước 8.3: nền GroundArt \"village\" (cỏ loang · đá lát so le · gờ vỉa hè · sông + cầu)",
    "stoneRects": "Bước 17: ô đường \"=\" lát đá sáng (x, y, w, h theo ô) — sân trước Dinh Thự Rimuru; đá còn lại chỉ ở lõi Quảng Trường \"o\"",
    "F": "Bước 17: ô rừng rậm (đặc) — SunnyArt vẽ bức tường cây tán tròn chồng tán"
   },
   "version": 1,
   "tiers": [
    {
     "minLevel": 1,
     "name": "Làng Goblin",
     "hut": "village_hut_straw"
    },
    {
     "minLevel": 3,
     "name": "Thị Trấn Tempest",
     "hut": "village_house_wood"
    }
   ],
   "legend": {
    "#": {
     "tile": "village_wall_fence",
     "solid": true
    },
    ".": {
     "tile": "village_grass_0"
    },
    "=": {
     "tile": "village_path"
    },
    "o": {
     "tile": "village_plaza"
    },
    "~": {
     "tile": "village_water",
     "water": true
    },
    "b": {
     "tile": "village_bridge"
    },
    "T": {
     "tile": "village_grass_0",
     "prop": "village_tree"
    },
    "F": {
     "tile": "village_grass_0",
     "solid": true
    }
   },
   "layout": [
    "############################################",
    "#FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF#",
    "#FT.FF...FFF..............FF..T..FFF..FFFTF#",
    "#F.............T.........................FF#",
    "#FF......................................FF#",
    "#FFT.......T.................T...........FF#",
    "#FF......................................FF#",
    "#F.......................................FF#",
    "#F...........T...============.............F#",
    "#FT..............============....=======..F#",
    "#F.................ooooooo.......=======..F#",
    "#F................ooooooooo......==.......F#",
    "#F................ooooooooo......==.......F#",
    "#F...===.........ooooooooooo.....==.......F#",
    "#F..=============ooooooooooo=======.......F#",
    "#F..=============ooooooooooo=======.......F#",
    "#F................ooooooooo......========.F#",
    "#F................ooooooooo......========.F#",
    "#FT.......T........ooooooo...T...==.......F#",
    "#F..............T....ooo.........==.......F#",
    "#F....T..............===...T.....==.......F#",
    "#FF...........T......===.........==.......F#",
    "#FF..................===......T..==......TF#",
    "#FF.T....T........T..===..T......==.......F#",
    "#F..........T........===.........========.F#",
    "#~~~~~~~~~~~~~~~~~~~~bbb~~~~~~~~~~~~~~~~~~~#",
    "#~~~~~~~~~~~~~~~~~~~~bbb~~~~~~~~~~~~~~~~~~~#",
    "#~~~~~~~~~~~~~~~~~~~~bbb~~~~~~~~~~~~~~~~~~~#",
    "#..........................................#",
    "############################################"
   ],
   "playerSpawn": [
    22,
    20
   ],
   "zones": [
    {
     "id": "companions",
     "name": "Dinh Thự Rimuru — Đồng Hành & Đặt Tên",
     "sprite": "tempest_hall",
     "at": [
      308,
      40
     ],
     "action": "companions",
     "unlock": {
      "flag": "rangaRecruited"
     },
     "lockedText": "Mở sau Huyết Chiến Làng Goblin (ải 1-4)"
    },
    {
     "id": "storage",
     "name": "Rương Kho Đồ Hoàng Gia",
     "sprite": "prop_storage_chest",
     "at": [
      420,
      94
     ],
     "action": "storage",
     "unlock": null,
     "sign": false
    },
    {
     "id": "plaza",
     "name": "Quảng Trường Tượng Slime",
     "sprite": "tempest_slime_plaza",
     "at": [
      312,
      184
     ],
     "action": "plaza",
     "unlock": null
    },
    {
     "id": "forge",
     "name": "Xưởng Rèn Kaijin & Kurobe",
     "sprite": "tempest_smithy",
     "at": [
      52,
      136
     ],
     "action": "forge",
     "unlock": {
      "flag": "forgeUnlocked"
     },
     "lockedText": "Mở sau khi chiêu mộ Kaijin (ải 2-1)"
    },
    {
     "id": "dummy",
     "name": "Hình Nhân Rơm Tập Đánh",
     "sprite": "prop_training_dummy",
     "at": [
      154,
      174
     ],
     "action": "dummy",
     "unlock": null,
     "sign": false
    },
    {
     "id": "alchemy",
     "name": "Phòng Pha Chế Vesta & Shuna",
     "sprite": "tempest_alchemy",
     "at": [
      572,
      56
     ],
     "action": "alchemy",
     "unlock": {
      "flag": "vestaMet"
     },
     "lockedText": "Mở sau khi gặp Vesta (ải 2-1)"
    },
    {
     "id": "dungeon_gate",
     "name": "Cổng Cổ Tự Thám Hiểm",
     "sprite": "tempest_adventure_gate",
     "at": [
      592,
      182
     ],
     "action": "stage_select",
     "unlock": null
    },
    {
     "id": "labyrinth",
     "name": "Cổng Mê Cung Ramiris",
     "sprite": "tempest_labyrinth_gate",
     "at": [
      592,
      318
     ],
     "action": "labyrinth",
     "unlock": {
      "chapterCleared": 6
     },
     "lockedText": "Mở sau khi hoàn thành Chương 6"
    },
    {
     "id": "quest_board",
     "name": "Bảng Nhiệm Vụ",
     "building": "hub_quest_board",
     "at": [
      14,
      11
     ],
     "footprint": [
      2,
      1
     ],
     "door": [
      15,
      12.6
     ],
     "action": "quest_board",
     "unlock": null
    }
   ],
   "decor": [],
   "npcs": [
    {
     "character": "rigurd",
     "at": [
      17.5,
      12.8
     ]
    },
    {
     "character": "gobta",
     "at": [
      25.5,
      19.5
     ],
     "wander": true
    },
    {
     "character": "goblin_villager_1",
     "at": [
      19.5,
      20.5
     ],
     "wander": true
    },
    {
     "character": "goblin_villager_2",
     "at": [
      26.5,
      11.5
     ],
     "wander": true
    },
    {
     "character": "goblin_villager_3",
     "at": [
      12.5,
      16.6
     ],
     "wander": true
    },
    {
     "character": "goblin_villager_4",
     "at": [
      30.5,
      16.6
     ],
     "wander": true
    },
    {
     "character": "kaijin",
     "at": [
      10.5,
      15.2
     ],
     "requires": {
      "flag": "dwarvesRecruited"
     }
    },
    {
     "character": "garm",
     "at": [
      4.5,
      16.8
     ],
     "requires": {
      "flag": "dwarvesRecruited"
     }
    },
    {
     "character": "mildo",
     "at": [
      8.5,
      16.8
     ],
     "requires": {
      "flag": "dwarvesRecruited"
     }
    },
    {
     "character": "dold",
     "at": [
      13.5,
      15.2
     ],
     "requires": {
      "flag": "dwarvesRecruited"
     }
    },
    {
     "character": "kurobe",
     "at": [
      11.5,
      16.8
     ],
     "requires": {
      "flag": "metOgres"
     }
    },
    {
     "character": "vesta",
     "at": [
      36.5,
      11.2
     ],
     "requires": {
      "flag": "vestaMet"
     }
    }
   ],
   "groundStyle": "village",
   "stoneRects": [
    [
     17,
     8,
     12,
     2
    ]
   ],
   "fenceSegments": [
    [
     40,
     92
    ],
    [
     600,
     140
    ],
    [
     52,
     300
    ]
   ]
  },
  "monsters": {
   "_schema": {
    "kind": "normal | elite | boss | dragon — quyết định kích thước chuẩn (32 / 32 / 48 / 64)",
    "spriteId": "ID trong AssetRegistry. Chưa có ảnh thật → tự vẽ Greybox theo spriteSize + greyboxColor",
    "stats": "hp, atk, def, spd (ô/giây ở tốc độ chuẩn)",
    "ai": "melee (cận chiến lao tới) | ranged (giữ khoảng cách, bắn đạn) | charger (đột kích: vạch đỏ cảnh báo rồi lao thẳng) | boss (chuỗi chiêu có vùng cảnh báo đỏ Telegraph 0.8s) | story_npc — xem js/systems/EnemyAI.js",
    "absorb": "Kỹ năng thôn phệ (Predator) nhận được + tỉ lệ",
    "patterns": "Boss: danh sách chiêu xoay vòng (charge=Húc/Lao thẳng · quake=Đập đất quanh Boss · slam=vòng dưới chân người chơi · triple=3 vòng · nova=vòng lớn quanh Boss · fire_ring=vành lửa). phase2: { at: tỉ lệ HP, patterns, clones, announce, speed }",
    "invulnerable": "true → không nhận sát thương (Milim, Hinata: màn sinh tồn / thoát hiểm)",
    "satellites": "Boss sinh vệ tinh khi xuất hiện; khi còn vệ tinh: kỹ năng bị PHẢN, cận chiến chỉ gây 10% (Charybdis)",
    "feast": "Chiêu 'feast': Boss hút xác quái gần đó để hồi máu (Geld)",
    "raid": "true → Boss của Đột Kích Bát Tinh (OCTAGRAM_RAID)",
    "vfxChar": "Bước 8.5: bộ HD Anime VFX của Boss (slash_<id> đòn thường/slam/triple, ult_<id> nova/quake/fire_ring)"
   },
   "version": 1,
   "entries": {
    "black_spider": {
     "name": "Nhện Đen",
     "kind": "normal",
     "spriteId": "black_spider",
     "spriteSize": 32,
     "chapter": 1,
     "stats": {
      "hp": 40,
      "atk": 6,
      "def": 2,
      "spd": 1.1
     },
     "ai": "ranged",
     "rewards": {
      "exp": 12,
      "gold": [
       2,
       6
      ],
      "magicules": 5
     },
     "absorb": {
      "skill": "steel_thread",
      "chance": 0.35
     },
     "drops": [
      {
       "item": "spider_silk",
       "chance": 0.4
      }
     ],
     "projectileColor": "#e8e8f0"
    },
    "black_serpent": {
     "name": "Rắn Độc Đen",
     "kind": "normal",
     "spriteId": "black_serpent",
     "spriteSize": 32,
     "chapter": 1,
     "stats": {
      "hp": 55,
      "atk": 8,
      "def": 3,
      "spd": 0.9
     },
     "ai": "melee",
     "rewards": {
      "exp": 16,
      "gold": [
       3,
       8
      ],
      "magicules": 7
     },
     "absorb": {
      "skill": "poison_breath",
      "chance": 0.3
     },
     "drops": [
      {
       "item": "serpent_fang",
       "chance": 0.35
      }
     ]
    },
    "evil_centipede": {
     "name": "Rết Khổng Lồ",
     "kind": "normal",
     "spriteId": "evil_centipede",
     "spriteSize": 32,
     "chapter": 1,
     "stats": {
      "hp": 65,
      "atk": 9,
      "def": 4,
      "spd": 1
     },
     "ai": "charger",
     "rewards": {
      "exp": 20,
      "gold": [
       4,
       9
      ],
      "magicules": 8
     },
     "absorb": {
      "skill": "paralyzing_breath",
      "chance": 0.3
     },
     "drops": [
      {
       "item": "centipede_shell",
       "chance": 0.3
      }
     ]
    },
    "giant_ant": {
     "name": "Kiến Khổng Lồ",
     "kind": "normal",
     "spriteId": "giant_ant",
     "spriteSize": 32,
     "chapter": 2,
     "stats": {
      "hp": 80,
      "atk": 10,
      "def": 7,
      "spd": 0.8
     },
     "ai": "melee",
     "rewards": {
      "exp": 26,
      "gold": [
       5,
       11
      ],
      "magicules": 9
     },
     "absorb": {
      "skill": "hard_shell",
      "chance": 0.3
     },
     "drops": [
      {
       "item": "ant_carapace",
       "chance": 0.35
      }
     ]
    },
    "magic_bat": {
     "name": "Dơi Ma Tố",
     "kind": "normal",
     "spriteId": "magic_bat",
     "spriteSize": 32,
     "chapter": 2,
     "stats": {
      "hp": 45,
      "atk": 9,
      "def": 2,
      "spd": 1.6
     },
     "ai": "charger",
     "rewards": {
      "exp": 22,
      "gold": [
       4,
       10
      ],
      "magicules": 10
     },
     "absorb": {
      "skill": "ultrasonic_wave",
      "chance": 0.3
     },
     "drops": [
      {
       "item": "magic_crystal_shard",
       "chance": 0.25
      }
     ]
    },
    "lesser_fire_spirit": {
     "name": "Tinh Linh Lửa Nhỏ",
     "kind": "normal",
     "spriteId": "lesser_fire_spirit",
     "spriteSize": 32,
     "chapter": 2,
     "stats": {
      "hp": 50,
      "atk": 12,
      "def": 3,
      "spd": 1.2
     },
     "ai": "ranged",
     "rewards": {
      "exp": 28,
      "gold": [
       6,
       12
      ],
      "magicules": 14
     },
     "absorb": {
      "skill": "flame_manipulation",
      "chance": 0.25
     },
     "drops": [
      {
       "item": "fire_essence",
       "chance": 0.3
      }
     ],
     "projectileColor": "#ff8a3a"
    },
    "direwolf": {
     "name": "Sói Nha Lang",
     "kind": "normal",
     "spriteId": "direwolf",
     "spriteSize": 32,
     "chapter": 1,
     "stats": {
      "hp": 70,
      "atk": 11,
      "def": 3,
      "spd": 1.7
     },
     "ai": "charger",
     "rewards": {
      "exp": 24,
      "gold": [
       5,
       10
      ],
      "magicules": 10
     },
     "absorb": {
      "skill": "super_smell",
      "chance": 0.3
     },
     "drops": [
      {
       "item": "wolf_fang",
       "chance": 0.4
      }
     ]
    },
    "tempest_serpent": {
     "name": "Rắn Bão Tố",
     "kind": "boss",
     "spriteId": "tempest_serpent",
     "spriteSize": 48,
     "greyboxColor": "#3c7a5a",
     "chapter": 1,
     "stats": {
      "hp": 600,
      "atk": 22,
      "def": 8,
      "spd": 1
     },
     "ai": "boss",
     "rewards": {
      "exp": 250,
      "gold": [
       80,
       120
      ],
      "magicules": 120
     },
     "absorb": {
      "skill": "heat_sense",
      "chance": 1
     },
     "drops": [
      {
       "item": "storm_scale",
       "chance": 1
      }
     ],
     "projectileColor": "#7ae0a0",
     "patterns": [
      "slam",
      "charge",
      "triple",
      "nova"
     ]
    },
    "direwolf_leader": {
     "name": "Thủ Lĩnh Sói Nha Lang",
     "kind": "boss",
     "spriteId": "ranga",
     "spriteSize": 48,
     "greyboxColor": "#4a4f6a",
     "_note": "Dùng sprite Ranga (Thủ Lĩnh Nha Lang) 32×32 phóng lên khung Boss 48×48",
     "chapter": 1,
     "stats": {
      "hp": 900,
      "atk": 28,
      "def": 10,
      "spd": 1.8
     },
     "ai": "boss",
     "rewards": {
      "exp": 400,
      "gold": [
       120,
       180
      ],
      "magicules": 200
     },
     "absorb": {
      "skill": "shadow_motion",
      "chance": 1
     },
     "drops": [
      {
       "item": "leader_mane",
       "chance": 1
      }
     ],
     "projectileColor": "#a080ff",
     "patterns": [
      "charge",
      "slam",
      "triple",
      "nova"
     ],
     "vfxChar": "ranga"
    },
    "labyrinth_guardian": {
     "name": "Hộ Vệ Mê Cung",
     "kind": "boss",
     "spriteId": "labyrinth_guardian",
     "spriteSize": 48,
     "greyboxColor": "#6a3c8a",
     "chapter": 8,
     "stats": {
      "hp": 5000,
      "atk": 90,
      "def": 40,
      "spd": 1.4
     },
     "ai": "boss",
     "rewards": {
      "exp": 5000,
      "gold": [
       1000,
       1500
      ],
      "magicules": 2000
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#d080ff",
     "patterns": [
      "slam",
      "charge",
      "triple",
      "nova"
     ]
    },
    "veldora_dragon": {
     "name": "Bạo Phong Long Veldora",
     "kind": "dragon",
     "spriteId": "veldora_dragon",
     "spriteSize": 64,
     "chapter": 1,
     "stats": {
      "hp": 999999,
      "atk": 999,
      "def": 999,
      "spd": 0
     },
     "ai": "story_npc",
     "rewards": {
      "exp": 0,
      "gold": [
       0,
       0
      ],
      "magicules": 0
     },
     "absorb": null,
     "drops": []
    },
    "armorsaurus_king": {
     "name": "Armorsaurus Vương",
     "kind": "boss",
     "spriteId": "armorsaurus_king",
     "spriteSize": 48,
     "greyboxColor": "#6a7a4a",
     "chapter": 1,
     "stats": {
      "hp": 700,
      "atk": 16,
      "def": 9,
      "spd": 0.9
     },
     "ai": "boss",
     "patterns": [
      "charge",
      "quake"
     ],
     "patternNames": {
      "charge": "Húc Thẳng",
      "quake": "Đập Đất"
     },
     "rewards": {
      "exp": 260,
      "gold": [
       80,
       120
      ],
      "magicules": 90
     },
     "absorb": {
      "skill": "iron_body",
      "chance": 1
     },
     "drops": [
      {
       "item": "storm_scale",
       "chance": 0.5
      }
     ]
    },
    "ifrit": {
     "name": "Tinh Linh Lửa Ifrit",
     "kind": "boss",
     "spriteId": "lesser_fire_spirit",
     "spriteSize": 48,
     "greyboxColor": "#ff6a2a",
     "chapter": 2,
     "_note": "Dùng sprite Tinh Linh Lửa nhỏ phóng lên khung Boss 48×48",
     "stats": {
      "hp": 2200,
      "atk": 30,
      "def": 8,
      "spd": 1.1
     },
     "ai": "boss",
     "projectileColor": "#ff7a2a",
     "patterns": [
      "fire_ring",
      "slam",
      "fire_ring",
      "triple"
     ],
     "patternNames": {
      "fire_ring": "Vòng Lửa",
      "slam": "Hoả Cầu",
      "triple": "Mưa Lửa",
      "nova": "Bộc Viêm"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "nova",
       "fire_ring",
       "triple",
       "slam"
      ],
      "clones": {
       "monster": "ifrit_clone",
       "count": 3
      },
      "announce": "Phân Thân Hỏa Ngục!",
      "speed": 1.35
     },
     "rewards": {
      "exp": 900,
      "gold": [
       200,
       300
      ],
      "magicules": 300
     },
     "absorb": {
      "skill": "flame_manipulation",
      "chance": 1
     },
     "drops": [
      {
       "item": "fire_essence",
       "chance": 1
      }
     ],
     "vfxChar": "shizue"
    },
    "ifrit_clone": {
     "name": "Phân Thân Hỏa Ngục",
     "kind": "normal",
     "spriteId": "lesser_fire_spirit",
     "spriteSize": 32,
     "chapter": 2,
     "stats": {
      "hp": 140,
      "atk": 18,
      "def": 2,
      "spd": 0.8
     },
     "ai": "clone",
     "projectileColor": "#ff5a1a",
     "rewards": {
      "exp": 20,
      "gold": [
       0,
       2
      ],
      "magicules": 8
     },
     "absorb": null,
     "drops": []
    },
    "orc_soldier": {
     "name": "Lính Orc",
     "kind": "normal",
     "spriteId": "orc_soldier",
     "spriteSize": 32,
     "greyboxColor": "#5a7a3a",
     "stats": {
      "hp": 90,
      "atk": 12,
      "def": 4,
      "spd": 0.95
     },
     "ai": "melee",
     "rewards": {
      "exp": 30,
      "gold": [
       6,
       12
      ],
      "magicules": 10
     },
     "absorb": null,
     "drops": []
    },
    "high_orc": {
     "name": "Orc Thượng Đẳng",
     "kind": "elite",
     "spriteId": "orc_knight",
     "spriteSize": 48,
     "greyboxColor": "#3a5a2a",
     "stats": {
      "hp": 160,
      "atk": 16,
      "def": 7,
      "spd": 0.9
     },
     "ai": "charger",
     "rewards": {
      "exp": 50,
      "gold": [
       10,
       18
      ],
      "magicules": 16
     },
     "absorb": null,
     "drops": []
    },
    "orc_shaman": {
     "name": "Pháp Sư Orc",
     "kind": "normal",
     "spriteId": "orc_soldier",
     "spriteSize": 32,
     "greyboxColor": "#6a8a4a",
     "stats": {
      "hp": 70,
      "atk": 14,
      "def": 3,
      "spd": 0.9
     },
     "ai": "ranged",
     "rewards": {
      "exp": 34,
      "gold": [
       6,
       12
      ],
      "magicules": 12
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#9ae05a",
     "_note": "Chưa có sprite riêng — tạm dùng Lính Orc (đạn phép xanh lá)"
    },
    "ogre_prince": {
     "name": "Thủ Lĩnh Đại Quỷ (Benimaru)",
     "kind": "boss",
     "spriteId": "benimaru_ogre",
     "spriteSize": 48,
     "greyboxColor": "#c8423a",
     "stats": {
      "hp": 900,
      "atk": 22,
      "def": 8,
      "spd": 1.1
     },
     "ai": "boss",
     "rewards": {
      "exp": 400,
      "gold": [
       120,
       180
      ],
      "magicules": 120
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "charge",
      "slam",
      "triple"
     ],
     "patternNames": {
      "charge": "Hắc Viêm Lao",
      "slam": "Hỏa Trảm",
      "triple": "Liên Hoàn Hỏa"
     },
     "vfxChar": "benimaru"
    },
    "orc_disaster_geld": {
     "name": "Orc Disaster Geld",
     "kind": "boss",
     "spriteId": "orc_disaster",
     "spriteSize": 64,
     "greyboxColor": "#6a4a2a",
     "stats": {
      "hp": 2600,
      "atk": 34,
      "def": 12,
      "spd": 0.85
     },
     "ai": "boss",
     "rewards": {
      "exp": 1600,
      "gold": [
       400,
       600
      ],
      "magicules": 500
     },
     "absorb": {
      "skill": "gluttony",
      "chance": 1
     },
     "drops": [],
     "patterns": [
      "slam",
      "feast",
      "quake",
      "feast"
     ],
     "patternNames": {
      "slam": "Rìu Đói Khát",
      "feast": "Hút Xác",
      "quake": "Đại Địa Chấn"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "feast",
       "quake",
       "triple",
       "feast"
      ],
      "clones": {
       "monster": "orc_soldier",
       "count": 4
      },
      "announce": "Bạo Thực đói khát — gọi quân Orc làm thức ăn!",
      "speed": 1.25
     },
     "vfxChar": "geld"
    },
    "milim_trial": {
     "name": "Ma Vương Milim Nava",
     "kind": "boss",
     "spriteId": "milim",
     "spriteSize": 48,
     "greyboxColor": "#f07aa8",
     "stats": {
      "hp": 999999,
      "atk": 28,
      "def": 0,
      "spd": 1.3
     },
     "ai": "boss",
     "rewards": {
      "exp": 0,
      "gold": [
       0,
       0
      ],
      "magicules": 0
     },
     "absorb": null,
     "drops": [],
     "invulnerable": true,
     "patterns": [
      "triple",
      "nova",
      "slam",
      "charge"
     ],
     "patternNames": {
      "triple": "Long Tinh Bạo",
      "nova": "Drago Nova",
      "slam": "Nắm Đấm Ma Vương",
      "charge": "Lao Thẳng"
     },
     "vfxChar": "milim"
    },
    "charybdis": {
     "name": "Bạo Phong Charybdis",
     "kind": "boss",
     "spriteId": "charybdis",
     "spriteSize": 64,
     "greyboxColor": "#3a4a6a",
     "stats": {
      "hp": 3600,
      "atk": 44,
      "def": 14,
      "spd": 0.6
     },
     "ai": "boss",
     "rewards": {
      "exp": 2600,
      "gold": [
       700,
       900
      ],
      "magicules": 900
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "nova",
      "triple",
      "fire_ring",
      "slam"
     ],
     "patternNames": {
      "nova": "Bão Áp Suất",
      "triple": "Mưa Vảy",
      "fire_ring": "Vòng Xoáy Bão",
      "slam": "Đâm Vây"
     },
     "satellites": {
      "monster": "megalodon",
      "count": 4
     },
     "shieldText": "Khiên phản phép (còn Megalodon)"
    },
    "megalodon": {
     "name": "Megalodon (vệ tinh)",
     "kind": "normal",
     "spriteId": "megalodon",
     "spriteSize": 48,
     "greyboxColor": "#4a6a8a",
     "stats": {
      "hp": 260,
      "atk": 24,
      "def": 5,
      "spd": 1.2
     },
     "ai": "orbit",
     "rewards": {
      "exp": 120,
      "gold": [
       10,
       20
      ],
      "magicules": 40
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#7ab0ff"
    },
    "hinata": {
     "name": "Hinata Sakaguchi",
     "kind": "boss",
     "spriteId": "hinata",
     "spriteSize": 32,
     "greyboxColor": "#e8e8f8",
     "stats": {
      "hp": 999999,
      "atk": 36,
      "def": 0,
      "spd": 1.5
     },
     "ai": "boss",
     "rewards": {
      "exp": 0,
      "gold": [
       0,
       0
      ],
      "magicules": 0
     },
     "absorb": null,
     "drops": [],
     "invulnerable": true,
     "patterns": [
      "charge",
      "slam",
      "triple"
     ],
     "patternNames": {
      "charge": "Thánh Tốc Đột",
      "slam": "Melt Slash",
      "triple": "Thánh Kiếm Liên Trảm"
     },
     "vfxChar": "hinata"
    },
    "falmuth_soldier": {
     "name": "Binh Sĩ Falmuth",
     "kind": "normal",
     "spriteId": "falmuth_soldier",
     "spriteSize": 32,
     "greyboxColor": "#8a8a9a",
     "stats": {
      "hp": 160,
      "atk": 30,
      "def": 10,
      "spd": 1
     },
     "ai": "melee",
     "rewards": {
      "exp": 90,
      "gold": [
       20,
       30
      ],
      "magicules": 30
     },
     "absorb": null,
     "drops": []
    },
    "falmuth_knight": {
     "name": "Hiệp Sĩ Falmuth",
     "kind": "elite",
     "spriteId": "falmuth_soldier",
     "spriteSize": 32,
     "greyboxColor": "#b8b8c8",
     "stats": {
      "hp": 260,
      "atk": 34,
      "def": 14,
      "spd": 1.1
     },
     "ai": "charger",
     "rewards": {
      "exp": 140,
      "gold": [
       30,
       45
      ],
      "magicules": 45
     },
     "absorb": null,
     "drops": []
    },
    "falmuth_mage": {
     "name": "Pháp Sư Hoàng Gia",
     "kind": "normal",
     "spriteId": "falmuth_soldier",
     "spriteSize": 32,
     "greyboxColor": "#6a5aa8",
     "stats": {
      "hp": 140,
      "atk": 32,
      "def": 6,
      "spd": 0.9
     },
     "ai": "ranged",
     "rewards": {
      "exp": 110,
      "gold": [
       25,
       35
      ],
      "magicules": 40
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#c8a0ff"
    },
    "razen": {
     "name": "Đại Pháp Sư Razen",
     "kind": "boss",
     "spriteId": "razen",
     "spriteSize": 48,
     "greyboxColor": "#5a4a9a",
     "stats": {
      "hp": 4000,
      "atk": 44,
      "def": 16,
      "spd": 1
     },
     "ai": "boss",
     "rewards": {
      "exp": 4200,
      "gold": [
       1200,
       1500
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#c8a0ff",
     "patterns": [
      "triple",
      "fire_ring",
      "slam",
      "nova"
     ],
     "patternNames": {
      "triple": "Mental Crush",
      "fire_ring": "Triệu Hồi Ma Trận",
      "slam": "Ma Pháp Hỏa Thương",
      "nova": "Kết Giới Không Gian"
     },
     "phase2": {
      "at": 0.4,
      "patterns": [
       "nova",
       "triple",
       "fire_ring"
      ],
      "clones": {
       "monster": "falmuth_mage",
       "count": 3
      },
      "announce": "Razen chiếm xác — triệu hồi pháp sư hộ vệ!",
      "speed": 1.3
     },
     "vfxChar": "razen"
    },
    "clayman_puppet": {
     "name": "Con Rối Clayman",
     "kind": "normal",
     "spriteId": "clayman_puppet",
     "spriteSize": 32,
     "greyboxColor": "#8a5a7a",
     "stats": {
      "hp": 200,
      "atk": 36,
      "def": 12,
      "spd": 1.1
     },
     "ai": "charger",
     "rewards": {
      "exp": 150,
      "gold": [
       30,
       50
      ],
      "magicules": 60
     },
     "absorb": null,
     "drops": []
    },
    "demon_marionette": {
     "name": "Rối Ma Ám",
     "kind": "normal",
     "spriteId": null,
     "spriteSize": 32,
     "greyboxColor": "#6a3a5a",
     "stats": {
      "hp": 170,
      "atk": 38,
      "def": 8,
      "spd": 1
     },
     "ai": "ranged",
     "rewards": {
      "exp": 160,
      "gold": [
       30,
       50
      ],
      "magicules": 60
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#ff7ad0"
    },
    "clayman": {
     "name": "Clayman Thức Tỉnh",
     "kind": "boss",
     "spriteId": "clayman_awakened",
     "spriteSize": 48,
     "greyboxColor": "#a04a8a",
     "stats": {
      "hp": 5000,
      "atk": 48,
      "def": 20,
      "spd": 1.1
     },
     "ai": "boss",
     "rewards": {
      "exp": 8000,
      "gold": [
       2000,
       2600
      ],
      "magicules": 3000
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#ff7ad0",
     "patterns": [
      "slam",
      "triple",
      "charge",
      "nova"
     ],
     "patternNames": {
      "slam": "Ma Ty Trảm",
      "triple": "Con Rối Liên Kích",
      "charge": "Mặt Nạ Cười",
      "nova": "Demon Marionette",
      "fire_ring": "Vũ Điệu Con Rối"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "fire_ring",
       "nova",
       "triple",
       "charge"
      ],
      "clones": {
       "monster": "clayman_puppet",
       "count": 4
      },
      "announce": "Clayman Thức Tỉnh — Ngũ Ngón Rối Hỗn Mang!",
      "speed": 1.4
     },
     "vfxChar": "clayman"
    },
    "undead_knight": {
     "name": "Kỵ Sĩ Tử Linh",
     "kind": "normal",
     "spriteId": null,
     "spriteSize": 32,
     "greyboxColor": "#6a7a8a",
     "stats": {
      "hp": 220,
      "atk": 34,
      "def": 10,
      "spd": 1
     },
     "ai": "charger",
     "rewards": {
      "exp": 120,
      "gold": [
       20,
       30
      ],
      "magicules": 40
     },
     "absorb": null,
     "drops": []
    },
    "apito_bee": {
     "name": "Ong Chiến Binh",
     "kind": "normal",
     "spriteId": null,
     "spriteSize": 32,
     "greyboxColor": "#e0c040",
     "stats": {
      "hp": 120,
      "atk": 30,
      "def": 4,
      "spd": 1.5
     },
     "ai": "ranged",
     "rewards": {
      "exp": 80,
      "gold": [
       10,
       20
      ],
      "magicules": 30
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#ffe060"
    },
    "raid_vampire": {
     "name": "Ma Cà Rồng Quý Tộc",
     "kind": "normal",
     "spriteId": null,
     "spriteSize": 32,
     "greyboxColor": "#8a2a4a",
     "stats": {
      "hp": 200,
      "atk": 40,
      "def": 8,
      "spd": 1.2
     },
     "ai": "ranged",
     "rewards": {
      "exp": 100,
      "gold": [
       20,
       30
      ],
      "magicules": 40
     },
     "absorb": null,
     "drops": [],
     "projectileColor": "#ff4a7a"
    },
    "ice_doll": {
     "name": "Búp Bê Băng",
     "kind": "normal",
     "spriteId": null,
     "spriteSize": 32,
     "greyboxColor": "#9ad0ff",
     "stats": {
      "hp": 200,
      "atk": 40,
      "def": 10,
      "spd": 1.1
     },
     "ai": "charger",
     "rewards": {
      "exp": 100,
      "gold": [
       20,
       30
      ],
      "magicules": 40
     },
     "absorb": null,
     "drops": []
    },
    "kumara": {
     "name": "Cửu Vĩ Kumara",
     "kind": "boss",
     "spriteId": null,
     "spriteSize": 48,
     "greyboxColor": "#ffb04a",
     "stats": {
      "hp": 2200,
      "atk": 30,
      "def": 10,
      "spd": 1.3
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "triple",
      "fire_ring",
      "nova"
     ],
     "patternNames": {
      "triple": "Hồ Hỏa Tam Liên",
      "fire_ring": "Cửu Vĩ Hỏa Luân",
      "nova": "Yêu Hồ Bạo"
     },
     "projectileColor": "#ffb04a"
    },
    "labyrinth_geld": {
     "name": "Thủ Hộ Geld",
     "kind": "boss",
     "spriteId": "geld_armored",
     "spriteSize": 48,
     "greyboxColor": "#8a6a3a",
     "stats": {
      "hp": 3000,
      "atk": 32,
      "def": 22,
      "spd": 0.8
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "slam",
      "quake",
      "charge"
     ],
     "patternNames": {
      "slam": "Rìu Thủ Hộ",
      "quake": "Thiết Bích Địa Chấn",
      "charge": "Xung Phong Orc"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "quake",
       "slam",
       "quake",
       "charge"
      ],
      "clones": {
       "monster": "orc_soldier",
       "count": 4
      },
      "announce": "Bạo Thực Thủ Hộ — Thiết Bích bất động!",
      "speed": 1.2
     },
     "vfxChar": "geld"
    },
    "gozuru": {
     "name": "Ngưu Đầu Gozuru",
     "kind": "boss",
     "spriteId": null,
     "spriteSize": 48,
     "greyboxColor": "#7a3a2a",
     "stats": {
      "hp": 2600,
      "atk": 40,
      "def": 14,
      "spd": 1.1
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "charge",
      "slam",
      "quake"
     ],
     "patternNames": {
      "charge": "Ngưu Ma Xung",
      "slam": "Đại Phủ",
      "quake": "Chấn Địa"
     }
    },
    "labyrinth_gabiru": {
     "name": "Long Nhân Gabiru",
     "kind": "boss",
     "spriteId": "gabiru_named_purple",
     "spriteSize": 48,
     "greyboxColor": "#3a8a6a",
     "stats": {
      "hp": 2800,
      "atk": 38,
      "def": 12,
      "spd": 1.3
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "triple",
      "charge",
      "nova"
     ],
     "patternNames": {
      "triple": "Thủy Thương Liên Kích",
      "charge": "Vortex Spear",
      "nova": "Long Nhân Bạo Thủy"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "charge",
       "triple",
       "nova",
       "charge"
      ],
      "announce": "Gabiru: \"Ta, Gabiru vĩ đại, chưa thua đâu!\"",
      "speed": 1.3
     },
     "projectileColor": "#5ad0ff",
     "vfxChar": "gabiru"
    },
    "adalman": {
     "name": "Tử Linh Adalman",
     "kind": "boss",
     "spriteId": null,
     "spriteSize": 48,
     "greyboxColor": "#7a6aa8",
     "stats": {
      "hp": 3000,
      "atk": 42,
      "def": 12,
      "spd": 0.9
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "fire_ring",
      "nova",
      "triple"
     ],
     "patternNames": {
      "fire_ring": "Thánh Hỏa Tịnh Hóa",
      "nova": "Tử Linh Bạo",
      "triple": "Thánh Quang Hắc Ám"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "nova",
       "fire_ring",
       "triple"
      ],
      "clones": {
       "monster": "undead_knight",
       "count": 3
      },
      "announce": "Adalman triệu hồi Kỵ Sĩ Tử Linh!",
      "speed": 1.25
     },
     "projectileColor": "#c0a0ff"
    },
    "mezuru": {
     "name": "Mã Đầu Mezuru",
     "kind": "boss",
     "spriteId": null,
     "spriteSize": 48,
     "greyboxColor": "#4a3a7a",
     "stats": {
      "hp": 3000,
      "atk": 46,
      "def": 14,
      "spd": 1.4
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "charge",
      "triple",
      "slam"
     ],
     "patternNames": {
      "charge": "Mã Ma Xung",
      "triple": "Thương Liên Hoàn",
      "slam": "Đạp Đất"
     }
    },
    "apito": {
     "name": "Nữ Hoàng Ong Apito",
     "kind": "boss",
     "spriteId": "apito",
     "spriteSize": 48,
     "greyboxColor": "#f0c030",
     "stats": {
      "hp": 3000,
      "atk": 48,
      "def": 10,
      "spd": 1.7
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "triple",
      "charge",
      "nova"
     ],
     "patternNames": {
      "triple": "Lethal Attack",
      "charge": "Ultraspeed Action",
      "nova": "Proserpina — Ma Trùng Chi Phối"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "triple",
       "charge",
       "triple",
       "nova"
      ],
      "clones": {
       "monster": "apito_bee",
       "count": 5
      },
      "announce": "Apito gọi đàn Ong Chiến Binh!",
      "speed": 1.4
     },
     "projectileColor": "#ffe060",
     "vfxChar": "apito"
    },
    "zegion": {
     "name": "Zegion — Ma Trùng Chân Vương",
     "kind": "boss",
     "spriteId": "zegion",
     "spriteSize": 48,
     "greyboxColor": "#2a6a5a",
     "stats": {
      "hp": 3800,
      "atk": 56,
      "def": 20,
      "spd": 1.6
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "slam",
      "charge",
      "nova",
      "fire_ring"
     ],
     "patternNames": {
      "slam": "Crumbling Wings",
      "charge": "Ma Trùng Thuấn Bộ",
      "nova": "Dimension Ray",
      "fire_ring": "Multidimensional Barrier"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "fire_ring",
       "charge",
       "nova",
       "slam",
       "charge"
      ],
      "announce": "Zegion giải phóng \"Mộng Ảo Chi Vương (Mephisto)\"!",
      "speed": 1.5
     },
     "vfxChar": "zegion"
    },
    "beretta": {
     "name": "Ma Khôi Beretta",
     "kind": "boss",
     "spriteId": null,
     "spriteSize": 48,
     "greyboxColor": "#a0a0b0",
     "stats": {
      "hp": 3600,
      "atk": 54,
      "def": 24,
      "spd": 1
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "charge",
      "slam",
      "nova"
     ],
     "patternNames": {
      "charge": "Thánh Ma Song Thể",
      "slam": "Ma Khôi Quyền",
      "nova": "Hỗn Độn Bạo"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "nova",
       "charge",
       "slam",
       "nova"
      ],
      "clones": {
       "monster": "undead_knight",
       "count": 4
      },
      "announce": "Beretta kích hoạt Thánh Ma Song Thể!",
      "speed": 1.35
     }
    },
    "veldora_tempest": {
     "name": "Bạo Phong Long Veldora",
     "kind": "boss",
     "spriteId": "veldora_dragon",
     "spriteSize": 64,
     "greyboxColor": "#d9b13b",
     "stats": {
      "hp": 5200,
      "atk": 62,
      "def": 24,
      "spd": 1
     },
     "ai": "boss",
     "rewards": {
      "exp": 3000,
      "gold": [
       800,
       1200
      ],
      "magicules": 1500
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "nova",
      "fire_ring",
      "triple",
      "quake"
     ],
     "patternNames": {
      "nova": "Bạo Phong Long Hống",
      "fire_ring": "Bão Tố Hắc Lôi",
      "triple": "Phong Long Trảo",
      "quake": "Chân Long Uy Áp"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "quake",
       "fire_ring",
       "nova",
       "triple",
       "nova"
      ],
      "announce": "KUHAHAHA! Đây mới là sức mạnh thật của Chân Long!",
      "speed": 1.5
     },
     "projectileColor": "#ffe08a",
     "vfxChar": "veldora"
    },
    "raid_milim": {
     "name": "Ma Vương Milim Nava",
     "kind": "boss",
     "spriteId": "milim",
     "spriteSize": 48,
     "greyboxColor": "#f07aa8",
     "stats": {
      "hp": 2400,
      "atk": 46,
      "def": 10,
      "spd": 1.5
     },
     "ai": "boss",
     "rewards": {
      "exp": 2500,
      "gold": [
       600,
       900
      ],
      "magicules": 1200
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "triple",
      "charge",
      "nova",
      "slam"
     ],
     "patternNames": {
      "triple": "Long Tinh Bạo",
      "charge": "Lao Thẳng",
      "nova": "Drago Nova",
      "slam": "Nắm Đấm Ma Vương"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "nova",
       "charge",
       "triple",
       "nova"
      ],
      "announce": "Milim: \"Wahaha! Nghiêm túc nào!\" — Drago Nova toàn lực!",
      "speed": 1.45
     },
     "raid": true,
     "projectileColor": "#ff8ad0",
     "vfxChar": "milim"
    },
    "guy_crimson": {
     "name": "Ma Vương Guy Crimson",
     "kind": "boss",
     "spriteId": "guy_crimson",
     "spriteSize": 48,
     "greyboxColor": "#c8203a",
     "stats": {
      "hp": 3000,
      "atk": 54,
      "def": 18,
      "spd": 1.3
     },
     "ai": "boss",
     "rewards": {
      "exp": 2500,
      "gold": [
       600,
       900
      ],
      "magicules": 1200
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "fire_ring",
      "nova",
      "triple",
      "slam"
     ],
     "patternNames": {
      "fire_ring": "Nodens — Abyss",
      "nova": "Death Streak",
      "triple": "Napalm Burst",
      "slam": "Calamity Claw"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "fire_ring",
       "nova",
       "fire_ring",
       "triple"
      ],
      "clones": {
       "monster": "ice_doll",
       "count": 3
      },
      "announce": "Guy Crimson: \"Ngươi khiến ta hứng thú rồi đấy.\" — Ice Age!",
      "speed": 1.4
     },
     "raid": true,
     "projectileColor": "#8ad0ff",
     "vfxChar": "guy_crimson"
    },
    "luminous": {
     "name": "Ma Vương Luminous Valentine",
     "kind": "boss",
     "spriteId": "luminous",
     "spriteSize": 48,
     "greyboxColor": "#e8e0ff",
     "stats": {
      "hp": 2600,
      "atk": 50,
      "def": 12,
      "spd": 1.2
     },
     "ai": "boss",
     "rewards": {
      "exp": 2500,
      "gold": [
       600,
       900
      ],
      "magicules": 1200
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "nova",
      "triple",
      "fire_ring"
     ],
     "patternNames": {
      "nova": "Sanctuary Disintegration",
      "triple": "Huyết Hồng Liên Kích",
      "fire_ring": "Holy Field"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "triple",
       "nova",
       "fire_ring",
       "triple"
      ],
      "clones": {
       "monster": "raid_vampire",
       "count": 3
      },
      "announce": "Luminous triệu hồi quý tộc Ma Cà Rồng!",
      "speed": 1.3
     },
     "raid": true,
     "projectileColor": "#ff4a7a",
     "vfxChar": "luminous"
    },
    "leon": {
     "name": "Ma Vương Leon Cromwell",
     "kind": "boss",
     "spriteId": "leon",
     "spriteSize": 48,
     "greyboxColor": "#f0e0a0",
     "stats": {
      "hp": 2800,
      "atk": 52,
      "def": 16,
      "spd": 1.6
     },
     "ai": "boss",
     "rewards": {
      "exp": 2500,
      "gold": [
       600,
       900
      ],
      "magicules": 1200
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "charge",
      "triple",
      "slam"
     ],
     "patternNames": {
      "charge": "Bạch Kim Kiếm Đột",
      "triple": "Hundred Breaker",
      "slam": "Melt Breaker"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "charge",
       "charge",
       "triple",
       "slam"
      ],
      "announce": "Leon: \"Ta sẽ không nương tay.\" — Bạch Kim Kiếm Sĩ thức tỉnh!",
      "speed": 1.55
     },
     "raid": true,
     "projectileColor": "#fff0a0",
     "vfxChar": "leon"
    },
    "dagruel": {
     "name": "Ma Vương Dagruel",
     "kind": "boss",
     "spriteId": "dagruel",
     "spriteSize": 64,
     "greyboxColor": "#8a5a2a",
     "stats": {
      "hp": 4000,
      "atk": 58,
      "def": 24,
      "spd": 0.8
     },
     "ai": "boss",
     "rewards": {
      "exp": 2500,
      "gold": [
       600,
       900
      ],
      "magicules": 1200
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "quake",
      "slam",
      "charge"
     ],
     "patternNames": {
      "quake": "Tidal Wave",
      "slam": "Hardening — Thiết Quyền",
      "charge": "Cự Nhân Xung Phong"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "quake",
       "quake",
       "slam",
       "charge"
      ],
      "announce": "Dagruel nổi giận — All Things Destruction! (càng giận càng mạnh)",
      "speed": 1.3
     },
     "raid": true,
     "vfxChar": "dagruel"
    },
    "dino": {
     "name": "Ma Vương Dino",
     "kind": "boss",
     "spriteId": "dino",
     "spriteSize": 48,
     "greyboxColor": "#7a8ab0",
     "stats": {
      "hp": 2800,
      "atk": 52,
      "def": 14,
      "spd": 1.2
     },
     "ai": "boss",
     "rewards": {
      "exp": 2500,
      "gold": [
       600,
       900
      ],
      "magicules": 1200
     },
     "absorb": null,
     "drops": [],
     "patterns": [
      "slam",
      "triple",
      "nova"
     ],
     "patternNames": {
      "slam": "Caliburn Trảm",
      "triple": "Mana Bullet",
      "nova": "Deep Bullet"
     },
     "phase2": {
      "at": 0.5,
      "patterns": [
       "nova",
       "triple",
       "nova",
       "slam"
      ],
      "clones": {
       "monster": "undead_knight",
       "count": 3
      },
      "announce": "Dino: \"Haizz... phiền thật, đành nghiêm túc vậy.\"",
      "speed": 1.4
     },
     "raid": true,
     "projectileColor": "#c0d0ff",
     "vfxChar": "dino"
    }
   }
  },
  "quests": {
   "_schema": {
    "story": "Nhiệm vụ cốt truyện: hoàn thành khi storyFlags[completeFlag] = true, nhận thưởng 1 lần",
    "hunts": "Nhiệm vụ săn quái lặp lại: nhận → hạ đủ 'count' quái 'target' → trả → có thể nhận lại",
    "reward": "exp · gold · magicules · items: [{id, qty}] · tempestXp",
    "story.hint": "Gợi ý hiện trong Nhật Ký Cốt Truyện / dòng Mục tiêu trên HUD"
   },
   "version": 1,
   "story": [
    {
     "id": "q_awaken",
     "chapter": 1,
     "name": "Tỉnh Giấc Trong Hang",
     "desc": "Học Thôn Phệ và gặp kẻ bị phong ấn.",
     "completeFlag": "veldoraAbsorbed",
     "reward": {
      "exp": 60,
      "magicules": 20
     },
     "hint": "Ải 1-0: Thôn Phệ 3 Hipokute, 2 Đá Ma Thạch rồi tiếp cận Veldora."
    },
    {
     "id": "q_deep",
     "chapter": 1,
     "name": "Lối Đi Hang Sâu",
     "desc": "Vượt qua lối đi đầy Rắn Độc và Nhện Đen.",
     "completeFlag": "stage_1_1",
     "reward": {
      "exp": 100,
      "gold": 50
     },
     "hint": "Ải 1-1 — Thôn Phệ quái ≤20% HP để học Hơi Thở Độc & Tơ Thép."
    },
    {
     "id": "q_lake",
     "chapter": 1,
     "name": "Hồ Nước Ngầm",
     "desc": "Điều tra hồ nước trong hầm mỏ Ma Tinh Thạch.",
     "completeFlag": "waterBladeLearned",
     "reward": {
      "magicules": 40,
      "items": [
       {
        "id": "healing_potion",
        "qty": 2
       }
      ]
     },
     "hint": "Ải 1-2 — phòng có Rương Báu: bấm [!] cạnh hồ nước."
    },
    {
     "id": "q_gate",
     "chapter": 1,
     "name": "Cửa Hang Phong Ấn",
     "desc": "Hạ Armorsaurus Vương và ra khỏi hang.",
     "completeFlag": "arrivedGoblinVillage",
     "reward": {
      "gold": 100,
      "tempestXp": 40
     },
     "hint": "Ải 1-3 — né Húc Thẳng & Đập Đất bằng Dash."
    },
    {
     "id": "q_wolves",
     "chapter": 1,
     "name": "Huyết Chiến Làng Goblin",
     "desc": "Bảo vệ làng khỏi bầy Sói Nha Lang.",
     "completeFlag": "stage_1_4",
     "reward": {
      "gold": 200,
      "tempestXp": 100
     },
     "hint": "Ải 1-4 — chống 3 đợt sói và Thủ Lĩnh Nha Lang."
    },
    {
     "id": "q_name_ranga",
     "chapter": 1,
     "name": "Cái Tên Cho Nha Lang",
     "desc": "Đặt Tên cho Sói Nha Lang.",
     "completeFlag": "contract_ranga",
     "reward": {
      "magicules": 60,
      "tempestXp": 60
     },
     "hint": "Làng → Khu Đồng Hành → tab Đặt Tên."
    },
    {
     "id": "q_name_gobta",
     "chapter": 1,
     "name": "Kỵ Sĩ Goblin",
     "desc": "Đặt Tên cho Gobta.",
     "completeFlag": "contract_gobta",
     "reward": {
      "magicules": 30,
      "tempestXp": 30
     },
     "hint": "Làng → Khu Đồng Hành → tab Đặt Tên."
    },
    {
     "id": "q_dwargon",
     "chapter": 2,
     "name": "Thợ Rèn Dwargon",
     "desc": "Dọn Hầm Mỏ Dwargon, chiêu mộ Kaijin.",
     "completeFlag": "dwarvesRecruited",
     "reward": {
      "gold": 200,
      "tempestXp": 120
     },
     "hint": "Ải 2-1 — sau đó Xưởng Rèn mở ở Làng."
    },
    {
     "id": "q_shizu",
     "chapter": 2,
     "name": "Người Phụ Nữ Đeo Mặt Nạ",
     "desc": "Bảo vệ nhóm của Shizue khỏi bầy kiến.",
     "completeFlag": "stage_2_2",
     "reward": {
      "exp": 400,
      "magicules": 120
     },
     "hint": "Ải 2-2 — đừng để HP của Shizue về 0."
    },
    {
     "id": "q_ifrit",
     "chapter": 2,
     "name": "Ngọn Lửa Định Mệnh",
     "desc": "Khuất phục Ifrit và hoàn thành tâm nguyện của Shizu.",
     "completeFlag": "shizuWish",
     "reward": {
      "exp": 800,
      "magicules": 300
     },
     "hint": "Ải 2-3 — Boss 2 giai đoạn: Vòng Lửa & Phân Thân Hỏa Ngục."
    },
    {
     "id": "q_ogres",
     "chapter": 3,
     "name": "Sáu Đại Quỷ",
     "desc": "Khuất phục và Đặt Tên cho các Đại Quỷ.",
     "completeFlag": "contract_benimaru",
     "reward": {
      "exp": 3000,
      "magicules": 300
     },
     "hint": "Ải 3-1, rồi Đặt Tên Benimaru ở Khu Đồng Hành (mở ải 3-2)."
    },
    {
     "id": "q_swamp",
     "chapter": 3,
     "name": "Liên Minh Đầm Lầy",
     "desc": "Cùng Gabiru và Treyni đẩy lùi quân Orc.",
     "completeFlag": "lizardAlliance",
     "reward": {
      "exp": 4000,
      "gold": 500
     },
     "hint": "Ải 3-2 (phòng thủ)."
    },
    {
     "id": "q_geld",
     "chapter": 3,
     "name": "Orc Disaster",
     "desc": "Hạ Geld, tiến hoá Bạo Thực.",
     "completeFlag": "stage_3_4",
     "reward": {
      "exp": 6000,
      "magicules": 800
     },
     "hint": "Ải 3-4 — hạ quân Orc tránh xa Geld để hắn không Hút Xác."
    },
    {
     "id": "q_milim",
     "chapter": 4,
     "name": "Bạn Thân Ma Vương",
     "desc": "Sống sót trước Milim.",
     "completeFlag": "milimFriend",
     "reward": {
      "exp": 6000,
      "gold": 800
     },
     "hint": "Ải 4-1 — né tránh 60 giây."
    },
    {
     "id": "q_charybdis",
     "chapter": 4,
     "name": "Bạo Phong Charybdis",
     "desc": "Hạ Charybdis.",
     "completeFlag": "charybdisDown",
     "reward": {
      "exp": 9000,
      "magicules": 1200
     },
     "hint": "Ải 4-2 — phá Megalodon trước."
    },
    {
     "id": "q_hinata",
     "chapter": 5,
     "name": "Thánh Kỵ Sĩ",
     "desc": "Thoát khỏi Hinata.",
     "completeFlag": "hinataEscaped",
     "reward": {
      "exp": 9000,
      "magicules": 800
     },
     "hint": "Ải 5-1 — dùng Phân Thân rồi chạy tới cổng."
    },
    {
     "id": "q_demonlord",
     "chapter": 5,
     "name": "Ma Vương Thức Tỉnh",
     "desc": "Hạ Razen và tiến hoá.",
     "completeFlag": "trueDemonLord",
     "reward": {
      "exp": 20000,
      "magicules": 3000
     },
     "hint": "Ải 5-2 (Megiddo) → 5-3."
    },
    {
     "id": "q_walpurgis",
     "chapter": 6,
     "name": "Dạ Tiệc Walpurgis",
     "desc": "Đánh bại Clayman.",
     "completeFlag": "octagram",
     "reward": {
      "exp": 40000,
      "magicules": 6000
     },
     "hint": "Ải 6-1 → 6-2."
    }
   ],
   "hunts": [
    {
     "id": "h_spider",
     "chapter": 1,
     "name": "Diệt Nhện Đen",
     "target": "black_spider",
     "count": 5,
     "reward": {
      "gold": 40,
      "exp": 30,
      "magicules": 8
     }
    },
    {
     "id": "h_serpent",
     "chapter": 1,
     "name": "Săn Rắn Độc",
     "target": "black_serpent",
     "count": 4,
     "reward": {
      "gold": 50,
      "exp": 40,
      "magicules": 10
     }
    },
    {
     "id": "h_centipede",
     "chapter": 1,
     "name": "Rết Trong Khe Đá",
     "target": "evil_centipede",
     "count": 3,
     "reward": {
      "gold": 55,
      "exp": 45,
      "magicules": 12
     }
    },
    {
     "id": "h_wolf",
     "chapter": 1,
     "name": "Đẩy Lùi Bầy Sói",
     "target": "direwolf",
     "count": 6,
     "reward": {
      "gold": 80,
      "exp": 70,
      "magicules": 15
     }
    },
    {
     "id": "h_ant",
     "chapter": 1,
     "name": "Tổ Kiến Khổng Lồ",
     "target": "giant_ant",
     "count": 5,
     "reward": {
      "gold": 70,
      "exp": 60,
      "items": [
       {
        "id": "healing_potion",
        "qty": 1
       }
      ]
     }
    },
    {
     "id": "h_spirit",
     "chapter": 2,
     "name": "Dập Lửa Tinh Linh",
     "target": "lesser_fire_spirit",
     "count": 5,
     "reward": {
      "gold": 120,
      "exp": 120,
      "magicules": 30
     }
    }
   ]
  },
  "skills": {
   "_schema": {
    "type": "active | passive | unique",
    "form": "any | slime | human — hạn chế dạng được dùng",
    "source": "absorb:<monsterId> | story | contract:<id> | branch:<id>",
    "power": "[HOOK BƯỚC 2] hệ số sát thương, CombatSystem sẽ đọc",
    "icon": "Ký tự hiển thị trên ô kỹ năng HUD; color = màu nền ô",
    "behaviour": "Cách thi triển định nghĩa trong js/systems/CombatSystem.js (SKILL_BEHAVIOURS) theo ID; số liệu (mpCost, cooldown, power) đọc từ đây",
    "form_bonus": "Dạng Người: mọi kỹ năng nguyên tố mạnh hơn 30% (CombatSystem.HUMAN_ELEMENT_BONUS)"
   },
   "version": 1,
   "entries": {
    "predator": {
     "name": "Bạo Thực Giả (Thôn Phệ)",
     "type": "unique",
     "form": "any",
     "element": "none",
     "mpCost": 10,
     "cooldown": 1.2,
     "power": 0.8,
     "source": "story",
     "description": "Thôn Phệ kết liễu: khi quái/Boss còn ≤ 20% HP (vòng sáng dưới chân), bấm E để hút vào — hồi 15% HP/MP, +điểm Đại Hiền Giả, rơi Mảnh Hồn Quái và học kỹ năng đặc trưng của loài.",
     "icon": "👄",
     "color": "#7a4fb0"
    },
    "great_sage": {
     "name": "Đại Hiền Giả",
     "type": "unique",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "story",
     "description": "Nội tại: tăng tốc suy nghĩ, phân tích kỹ năng thôn phệ (+10% tỉ lệ cướp kỹ năng).",
     "icon": "📘",
     "color": "#3a8ad0"
    },
    "water_blade": {
     "name": "Thủy Nhận",
     "type": "active",
     "form": "any",
     "element": "water",
     "mpCost": 6,
     "cooldown": 0.6,
     "power": 1.4,
     "source": "story",
     "description": "Bắn lưỡi nước áp suất cao theo đường thẳng.",
     "icon": "💧",
     "color": "#38bdf8"
    },
    "sticky_thread": {
     "name": "Tơ Dính",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 5,
     "cooldown": 3,
     "power": 0.3,
     "source": "absorb:black_spider (cũ)",
     "description": "Phóng tơ làm chậm kẻ địch 50% trong 2 giây.",
     "icon": "🕸",
     "color": "#c8c8d8"
    },
    "steel_thread": {
     "name": "Tơ Thép",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 8,
     "cooldown": 2,
     "power": 1.6,
     "source": "absorb:black_spider",
     "description": "Sợi tơ cứng như thép cắt xuyên kẻ địch.",
     "icon": "🧵",
     "color": "#a0b0c8"
    },
    "poison_breath": {
     "name": "Hơi Thở Độc",
     "type": "active",
     "form": "any",
     "element": "poison",
     "mpCost": 9,
     "cooldown": 4,
     "power": 0.6,
     "source": "absorb:black_serpent",
     "description": "Phun độc hình nón, gây sát thương theo thời gian.",
     "icon": "☠",
     "color": "#7ac84a"
    },
    "heat_sense": {
     "name": "Cảm Nhận Nhiệt",
     "type": "passive",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "absorb:tempest_serpent",
     "description": "Nội tại: hiện kẻ địch ẩn trong bóng tối trên bản đồ.",
     "icon": "🌡",
     "color": "#e08a3a"
    },
    "paralyzing_breath": {
     "name": "Hơi Thở Tê Liệt",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 12,
     "cooldown": 6,
     "power": 0.4,
     "source": "absorb:evil_centipede",
     "description": "Làm tê liệt kẻ địch phía trước 1.5 giây.",
     "icon": "⚡",
     "color": "#e0d040"
    },
    "hard_shell": {
     "name": "Giáp Cứng",
     "type": "passive",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "absorb:giant_ant",
     "description": "Nội tại: +15% phòng thủ.",
     "icon": "🛡",
     "color": "#8a7a5a"
    },
    "ultrasonic_wave": {
     "name": "Sóng Siêu Âm",
     "type": "active",
     "form": "any",
     "element": "wind",
     "mpCost": 7,
     "cooldown": 3,
     "power": 1,
     "source": "absorb:magic_bat",
     "description": "Sóng âm lan tỏa đẩy lùi kẻ địch xung quanh.",
     "icon": "〰",
     "color": "#7ae0d0"
    },
    "flame_manipulation": {
     "name": "Thao Túng Hỏa Diễm",
     "type": "active",
     "form": "human",
     "element": "fire",
     "mpCost": 14,
     "cooldown": 2.5,
     "power": 2,
     "source": "absorb:lesser_fire_spirit",
     "description": "Phóng cầu lửa nổ lan (chỉ dạng Người).",
     "icon": "🔥",
     "color": "#ff6a3a"
    },
    "super_smell": {
     "name": "Khứu Giác Siêu Việt",
     "type": "passive",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "absorb:direwolf",
     "description": "Nội tại: hiển thị rương ẩn trong phòng.",
     "icon": "👃",
     "color": "#c8a070"
    },
    "shadow_motion": {
     "name": "Ảnh Di",
     "type": "active",
     "form": "any",
     "element": "dark",
     "mpCost": 10,
     "cooldown": 5,
     "power": 0,
     "source": "absorb:direwolf_leader",
     "description": "Dịch chuyển qua bóng tối một đoạn ngắn (lướt né).",
     "icon": "🌑",
     "color": "#5a4a8a"
    },
    "black_lightning": {
     "name": "Hắc Lôi",
     "type": "active",
     "form": "any",
     "element": "lightning",
     "mpCost": 25,
     "cooldown": 8,
     "power": 4,
     "source": "contract:ranga",
     "description": "Gọi sấm sét đen giáng xuống khu vực.",
     "icon": "🌩",
     "color": "#4a3a8a"
    },
    "dark_flame": {
     "name": "Hắc Viêm",
     "type": "active",
     "form": "any",
     "element": "fire",
     "mpCost": 16,
     "cooldown": 4,
     "power": 2.4,
     "source": "contract:benimaru",
     "description": "Cầu lửa đen nổ lan, thiêu đốt theo thời gian. Dạng Người +30%.",
     "icon": "🖤",
     "color": "#5a2a8a"
    },
    "magic_sense": {
     "name": "Cảm Thụ Ma Lực",
     "type": "passive",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "story",
     "description": "Nội tại: nhìn thấy dòng Ma Tố xung quanh — Rimuru \"nhìn\" được thế giới.",
     "icon": "👁",
     "color": "#5ac8ff"
    },
    "iron_body": {
     "name": "Giáp Thép",
     "type": "passive",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "absorb:armorsaurus_king",
     "description": "Nội tại: giảm 10% mọi sát thương nhận vào, +4 DEF.",
     "icon": "🦕",
     "color": "#7a8a5a"
    },
    "black_flame_slash": {
     "name": "Hắc Viêm Trảm",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 14,
     "cooldown": 3,
     "power": 2.6,
     "source": "awaken:black_flame_swordsman",
     "description": "Chém hình quạt bằng lửa đen, thiêu đốt kẻ trúng đòn.",
     "icon": "🔥",
     "color": "#7a2aaa"
    },
    "soul_reaper": {
     "name": "Trảm Hồn",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 12,
     "cooldown": 4,
     "power": 2.2,
     "source": "awaken:soul_reaper",
     "description": "Lướt chém xuyên đội hình; kẻ địch đủ yếu bị nuốt ngay.",
     "icon": "💀",
     "color": "#8a3aaa"
    },
    "elemental_storm": {
     "name": "Bão Nguyên Tố",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 24,
     "cooldown": 6,
     "power": 3.2,
     "source": "awaken:elemental_sage",
     "description": "Gọi sấm và nước xoáy quanh thân.",
     "icon": "🌪",
     "color": "#2a8aaa"
    },
    "labyrinth_summon": {
     "name": "Triệu Hồi Sói Linh Hồn",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 20,
     "cooldown": 14,
     "power": 0.7,
     "source": "awaken:labyrinth_lord",
     "description": "Gọi 2 sói linh hồn chiến đấu 12 giây.",
     "icon": "🐺",
     "color": "#8a6a2a"
    },
    "shadow_butterfly": {
     "name": "Ảnh Điệp Thuấn Sát",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 12,
     "cooldown": 4,
     "power": 3,
     "source": "awaken:shadow_butterfly",
     "description": "Dịch chuyển ra sau kẻ địch gần nhất và đâm chí mạng.",
     "icon": "🦋",
     "color": "#3a4aaa"
    },
    "megiddo": {
     "name": "Thần Chi Nộ (Megiddo)",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 40,
     "cooldown": 12,
     "power": 4.5,
     "source": "story:5-2 / awaken:true_demon_lord",
     "description": "Hội tụ ánh sáng qua giọt nước — chùm tia thiêu xuyên mọi kẻ địch trong tầm.",
     "icon": "☀",
     "color": "#d0a020"
    },
    "clone_decoy": {
     "name": "Phân Thân",
     "type": "active",
     "form": "any",
     "element": "none",
     "mpCost": 10,
     "cooldown": 10,
     "power": 0,
     "source": "story:5-1",
     "description": "Tạo phân thân bằng Ma Tố đánh lạc hướng kẻ địch 6 giây.",
     "icon": "👥",
     "color": "#4a8ad0"
    },
    "gluttony": {
     "name": "Bạo Thực",
     "type": "unique",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "absorb:orc_disaster_geld",
     "description": "Tiến hoá của Bạo Thực Giả: Thôn Phệ từ ≤25% HP, hồi thêm 10%.",
     "icon": "🍖",
     "color": "#a03a3a"
    },
    "raphael": {
     "name": "Raphael — Trí Tuệ Chi Vương",
     "type": "unique",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "story:5-3",
     "description": "Hồi chiêu mọi kỹ năng −15%.",
     "icon": "🧠",
     "color": "#3a9ad0"
    },
    "beelzebuth": {
     "name": "Beelzebuth — Bạo Thực Chi Vương",
     "type": "unique",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "story:5-3",
     "description": "Thôn Phệ cả Boss mạnh, hồi thêm 10%.",
     "icon": "🌀",
     "color": "#7a1a5a"
    },
    "uriel": {
     "name": "Uriel — Thệ Ước Chi Vương",
     "type": "unique",
     "form": "any",
     "element": "none",
     "mpCost": 0,
     "cooldown": 0,
     "power": 0,
     "source": "ultimate:uriel",
     "description": "Tuyệt Đối Phòng Ngự: giảm sát thương nhận (nâng cấp ở Mê Cung).",
     "icon": "🛡",
     "color": "#e0c060"
    }
   },
   "classBranches": {
    "_note": "Nhánh nghề (GameState.classBranch). [HOOK BƯỚC 2+] mở khi đạt cấp/cờ cốt truyện.",
    "sage": {
     "name": "Hiền Giả Ma Pháp",
     "unlockLevel": 10,
     "bonus": {
      "mpMax": 30,
      "skillPower": 0.15
     }
    },
    "swordsman": {
     "name": "Kiếm Sĩ Tempest",
     "unlockLevel": 10,
     "bonus": {
      "atk": 6,
      "attackSpeed": 0.1
     }
    },
    "devourer": {
     "name": "Kẻ Thôn Phệ",
     "unlockLevel": 10,
     "bonus": {
      "absorbChance": 0.15,
      "hpMax": 20
     }
    }
   }
  },
  "stages": {
   "_schema": {
    "theme": "jura | cave — bộ tile trong tilesets.json",
    "floors": "Số tầng của ải. Mỗi tầng = 1 map sinh ngẫu nhiên",
    "rooms": "[min, max] tổng số phòng mỗi tầng (gồm phòng đầu, phòng chiến đấu, 1 phòng phụ có Rương Báu)",
    "prologue": "true → phòng đầu tầng 1 là Phòng Phong Ấn (cave_prop_seal_rune + Veldora)",
    "exitRequiresFlag": "Cổng chuyển tầng ở tầng 1 khoá đến khi có cờ này",
    "boss": "Boss xuất hiện ở phòng cuối của tầng cuối",
    "onClear": "setFlags · companion · unlockChapter · cutscene (chỉ lần đầu) · reward · grantSkills · announce (thông báo Đại Hiền Giả)",
    "objectives": "Mục tiêu ải (HUD): devour_prop (Thôn Phệ vật thể) · flag · skill · event · chest · boss · waves · protect. optional=true → không chặn cổng thoát. Cổng 'Hoàn Thành Ải' mở khi mọi mục tiêu bắt buộc xong",
    "mode": "defense = đấu trường 1 phòng, quái đến theo 'waves'; protect = đồng minh có HP cần bảo vệ (chết → thất bại)",
    "monsterScale": "Hệ số máu/công của quái trong ải (độ khó theo Lv đề nghị)",
    "ch3_6": "Bước 7: thêm allies (đồng minh chiến đấu, không gây thất bại), survive (giây sinh tồn), escape (mục tiêu tới cổng), requiresFlags (cờ cần có để mở ải), onClear.companions (thêm nhiều đồng hành), onClear.title"
   },
   "version": 1,
   "chapters": {
    "1": {
     "title": "Chương 1 — Hang Động Phong Ấn & Làng Goblin",
     "stages": [
      {
       "id": "1-0",
       "name": "Tỉnh Giấc Trong Hang (Hướng Dẫn)",
       "theme": "cave",
       "floors": 1,
       "rooms": [
        3,
        3
       ],
       "recommendedLevel": 1,
       "monsterScale": 0.5,
       "prologue": true,
       "tutorial": true,
       "devourProps": true,
       "monsters": [
        "black_spider"
       ],
       "intro": [
        {
         "speaker": "great_sage",
         "text": "《Thông báo. Kỹ năng \"Cảm Thụ Ma Lực\" đã kích hoạt. Cá thể có thể cảm nhận cảnh vật xung quanh.》"
        },
        {
         "speaker": "rimuru",
         "text": "Ồ! Mình... nhìn thấy được rồi! Đây là một hang động rộng thênh thang.",
         "side": "left"
        },
        {
         "speaker": "great_sage",
         "text": "《Đề xuất: dùng \"Bạo Thực Giả\" Thôn Phệ thảo dược Hipokute và Đá Ma Thạch xung quanh để tích trữ vật liệu.》"
        },
        {
         "speaker": "rimuru",
         "text": "Lại gần rồi bấm [!] Thôn Phệ hả... Được, thử xem!",
         "side": "left"
        }
       ],
       "grantOnEnter": [
        "magic_sense"
       ],
       "objectives": [
        {
         "id": "herbs",
         "type": "devour_prop",
         "text": "Thôn Phệ 3 bụi Thảo dược Hipokute",
         "props": [
          "cave_prop_hipokute"
         ],
         "count": 3
        },
        {
         "id": "ore",
         "type": "devour_prop",
         "text": "Thôn Phệ 2 Đá Ma Thạch",
         "props": [
          "cave_prop_magisteel_cyan",
          "cave_prop_magisteel_purple"
         ],
         "count": 2
        },
        {
         "id": "veldora",
         "type": "flag",
         "text": "Gặp kẻ bị phong ấn trong Kết Giới Vô Hạn",
         "flag": "veldoraAbsorbed"
        }
       ],
       "veldoraGate": [
        "herbs",
        "ore"
       ],
       "onClear": {
        "setFlags": {
         "stage_1_0": true
        },
        "reward": {
         "gold": 30,
         "magicules": 20
        }
       }
      },
      {
       "id": "1-1",
       "name": "Lối Đi Hang Sâu",
       "theme": "cave",
       "floors": 2,
       "rooms": [
        3,
        4
       ],
       "recommendedLevel": 2,
       "monsterScale": 0.8,
       "requires": "1-0",
       "monsters": [
        "black_serpent",
        "black_spider"
       ],
       "intro": [
        {
         "speaker": "great_sage",
         "text": "《Phát hiện ma vật: Rắn Độc Đen, Nhện Đen. Khi kẻ địch còn ≤20% HP, Thôn Phệ (E) để phân tích kỹ năng của chúng.》"
        }
       ],
       "objectives": [
        {
         "id": "poison",
         "type": "skill",
         "text": "Thôn Phệ Rắn Độc Đen → học Hơi Thở Độc",
         "skill": "poison_breath",
         "optional": true
        },
        {
         "id": "steel",
         "type": "skill",
         "text": "Thôn Phệ Nhện Đen → học Tơ Thép",
         "skill": "steel_thread",
         "optional": true
        },
        {
         "id": "clear",
         "type": "clear",
         "text": "Dọn sạch lối đi tới tầng sâu"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_1_1": true
        },
        "reward": {
         "gold": 60,
         "magicules": 30
        }
       }
      },
      {
       "id": "1-2",
       "name": "Hầm Mỏ Ma Tinh Thạch",
       "theme": "cave",
       "floors": 2,
       "rooms": [
        4,
        4
       ],
       "recommendedLevel": 4,
       "monsterScale": 1,
       "requires": "1-1",
       "lakeEvent": true,
       "monsters": [
        "evil_centipede",
        "black_spider",
        "black_serpent"
       ],
       "intro": [
        {
         "speaker": "rimuru",
         "text": "Chỗ này toàn tinh thể ma lực phát sáng... đẹp ghê.",
         "side": "left"
        },
        {
         "speaker": "great_sage",
         "text": "《Phát hiện nguồn nước ngầm phía trước. Đề xuất: điều tra.》"
        }
       ],
       "objectives": [
        {
         "id": "lake",
         "type": "flag",
         "text": "Điều tra hồ nước ngầm",
         "flag": "waterBladeLearned"
        },
        {
         "id": "chest",
         "type": "chest",
         "text": "Nhặt trang bị Khế Ước đầu tiên (Rương Báu)"
        },
        {
         "id": "centi",
         "type": "skill",
         "text": "Thôn Phệ Rết Khổng Lồ → học Hơi Thở Tê Liệt",
         "skill": "paralyzing_breath",
         "optional": true
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_1_2": true
        },
        "reward": {
         "gold": 90,
         "magicules": 40
        }
       }
      },
      {
       "id": "1-3",
       "name": "Cửa Hang Phong Ấn",
       "theme": "cave",
       "floors": 1,
       "rooms": [
        3,
        3
       ],
       "recommendedLevel": 6,
       "monsterScale": 1.15,
       "requires": "1-2",
       "monsters": [
        "evil_centipede",
        "black_serpent"
       ],
       "boss": "armorsaurus_king",
       "intro": [
        {
         "speaker": "great_sage",
         "text": "《Cảnh báo: phản ứng ma lực cỡ lớn ở cửa hang — Armorsaurus. Đòn Húc Thẳng và Đập Đất có vùng đỏ báo trước, hãy dùng Dash (Space) để né.》"
        }
       ],
       "objectives": [
        {
         "id": "boss",
         "type": "boss",
         "text": "Hạ Armorsaurus Vương"
        },
        {
         "id": "iron",
         "type": "skill",
         "text": "Thôn Phệ Armorsaurus → học Giáp Thép",
         "skill": "iron_body",
         "optional": true
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_1_3": true,
         "leftCave": true
        },
        "cutscene": "village_arrival",
        "reward": {
         "gold": 150,
         "magicules": 60
        }
       }
      },
      {
       "id": "1-4",
       "name": "Huyết Chiến Làng Goblin",
       "theme": "jura",
       "floors": 1,
       "rooms": [
        1,
        1
       ],
       "recommendedLevel": 8,
       "monsterScale": 1.3,
       "requires": "1-3",
       "mode": "defense",
       "monsters": [
        "direwolf"
       ],
       "boss": "direwolf_leader",
       "waves": [
        {
         "direwolf": 4
        },
        {
         "direwolf": 6
        },
        {
         "direwolf": 5,
         "boss": "direwolf_leader"
        }
       ],
       "villagers": [
        "goblin_villager_1",
        "goblin_villager_2",
        "goblin_villager_3"
       ],
       "intro": [
        {
         "speaker": "rigurd",
         "text": "Bầy Sói Nha Lang tới rồi! Rimuru-sama, xin hãy bảo vệ làng!",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Mọi người lùi vào sau hàng rào! Để ta lo.",
         "side": "left"
        }
       ],
       "objectives": [
        {
         "id": "waves",
         "type": "waves",
         "text": "Đẩy lùi 3 đợt Sói Nha Lang"
        },
        {
         "id": "boss",
         "type": "boss",
         "text": "Hạ Thủ Lĩnh Nha Lang"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_1_4": true,
         "direwolvesDefeated": true,
         "rangaRecruited": true,
         "gobtaRecruited": true,
         "chapter1Cleared": true
        },
        "companion": "ranga",
        "unlockChapter": 2,
        "chapterCleared": 1,
        "cutscene": "naming_day",
        "reward": {
         "gold": 300,
         "magicules": 150
        }
       }
      }
     ],
     "levels": "Lv 1–10"
    },
    "2": {
     "title": "Chương 2 — Vương Quốc Người Lùn & Ngọn Lửa Định Mệnh",
     "stages": [
      {
       "id": "2-1",
       "name": "Hầm Mỏ Dwargon",
       "theme": "dwarf_mine",
       "floors": 2,
       "rooms": [
        4,
        4
       ],
       "recommendedLevel": 11,
       "monsterScale": 2,
       "monsters": [
        "magic_bat",
        "evil_centipede",
        "black_spider"
       ],
       "intro": [
        {
         "speaker": "kaijin",
         "text": "Ai đó? ...Một Slime biết nói? Hầm mỏ này đầy Dơi Ma Tố, cẩn thận đấy!",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Ta tìm thợ rèn giỏi để đưa về làng. Dọn quái giúp ông trước đã.",
         "side": "left"
        }
       ],
       "objectives": [
        {
         "id": "clear",
         "type": "clear",
         "text": "Dọn sạch Hầm Mỏ Dwargon"
        },
        {
         "id": "bat",
         "type": "skill",
         "text": "Thôn Phệ Dơi Ma Tố → học Sóng Siêu Âm",
         "skill": "ultrasonic_wave",
         "optional": true
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_2_1": true,
         "visitedDwargon": true,
         "dwarvesRecruited": true,
         "vestaMet": true,
         "forgeUnlocked": true
        },
        "cutscene": "dwargon_recruit",
        "reward": {
         "gold": 300,
         "magicules": 120
        }
       }
      },
      {
       "id": "2-2",
       "name": "Bìa Rừng Rực Cháy",
       "theme": "jura_burning",
       "floors": 1,
       "rooms": [
        1,
        1
       ],
       "recommendedLevel": 14,
       "monsterScale": 2.4,
       "requires": "2-1",
       "mode": "defense",
       "monsters": [
        "giant_ant"
       ],
       "waves": [
        {
         "giant_ant": 5
        },
        {
         "giant_ant": 7
        },
        {
         "giant_ant": 8
        }
       ],
       "protect": {
        "character": "shizue",
        "hp": 420,
        "atk": 22
       },
       "intro": [
        {
         "speaker": "kabal",
         "text": "Á á á! Kiến Khổng Lồ! Cả bầy luôn!",
         "side": "right"
        },
        {
         "speaker": "shizue",
         "text": "Mọi người ở sau lưng tôi... Nhóc Slime kia, cậu giúp chúng tôi chứ?",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Đương nhiên! Chị cứ đứng giữa, để ta chặn bầy kiến.",
         "side": "left"
        }
       ],
       "objectives": [
        {
         "id": "waves",
         "type": "waves",
         "text": "Đẩy lùi 3 đợt Kiến Khổng Lồ"
        },
        {
         "id": "protect",
         "type": "protect",
         "text": "Bảo vệ Shizue Izawa (không để HP về 0)"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_2_2": true,
         "shizueMet": true
        },
        "cutscene": "shizue_meet",
        "reward": {
         "gold": 350,
         "magicules": 150
        }
       }
      },
      {
       "id": "2-3",
       "name": "Ngọn Lửa Mất Kiểm Soát",
       "theme": "jura_burning",
       "floors": 1,
       "rooms": [
        4,
        4
       ],
       "recommendedLevel": 17,
       "monsterScale": 2.8,
       "requires": "2-2",
       "monsters": [
        "lesser_fire_spirit"
       ],
       "boss": "ifrit",
       "intro": [
        {
         "speaker": "great_sage",
         "text": "《Cảnh báo: Tinh Linh Thượng Vị \"Ifrit\" đã thoát khỏi kiểm soát của Shizue. Giai đoạn 2 (≤50% HP) sẽ triệu hồi Phân Thân Hỏa Ngục.》"
        },
        {
         "speaker": "rimuru",
         "text": "Thứ lửa này... thân Slime toàn nước thì có lợi thế đấy!",
         "side": "left"
        }
       ],
       "objectives": [
        {
         "id": "boss",
         "type": "boss",
         "text": "Quyết chiến Tinh Linh Lửa Ifrit"
        },
        {
         "id": "ifritSkill",
         "type": "skill",
         "text": "Thôn Phệ Ifrit → học Thao Túng Hỏa Diễm",
         "skill": "flame_manipulation",
         "optional": true
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_2_3": true,
         "humanFormUnlocked": true,
         "chapter2Cleared": true,
         "shizuWish": true
        },
        "grantSkills": [
         "dark_flame"
        ],
        "grantGear": {
         "base": "anti_magic_mask",
         "rarity": "god",
         "fixed": "sage_aegis"
        },
        "unlockChapter": 3,
        "chapterCleared": 2,
        "cutscene": "shizu_wish",
        "reward": {
         "gold": 600,
         "magicules": 300
        },
        "announce": "Đã mở khoá Nhân Dạng Rimuru · Mặt Nạ Kháng Ma · Hắc Viêm!"
       }
      }
     ],
     "levels": "Lv 11–20"
    },
    "3": {
     "title": "Chương 3 — Loạn Lạc Đại Ngàn",
     "levels": "Lv 21–32",
     "stages": [
      {
       "id": "3-1",
       "name": "Đụng Độ Đại Quỷ",
       "theme": "jura",
       "floors": 1,
       "rooms": [
        3,
        4
       ],
       "recommendedLevel": 21,
       "monsterScale": 3.2,
       "boss": "ogre_prince",
       "intro": [
        {
         "speaker": "benimaru",
         "text": "Lũ Ma Nhân đã đốt làng ta... Ngươi! Ngươi mang mặt nạ của bọn chúng!",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Khoan, hiểu lầm rồi! ...Không nghe à? Vậy đành đánh cho tỉnh vậy.",
         "side": "left"
        }
       ],
       "monsters": [
        "direwolf",
        "giant_ant"
       ],
       "objectives": [
        {
         "id": "boss",
         "type": "boss",
         "text": "Khuất phục Thủ Lĩnh Đại Quỷ (Benimaru)"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_3_1": true,
         "metOgres": true
        },
        "cutscene": "ogre_clash",
        "reward": {
         "gold": 500,
         "magicules": 400
        }
       }
      },
      {
       "id": "3-2",
       "name": "Liên Minh Đầm Lầy",
       "theme": "jura",
       "floors": 1,
       "rooms": [
        1,
        1
       ],
       "recommendedLevel": 24,
       "monsterScale": 3.5,
       "requires": "3-1",
       "requiresFlags": [
        "contract_benimaru"
       ],
       "mode": "defense",
       "waves": [
        {
         "orc_soldier": 6
        },
        {
         "orc_soldier": 6,
         "orc_shaman": 3
        },
        {
         "orc_soldier": 5,
         "high_orc": 3,
         "orc_shaman": 2
        }
       ],
       "allies": [
        {
         "character": "gabiru",
         "hp": 900,
         "atk": 40
        },
        {
         "character": "treyni",
         "hp": 700,
         "atk": 34
        }
       ],
       "intro": [
        {
         "speaker": "gabiru",
         "text": "Ta, Gabiru vĩ đại, sẽ cho lũ Orc biết tay! ...Ngài Rimuru, yểm trợ ta nhé!",
         "side": "right"
        },
        {
         "speaker": "treyni",
         "text": "Thụ Yêu Tinh của Rừng Jura xin kết minh với ngài, Rimuru-sama.",
         "side": "right"
        }
       ],
       "monsters": [
        "orc_soldier",
        "orc_shaman"
       ],
       "objectives": [
        {
         "id": "waves",
         "type": "waves",
         "text": "Cùng Gabiru & Treyni đẩy lùi 3 đợt quân Orc"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_3_2": true,
         "lizardAlliance": true
        },
        "cutscene": "swamp_alliance",
        "reward": {
         "gold": 600,
         "magicules": 300
        }
       },
       "lockedText": "Đặt Tên Benimaru ở Khu Đồng Hành"
      },
      {
       "id": "3-3",
       "name": "Tiền Tuyến Orc",
       "theme": "jura",
       "floors": 2,
       "rooms": [
        3,
        4
       ],
       "recommendedLevel": 27,
       "monsterScale": 3.8,
       "requires": "3-2",
       "intro": [
        {
         "speaker": "souei",
         "text": "Thuộc hạ đã trinh sát: đội quân Orc đông tới 200.000, đang tiến về đầm lầy.",
         "side": "right"
        }
       ],
       "monsters": [
        "orc_soldier",
        "high_orc",
        "orc_shaman"
       ],
       "objectives": [
        {
         "id": "clear",
         "type": "clear",
         "text": "Đột phá tiền tuyến quân Orc"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_3_3": true
        },
        "reward": {
         "gold": 700,
         "magicules": 350
        }
       }
      },
      {
       "id": "3-4",
       "name": "Orc Disaster Geld",
       "theme": "jura_burning",
       "floors": 1,
       "rooms": [
        3,
        3
       ],
       "recommendedLevel": 30,
       "monsterScale": 4.2,
       "requires": "3-3",
       "intro": [
        {
         "speaker": "great_sage",
         "text": "《Cảnh báo: Orc Disaster có kỹ năng \"Bạo Thực\" — hút xác đồng loại để hồi phục. Đề xuất: hạ quân Orc tránh xa hắn.》"
        }
       ],
       "monsters": [
        "orc_soldier",
        "high_orc"
       ],
       "objectives": [
        {
         "id": "boss",
         "type": "boss",
         "text": "Hạ Orc Disaster Geld (đừng để hắn Hút Xác hồi máu)"
        },
        {
         "id": "glut",
         "type": "skill",
         "text": "Thôn Phệ Geld → tiến hoá Bạo Thực",
         "skill": "gluttony",
         "optional": true
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_3_4": true,
         "geldRecruited": true,
         "chapter3Cleared": true,
         "gabiruEvolved": true
        },
        "grantSkills": [
         "gluttony"
        ],
        "unlockChapter": 4,
        "chapterCleared": 3,
        "cutscene": "geld_end",
        "reward": {
         "gold": 1200,
         "magicules": 800
        },
        "announce": "Đã mở Bạo Thực · Đặt Tên Geld ở Khu Đồng Hành"
       },
       "boss": "orc_disaster_geld"
      }
     ]
    },
    "4": {
     "title": "Chương 4 — Milim & Charybdis",
     "levels": "Lv 33–42",
     "stages": [
      {
       "id": "4-1",
       "name": "Thử Thách Của Milim",
       "theme": "jura",
       "floors": 1,
       "rooms": [
        1,
        1
       ],
       "recommendedLevel": 33,
       "monsterScale": 4.5,
       "mode": "defense",
       "survive": 60,
       "waves": [
        {
         "boss": "milim_trial"
        }
       ],
       "intro": [
        {
         "speaker": "milim",
         "text": "Ta là Milim Nava, Ma Vương! Nghe nói ngươi mạnh lắm — thử đỡ đòn của ta xem nào! Wahaha!",
         "side": "right"
        },
        {
         "speaker": "great_sage",
         "text": "《Cảnh báo: không thể đánh bại cá thể này. Đề xuất: né tránh và cầm cự 60 giây.》"
        }
       ],
       "monsters": [],
       "objectives": [
        {
         "id": "survive",
         "type": "survive",
         "text": "Sống sót trước Milim Nava (60 giây)"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_4_1": true,
         "milimVisited": true,
         "milimFriend": true
        },
        "cutscene": "milim_honey",
        "reward": {
         "gold": 800,
         "magicules": 500
        }
       }
      },
      {
       "id": "4-2",
       "name": "Bạo Phong Charybdis",
       "theme": "jura",
       "floors": 1,
       "rooms": [
        3,
        3
       ],
       "recommendedLevel": 37,
       "monsterScale": 4.9,
       "requires": "4-1",
       "intro": [
        {
         "speaker": "great_sage",
         "text": "《Charybdis được bảo vệ bởi khiên phản phép — kỹ năng sẽ bị phản ngược. Phá huỷ các vệ tinh Megalodon trước.》"
        }
       ],
       "monsters": [
        "megalodon"
       ],
       "objectives": [
        {
         "id": "boss",
         "type": "boss",
         "text": "Hạ Bạo Phong Charybdis (phá 4 Megalodon để tắt khiên phản phép)"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_4_2": true,
         "charybdisDown": true,
         "fullPotion": true,
         "chapter4Cleared": true
        },
        "grantSkills": [
         "black_lightning"
        ],
        "unlockChapter": 5,
        "chapterCleared": 4,
        "cutscene": "charybdis_end",
        "reward": {
         "gold": 1500,
         "magicules": 1000
        },
        "announce": "Đã mở Hắc Lôi · Công thức Full Potion của Vesta"
       },
       "boss": "charybdis"
      }
     ]
    },
    "5": {
     "title": "Chương 5 — Falmuth & Ma Vương Thức Tỉnh",
     "levels": "Lv 43–54",
     "stages": [
      {
       "id": "5-1",
       "name": "Phục Kích Hinata",
       "theme": "jura",
       "floors": 1,
       "rooms": [
        1,
        1
       ],
       "recommendedLevel": 43,
       "monsterScale": 5.5,
       "mode": "defense",
       "escape": true,
       "waves": [
        {
         "boss": "hinata"
        }
       ],
       "grantOnEnter": [
        "clone_decoy"
       ],
       "intro": [
        {
         "speaker": "hinata",
         "text": "Rimuru Tempest. Ngươi là ma vật đã giết Shizu-sensei. Ta sẽ không để ngươi sống.",
         "side": "right"
        },
        {
         "speaker": "great_sage",
         "text": "《Cảnh báo: Hinata có \"Disintegration\" — không thể thắng. Đề xuất: dùng kỹ năng Phân Thân (ô kỹ năng) đánh lạc hướng rồi thoát qua cổng.》"
        }
       ],
       "monsters": [
        "falmuth_soldier"
       ],
       "objectives": [
        {
         "id": "decoy",
         "type": "flag",
         "text": "Dùng Phân Thân đánh lạc hướng Hinata",
         "flag": "hinataDecoyUsed"
        },
        {
         "id": "escape",
         "type": "escape",
         "text": "Thoát khỏi vòng vây (tới cổng)"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_5_1": true,
         "hinataEscaped": true
        },
        "cutscene": "hinata_escape",
        "reward": {
         "gold": 1000,
         "magicules": 600
        }
       }
      },
      {
       "id": "5-2",
       "name": "Phản Công Falmuth",
       "theme": "jura_burning",
       "floors": 1,
       "rooms": [
        1,
        1
       ],
       "recommendedLevel": 47,
       "monsterScale": 6,
       "requires": "5-1",
       "mode": "defense",
       "grantOnEnter": [
        "megiddo"
       ],
       "waves": [
        {
         "falmuth_soldier": 8
        },
        {
         "falmuth_soldier": 6,
         "falmuth_knight": 4
        },
        {
         "falmuth_knight": 5,
         "falmuth_mage": 5
        }
       ],
       "intro": [
        {
         "speaker": "rimuru",
         "text": "Shion... Gobta... Họ đã giết người của ta. Đại Hiền Giả, tính toán cho ta.",
         "side": "left"
        },
        {
         "speaker": "great_sage",
         "text": "《Đã tính toán. Kỹ năng \"Thần Chi Nộ (Megiddo)\": hội tụ ánh sáng qua giọt nước, xuyên thủng mọi mục tiêu.》"
        }
       ],
       "monsters": [
        "falmuth_soldier",
        "falmuth_knight",
        "falmuth_mage"
       ],
       "objectives": [
        {
         "id": "waves",
         "type": "waves",
         "text": "Dùng Thần Chi Nộ (Megiddo) quét sạch 3 đợt quân Falmuth"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_5_2": true
        },
        "reward": {
         "gold": 2000,
         "magicules": 1500
        }
       }
      },
      {
       "id": "5-3",
       "name": "Đại Pháp Sư Razen",
       "theme": "jura_burning",
       "floors": 1,
       "rooms": [
        3,
        3
       ],
       "recommendedLevel": 51,
       "monsterScale": 6.5,
       "requires": "5-2",
       "boss": "razen",
       "monsters": [
        "falmuth_knight",
        "falmuth_mage"
       ],
       "objectives": [
        {
         "id": "boss",
         "type": "boss",
         "text": "Hạ Đại Pháp Sư Razen"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_5_3": true,
         "trueDemonLord": true,
         "raphael": true,
         "harvestFestival": true,
         "veldoraFreed": true,
         "contract_diablo": true,
         "chapter5Cleared": true
        },
        "grantSkills": [
         "raphael",
         "beelzebuth"
        ],
        "companion": "diablo",
        "companions": [
         "veldora"
        ],
        "unlockChapter": 6,
        "chapterCleared": 5,
        "cutscene": "harvest_festival",
        "reward": {
         "gold": 3000,
         "magicules": 3000
        },
        "announce": "Tiến hoá Chân Ma Vương! Raphael · Diablo · Veldora — mở Nhánh Thức Tỉnh thứ 6"
       }
      }
     ]
    },
    "6": {
     "title": "Chương 6 — Dạ Tiệc Walpurgis",
     "levels": "Lv 55–60",
     "stages": [
      {
       "id": "6-1",
       "name": "Công Thành Clayman",
       "theme": "cave",
       "floors": 2,
       "rooms": [
        4,
        4
       ],
       "recommendedLevel": 55,
       "monsterScale": 7,
       "intro": [
        {
         "speaker": "benimaru",
         "text": "Quân ta đã bao vây thành của Clayman. Xin ngài ra lệnh, Rimuru-sama!",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Tiến lên! Ta sẽ tới Walpurgis gặp hắn sau.",
         "side": "left"
        }
       ],
       "monsters": [
        "clayman_puppet",
        "demon_marionette"
       ],
       "objectives": [
        {
         "id": "clear",
         "type": "clear",
         "text": "Phá thành trì của Clayman"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_6_1": true
        },
        "reward": {
         "gold": 3000,
         "magicules": 2000
        }
       }
      },
      {
       "id": "6-2",
       "name": "Dạ Tiệc Walpurgis",
       "theme": "cave",
       "floors": 1,
       "rooms": [
        3,
        3
       ],
       "recommendedLevel": 58,
       "monsterScale": 8,
       "requires": "6-1",
       "boss": "clayman",
       "intro": [
        {
         "speaker": "clayman",
         "text": "Một con Slime hạ đẳng dám bước vào Walpurgis? Ta sẽ biến ngươi thành con rối!",
         "side": "right"
        },
        {
         "speaker": "milim",
         "text": "...",
         "side": "right"
        },
        {
         "speaker": "rimuru",
         "text": "Clayman. Ngươi đã thao túng Milim và hại người của ta. Kết thúc ở đây thôi.",
         "side": "left"
        }
       ],
       "monsters": [
        "clayman_puppet"
       ],
       "objectives": [
        {
         "id": "boss",
         "type": "boss",
         "text": "Đánh bại Clayman Thức Tỉnh tại Hội Nghị Walpurgis"
        }
       ],
       "onClear": {
        "setFlags": {
         "stage_6_2": true,
         "octagram": true,
         "chapter6Cleared": true
        },
        "title": "Bát Tinh Ma Vương",
        "unlockChapter": 7,
        "chapterCleared": 6,
        "cutscene": "walpurgis_end",
        "reward": {
         "gold": 6000,
         "magicules": 5000
        },
        "announce": "Danh hiệu: Bát Tinh Ma Vương (Octagram) · Cổng Mê Cung Endgame đã mở!"
       }
      }
     ]
    },
    "7": {
     "title": "Chương 7 — Lễ Hội Tempest",
     "stages": []
    },
    "8": {
     "title": "Chương 8 — Mê Cung Ramiris",
     "stages": []
    }
   }
  },
  "tilesets": {
   "_schema": {
    "tileSize": "Lưới cơ sở 16×16 px (vẽ ×3 = 48 px/ô)",
    "layers": "L0 nền (floor/water) · L1 tường 2.5D + vật thể + rương · L2 nhân vật Y-sort · L3 VFX/ánh sáng/chấm dẫn đường",
    "tiles.file": "Tuỳ chọn: đường dẫn PNG thật. Bỏ trống → TileArt tự vẽ pixel-art thủ tục theo đúng ID (luôn chạy được)",
    "tiles.size": "[w, h] px của ảnh; footprint [fw, fh] = số ô chiếm chỗ (neo đáy-giữa)",
    "tiles.destructible": "true → trúng đòn mất hp; hết hp đổi sang 'broken' + bung mảnh vụn 'debris' + rơi 'drops'",
    "drops": "type: gold | magicule | heal ; amount [min,max] ; chance 0..1",
    "light": "Nguồn sáng ở lớp L3: color, radius (px màn hình)"
   },
   "version": 1,
   "tileSize": 16,
   "themes": {
    "jura": {
     "name": "Rừng Jura",
     "floor": [
      "jura_floor_grass_0",
      "jura_floor_grass_1",
      "jura_floor_grass_2"
     ],
     "floorWeights": [
      6,
      3,
      1
     ],
     "wallTop": "jura_wall_hedge_top",
     "wallFront": "jura_wall_hedge_front",
     "water": null,
     "void": "#1d2f2a",
     "ambientDark": 0.03,
     "props": {
      "destructible": [
       "jura_prop_crate",
       "jura_prop_jar"
      ],
      "solid": [
       "jura_prop_stump",
       "jura_prop_moss_rock"
      ],
      "decor": [
       "jura_prop_flower",
       "jura_prop_flower",
       "jura_prop_herb"
      ]
     },
     "chest": "jura_prop_chest_closed",
     "portal": "jura_portal_next"
    },
    "cave": {
     "name": "Hang Veldora",
     "floor": [
      "cave_floor_stone_0",
      "cave_floor_stone_1"
     ],
     "floorWeights": [
      3,
      2
     ],
     "floorAccent": "cave_floor_flagstone",
     "wallTop": "cave_wall_cliff_top",
     "wallFront": "cave_wall_cliff_front",
     "water": "cave_floor_water",
     "void": "#07070d",
     "ambientDark": 0.38,
     "props": {
      "destructible": [
       "cave_prop_magisteel_cyan",
       "cave_prop_magisteel_purple",
       "jura_prop_jar"
      ],
      "solid": [
       "cave_prop_stalagmite"
      ],
      "decor": [
       "cave_prop_hipokute",
       "cave_prop_magisteel_ore"
      ]
     },
     "prologueProp": "cave_prop_seal_rune",
     "chest": "jura_prop_chest_closed",
     "portal": "jura_portal_next"
    },
    "village": {
     "name": "Làng Tempest",
     "void": "#1d2f2a",
     "ambientDark": 0
    },
    "jura_burning": {
     "name": "Bìa Rừng Rực Cháy",
     "floor": [
      "jura_floor_grass_0",
      "jura_floor_grass_1",
      "jura_floor_grass_2"
     ],
     "floorWeights": [
      6,
      3,
      1
     ],
     "wallTop": "jura_wall_hedge_top",
     "wallFront": "jura_wall_hedge_front",
     "water": null,
     "void": "#1a0c06",
     "ambientDark": 0.12,
     "props": {
      "destructible": [
       "jura_prop_crate",
       "jura_prop_jar"
      ],
      "solid": [
       "jura_prop_stump",
       "jura_prop_moss_rock"
      ],
      "decor": [
       "jura_prop_flower",
       "jura_prop_flower",
       "jura_prop_herb"
      ]
     },
     "chest": "jura_prop_chest_closed",
     "portal": "jura_portal_next",
     "tint": "rgba(255,90,20,0.10)",
     "embers": true
    },
    "dwarf_mine": {
     "name": "Hầm Mỏ Dwargon",
     "floor": [
      "cave_floor_stone_0",
      "cave_floor_stone_1"
     ],
     "floorWeights": [
      3,
      2
     ],
     "floorAccent": "cave_floor_flagstone",
     "wallTop": "cave_wall_cliff_top",
     "wallFront": "cave_wall_cliff_front",
     "water": "cave_floor_water",
     "void": "#07070d",
     "ambientDark": 0.3,
     "props": {
      "destructible": [
       "cave_prop_magisteel_cyan",
       "cave_prop_magisteel_purple",
       "jura_prop_crate"
      ],
      "solid": [
       "cave_prop_stalagmite"
      ],
      "decor": [
       "cave_prop_magisteel_ore",
       "cave_prop_magisteel_ore",
       "cave_prop_hipokute"
      ]
     },
     "prologueProp": "cave_prop_seal_rune",
     "chest": "jura_prop_chest_closed",
     "portal": "jura_portal_next"
    }
   },
   "tiles": {
    "jura_floor_grass_0": {
     "kind": "floor"
    },
    "jura_floor_grass_1": {
     "kind": "floor"
    },
    "jura_floor_grass_2": {
     "kind": "floor"
    },
    "jura_wall_hedge_top": {
     "kind": "wall"
    },
    "jura_wall_hedge_front": {
     "kind": "wall"
    },
    "jura_prop_crate": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": true,
     "destructible": true,
     "hp": 2,
     "broken": "jura_prop_crate_broken",
     "debris": [
      "#9a6a3a",
      "#7a5230",
      "#c08850"
     ],
     "drops": [
      {
       "type": "gold",
       "amount": [
        2,
        6
       ],
       "chance": 0.7
      },
      {
       "type": "heal",
       "amount": [
        10,
        10
       ],
       "chance": 0.15
      }
     ]
    },
    "jura_prop_crate_broken": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "jura_prop_jar": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": true,
     "destructible": true,
     "hp": 1,
     "broken": "jura_prop_jar_broken",
     "debris": [
      "#b0603a",
      "#d08050",
      "#7a3a22"
     ],
     "drops": [
      {
       "type": "gold",
       "amount": [
        1,
        4
       ],
       "chance": 0.5
      },
      {
       "type": "magicule",
       "amount": [
        2,
        5
       ],
       "chance": 0.35
      },
      {
       "type": "heal",
       "amount": [
        8,
        8
       ],
       "chance": 0.2
      }
     ]
    },
    "jura_prop_jar_broken": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "jura_prop_stump": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": true
    },
    "jura_prop_flower": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "jura_prop_moss_rock": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": true
    },
    "jura_prop_chest_closed": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": true,
     "interact": "chest",
     "opened": "jura_prop_chest_open",
     "loot": {
      "gold": [
       25,
       60
      ],
      "magicules": [
       10,
       25
      ],
      "itemPool": [
       "healing_potion",
       "magic_potion",
       "spider_silk_hood",
       "wolf_fur_boots",
       "goblin_dagger",
       "goblin_spear"
      ]
     },
     "light": {
      "color": "255,220,120",
      "radius": 70
     }
    },
    "jura_prop_chest_open": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": true
    },
    "jura_portal_next": {
     "kind": "portal",
     "size": [
      32,
      32
     ],
     "solid": false,
     "flat": true,
     "light": {
      "color": "120,230,255",
      "radius": 150
     }
    },
    "cave_floor_stone_0": {
     "kind": "floor"
    },
    "cave_floor_stone_1": {
     "kind": "floor"
    },
    "cave_floor_flagstone": {
     "kind": "floor"
    },
    "cave_floor_water": {
     "kind": "water"
    },
    "cave_wall_cliff_top": {
     "kind": "wall"
    },
    "cave_wall_cliff_front": {
     "kind": "wall"
    },
    "cave_prop_magisteel_cyan": {
     "kind": "prop",
     "size": [
      16,
      20
     ],
     "solid": true,
     "destructible": true,
     "hp": 3,
     "broken": "cave_prop_magisteel_cyan_broken",
     "debris": [
      "#4fd0ff",
      "#a8ecff",
      "#1c6a8a"
     ],
     "drops": [
      {
       "type": "magicule",
       "amount": [
        4,
        9
       ],
       "chance": 0.9
      },
      {
       "type": "gold",
       "amount": [
        2,
        5
       ],
       "chance": 0.4
      }
     ],
     "light": {
      "color": "80,210,255",
      "radius": 80
     }
    },
    "cave_prop_magisteel_cyan_broken": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "cave_prop_magisteel_purple": {
     "kind": "prop",
     "size": [
      16,
      20
     ],
     "solid": true,
     "destructible": true,
     "hp": 3,
     "broken": "cave_prop_magisteel_purple_broken",
     "debris": [
      "#b070ff",
      "#e0b8ff",
      "#5a2a8a"
     ],
     "drops": [
      {
       "type": "magicule",
       "amount": [
        6,
        12
       ],
       "chance": 0.9
      },
      {
       "type": "heal",
       "amount": [
        12,
        12
       ],
       "chance": 0.2
      }
     ],
     "light": {
      "color": "190,120,255",
      "radius": 80
     }
    },
    "cave_prop_magisteel_purple_broken": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "cave_prop_hipokute": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false,
     "interact": "harvest",
     "harvestItem": "hipokute_herb",
     "harvested": "cave_prop_hipokute_picked",
     "harvestVerb": "Hái"
    },
    "cave_prop_hipokute_picked": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "cave_prop_stalagmite": {
     "kind": "prop",
     "size": [
      16,
      24
     ],
     "solid": true
    },
    "cave_prop_seal_rune": {
     "kind": "prop",
     "size": [
      64,
      64
     ],
     "footprint": [
      4,
      4
     ],
     "solid": false,
     "flat": true,
     "light": {
      "color": "200,140,255",
      "radius": 200
     }
    },
    "village_grass_0": {
     "kind": "floor"
    },
    "village_grass_1": {
     "kind": "floor"
    },
    "village_path": {
     "kind": "floor"
    },
    "village_plaza": {
     "kind": "floor"
    },
    "village_water": {
     "kind": "water"
    },
    "village_wall_fence": {
     "kind": "wall"
    },
    "village_wall_fence_front": {
     "kind": "wall"
    },
    "village_tree": {
     "kind": "prop",
     "size": [
      48,
      56
     ],
     "footprint": [
      1,
      1
     ],
     "solid": true
    },
    "village_hut_straw": {
     "kind": "building",
     "size": [
      64,
      48
     ]
    },
    "village_house_wood": {
     "kind": "building",
     "size": [
      64,
      52
     ]
    },
    "hub_dungeon_gate": {
     "kind": "building",
     "size": [
      96,
      64
     ],
     "light": {
      "color": "120,230,255",
      "radius": 140
     }
    },
    "hub_quest_board": {
     "kind": "building",
     "size": [
      32,
      32
     ]
    },
    "hub_forge": {
     "kind": "building",
     "size": [
      96,
      72
     ]
    },
    "hub_alchemy": {
     "kind": "building",
     "size": [
      96,
      72
     ]
    },
    "hub_companion_den": {
     "kind": "building",
     "size": [
      96,
      64
     ]
    },
    "hub_labyrinth_gate": {
     "kind": "building",
     "size": [
      96,
      72
     ],
     "light": {
      "color": "200,120,255",
      "radius": 140
     }
    },
    "jura_prop_herb": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false,
     "interact": "harvest",
     "harvestItem": "hipokute_herb",
     "harvestVerb": "Hái",
     "harvested": "jura_prop_herb_picked"
    },
    "jura_prop_herb_picked": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "cave_prop_magisteel_ore": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false,
     "interact": "harvest",
     "harvestItem": "magic_crystal_shard",
     "harvestVerb": "Khai thác",
     "harvested": "cave_prop_magisteel_ore_mined",
     "light": {
      "color": "80,210,255",
      "radius": 50
     }
    },
    "cave_prop_magisteel_ore_mined": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false
    },
    "cave_prop_underground_lake": {
     "kind": "prop",
     "size": [
      16,
      16
     ],
     "solid": false,
     "interact": "event",
     "event": "underground_lake",
     "light": {
      "color": "90,200,255",
      "radius": 90
     }
    }
   }
  }
 }
};
