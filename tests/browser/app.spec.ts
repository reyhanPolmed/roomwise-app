import { test, expect, type Page } from "@playwright/test";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const email = "a-1a@example.test";
async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email komting").fill(email);
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill(process.env.SEED_PASSWORD!);
  const [loginResponse] = await Promise.all([
    page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/auth/login") &&
        response.request().method() === "POST",
    ),
    page.getByRole("button", { name: "Masuk", exact: true }).click(),
  ]);
  expect(loginResponse.status()).toBe(200);
  await expect(page).toHaveURL(/\/$/, { timeout: 20000 });
  await expect(
    page.getByRole("heading", { name: /Halo, Komting/ }),
  ).toBeVisible({ timeout: 20000 });
}
async function assertNoOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBeTruthy();
}
test("real login, authenticated data, filters, role boundary, offline and logout", async ({
  page,
  context,
}) => {
  await page.goto("/rooms");
  await expect(page).toHaveURL(/\/rooms/);
  await page.goto("/");
  await login(page);
  const snapshot = await page.request.get("/api/snapshot");
  expect(snapshot.ok()).toBeTruthy();
  const data = await snapshot.json();
  expect(data.viewer.classId).toBe("A-1A");
  expect(data.rooms).toHaveLength(19);
  const forbidden = await page.request.post("/api/rooms/action", {
    headers: { Origin: "https://invalid.example" },
    data: { type: "release" },
  });
  expect(forbidden.status()).toBe(403);
  await page.goto("/rooms");
  await page.getByRole("button", { name: "Lantai 1", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Lihat ruangan 1/ }),
  ).toHaveCount(5);
  await page.getByRole("button", { name: "Lihat ruangan 103" }).click();
  await expect(page.locator("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Lihat ruangan 103" }),
  ).toBeFocused();
  await context.setOffline(true);
  await expect(
    page.getByText("Anda sedang offline.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Perbarui status ruangan" }),
  ).toBeDisabled();
  await context.setOffline(false);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Halo, Komting/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keluar dari akun" }).click();
  await expect(page).toHaveURL(/\/login/);
  const publicSnapshot = await page.request.get("/api/snapshot");
  expect(publicSnapshot.status()).toBe(200);
  expect((await publicSnapshot.json()).viewer).toBeNull();
});

