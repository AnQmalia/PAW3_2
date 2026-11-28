const http = require("http");

const PORT = 3000;

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-noaa-token");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "GET" && reqUrl.pathname === "/api/stations") {
    const token = req.headers["x-noaa-token"];
    const limit = reqUrl.searchParams.get("limit") || "100";
    const offset = reqUrl.searchParams.get("offset") || "1";

    if (!token) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ message: "Brak nagłówka x-noaa-token" }));
      return;
    }

    try {
      const noaaUrl = `https://www.ncei.noaa.gov/cdo-web/api/v2/stations?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`;

      const noaaResponse = await fetch(noaaUrl, {
        headers: {
          token: String(token).trim(),
        },
      });

      const bodyText = await noaaResponse.text();

      res.writeHead(noaaResponse.status, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(bodyText);
    } catch (error) {
      console.error("Błąd proxy:", error);
      res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ message: "Błąd połączenia z serwerem NOAA" }));
    }
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ message: "Nie znaleziono endpointu" }));
});

server.listen(PORT, () => {
  console.log(`Serwer proxy działa na http://localhost:${PORT}`);
});
