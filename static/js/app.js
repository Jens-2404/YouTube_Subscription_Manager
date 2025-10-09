/**
 * YouTube Subscription Manager - Frontend JavaScript
 * Basiert auf CLAUDE.md Phase 2-5
 */

let channelsData = [];
let currentSortType = 'default';
let searchQuery = '';

// Theme Toggle (Dark/Light Mode - Phase 4)
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');

if (themeToggle) {
    // Gespeichertes Theme laden
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-bs-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-bs-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        document.documentElement.setAttribute('data-bs-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    });
}

function updateThemeIcon(theme) {
    if (themeIcon) {
        themeIcon.className = theme === 'light' ? 'bi bi-moon-stars' : 'bi bi-sun';
    }
}

// Demo-Modus Button
const loadDemoBtn = document.getElementById('loadDemo');
if (loadDemoBtn) {
    loadDemoBtn.addEventListener('click', loadDemoData);
}

// Kanäle laden Button (Voll-Modus)
const loadChannelsBtn = document.getElementById('loadChannels');
if (loadChannelsBtn) {
    loadChannelsBtn.addEventListener('click', () => loadChannels(false));
}

// Kanäle laden Button (Lite-Modus)
const loadChannelsLiteBtn = document.getElementById('loadChannelsLite');
if (loadChannelsLiteBtn) {
    loadChannelsLiteBtn.addEventListener('click', () => loadChannels(true));
}

// Export CSV Button
const exportCSVBtn = document.getElementById('exportCSV');
if (exportCSVBtn) {
    exportCSVBtn.addEventListener('click', exportToCSV);
}

// Such- und Sortier-Controls
const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearch');
const filterControls = document.getElementById('filterControls');

if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        applyFiltersAndSort();
    });
}

if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        applyFiltersAndSort();
    });
}

// Sort dropdown listeners
document.querySelectorAll('[data-sort]').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        currentSortType = e.currentTarget.dataset.sort;

        // Update button text
        const sortNames = {
            'default': 'Standard',
            'name-asc': 'Name (A-Z)',
            'name-desc': 'Name (Z-A)',
            'subs-desc': 'Abonnenten ↓',
            'videos-desc': 'Videos ↓',
            'date-desc': 'Upload (Neueste)',
            'date-asc': 'Upload (Älteste)'
        };
        document.getElementById('sortButton').innerHTML =
            `<i class="bi bi-sort-down"></i> Sortieren: ${sortNames[currentSortType]}`;

        applyFiltersAndSort();
    });
});

// Keyboard shortcut (Ctrl+K for search)
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInput?.focus();
    }
});

/**
 * Filtert und sortiert Kanäle
 */
function applyFiltersAndSort() {
    let filtered = [...channelsData];

    // Apply search filter
    if (searchQuery) {
        filtered = filtered.filter(channel =>
            channel.title.toLowerCase().includes(searchQuery)
        );
    }

    // Apply sort
    filtered = sortChannels(filtered, currentSortType);

    // Update display
    displayChannels(filtered);

    // Update stats with filtered count
    if (searchQuery) {
        document.getElementById('totalChannels').textContent =
            `${filtered.length} (von ${channelsData.length})`;
    } else {
        updateStats(channelsData);
    }
}

/**
 * Sortiert Kanäle nach gewähltem Kriterium
 */
function sortChannels(channels, sortType) {
    const sorted = [...channels];

    switch(sortType) {
        case 'name-asc':
            return sorted.sort((a, b) => a.title.localeCompare(b.title));

        case 'name-desc':
            return sorted.sort((a, b) => b.title.localeCompare(a.title));

        case 'subs-desc':
            return sorted.sort((a, b) => {
                const aCount = a.subscriberCount === 'N/A' ? 0 : parseInt(a.subscriberCount);
                const bCount = b.subscriberCount === 'N/A' ? 0 : parseInt(b.subscriberCount);
                return bCount - aCount;
            });

        case 'videos-desc':
            return sorted.sort((a, b) => parseInt(b.videoCount) - parseInt(a.videoCount));

        case 'date-desc':
            return sorted.sort((a, b) => (b.lastUpload || '').localeCompare(a.lastUpload || ''));

        case 'date-asc':
            return sorted.sort((a, b) => (a.lastUpload || '').localeCompare(b.lastUpload || ''));

        case 'default':
        default:
            return sorted.sort((a, b) => (b.lastUpload || '').localeCompare(a.lastUpload || ''));
    }
}

