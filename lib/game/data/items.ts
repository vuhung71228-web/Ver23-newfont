import type { ItemPassive, ItemTemplate, Rarity, ShopKind } from "@/lib/game/types"
import { SHOP_RARITY_WEIGHTS } from "@/lib/game/data/rarity"

// ============================================================
// Weapons (atk / mag focused)
// ============================================================
const WEAPONS: ItemTemplate[] = [
  // Common — <= 4 chỉ số, tách bạch đồ thuần stat vs đồ nội tại chiến thuật (MOBA)
  { id: "w_shortsword", name: "Đoản Kiếm Sắt", kind: "equip", slot: "weapon", rarity: "common", stats: { atk: 10, crit: 4, critDmg: 8 }, statMult: { atk: 0.08 }, description: "Đoản kiếm rèn từ thép thô — sát thương thuần ổn định bậc Thường.", basePrice: 440 },
  { id: "w_woodbow", name: "Cung Gỗ Du", kind: "equip", slot: "weapon", rarity: "common", stats: { atk: 7, spd: 4, asp: 8 }, statMult: { atk: 0.05 }, description: "Cung làm từ gỗ du, nhẹ và xuyên giáp nhẹ — đổi sát thương thuần lấy phá giáp.", basePrice: 440, passive: { kind: "armorBreak", pct: 0.12, chance: 0.25, description: "25% xuyên giáp -12% DEF mục tiêu trong 3 lượt" } },
  { id: "w_appstaff", name: "Trượng Học Việc", kind: "equip", slot: "weapon", rarity: "common", stats: { mag: 8, res: 5 }, statMult: { mag: 0.07 }, description: "Trượng phá bùa hộ thể của học trò pháp sư — giảm MAG nhẹ để đổi lấy phá khiên.", basePrice: 480, passive: { kind: "shieldBreaker", shieldMult: 1.5, bonusVsShieldPct: 0.15, description: "Gây ×1.5 sát thương lên khiên và +15% sát thương vào mục tiêu đang có khiên" } },
  { id: "w_irondagger", name: "Đoản Chủy Thép", kind: "equip", slot: "weapon", rarity: "common", stats: { atk: 6, crit: 5, spd: 4 }, statMult: { atk: 0.06 }, description: "Chủy thủ thích khách — nhẹ công nhưng chuyên kết liễu mục tiêu thấp máu.", basePrice: 460, passive: { kind: "execute", threshold: 0.28, bonus: 0.25, description: "+25% sát thương lên kẻ địch dưới 28% HP" } },
  { id: "w_woodclub", name: "Chùy Gỗ Sồi", kind: "equip", slot: "weapon", rarity: "common", stats: { atk: 10, hp: 40 }, statMult: { atk: 0.07, hp: 0.03 }, description: "Chùy nặng đập vỡ giáp khiên mở trận.", basePrice: 440, passive: { kind: "shieldBreaker", shieldMult: 1.8, bonusVsShieldPct: 0.18, description: "Đòn đánh gây ×1.8 sát thương lên lớp khiên và +18% sát thương nếu địch có khiên" } },
  { id: "w_bonewand", name: "Pháp Trượng Bạch Cốt", kind: "equip", slot: "weapon", rarity: "common", stats: { mag: 10, crit: 4, critDmg: 6 }, statMult: { mag: 0.08 }, description: "Pháp trượng thuần phép thuật bậc Thường — chỉ số phép cao nhất không nội tại.", basePrice: 460 },
  { id: "w_bruteaxe", name: "Rìu Thiết Phá Xương", kind: "equip", slot: "weapon", rarity: "common", stats: { atk: 9, hp: 35 }, statMult: { atk: 0.06, hp: 0.03 }, description: "Rìu sắt nặng — làm chậm bước chạy địch khi đánh thường.", basePrice: 420, passive: { kind: "onHit", status: "spdDown", chance: 0.25, value: 14, turns: 2, name: "Bầm Tím", description: "25% giảm 14% SPD địch 2 lượt khi đánh thường" } },
  { id: "w_channelwand", name: "Pháp Trượng Tụ Khí", kind: "equip", slot: "weapon", rarity: "common", stats: { mag: 8, res: 5, cdr: 6 }, statMult: { mag: 0.06, res: 0.04 }, description: "Thân trượng hấp thụ nguyên khí mỗi lượt để tung chiêu sớm.", basePrice: 450, passive: { kind: "manaRegen", amount: 8, description: "+8 năng lượng mỗi lượt" } },
  { id: "w_mirrordagger", name: "Dao Gương Ảo Ảnh", kind: "equip", slot: "weapon", rarity: "common", stats: { atk: 7, crit: 4, spd: 4 }, statMult: { atk: 0.06 }, description: "Dao Gương Spellblade — sau khi dùng kỹ năng, đòn đánh thường kế được cường hóa.", basePrice: 470, passive: { kind: "spellblade", pct: 0.30, description: "Kiếm Phép: sau khi dùng kỹ năng, đòn đánh thường kế gây thêm +30% ATK/MAG sát thương" } },
  { id: "w_guardsworn", name: "Kiếm Thề Hộ Vệ", kind: "equip", slot: "weapon", rarity: "common", stats: { atk: 7, def: 6, hp: 40 }, statMult: { atk: 0.06, def: 0.05 }, description: "Kiếm của vệ binh — hy sinh một phần công kích để hồi phục bền bỉ.", basePrice: 440, passive: { kind: "regen", pct: 0.01, description: "Hồi 1% HP mỗi lượt" } },

  // Rare — Thuần stat vs Nội tại chuyên dụng (<= 4 chỉ số)
  { id: "w_steelblade", name: "Lưỡi Thép Gấp", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 18, crit: 6, critDmg: 10 }, statMult: { atk: 0.16 }, description: "Lưỡi thép cuộn xếp 32 lớp — chuẩn mực thuần sát thương vật lý bậc Hiếm.", basePrice: 1400 },
  { id: "w_arcanewand", name: "Tinh Tú Pháp Trượng", kind: "equip", slot: "weapon", rarity: "rare", stats: { mag: 18, crit: 5, critDmg: 10 }, statMult: { mag: 0.16 }, description: "Đầu trượng khảm tinh thể thiên thạch — chuẩn mực thuần pháp thuật bậc Hiếm.", basePrice: 1400 },
  { id: "w_huntbow", name: "Cung Săn Bạch Liên", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 14, spd: 7, asp: 12 }, statMult: { atk: 0.14 }, description: "Cung của thợ săn cao cấp.", basePrice: 1450, passive: { kind: "onHit", status: "bleed", chance: 0.25, value: 0.045, turns: 3, name: "Vết Cắt", description: "25% gây Chảy Máu (4.5% HP/lượt, 3 lượt) khi đánh thường" } },
  { id: "w_flameblade", name: "Lưỡi Hỏa Diệm", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 14, mag: 10 }, statMult: { atk: 0.12, mag: 0.08 }, description: "Lưỡi kiếm cháy âm ỉ.", basePrice: 1450, passive: { kind: "onHit", status: "burn", chance: 0.25, value: 0.045, turns: 2, name: "Bỏng Lửa", description: "25% gây Bỏng (4.5% HP/lượt, 2 lượt) khi đánh thường" } },
  { id: "w_venomtooth", name: "Nanh Độc Đầm Lầy", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 13, crit: 5, acc: 6 }, statMult: { atk: 0.13 }, description: "Răng tẩm độc Vết Thương Sâu — khắc chế đội hình hồi máu.", basePrice: 1480, passive: { kind: "grievousWounds", antiHealPct: 0.35, turns: 3, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 3 lượt: giảm 35% hồi máu, regen & hút máu của mục tiêu" } },
  { id: "w_thundermace", name: "Lôi Chùy Phá Quân", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 15, hp: 70 }, statMult: { atk: 0.13, hp: 0.05 }, description: "Chùy nạm sét, đôi khi giật điện.", basePrice: 1500, passive: { kind: "onHit", status: "stun", chance: 0.12, value: 1, turns: 1, name: "Choáng Sét", description: "12% gây Choáng 1 lượt khi đánh thường" } },
  { id: "w_vitalbreaker", name: "Huyết Chiến Trọng Chùy", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 15, hp: 80 }, statMult: { atk: 0.14, hp: 0.08 }, description: "Trọng chùy hút sinh khí từ kẻ ngã xuống.", basePrice: 1420, passive: { kind: "bounty", goldPerKill: 0, statBonus: "hp", bonusPerKill: 100, description: "Mỗi kill: hồi 100 HP ngay lập tức" } },
  { id: "w_resonancebow", name: "Nỏ Cộng Hưởng Cơ Học", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 12, asp: 14, crit: 4 }, statMult: { atk: 0.12 }, description: "Mũi tên xuyên thịt rút theo % máu tối đa — khắc chế Tanker bậc Hiếm.", basePrice: 1460, passive: { kind: "percentHpBurn", pctPerHit: 0.018, capAtkRatio: 1.0, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 1.8% HP tối đa địch (tối đa 1.0× ATK/MAG)" } },
  { id: "w_shardstaff", name: "Trượng Phân Mảnh Tinh Thể", kind: "equip", slot: "weapon", rarity: "rare", stats: { mag: 12, crit: 4 }, statMult: { mag: 0.12 }, description: "Đầu trượng gắn tinh thể vỡ — đánh thường lan sát thương.", basePrice: 1450, passive: { kind: "chainLightning", targets: 1, dmgPct: 0.35, stunChance: 0.0, description: "Đòn đánh thường lan 35% sát thương sang 1 địch ngẫu nhiên" } },
  { id: "w_silentedge", name: "Kiếm Bóng Tối Im Lặng", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 14, crit: 6, eva: 5 }, statMult: { atk: 0.13 }, description: "Lưỡi kiếm bọc vải tối — trừng phạt kẻ địch mang hiệu ứng bất lợi.", basePrice: 1480, passive: { kind: "deathMark", threshold: 0.99, dmgAmp: 0.30, description: "Khi địch đang mang ≥1 debuff: +30% sát thương cho mọi đòn đánh" } },
  { id: "w_shieldchant", name: "Trượng Khiên Linh Hộ", kind: "equip", slot: "weapon", rarity: "rare", stats: { mag: 14, res: 12, hp: 85 }, statMult: { mag: 0.13, res: 0.08 }, description: "Trượng cầu nguyện — vào trận tạo khiên, đánh thường hộ trì đồng đội.", basePrice: 1450, passive: { kind: "battleStart", effect: "shield", value: 0.10, turns: 99, description: "Vào trận: tạo khiên 10% HP cho bản thân. 25% khi đánh: tạo khiên 3% HP cho đồng đội HP thấp nhất" } },
  { id: "w_counterfist", name: "Chùy Lò Xo Phản Chấn", kind: "equip", slot: "weapon", rarity: "rare", stats: { atk: 15, def: 12, hp: 75 }, statMult: { atk: 0.14, def: 0.08 }, description: "Chùy có cơ cấu lò xo phản chấn.", basePrice: 1470, passive: { kind: "counterstrike", pct: 0.35, chance: 0.22, description: "22% khi bị tấn công vật lý: phản công tức thì với 35% sát thương nhận về" } },

  // Epic — <= 4 chỉ số
  { id: "w_dragonfang", name: "Răng Long Tộc", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 7, lifesteal: 5 }, statMult: { atk: 0.28 }, description: "Răng nanh của Long Tộc cổ — hút huyết nhẹ nhưng đánh đổi sát thương thuần.", basePrice: 3800 },
  { id: "w_voidstaff", name: "Trượng Hư Vô", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 7, cdr: 8 }, statMult: { mag: 0.29, res: 0.11 }, description: "Đầu trượng nuốt cả ánh sáng — thuần pháp lực & hồi chiêu bậc Sử Thi.", basePrice: 3800 },
  { id: "w_executioner", name: "Đại Đao Đoạt Mệnh", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 8, critDmg: 14 }, statMult: { atk: 0.27 }, description: "Đại đao lưỡi rộng — kết liễu kẻ địch suy yếu.", basePrice: 4000, passive: { kind: "execute", threshold: 0.30, bonus: 0.28, description: "+28% sát thương lên kẻ địch dưới 30% HP (Duy nhất)" } },
  { id: "w_frostlance", name: "Giáo Băng Cực", kind: "equip", slot: "weapon", rarity: "epic", stats: { spd: 7, acc: 8 }, statMult: { atk: 0.25, mag: 0.11 }, description: "Đầu giáo phát ra hơi lạnh làm chậm đối thủ.", basePrice: 3950, passive: { kind: "onHit", status: "spdDown" as const, chance: 0.30, value: 20, turns: 2, name: "Băng Hàn", description: "30% giảm 20% SPD đối thủ trong 2 lượt" } },
  { id: "w_runehammer", name: "Búa Khắc Văn", kind: "equip", slot: "weapon", rarity: "epic", stats: { lifesteal: 4 }, statMult: { atk: 0.25, hp: 0.11, def: 0.13 }, description: "Búa hiệp sĩ phong ấn — bền bỉ và phá giáp.", basePrice: 3900, passive: { kind: "onHit", status: "defDown", chance: 0.4, value: 25, turns: 2, name: "Vỡ Giáp", description: "40% phá giáp 25% mục tiêu" } },
  { id: "w_warbounty", name: "Đao Săn Thưởng", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 8, spd: 6 }, statMult: { atk: 0.25 }, description: "Mỗi kẻ địch bị hạ thêm sức mạnh.", basePrice: 4150, passive: { kind: "bounty", goldPerKill: 25, statBonus: "atk", bonusPerKill: 0.06, maxKills: 5, description: "+25 vàng và +6% ATK gốc mỗi khi hạ địch (tối đa 5 lần)" } },
  { id: "w_soulcapacitor", name: "Tụ Hồn Pháp Khí", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 7 }, statMult: { mag: 0.27, hp: 0.12, res: 0.14 }, description: "Vũ khí kỳ lạ — hấp thụ sát thương nhận vào thành năng lượng.", basePrice: 4050, passive: { kind: "manaShield", dmgToEnergy: 0.22, maxPct: 0.50, description: "22% sát thương nhận về chuyển thành năng lượng (tối đa 50% HP/trận)" } },
  { id: "w_veteranblade", name: "Đại Kiếm Ký Ức Chiến Trường", kind: "equip", slot: "weapon", rarity: "epic", stats: { lifesteal: 4, spd: 6 }, statMult: { atk: 0.27, hp: 0.12 }, description: "Lưỡi kiếm cựu chiến binh — tích lũy sức mạnh theo thời gian giao tranh.", basePrice: 3900, passive: { kind: "scalingPerTurn", stat: "atk", amountPerTurn: 0.045, maxStacks: 6, description: "+4.5% ATK gốc mỗi lượt tồn tại (tối đa 6 lần = +27% ATK)" } },
  { id: "w_twinblade", name: "Song Dao Sinh Tử", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 9, critDmg: 10, spd: 7 }, statMult: { atk: 0.26 }, description: "Hai dao từ một thỏi thép — crit một lần, trúng hai lần.", basePrice: 4000, passive: { kind: "echoStrike", echoPct: 0.28, echoDelay: 0, description: "Mỗi lần CRIT: ngay lập tức tung thêm đòn thứ 2 với 28% sát thương" } },
  { id: "w_heatblast", name: "Trượng Viêm Nhật Bộc Phát", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 8, critDmg: 12 }, statMult: { mag: 0.30, res: 0.12 }, description: "Lõi trượng chứa nhiệt mặt trời — nhiệt độ và phép thuật cộng hưởng.", basePrice: 4020, passive: { kind: "onHit", status: "burn", chance: 0.40, value: 0.055, turns: 2, name: "Nhiệt Cộng Hưởng", description: "40% Bỏng 5.5%/lượt×2. Khi địch đang Bỏng: phép gây +20% sát thương vào đó" } },
  { id: "w_warlance", name: "Giáo Thần Vệ Trận", kind: "equip", slot: "weapon", rarity: "epic", stats: { spd: 5 }, statMult: { atk: 0.25, hp: 0.14, def: 0.12 }, description: "Giáo của vệ thần chiến trận — mỗi đòn đánh che chắn cho đồng đội phía sau.", basePrice: 3920, passive: { kind: "lifeLink", pct: 0.08, description: "Mỗi đòn đánh thường: tạo khiên 8% HP tối đa cho đồng đội HP% thấp nhất (tối đa 1 lần/vòng)" } },
  { id: "w_silentbow", name: "Nỏ Im Lặng Huyết Thệ", kind: "equip", slot: "weapon", rarity: "epic", stats: { spd: 8, asp: 14, crit: 7 }, statMult: { atk: 0.25 }, description: "Mũi tên phủ bùa im lặng — khóa họng kẻ địch trước khi họ kịp hét.", basePrice: 3980, passive: { kind: "onHit", status: "silence", chance: 0.14, value: 1, turns: 1, name: "Im Lặng Huyết", description: "14% gây Silence 1 lượt (địch không thể dùng kỹ năng, chỉ đánh thường)" } },
  { id: "w_duskblade", name: "Kiếm Hoàng Hôn", kind: "equip", slot: "weapon", rarity: "epic", stats: { crit: 8, spd: 7 }, statMult: { atk: 0.24 }, description: "Lưỡi kiếm sát thủ — hạ gục kẻ địch liền ẩn thân thoát khỏi tiêu điểm và rút hồi chiêu.", basePrice: 4100, passive: { kind: "stealthOnKill", stealthTurns: 1, cdResetTurns: 1, description: "Dạ Ảnh Hạ Sát (Duy nhất): khi hạ gục địch, ẩn thân 1 lượt, xóa khóa mục tiêu & -1 hồi chiêu" } },

  // Legendary — <= 4 chỉ số, chuyên biệt AD / AP / Phá Khiên
  { id: "w_sunblade", name: "Lưỡi Mặt Trời", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 10, lifesteal: 5 }, statMult: { atk: 0.38 }, description: "Một mảnh sao rơi xuống — chuyên công vật lý thiêu đốt kẻ thù.", basePrice: 8500, passive: { kind: "onHit", status: "burn", chance: 0.35, value: 0.06, turns: 3, name: "Hỏa Hồn", description: "35% Bỏng 6% HP/lượt × 3" } },
  { id: "w_moonglaive", name: "Liềm Nguyệt Quang", kind: "equip", slot: "weapon", rarity: "legendary", stats: { spd: 12, asp: 16, crit: 11 }, statMult: { atk: 0.36 }, description: "Liềm bằng ánh trăng — tốc đánh và vết cắt chí mạng.", basePrice: 8500, passive: { kind: "onHit", status: "bleed", chance: 0.45, value: 0.055, turns: 3, name: "Trăng Cứa", description: "45% Chảy Máu 5.5% HP/lượt × 3" } },
  { id: "w_stormcaller", name: "Trượng Hô Bão", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 10, cdr: 10 }, statMult: { mag: 0.38, res: 0.12 }, description: "Trượng triệu hồi bão tố — chuyên phép, hồi chiêu và làm choáng.", basePrice: 8500, passive: { kind: "onHit", status: "stun", chance: 0.14, value: 1, turns: 1, name: "Sét Hô", description: "14% Choáng 1 lượt" } },
  { id: "w_sunderaxe", name: "Chiến Phủ Phá Giáp", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 9, lifesteal: 6 }, statMult: { atk: 0.38, def: 0.14 }, description: "Mỗi đòn đánh phá vỡ lớp giáp đối thủ.", basePrice: 9000, passive: { kind: "armorBreak", pct: 0.18, chance: 0.60, description: "60% phá 18% DEF đối thủ khi đánh thường (3 lượt)" } },
  { id: "w_nullblade", name: "Đoạn Giáp Ma Kiếm", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 10, spd: 8 }, statMult: { atk: 0.37, mag: 0.15 }, description: "Nanh Rắn Phá Khiên — hủy diệt lớp giáp chắn của các tướng hộ vệ.", basePrice: 9400, passive: { kind: "shieldBreaker", shieldMult: 2.2, bonusVsShieldPct: 0.22, description: "Gây ×2.2 sát thương lên khiên và +22% sát thương vào mục tiêu đang có khiên" } },
  { id: "w_vitalblade", name: "Huyết Mạch Chiến Kiếm", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 8, lifesteal: 6 }, statMult: { atk: 0.30, hp: 0.16 }, description: "Kiếm kết nối sinh lực với sức mạnh — máu nhiều thì đánh mạnh.", basePrice: 8800, passive: { kind: "statAmplify", baseStat: "hp", targetStat: "atk", pct: 0.008, description: "+0.8% HP gốc cộng vào ATK (hero máu nhiều đánh mạnh hơn)" } },
  { id: "w_voidmirror", name: "Gương Hư Không", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 10, eva: 8 }, statMult: { mag: 0.38, res: 0.18 }, description: "Gương phản chiếu cả phép và vật lý.", basePrice: 8800, passive: { kind: "mirrorShield", reflectMag: 0.20, reflectPhys: 0.12, description: "Phản 20% sát thương phép và 12% vật lý" } },
  { id: "w_headhunter", name: "Đại Đao Đoạt Thủ", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 11, critDmg: 18, spd: 8 }, statMult: { atk: 0.38 }, description: "Đại đao của thợ săn tiền thưởng khét tiếng.", basePrice: 9400, passive: { kind: "bounty", goldPerKill: 60, statBonus: "crit", bonusPerKill: 4, maxKills: 6, description: "+60 vàng và +4% Crit vĩnh viễn mỗi khi hạ địch (tối đa 6 lần)" } },
  { id: "w_absorbhammer", name: "Chiến Búa Hấp Lực", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 8 }, statMult: { atk: 0.36, hp: 0.18, def: 0.16 }, description: "Chiến búa tôi luyện qua hàng nghìn trận chiến — mỗi đòn địch giáng xuống lại tiếp thêm uy lực.", basePrice: 8900, passive: { kind: "scalingPerTurn", stat: "atk", amountPerTurn: 0.04, maxStacks: 8, description: "Mỗi lần bị tấn công: +4% ATK gốc vĩnh viễn (tối đa 8 lần = +32% ATK)" } },
  { id: "w_critstorm", name: "Lôi Kích Tuyệt Mệnh Kiếm", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 12, critDmg: 16, spd: 10 }, statMult: { atk: 0.37 }, description: "Mỗi cú chí mạng tích điện — đủ 3 lần, phóng sét hủy diệt.", basePrice: 9100, passive: { kind: "bounty", goldPerKill: 0, statBonus: "crit", bonusPerKill: 4, description: "Mỗi CRIT liên tiếp: +4 Crit% tạm thời (reset khi không crit hoặc sau sét). Sau 3 CRIT liên tiếp: giáng 140% ATK sét chuẩn" } },
  { id: "w_yinyang", name: "Trượng Âm Dương Thiên Địa", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 10, critDmg: 14 }, statMult: { mag: 0.38, res: 0.14 }, description: "Trượng chứa hai nguồn lực đối nghịch — luân phiên Lửa và Băng.", basePrice: 9000, passive: { kind: "onHit", status: "burn", chance: 0.40, value: 0.045, turns: 2, name: "Âm Dương Hoán Đổi", description: "Luân phiên mỗi lượt: [Lửa] 40% Bỏng 4.5%×2 lượt / [Băng] 16% đóng băng địch 1 lượt" } },
  { id: "w_markerbow", name: "Huyết Ấn Thần Cung", kind: "equip", slot: "weapon", rarity: "legendary", stats: { spd: 11, asp: 16, crit: 11 }, statMult: { atk: 0.36 }, description: "Mỗi mũi tên đầu tiên khắc dấu huyết — mũi thứ hai xé toang vết thương.", basePrice: 9250, passive: { kind: "onHit", status: "bleed", chance: 0.34, value: 0.045, turns: 3, name: "Dấu Huyết", description: "34% gây Chảy Máu 4.5%/lượt×3. Đòn vào địch đang Chảy Máu: gây thêm 4% HP tối đa địch" } },
  { id: "w_allywand", name: "Thánh Trượng Đồng Minh", kind: "equip", slot: "weapon", rarity: "legendary", stats: { spd: 9, cdr: 12 }, statMult: { mag: 0.36, res: 0.18 }, description: "Pháp trượng kết nối ý chí cả đội — mỗi kỹ năng đồng đội được thiên khí gia hộ.", basePrice: 8800, passive: { kind: "manaRegen", amount: 16, description: "+16 NL/lượt. Khi BẤT KỲ đồng đội dùng kỹ năng: 30% người đó nhận +25% ATK trong 2 lượt" } },

  // Mythic — <= 4 chỉ số
  { id: "w_godreaver", name: "Lưỡi Diệt Thần", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 14, critDmg: 22, lifesteal: 7 }, statMult: { atk: 0.54 }, description: "Đã uống máu của ba vị thần — kết liễu mục tiêu thấp máu.", basePrice: 18000, passive: { kind: "execute", threshold: 0.32, bonus: 0.32, description: "+32% sát thương dưới 32% HP (Duy nhất)" } },
  { id: "w_chaosrend", name: "Móng Hỗn Mang", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 13, spd: 12 }, statMult: { atk: 0.52, mag: 0.22 }, description: "Móng vuốt từ Hỗn Mang Cổ Đại.", basePrice: 18000, passive: { kind: "onHit", status: "poison", chance: 0.34, value: 0.04, turns: 3, name: "Độc Hỗn Mang", description: "34% Độc 4% HP/lượt × 3" } },
  { id: "w_crescentblade", name: "Bán Nguyệt Thánh Đao", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 14, critDmg: 18, spd: 10 }, statMult: { atk: 0.55 }, description: "Lưỡi kiếm lớn mạnh theo sức mạnh bẩm sinh của người cầm.", basePrice: 25000, passive: { kind: "scalingPerTurn", stat: "atk", amountPerTurn: 0.03, maxStacks: 10, description: "+3% ATK gốc mỗi lượt (tối đa 10 lần = +30% ATK)" } },
  { id: "w_abyssal", name: "Kiếm Vực Thẳm Vô Tận", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 14, critDmg: 16, lifesteal: 8 }, statMult: { atk: 0.54 }, description: "Vũ khí thần thoại cực kì hiếm.", basePrice: 28000, passive: { kind: "armorBreak", pct: 0.26, chance: 0.70, description: "70% phá 26% DEF đối thủ" } },
  { id: "w_paradoxstaff", name: "Trượng Nghịch Đảo Thực Tại", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 12, critDmg: 18 }, statMult: { mag: 0.36, res: 0.24 }, description: "Trượng phá vỡ quy luật — phòng thủ phép thuật hóa thành hỏa lực.", basePrice: 20000, passive: { kind: "statAmplify", baseStat: "res", targetStat: "mag", pct: 0.40, description: "+40% RES gốc cộng vào MAG (xây full-RES để tối đa hoá)" } },
  { id: "w_voidabsorber", name: "Kiếm Hút Hư Không", kind: "equip", slot: "weapon", rarity: "mythic", stats: { lifesteal: 8, spd: 10 }, statMult: { atk: 0.54, mag: 0.20 }, description: "Vũ khí huyền năng hút năng lượng từ mọi đòn tấn công nhận vào.", basePrice: 20000, passive: { kind: "manaShield", dmgToEnergy: 0.25, maxPct: 0.8, description: "25% sát thương nhận về → năng lượng (tối đa 80% HP mỗi trận)" } },
  { id: "w_reflectionstaff", name: "Kính Ảnh Thánh Trượng", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 12, spd: 10 }, statMult: { mag: 0.58, res: 0.26 }, description: "Trượng của Đại Pháp Sư Gương — phản chiếu cả vũ trụ.", basePrice: 22000, passive: { kind: "mirrorShield", reflectMag: 0.30, reflectPhys: 0.18, description: "Phản 30% phép và 18% vật lý" } },
  { id: "w_dominionblade", name: "Đại Kiếm Vong Quốc Bá Vương", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 14, spd: 12 }, statMult: { atk: 0.56, hp: 0.16 }, description: "Kiếm của bá vương đã diệt cả vương triều — tự kích hoạt tuyệt kỹ liên tục.", basePrice: 19500, passive: { kind: "autoUlt", energyPerTurn: 14, description: "+14 NL/lượt (chung trần 40 NL/lượt). Khi đầy NL: tự tung ult" } },
  { id: "w_deathpoint", name: "Dao Tử Huyệt Huyền Khí", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 15, critDmg: 22, spd: 14 }, statMult: { atk: 0.52 }, description: "Vết Thương Sâu cao cấp — triệt tiêu hồi máu, hút máu và hồi phục của địch.", basePrice: 19000, passive: { kind: "grievousWounds", antiHealPct: 0.38, turns: 3, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 3 lượt: giảm 38% hồi máu, regen & hút máu của địch" } },
  { id: "w_piercingbow", name: "Xuyên Phá Thần Cung", kind: "equip", slot: "weapon", rarity: "mythic", stats: { spd: 12, asp: 20, crit: 14 }, statMult: { atk: 0.48 }, description: "Mũi tên xuyên qua 2 kẻ địch — giảm ATK thuần & bỏ hút máu để cân bằng AoE.", basePrice: 20500, passive: { kind: "chainLightning", targets: 2, dmgPct: 0.28, stunChance: 0.10, secondaryEffect: "bleed", description: "Mọi đòn đánh thường xuyên qua 2 địch (28% sát thương), 10% gây Chảy Máu" } },
  { id: "w_soulswap", name: "Trượng Hoán Mệnh Sinh Tử", kind: "equip", slot: "weapon", rarity: "mythic", stats: { spd: 10 }, statMult: { mag: 0.62, hp: 0.24, res: 0.22 }, description: "Trượng ký giao ước sinh tử — khi đồng đội ngã xuống, truyền sinh lực cứu sống họ.", basePrice: 19500, passive: { kind: "lifeLink", pct: 0.5, description: "Khi đồng đội chết lần đầu trong trận: truyền sinh lực cứu sống họ (1 lần/trận)" } },
  { id: "w_reaperdusk", name: "Hắc Nhận Đoạt Ảnh", kind: "equip", slot: "weapon", rarity: "mythic", stats: { crit: 14, spd: 12, critDmg: 18 }, statMult: { atk: 0.48 }, description: "Lưỡi đao thần thoại của Hội Sát Thủ — hạ gục mục tiêu lập tức tan biến vào bóng tối.", basePrice: 21500, passive: { kind: "stealthOnKill", stealthTurns: 2, cdResetTurns: 1, description: "Dạ Ảnh Hạ Sát (Duy nhất): khi hạ gục địch, ẩn thân 2 lượt, xóa khóa mục tiêu & -1 hồi chiêu" } },

  // Celestial — <= 4 chỉ số, bỏ công thức "4 trong 1" (chuyên biệt AD / Đấu sĩ / Pháp sư)
  { id: "w_starforge", name: "Tinh Thần Chú Kiếm", kind: "equip", slot: "weapon", rarity: "celestial", stats: { crit: 18, critDmg: 25 }, statMult: { atk: 0.80 }, description: "Vũ khí rèn ở trung tâm vũ trụ — thuần công chí mạng kết liễu đơn mục tiêu.", basePrice: 60000, passive: { kind: "execute", threshold: 0.33, bonus: 0.36, description: "+36% sát thương dưới 33% HP (Duy nhất)" } },
  { id: "w_godslayer", name: "Kiếm Tru Thần Thiên Cổ", kind: "equip", slot: "weapon", rarity: "celestial", stats: { crit: 16, spd: 14, lifesteal: 6 }, statMult: { atk: 0.78 }, description: "Được rèn riêng để diệt thần — lăn cầu tuyết sát thương qua từng mạng hạ.", basePrice: 65000, passive: { kind: "bounty", goldPerKill: 120, statBonus: "atk", bonusPerKill: 0.045, maxKills: 6, description: "+120 vàng và +4.5% ATK gốc mỗi khi hạ địch (tối đa 6 lần = +27%)" } },
  { id: "w_earthpulse", name: "Rìu Địa Mạch Thiên Cổ", kind: "equip", slot: "weapon", rarity: "celestial", stats: { lifesteal: 6 }, statMult: { atk: 0.68, hp: 0.22, def: 0.18 }, description: "Rìu đấu sĩ gắn với long mạch đất — công thủ cân bằng, đánh thường rung chấn diện rộng.", basePrice: 62000, passive: { kind: "chainLightning", targets: 2, dmgPct: 0.30, stunChance: 0.10, description: "Đòn đánh thường: lan rung chấn 30% sát thương sang 2 địch. 10% choáng 1 lượt" } },
  { id: "w_galaxystaff", name: "Trượng Thiên Hà Vô Tận", kind: "equip", slot: "weapon", rarity: "celestial", stats: { crit: 16, critDmg: 24 }, statMult: { mag: 0.80, res: 0.20 }, description: "Trượng chứa cả thiên hà — chuyên tăng tiến phép lực theo thời gian.", basePrice: 63000, passive: { kind: "scalingPerTurn", stat: "mag", amountPerTurn: 0.03, maxStacks: 10, description: "+3% MAG gốc/lượt (tối đa 10 lượt = +30% MAG)" } },

  // Transcendent — <= 4 chỉ số, mỗi món đại diện 1 hướng build
  { id: "w_souldrain", name: "Lưỡi Hút Hồn Vô Tận", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { lifesteal: 14 }, statMult: { atk: 0.94, hp: 0.18, def: 0.14 }, description: "Lưỡi kiếm đấu sĩ hút sinh lực và công kích đối thủ — thuế hồi phục nên ATK thuần thấp hơn.", basePrice: 108000, passive: { kind: "soulDrain", energySteal: 8, statSteal: "atk", stealPct: 0.035, description: "Mỗi đòn đánh: cướp 8 năng lượng + 3.5% ATK từ kẻ địch" } },
  { id: "w_chainlightning", name: "Thần Sét Liên Hoàn", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { spd: 16, crit: 14 }, statMult: { atk: 0.88, mag: 0.32 }, description: "Sét liên hoàn — đánh đổi sát thương đơn mục tiêu để lan điện khi đánh thường.", basePrice: 115000, passive: { kind: "chainLightning", targets: 2, dmgPct: 0.32, stunChance: 0.12, description: "Đòn đánh thường truyền 32% sát thương sang 2 kẻ địch khác. 12% stun" } },
  { id: "w_echoblade", name: "Hồi Âm Không Gian Kiếm", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { crit: 18, critDmg: 28 }, statMult: { atk: 1.04 }, description: "Đòn chém vang vọng trong không gian — sát thương trễ bùng nổ.", basePrice: 120000, passive: { kind: "echoStrike", echoPct: 0.45, echoDelay: 1, description: "Sau mỗi đòn đánh thường, cuối lượt sau kẻ địch nhận thêm 45% sát thương" } },
  { id: "w_frenzyblade", name: "Cuồng Đao Bất Diệt", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { spd: 18, asp: 22, crit: 18 }, statMult: { atk: 0.90 }, description: "Càng đánh càng nhanh — liên kích mạnh mẽ bằng Tốc đánh (ASP), đánh đổi sát thương gốc & hút máu.", basePrice: 118000, passive: { kind: "frenzySword", aspPerHit: 12, description: "+12 Tốc đánh (ASP) mỗi lần đánh thường (tối đa 300 ASP)." } },
  { id: "w_deathrune", name: "Đao Khắc Tử Thần Ấn", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { crit: 20, critDmg: 30 }, statMult: { atk: 1.04 }, description: "Đòn chém lên kẻ địch thấp máu khuếch đại sát thương và nạp năng lượng.", basePrice: 112000, passive: { kind: "deathMark", threshold: 0.35, dmgAmp: 0.35, description: "Kẻ địch dưới 35% HP nhận +35% sát thương và hồi +35 NL (hồi 2 lượt)." } },
  { id: "w_bloodoath", name: "Đao Giao Ước Máu", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { lifesteal: 14 }, statMult: { atk: 1.08, hp: 0.16 }, description: "Đổi máu lấy sức mạnh — áp dụng cho cả đánh thường lẫn kỹ năng.", basePrice: 115000, passive: { kind: "bloodPact", hpCostPct: 0.05, dmgBonus: 0.15, description: "-5% HP mỗi lượt. Đổi lấy +15% sát thương cộng dồn (tối đa 3 stacks = +45%)." } },
  { id: "w_stormbolt", name: "Đao Sét Liên Hoàn Thiên Khải", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { spd: 14, acc: 12 }, statMult: { atk: 0.86, mag: 0.30 }, description: "Mỗi đòn đánh bắn thêm tia sét sang kẻ địch ngẫu nhiên (không hút máu).", basePrice: 110000, passive: { kind: "stormStrike", chainChance: 0.50, dmgDecay: 0.40, description: "50% đòn đánh thường bắn thêm sét sang kẻ địch ngẫu nhiên khác (40% sát thương)." } },
  { id: "w_cursedge", name: "Kiếm Nguyền Cổ Đại", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { crit: 20, critDmg: 30 }, statMult: { atk: 1.04 }, description: "Gây sát thương khổng lồ nhưng cũng tự thương chính mình — bỏ hút máu & SPD.", basePrice: 116000, passive: { kind: "cursedBlade", selfDmgPct: 0.08, dmgMult: 1.60, description: "×1.60 tổng sát thương. Mỗi đòn tự nhận 8% lượng đó (tối đa 25% HP tối đa)." } },
  { id: "w_souldrain_t", name: "Lưỡi Hút Linh Hồn", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { spd: 20, eva: 12 }, statMult: { atk: 0.88, mag: 0.42 }, description: "Thiên hướng thích khách/lai phép — ra đòn nhanh và bòn rút năng lượng địch mạnh hơn.", basePrice: 108000, passive: { kind: "soulDrain", energySteal: 14, statSteal: "atk", stealPct: 0.025, description: "Mỗi đòn đánh cướp 2.5% ATK từ kẻ địch + 14 NL (tích lũy đến hết trận)." } },
  { id: "w_painconverter", name: "Kiếm Nghịch Thương Huyết Lực", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { crit: 14 }, statMult: { atk: 0.96, hp: 0.22, def: 0.20 }, description: "Kiếm đấu sĩ chịu đòn — chuyển hóa 20% sát thương nhận về thành ATK và năng lượng.", basePrice: 110000, passive: { kind: "manaShield", dmgToEnergy: 0.20, maxPct: 0.8, description: "20% sát thương nhận về → tăng ATK (tối đa +60% ATK gốc) và hồi năng lượng (tối đa 80% HP/trận)" } },
  { id: "w_phantomclone", name: "Kiếm Nhân Bản Hư Ảo", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { crit: 20, eva: 12, spd: 18 }, statMult: { atk: 1.00 }, description: "Kiếm thích khách né đòn — phân thân tạo đòn đánh bóng ma tức thì.", basePrice: 117000, passive: { kind: "echoStrike", echoPct: 0.55, echoDelay: 0, description: "30% khi đánh: bóng ma xuất hiện tung thêm 55% sát thương" } },
  { id: "w_timereverse", name: "Trượng Nghịch Thời Hỗn Mang", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { crit: 16, cdr: 16 }, statMult: { mag: 1.02, res: 0.26 }, description: "Trượng đảo ngược dòng thời gian — phá nhịp hồi chiêu của địch và tăng hồi chiêu bản thân.", basePrice: 118000, passive: { kind: "timeWarp", cdFlatReduction: 1, description: "Khi địch dùng kỹ năng: 25% tăng +1 CD (+2 CD với ult). Đồng đội giảm 1 CD mỗi 2 lượt khi ta dùng kỹ năng" } },
  { id: "w_delaybow", name: "Định Mệnh Tử Cung", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { spd: 20, crit: 20 }, statMult: { atk: 1.02 }, description: "Mũi tên đánh dấu tương lai — 1 lượt sau, số mệnh kẻ địch được chốt.", basePrice: 113000, passive: { kind: "echoStrike", echoPct: 0.55, echoDelay: 1, description: "Mỗi đòn đánh thường: cuối lượt sau địch nhận thêm 55% sát thương đó" } },
  { id: "w_guardretribute", name: "Chiến Búa Vệ Thần Phẫn Nộ", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { lifesteal: 8 }, statMult: { atk: 0.94, hp: 0.30, def: 0.28 }, description: "Búa của vị thần bảo hộ — sẵn sàng trừng phạt kẻ tấn công đội hình.", basePrice: 115000, passive: { kind: "counterstrike", pct: 0.65, chance: 0.5, description: "Khi đồng đội nhận ≥20% HP sát thương 1 đòn (50%, 60% ATK) hoặc bản thân bị đánh (30%, 70% ATK): phản kích" } },

  // Divine — <= 4 chỉ số, cân bằng thuế nội tại & vai trò
  { id: "w_judgment", name: "Kiếm Phán Xét Vĩnh Hằng", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 20, critDmg: 30 }, statMult: { atk: 1.36, mag: 0.35 }, description: "Kiếm tích tụ năng lượng từng lượt — chuyên thăng tiến dài hơi.", basePrice: 210000, passive: { kind: "scalingPerTurn", stat: "atk", amountPerTurn: 0.03, maxStacks: 12, description: "+3% ATK gốc mỗi lượt (tối đa 12 lượt = +36% ATK)" } },
  { id: "w_realityfracture", name: "Đao Bẻ Gãy Thực Tại", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 22, critDmg: 34 }, statMult: { atk: 1.38 }, description: "Lưỡi dao rạch toạc không gian — thuần sát thương xuyên giáp, không hút máu hay tốc.", basePrice: 225000, passive: { kind: "armorBreak", pct: 1.0, chance: 0.25, description: "25% đòn đánh hoàn toàn xuyên thủng mọi DEF/RES (True Damage)" } },
  { id: "w_twinsoul", name: "Song Linh Sát Thần", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 24, critDmg: 36, spd: 18 }, statMult: { atk: 1.34 }, description: "Hai linh hồn trong một lưỡi kiếm — chuyên bùng nổ chí mạng.", basePrice: 240000, passive: { kind: "echoStrike", echoPct: 0.40, echoDelay: 0, description: "Mỗi lần CRIT: ngay lập tức tạo đòn bóng ma 40% sát thương" } },
  { id: "w_divinefrenz", name: "Vô Tận Thần Cuồng Đao", kind: "equip", slot: "weapon", rarity: "divine", stats: { spd: 20, asp: 25, crit: 20 }, statMult: { atk: 1.18 }, description: "Phiên bản thần thánh — liên kích tốc đánh (ASP) cao có kiểm soát.", basePrice: 215000, passive: { kind: "frenzySword", aspPerHit: 15, description: "+15 Tốc đánh (ASP) mỗi lần đánh thường (tối đa 300 ASP)." } },
  { id: "w_timewarpblade", name: "Kiếm Bẻ Cong Thời Gian", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 16, cdr: 18 }, statMult: { atk: 1.14, mag: 0.35 }, description: "Mỗi kỹ năng sử dụng kéo thời gian đồng đội về phía trước — thuế hỗ trợ giảm chỉ số cá nhân.", basePrice: 228000, passive: { kind: "timeWarp", cdFlatReduction: 1, description: "Sau khi dùng kỹ năng (hồi 2 lượt), giảm 1 lượt CD tất cả kỹ năng của đồng đội." } },
  { id: "w_echoblade_divine", name: "Thiên Âm Cộng Hưởng Kiếm", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 22, critDmg: 32, spd: 18 }, statMult: { atk: 1.36 }, description: "Mỗi đòn đánh thường có cơ hội vang vọng ngay lập tức.", basePrice: 222000, passive: { kind: "echoStrike", echoPct: 0.48, echoDelay: 0, description: "50% cơ hội lặp lại đòn đánh thường với 48% sát thương." } },
  { id: "w_deathrune_divine", name: "Thánh Ấn Đoạt Mệnh Đao", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 24, critDmg: 34 }, statMult: { atk: 1.38 }, description: "Tử Thần Ấn cấp thần thánh — kẻ dưới ngưỡng máu chịu thêm sát thương và nạp năng lượng.", basePrice: 232000, passive: { kind: "deathMark", threshold: 0.35, dmgAmp: 0.42, description: "Kẻ địch dưới 35% HP nhận +42% sát thương và hồi +40 NL (hồi 2 lượt)." } },
  { id: "w_bloodpact_divine", name: "Đao Giao Ước Thần Huyết", kind: "equip", slot: "weapon", rarity: "divine", stats: { lifesteal: 16 }, statMult: { atk: 1.40, mag: 0.40, hp: 0.16 }, description: "Giao ước bằng sinh mệnh thần thánh — tăng mạnh cả kỹ năng lẫn đòn thường.", basePrice: 235000, passive: { kind: "bloodPact", hpCostPct: 0.06, dmgBonus: 0.18, description: "-6% HP mỗi lượt. Đổi lấy +18% sát thương cộng dồn (tối đa 3 stacks = +54%)." } },
  { id: "w_symbioblade", name: "Kiếm Đồng Tâm Hiệp Lực", kind: "equip", slot: "weapon", rarity: "divine", stats: { lifesteal: 8 }, statMult: { atk: 1.32, hp: 0.24, def: 0.20 }, description: "Kiếm cộng sinh với linh hồn đội — càng nhiều đồng đội, càng vững vàng.", basePrice: 220000, passive: { kind: "scalingPerTurn", stat: "atk", amountPerTurn: 0.06, maxStacks: 3, description: "+6% ATK gốc cho mỗi đồng đội còn sống (tối đa 3 = +18% ATK). Khi đồng đội chết, mất 1 tầng nhưng phản kích 120% ATK lên kẻ giết" } },
  { id: "w_spelleater", name: "Trượng Hút Thần Pháp Lực", kind: "equip", slot: "weapon", rarity: "divine", stats: { spd: 16 }, statMult: { mag: 1.34, res: 0.30, hp: 0.16 }, description: "Trượng ăn phép thuật — hút năng lượng và cộng MAG gốc mỗi lần chịu đòn phép.", basePrice: 225000, passive: { kind: "soulDrain", energySteal: 25, stealPct: 0.05, description: "Khi bị phép đánh: hút 25 NL từ kẻ đó + +5% MAG gốc vĩnh viễn (tối đa 5 lần)." } },
  { id: "w_lastbreath", name: "Kiếm Hơi Thở Cuối Cùng", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 22, lifesteal: 12 }, statMult: { atk: 1.42 }, description: "Lưỡi kiếm khắc tinh của Khiên Hộ Thân — nghiền nát khiên dày bằng sát thương bội phần.", basePrice: 230000, passive: { kind: "shieldBreaker", shieldMult: 2.8, bonusVsShieldPct: 0.30, description: "Gây ×2.8 sát thương lên khiên và +30% tổng sát thương vào mục tiêu đang có khiên" } },
  { id: "w_ultrachain", name: "Quyền Trượng Thiên Phán", kind: "equip", slot: "weapon", rarity: "divine", stats: { cdr: 20 }, statMult: { mag: 1.18, res: 0.24, hp: 0.16 }, description: "Quyền trượng cộng hưởng tuyệt kỹ đồng đội — thuế hỗ trợ giảm chỉ số cá nhân.", basePrice: 228000, passive: { kind: "timeWarp", cdFlatReduction: 1, description: "Khi BẤT KỲ đồng đội tung ult: 35% đồng đội khác giảm 1 CD ult (bản thân giảm 2). Khi ta dùng kỹ năng: giảm 1 CD đồng đội (hồi 2 lượt)" } },
  { id: "w_curseblade_d", name: "Thánh Kiếm Ác Hồn (Anti-Heal)", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 18, spd: 18 }, statMult: { atk: 1.30, mag: 0.32 }, description: "Lưỡi kiếm phong ấn sự tái sinh — khắc chế chuẩn MOBA đội hình hồi máu.", basePrice: 226000, passive: { kind: "grievousWounds", antiHealPct: 0.40, turns: 3, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 3 lượt: giảm 40% hồi máu, regen & hút máu của địch" } },

  // Primordial — <= 4 chỉ số, không trùng vai trò, bỏ cơ chế lỗi
  { id: "w_worldender", name: "Lưỡi Khai Tận Thế", kind: "equip", slot: "weapon", rarity: "primordial", stats: { crit: 22, spd: 20 }, statMult: { atk: 1.66, hp: 0.20 }, description: "Khắc tinh Tướng Chống Chịu — mỗi đòn đánh thiêu đốt theo % máu tối đa mục tiêu.", basePrice: 520000, passive: { kind: "percentHpBurn", pctPerHit: 0.035, capAtkRatio: 1.5, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 3.5% HP tối đa địch (tối đa 1.5× ATK/MAG)" } },
  { id: "w_omega", name: "Omega Chung Kết Kiếm", kind: "equip", slot: "weapon", rarity: "primordial", stats: { crit: 22, spd: 20 }, statMult: { atk: 1.56, mag: 0.55 }, description: "Vũ khí cuối cùng — lan sát thương diện rộng khi đánh thường, đánh đổi hút máu.", basePrice: 580000, passive: { kind: "chainLightning", targets: 2, dmgPct: 0.38, stunChance: 0.12, description: "Đòn đánh thường lan sang 2 kẻ địch (38% sát thương). 12% stun." } },
  { id: "w_primalfrenzy", name: "Hỗn Mang Nguyên Cuồng Đao", kind: "equip", slot: "weapon", rarity: "primordial", stats: { spd: 24, asp: 28, crit: 24 }, statMult: { atk: 1.48 }, description: "Đánh không ngừng bằng Tốc đánh (ASP) cho đến khi kẻ địch tan biến (không hút máu hay critDmg).", basePrice: 560000, passive: { kind: "frenzySword", aspPerHit: 18, description: "+18 Tốc đánh (ASP) mỗi lần đánh thường (tối đa 300 ASP)." } },
  { id: "w_primordialoath", name: "Đao Giao Ước Nguyên Huyết", kind: "equip", slot: "weapon", rarity: "primordial", stats: { lifesteal: 18 }, statMult: { atk: 1.76, mag: 0.60, hp: 0.18 }, description: "Sức mạnh vô biên đổi bằng sinh mệnh — khuếch đại cả kỹ năng lẫn đòn thường.", basePrice: 575000, passive: { kind: "bloodPact", hpCostPct: 0.07, dmgBonus: 0.22, description: "-7% HP mỗi lượt. Đổi lấy +22% sát thương cộng dồn (tối đa 3 stacks = +66%)." } },
  { id: "w_primalstorm", name: "Nguyên Thủy Lôi Đình Đao", kind: "equip", slot: "weapon", rarity: "primordial", stats: { spd: 21, acc: 18 }, statMult: { atk: 1.64, mag: 0.55 }, description: "Sét nguyên thủy đánh lan liên hoàn — đánh đổi hút máu để cân bằng AoE.", basePrice: 565000, passive: { kind: "stormStrike", chainChance: 0.60, dmgDecay: 0.45, description: "60% đòn đánh thường bắn thêm sét sang kẻ địch ngẫu nhiên (45% sát thương)." } },
  { id: "w_heartseeker", name: "Huyết Tâm Tuyệt Tình Kiếm", kind: "equip", slot: "weapon", rarity: "primordial", stats: { crit: 28, critDmg: 42, acc: 20 }, statMult: { atk: 1.76 }, description: "Kiếm không cần tốc hay máu — nó biết tim địch ở đâu và đâm thẳng vào đó.", basePrice: 555000, passive: { kind: "execute", threshold: 0.35, bonus: 0.45, description: "Địch dưới 35% HP: +45% sát thương (Duy nhất). Bỏ qua né tránh." } },
  { id: "w_loopstaff", name: "Trượng Vòng Lặp Vĩnh Hằng", kind: "equip", slot: "weapon", rarity: "primordial", stats: { crit: 24, cdr: 22 }, statMult: { mag: 1.72, res: 0.34 }, description: "Trượng nắm giữ bộ nhớ phép thuật — kỹ năng một lần là mãi mãi.", basePrice: 570000, passive: { kind: "autoUlt", energyPerTurn: 20, description: "Sau mỗi kỹ năng: gây thêm 50% sát thương lặp lại sau 2 lượt. +20 NL/lượt (chung trần 40) và tự tung ult." } },
  { id: "w_shadowself", name: "Hắc Ảnh Thế Thân Nhận", kind: "equip", slot: "weapon", rarity: "primordial", stats: { eva: 14, lifesteal: 8 }, statMult: { atk: 1.42, hp: 0.22 }, description: "Đoản nhận phòng ngự thích khách — chặn đòn sốc sát thương dồn thay vì hồi sinh.", basePrice: 568000, passive: { kind: "antiBurst", maxSingleHitPct: 0.30, triggerShieldPct: 0.20, description: "Kháng Sốc: sát thương 1 đòn không vượt quá 30% HP tối đa; lần đầu bị kích hoạt tạo khiên 20% HP" } },

  // Stage 5 Matrix Completion — High-tier Assassin stealthOnKill & Celestial ASP bow
  { id: "w_nightfang", name: "Nanh Đêm Đoạt Mệnh", kind: "equip", slot: "weapon", rarity: "legendary", stats: { crit: 12, spd: 12 }, statMult: { atk: 0.42, hp: 0.08 }, description: "Đoản kiếm sát thủ bậc Huyền Thoại — kết liễu rồi rút ngay vào bóng tối.", basePrice: 9400, passive: { kind: "stealthOnKill", stealthTurns: 1, cdResetTurns: 1, description: "Ám Ảnh Kết Liễu (Duy nhất): khi hạ gục địch, ẩn thân 1 lượt, rớt khóa mục tiêu & giảm 1 hồi chiêu" } },
  { id: "w_astral_bow", name: "Cung Tinh Quang", kind: "equip", slot: "weapon", rarity: "celestial", stats: { asp: 20, crit: 14, spd: 12 }, statMult: { atk: 0.72 }, description: "Cung ánh sao bậc Thiên Giới — lấp khoảng trống tốc đánh ở cuối trung game.", basePrice: 62000 },
  { id: "w_celestial_dusk", name: "Dạ Kiếm Tinh Giới", kind: "equip", slot: "weapon", rarity: "celestial", stats: { crit: 14, spd: 14 }, statMult: { atk: 0.76, hp: 0.12 }, description: "Thanh kiếm ẩn ảnh của bậc Thiên Giới.", basePrice: 64000, passive: { kind: "stealthOnKill", stealthTurns: 1, cdResetTurns: 1, description: "Ám Ảnh Kết Liễu (Duy nhất): khi hạ gục địch, ẩn thân 1 lượt, rớt khóa mục tiêu & giảm 1 hồi chiêu" } },
  { id: "w_trans_dusk", name: "Dạ Kiếm Siêu Việt", kind: "equip", slot: "weapon", rarity: "transcendent", stats: { crit: 18, spd: 16 }, statMult: { atk: 1.02, hp: 0.14 }, description: "Thanh kiếm ẩn ảnh bậc Siêu Việt — hạ gục và biến mất trước khi tuyến trước phản ứng.", basePrice: 112000, passive: { kind: "stealthOnKill", stealthTurns: 2, cdResetTurns: 1, description: "Ám Ảnh Kết Liễu (Duy nhất): khi hạ gục địch, ẩn thân 2 lượt, rớt khóa mục tiêu & giảm 1 hồi chiêu" } },
  { id: "w_divine_dusk", name: "Dạ Kiếm Thần Phạt", kind: "equip", slot: "weapon", rarity: "divine", stats: { crit: 20, spd: 18 }, statMult: { atk: 1.28, hp: 0.16 }, description: "Thanh kiếm ẩn ảnh bậc Thần Thánh.", basePrice: 224000, passive: { kind: "stealthOnKill", stealthTurns: 2, cdResetTurns: 2, description: "Ám Ảnh Kết Liễu (Duy nhất): khi hạ gục địch, ẩn thân 2 lượt, rớt khóa mục tiêu & giảm 2 hồi chiêu" } },
  { id: "w_primordial_dusk", name: "Dạ Kiếm Nguyên Thủy", kind: "equip", slot: "weapon", rarity: "primordial", stats: { crit: 24, spd: 20 }, statMult: { atk: 1.54, hp: 0.18 }, description: "Thanh kiếm ẩn ảnh tối thượng — kết liễu rồi tan vào màn đêm nguyên thủy.", basePrice: 558000, passive: { kind: "stealthOnKill", stealthTurns: 2, cdResetTurns: 2, description: "Ám Ảnh Kết Liễu (Duy nhất): khi hạ gục địch, ẩn thân 2 lượt, rớt khóa mục tiêu & giảm 2 hồi chiêu" } },
]

// ============================================================
// Armors (hp / def / res focused)
// ============================================================
const ARMORS: ItemTemplate[] = [
  // Common — <= 4 chỉ số, thêm Kháng Sốc & Kháng Hiệu Ứng sơ cấp
  { id: "a_clothrobe", name: "Áo Choàng Vải", kind: "equip", slot: "armor", rarity: "common", stats: { hp: 58, def: 7, res: 8 }, statMult: { hp: 0.06, def: 0.05, res: 0.06 }, description: "Áo choàng vải dệt thảo dược — hy sinh giáp thuần để hồi phục nhẹ mỗi lượt.", basePrice: 440, passive: { kind: "regen", pct: 0.01, description: "Hồi 1% HP tối đa mỗi lượt" } },
  { id: "a_leather", name: "Giáp Da Sói", kind: "equip", slot: "armor", rarity: "common", stats: { hp: 85, def: 13 }, statMult: { hp: 0.10, def: 0.10 }, description: "Da sói phơi khô — chuẩn mực giáp thuần HP/DEF bậc Thường.", basePrice: 460 },
  { id: "a_studded", name: "Giáp Đinh Sắt", kind: "equip", slot: "armor", rarity: "common", stats: { hp: 55, def: 7, eva: 4 }, statMult: { hp: 0.06, def: 0.06 }, description: "Da gắn đinh sắt — giảm chỉ số thuần để chặn đòn sốc sát thương dồn.", basePrice: 460, passive: { kind: "antiBurst", maxSingleHitPct: 0.45, description: "Kháng Sốc: sát thương 1 đòn không vượt quá 45% HP tối đa" } },
  { id: "a_apprenticerobe", name: "Áo Học Sĩ", kind: "equip", slot: "armor", rarity: "common", stats: { hp: 55, res: 10, mag: 5 }, statMult: { hp: 0.06, res: 0.08 }, description: "Áo pháp sư tập sự — tăng Kháng Hiệu Ứng, đánh đổi chỉ số phòng ngự.", basePrice: 460, passive: { kind: "tenacity", ccDurationReducePct: 20, cleanOneDebuffChance: 0.15, description: "Kiên Định: giảm 20% thời gian khống chế, tự giải 1 debuff mỗi 4 lượt" } },
  { id: "a_huntervest", name: "Áo Giáp Thợ Săn", kind: "equip", slot: "armor", rarity: "common", stats: { hp: 55, def: 7, spd: 4 }, statMult: { hp: 0.05, def: 0.05 }, description: "Áo giáp da nhẹ — phản công linh hoạt khi né hoặc chịu đòn vật lý.", basePrice: 460, passive: { kind: "counterstrike", pct: 0.25, chance: 0.18, description: "18% phản công tức thì với 25% sát thương vật lý nhận về" } },

  // Rare — <= 4 chỉ số
  { id: "a_chain", name: "Giáp Xích Sắt", kind: "equip", slot: "armor", rarity: "rare", stats: { hp: 165, def: 22, res: 15 }, statMult: { hp: 0.18, def: 0.17, res: 0.13 }, description: "Lưới xích thép — thuần chống chịu cao nhất bậc Hiếm.", basePrice: 1400 },
  { id: "a_silkrobe", name: "Áo Tơ Pháp Sư", kind: "equip", slot: "armor", rarity: "rare", stats: { hp: 120, res: 18, mag: 10 }, statMult: { hp: 0.13, res: 0.15, mag: 0.09 }, description: "Áo tơ thanh tẩy — giữ ổn định trước choáng, câm lặng và làm chậm.", basePrice: 1400, passive: { kind: "tenacity", ccDurationReducePct: 25, cleanOneDebuffChance: 0.25, description: "Kiên Định: giảm 25% thời gian khống chế, tự giải 1 debuff mỗi 3 lượt" } },
  { id: "a_brigandine", name: "Giáp Lữ Khách", kind: "equip", slot: "armor", rarity: "rare", stats: { hp: 130, def: 16, spd: 5 }, statMult: { hp: 0.14, def: 0.14 }, description: "Giáp da bọc thép, linh hoạt.", basePrice: 1450, passive: { kind: "regen", pct: 0.010, description: "Hồi 1.0% HP mỗi lượt" } },
  { id: "a_thornmail", name: "Giáp Gai", kind: "equip", slot: "armor", rarity: "rare", stats: { hp: 145, def: 18 }, statMult: { hp: 0.16, def: 0.16 }, description: "Giáp lưng có gai.", basePrice: 1450, passive: { kind: "thorns", pct: 0.14, description: "Phản 14% sát thương vật lý nhận về kẻ tấn công" } },

  // Epic — <= 4 chỉ số (làm phẳng đường cong 3 trục HP×DEF×RES từ Sử Thi → Nguyên Thủy)
  { id: "a_plate", name: "Giáp Tấm Hiệp Sĩ", kind: "equip", slot: "armor", rarity: "epic", stats: {}, statMult: { hp: 0.38, def: 0.34, res: 0.26 }, description: "Bộ giáp thuần chống chịu — chỉ số phòng thủ cao nhất bậc Sử Thi.", basePrice: 3800 },
  { id: "a_arcanevest", name: "Áo Phù Văn Cổ", kind: "equip", slot: "armor", rarity: "epic", stats: { crit: 6 }, statMult: { hp: 0.28, res: 0.30, mag: 0.14 }, description: "Áo khắc bùa bảo hộ cho pháp sư.", basePrice: 3800, passive: { kind: "battleStart", effect: "shield", value: 0.12, turns: 99, description: "Vào trận tạo khiên 12% HP tối đa" } },
  { id: "a_phoenixmail", name: "Giáp Lửa Phượng", kind: "equip", slot: "armor", rarity: "epic", stats: { lifesteal: 4 }, statMult: { hp: 0.28, def: 0.26, res: 0.22 }, description: "Giáp dệt lông phượng hoàng.", basePrice: 3900, passive: { kind: "regen", pct: 0.014, description: "Hồi 1.4% HP mỗi lượt" } },
  { id: "a_obsidianplate", name: "Giáp Hắc Diệu", kind: "equip", slot: "armor", rarity: "epic", stats: {}, statMult: { hp: 0.32, def: 0.32, res: 0.24 }, description: "Giáp đá đen — phản đòn.", basePrice: 3900, passive: { kind: "thorns", pct: 0.24, description: "Phản 24% sát thương vật lý" } },
  { id: "a_phantom_wrap", name: "Giáp Huyễn Bào", kind: "equip", slot: "armor", rarity: "epic", stats: { eva: 9 }, statMult: { hp: 0.30, def: 0.23, res: 0.35 }, description: "Giáp dệt từ sương ma — kháng pháp biến thành giáp vật lý.", basePrice: 4000, passive: { kind: "statAmplify", baseStat: "res", targetStat: "def", pct: 0.35, description: "+35% RES gốc cộng vào DEF (build full-kháng pháp = bền cả hai loại đòn)" } },
  { id: "a_nightcloak", name: "Áo Choàng Màn Đêm", kind: "equip", slot: "armor", rarity: "epic", stats: { eva: 8, spd: 6 }, statMult: { hp: 0.24, atk: 0.14 }, description: "Áo choàng sát thủ kiểu Bờ Cạnh Bóng Đêm — khi máu tụt thấp liền ẩn thân, thoát khóa mục tiêu và giải 1 debuff.", basePrice: 4050, passive: { kind: "edgeOfNight", thresholdPct: 0.40, stealthTurns: 2, shieldPct: 0.18, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤40%, ẩn thân 2 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 18% HP" } },

  // Legendary — <= 4 chỉ số
  { id: "a_dragonscale", name: "Giáp Vảy Rồng", kind: "equip", slot: "armor", rarity: "legendary", stats: { lifesteal: 5 }, statMult: { hp: 0.40, def: 0.36, res: 0.28 }, description: "Vảy rồng tự hồi — bảo vệ tăng theo sức sống của người mặc.", basePrice: 8500, passive: { kind: "regen", pct: 0.016, description: "Hồi 1.6% HP mỗi lượt" } },
  { id: "a_eternalbastion", name: "Giáp Trường Tồn", kind: "equip", slot: "armor", rarity: "legendary", stats: {}, statMult: { hp: 0.44, def: 0.38, res: 0.32 }, description: "Khiên hộ thân của các vương cổ.", basePrice: 8500, passive: { kind: "battleStart", effect: "shield", value: 0.18, turns: 99, description: "Vào trận tạo khiên 18% HP tối đa" } },
  { id: "a_thornedaegis", name: "Aegis Gai Thép", kind: "equip", slot: "armor", rarity: "legendary", stats: {}, statMult: { hp: 0.44, def: 0.40, res: 0.30 }, description: "Khiên đầy gai sắc.", basePrice: 8500, passive: { kind: "thorns", pct: 0.28, description: "Phản 28% sát thương vật lý" } },
  { id: "a_ironfortress", name: "Giáp Thiết Lũy", kind: "equip", slot: "armor", rarity: "legendary", stats: {}, statMult: { hp: 0.24, def: 0.44, res: 0.22 }, description: "Giáp nặng như pháo đài — lớp giáp sắt bảo vệ ngay cả nội tạng.", basePrice: 8800, passive: { kind: "statAmplify", baseStat: "def", targetStat: "hp", pct: 1.5, description: "+150% DEF gốc cộng vào HP (càng nhiều giáp càng nhiều máu)" } },
  { id: "a_mirrorplate", name: "Giáp Gương Phản Hồn", kind: "equip", slot: "armor", rarity: "legendary", stats: {}, statMult: { hp: 0.42, def: 0.38, res: 0.30 }, description: "Giáp ma thuật — mỗi đòn tấn công đều có thể phản lại.", basePrice: 9000, passive: { kind: "counterstrike", pct: 0.42, chance: 0.45, description: "45% phản đòn 42% sát thương vật lý nhận về" } },
  { id: "a_soulshield", name: "Giáp Linh Hồn Bất Diệt", kind: "equip", slot: "armor", rarity: "legendary", stats: {}, statMult: { hp: 0.44, def: 0.36, res: 0.34 }, description: "Linh hồn của kẻ chết làm giáp.", basePrice: 9400, passive: { kind: "lifeLink", pct: 0.18, description: "Khi thành viên đồng đội chết, hồi 18% HP tối đa" } },
  { id: "a_soulweave", name: "Áo Dệt Linh Hồn", kind: "equip", slot: "armor", rarity: "legendary", stats: { eva: 8 }, statMult: { hp: 0.40, res: 0.44, mag: 0.18 }, description: "Áo của đại pháp sư — hấp thụ sát thương thành năng lượng thần bí.", basePrice: 9000, passive: { kind: "manaShield", dmgToEnergy: 0.22, maxPct: 0.55, description: "22% mỗi sát thương nhận → năng lượng (tối đa 55% HP/trận)" } },

  // Mythic — <= 4 chỉ số (tích 3 trục ~2.8–3.0× thay vì 3.8–4.3×)
  { id: "a_voidplate", name: "Giáp Hư Không", kind: "equip", slot: "armor", rarity: "mythic", stats: { eva: 10 }, statMult: { hp: 0.48, def: 0.42, res: 0.36 }, description: "Mặc giáp này như đứng giữa hai thực tại.", basePrice: 18000, passive: { kind: "regen", pct: 0.016, description: "Hồi 1.6% HP mỗi lượt" } },
  { id: "a_dawnward", name: "Giáp Bình Minh", kind: "equip", slot: "armor", rarity: "mythic", stats: {}, statMult: { hp: 0.48, def: 0.42, res: 0.36 }, description: "Giáp ánh bình minh — khiên mở trận dày dặn.", basePrice: 18000, passive: { kind: "battleStart", effect: "shield", value: 0.24, turns: 99, description: "Vào trận tạo khiên 24% HP tối đa" } },
  { id: "a_vengeful", name: "Thần Giáp Phục Thù", kind: "equip", slot: "armor", rarity: "mythic", stats: { eva: 8 }, statMult: { hp: 0.48, def: 0.42, res: 0.35 }, description: "Thần giáp tàn khốc — mọi đòn đánh vào đều bị trả đũa.", basePrice: 20000, passive: { kind: "counterstrike", pct: 0.45, chance: 0.50, description: "50% phản đòn 45% sát thương nhận về — cả ma thuật" } },
  { id: "a_chronoplate", name: "Giáp Thời Gian Vĩnh Hằng", kind: "equip", slot: "armor", rarity: "mythic", stats: {}, statMult: { hp: 0.50, def: 0.44, res: 0.38 }, description: "Mỗi lượt giáp này ngày càng vững chãi hơn.", basePrice: 22000, passive: { kind: "scalingPerTurn", stat: "def", amountPerTurn: 0.035, maxStacks: 10, description: "+3.5% DEF gốc mỗi lượt (tối đa 10 lần = +35% DEF)" } },
  { id: "a_prismatic", name: "Giáp Lăng Kính Vạn Chiều", kind: "equip", slot: "armor", rarity: "mythic", stats: { eva: 11 }, statMult: { hp: 0.46, def: 0.40, res: 0.38 }, description: "Giáp phản chiếu mọi sát thương — cả ma thuật lẫn vũ lực.", basePrice: 21000, passive: { kind: "mirrorShield", reflectMag: 0.30, reflectPhys: 0.22, description: "Phản 30% phép và 22% vật lý. Khi phản sát thương lớn, có 35% làm choáng kẻ tấn công" } },

  // Celestial — <= 4 chỉ số (tích 3 trục ~3.46× thay vì 6.02×)
  { id: "a_celestial", name: "Áo Thiên Quang", kind: "equip", slot: "armor", rarity: "celestial", stats: { spd: 14 }, statMult: { hp: 0.56, def: 0.50, res: 0.48 }, description: "Dệt từ ánh sao đầu tiên — vượt trội hoàn toàn giáp Thần Thoại.", basePrice: 60000, passive: { kind: "regen", pct: 0.022, description: "Hồi 2.2% HP mỗi lượt" } },

  // Transcendent — <= 4 chỉ số (tích 3 trục ~4.1–4.3× thay vì 8.6–9.0×)
  { id: "a_ironwrath", name: "Giáp Thịnh Nộ Sắt Thần", kind: "equip", slot: "armor", rarity: "transcendent", stats: { eva: 10 }, statMult: { hp: 0.68, def: 0.62, res: 0.56 }, description: "Giáp của thần chiến tranh — càng đánh càng kiên cố.", basePrice: 105000, passive: { kind: "scalingPerTurn", stat: "def", amountPerTurn: 0.03, maxStacks: 12, description: "Mỗi lượt +3% DEF gốc (tối đa 12 lần = +36% DEF). Gai phản 25% vật lý" } },
  { id: "a_lifeanchor", name: "Giáp Neo Sinh Mệnh", kind: "equip", slot: "armor", rarity: "transcendent", stats: { lifesteal: 6 }, statMult: { hp: 0.66, def: 0.60, res: 0.56 }, description: "Neo chặt linh hồn vào thể xác — một lần trong trận sống sót thay vì bị hạ gục.", basePrice: 112000, passive: { kind: "battleStart", effect: "shield", value: 0.28, turns: 99, description: "Vào trận tạo khiên 28% HP. KHI CHẾT LẦN ĐẦU: sống với 20% HP thay vì bị hạ (1 lần/trận)" } },

  // Divine — <= 4 chỉ số (tích 3 trục ~4.9–5.5× thay vì 10.4–16.4×)
  { id: "a_fortress", name: "Thần Giáp Bất Diệt", kind: "equip", slot: "armor", rarity: "divine", stats: {}, statMult: { hp: 0.80, def: 0.76, res: 0.72 }, description: "Pháo đài di động — chuyên thuần chống chịu và phản mọi sát thương.", basePrice: 215000, passive: { kind: "thorns", pct: 0.35, description: "Phản 35% mọi sát thương. Giảm 20% sát thương nhận vào." } },
  { id: "a_soulbond", name: "Giáp Liên Kết Linh Hồn", kind: "equip", slot: "armor", rarity: "divine", stats: { lifesteal: 6 }, statMult: { hp: 0.74, def: 0.68, res: 0.66 }, description: "Giáp kết nối tâm hồn — đỡ đòn cho đồng đội nguy cấp (thuế hỗ trợ giảm giáp cá nhân).", basePrice: 230000, passive: { kind: "lifeLink", pct: 0.18, description: "Khi đồng đội dưới 25% HP, tự động đỡ 40% sát thương cho họ. Khi đồng đội chết, hồi 18% HP" } },
  { id: "a_sunfire_d", name: "Thánh Giáp Ánh Mặt Trời", kind: "equip", slot: "armor", rarity: "divine", stats: { eva: 10 }, statMult: { hp: 0.78, def: 0.74, res: 0.68 }, description: "Áo Choàng Lửa Thần Thánh — đốt cháy toàn bộ kẻ địch mỗi cuối lượt.", basePrice: 222000, passive: { kind: "teamAura", auraKind: "burnAura", value: 0.03, description: "Hào Quang Lửa (Duy nhất toàn đội): cuối mỗi lượt gây sát thương phép = 3% HP tối đa bản thân lên toàn bộ kẻ địch" } },

  // Primordial — <= 4 chỉ số (tích 3 trục ~6.0–6.4× thay vì 19.4–21.1×)
  { id: "a_nullplate", name: "Giáp Hủy Diệt Nguyên Thủy", kind: "equip", slot: "armor", rarity: "primordial", stats: { eva: 16 }, statMult: { hp: 0.90, def: 0.84, res: 0.84 }, description: "Giáp kháng khống chế tối thượng — phá tan mọi choáng, câm lặng và hiệu ứng bất lợi.", basePrice: 530000, passive: { kind: "tenacity", ccDurationReducePct: 50, cleanOneDebuffChance: 0.45, description: "Kiên Định Tối Thượng: giảm 50% thời gian khống chế và tự giải 1 debuff mỗi 2 lượt" } },
  { id: "a_aegis_p", name: "Thần Khiên Quân Đoàn Nguyên Thủy", kind: "equip", slot: "armor", rarity: "primordial", stats: {}, statMult: { hp: 0.86, def: 0.80, res: 0.80 }, description: "Lá Chắn Quân Đoàn — gia cố giáp và kháng phép cho toàn bộ đồng đội.", basePrice: 540000, passive: { kind: "teamAura", auraKind: "aegisDefense", value: 22, description: "Hào Quang Quân Đoàn (Duy nhất): tăng +22% DEF & RES cho toàn bộ đồng minh khi còn sống" } },

  // Stage 5 Matrix Completion — edgeOfNight armors (legendary through primordial)
  { id: "a_nightshroud", name: "Áo Choàng Huyền Ảnh", kind: "equip", slot: "armor", rarity: "legendary", stats: { eva: 10, spd: 8 }, statMult: { hp: 0.34, atk: 0.22 }, description: "Áo choàng thoát khóa mục tiêu bậc Huyền Thoại.", basePrice: 9600, passive: { kind: "edgeOfNight", thresholdPct: 0.40, stealthTurns: 2, shieldPct: 0.20, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤40%, ẩn thân 2 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 20% HP" } },
  { id: "a_voidveil", name: "Áo Choàng Hư Không", kind: "equip", slot: "armor", rarity: "mythic", stats: { eva: 12, spd: 10 }, statMult: { hp: 0.44, atk: 0.28 }, description: "Áo choàng thoát khóa mục tiêu bậc Thần Thoại.", basePrice: 28000, passive: { kind: "edgeOfNight", thresholdPct: 0.42, stealthTurns: 2, shieldPct: 0.22, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤42%, ẩn thân 2 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 22% HP" } },
  { id: "a_starlight_veil", name: "Áo Choàng Tinh Ảnh", kind: "equip", slot: "armor", rarity: "celestial", stats: { eva: 13, spd: 12 }, statMult: { hp: 0.50, atk: 0.34 }, description: "Áo choàng thoát khóa mục tiêu bậc Thiên Giới.", basePrice: 61000, passive: { kind: "edgeOfNight", thresholdPct: 0.42, stealthTurns: 2, shieldPct: 0.24, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤42%, ẩn thân 2 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 24% HP" } },
  { id: "a_trans_veil", name: "Áo Choàng Siêu Việt", kind: "equip", slot: "armor", rarity: "transcendent", stats: { eva: 14, spd: 14 }, statMult: { hp: 0.58, atk: 0.42 }, description: "Áo choàng thoát khóa mục tiêu bậc Siêu Việt.", basePrice: 108000, passive: { kind: "edgeOfNight", thresholdPct: 0.44, stealthTurns: 2, shieldPct: 0.25, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤44%, ẩn thân 2 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 25% HP" } },
  { id: "a_divine_veil", name: "Áo Choàng Thần Ẩn", kind: "equip", slot: "armor", rarity: "divine", stats: { eva: 16, spd: 16 }, statMult: { hp: 0.68, atk: 0.52 }, description: "Áo choàng thoát khóa mục tiêu bậc Thần Thánh.", basePrice: 218000, passive: { kind: "edgeOfNight", thresholdPct: 0.45, stealthTurns: 2, shieldPct: 0.26, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤45%, ẩn thân 2 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 26% HP" } },
  { id: "a_primordial_veil", name: "Áo Choàng Nguyên Ảnh", kind: "equip", slot: "armor", rarity: "primordial", stats: { eva: 18, spd: 18 }, statMult: { hp: 0.78, atk: 0.64 }, description: "Áo choàng thoát khóa mục tiêu bậc Nguyên Thủy.", basePrice: 545000, passive: { kind: "edgeOfNight", thresholdPct: 0.45, stealthTurns: 2, shieldPct: 0.28, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤45%, ẩn thân 2 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 28% HP" } },
]

// ============================================================
// Trinkets (jewelry)
// ============================================================
const TRINKETS: ItemTemplate[] = [
  // Common — <= 4 chỉ số
  { id: "t_amulet", name: "Bùa May Mắn", kind: "equip", slot: "trinket", rarity: "common", stats: { crit: 3, eva: 3 }, statMult: { atk: 0.04 }, description: "Bùa hộ mệnh giảm nhẹ tác động khống chế cho tướng mở giao tranh.", basePrice: 480, passive: { kind: "tenacity", ccDurationReducePct: 20, cleanOneDebuffChance: 0.15, description: "Kiên Định: giảm 20% thời gian khống chế, tự giải 1 debuff mỗi 4 lượt" } },
  { id: "t_copperring", name: "Nhẫn Đồng", kind: "equip", slot: "trinket", rarity: "common", stats: { atk: 6, hp: 40 }, statMult: { atk: 0.07, hp: 0.05 }, description: "Nhẫn đồng đơn giản — chỉ số công/máu thuần cao nhất bậc Thường.", basePrice: 440 },
  { id: "t_ironpendant", name: "Mặt Dây Sắt", kind: "equip", slot: "trinket", rarity: "common", stats: { def: 7, res: 7, hp: 45 }, statMult: { hp: 0.06, def: 0.06, res: 0.06 }, description: "Mặt dây bảo hộ.", basePrice: 460 },
  { id: "t_silverearring", name: "Khuyên Bạc", kind: "equip", slot: "trinket", rarity: "common", stats: { mag: 5, acc: 4 }, statMult: { mag: 0.05 }, description: "Khuyên bạc dẫn pháp — cường hóa đòn đánh thường kế sau khi dùng kỹ năng.", basePrice: 480, passive: { kind: "spellblade", pct: 0.25, description: "Kiếm Phép: sau khi dùng kỹ năng, đòn đánh thường kế gây thêm +25% ATK/MAG sát thương" } },
  { id: "t_runicstone", name: "Đá Khắc Rune", kind: "equip", slot: "trinket", rarity: "common", stats: { mag: 4, hp: 25 }, statMult: { mag: 0.05, hp: 0.03 }, description: "Đá khắc cổ chú — đòn đánh làm suy yếu khả năng hồi máu của địch.", basePrice: 480, passive: { kind: "grievousWounds", antiHealPct: 0.30, turns: 2, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 2 lượt: giảm 30% hồi máu, regen & hút máu của địch" } },

  // Rare — <= 4 chỉ số
  { id: "t_focusring", name: "Nhẫn Tập Trung", kind: "equip", slot: "trinket", rarity: "rare", stats: { mag: 13, acc: 9, crit: 6, cdr: 6 }, statMult: { mag: 0.14 }, description: "Đá trung tâm phát sáng — thuần phép, chính xác & hồi chiêu bậc Hiếm.", basePrice: 1400 },
  { id: "t_bloodband", name: "Vòng Huyết Mạch", kind: "equip", slot: "trinket", rarity: "rare", stats: { atk: 9, lifesteal: 5, hp: 35 }, statMult: { atk: 0.10 }, description: "Vòng huyết nguyền — đòn đánh làm suy yếu khả năng hồi phục của kẻ địch.", basePrice: 1450, passive: { kind: "grievousWounds", antiHealPct: 0.35, turns: 2, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 2 lượt: giảm 35% hồi máu & hút máu của địch" } },
  { id: "t_swiftband", name: "Vòng Phong Linh", kind: "equip", slot: "trinket", rarity: "rare", stats: { atk: 9, spd: 8, cdr: 5 }, statMult: { atk: 0.10 }, description: "Vòng tay nhẹ tựa lông — tăng tốc và hồi chiêu.", basePrice: 1450 },
  { id: "t_warpendant", name: "Mặt Dây Chiến Trận", kind: "equip", slot: "trinket", rarity: "rare", stats: { atk: 10, def: 10, hp: 60 }, statMult: { atk: 0.10, hp: 0.07 }, description: "Mặt dây của lính veteran.", basePrice: 1450, passive: { kind: "battleStart", effect: "atkUp", value: 14, turns: 3, description: "Vào trận +14% ATK trong 3 lượt" } },
  { id: "t_slayer_seal", name: "Ấn Đoạt Mệnh", kind: "equip", slot: "trinket", rarity: "rare", stats: { atk: 10, crit: 5 }, statMult: { atk: 0.12 }, description: "Ấn ma thuật ghi nhận từng cái chết — trao quyền năng cho chủ nhân.", basePrice: 1500, passive: { kind: "bounty", goldPerKill: 20, statBonus: "atk", bonusPerKill: 6, maxKills: 5, description: "+20 vàng và +6 ATK vĩnh viễn mỗi khi hạ địch (tối đa 5 lần)" } },
  { id: "t_shadowveil", name: "Khăn Ảnh Đêm", kind: "equip", slot: "trinket", rarity: "rare", stats: { atk: 10, spd: 6, eva: 5 }, statMult: { atk: 0.09 }, description: "Bùa thoát hiểm cho sát thủ & chủ lực — khi nguy kịch sẽ ẩn thân và thoát khóa mục tiêu.", basePrice: 1520, passive: { kind: "edgeOfNight", thresholdPct: 0.35, stealthTurns: 1, shieldPct: 0.14, description: "Màn Đêm (Duy nhất, 1 lần/trận): khi HP ≤35%, ẩn thân 1 lượt, xóa khóa mục tiêu, giải 1 debuff & tạo khiên 14% HP" } },
  { id: "t_shatter_sigil", name: "Ấn Phá Khiên", kind: "equip", slot: "trinket", rarity: "rare", stats: { atk: 10, crit: 5, acc: 5 }, statMult: { atk: 0.10 }, description: "Ấn khắc tinh giáp ảo — giúp mọi vai trò tự do phối đồ phá khiên.", basePrice: 1500, passive: { kind: "shieldBreaker", shieldMult: 1.9, bonusVsShieldPct: 0.20, description: "Gây ×1.9 sát thương lên khiên và +20% sát thương vào mục tiêu đang có khiên" } },

  // Epic — <= 4 chỉ số, thêm Spellblade Tam Hợp
  { id: "t_swiftcloak", name: "Khuyên Phong", kind: "equip", slot: "trinket", rarity: "epic", stats: { eva: 7, crit: 6 }, statMult: { spd: 0.14, atk: 0.21 }, description: "Khuyên Tam Hợp Kiếm — cường hóa đòn đánh thường kế sau khi tung chiêu.", basePrice: 3800, passive: { kind: "spellblade", pct: 0.45, description: "Kiếm Phép: sau khi dùng kỹ năng, đòn đánh thường kế gây thêm +45% ATK/MAG sát thương" } },
  { id: "t_manaprism", name: "Lăng Kính Pháp Lực", kind: "equip", slot: "trinket", rarity: "epic", stats: { crit: 7, cdr: 8 }, statMult: { mag: 0.24, res: 0.14 }, description: "Lăng kính tích trữ pháp lực — khuếch đại khả năng phép thuật & hồi chiêu.", basePrice: 3800, passive: { kind: "manaRegen", amount: 14, description: "+14 năng lượng mỗi lượt" } },
  { id: "t_bloodgem", name: "Huyết Ngọc Bảo Thạch", kind: "equip", slot: "trinket", rarity: "epic", stats: { lifesteal: 8, crit: 6, critDmg: 8 }, statMult: { atk: 0.21 }, description: "Viên hồng ngọc rỉ máu — chuyên hút máu, bù lại ATK thuần thấp hơn.", basePrice: 3900 },
  { id: "t_guardianbrooch", name: "Huy Hiệu Vệ Thần", kind: "equip", slot: "trinket", rarity: "epic", stats: {}, statMult: { hp: 0.22, def: 0.15, res: 0.15, atk: 0.19 }, description: "Huy hiệu hộ mệnh của cận vệ hoàng gia.", basePrice: 3900, passive: { kind: "battleStart", effect: "shield", value: 0.16, turns: 99, description: "Vào trận tạo khiên 16% HP" } },
  { id: "t_void_prism", name: "Lăng Kính Hư Vô", kind: "equip", slot: "trinket", rarity: "epic", stats: { crit: 6 }, statMult: { mag: 0.23, hp: 0.11, res: 0.15 }, description: "Lăng kính nuốt mọi ma thuật — kể cả ma thuật tấn công vào người đeo.", basePrice: 3950, passive: { kind: "manaShield", dmgToEnergy: 0.25, maxPct: 0.5, description: "25% sát thương phép nhận vào → năng lượng (tối đa 50% HP/trận)" } },
  { id: "t_giant_slayer", name: "Bùa Diệt Khổng Lồ", kind: "equip", slot: "trinket", rarity: "epic", stats: { atk: 14, asp: 12, crit: 6 }, statMult: { atk: 0.16 }, description: "Phụ kiện khắc chế Tanker — kết hợp tốc đánh và sát thương chuẩn theo % máu tối đa.", basePrice: 4100, passive: { kind: "percentHpBurn", pctPerHit: 0.022, capAtkRatio: 1.2, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 2.2% HP tối đa địch (tối đa 1.2× ATK/MAG)" } },
  { id: "t_sunder_charm", name: "Bùa Phá Giáp", kind: "equip", slot: "trinket", rarity: "epic", stats: { atk: 14, crit: 6 }, statMult: { atk: 0.18 }, description: "Phụ kiện xé giáp dùng linh hoạt cho mọi ô đồ tự do.", basePrice: 4000, passive: { kind: "armorBreak", pct: 0.18, chance: 0.45, description: "45% phá 18% DEF mục tiêu trong 3 lượt khi đánh thường" } },

  // Legendary — <= 4 chỉ số
  { id: "t_phoenixfeather", name: "Lông Phượng Hoàng", kind: "equip", slot: "trinket", rarity: "legendary", stats: { lifesteal: 6, crit: 8 }, statMult: { hp: 0.22, mag: 0.30 }, description: "Một sợi lông từ phượng hoàng.", basePrice: 8500, passive: { kind: "regen", pct: 0.018, description: "Hồi 1.8% HP mỗi lượt" } },
  { id: "t_dragoneye", name: "Mắt Rồng Cổ", kind: "equip", slot: "trinket", rarity: "legendary", stats: { crit: 12, critDmg: 18, spd: 8 }, statMult: { atk: 0.34 }, description: "Mắt long tộc — thuần công chí mạng nhìn thấu yếu điểm.", basePrice: 8500, passive: { kind: "execute", threshold: 0.30, bonus: 0.26, description: "+26% sát thương dưới 30% HP (Duy nhất)" } },
  { id: "t_stormcrown", name: "Vương Miện Phong Bão", kind: "equip", slot: "trinket", rarity: "legendary", stats: { crit: 10 }, statMult: { spd: 0.18, atk: 0.26, mag: 0.18 }, description: "Miện làm từ tia chớp tinh khôi — tốc độ là vũ khí.", basePrice: 8500, passive: { kind: "manaRegen", amount: 15, description: "+15 năng lượng mỗi lượt" } },
  { id: "t_windmark", name: "Dấu Phong Thần", kind: "equip", slot: "trinket", rarity: "legendary", stats: { spd: 12, eva: 9 }, statMult: { atk: 0.30 }, description: "Dấu của thần gió — kẻ nhanh nhất thường ra đòn chết người nhất.", basePrice: 8800, passive: { kind: "statAmplify", baseStat: "spd", targetStat: "crit", pct: 0.16, description: "+16% SPD gốc cộng vào Crit% (hero tốc độ cao tự nhiên crit nhiều hơn)" } },
  { id: "t_ghost_trophy", name: "Chiến Tích Huyễn Ma", kind: "equip", slot: "trinket", rarity: "legendary", stats: { eva: 10, crit: 9 }, statMult: { spd: 0.16, atk: 0.28 }, description: "Bộ sưu tập linh hồn địch thủ — mỗi linh hồn thêm sức nhanh.", basePrice: 9000, passive: { kind: "bounty", goldPerKill: 40, statBonus: "spd", bonusPerKill: 8, maxKills: 6, description: "+40 vàng và +8 SPD vĩnh viễn mỗi khi hạ địch (tối đa 6 lần)" } },
  { id: "t_venom_vial", name: "Lọ Độc Vết Thương Sâu", kind: "equip", slot: "trinket", rarity: "legendary", stats: { spd: 9, cdr: 8 }, statMult: { atk: 0.28, mag: 0.24 }, description: "Lọ độc chống hồi máu đa dụng — khắc chế đội hình hồi phục & khiên.", basePrice: 9100, passive: { kind: "grievousWounds", antiHealPct: 0.40, turns: 3, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 3 lượt: giảm 40% hồi máu, regen & hút máu của địch" } },

  // Mythic — <= 4 chỉ số
  { id: "t_voidcrown", name: "Vương Miện Hư Vô", kind: "equip", slot: "trinket", rarity: "mythic", stats: { cdr: 14, spd: 12 }, statMult: { atk: 0.44, mag: 0.46 }, description: "Đeo lên đầu, bạn nghe tiếng vũ trụ — giảm hồi chiêu mạnh.", basePrice: 18000, passive: { kind: "manaRegen", amount: 26, description: "+26 năng lượng mỗi lượt" } },
  { id: "t_souljewel", name: "Bảo Châu Linh Hồn", kind: "equip", slot: "trinket", rarity: "mythic", stats: { lifesteal: 9, crit: 10 }, statMult: { hp: 0.32, mag: 0.44 }, description: "Châu chứa nhiều linh hồn.", basePrice: 18000, passive: { kind: "regen", pct: 0.022, description: "Hồi 2.2% HP mỗi lượt" } },
  { id: "t_dualcore", name: "Lõi Song Nguyên Tố", kind: "equip", slot: "trinket", rarity: "mythic", stats: { crit: 14, spd: 10 }, statMult: { atk: 0.44, mag: 0.44 }, description: "Lõi kết hợp hai nguồn năng lượng — pháp lực và sức mạnh không còn phân biệt.", basePrice: 20000, passive: { kind: "statAmplify", baseStat: "mag", targetStat: "atk", pct: 0.28, description: "+28% MAG gốc cộng vào ATK (mage hybrid: build MAG để đánh thường mạnh hơn)" } },
  { id: "t_mirror_amulet", name: "Bùa Gương Vạn Ảnh", kind: "equip", slot: "trinket", rarity: "mythic", stats: { eva: 11, spd: 10 }, statMult: { res: 0.32, mag: 0.38 }, description: "Bùa pháp sư né tránh phản chiếu cả phép lẫn vật lý.", basePrice: 20000, passive: { kind: "mirrorShield", reflectMag: 0.24, reflectPhys: 0.18, description: "Phản 24% phép và 18% vật lý — cộng thêm vào EVA hiện có" } },

  // Celestial — <= 4 chỉ số
  { id: "t_eyeofcosmos", name: "Mắt Vũ Trụ", kind: "equip", slot: "trinket", rarity: "celestial", stats: { cdr: 15, spd: 15 }, statMult: { atk: 0.58, mag: 0.58 }, description: "Một mảnh nhãn cầu của Đấng Sáng Tạo — rút ngắn hồi chiêu và nạp năng lượng.", basePrice: 60000, passive: { kind: "manaRegen", amount: 22, description: "+22 năng lượng mỗi lượt" } },
  { id: "t_pantheon_mark", name: "Thánh Ấn Thần Vực", kind: "equip", slot: "trinket", rarity: "celestial", stats: { crit: 16, critDmg: 26 }, statMult: { mag: 0.68, res: 0.22 }, description: "Thánh ấn pháp sư — tích lũy di sản pháp lực sau mỗi mạng hạ.", basePrice: 65000, passive: { kind: "bounty", goldPerKill: 100, statBonus: "mag", bonusPerKill: 0.045, maxKills: 6, description: "+100 vàng và +4.5% MAG gốc mỗi khi hạ địch (tối đa 6 lần = +27%)" } },

  // Transcendent — <= 4 chỉ số
  { id: "t_reversal_mirror", name: "Gương Đảo Vận", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { eva: 12 }, statMult: { hp: 0.34, mag: 0.74, res: 0.28 }, description: "Gương huyền bí đảo ngược vận mệnh — giảm crit nhận vào và phản sát thương.", basePrice: 102000, passive: { kind: "mirrorShield", reflectMag: 0.25, reflectPhys: 0.25, description: "Khi nhận CRIT (1 lần/vòng): giảm 50% sát thương đó và hồi 25% lượng chặn. Phản 25% mọi sát thương khác" } },
  { id: "t_temporal_gem", name: "Đá Thời Không Thất Lạc", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { cdr: 18, spd: 18 }, statMult: { atk: 0.86, mag: 0.86 }, description: "Viên đá kiểm soát thời gian — mỗi kẻ địch ngã xuống rút ngắn thời gian chờ.", basePrice: 110000, passive: { kind: "bounty", goldPerKill: 80, statBonus: "crit", bonusPerKill: 3, maxKills: 6, description: "Mỗi kill: -1 CD tất cả kỹ năng + +80 vàng + +3% Crit vĩnh viễn (tối đa 6 kill = +18%)" } },
  { id: "t_autoult_t", name: "Vòng Thiên Khải", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { crit: 14, spd: 14 }, statMult: { atk: 0.78, mag: 0.78 }, description: "Năng lượng tự tích lũy — tuyệt kỹ tự động phóng khi đạt ngưỡng, kể cả ngoài lượt.", basePrice: 108000, passive: { kind: "autoUlt", energyPerTurn: 12, description: "+12 năng lượng mỗi lượt (chung trần 40 NL/lượt). Khi đầy năng lượng, tự động tung ult." } },
  { id: "t_phoenix_t", name: "Lõi Phượng Hoàng Bất Tử", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { spd: 10 }, statMult: { hp: 0.65, def: 0.34, res: 0.34 }, description: "Lõi giáp hồi sinh — thuế hồi sinh hy sinh hoàn toàn công kích để bảo toàn sinh mạng.", basePrice: 115000, passive: { kind: "phoenixCore", revivePct: 0.30, description: "Khi HP về 0 lần đầu: hồi sống với 30% HP tối đa và 25% năng lượng. Chỉ 1 lần/trận (Duy nhất)." } },

  // Divine — <= 4 chỉ số + Tim Băng Giá (Frozen Heart)
  { id: "t_aether_core", name: "Lõi Thái Hư Thần Thánh", kind: "equip", slot: "trinket", rarity: "divine", stats: { crit: 20, spd: 14 }, statMult: { atk: 1.12, mag: 1.12 }, description: "Lõi năng lượng thuần túy — đòn đánh nào cũng tích nạp năng lượng thần thánh.", basePrice: 205000, passive: { kind: "manaShield", dmgToEnergy: 0.3, maxPct: 2.0, description: "Sát thương GÂY RA nạp thêm năng lượng. Khi ≥72% năng lượng: +26% sát thương" } },
  { id: "t_supremacy_crown", name: "Vương Miện Chí Tôn", kind: "equip", slot: "trinket", rarity: "divine", stats: { crit: 22, spd: 20 }, statMult: { atk: 1.18, mag: 1.18 }, description: "Vương miện của đấng ngồi trên tất cả — mỗi chiến thắng của đồng đội tăng sức mạnh của ta.", basePrice: 220000, passive: { kind: "scalingPerTurn", stat: "atk", amountPerTurn: 0.025, maxStacks: 10, description: "Mỗi lượt +2.5% ATK và +2.5% MAG gốc (tối đa 10 lượt = +25%). Khi ĐỒNG ĐỘI kill: +2.5% ATK/MAG tức thì" } },
  { id: "t_autoult_d", name: "Vương Miện Thiên Khải", kind: "equip", slot: "trinket", rarity: "divine", stats: { crit: 18, spd: 18 }, statMult: { atk: 1.04, mag: 1.04 }, description: "Vương miện thần thánh tự kích hoạt sức mạnh tối thượng liên tục.", basePrice: 215000, passive: { kind: "autoUlt", energyPerTurn: 18, description: "+18 năng lượng mỗi lượt (chung trần 40 NL/lượt). Khi đầy năng lượng, tự động tung ult." } },
  { id: "t_phoenix_d", name: "Ngọn Lửa Phượng Hoàng Thần Thánh", kind: "equip", slot: "trinket", rarity: "divine", stats: { spd: 12 }, statMult: { hp: 0.90, def: 0.46, res: 0.46 }, description: "Ngọn lửa thần thánh hồi sinh — đánh đổi công kích để giữ mạng.", basePrice: 220000, passive: { kind: "phoenixCore", revivePct: 0.38, description: "Khi HP về 0 lần đầu: hồi sống với 38% HP tối đa và 30% năng lượng. Chỉ 1 lần/trận (Duy nhất)." } },
  { id: "t_frozenheart_d", name: "Tim Băng Giá Vĩnh Cửu", kind: "equip", slot: "trinket", rarity: "divine", stats: { eva: 10 }, statMult: { hp: 0.65, def: 0.55, res: 0.55 }, description: "Tim Băng Giá — làm chậm tốc độ toàn bộ kẻ địch đang đối mặt.", basePrice: 212000, passive: { kind: "teamAura", auraKind: "frozenHeart", value: 18, description: "Hào Quang Băng (Duy nhất): giảm 18% SPD toàn bộ kẻ địch khi người đeo còn sống" } },

  // Primordial — <= 4 chỉ số + Lư Hương Sôi Sục (Ardent Censer)
  { id: "t_void_eye", name: "Mắt Hư Vô Nguyên Thủy", kind: "equip", slot: "trinket", rarity: "primordial", stats: { crit: 28, acc: 25 }, statMult: { atk: 1.48, mag: 1.48 }, description: "Con mắt nhìn thấy mọi điểm yếu trong vũ trụ — không thể né tránh, bùng nổ chí mạng.", basePrice: 510000, passive: { kind: "execute", threshold: 0.35, bonus: 0.40, description: "Kẻ địch dưới 35% HP nhận +40% sát thương (Duy nhất). Bỏ qua Eva. 25% gây +30% sát thương" } },
  { id: "t_autoult_p", name: "Lõi Hỗn Nguyên Khải", kind: "equip", slot: "trinket", rarity: "primordial", stats: { crit: 22, spd: 24 }, statMult: { atk: 1.42, mag: 1.42 }, description: "Lõi nguyên thủy tự kích hoạt tuyệt kỹ tối thượng.", basePrice: 520000, passive: { kind: "autoUlt", energyPerTurn: 26, description: "+26 năng lượng mỗi lượt (chung trần 40 NL/lượt). Ult tự kích hoạt khi đầy năng lượng." } },
  { id: "t_phoenix_p", name: "Phượng Hoàng Nguyên Thủy Bất Diệt", kind: "equip", slot: "trinket", rarity: "primordial", stats: { spd: 14 }, statMult: { hp: 1.20, def: 0.62, res: 0.62 }, description: "Phượng hoàng nguyên thủy — hồi sinh giữa trận, thuế công kích cân bằng.", basePrice: 530000, passive: { kind: "phoenixCore", revivePct: 0.45, description: "Khi HP về 0 lần đầu: hồi sống với 45% HP tối đa và 35% năng lượng. Chỉ 1 lần/trận (Duy nhất)." } },
  { id: "t_ardent_p", name: "Lư Hương Nguyên Thủy (Buff Hỗ Trợ)", kind: "equip", slot: "trinket", rarity: "primordial", stats: { spd: 20 }, statMult: { mag: 1.38, hp: 0.50, res: 0.48 }, description: "Lư Hương Sôi Sục — mỗi lần hồi máu hoặc tạo khiên cho đồng minh sẽ ban sức mạnh tấn công.", basePrice: 525000, passive: { kind: "teamAura", auraKind: "ardentHealBuff", value: 20, secondaryValue: 15, description: "Hào Quang Hỗ Trợ (Duy nhất): khi hồi máu hoặc tạo khiên cho đồng minh, người nhận tăng +20% ATK/MAG & +15% SPD trong 2 lượt" } },

  // Stage 5 Matrix Completion — Counter trinkets across legendary through primordial
  { id: "t_reaver_tooth", name: "Nanh Diệt Khổng Lồ", kind: "equip", slot: "trinket", rarity: "legendary", stats: { asp: 14, crit: 8 }, statMult: { atk: 0.30 }, description: "Nanh săn tướng trâu máu bậc Huyền Thoại.", basePrice: 9500, passive: { kind: "percentHpBurn", pctPerHit: 0.025, capAtkRatio: 1.3, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 2.5% HP tối đa địch (tối đa 1.3× ATK/MAG)" } },
  { id: "t_eclipse_breaker", name: "Ấn Nhật Thực Phá Khiên", kind: "equip", slot: "trinket", rarity: "mythic", stats: { asp: 16, crit: 12 }, statMult: { atk: 0.42 }, description: "Ấn nghiền nát khiên bậc Thần Thoại.", basePrice: 28500, passive: { kind: "shieldBreaker", shieldMult: 2.3, bonusVsShieldPct: 0.25, description: "Gây ×2.3 sát thương lên khiên và +25% sát thương vào mục tiêu đang có khiên" } },
  { id: "t_titan_bane", name: "Bùa Hủy Diệt Khổng Lồ", kind: "equip", slot: "trinket", rarity: "mythic", stats: { asp: 16, crit: 10 }, statMult: { atk: 0.40 }, description: "Bùa sát thương theo % máu bậc Thần Thoại.", basePrice: 29000, passive: { kind: "percentHpBurn", pctPerHit: 0.028, capAtkRatio: 1.35, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 2.8% HP tối đa địch (tối đa 1.35× ATK/MAG)" } },
  { id: "t_nebula_slayer", name: "Ngọc Tinh Vân Diệt Thần", kind: "equip", slot: "trinket", rarity: "celestial", stats: { asp: 18, crit: 12 }, statMult: { atk: 0.52 }, description: "Ngọc khắc chế tướng chống chịu bậc Thiên Giới.", basePrice: 60000, passive: { kind: "percentHpBurn", pctPerHit: 0.030, capAtkRatio: 1.4, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 3.0% HP tối đa địch (tối đa 1.4× ATK/MAG)" } },
  { id: "t_astral_sunder", name: "Ấn Tinh Giới Phá Giáp", kind: "equip", slot: "trinket", rarity: "celestial", stats: { crit: 12, spd: 10 }, statMult: { atk: 0.54 }, description: "Ấn xé giáp bậc Thiên Giới.", basePrice: 59000, passive: { kind: "armorBreak", pct: 0.22, chance: 0.50, description: "50% phá 22% DEF mục tiêu trong 3 lượt khi đánh thường" } },
  { id: "t_star_shatter", name: "Mảnh Sao Phá Khiên", kind: "equip", slot: "trinket", rarity: "celestial", stats: { crit: 12, acc: 10 }, statMult: { atk: 0.50 }, description: "Trang sức phá khiên bậc Thiên Giới.", basePrice: 58500, passive: { kind: "shieldBreaker", shieldMult: 2.4, bonusVsShieldPct: 0.26, description: "Gây ×2.4 sát thương lên khiên và +26% sát thương vào mục tiêu đang có khiên" } },
  { id: "t_solar_venom", name: "Lọ Độc Tinh Quang", kind: "equip", slot: "trinket", rarity: "celestial", stats: { spd: 12, cdr: 12 }, statMult: { atk: 0.44, mag: 0.40 }, description: "Lọ độc giảm hồi máu bậc Thiên Giới.", basePrice: 59500, passive: { kind: "grievousWounds", antiHealPct: 0.42, turns: 3, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 3 lượt: giảm 42% hồi máu, regen & hút máu của địch" } },
  { id: "t_trans_slayer", name: "Bùa Siêu Việt Diệt Khổng Lồ", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { asp: 20, crit: 14 }, statMult: { atk: 0.72 }, description: "Bùa khắc chế Tanker bậc Siêu Việt.", basePrice: 109000, passive: { kind: "percentHpBurn", pctPerHit: 0.032, capAtkRatio: 1.45, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 3.2% HP tối đa địch (tối đa 1.45× ATK/MAG)" } },
  { id: "t_trans_sunder", name: "Ấn Siêu Việt Phá Giáp", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { crit: 14, spd: 12 }, statMult: { atk: 0.74 }, description: "Ấn xé giáp bậc Siêu Việt.", basePrice: 107000, passive: { kind: "armorBreak", pct: 0.25, chance: 0.55, description: "55% phá 25% DEF mục tiêu trong 3 lượt khi đánh thường" } },
  { id: "t_trans_shatter", name: "Ấn Siêu Việt Phá Khiên", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { crit: 14, acc: 12 }, statMult: { atk: 0.70 }, description: "Trang sức phá khiên bậc Siêu Việt.", basePrice: 106000, passive: { kind: "shieldBreaker", shieldMult: 2.6, bonusVsShieldPct: 0.28, description: "Gây ×2.6 sát thương lên khiên và +28% sát thương vào mục tiêu đang có khiên" } },
  { id: "t_trans_venom", name: "Lọ Độc Siêu Việt", kind: "equip", slot: "trinket", rarity: "transcendent", stats: { spd: 14, cdr: 14 }, statMult: { atk: 0.62, mag: 0.56 }, description: "Lọ độc giảm hồi máu bậc Siêu Việt.", basePrice: 108500, passive: { kind: "grievousWounds", antiHealPct: 0.45, turns: 3, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 3 lượt: giảm 45% hồi máu, regen & hút máu của địch" } },
  { id: "t_divine_slayer", name: "Thánh Bùa Diệt Khổng Lồ", kind: "equip", slot: "trinket", rarity: "divine", stats: { asp: 22, crit: 16 }, statMult: { atk: 0.96 }, description: "Trang sức sát thương theo % máu bậc Thần Thánh.", basePrice: 216000, passive: { kind: "percentHpBurn", pctPerHit: 0.034, capAtkRatio: 1.5, description: "Mỗi đòn đánh thường gây thêm sát thương chuẩn = 3.4% HP tối đa địch (tối đa 1.5× ATK/MAG)" } },
  { id: "t_primordial_sunder", name: "Ấn Nguyên Thủy Phá Giáp", kind: "equip", slot: "trinket", rarity: "primordial", stats: { crit: 20, spd: 18 }, statMult: { atk: 1.30 }, description: "Ấn xé giáp tối thượng bậc Nguyên Thủy.", basePrice: 522000, passive: { kind: "armorBreak", pct: 0.28, chance: 0.60, description: "60% phá 28% DEF mục tiêu trong 3 lượt khi đánh thường" } },
  { id: "t_primordial_shatter", name: "Ấn Nguyên Thủy Phá Khiên", kind: "equip", slot: "trinket", rarity: "primordial", stats: { crit: 20, acc: 18 }, statMult: { atk: 1.24 }, description: "Ấn nghiền nát khiên tối thượng bậc Nguyên Thủy.", basePrice: 518000, passive: { kind: "shieldBreaker", shieldMult: 3.0, bonusVsShieldPct: 0.32, description: "Gây ×3.0 sát thương lên khiên và +32% sát thương vào mục tiêu đang có khiên" } },
  { id: "t_primordial_venom", name: "Lọ Độc Nguyên Thủy", kind: "equip", slot: "trinket", rarity: "primordial", stats: { spd: 18, cdr: 18 }, statMult: { atk: 1.12, mag: 1.04 }, description: "Lọ độc giảm hồi máu tối thượng bậc Nguyên Thủy.", basePrice: 526000, passive: { kind: "grievousWounds", antiHealPct: 0.48, turns: 3, trigger: "onHit", description: "Đòn đánh gây Vết Thương Sâu 3 lượt: giảm 48% hồi máu, regen & hút máu của địch" } },
]

// ============================================================
// Potions
// ============================================================
const POTIONS: ItemTemplate[] = [
  { id: "p_minor", name: "Bình Hồi Phục Nhỏ", kind: "potion", rarity: "common", potion: { healPct: 0.3 }, description: "Hồi 30% HP cho 1 đồng minh.", basePrice: 140 },
  { id: "p_minor_mana", name: "Bình Năng Lượng Nhỏ", kind: "potion", rarity: "common", potion: { energy: 30 }, description: "Hồi 30 năng lượng cho 1 đồng minh.", basePrice: 160 },
  { id: "p_medium", name: "Bình Hồi Phục Vừa", kind: "potion", rarity: "rare", potion: { healPct: 0.55 }, description: "Hồi 55% HP cho 1 đồng minh.", basePrice: 320 },
  { id: "p_medium_mana", name: "Bình Năng Lượng Vừa", kind: "potion", rarity: "rare", potion: { energy: 60 }, description: "Hồi 60 năng lượng.", basePrice: 350 },
  { id: "p_rage", name: "Linh Đan Phẫn Nộ", kind: "potion", rarity: "rare", potion: { buff: { kind: "atkUp", value: 50, turns: 3, name: "Phẫn Nộ" } }, description: "+50% ATK trong 3 lượt.", basePrice: 400 },
  { id: "p_haste", name: "Linh Đan Thần Tốc", kind: "potion", rarity: "rare", potion: { buff: { kind: "spdUp", value: 50, turns: 3, name: "Tốc Độ" } }, description: "+50% SPD trong 3 lượt.", basePrice: 400 },
  { id: "p_iron", name: "Linh Đan Sắt Đá", kind: "potion", rarity: "rare", potion: { buff: { kind: "defUp", value: 60, turns: 3, name: "Sắt Đá" } }, description: "+60% DEF trong 3 lượt.", basePrice: 400 },
  { id: "p_major", name: "Bình Hồi Phục Lớn", kind: "potion", rarity: "epic", potion: { healPct: 0.85 }, description: "Hồi 85% HP cho 1 đồng minh.", basePrice: 750 },
  { id: "p_major_mana", name: "Bình Năng Lượng Lớn", kind: "potion", rarity: "epic", potion: { energy: 100 }, description: "Hồi đầy năng lượng.", basePrice: 900 },
  { id: "p_regen", name: "Tiên Đan Hồi Sinh", kind: "potion", rarity: "epic", potion: { buff: { kind: "regen", value: 0.1, turns: 3, name: "Hồi Sinh" } }, description: "Hồi 10% HP mỗi lượt × 3 lượt.", basePrice: 720 },
  { id: "p_shield", name: "Linh Đan Hộ Thuẫn", kind: "potion", rarity: "epic", potion: { buff: { kind: "shield", value: 0.25, turns: 99, name: "Khiên Đan" } }, description: "Tạo khiên 25% HP tối đa.", basePrice: 780 },
  { id: "p_elixir", name: "Tiên Đan Bất Tử", kind: "potion", rarity: "legendary", potion: { healPct: 1.0, energy: 100, cleanse: true }, description: "Hồi đầy HP & Năng lượng, thanh tẩy debuff.", basePrice: 2200 },
  { id: "p_godblood", name: "Huyết Thần", kind: "potion", rarity: "mythic", potion: { healPct: 1.0, energy: 100, cleanse: true, buff: { kind: "atkUp", value: 100, turns: 3, name: "Huyết Cuồng" } }, description: "Hồi đầy + +100% ATK 3 lượt.", basePrice: 5000 },
  // ── THUỐC MAY MẮN ──────────────────────────────────────────────
  { id: "p_luck_small",  name: "Thuốc May Mắn Nhỏ",  kind: "potion", rarity: "rare",      potion: {}, description: "Tăng 25% may mắn trong 100 lần roll (tướng + phúc/kèo). Dịch chuyển xác suất từ common/rare lên bậc cao hơn.",  basePrice: 900 },
  { id: "p_luck_medium", name: "Thuốc May Mắn Vừa",  kind: "potion", rarity: "epic",      potion: {}, description: "Tăng 50% may mắn trong 100 lần roll (tướng + phúc/kèo). Dịch chuyển xác suất từ common/rare lên bậc cao hơn.",  basePrice: 2400 },
  { id: "p_luck_large",  name: "Thuốc May Mắn Lớn",  kind: "potion", rarity: "legendary", potion: {}, description: "Tăng 75% may mắn trong 100 lần roll (tướng + phúc/kèo). Dịch chuyển xác suất từ common/rare lên bậc cao hơn.",  basePrice: 5500 },
]

// ============================================================
// Artifacts (only obtainable via digging)
// ============================================================
const ARTIFACTS: ItemTemplate[] = [
  { id: "art_shard", name: "Mảnh Đá Cổ", kind: "artifact", rarity: "common", description: "Mảnh đá phát sáng yếu.", basePrice: 120 },
  { id: "art_coin", name: "Đồng Tiền Cổ", kind: "artifact", rarity: "rare", description: "Đồng tiền của một đế chế đã sụp đổ.", basePrice: 500 },
  { id: "art_scroll", name: "Cuộn Giấy Cổ Đại", kind: "artifact", rarity: "epic", description: "Bùa chú cổ.", basePrice: 1800 },
  { id: "art_relic", name: "Di Vật Hoàng Tộc", kind: "artifact", rarity: "legendary", description: "Vật trang sức của vị vua đã chết.", basePrice: 5500 },
  { id: "art_godshard", name: "Mảnh Linh Hồn Thần", kind: "artifact", rarity: "mythic", description: "Một mảnh linh hồn còn rung động.", basePrice: 18000 },
  { id: "art_cosmicegg", name: "Trứng Vũ Trụ", kind: "artifact", rarity: "celestial", description: "Bên trong ẩn chứa một vũ trụ sơ khai đang thành hình.", basePrice: 80000 },
  { id: "art_timecrystal", name: "Tinh Thể Thời Gian", kind: "artifact", rarity: "transcendent", description: "Tinh thể đóng băng một khoảnh khắc vĩnh cửu.", basePrice: 200000 },
  { id: "art_soulflame", name: "Ngọn Lửa Linh Hồn Vũ Trụ", kind: "artifact", rarity: "divine", description: "Ngọn lửa không bao giờ tắt từ nguồn gốc vũ trụ.", basePrice: 450000 },
  { id: "art_genesis", name: "Hạt Giống Sáng Thế", kind: "artifact", rarity: "primordial", description: "Hạt giống chứa toàn bộ mọi khả năng tồn tại.", basePrice: 1000000 },
]

/**
 * Equipment price scaling by rarity (keeps potions & artifacts untouched).
 * Tunes early/mid tiers (Legendary/Mythic/Celestial) to match Raid Boss gold flow
 * while keeping endgame tiers (Transcendent/Divine/Primordial) as long-term sinks.
 */
const EQUIP_PRICE_MULT_BY_RARITY: Record<Rarity, number> = {
  common: 0.85,
  rare: 1.65,
  epic: 2.4,
  legendary: 4.0,
  mythic: 6.2,
  celestial: 6.8,
  transcendent: 12.0,
  divine: 18.5,
  primordial: 22.5,
}

function roundNicePrice(price: number): number {
  if (price >= 1000000) return Math.round(price / 25000) * 25000
  if (price >= 100000) return Math.round(price / 5000) * 5000
  if (price >= 10000) return Math.round(price / 500) * 500
  if (price >= 1000) return Math.round(price / 100) * 100
  return Math.round(price / 10) * 10
}

function applyEquipPricing(items: ItemTemplate[]): ItemTemplate[] {
  return items.map((it) => {
    if (it.kind !== "equip") return it
    const mult = EQUIP_PRICE_MULT_BY_RARITY[it.rarity] ?? 1
    if (mult === 1) return it
    return { ...it, basePrice: roundNicePrice(it.basePrice * mult) }
  })
}

const PRICED_WEAPONS = applyEquipPricing(WEAPONS)
const PRICED_ARMORS = applyEquipPricing(ARMORS)
const PRICED_TRINKETS = applyEquipPricing(TRINKETS)

export const ITEMS: ItemTemplate[] = [
  ...PRICED_WEAPONS,
  ...PRICED_ARMORS,
  ...PRICED_TRINKETS,
  ...POTIONS,
  ...ARTIFACTS,
]

export const ITEMS_BY_ID: Record<string, ItemTemplate> = ITEMS.reduce(
  (acc, it) => {
    acc[it.id] = it
    return acc
  },
  {} as Record<string, ItemTemplate>,
)

/**
 * Single source of truth for Unique passive kinds (only the strongest instance applies per unit).
 */
export function getUniqueItemPassiveKey(passive?: ItemPassive): string | null {
  if (!passive) return null
  switch (passive.kind) {
    case "execute":
    case "edgeOfNight":
    case "stealthOnKill":
    case "phoenixCore":
    case "antiBurst":
    case "tenacity":
    case "shieldBreaker":
    case "grievousWounds":
    case "autoUlt":
    case "deathMark":
    case "bloodPact":
    case "cursedBlade":
    case "percentHpBurn":
      return passive.kind
    case "teamAura":
      return `teamAura:${passive.auraKind}`
    default:
      return null
  }
}

// ============================================================
// Shop pools (which items can spawn in each shop kind)
// ============================================================
const POOLS: Record<ShopKind, ItemTemplate[]> = {
  weapon: PRICED_WEAPONS,
  armor: PRICED_ARMORS,
  trinket: PRICED_TRINKETS,
  potion: POTIONS,
}

export function shopPool(kind: ShopKind): ItemTemplate[] {
  return POOLS[kind]
}

export function pickRandomShopItems(kind: ShopKind, count: number, _clearedStage = 999): { itemId: string; stock: number }[] {
  const basePool = POOLS[kind]

  const out: { itemId: string; stock: number }[] = []
  const pickedIds = new Set<string>()

  for (let i = 0; i < count; i++) {
    const remaining = basePool.filter((it) => !pickedIds.has(it.id))
    const pool = remaining.length > 0 ? remaining : basePool
    // weighted by rarity
    const totalWeight = pool.reduce((sum, it) => sum + (SHOP_RARITY_WEIGHTS[it.rarity] || 0), 0)
    let r = Math.random() * totalWeight
    let chosen: ItemTemplate = pool[0]
    for (const it of pool) {
      r -= SHOP_RARITY_WEIGHTS[it.rarity] || 0
      if (r <= 0) {
        chosen = it
        break
      }
    }
    pickedIds.add(chosen.id)
    // Stock: equipment always x1; luck potions: large=1, medium=3, small=5; others by rarity
    let stock: number
    if (chosen.kind === "equip") {
      stock = 1
    } else if (chosen.id === "p_luck_large") {
      stock = 1
    } else if (chosen.id === "p_luck_medium") {
      stock = 3
    } else if (chosen.id === "p_luck_small") {
      stock = 5
    } else {
      stock = chosen.rarity === "common" ? 5 : chosen.rarity === "rare" ? 4 : chosen.rarity === "epic" ? 3 : chosen.rarity === "legendary" ? 2 : 1
    }
    out.push({ itemId: chosen.id, stock })
  }
  return out
}

// ============================================================
// Innate generation for purple+ gear
// ============================================================
import type { ItemInnate, StatKey } from "@/lib/game/types"

const FLAT_INNATE_WEAPON: { stat: StatKey; label: string; min: number; max: number }[] = [
  { stat: "atk", label: "ATK", min: 8, max: 18 },
  { stat: "crit", label: "Chí Mạng", min: 2, max: 5 },
  { stat: "critDmg", label: "Sát Thương Chí Mạng", min: 4, max: 10 },
  { stat: "lifesteal", label: "Hút Máu", min: 2, max: 4 },
  { stat: "spd", label: "Tốc Độ", min: 3, max: 7 },
  { stat: "mag", label: "Phép Thuật", min: 8, max: 18 },
  { stat: "acc", label: "Chính Xác", min: 4, max: 9 },
]
const FLAT_INNATE_ARMOR: { stat: StatKey; label: string; min: number; max: number }[] = [
  { stat: "hp", label: "HP", min: 140, max: 320 },
  { stat: "def", label: "Phòng Thủ", min: 8, max: 20 },
  { stat: "res", label: "Kháng Ma", min: 8, max: 20 },
  { stat: "eva", label: "Né Tránh", min: 2, max: 5 },
  { stat: "lifesteal", label: "Hút Máu", min: 1, max: 3 },
  { stat: "spd", label: "Tốc Độ", min: 2, max: 5 },
]
const FLAT_INNATE_TRINKET: { stat: StatKey; label: string; min: number; max: number }[] = [
  { stat: "crit", label: "Chí Mạng", min: 2, max: 6 },
  { stat: "critDmg", label: "Sát Thương Chí Mạng", min: 5, max: 11 },
  { stat: "atk", label: "ATK", min: 7, max: 16 },
  { stat: "mag", label: "Phép Thuật", min: 7, max: 16 },
  { stat: "spd", label: "Tốc Độ", min: 3, max: 7 },
  { stat: "lifesteal", label: "Hút Máu", min: 2, max: 4 },
]

// % base-stat innate — chỉ có ở epic+, value là tỉ lệ (0.08 = 8% base stat gốc)
const PCT_INNATE_WEAPON: { stat: StatKey; label: string; min: number; max: number }[] = [
  { stat: "atk", label: "% ATK Gốc", min: 0.05, max: 0.14 },
  { stat: "mag", label: "% Phép Gốc", min: 0.05, max: 0.14 },
  { stat: "spd", label: "% SPD Gốc", min: 0.03, max: 0.09 },
  { stat: "hp",  label: "% HP Gốc",  min: 0.04, max: 0.11 },
]
const PCT_INNATE_ARMOR: { stat: StatKey; label: string; min: number; max: number }[] = [
  { stat: "hp",  label: "% HP Gốc",   min: 0.06, max: 0.16 },
  { stat: "def", label: "% Giáp Gốc", min: 0.06, max: 0.15 },
  { stat: "res", label: "% Kháng Ma Gốc", min: 0.06, max: 0.15 },
  { stat: "spd", label: "% SPD Gốc",  min: 0.03, max: 0.08 },
]
const PCT_INNATE_TRINKET: { stat: StatKey; label: string; min: number; max: number }[] = [
  { stat: "atk", label: "% ATK Gốc", min: 0.04, max: 0.13 },
  { stat: "mag", label: "% Phép Gốc", min: 0.04, max: 0.13 },
  { stat: "hp",  label: "% HP Gốc",  min: 0.04, max: 0.12 },
  { stat: "spd", label: "% SPD Gốc", min: 0.03, max: 0.09 },
  { stat: "def", label: "% Giáp Gốc", min: 0.04, max: 0.10 },
]

const INNATE_RARITIES = new Set(["epic", "legendary", "mythic", "celestial", "transcendent", "divine", "primordial"])
const CORE_INNATE_STATS = new Set<StatKey>(["hp", "atk", "mag", "def", "res"])

// Tách riêng hệ số tăng theo bậc cho chỉ số Lõi (tăng theo cấp độ RPG) và chỉ số Phụ (nén chặt)
const INNATE_CORE_FLAT_MULT: Record<string, number> = {
  epic: 2.0,
  legendary: 5.0,
  mythic: 12.0,
  celestial: 25.0,
  transcendent: 45.0,
  divine: 80.0,
  primordial: 140.0,
}

const INNATE_SEC_FLAT_MULT: Record<string, number> = {
  epic: 1.0,
  legendary: 1.15,
  mythic: 1.30,
  celestial: 1.45,
  transcendent: 1.60,
  divine: 1.80,
  primordial: 2.00,
}

const INNATE_PCT_MULT: Record<string, number> = {
  epic: 0.70,
  legendary: 0.90,
  mythic: 1.10,
  celestial: 1.30,
  transcendent: 1.50,
  divine: 1.75,
  primordial: 2.00,
}

// Xác suất roll isPct theo rarity
const PCT_CHANCE: Record<string, number> = {
  epic: 0.40,
  legendary: 0.55,
  mythic: 0.65,
  celestial: 0.75,
  transcendent: 0.80,
  divine: 0.85,
  primordial: 0.90,
}

export function generateInnate(item: ItemTemplate): ItemInnate | undefined {
  if (!item.slot || !INNATE_RARITIES.has(item.rarity)) return undefined
  const usePct = Math.random() < (PCT_CHANCE[item.rarity] ?? 0)

  if (usePct) {
    const pctPool = item.slot === "weapon" ? PCT_INNATE_WEAPON
      : item.slot === "armor" ? PCT_INNATE_ARMOR
      : PCT_INNATE_TRINKET
    const pick = pctPool[Math.floor(Math.random() * pctPool.length)]
    const pctMult = INNATE_PCT_MULT[item.rarity] ?? 1.0
    const value = Math.round((pick.min + Math.random() * (pick.max - pick.min)) * pctMult * 1000) / 1000
    return { stat: pick.stat, value, label: pick.label, isPct: true }
  } else {
    const flatPool = item.slot === "weapon" ? FLAT_INNATE_WEAPON
      : item.slot === "armor" ? FLAT_INNATE_ARMOR
      : FLAT_INNATE_TRINKET
    const pick = flatPool[Math.floor(Math.random() * flatPool.length)]
    const mult = CORE_INNATE_STATS.has(pick.stat)
      ? (INNATE_CORE_FLAT_MULT[item.rarity] ?? 1)
      : (INNATE_SEC_FLAT_MULT[item.rarity] ?? 1)
    const value = Math.round((pick.min + Math.random() * (pick.max - pick.min)) * mult)
    return { stat: pick.stat, value, label: pick.label, isPct: false }
  }
}

// Stock counts per shop on each restock
export const SHOP_STOCK_COUNT: Record<ShopKind, number> = {
  weapon: 4,
  armor: 4,
  trinket: 4,
  potion: 6,
}

// Restock every X minutes (in ms)
export const SHOP_RESTOCK_INTERVAL_MS = 5 * 60 * 1000 // 5 minutes

// Pick random artifact item of a given rarity
export function randomArtifactByRarity(rarity: Rarity): ItemTemplate | undefined {
  const list = ARTIFACTS.filter((a) => a.rarity === rarity)
  if (!list.length) return undefined
  return list[Math.floor(Math.random() * list.length)]
}

// For backwards compat
export function shopItemsForKind(kind: ShopKind): ItemTemplate[] {
  return POOLS[kind]
}

// ============================================================
// Premium Shop (Huyền Bảo) — 5 bậc mượt khớp tiến độ 300 ải
// Bao gồm đầy đủ Thiên Giới (Celestial) và restock mỗi 1 ngày trong game
// ============================================================
export type PremiumShopTier = 1 | 2 | 3 | 4 | 5

export const PREMIUM_SHOP_STOCK_COUNT = 4

export interface PremiumShopTierDef {
  tier: PremiumShopTier
  label: string
  minStage: number
  minLevel: number
  minTower: number
  weights: Partial<Record<Rarity, number>>
  summary: string
}

export const PREMIUM_SHOP_TIERS: readonly PremiumShopTierDef[] = [
  {
    tier: 1,
    label: "Bậc 1 · Huyền Thoại",
    minStage: 55,
    minLevel: 45,
    minTower: 0,
    weights: { legendary: 55, mythic: 35, celestial: 10 },
    summary: "55% Huyền Thoại · 35% Thần Thoại · 10% Thiên Giới",
  },
  {
    tier: 2,
    label: "Bậc 2 · Thần Thoại",
    minStage: 110,
    minLevel: 75,
    minTower: 25,
    weights: { mythic: 45, celestial: 40, transcendent: 15 },
    summary: "45% Thần Thoại · 40% Thiên Giới · 15% Siêu Việt",
  },
  {
    tier: 3,
    label: "Bậc 3 · Thiên Giới",
    minStage: 165,
    minLevel: 110,
    minTower: 45,
    weights: { celestial: 45, transcendent: 40, divine: 15 },
    summary: "45% Thiên Giới · 40% Siêu Việt · 15% Thần Thánh",
  },
  {
    tier: 4,
    label: "Bậc 4 · Siêu Việt",
    minStage: 215,
    minLevel: 145,
    minTower: 65,
    weights: { transcendent: 45, divine: 43, primordial: 12 },
    summary: "45% Siêu Việt · 43% Thần Thánh · 12% Nguyên Thủy",
  },
  {
    tier: 5,
    label: "Bậc 5 · Nguyên Thủy",
    minStage: 260,
    minLevel: 175,
    minTower: 85,
    weights: { transcendent: 25, divine: 50, primordial: 25 },
    summary: "25% Siêu Việt · 50% Thần Thánh · 25% Nguyên Thủy",
  },
] as const

export function getPremiumTier(
  level: number,
  towerRecord: number,
  clearedStage = 0,
): PremiumShopTier | null {
  for (let i = PREMIUM_SHOP_TIERS.length - 1; i >= 0; i--) {
    const def = PREMIUM_SHOP_TIERS[i]
    if (clearedStage >= def.minStage && level >= def.minLevel && towerRecord >= def.minTower) {
      return def.tier
    }
  }
  return null
}

export function getPremiumTierDef(tier: PremiumShopTier): PremiumShopTierDef {
  return PREMIUM_SHOP_TIERS[tier - 1]
}

export function pickPremiumShopItems(
  tier: PremiumShopTier,
  count = PREMIUM_SHOP_STOCK_COUNT,
): { itemId: string; stock: number }[] {
  const weights = getPremiumTierDef(tier).weights
  const eligibleRarities = new Set(Object.keys(weights) as Rarity[])
  const pool = [...PRICED_WEAPONS, ...PRICED_ARMORS, ...PRICED_TRINKETS].filter(it =>
    eligibleRarities.has(it.rarity as Rarity),
  )
  if (!pool.length) return []
  const out: { itemId: string; stock: number }[] = []
  const usedIds = new Set<string>()
  const totalW = Object.values(weights).reduce((s, w) => s + (w ?? 0), 0)
  for (let i = 0; i < count; i++) {
    let rr = Math.random() * totalW
    let picked: Rarity = Object.keys(weights)[0] as Rarity
    for (const [r, w] of Object.entries(weights) as [Rarity, number][]) {
      rr -= w
      if (rr <= 0) {
        picked = r
        break
      }
    }
    const rPool = pool.filter(it => it.rarity === picked && !usedIds.has(it.id))
    const fallbackPool = rPool.length ? rPool : pool.filter(it => !usedIds.has(it.id))
    const finalPool = fallbackPool.length ? fallbackPool : pool
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)]
    if (!chosen) continue
    usedIds.add(chosen.id)
    out.push({ itemId: chosen.id, stock: 1 })
  }
  return out
}

// ============================================================
// Enemy Equipment Generator (Smooth 300-Stage Progression)
// ============================================================
const EQUIP_RARITY_LADDER: readonly Rarity[] = [
  "common",       // 0
  "rare",         // 1
  "epic",         // 2
  "legendary",    // 3
  "mythic",       // 4
  "celestial",    // 5
  "transcendent", // 6
  "divine",       // 7
  "primordial",   // 8
] as const

/**
 * Continuous target equipment rarity position [0..8] stretched smoothly across 300 stages.
 */
const EQUIP_RARITY_KNOTS: readonly [number, number][] = [
  [4,   0.0],
  [28,  1.0],
  [64,  2.0],
  [108, 3.0],
  [154, 4.0],
  [196, 5.0],
  [234, 6.0],
  [268, 7.0],
  [300, 8.0],
]

export function getEnemyEquipRarityPos(stage: number): number {
  if (stage <= EQUIP_RARITY_KNOTS[0][0]) return 0
  const last = EQUIP_RARITY_KNOTS[EQUIP_RARITY_KNOTS.length - 1]
  if (stage >= last[0]) return last[1]
  for (let i = 0; i < EQUIP_RARITY_KNOTS.length - 1; i++) {
    const [s0, v0] = EQUIP_RARITY_KNOTS[i]
    const [s1, v1] = EQUIP_RARITY_KNOTS[i + 1]
    if (stage >= s0 && stage <= s1) {
      const t = (stage - s0) / (s1 - s0)
      return v0 + t * (v1 - v0)
    }
  }
  return 0
}

/**
 * Continuous fraction [0..1] of enemy equipment slots filled across Stages 1..115.
 */
export function getEnemyEquipFillRatio(stage: number): number {
  if (stage <= 3) return 0
  if (stage >= 115) return 1
  return (stage - 3) / (115 - 3)
}

function getPreferredCategoryOrder(role?: string): ("weapon" | "armor" | "trinket")[] {
  switch (role) {
    case "tank":
      return ["armor", "trinket", "weapon"]
    case "support":
      return ["trinket", "armor", "weapon"]
    default:
      return ["weapon", "trinket", "armor"]
  }
}

function pickRoleMatchedItem(
  preferredCategory: "weapon" | "armor" | "trinket",
  rarity: Rarity,
  role?: string,
  opts?: {
    usedItemIds?: Set<string>
    usedUniqueKeys?: Set<string>
    teamAuraKeys?: Set<string>
    hasHeavyTrueDmg?: boolean
  },
): string | undefined {
  const sameCat = POOLS[preferredCategory].filter((it) => it.rarity === rarity)
  const fallbackAll = [...PRICED_WEAPONS, ...PRICED_ARMORS, ...PRICED_TRINKETS].filter((it) => it.rarity === rarity)
  const basePool = sameCat.length > 0 ? sameCat : fallbackAll
  if (basePool.length === 0) return undefined

  const usedIds = opts?.usedItemIds
  const usedUnique = opts?.usedUniqueKeys
  const filtered = basePool.filter((it) => {
    if (usedIds?.has(it.id)) return false
    const uKey = getUniqueItemPassiveKey(it.passive)
    if (uKey && usedUnique?.has(uKey)) return false
    return true
  })
  const pool = filtered.length > 0 ? filtered : basePool.filter((it) => !usedIds?.has(it.id))
  const finalPool = pool.length > 0 ? pool : basePool
  if (!role || finalPool.length <= 2) {
    return finalPool[Math.floor(Math.random() * finalPool.length)].id
  }
  const ranked = [...finalPool].sort(
    (a, b) => scoreItemForRole(b, role, opts) - scoreItemForRole(a, role, opts),
  )
  const topK = ranked.slice(0, Math.min(3, Math.max(2, Math.ceil(ranked.length * 0.4))))
  return topK[Math.floor(Math.random() * topK.length)].id
}

function scoreItemForRole(
  item: ItemTemplate,
  role?: string,
  opts?: { teamAuraKeys?: Set<string>; hasHeavyTrueDmg?: boolean },
): number {
  if (!role) return 0
  const s = item.stats ?? {}
  const m = item.statMult ?? {}
  const hp = (s.hp ?? 0) * 0.08 + (m.hp ?? 0) * 120
  const atk = (s.atk ?? 0) * 1.2 + (m.atk ?? 0) * 140
  const mag = (s.mag ?? 0) * 1.2 + (m.mag ?? 0) * 140
  const def = (s.def ?? 0) * 1.1 + (m.def ?? 0) * 120
  const res = (s.res ?? 0) * 1.1 + (m.res ?? 0) * 120
  const spd = (s.spd ?? 0) * 1.5
  const asp = (s.asp ?? 0) * 1.35
  const cdr = (s.cdr ?? 0) * 1.35
  const crit = (s.crit ?? 0) * 1.8 + (s.critDmg ?? 0) * 0.8
  const ls = (s.lifesteal ?? 0) * 1.8
  const eva = (s.eva ?? 0) * 1.4
  const pk = item.passive?.kind
  const auraKind = item.passive?.kind === "teamAura" ? item.passive.auraKind : undefined
  const uKey = getUniqueItemPassiveKey(item.passive)
  const duplicateTeamAuraPenalty = auraKind && uKey && opts?.teamAuraKeys?.has(uKey) ? -80 : 0
  // True damage now pierces shields directly — avoid wasting shieldBreaker on heavy true-dmg units
  const shieldBreakerTrueDmgPenalty = pk === "shieldBreaker" && opts?.hasHeavyTrueDmg ? -120 : 0

  const pTank =
    (pk === "antiBurst" || pk === "tenacity" ? 35 : 0) +
    (auraKind === "aegisDefense" || auraKind === "burnAura" || auraKind === "frozenHeart" ? 45 : 0)
  const pSup =
    (auraKind === "ardentHealBuff" || auraKind === "aegisDefense" || auraKind === "frozenHeart" ? 50 : 0) +
    (pk === "tenacity" ? 20 : 0)
  const pDps =
    (pk === "shieldBreaker" || pk === "percentHpBurn" || pk === "grievousWounds" || pk === "spellblade" ? 35 : 0)
  const pSin =
    (pk === "edgeOfNight" || pk === "stealthOnKill" ? 48 : 0) +
    (pk === "execute" || pk === "grievousWounds" ? 28 : 0) +
    (pk === "percentHpBurn" ? 22 : 0)

  const commonAdj = duplicateTeamAuraPenalty + shieldBreakerTrueDmgPenalty

  switch (role) {
    case "tank":
      return hp * 1.4 + def * 1.6 + res * 1.5 + eva * 0.6 + cdr * 0.9 - crit * 0.3 + pTank + commonAdj
    case "support":
      return hp * 1.1 + res * 1.4 + def * 1.0 + spd * 1.3 + cdr * 1.6 + mag * 0.8 + pSup + commonAdj
    case "mage":
      return mag * 1.9 + crit * 1.1 + spd * 1.0 + cdr * 1.6 + res * 0.6 - atk * 0.5 + (pk === "spellblade" || pk === "shieldBreaker" || pk === "edgeOfNight" ? 25 : 0) + commonAdj
    case "marksman":
      return atk * 1.8 + crit * 1.5 + spd * 1.3 + asp * 1.7 + ls * 0.8 - mag * 0.5 + pDps + (pk === "edgeOfNight" ? 26 : 0) + commonAdj
    case "assassin":
      return atk * 1.7 + crit * 1.6 + spd * 1.6 + asp * 1.0 + cdr * 0.9 + ls * 1.1 + eva * 0.7 - mag * 0.5 + pDps * 0.8 + pSin + commonAdj
    case "warrior":
      return atk * 1.5 + hp * 1.0 + def * 1.0 + asp * 1.0 + cdr * 0.8 + ls * 1.2 + crit * 0.9 - mag * 0.3 + (pk === "antiBurst" || pk === "tenacity" || pk === "percentHpBurn" ? 28 : 0) + pDps * 0.8 + commonAdj
    default:
      return atk + mag + hp + def + res + spd + asp + cdr + commonAdj
  }
}

/**
 * Generate smooth, team-budgeted equipment for an entire enemy squad at `stage`.
 * Uses per-role preferred category ordering, prevents duplicate Unique passives per unit,
 * and avoids pairing shieldBreaker onto heavy true-damage units.
 */
export function generateEnemyTeamEquipment(
  stage: number,
  roles: (string | undefined)[],
  opts?: { hasHeavyTrueDmg?: boolean[] },
): Partial<Record<"weapon" | "armor" | "trinket", string>>[] {
  const n = roles.length
  const out: Partial<Record<"weapon" | "armor" | "trinket", string>>[] = Array.from({ length: n }, () => ({}))
  if (n === 0) return out

  const fillRatio = getEnemyEquipFillRatio(stage)
  const totalSlots = Math.round(n * 3 * fillRatio)
  if (totalSlots <= 0) return out

  const slotQueue: { heroIdx: number; slot: "weapon" | "armor" | "trinket"; preferredCat: "weapon" | "armor" | "trinket" }[] = []
  const storageOrder: ("weapon" | "armor" | "trinket")[] = ["weapon", "armor", "trinket"]
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < n; i++) {
      const catOrder = getPreferredCategoryOrder(roles[i])
      slotQueue.push({ heroIdx: i, slot: storageOrder[round], preferredCat: catOrder[round] })
    }
  }
  const activeSlots = slotQueue.slice(0, totalSlots)

  const pos = getEnemyEquipRarityPos(stage)
  const loIdx = Math.max(0, Math.min(EQUIP_RARITY_LADDER.length - 1, Math.floor(pos)))
  const hiIdx = Math.min(EQUIP_RARITY_LADDER.length - 1, loIdx + 1)
  const frac = pos - loIdx
  const hiCount = Math.round(activeSlots.length * frac)
  const loRarity = EQUIP_RARITY_LADDER[loIdx]
  const hiRarity = EQUIP_RARITY_LADDER[hiIdx]

  const rarities: Rarity[] = []
  for (let i = 0; i < activeSlots.length; i++) {
    rarities.push(i < hiCount ? hiRarity : loRarity)
  }
  for (let i = rarities.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = rarities[i]
    rarities[i] = rarities[j]
    rarities[j] = tmp
  }

  const usedIdsPerHero = Array.from({ length: n }, () => new Set<string>())
  const usedUniquePerHero = Array.from({ length: n }, () => new Set<string>())
  const teamAuraKeys = new Set<string>()

  for (let i = 0; i < activeSlots.length; i++) {
    const { heroIdx, slot, preferredCat } = activeSlots[i]
    const picked = pickRoleMatchedItem(preferredCat, rarities[i], roles[heroIdx], {
      usedItemIds: usedIdsPerHero[heroIdx],
      usedUniqueKeys: usedUniquePerHero[heroIdx],
      teamAuraKeys,
      hasHeavyTrueDmg: opts?.hasHeavyTrueDmg?.[heroIdx],
    })
    if (picked) {
      out[heroIdx][slot] = picked
      usedIdsPerHero[heroIdx].add(picked)
      const pickedTpl = ITEMS_BY_ID[picked]
      const uKey = getUniqueItemPassiveKey(pickedTpl?.passive)
      if (uKey) {
        usedUniquePerHero[heroIdx].add(uKey)
        if (pickedTpl?.passive?.kind === "teamAura") teamAuraKeys.add(uKey)
      }
    }
  }

  return out
}

/**
 * Generate smooth, role-smart equipment for a single enemy hero (used for reserves/single spawns).
 */
export function generateEnemyEquipment(
  stage: number,
  role?: string,
): Partial<Record<"weapon" | "armor" | "trinket", string>> {
  return generateEnemyTeamEquipment(stage, [role])[0] ?? {}
}


