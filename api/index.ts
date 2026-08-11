import app from "../src/index.js";

export const runtime = "nodejs";

export default async function handler(req: any, res: any) {
  // Deteksi jika req adalah Node.js IncomingMessage (Vercel Serverless Node Runtime)
  if (req && req.headers && typeof req.headers.get !== "function") {
    const protocol = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
    const url = new URL(req.url || "/", `${protocol}://${host}`);

    const headers = new Headers();
    for (const [key, val] of Object.entries(req.headers)) {
      if (val !== undefined) {
        if (Array.isArray(val)) {
          val.forEach((v) => headers.append(key, v));
        } else {
          headers.set(key, val as string);
        }
      }
    }

    const method = req.method || "GET";
    const hasBody = method !== "GET" && method !== "HEAD";

    const webReq = new Request(url.toString(), {
      method,
      headers,
      body: hasBody ? (req as any) : undefined,
      // @ts-ignore
      duplex: "half",
    });

    const webRes = await app.fetch(webReq);

    res.statusCode = webRes.status;
    webRes.headers.forEach((value: string, key: string) => {
      res.setHeader(key, value);
    });

    const arrayBuffer = await webRes.arrayBuffer();
    res.end(Buffer.from(arrayBuffer));
    return;
  }

  // Jika req sudah bertipe Web Standard Request
  return app.fetch(req);
}
