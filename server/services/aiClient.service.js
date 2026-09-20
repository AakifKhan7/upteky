import fs from "node:fs/promises";

const getConfiguration = () => {
  const baseUrl = process.env.AI_SERVICE_URL;
  const secret = process.env.AI_SERVICE_SECRET;
  if (!baseUrl || !secret) {
    const error = new Error("AI service is not configured");
    error.statusCode = 503;
    throw error;
  }
  return { baseUrl, secret };
};

const request = async (path, options) => {
  const { baseUrl, secret } = getConfiguration();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Number(process.env.AI_TIMEOUT_MS || 120000));

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        ...options.headers,
        "X-Service-Token": secret,
      },
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || `AI service returned ${response.status}`);
      error.statusCode = response.status >= 500 ? 503 : response.status;
      throw error;
    }
    return data;
  } catch (error) {
    if (!error.statusCode) {
      error.statusCode = 503;
      error.message = error.name === "AbortError" ? "AI service request timed out" : "AI service is unavailable";
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const aiClient = {
  post: async (path, payload) =>
    request(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  postMultipart: async (path, payload, files) => {
    const form = new FormData();
    form.append("payload", JSON.stringify(payload));

    for (const file of files) {
      const contents = await fs.readFile(file.storagePath);
      form.append("files", new Blob([contents], { type: file.mimeType }), file.originalName);
    }

    return request(path, { method: "POST", body: form });
  },
};

export default aiClient;
