
export interface AdminDashboard {
  total_staff: number;
  total_doctors: number;
  total_receptionists: number;
  total_pharmacists: number;
  total_lab_technicians: number;
  active_staff: number;
  inactive_staff: number;
  recent_activities: AuditLog[];
}


export interface DoctorSchedule {
  day_of_week: number;
  start_time: string;
  end_time: string;
  effective_from: string;
}

export interface Staff {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  date_joined?: string;
  schedules?: DoctorSchedule[];
}

export interface CreateStaff {
  username: string;
  password: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'admin' | 'doctor' | 'receptionist' | 'pharmacist' | 'lab_technician';
  specialization?: string;
  qualification?: string;
  registration_number?: string;
  consultation_fee?: number;
  consultation_duration_minutes?: number;

  schedules?: DoctorSchedule[];
}

export interface UpdateStaff {
  first_name?: string;
  last_name?: string;
  email?: string;
  is_active?: boolean;
  schedules?: DoctorSchedule[];
}


export interface ResetStaffPassword {
  new_password: string;
}

export interface AuditLog {
  id: number;
  performed_by_username: string;
  target_username: string | null;
  action: string;
  action_display: string;
  description: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
