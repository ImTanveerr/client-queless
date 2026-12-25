export interface NavItem {
    title : string,
    href : string,
    icon : string
}

export interface NavSection {
    title ?: string,
    items : NavItem[]
}

export interface PieChartData {
    status: string,
    count: number
}

/** One month of bookings, "YYYY-MM" (last 12 months, zero-filled by the backend). */
export interface BarChartData {
    month: string,
    count: number
}

/** An appointment row as returned inside GET /stats. */
export interface IDashboardAppointment {
    id: string;
    status: string;
    paymentStatus: string;
    tokenNumber?: number | null;
    tokenCode?: string | null;
    expectedTime: string;
    sessionStart: string;
    sessionEnd: string;
    createdAt: string;
    patient?: { id: string; name: string; profilePhoto?: string | null } | null;
    doctor?: { id: string; name: string; designation?: string | null; profilePhoto?: string | null } | null;
}

export interface IDoctorDashboardData {
    reviewCount: number;
    averageRating: number;
    patientCount: number;
    appointmentCount: number;
    upcomingCount: number;
    totalRevenue: number;
    todayQueue: IDashboardAppointment[];
    recentReviews: Array<{ id: string; rating: number; comment?: string | null; createdAt: string; patient?: { name: string; profilePhoto?: string | null } | null }>;
    appointmentStatusDistribution: PieChartData[];
    barChartData: BarChartData[];
}

export interface IPatientDashboardData {
    appointmentCount: number;
    reviewCount: number;
    prescriptionCount: number;
    unpaidCount: number;
    upcomingCount: number;
    upcomingAppointments: IDashboardAppointment[];
    recentPrescriptions: Array<{ id: string; createdAt: string; followUpDate: string; pdfUrl?: string | null; doctor?: { name: string; designation?: string | null } | null }>;
    hasHealthData: boolean;
    appointmentStatusDistribution: PieChartData[];
}

export interface IAdminDashboardData {
    appointmentCount: number;
    patientCount: number;
    doctorCount: number;
    adminCount: number;
    superAdminCount?: number;
    paymentCount: number;
    userCount: number;
    totalRevenue: number;
    unpaidCount: number;
    today: { total: number; scheduled: number; inProgress: number; completed: number; canceled: number };
    recentAppointments: IDashboardAppointment[];
    barChartData: BarChartData[];
    pieChartData: PieChartData[];
}
