/** One doctor's session today, as served by GET /queue/:doctorId (serial numbers only). */
export interface IQueueSession {
  start: string
  end: string
  /** Serial being seen now, if any. */
  nowServing: number | null
  /** Highest serial already seen. */
  lastCompleted: number | null
  /** Serials still waiting, in order. */
  waiting: number[]
  completedCount: number
  total: number
}

export interface IQueueSnapshot {
  doctor: { id: string; name: string; designation: string; profilePhoto: string | null; workplace: string }
  /** Clinic-local date, YYYY-MM-DD. */
  date: string
  /** The session to show: running now, else the next one today, else the last one. */
  current: IQueueSession | null
  sessions: IQueueSession[]
  generatedAt: string
}
