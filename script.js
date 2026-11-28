(function () {
  const answer = document.getElementById("answer");
  const stationsForm = document.getElementById("stationsForm");
  const tokenInput = document.getElementById("token");

  stationsForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const token = tokenInput.value.trim();

    fetch("http://localhost:3000/api/stations?limit=100", {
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

        const stations = data?.results || [];

        if (stations.length === 0) {
          answer.innerHTML = "<p>Brak wyników.</p>";
          return;
        }

        let html = `
          <table>
            <thead>
              <tr>
                <th>Station ID</th>
                <th>Name</th>
                <th>Latitude</th>
                <th>Longitude</th>
              </tr>
            </thead>
            <tbody>
        `;

        stations.forEach(function (station) {
          const id = station.id || "-";
          const name = station.name || "-";
          const latitude = station.latitude ?? "-";
          const longitude = station.longitude ?? "-";

          html += `
            <tr>
              <td>${id}</td>
              <td>${name}</td>
              <td>${latitude}</td>
              <td>${longitude}</td>
            </tr>
          `;
        });

        html += `
            </tbody>
          </table>
        `;

        answer.innerHTML = html;
      });
  });
})();
