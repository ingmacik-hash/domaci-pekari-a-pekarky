export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkConfig } = await import("./instrumentation-node");
    checkConfig();
  }
}
