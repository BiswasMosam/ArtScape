// Admin Panel Logic
// Use same-origin API so it works on Render without hardcoding localhost.
const API_URL = `${window.location.origin}/api`;

let currentLocation = null;

// Tab switching
function showTab(tabName) {
    const tabs = document.querySelectorAll('.tab-content');
    const buttons = document.querySelectorAll('.tab-btn');
    
    tabs.forEach(tab => tab.classList.add('hidden'));
    buttons.forEach(btn => btn.classList.remove('active'));
    
    if (tabName === 'place') {
        document.getElementById('placeTab').classList.remove('hidden');
        buttons[0].classList.add('active');
    } else {
        document.getElementById('manageTab').classList.remove('hidden');
        buttons[1].classList.add('active');
        loadArtList();
    }
}

// Capture current location
function captureLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser');
        return;
    }

    const statusDiv = document.querySelector('.current-location');
    statusDiv.innerHTML = '<p>📍 Capturing location...</p>';

    navigator.geolocation.getCurrentPosition(
        (position) => {
            currentLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                accuracy: position.coords.accuracy
            };
            
            document.getElementById('currentLat').textContent = 
                `Latitude: ${currentLocation.lat.toFixed(6)}`;
            document.getElementById('currentLng').textContent = 
                `Longitude: ${currentLocation.lng.toFixed(6)}`;
            document.getElementById('currentAccuracy').textContent = 
                `Accuracy: ±${currentLocation.accuracy.toFixed(0)}m`;
            
            document.getElementById('artLat').value = currentLocation.lat;
            document.getElementById('artLng').value = currentLocation.lng;
            
            alert('Location captured successfully!');
        },
        (error) => {
            alert('Failed to get location: ' + error.message);
            console.error('Geolocation error:', error);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

// Place new art installation
async function placeArt(event) {
    event.preventDefault();
    
    if (!currentLocation) {
        alert('Please capture your current location first');
        return;
    }

    const title = document.getElementById('artTitle').value;
    const artist = document.getElementById('artArtist').value;
    const description = document.getElementById('artDescription').value;
    const artType = document.getElementById('artType').value;
    const scale = parseFloat(document.getElementById('artScale').value);
    const fileInput = document.getElementById('artFile');
    
    if (!fileInput.files[0]) {
        alert('Please select an art file');
        return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('artist', artist);
    formData.append('description', description);
    formData.append('artType', artType);
    formData.append('scale', scale);
    formData.append('latitude', currentLocation.lat);
    formData.append('longitude', currentLocation.lng);
    formData.append('artFile', fileInput.files[0]);

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/art/place`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            alert('Art placed successfully!');
            event.target.reset();
            currentLocation = null;
            document.getElementById('currentLat').textContent = 'Latitude: --';
            document.getElementById('currentLng').textContent = 'Longitude: --';
            document.getElementById('currentAccuracy').textContent = 'Accuracy: --';
        } else {
            alert('Failed to place art: ' + data.message);
        }
    } catch (error) {
        alert('Network error. Please try again.');
        console.error('Place art error:', error);
    }
}

// Load and display art list
async function loadArtList() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/art/list`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const artList = await response.json();
            displayArtList(artList);
        } else {
            document.getElementById('artList').innerHTML = 
                '<p>Failed to load art installations</p>';
        }
    } catch (error) {
        console.error('Load art list error:', error);
        document.getElementById('artList').innerHTML = 
            '<p>Network error. Please try again.</p>';
    }
}

function displayArtList(artList) {
    const container = document.getElementById('artList');
    
    if (artList.length === 0) {
        container.innerHTML = '<p>No art installations yet</p>';
        return;
    }

    container.innerHTML = artList.map(art => `
        <div class="art-item">
            <div>
                <h4>${art.title}</h4>
                <p>By ${art.artist}</p>
                <p>📍 ${art.location.coordinates[1].toFixed(6)}, ${art.location.coordinates[0].toFixed(6)}</p>
            </div>
            <div class="art-item-actions">
                <button class="btn-delete" onclick="deleteArt('${art._id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

// Delete art installation
async function deleteArt(artId) {
    if (!confirm('Are you sure you want to delete this art installation?')) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/art/${artId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            alert('Art deleted successfully');
            loadArtList();
        } else {
            alert('Failed to delete art');
        }
    } catch (error) {
        alert('Network error. Please try again.');
        console.error('Delete art error:', error);
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// Check admin access
window.addEventListener('load', () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (!user.isAdmin) {
        alert('Access denied. Admin privileges required.');
        window.location.href = 'dashboard.html';
    }
});
