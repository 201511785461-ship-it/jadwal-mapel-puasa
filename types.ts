
export interface TeacherMap {
  [key: string]: string;
}

export interface ScheduleItem {
  t: string; // Start time
  e: string; // End time
  j?: number; // Period number (Jam Ke-)
  l?: string; // Label for non-class events (Istirahat, PPK)
  b?: boolean; // Is break/special activity
}

export interface DayConfig {
  title: string;
  dur: number;
  items: ScheduleItem[];
}

export interface ClassSchedule {
  [className: string]: string[];
}

export interface WeeklyData {
  [day: string]: ClassSchedule;
}

export enum ViewMode {
  KELAS = 'kelas',
  GURU = 'guru',
  AI = 'ai'
}

export interface SearchResult {
  class: string;
  jam: number;
  code: string;
  name: string;
  time: string;
}
