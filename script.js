(function () {
  const form = document.getElementById("noaaForm");
  const tokenInput = document.getElementById("token");
  const endpointSelect = document.getElementById("endpoint");
  const paramsInput = document.getElementById("params");
  const stateFilterForm = document.getElementById("stateFilterForm");
  const stateInput = document.getElementById("stateInput");
  const answer = document.getElementById("answer");

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    const token = tokenInput.value.trim();
    const endpoint = endpointSelect.value;
    const rawParams = paramsInput.value.trim().replace(/^\?/, "");

    if (!token) return;

    const url = `http://localhost:3000/api/noaa?endpoint=${encodeURIComponent(endpoint)}${rawParams ? `&qs=${encodeURIComponent(rawParams)}` : ""}`;

    fetch(url, {
      headers: {
        "x-noaa-token": token,
      },
    })
      .then(function (response) {
        if (!response.ok) {
          answer.innerHTML = `<p>Błąd HTTP: ${response.status}</p>`;
          return null;
        }
        return response.json();
      })
      .then(function (data) {
        if (!data) return;

        const items = data?.results || [];
        if (items.length === 0) {
          answer.innerHTML = "<p>Brak wyników.</p>";
          return;
        }

        const keys = Object.keys(items[0]);
        let html = "<table><thead><tr>";
        keys.forEach(function (key) {
          html += `<th>${key}</th>`;
        });
        html += "</tr></thead><tbody>";

        items.forEach(function (item) {
          html += "<tr>";
          keys.forEach(function (key) {
            html += `<td>${item[key] ?? "-"}</td>`;
          });
          html += "</tr>";
        });

        html += "</tbody></table>";
        answer.innerHTML = html;
      })
      .catch(function (error) {
        console.error(error);
        answer.innerHTML = "<p>Błąd połączenia.</p>";
      });
  });

  stateFilterForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const token = tokenInput.value.trim();
    const stateCode = stateInput.value.trim().toUpperCase();

    if (!token || !stateCode) return;

    const qs = `limit=1000&locationid=${encodeURIComponent(`FIPS:${stateCode}`)}`;
    const url = `http://localhost:3000/api/noaa?endpoint=${encodeURIComponent("/stations")}&qs=${encodeURIComponent(qs)}`;

    fetch(url, {
      headers: {
        "x-noaa-token": token,
      },
    })
      .then(function (response) {
        if (!response.ok) {
          answer.innerHTML = `<p>Błąd HTTP: ${response.status}</p>`;
          return null;
        }
        return response.json();
      })
      .then(function (data) {
        if (!data) return;

        const stations = (data?.results || []).filter(function (station) {
          const id = String(station.id || "");
          return (
            id.startsWith(`${stateCode}:`) ||
            (station.datacoverage !== undefined && id.includes(stateCode))
          );
        });

        const matchedStations = (data?.results || []).filter(
          function (station) {
            const parts = String(station.id || "").split(":");
            const statePart = parts.length > 1 ? parts[0] : "";
            return (
              String(station.state || "").toUpperCase() === stateCode ||
              statePart.toUpperCase() === stateCode
            );
          },
        );

        const list = matchedStations.length > 0 ? matchedStations : stations;

        if (list.length === 0) {
          answer.innerHTML = "<p>Brak wyników.</p>";
          return;
        }

        let html = `
          <table>
            <thead>
              <tr>
                <th>Station ID</th>
                <th>Name</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
        `;

        list.forEach(function (station) {
          const stationId = station.id ?? "-";
          const name = station.name ?? "-";
          const state = station.state ?? stateCode;

          html += `
            <tr>
              <td>${stationId}</td>
              <td>${name}</td>
              <td>${state}</td>
            </tr>
          `;
        });

        html += "</tbody></table>";
        answer.innerHTML = html;
      })
      .catch(function (error) {
        console.error(error);
        answer.innerHTML = "<p>Błąd połączenia.</p>";
      });
  });
})();
