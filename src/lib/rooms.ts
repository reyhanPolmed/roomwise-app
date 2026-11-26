import { randomUUID } from "node:crypto";
import { pool, type DB } from "./db";
import { AppError } from "./errors";
import { operationalNow, sessionAt } from "./time";
import { canUseSession } from "./session-access";
import type { Viewer, Room, Snapshot, Decision } from "./types";

export async function snapshot(
  db: DB,
  viewer: Viewer | null,
  now: Date,
): Promise<Snapshot> {
  const session = sessionAt(now);
  const { rows } = await db.query(
    `SELECT r.id,r.code,r.floor,r.program,a.id AS allocation_id,a.class_id AS allocation_class,ac.name AS allocation_name,d.decision,b.class_id AS booking_class,bc.name AS booking_name
 FROM rooms r
 LEFT JOIN room_allocations a ON a.room_id=r.id AND a.shift=$1
 LEFT JOIN classes ac ON ac.id=a.class_id
 LEFT JOIN daily_confirmations d ON d.allocation_id=a.id AND d.date=$2
 LEFT JOIN room_bookings b ON b.room_id=r.id AND b.date=$2 AND b.shift=$1 AND b.released_at IS NULL
 LEFT JOIN classes bc ON bc.id=b.class_id WHERE r.active ORDER BY r.floor DESC,r.code`,
    [session.shift, session.date],
  );
  const rooms: Room[] = rows.map((r) => {
    let status: Room["status"] = "AVAILABLE",
      reason = "Tidak ada alokasi pada sesi ini",
      className = null,
      classId = null,
      source: Room["source"] = null;
    if (!session.shift) reason = "Ketersediaan dapat dilihat pada sesi aktif";
    else if (r.booking_class) {
      status = "OCCUPIED";
      reason = "Dipinjam oleh " + r.booking_name;
      className = r.booking_name;
      classId = r.booking_class;
      source = "booking";
    } else if (r.allocation_id && r.decision === "YES") {
      status = "OCCUPIED";
      reason = "Digunakan oleh " + r.allocation_name;
      className = r.allocation_name;
      classId = r.allocation_class;
      source = "allocation";
    } else if (r.allocation_id && !r.decision && !session.deadlinePassed) {
      status = "PENDING";
      reason = "Menunggu jawaban kelas " + r.allocation_name;
      className = r.allocation_name;
      classId = r.allocation_class;
      source = "allocation";
    } else if (r.allocation_id && !r.decision)
      reason = "Belum terverifikasi — tidak ada konfirmasi";
    else if (r.decision === "NO")
      reason = "Kelas asal menyatakan tidak menggunakan";
    else if (r.decision === "RELEASED")
      reason = "Penggunaan sebelumnya telah dilepas";
    return {
      id: r.id,
      code: r.code,
      floor: r.floor,
      program: r.program,
      status,
      reason,
      className,
      classId,
      source,
      allocationId: r.allocation_id,
    };
  });
  const own = viewer
    ? rows.find((r) => r.allocation_class === viewer.classId)
    : null;
  return {
    viewer,
    session,
    rooms: viewer
      ? rooms
      : rooms.map((room) => ({ ...room, classId: null, allocationId: null })),
    allocation: own
      ? {
          id: own.allocation_id,
          roomId: own.id,
          code: own.code,
          decision: own.decision,
        }
      : null,
    activeRoom: viewer
      ? (rooms.find(
          (r) => r.classId === viewer.classId && r.status === "OCCUPIED",
        ) ?? null)
      : null,
    canAct: canUseSession(viewer, session.shift),
    fetchedAt: now.toISOString(),
    pushKey: viewer ? (process.env.VAPID_PUBLIC_KEY ?? null) : null,
    demoTime:
      process.env.NODE_ENV === "development"
        ? process.env.ROOMWISE_DEV_NOW || null
        : null,
  };
}
export async function getSnapshot(viewer: Viewer | null) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const { rows } = await client.query("SELECT clock_timestamp() AS now");
    const data = await snapshot(client, viewer, operationalNow(rows[0].now));
    await client.query("COMMIT");
    return data;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
export type Action =
  | { type: "confirm"; decision: "YES" | "NO" }
  | { type: "borrow"; roomId: string }
  | { type: "release" };
