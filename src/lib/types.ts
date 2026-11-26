export type Shift = "MORNING" | "AFTERNOON";
export type Status = "PENDING" | "OCCUPIED" | "AVAILABLE";
export type Decision = "YES" | "NO" | "RELEASED";
export interface SessionInfo {
  date: string;
  minute: number;
  shift: Shift | null;
  label: string;
  deadline: string | null;
  endsAt: string | null;
  deadlinePassed: boolean;
  nextChange: string;
  activeDay: boolean;
  serverNow: string;
}
export interface Viewer {
  allowedShifts?: Shift[];
  id: string;
  name: string;
  email: string;
  classId: string;
  className: string;
  program: string;
  shift: Shift;
}
export interface Room {
  id: string;
  code: string;
  floor: number;
  program: string;
  status: Status;
  reason: string;
  className: string | null;
  classId: string | null;
  source: "booking" | "allocation" | null;
  allocationId: string | null;
}
export interface Snapshot {
  demoTime?: string | null;
  viewer: Viewer | null;
  session: SessionInfo;
  rooms: Room[];
  allocation: {
    id: string;
    roomId: string;
    code: string;
    decision: Decision | null;
  } | null;
  activeRoom: Room | null;
  canAct: boolean;
  fetchedAt: string;
  pushKey: string | null;
}