test("students browse without login and cannot mutate through UI or HTTP", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByText("Anda dapat melihat status ruangan.", { exact: false }),
  ).toBeVisible();
  const response = await page.request.get("/api/snapshot");
  const data = await response.json();
  expect(response.status()).toBe(200);
  expect(data.viewer).toBeNull();
  expect(data.canAct).toBe(false);
  expect(data.rooms).toHaveLength(19);
  await page.goto("/rooms");
  await page.getByRole("button", { name: "Lihat ruangan 103" }).click();
  await expect(page.locator("dialog")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pinjam ruangan", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Selesai menggunakan ruangan" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Aktifkan notifikasi" }),
  ).toHaveCount(0);
  for (const action of [
    { type: "borrow", roomId: "103", class_id: "A-1A" },
    { type: "confirm", decision: "YES" },
    { type: "release" },
  ]) {
    const mutation = await page.request.post("/api/rooms/action", {
      headers: { Origin: new URL(page.url()).origin },
      data: action,
    });
    expect(mutation.status()).toBe(401);
  }
  await page.keyboard.press("Escape");
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await assertNoOverflow(page);
    await page.screenshot({
      path: ".scratch/screenshots/student-" + width + ".png",
      fullPage: true,
    });
  }
});
test("viewer changes from komting to anonymous with an open dialog without a crash", async ({
  page,
}) => {
  const snapshot = await (await page.request.get("/api/snapshot")).json();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  snapshot.viewer = {
    id: "test-viewer",
    name: "Test Komting",
    email: "test@example.test",
    classId: "TRJT23A",
    className: "TRJT23A",
    program: "Teknik Telekomunikasi",
    shift: "MORNING",
  };
  snapshot.canAct = true;
  await page.route("**/api/snapshot", (route) =>
    route.fulfill({ json: snapshot }),
  );
  await page.goto("/rooms");
  await expect(page.getByText("Kelas TRJT23A", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lihat ruangan 103" }).click();
  await expect(page.locator("dialog")).toBeVisible();
  snapshot.viewer = null;
  snapshot.canAct = false;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(
    page
      .locator("dialog")
      .getByRole("button", { name: "Pinjam ruangan", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.locator("dialog").getByText("Kelas peminjam", { exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("link", { name: "Masuk sebagai komting", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("service worker does not serve a stale development bundle from cache", async ({
  page,
}) => {
  await page.goto("/rooms");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const result = await page.evaluate(async () => {
    const url = new URL(
      "/_next/static/roomwise-stale-regression.js",
      location.origin,
    ).href;
    const cache = await caches.open("roomwise-shell-v2");
    await cache.put(
      url,
      new Response("STALE_DEVELOPMENT_CODE", {
        headers: { "Content-Type": "text/javascript" },
      }),
    );
    try {
      const response = await fetch(url);
      return { status: response.status, body: await response.text() };
    } finally {
      await cache.delete(url);
    }
  });
  expect(result.status).toBe(404);
  expect(result.body).not.toBe("STALE_DEVELOPMENT_CODE");
});

test("responsive screens, 200% text scaling and safe static caching", async ({
  page,
}) => {
  await login(page);
  for (const width of [320, 360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await assertNoOverflow(page);
    await page.screenshot({
      path: ".scratch/screenshots/home-" + width + ".png",
      fullPage: true,
    });
    await page.goto("/rooms");
    await page
      .getByRole("button", { name: "Semua lantai", exact: true })
      .click();
    await assertNoOverflow(page);
    await page.screenshot({
      path: ".scratch/screenshots/rooms-" + width + ".png",
      fullPage: true,
    });
    await page.goto("/");
  }
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await assertNoOverflow(page);
  await page.evaluate(() => (document.documentElement.style.fontSize = ""));
  await page.evaluate(() => navigator.serviceWorker.ready);
  const paths = await page.evaluate(async () => {
    const keys = await caches.keys();
    return (
      await Promise.all(
        keys.map(async (key) =>
          (await (await caches.open(key)).keys()).map(
            (request) => new URL(request.url).pathname,
          ),
        ),
      )
    ).flat();
  });
  expect(paths.some((p) => p.startsWith("/api/"))).toBeFalsy();
  expect(paths).toContain("/offline.html");
});
test("login design on mobile and desktop", async ({ page }) => {
  await page.goto("/login");
  for (const width of [320, 360, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await assertNoOverflow(page);
    await page.screenshot({
      path: ".scratch/screenshots/login-" + width + ".png",
      fullPage: true,
    });
  }
});
test("test-only UI fixture: confirmation, borrowing dialog and release", async ({
  page,
}) => {
  // Server rules are exercised against real PostgreSQL in integration.test.ts.
  // Only the browser presentation uses a fixed 07:05 snapshot, since live time may be outside sessions.
  await login(page);
  const real = await (await page.request.get("/api/snapshot")).json();
  const fixture = structuredClone(real);
  fixture.session = {
    ...fixture.session,
    shift: "MORNING",
    label: "Sesi pagi",
    deadline: "07:10",
    endsAt: "12:00",
    deadlinePassed: false,
    serverNow: new Date().toISOString(),
    nextChange: new Date(Date.now() + 3600000).toISOString(),
  };
  fixture.canAct = true;
  fixture.activeRoom = null;
  fixture.allocation = {
    id: "alloc-A-1A",
    roomId: "301",
    code: "301",
    decision: null,
  };
  fixture.rooms = fixture.rooms.map((r: { id: string }) => ({
    ...r,
    status: r.id === "301" ? "PENDING" : "AVAILABLE",
    reason:
      r.id === "301"
        ? "Menunggu jawaban kelas A-1A"
        : "Tidak ada alokasi pada sesi ini",
    classId: r.id === "301" ? "A-1A" : null,
    className: r.id === "301" ? "A-1A" : null,
  }));
  await page.route("**/api/snapshot", (route) =>
    route.fulfill({ json: fixture }),
  );
  let rejectBorrow = true;
  await page.route("**/api/rooms/action", async (route) => {
    const action = route.request().postDataJSON();
    if (action.type === "borrow" && rejectBorrow) {
      rejectBorrow = false;
      await route.fulfill({
        status: 409,
        json: { error: "Ruangan baru saja digunakan. Pilih ruangan lain." },
      });
      return;
    }
    if (action.type === "confirm") {
      fixture.allocation.decision = action.decision;
      const room = fixture.rooms.find((r: { id: string }) => r.id === "301");
      room.status = "OCCUPIED";
      fixture.activeRoom = room;
    } else if (action.type === "borrow") {
      fixture.activeRoom = fixture.rooms.find(
        (r: { id: string }) => r.id === action.roomId,
      );
      fixture.activeRoom.status = "OCCUPIED";
      fixture.activeRoom.classId = "A-1A";
    } else fixture.activeRoom = null;
    await route.fulfill({ json: { message: "Tindakan berhasil disimpan." } });
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Konfirmasi dulu, yuk." }),
  ).toBeVisible();
  await page.screenshot({
    path: ".scratch/screenshots/confirmation-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Ya, digunakan" }).click();
  await expect(
    page.getByRole("button", { name: "Selesai menggunakan ruangan" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Selesai menggunakan ruangan" })
    .click();
  await page.getByRole("button", { name: "Ya, selesai" }).click();
  await expect(
    page.getByRole("heading", { name: "Belum ada ruangan aktif" }),
  ).toBeVisible();
  await page.goto("/rooms");
  await page.getByRole("button", { name: "Lihat ruangan 106" }).click();
  await expect(
    page.getByRole("button", { name: "Pinjam ruangan", exact: true }),
  ).toBeDisabled();
  await page.screenshot({
    path: ".scratch/screenshots/borrow-desktop.png",
    fullPage: true,
  });
  await page.getByRole("checkbox", { name: /Saya sudah memastikan/ }).check();
  await page
    .getByRole("button", { name: "Pinjam ruangan", exact: true })
    .click();
  await expect(page.locator("dialog")).toBeVisible();
  await expect(page.locator("dialog").getByRole("alert")).toHaveText(
    "Ruangan baru saja digunakan. Pilih ruangan lain.",
  );
  await page
    .getByRole("button", { name: "Pinjam ruangan", exact: true })
    .click();
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.setViewportSize({ width: 320, height: 850 });
  await page.getByRole("button", { name: "Lihat ruangan 107" }).click();
  await assertNoOverflow(page);
  await page.screenshot({
    path: ".scratch/screenshots/borrow-mobile.png",
    fullPage: false,
  });
  await page.keyboard.press("Escape");
  fixture.pushKey = "test-only-public-key";
  fixture.activeRoom = null;
  fixture.allocation.decision = null;
  await page.addInitScript(() => {
    Object.defineProperty(Notification, "requestPermission", {
      value: async () => "denied",
      configurable: true,
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Aktifkan notifikasi" }).click();
  await expect(
    page.getByText(
      "Notifikasi tidak diizinkan. Konfirmasi tetap tersedia di beranda.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Konfirmasi dulu, yuk." }),
  ).toBeVisible();
  await expect(page.getByText("07:10 WIB", { exact: true })).toBeVisible();
});
