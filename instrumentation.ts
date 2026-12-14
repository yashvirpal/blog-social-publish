export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const cron = await import("node-cron");
  const { pollAndSummarize } = await import("./lib/pipeline");
  const { isGoogleConnected } = await import("./lib/gmail");

  const hours = Number(process.env.EMAIL_POLL_INTERVAL_HOURS) || 4;
  const cronExpression = `0 */${hours} * * *`;

  cron.schedule(cronExpression, async () => {
    const { connected } = await isGoogleConnected();
    if (!connected) return;

    try {
      const result = await pollAndSummarize();
      console.log("[email-poll]", result);
    } catch (error) {
      console.error("[email-poll] failed", error);
    }
  });

  console.log(`[scheduler] email poll scheduled every ${hours}h (${cronExpression})`);
}
