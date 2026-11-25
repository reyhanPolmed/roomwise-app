import { sendNotification } from "./web-push";
import { pool } from "./db";
import { sessionAt } from "./time";
export async function sendSessionPush(now: Date) {
  const key = process.env.VAPID_PUBLIC_KEY,
    secret = process.env.VAPID_PRIVATE_KEY,
    subject = process.env.VAPID_SUBJECT;
  if (!key || !secret || !subject)
    throw new Error("Web Push is not configured");

  const session = sessionAt(now);
  if (!session.shift || ![420, 780].includes(session.minute))
    return { claimed: 0, sent: 0, failed: 0 };
  const { rows: users } = await pool.query(
    `SELECT DISTINCT u.id FROM users u JOIN room_allocations a ON a.class_id=u.class_id AND a.shift=$1 WHERE u.active AND u.role='COMTING' AND EXISTS(SELECT 1 FROM push_subscriptions s WHERE s.user_id=u.id)`,
    [session.shift],
  );
  let claimed = 0,
    sent = 0,
    failed = 0;
  for (const user of users) {
    const { rowCount } = await pool.query(
      "INSERT INTO push_deliveries(user_id,date,shift) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [user.id, session.date, session.shift],
    );
    if (!rowCount) continue;
    claimed++;
    const { rows: subscriptions } = await pool.query(
      "SELECT * FROM push_subscriptions WHERE user_id=$1",
      [user.id],
    );
    for (const sub of subscriptions) {
      try {
        await sendNotification(sub.endpoint, {
          publicKey: key,
          privateKey: secret,
          subject,
        });
        sent++;
      } catch (error) {
        failed++;
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410)
          await pool.query("DELETE FROM push_subscriptions WHERE endpoint=$1", [
            sub.endpoint,
          ]);
      }
    }
    await pool.query(
      "UPDATE push_deliveries SET outcome='ATTEMPTED' WHERE user_id=$1 AND date=$2 AND shift=$3",
      [user.id, session.date, session.shift],
    );
  }
  return { claimed, sent, failed };
}
