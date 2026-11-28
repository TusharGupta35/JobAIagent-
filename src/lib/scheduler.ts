import cron from "node-cron";
import { runWatchlistScan } from "./pipeline";
import { syncApplicationStatusesFromGmail } from "./gmailStatusSync";
import { prisma } from "./prisma";

const globalForCron = globalThis as unknown as {
  __jobpilotCronStarted?: boolean;
};

export function startDailyScheduler() {
  if (globalForCron.__jobpilotCronStarted) {
    return;
  }

  const expression = process.env.DAILY_SCAN_CRON || "0 8 * * *";
  if (!cron.validate(expression)) {
    console.warn(`[JobPilot Scheduler] Invalid DAILY_SCAN_CRON expression: ${expression}`);
    return;
  }

  globalForCron.__jobpilotCronStarted = true;

  cron.schedule(expression, async () => {
    try {
      const profile = await prisma.candidateProfile.findUnique({ where: { id: "default" } });
      if (!profile?.automationPaused) {
        await syncApplicationStatusesFromGmail(2);
      }
      await runWatchlistScan({
        sendEmail: true,
        includeGmailAlerts: true,
        maxAgeHours: 24,
        runType: "scheduled_scan",
      });
    } catch (err) {
      console.error("[JobPilot Scheduler] Scheduled scan error:", err);
    }
  });

  console.log(`[JobPilot Scheduler] Active on cron schedule: ${expression}`);
}
