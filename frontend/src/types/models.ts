export type UserRole = "user" | "provider" | "admin";
export type VerificationStatus = "unverified" | "pending" | "approved" | "rejected";
export type BookingStatus =
  | "pending"
  | "accepted"
  | "in_progress"
  | "completed"
  | "declined"
  | "cancelled";

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  verification_status: VerificationStatus;
  phone_number?: string | null;
  avatar_url?: string | null;
  profile_id?: number | null;
  profile_image?: string | null;
  created_at?: string;
}

export interface Category {
  categoryid: string;
  categoryname: string;
  description: string | null;
  category_image: string | null;
  slug?: string;
  icon_name: string;
  is_featured: boolean;
  sort_order?: number;
  verified_provider_count: number;
}

export interface ServiceRate {
  name: string;
  price: number | string;
}

export interface CategoryTag {
  categoryid: string;
  categoryname: string;
  icon_name: string;
}

export interface ProviderSummary {
  profile_id: number;
  user_id: number;
  name: string;
  verification_status: VerificationStatus;
  phone_number: string | null;
  location: string | null;
  profile_image: string | null;
  category_ids: string[];
  categories: CategoryTag[];
  service_rates: ServiceRate[];
  starting_price: number | null;
  latitude: number | null;
  longitude: number | null;
  distance_km: number | null;
  bio: string;
  years_experience: number;
  service_radius_km: number;
  is_available: boolean;
  response_time_mins: number;
  completed_jobs_count: number;
  avg_rating: number;
  review_count: number;
  is_favorited: boolean;
}

export interface ReviewItem {
  review_id: number;
  booking_id: number;
  rating: number;
  comment: string;
  provider_reply: string | null;
  provider_replied_at: string | null;
  created_at: string;
  client_name: string;
  service_name?: string | null;
}

export interface ProviderDetail extends ProviderSummary {
  portfolio_photos: string[];
  reviews: ReviewItem[];
}

export interface ProviderKpis {
  pendingBookings: number;
  activeBookings: number;
  completedJobs: number;
  estimatedRevenueRm: number;
  avgRating: number;
  reviewCount: number;
}

export interface ProviderStudioProfile {
  user_id: number;
  name: string;
  email: string;
  verification_status: VerificationStatus;
  profile_id: number | null;
  phone_number: string | null;
  location: string | null;
  profile_image: string | null;
  category_ids: string[];
  service_rates: ServiceRate[];
  latitude: number | null;
  longitude: number | null;
  bio: string;
  years_experience: number;
  service_radius_km: number;
  is_available: boolean;
  response_time_mins: number;
  completed_jobs_count: number;
  avg_rating: number;
  review_count: number;
  reviews: ReviewItem[];
  kpis: ProviderKpis;
}

export interface SlotAvailability {
  slot: string;
  available: boolean;
  reason?: string;
}

export interface BookingSummary {
  booking_id: number;
  booking_code: string;
  client_id: number;
  provider_id: number;
  provider_profile_id: number;
  category_id: string | null;
  category_name: string | null;
  service_name: string;
  quoted_price: number;
  scheduled_date: string;
  scheduled_slot: string;
  service_address: string;
  notes: string | null;
  status: BookingStatus;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
  client_name: string;
  client_phone: string | null;
  provider_name: string;
  provider_phone: string | null;
  provider_location: string | null;
  provider_lat?: number | null;
  provider_lng?: number | null;
  provider_image: string | null;
  has_review?: boolean;
}

export interface BookingMessage {
  message_id: number;
  booking_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: UserRole;
  body: string;
  created_at: string;
}

export interface BookingDetail extends BookingSummary {
  messages: BookingMessage[];
  review: ReviewItem | null;
}

export interface NotificationItem {
  notification_id: number;
  type: string;
  title: string;
  body: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface VerificationStatusResponse {
  verification_status: VerificationStatus;
  verification_id?: number;
  full_name?: string;
  admin_remarks?: string | null;
  submitted_at?: string;
  reviewed_at?: string | null;
}

export interface VerificationRequestItem {
  verification_id: number;
  user_id: number;
  full_name: string;
  username: string;
  email: string;
  phone_number?: string | null;
  id_front_path: string;
  id_back_path: string | null;
  id_selfie_path: string | null;
  experience_photos: string[] | string;
  status: "pending" | "approved" | "rejected";
  admin_remarks: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by_name?: string | null;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PlatformStats {
  totalCategories: number;
  verifiedProviders: number;
  completedBookings: number;
  averageRating: number;
}

export interface AdminOverview {
  stats: {
    totalUsers: number;
    totalClients: number;
    totalProviders: number;
    verifiedProviders: number;
    pendingVerifications: number;
    totalCategories: number;
    totalBookings: number;
    completedBookings: number;
    completedVolumeRm: number;
    totalReviews: number;
  };
  bookingBreakdown: Array<{ status: BookingStatus; count: number }>;
  recentBookings: Array<{
    booking_id: number;
    booking_code: string;
    service_name: string;
    quoted_price: number;
    scheduled_date: string;
    scheduled_slot: string;
    status: BookingStatus;
    created_at: string;
    client_name: string;
    provider_name: string;
  }>;
}
