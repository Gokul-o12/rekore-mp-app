export interface Category {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  parentId?: string;
  parentName?: string;
  active: boolean;
  sortOrder: number;
  level: number;
  childCount: number;
  createdAt: string;
}

export interface Listing {
  id: number;
  title: string;
  description?: string;
  price: number;
  negotiable: boolean;
  condition: string;
  location: string;
  wasteCategory: string;
  wasteSubcategory: string;
  wasteChildCategory?: string;
  weight: number;
  weightUnit: string;

  status: string;
  imageUrls: string[];
  viewCount: number;
  contactPhone?: string;
  contactEmail?: string;
  sellerId: number;
  sellerName?: string;
  sellerPhone?: string;
  sellerEliteVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MasterData {
  id: number;
  type: string;
  code: string;
  value: string;
  label?: string;
  description?: string;
  parentCode?: string;
  sortOrder: number;
  active: boolean;
  metadata?: string;
}

export interface Order {
  id: number;
  status: string;
  message: string;
  offeredPrice?: number;
  sellerNote?: string;
  contactPreference: string;
  listingId: number;
  listingTitle?: string;
  listingPrice?: number;
  listingImageUrl?: string;
  buyerId: number;
  buyerName?: string;
  buyerPhone?: string;
  sellerId: number;
  sellerName?: string;
  sellerPhone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: number;
  orderId: number;
  senderId: number;
  senderName: string;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface AuthUser {
  token: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  fullName: string;
  eliteVerified?: boolean;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  status?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}
