// Dashboard Logic
const API_BASE = window.location.pathname.includes('ArtScape') ? '/ArtScape' : '';
const API_URL = `${window.location.origin}${API_BASE}/api`;

window.addEventListener('load', async () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    // Display user name
    document.getElementById('userName').textContent = user.name || 'User';
    
    // Show admin card if user is admin
    if (user.isAdmin) {
        document.querySelectorAll('.admin-only').forEach(el => {
            el.classList.remove('hidden');
        });
    }
    
    // Load stats
    await loadStats();
});

async function loadStats() {
    try {
        const token = localStorage.getItem('token');
        
        // Get total art count
        const artResponse = await fetch(`${API_URL}/art/list`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (artResponse.ok) {
            const artList = await artResponse.json();
            document.getElementById('totalArt').textContent = artList.length;
            
            // Get user location to count nearby art
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const userLat = position.coords.latitude;
                        const userLng = position.coords.longitude;
                        
                        const nearby = artList.filter(art => {
                            const distance = calculateDistance(
                                userLat, userLng,
                                art.location.coordinates[1],
                                art.location.coordinates[0]
                            );
                            return distance < 1000; // Within 1km
                        });
                        
                        document.getElementById('nearbyArt').textContent = nearby.length;
                    },
                    (error) => {
                        console.error('Location error:', error);
                        document.getElementById('nearbyArt').textContent = '--';
                    }
                );
            }
        }
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}
