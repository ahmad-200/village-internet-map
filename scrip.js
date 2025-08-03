// Initialize map
var map = L.map('map').setView([30.3753, 69.3451], 5);

// Add OpenStreetMap tiles
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
}).addTo(map);

var markers = [];
let activeFilters = ["Good", "Weak", "No Internet"];
let villages = []; // Will be filled from CSV

function getColor(status) {
    if (status.trim().toLowerCase() === "no internet") return "red";
    if (status.trim().toLowerCase() === "weak") return "orange";
    return "limegreen"; // default Good
}

function renderMarkers(activeFilters) {
    markers.forEach(m => map.removeLayer(m));
    markers = [];

    const visibleVillages = [];

    villages.forEach(v => {
        const status = v.status.trim();
        if (activeFilters.includes(status)) {
            var lat = parseFloat(v.lat);
            var lon = parseFloat(v.lon);
            var marker = L.circleMarker([lat, lon], {
                color: getColor(status),
                radius: 10,
                fillOpacity: 0.8
            }).addTo(map);

            marker.bindPopup(`<b>${v.name}</b><br>Status: ${v.status}`);
            markers.push(marker);
            visibleVillages.push([lat, lon]);
        }
    });

    // Zoom to visible markers only
    if (visibleVillages.length > 0) {
        var bounds = L.latLngBounds(visibleVillages);
        map.fitBounds(bounds.pad(0.2)); // Add slight padding around the markers
    }
}

// Load CSV using PapaParse
Papa.parse("villages.csv", {
    download: true,
    header: true,
    complete: function (results) {
        villages = results.data.filter(v => v.name && v.lat && v.lon && v.status);
        renderMarkers(activeFilters);
    }
});

// Button Filter Logic
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        this.classList.toggle('inactive');
        activeFilters = Array.from(document.querySelectorAll('.filter-btn'))
            .filter(b => !b.classList.contains('inactive'))
            .map(b => b.dataset.status);
        renderMarkers(activeFilters);
    });
});

// Form Submit Logic
document.getElementById('internetForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const form = e.target;
    const village = encodeURIComponent(form.village.value);
    const status = encodeURIComponent(form.status.value);
    const comments = encodeURIComponent(form.comments.value);

    const url = `https://script.google.com/macros/s/AKfycbyEugu0_oQ5ezSX86H92Y4M8Y4D6qMdxeQxUV0D9QW9E0tBTnDNbOTUU_o7RZN6tKng/exec?village=${village}&status=${status}&comments=${comments}`;

    fetch(url)
        .then(res => res.json()) // Properly parse JSON response
        .then(data => {
            if (data.result === "success") {
                document.getElementById('formMsg').textContent = "✅ Report submitted!";
                form.reset();
            } else {
                document.getElementById('formMsg').textContent = "❌ Submission failed.";
                console.warn("Unexpected response:", data);
            }
        })
        .catch(err => {
            document.getElementById('formMsg').textContent = "❌ Submission failed.";
            console.error("Network error:", err);
        });
});