/**
 * Lädt Demo-Daten (für Quota-Überschreitung)
 */
async function loadDemoData() {
    const spinner = document.getElementById('loadingSpinner');
    const statsContainer = document.getElementById('statsContainer');
    const channelTabs = document.getElementById('channelTabs');

    // UI zurücksetzen
    spinner.style.display = 'block';
    statsContainer.style.display = 'none';
    channelTabs.style.display = 'none';
    loadDemoBtn.disabled = true;

    try {
        const response = await fetch('/api/demo');
        const data = await response.json();

        if (data.error) {
            showError(data.error);
            return;
        }

        channelsData = data.channels;

        // Statistiken aktualisieren
        updateStats(channelsData);

        // Kanäle in Tabs anzeigen
        displayChannels(channelsData);

        // UI aktivieren
        statsContainer.style.display = 'flex';
        channelTabs.style.display = 'flex';
        filterControls.style.display = 'flex';
        exportCSVBtn.disabled = false;

        // Info anzeigen
        alert('✅ Demo-Daten geladen! Dies sind Test-Daten zur Demonstration der App.');

    } catch (error) {
        showError('Fehler beim Laden der Demo-Daten: ' + error.message);
    } finally {
        spinner.style.display = 'none';
        loadDemoBtn.disabled = false;
    }
}

/**
 * Lädt alle YouTube-Kanäle vom Backend
 * Implementiert Phase 2 aus CLAUDE.md
 * @param {boolean} liteMode - true für Quota-sparenden Lite-Modus, false für Voll-Modus
 */
async function loadChannels(liteMode = false) {
    const spinner = document.getElementById('loadingSpinner');
    const statsContainer = document.getElementById('statsContainer');
    const channelTabs = document.getElementById('channelTabs');
    const loadingText = document.querySelector('#loadingSpinner p');

    // UI zurücksetzen
    spinner.style.display = 'block';
    statsContainer.style.display = 'none';
    channelTabs.style.display = 'none';
    loadChannelsBtn.disabled = true;
    if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = true;

    // Loading-Text anpassen
    if (liteMode) {
        loadingText.textContent = 'Lade YouTube-Kanäle (Lite-Modus, Quota-sparend)...';
    } else {
        loadingText.textContent = 'Lade YouTube-Kanäle (Voll-Modus)...';
    }

    try {
        const url = liteMode ? '/api/subscriptions?lite=true' : '/api/subscriptions';
        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            showError(data.error);
            return;
        }

        channelsData = data.channels;

        // Info über verwendete Quota anzeigen
        if (data.quota_used_approx) {
            console.log(`API Quota verwendet: ~${data.quota_used_approx} Einheiten (Lite-Modus: ${data.lite_mode ? 'Ja' : 'Nein'})`);
        }

        // Statistiken aktualisieren
        updateStats(channelsData);

        // Kanäle in Tabs anzeigen
        displayChannels(channelsData);

        // UI aktivieren
        statsContainer.style.display = 'flex';
        channelTabs.style.display = 'flex';
        filterControls.style.display = 'flex';
        exportCSVBtn.disabled = false;

        // Info-Meldung für Lite-Modus
        if (liteMode) {
            alert(`✅ Kanäle im Lite-Modus geladen!\n\n` +
                  `Quota verwendet: ~${data.quota_used_approx} Einheiten\n` +
                  `Hinweis: Kanäle mit "Unbekannt" müssen im Voll-Modus nochmal geladen werden für genaue Aktivitätsanalyse.`);
        }

    } catch (error) {
        showError('Fehler beim Laden der Kanäle: ' + error.message);
    } finally {
        spinner.style.display = 'none';
        loadChannelsBtn.disabled = false;
        if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = false;
        loadingText.textContent = 'Lade YouTube-Kanäle...';
    }
}

