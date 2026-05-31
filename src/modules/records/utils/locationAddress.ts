export interface ParsedLocationAddress {
  fullAddress: string
  province: string
  district: string
  country: string
  region: string
}

const DEFAULT_COUNTRY = 'Viet Nam'
const DEFAULT_REGION = 'Mien Nam'

const NORTHERN_PROVINCES = new Set([
  'bac giang',
  'bac kan',
  'bac ninh',
  'cao bang',
  'dien bien',
  'ha giang',
  'ha nam',
  'ha noi',
  'hai duong',
  'hai phong',
  'hoa binh',
  'hung yen',
  'lai chau',
  'lang son',
  'lao cai',
  'nam dinh',
  'ninh binh',
  'phu tho',
  'quang ninh',
  'son la',
  'thai binh',
  'thai nguyen',
  'tuyen quang',
  'vinh phuc',
  'yen bai',
])

const CENTRAL_PROVINCES = new Set([
  'binh dinh',
  'binh thuan',
  'da nang',
  'dak lak',
  'dak nong',
  'gia lai',
  'ha tinh',
  'khanh hoa',
  'kon tum',
  'lam dong',
  'nghe an',
  'ninh thuan',
  'phu yen',
  'quang binh',
  'quang nam',
  'quang ngai',
  'quang tri',
  'thanh hoa',
  'thua thien hue',
  'hue',
])

const SOUTHERN_PROVINCES = new Set([
  'an giang',
  'ba ria vung tau',
  'bac lieu',
  'ben tre',
  'binh duong',
  'binh phuoc',
  'can tho',
  'ca mau',
  'dong nai',
  'dong thap',
  'hau giang',
  'ho chi minh',
  'kien giang',
  'long an',
  'soc trang',
  'tay ninh',
  'tien giang',
  'tra vinh',
  'vinh long',
])

const normalizeProvinceName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\b(tinh|thanh pho|tp|tp\.)\b/g, '')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const resolveVietnamRegion = (provinceName: string) => {
  const normalizedProvinceName = normalizeProvinceName(provinceName)

  if (NORTHERN_PROVINCES.has(normalizedProvinceName)) {
    return 'Mien Bac'
  }

  if (CENTRAL_PROVINCES.has(normalizedProvinceName)) {
    return 'Mien Trung'
  }

  if (SOUTHERN_PROVINCES.has(normalizedProvinceName)) {
    return 'Mien Nam'
  }

  return DEFAULT_REGION
}

const isPostcode = (value: string) => /^\d{4,6}(?:-\d{3,4})?$/.test(value.trim())

const isWardLevelName = (value: string) => {
  const normalizedValue = normalizeProvinceName(value)

  return /^(phuong|xa|thi tran)\b/.test(normalizedValue)
}

export const parseLocationDisplayName = (displayName: string): ParsedLocationAddress => {
  const parts = displayName
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

  const country = parts.at(-1) ?? DEFAULT_COUNTRY
  const administrativeParts = parts.slice(0, -1)

  while (administrativeParts.length > 0 && isPostcode(administrativeParts.at(-1) ?? '')) {
    administrativeParts.pop()
  }

  const province = administrativeParts.at(-1) ?? ''
  const lowerLevelParts = administrativeParts.slice(0, -1)
  const wardLevelPart = lowerLevelParts.findLast(isWardLevelName)
  const district = wardLevelPart ?? lowerLevelParts.at(-1) ?? ''

  return {
    fullAddress: displayName,
    province,
    district,
    country,
    region: resolveVietnamRegion(province),
  }
}
