import { defineConfig, type Plugin } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

const PROBE = "/__mao_api_probe";

function readRequestBody(req: { on: (ev: string, fn: (chunk?: Buffer) => void) => void }): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/**
 * Dev-only: forwards GET requests from the browser through Node to bypass CORS when listing models.
 */
function maoApiProbePlugin(): Plugin {
  const attach = (middlewares: { use: (fn: unknown) => void }): void => {
    middlewares.use(async (req, res, next) => {
      const request = req;
      const response = res;
      if (request.url !== PROBE || request.method !== "POST") {
        return next();
      }
      try {
        const raw = await readRequestBody(request);
        const body = JSON.parse(raw) as { url?: unknown; headers?: unknown };
        if (typeof body.url !== "string" || !/^https?:\/\//i.test(body.url)) {
          response.statusCode = 400;
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.end(JSON.stringify({ error: "Invalid url" }));
          return;
        }
        const headers =
          body.headers && typeof body.headers === "object" && body.headers !== null && !Array.isArray(body.headers)
            ? (body.headers as Record<string, string>)
            : {};
        const upstream = await fetch(body.url, { headers });
        const text = await upstream.text();
        response.statusCode = 200;
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.end(
          JSON.stringify({
            status: upstream.status,
            statusText: upstream.statusText,
            body: text,
          }),
        );
      } catch (e) {
        response.statusCode = 500;
        response.setHeader("Content-Type", "application/json; charset=utf-8");
        response.end(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }));
      }
    });
  };

  return {
    name: "mao-api-probe",
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), maoApiProbePlugin()],
});