/**
 * Aktualisiert Statistik-Karten
 * Phase 3 aus CLAUDE.md
 */
function updateStats(channels) {
    const totalChannels = channels.length;
    const activeChannels = channels.filter(c => c.category === 'Aktiv').length;
    const inactiveChannels = channels.filter(c => c.category === 'Inaktiv').length;
    const deleteChannels = channels.filter(c => c.category === 'Löschvorschlag').length;
    const unknownChannels = channels.filter(c => c.category === 'Unbekannt').length;

    document.getElementById('totalChannels').textContent = totalChannels;
    document.getElementById('activeChannels').textContent = activeChannels + (unknownChannels > 0 ? ` (+${unknownChannels} unbekannt)` : '');
    document.getElementById('inactiveChannels').textContent = inactiveChannels;
    document.getElementById('deleteChannels').textContent = deleteChannels;
}

/**
 * Zeigt Kanäle in Tabs an (Phase 4 aus CLAUDE.md)
 */
function displayChannels(channels) {
    const allChannels = channels;
    const activeChannels = channels.filter(c => c.category === 'Aktiv' || c.category === 'Unbekannt');
    const inactiveChannels = channels.filter(c => c.category === 'Inaktiv');
    const deleteChannels = channels.filter(c => c.category === 'Löschvorschlag');

    renderChannelList('allChannels', allChannels);
    renderChannelList('activeTab', activeChannels);
    renderChannelList('inactiveTab', inactiveChannels);
    renderChannelList('deleteTab', deleteChannels);
}

/**
 * Rendert Kanal-Liste mit Bootstrap Cards
 */
