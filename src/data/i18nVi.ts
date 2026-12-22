import type {
  AccessoryQuality,
  ElementType,
  EquipQuality,
  EquipSlot,
  RoleType,
  TierType,
} from '../types/game';

export const ROLE_VI: Record<RoleType, string> = {
  Tanker: 'Đỡ Đòn',
  DPS: 'Chủ Lực',
  Control: 'Khống Chế',
  Support: 'Hỗ Trợ',
  Bruiser: 'Đấu Sĩ',
};

export const ELEMENT_VI: Record<ElementType, string> = {
  Fire: 'Hỏa',
  Wind: 'Phong',
  Lightning: 'Lôi',
  Water: 'Thủy',
  Light: 'Quang',
  Dark: 'Ám',
};

export const TIER_VI: Record<TierType, string> = {
  SSS: 'Ma Tướng',
  'SSS+': 'Đại Ác Thần',
  UR: 'Ma Vương',
  SP: 'Thần Thoại',
};

export const EQUIP_SLOT_VI: Record<EquipSlot, string> = {
  weapon: 'Vũ Khí',
  armor: 'Giáp Thân',
  helm: 'Mũ Giáp',
  boots: 'Chiến Hài',
};

export const EQUIP_QUALITY_VI: Record<EquipQuality, string> = {
  1: 'Phàm',
  2: 'Linh',
  3: 'Bảo',
  4: 'Địa',
  5: 'Thiên',
  6: 'Thánh',
  7: 'Thần Thoại',
};

export const ACC_QUALITY_VI: Record<AccessoryQuality, string> = {
  1: 'Thường',
  2: 'Tinh Anh',
  3: 'Sử Thi',
  4: 'Huyền Thoại',
};

export const LOAD_LEVEL_VI: Record<'Smooth' | 'Heavy' | 'Overload', string> = {
  Smooth: 'Mượt',
  Heavy: 'Nặng',
  Overload: 'Quá Tải',
};

export const VFX_QUALITY_VI: Record<'Low' | 'Med' | 'High', string> = {
  Low: 'Thấp',
  Med: 'Vừa',
  High: 'Cao',
};
