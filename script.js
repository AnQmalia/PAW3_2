(function () {
  const form = document.getElementById("noaaForm");
  const tokenInput = document.getElementById("token");
  const endpointSelect = document.getElementById("endpoint");
  const paramsInput = document.getElementById("params");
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
})();