/** Single building: one transaction lock serializes ALL room mutations.
 * Covers every class/room and allocation-vs-booking race. DB constraints are a second guard.
 * Time is read after waiting for the lock, so queued requests cannot beat a deadline. */
export async function mutate(
  viewer: Viewer,
  action: Action,
  testNow?: Date,
): Promise<string> {
  if (testNow && process.env.NODE_ENV !== "test")
    throw new Error("Test clock forbidden outside tests");
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(881002)");
    const { rows: clock } = await db.query("SELECT clock_timestamp() AS now");
    const now = testNow ?? operationalNow(clock[0].now);
    const { rows: users } = await db.query(
      `SELECT u.id,u.class_id,c.shift,c.both_shifts FROM users u JOIN classes c ON c.id=u.class_id WHERE u.id=$1 AND u.role='COMTING' AND u.active FOR SHARE OF u,c`,
      [viewer.id],
    );
    if (!users[0] || users[0].class_id !== viewer.classId)
      throw new AppError(403, "Anda tidak berwenang melakukan tindakan ini.");
    const state = await snapshot(
      db,
      {
        ...viewer,
        shift: users[0].shift,
        allowedShifts: users[0].both_shifts
          ? ["MORNING", "AFTERNOON"]
          : [users[0].shift],
      },
      now,
    );
    if (!state.canAct)
      throw new AppError(
        409,
        "Tindakan hanya tersedia pada sesi kelas Anda yang sedang berlangsung.",
      );
    const { session, allocation, activeRoom } = state;
    const decide = async (decision: Decision) => {
      if (allocation)
        await db.query(
          `INSERT INTO daily_confirmations(allocation_id,date,decision,updated_at) VALUES($1,$2,$3,$4) ON CONFLICT(allocation_id,date) DO UPDATE SET decision=EXCLUDED.decision,updated_at=EXCLUDED.updated_at`,
          [allocation.id, session.date, decision, now],
        );
    };
    const release = async () => {
      await db.query(
        "UPDATE room_bookings SET released_at=$1 WHERE class_id=$2 AND date=$3 AND shift=$4 AND released_at IS NULL",
        [now, viewer.classId, session.date, session.shift],
      );
      if (allocation && (!allocation.decision || allocation.decision === "YES"))
        await decide("RELEASED");
    };
    let message = "";
    if (action.type === "confirm") {
      if (!allocation || allocation.decision || session.deadlinePassed)
        throw new AppError(
          409,
          "Konfirmasi sudah ditutup. Silakan cari ruangan yang tersedia.",
        );
      if (activeRoom)
        throw new AppError(409, "Kelas Anda sudah menggunakan ruangan.");
      await decide(action.decision);
      message =
        action.decision === "YES"
          ? "Penggunaan " +
            allocation.code +
            " dikonfirmasi hingga " +
            session.endsAt +
            " WIB."
          : allocation.code + " dilepas. Terima kasih sudah mengonfirmasi.";
    } else if (action.type === "borrow") {
      const target = state.rooms.find((r) => r.id === action.roomId);
      if (!target) throw new AppError(404, "Ruangan tidak ditemukan.");
      if (activeRoom?.id === target.id)
        message = "Kelas Anda sudah menggunakan " + target.code + ".";
      else {
        if (target.status !== "AVAILABLE")
          throw new AppError(
            409,
            "Ruangan baru saja digunakan atau masih menunggu konfirmasi. Pilih ruangan lain.",
          );
        await release();
        await db.query(
          "INSERT INTO room_bookings(id,room_id,class_id,date,shift,started_at) VALUES($1,$2,$3,$4,$5,$6)",
          [
            randomUUID(),
            target.id,
            viewer.classId,
            session.date,
            session.shift,
            now,
          ],
        );
        message =
          "Kelas " +
          viewer.className +
          (activeRoom ? " pindah ke " : " meminjam ") +
          target.code +
          " hingga " +
          session.endsAt +
          " WIB.";
      }
    } else {
      if (activeRoom) {
        await release();
        message =
          activeRoom.code + " sudah dilepas dan dapat dipinjam kelas lain.";
      } else message = "Tidak ada ruangan aktif yang perlu dilepas.";
    }
    await db.query("COMMIT");
    return message;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}
