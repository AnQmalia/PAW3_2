(function () {
  const answer = document.getElementById("answer");
  const noaaForm = document.getElementById("noaaForm");
  const tokenInput = document.getElementById("token");
  const endpointSelect = document.getElementById("endpoint");
  const queryParamsInput = document.getElementById("queryParams");

  const allowedEndpoints = [
    "/datasets",
    "/datacategories",
    "/datatypes",
    "/locationcategories",
    "/locations",
    "/data",
  ];

  function buildUrl(endpoint, rawParams) {
    const params = new URLSearchParams(rawParams.trim());
    if (!params.has("limit")) {
      params.set("limit", "25");
    }
    const qs = params.toString();
    return `http://localhost:3000/api/noaa?endpoint=${encodeURIComponent(endpoint)}${qs ? `&${encodeURIComponent(qs)}` : ""}`;
  }

  function renderTable(endpoint, items) {
    if (endpoint === "/data") {
      let html = `
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Data Type</th>
              <th>Station</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
      `;

      items.forEach(function (row) {
        html += `
          <tr>
            <td>${row.date ?? "-"}</td>
            <td>${row.datatype ?? "-"}</td>
            <td>${row.station ?? "-"}</td>
            <td>${row.value ?? "-"}</td>
          </tr>
        `;
      });

      return html + "</tbody></table>";
    }

    let html = `
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Min Date</th>
            <th>Max Date</th>
          </tr>
        </thead>
        <tbody>
    `;

    items.forEach(function (item) {
      html += `
        <tr>
          <td>${item.id ?? "-"}</td>
          <td>${item.name ?? "-"}</td>
          <td>${item.mindate ?? "-"}</td>
          <td>${item.maxdate ?? "-"}</td>
        </tr>
      `;
    });

    return html + "</tbody></table>";
  }

  noaaForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const token = tokenInput.value.trim();
    const endpoint = endpointSelect.value;
    const rawParams = queryParamsInput.value;

    if (!token || !allowedEndpoints.includes(endpoint)) return;

    answer.innerHTML = "<p>Ładowanie danych...</p>";

    fetch(buildUrl(endpoint, rawParams), {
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
          answer.innerHTML = "<p>Brak wyników dla podanych parametrów.</p>";
          return;
        }

        answer.innerHTML = renderTable(endpoint, items);
      })
      .catch(function (error) {
        console.error(error);
        answer.innerHTML = "<p>Wystąpił błąd połączenia.</p>";
      });
  });
})();
