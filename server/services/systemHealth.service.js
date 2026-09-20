import mongoose from "mongoose";

const getAiStatus = async () => {
  if (!process.env.AI_SERVICE_URL) return "not-configured";

  try {
    const response = await fetch(`${process.env.AI_SERVICE_URL.replace(/\/$/, "")}/health`, {
      signal: AbortSignal.timeout(2500),
    });
    return response.ok ? "ok" : "unavailable";
  } catch {
    return "unavailable";
  }
};

const systemHealthService = {
  getStatus: async () => {
    const database = mongoose.connection.readyState === 1 ? "ok" : "unavailable";
    const ai = await getAiStatus();
    const status = database === "ok" && ai === "ok" ? "ok" : "degraded";
    return { status, services: { api: "ok", database, ai } };
  },
};

export default systemHealthService;