function renderChannelList(containerId, channels) {
    const container = document.getElementById(containerId);

    if (channels.length === 0) {
        container.innerHTML = `
            <div class="alert alert-info">
                <i class="bi bi-info-circle"></i> Keine Kanäle in dieser Kategorie
            </div>
        `;
        return;
    }

    let html = '<div class="row g-3">';

    channels.forEach(channel => {
        const lastUploadText = channel.lastUpload
            ? formatDate(channel.lastUpload) + ` (vor ${channel.daysSinceUpload} Tagen)`
            : 'Kein Upload';

        const badgeClass = {
            'Aktiv': 'bg-success',
            'Inaktiv': 'bg-warning',
            'Löschvorschlag': 'bg-danger',
            'Unbekannt': 'bg-info'
        }[channel.category] || 'bg-secondary';

        // Deabonnieren-Button nur für Inaktive und Löschvorschläge
        const showUnsubscribeBtn = channel.category === 'Inaktiv' || channel.category === 'Löschvorschlag';

        html += `
            <div class="col-md-6 col-lg-4">
                <div class="card h-100 shadow-sm channel-card">
                    <div class="card-body">
                        <div class="d-flex align-items-start mb-2">
                            <img src="${channel.thumbnail}" class="rounded-circle me-3" width="50" height="50" alt="${channel.title}">
                            <div class="flex-grow-1">
                                <h6 class="card-title mb-1">
                                    <a href="https://youtube.com/channel/${channel.channelId}" target="_blank" class="text-decoration-none">
                                        ${channel.title}
                                    </a>
                                </h6>
                                <span class="badge ${badgeClass} mb-1">${channel.category}</span>
                                ${channel.genre ? `<br><small class="text-muted"><i class="bi bi-tag"></i> ${channel.genre}</small>` : ''}
                            </div>
                        </div>

                        ${channel.description ? `
                        <p class="small text-muted mb-2" style="line-height: 1.4;">
                            <i class="bi bi-info-circle"></i> ${channel.description}
                        </p>
                        ` : ''}

                        <hr>

                        <div class="small text-muted">
                            <div class="d-flex justify-content-between mb-2">
                                <span><i class="bi bi-people"></i> Abonnenten:</span>
                                <strong>${formatNumber(channel.subscriberCount)}</strong>
                            </div>
                            <div class="d-flex justify-content-between mb-2">
                                <span><i class="bi bi-camera-video"></i> Videos:</span>
                                <strong>${formatNumber(channel.videoCount)}</strong>
                            </div>
                            <div class="d-flex justify-content-between mb-3">
                                <span><i class="bi bi-clock"></i> Letztes Video:</span>
                                <strong>${lastUploadText}</strong>
                            </div>
                        </div>

                        ${showUnsubscribeBtn ? `
                        <div class="d-grid gap-2">
                            <button class="btn btn-outline-danger btn-sm unsubscribe-btn" data-channel-id="${channel.channelId}" data-channel-title="${channel.title}">
                                <i class="bi bi-x-circle"></i> Deabonnieren
                            </button>
                        </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;

    // Event-Listener für Deabonnieren-Buttons hinzufügen
    const unsubscribeButtons = container.querySelectorAll('.unsubscribe-btn');
    unsubscribeButtons.forEach(btn => {
        btn.addEventListener('click', handleUnsubscribe);
    });
}

/**
 * Behandelt das Deabonnieren eines Kanals
 */
async function handleUnsubscribe(event) {
    const button = event.currentTarget;
    const channelId = button.dataset.channelId;
    const channelTitle = button.dataset.channelTitle;

    // Bestätigung anfordern
    const confirmed = confirm(`Möchtest du wirklich "${channelTitle}" deabonnieren?\n\nDies wird den Kanal von deinen YouTube-Abonnements entfernen.`);

    if (!confirmed) {
        return;
    }

    // Button deaktivieren während Request läuft
    button.disabled = true;
    button.innerHTML = '<i class="bi bi-hourglass-split"></i> Wird deabonniert...';

    try {
        const response = await fetch('/api/unsubscribe', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ channelId: channelId })
        });

        const data = await response.json();

        if (data.success) {
            alert(`✅ Erfolgreich von "${channelTitle}" deabonniert!`);

            // Kanal aus channelsData entfernen
            channelsData = channelsData.filter(c => c.channelId !== channelId);

            // UI aktualisieren
            updateStats(channelsData);
            displayChannels(channelsData);
        } else {
            alert(`❌ Fehler: ${data.error}`);
            button.disabled = false;
            button.innerHTML = '<i class="bi bi-x-circle"></i> Deabonnieren';
        }
    } catch (error) {
        alert(`❌ Fehler beim Deabonnieren: ${error.message}`);
        button.disabled = false;
        button.innerHTML = '<i class="bi bi-x-circle"></i> Deabonnieren';
    }
}

/**
 * Exportiert Kanäle als CSV (Phase 5 aus CLAUDE.md)
 */
function exportToCSV() {
    if (channelsData.length === 0) {
        showError('Keine Daten zum Exportieren');
        return;
    }

    // CSV Header
    const headers = ['Kanalname', 'Kategorie', 'Abonnenten', 'Videos', 'Letztes Upload', 'Tage seit Upload', 'Kanal-URL'];

    // CSV Zeilen
    const rows = channelsData.map(channel => [
        channel.title,
        channel.category,
        channel.subscriberCount,
        channel.videoCount,
        channel.lastUpload || 'N/A',
        channel.daysSinceUpload || 'N/A',
        `https://youtube.com/channel/${channel.channelId}`
    ]);

    // CSV erstellen mit BOM für korrekte Umlaute in Excel
    const BOM = '\uFEFF';
    let csvContent = BOM + headers.join(',') + '\n';
    rows.forEach(row => {
        csvContent += row.map(cell => `"${cell}"`).join(',') + '\n';
    });

    // Download triggern
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `youtube_channels_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * Hilfsfunktionen
 */
function formatDate(isoDate) {
    const date = new Date(isoDate);
    return date.toLocaleDateString('de-DE', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

function formatNumber(num) {
    if (num === 'N/A') return 'N/A';
    return parseInt(num).toLocaleString('de-DE');
}

function showError(message) {
    alert('❌ ' + message);
}
