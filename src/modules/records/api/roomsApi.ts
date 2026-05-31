import { axiosClient } from '@shared/services'
import type { UserRole } from '@shared/types'

export interface RoomAddress {
  id: number
  fullAddress: string
  province: string
  district: string
  country: string
  region: string
  lat: number
  lng: number
}

export interface RoomType {
  id: number
  name: string
  code: string
}

export interface RoomMedia {
  id: number
  type: string
  url: string
  displayOrder: number
}

export interface RoomService {
  id: number
  name: string
  isFree: boolean
  price?: number
  priceUnit?: string
  isActive: boolean
}

export interface RoomListItem {
  id: number
  name: string
  description?: string | null
  price: number
  priceUnit: string
  area: number
  averageRating: number
  createdAt: string
  address: RoomAddress | null
  type: RoomType | null
  thumbnailMedia: RoomMedia | null
}

export interface RoomsResponse {
  data: RoomListItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface ServiceCatalogItem {
  id: number
  name: string
}

export interface CreateRoomServicePayload {
  serviceId: number
  isFree: boolean
  price?: number
  priceUnit?: string
  isActive?: boolean
}

export interface CreateRoomPayload {
  name: string
  description?: string
  price: number
  priceUnit: string
  area: number
  locationTypeId: number
  address: {
    fullAddress: string
    province: string
    district: string
    country: string
    region: string
    lat: number
    lng: number
  }
  services?: CreateRoomServicePayload[]
}

export interface CreateRoomRequest {
  payload: CreateRoomPayload
  images: File[]
}

export const roomsApi = {
  async listRooms(role: UserRole): Promise<RoomsResponse> {
    const endpoint = role === 'host' ? '/locations/owner/me' : '/locations'
    const { data } = await axiosClient.get<RoomsResponse>(endpoint)

    return data
  },

  async getLocationTypes(): Promise<RoomType[]> {
    const { data } = await axiosClient.get<RoomType[]>('/locations/location-types')

    return data
  },

  async getServices(): Promise<ServiceCatalogItem[]> {
    const { data } = await axiosClient.get<ServiceCatalogItem[]>('/locations/services')

    return data
  },

  async createService(name: string): Promise<ServiceCatalogItem> {
    const { data } = await axiosClient.post<ServiceCatalogItem>('/locations/services', {
      name,
    })

    return data
  },

  async createRoom(request: CreateRoomRequest): Promise<RoomsResponse> {
    const formData = new FormData()

    formData.append('payload', JSON.stringify(request.payload))
    request.images.forEach((image) => {
      formData.append('images', image)
    })

    const { data } = await axiosClient.post<RoomsResponse>('/locations', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })

    return data
  },
}
