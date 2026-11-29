(function () {
  const form = document.getElementById("noaaForm");
  const tokenInput = document.getElementById("token");
  const endpointSelect = document.getElementById("endpoint");
  const paramsInput = document.getElementById("params");
  const stateFilterForm = document.getElementById("stateFilterForm");
  const stateInput = document.getElementById("stateInput");
  const datasetsChartBtn = document.getElementById("datasetsChartBtn");
  const multiDateForm = document.getElementById("multiDateForm");
  const datasetidInput = document.getElementById("datasetidInput");
  const locationidInput = document.getElementById("locationidInput");
  const datesInput = document.getElementById("datesInput");
  const answer = document.getElementById("answer");
  const chartCanvas = document.getElementById("decadesChart");

  let decadesChartInstance = null;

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

  datasetsChartBtn.addEventListener("click", function () {
    const token = tokenInput.value.trim();
    if (!token) return;

    const qs = "limit=1000";
    const url = `http://localhost:3000/api/noaa?endpoint=${encodeURIComponent("/datasets")}&qs=${encodeURIComponent(qs)}`;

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

        const datasets = data?.results || [];
        if (datasets.length === 0) {
          answer.innerHTML = "<p>Brak wyników.</p>";
          return;
        }

        const decadeCounts = {};
        let html = `
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>mindate</th>
                <th>maxdate</th>
              </tr>
            </thead>
            <tbody>
        `;

        datasets.forEach(function (ds) {
          const id = ds.id ?? "-";
          const name = ds.name ?? "-";
          const mindate = ds.mindate ?? "-";
          const maxdate = ds.maxdate ?? "-";

          html += `
            <tr>
              <td>${id}</td>
              <td>${name}</td>
              <td>${mindate}</td>
              <td>${maxdate}</td>
            </tr>
          `;

          const yearMatch = String(mindate).match(/^(\d{4})/);
          if (yearMatch) {
            const year = Number(yearMatch[1]);
            const decadeStart = Math.floor(year / 10) * 10;
            const decadeLabel = `${decadeStart}s`;
            decadeCounts[decadeLabel] = (decadeCounts[decadeLabel] || 0) + 1;
          }
        });

        html += "</tbody></table>";
        answer.innerHTML = html;

        const sortedDecades = Object.keys(decadeCounts).sort();
        const counts = sortedDecades.map(function (label) {
          return decadeCounts[label];
        });

        if (decadesChartInstance) {
          decadesChartInstance.destroy();
        }

        decadesChartInstance = new Chart(chartCanvas, {
          type: "bar",
          data: {
            labels: sortedDecades,
            datasets: [
              {
                label: "Liczba datasetów według dekady rozpoczęcia (mindate)",
                data: counts,
              },
            ],
          },
        });
      })
      .catch(function (error) {
        console.error(error);
        answer.innerHTML = "<p>Błąd połączenia.</p>";
      });
  });

  multiDateForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const token = tokenInput.value.trim();
    const datasetid = datasetidInput.value.trim();
    const locationid = locationidInput.value.trim();
    const dates = datesInput.value
      .split(",")
      .map(function (d) {
        return d.trim();
      })
      .filter(Boolean);

    if (!token || !datasetid || !locationid || dates.length === 0) return;

    const requests = dates.map(function (date) {
      const qs = `datasetid=${encodeURIComponent(datasetid)}&locationid=${encodeURIComponent(locationid)}&startdate=${encodeURIComponent(date)}&enddate=${encodeURIComponent(date)}&limit=1000`;
      const url = `http://localhost:3000/api/noaa?endpoint=${encodeURIComponent("/data")}&qs=${encodeURIComponent(qs)}`;

      return fetch(url, {
        headers: {
          "x-noaa-token": token,
        },
      }).then(function (response) {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        return response.json();
      });
    });

    Promise.all(requests)
      .then(function (responses) {
        const allRows = [];
        responses.forEach(function (data) {
          const results = data?.results || [];
          results.forEach(function (item) {
            allRows.push(item);
          });
        });

        allRows.sort(function (a, b) {
          const dateA = String(a.date || "");
          const dateB = String(b.date || "");
          return dateA.localeCompare(dateB);
        });

        if (allRows.length === 0) {
          answer.innerHTML = "<p>Brak wyników.</p>";
          return;
        }

        let html = `
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Datatype</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
        `;

        allRows.forEach(function (row) {
          const dateVal = row.date ?? "-";
          const datatypeVal = row.datatype ?? "-";
          const valueVal = row.value ?? "-";

          html += `
            <tr>
              <td>${dateVal}</td>
              <td>${datatypeVal}</td>
              <td>${valueVal}</td>
            </tr>
          `;
        });

        html += "</tbody></table>";
        answer.innerHTML = html;
      })
      .catch(function (error) {
        console.error(error);
        answer.innerHTML = `<p>Błąd pobierania: ${error.message || "Błąd połączenia."}</p>`;
      });
  });
})();
