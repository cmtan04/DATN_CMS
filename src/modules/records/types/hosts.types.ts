export type AdminHostStatusQuery = 'pending' | 'approved' | 'rejected'
export type UpdateAdminHostStatus = 'approved' | 'rejected'

export interface AdminHostProfile {
  fullName: string
  phoneNumber: string
  avatarUrl?: string
}

export interface AdminHost {
  id: number
  email: string
  userRole: number
  ownerRequestStatus: number
  profile: AdminHostProfile | null
  updatedAt: string
}
