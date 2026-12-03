export type ActiveEvent = {
  id: number;
  club_name: string;
  club_tagline: string;
  title: string;
  subtitle: string | null;
  description: string;
  event_date: string;
  venue: string;
  ticket_price_inr: number;
  max_capacity: number;
  poster_url: string | null;
  whatsapp_group_url: string | null;
  is_registration_open: boolean;
  updated_at: string;
  updated_by: string | null;
};

export type Registration = {
  id: string;
  full_name: string;
  usn: string;
  email: string;
  phone: string;
  department: string | null;
  semester: string | null;
  amount_paid_inr: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  utr_number: string | null;
  payment_status: "PENDING" | "PAID" | "FAILED" | "REVOKED";
  qr_token: string | null;
  checked_in: boolean;
  checked_in_at: string | null;
  checked_in_by: string | null;
  created_at: string;
};
