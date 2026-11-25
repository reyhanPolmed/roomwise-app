import { scriptPool, reportDatabaseFailure } from "./database";
import { migrate } from "./migrate";
import { seed } from "./seed";
import { campusFloors } from "../src/lib/campus";
const pool = scriptPool();
try {
  const client = await pool.connect();
  try {
    await migrate(client);
    await seed(client);
    const { rows } = await client.query(
      "SELECT code,floor,program FROM rooms WHERE active ORDER BY floor,code",
    );
    for (const floor of campusFloors)
      for (const code of floor.rooms)
        if (
          !rows.some(
            (row) =>
              row.code === code &&
              row.floor === floor.floor &&
              row.program === floor.program,
          )
        )
          throw new Error("Inventory verification failed");
    console.log(
      JSON.stringify(
        {
          connected: true,
          migrated: true,
          verified: true,
          activeRooms: rows.length,
          inventory: rows,
        },
        null,
        2,
      ),
    );
  } finally {
    client.release();
  }
} catch (error) {
  reportDatabaseFailure(error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
