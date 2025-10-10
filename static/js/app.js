/**
 * YouTube Subscription Manager - Frontend JavaScript
 * Basiert auf CLAUDE.md Phase 2-5
 */

let channelsData = [];
let currentSortType = 'default';
let searchQuery = '';

// Cache-Konstanten
const CACHE_KEY = 'youtube_channels_cache';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 Stunden in Millisekunden

// Theme Toggle (Dark/Light Mode - Phase 4 + Auto Dark Mode)
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');

/**
 * Initialisiert Theme basierend auf:
 * 1. Gespeicherter User-Präferenz (localStorage)
 * 2. System-Präferenz (prefers-color-scheme)
 */
function initTheme() {
    const savedTheme = localStorage.getItem('theme');

    if (savedTheme) {
        // User hat manuell ein Theme gewählt
        document.documentElement.setAttribute('data-bs-theme', savedTheme);
        updateThemeIcon(savedTheme);
    } else {
        // Auto-detect System Preference
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const autoTheme = prefersDark ? 'dark' : 'light';
        document.documentElement.setAttribute('data-bs-theme', autoTheme);
        updateThemeIcon(autoTheme);
        console.log(`🌓 Auto Dark Mode: ${autoTheme} (System-Präferenz)`);
    }
}

// Theme initialisieren
initTheme();

// Listen for system theme changes (nur wenn User kein manuelles Theme gesetzt hat)
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) { // Nur auto-switch wenn nicht manuell gesetzt
        const newTheme = e.matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-bs-theme', newTheme);
        updateThemeIcon(newTheme);
        console.log(`🌓 System-Theme geändert: ${newTheme}`);
    }
});

// Manual Theme Toggle
if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-bs-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';

        document.documentElement.setAttribute('data-bs-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
        console.log(`🎨 Theme manuell gewechselt: ${newTheme}`);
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

// Export Excel Button
const exportExcelBtn = document.getElementById('exportExcel');
if (exportExcelBtn) {
    exportExcelBtn.addEventListener('click', exportToExcel);
}

// Cache löschen Button
const clearCacheBtn = document.getElementById('clearCacheBtn');
if (clearCacheBtn) {
    clearCacheBtn.addEventListener('click', () => {
        if (confirm('Möchtest du den Cache wirklich löschen? Beim nächsten Laden werden die Daten neu von YouTube abgerufen.')) {
            clearCache();
            alert('✅ Cache gelöscht');
        }
    });
}

// Quota-Kalkulator Button
const checkQuotaBtn = document.getElementById('checkQuotaBtn');
if (checkQuotaBtn) {
    checkQuotaBtn.addEventListener('click', checkQuotaEstimate);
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
 * Quota-Kalkulator: Zeigt Schätzung für API-Verbrauch
 */
async function checkQuotaEstimate() {
    const btn = document.getElementById('checkQuotaBtn');
    const estimateDiv = document.getElementById('quotaEstimate');

    btn.disabled = true;
    btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Prüfe...';

    try {
        const response = await fetch('/api/stats');
        const data = await response.json();

        if (data.error) {
            estimateDiv.innerHTML = `<p class="text-danger"><i class="bi bi-exclamation-triangle"></i> ${data.error}</p>`;
            estimateDiv.style.display = 'block';
            return;
        }

        const totalSubs = data.totalSubscriptions;
        const liteModeQuota = totalSubs * 3;
        const fullModeQuota = totalSubs * 102;

        const estimatedTimeLite = Math.ceil((totalSubs * 3) / 60); // ~3 Sek pro Kanal
        const estimatedTimeFull = Math.ceil((totalSubs * 3) / 60);

        estimateDiv.innerHTML = `
            <hr>
            <h6><i class="bi bi-graph-up"></i> Quota-Schätzung:</h6>
            <table class="table table-sm">
                <thead>
                    <tr>
                        <th>Modus</th>
                        <th>Kanäle</th>
                        <th>Quota/Kanal</th>
                        <th>Gesamt-Quota</th>
                        <th>Geschätzte Zeit</th>
                    </tr>
                </thead>
                <tbody>
                    <tr class="table-info">
                        <td><strong>Lite-Modus</strong> ⚡</td>
                        <td>${totalSubs}</td>
                        <td>~3 Einheiten</td>
                        <td><strong>${liteModeQuota.toLocaleString('de-DE')}</strong></td>
                        <td>~${estimatedTimeLite} Min.</td>
                    </tr>
                    <tr class="table-primary">
                        <td><strong>Voll-Modus</strong> 🔍</td>
                        <td>${totalSubs}</td>
                        <td>~102 Einheiten</td>
                        <td><strong>${fullModeQuota.toLocaleString('de-DE')}</strong></td>
                        <td>~${estimatedTimeFull} Min.</td>
                    </tr>
                </tbody>
            </table>
            <p class="mb-0 small text-muted">
                <i class="bi bi-lightbulb"></i> <strong>Tipp:</strong> YouTube API erlaubt <strong>10.000 Quota/Tag</strong>.
                ${liteModeQuota > 10000 ? '<span class="text-danger">⚠️ Lite-Modus würde dein Tageslimit überschreiten!</span>' :
                  '<span class="text-success">✅ Lite-Modus passt ins Tageslimit!</span>'}
                ${fullModeQuota > 10000 ? '<br><span class="text-danger">⚠️ Voll-Modus würde dein Tageslimit massiv überschreiten!</span>' : ''}
            </p>
        `;
        estimateDiv.style.display = 'block';

    } catch (error) {
        estimateDiv.innerHTML = `<p class="text-danger"><i class="bi bi-exclamation-triangle"></i> Fehler: ${error.message}</p>`;
        estimateDiv.style.display = 'block';
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-info-circle"></i> Quota-Schätzung anzeigen (1 Quota)';
    }
}

/**
 * Lädt Demo-Daten (für Quota-Überschreitung)
 */
async function loadDemoData() {
    const spinner = document.getElementById('loadingSpinner');
    const statsContainer = document.getElementById('statsContainer');
    const channelTabs = document.getElementById('channelTabs');

    // Check cache first
    const cached = loadFromCache();
    if (cached) {
        channelsData = cached.data;
        updateStats(channelsData);
        displayChannels(channelsData);

        statsContainer.style.display = 'flex';
        channelTabs.style.display = 'flex';
        filterControls.style.display = 'flex';
        exportCSVBtn.disabled = false;
        if (clearCacheBtn) clearCacheBtn.disabled = false;

        // Show cache info
        const ageHours = Math.floor(cached.age / (1000 * 60 * 60));
        const ageMinutes = Math.floor((cached.age % (1000 * 60 * 60)) / (1000 * 60));
        showCacheInfo(ageHours, ageMinutes, 'demo');

        return;
    }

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

        // Save to cache
        saveToCache(channelsData, 'demo');

        // Statistiken aktualisieren
        updateStats(channelsData);

        // Kanäle in Tabs anzeigen
        displayChannels(channelsData);

        // UI aktivieren
        statsContainer.style.display = 'flex';
        channelTabs.style.display = 'flex';
        filterControls.style.display = 'flex';
        exportCSVBtn.disabled = false;
        if (exportExcelBtn) exportExcelBtn.disabled = false;
        if (clearCacheBtn) clearCacheBtn.disabled = false;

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
 * Cache-Management-Funktionen
 */
function saveToCache(data, mode = 'lite') {
    const cacheData = {
        timestamp: Date.now(),
        mode: mode,
        data: data
    };
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
        console.log('✅ Daten in Cache gespeichert');
    } catch (e) {
        console.warn('⚠️ Cache-Speicherung fehlgeschlagen:', e);
    }
}

function loadFromCache() {
    try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (!cached) return null;

        const { timestamp, mode, data } = JSON.parse(cached);
        const age = Date.now() - timestamp;

        if (age > CACHE_DURATION) {
            console.log('⏰ Cache abgelaufen, wird gelöscht');
            localStorage.removeItem(CACHE_KEY);
            return null;
        }

        const ageHours = Math.floor(age / (1000 * 60 * 60));
        const ageMinutes = Math.floor((age % (1000 * 60 * 60)) / (1000 * 60));
        console.log(`✅ Cache geladen (${ageHours}h ${ageMinutes}m alt, Modus: ${mode})`);

        return { data, age, mode };
    } catch (e) {
        console.warn('⚠️ Cache-Laden fehlgeschlagen:', e);
        return null;
    }
}

function clearCache() {
    localStorage.removeItem(CACHE_KEY);
    console.log('🗑️ Cache gelöscht');
}

function showCacheInfo(hours, minutes, mode) {
    const modeText = mode === 'lite' ? 'Lite' : (mode === 'demo' ? 'Demo' : 'Voll');
    const alertHtml = `
        <div class="alert alert-info alert-dismissible fade show" role="alert" id="cacheAlert">
            <i class="bi bi-database"></i>
            <strong>Daten aus Cache geladen</strong> (${hours}h ${minutes}m alt, ${modeText}-Modus)
            <button type="button" class="btn btn-sm btn-outline-info ms-3" id="refreshNow">
                <i class="bi bi-arrow-clockwise"></i> Jetzt aktualisieren
            </button>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;

    const container = document.querySelector('.container.my-5');
    const existingAlert = container.querySelector('#cacheAlert');
    if (existingAlert) existingAlert.remove();

    container.insertAdjacentHTML('afterbegin', alertHtml);

    // Refresh button listener
    document.getElementById('refreshNow')?.addEventListener('click', () => {
        if (mode === 'demo') {
            clearCache();
            loadDemoData();
        } else {
            loadChannels(false, true); // Force refresh in full mode
        }
    });
}

/**
 * Lädt alle YouTube-Kanäle vom Backend mit progressivem Loading
 * Verwendet Server-Sent Events (SSE) für Live-Updates
 * @param {boolean} liteMode - true für Quota-sparenden Lite-Modus, false für Voll-Modus
 * @param {boolean} forceRefresh - true um Cache zu überspringen
 */
async function loadChannels(liteMode = false, forceRefresh = false) {
    const spinner = document.getElementById('loadingSpinner');
    const statsContainer = document.getElementById('statsContainer');
    const channelTabs = document.getElementById('channelTabs');
    const loadingText = document.getElementById('loadingText');
    const loadingEstimate = document.getElementById('loadingEstimate');

    // Check cache first (unless force refresh)
    if (!forceRefresh) {
        const cached = loadFromCache();
        if (cached) {
            channelsData = cached.data;
            updateStats(channelsData);
            displayChannels(channelsData);

            statsContainer.style.display = 'flex';
            channelTabs.style.display = 'flex';
            filterControls.style.display = 'flex';
            exportCSVBtn.disabled = false;
            if (exportExcelBtn) exportExcelBtn.disabled = false;
            if (clearCacheBtn) clearCacheBtn.disabled = false;

            // Show cache info
            const ageHours = Math.floor(cached.age / (1000 * 60 * 60));
            const ageMinutes = Math.floor((cached.age % (1000 * 60 * 60)) / (1000 * 60));
            showCacheInfo(ageHours, ageMinutes, cached.mode);

            return;
        }
    }

    // UI zurücksetzen
    channelsData = [];
    spinner.style.display = 'block';
    statsContainer.style.display = 'flex'; // Zeige Stats während des Ladens
    channelTabs.style.display = 'flex'; // Zeige Tabs während des Ladens
    filterControls.style.display = 'flex'; // Zeige Filter während des Ladens
    loadChannelsBtn.disabled = true;
    if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = true;

    // Loading-Text anpassen
    if (liteMode) {
        loadingText.textContent = 'Lade YouTube-Kanäle (Lite-Modus, Quota-sparend)...';
    } else {
        loadingText.textContent = 'Lade YouTube-Kanäle (Voll-Modus)...';
    }

    // Zeitschätzung anzeigen
    loadingEstimate.style.display = 'block';
    loadingEstimate.innerHTML = `
        <i class="bi bi-info-circle"></i> <strong>Progressive Loading aktiv:</strong> Kanäle werden sofort angezeigt, während sie geladen werden!<br>
        <i class="bi bi-lightning-charge"></i> Die Daten werden <strong>24 Stunden im Cache gespeichert</strong>
        und der nächste Zugriff ist sofort verfügbar!<br>
        <small class="text-muted" id="progressInfo">Geladene Kanäle: 0</small>
    `;

    try {
        const url = liteMode ? '/api/subscriptions/stream?lite=true' : '/api/subscriptions/stream';

        // Verwende EventSource für SSE
        const eventSource = new EventSource(url);

        eventSource.onmessage = (event) => {
            try {
                const message = JSON.parse(event.data);

                if (message.type === 'channel') {
                    // Füge Kanal zu channelsData hinzu
                    channelsData.push(message.data);

                    // Update UI progressiv
                    updateStats(channelsData);
                    displayChannels(channelsData);

                    // Update Progress-Info
                    document.getElementById('progressInfo').textContent =
                        `Geladene Kanäle: ${message.processed}`;

                } else if (message.type === 'complete') {
                    // Laden abgeschlossen
                    eventSource.close();

                    // Save to cache
                    saveToCache(channelsData, liteMode ? 'lite' : 'full');

                    console.log(`✅ Alle ${message.total} Kanäle geladen (Lite-Modus: ${message.lite_mode})`);

                    // UI cleanup
                    spinner.style.display = 'none';
                    loadingEstimate.style.display = 'none';
                    loadingEstimate.innerHTML = '';

                    // Buttons aktivieren
                    loadChannelsBtn.disabled = false;
                    if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = false;
                    exportCSVBtn.disabled = false;
                    if (exportExcelBtn) exportExcelBtn.disabled = false;
                    if (clearCacheBtn) clearCacheBtn.disabled = false;

                    // Success-Meldung
                    const alertHtml = `
                        <div class="alert alert-success alert-dismissible fade show" role="alert">
                            <i class="bi bi-check-circle"></i>
                            <strong>Erfolgreich!</strong> ${message.total} Kanäle geladen (${liteMode ? 'Lite' : 'Voll'}-Modus)
                            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                        </div>
                    `;
                    const container = document.querySelector('.container.my-5');
                    container.insertAdjacentHTML('afterbegin', alertHtml);

                } else if (message.type === 'error') {
                    eventSource.close();
                    showError('Fehler beim Laden: ' + message.message);

                    spinner.style.display = 'none';
                    loadChannelsBtn.disabled = false;
                    if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = false;
                    loadingEstimate.style.display = 'none';
                }
            } catch (e) {
                console.error('Fehler beim Parsen der SSE-Nachricht:', e);
            }
        };

        eventSource.onerror = (error) => {
            console.error('SSE Verbindungsfehler:', error);
            eventSource.close();

            // Fallback auf alte Methode
            if (channelsData.length === 0) {
                showError('Streaming-Verbindung fehlgeschlagen. Versuche regulären Lademodus...');
                loadChannelsLegacy(liteMode);
            } else {
                // Wenn bereits Kanäle geladen wurden, speichere sie trotzdem
                saveToCache(channelsData, liteMode ? 'lite' : 'full');
                spinner.style.display = 'none';
                loadChannelsBtn.disabled = false;
                if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = false;
                loadingEstimate.style.display = 'none';
            }
        };

    } catch (error) {
        showError('Fehler beim Laden der Kanäle: ' + error.message);
        spinner.style.display = 'none';
        loadChannelsBtn.disabled = false;
        if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = false;
        loadingEstimate.style.display = 'none';
        loadingEstimate.innerHTML = '';
    }
}

/**
 * Legacy-Lademethode als Fallback (alte Implementierung)
 */
async function loadChannelsLegacy(liteMode = false) {
    const spinner = document.getElementById('loadingSpinner');
    const loadingText = document.getElementById('loadingText');
    const loadingEstimate = document.getElementById('loadingEstimate');

    spinner.style.display = 'block';
    loadingText.textContent = 'Lade Kanäle (Fallback-Modus)...';
    loadingEstimate.style.display = 'none';

    try {
        const url = liteMode ? '/api/subscriptions?lite=true' : '/api/subscriptions';
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1800000);

        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(timeoutId);
        const data = await response.json();

        if (data.error) {
            showError(data.error);
            return;
        }

        channelsData = data.channels;
        saveToCache(channelsData, liteMode ? 'lite' : 'full');
        updateStats(channelsData);
        displayChannels(channelsData);

        exportCSVBtn.disabled = false;
        if (exportExcelBtn) exportExcelBtn.disabled = false;
        if (clearCacheBtn) clearCacheBtn.disabled = false;

    } catch (error) {
        if (error.name === 'AbortError') {
            showError('Timeout: Das Laden hat zu lange gedauert (>30 Min).');
        } else {
            showError('Fehler beim Laden der Kanäle: ' + error.message);
        }
    } finally {
        spinner.style.display = 'none';
        loadChannelsBtn.disabled = false;
        if (loadChannelsLiteBtn) loadChannelsLiteBtn.disabled = false;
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
 * Exportiert Kanäle als Excel (.xlsx) mit SheetJS
 * Feature #5: Excel Export mit Formatierung und Statistik-Sheet
 */
function exportToExcel() {
    if (channelsData.length === 0) {
        showError('Keine Daten zum Exportieren');
        return;
    }

    try {
        // Workbook erstellen
        const wb = XLSX.utils.book_new();

        // Sheet 1: Alle Kanäle
        const allData = channelsData.map(channel => ({
            'Kanalname': channel.title,
            'Kategorie': channel.category,
            'Abonnenten': channel.subscriberCount === 'N/A' ? 'N/A' : parseInt(channel.subscriberCount),
            'Videos': parseInt(channel.videoCount),
            'Letztes Upload': channel.lastUpload || 'N/A',
            'Tage seit Upload': channel.daysSinceUpload || 'N/A',
            'Kanal-URL': `https://youtube.com/channel/${channel.channelId}`
        }));
        const ws1 = XLSX.utils.json_to_sheet(allData);

        // Spaltenbreiten setzen
        ws1['!cols'] = [
            { wch: 30 }, // Kanalname
            { wch: 15 }, // Kategorie
            { wch: 15 }, // Abonnenten
            { wch: 10 }, // Videos
            { wch: 12 }, // Letztes Upload
            { wch: 18 }, // Tage seit Upload
            { wch: 50 }  // Kanal-URL
        ];

        XLSX.utils.book_append_sheet(wb, ws1, 'Alle Kanäle');

        // Sheet 2: Aktive Kanäle
        const activeData = channelsData
            .filter(c => c.category === 'Aktiv' || c.category === 'Unbekannt')
            .map(channel => ({
                'Kanalname': channel.title,
                'Abonnenten': channel.subscriberCount === 'N/A' ? 'N/A' : parseInt(channel.subscriberCount),
                'Videos': parseInt(channel.videoCount),
                'Letztes Upload': channel.lastUpload || 'N/A',
                'Tage seit Upload': channel.daysSinceUpload || 'N/A',
                'Kanal-URL': `https://youtube.com/channel/${channel.channelId}`
            }));

        if (activeData.length > 0) {
            const ws2 = XLSX.utils.json_to_sheet(activeData);
            ws2['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 50 }];
            XLSX.utils.book_append_sheet(wb, ws2, 'Aktiv');
        }

        // Sheet 3: Inaktive Kanäle
        const inactiveData = channelsData
            .filter(c => c.category === 'Inaktiv')
            .map(channel => ({
                'Kanalname': channel.title,
                'Abonnenten': channel.subscriberCount === 'N/A' ? 'N/A' : parseInt(channel.subscriberCount),
                'Videos': parseInt(channel.videoCount),
                'Letztes Upload': channel.lastUpload || 'N/A',
                'Tage seit Upload': channel.daysSinceUpload || 'N/A',
                'Kanal-URL': `https://youtube.com/channel/${channel.channelId}`
            }));

        if (inactiveData.length > 0) {
            const ws3 = XLSX.utils.json_to_sheet(inactiveData);
            ws3['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 50 }];
            XLSX.utils.book_append_sheet(wb, ws3, 'Inaktiv');
        }

        // Sheet 4: Löschvorschläge
        const deleteData = channelsData
            .filter(c => c.category === 'Löschvorschlag')
            .map(channel => ({
                'Kanalname': channel.title,
                'Abonnenten': channel.subscriberCount === 'N/A' ? 'N/A' : parseInt(channel.subscriberCount),
                'Videos': parseInt(channel.videoCount),
                'Kanal-URL': `https://youtube.com/channel/${channel.channelId}`
            }));

        if (deleteData.length > 0) {
            const ws4 = XLSX.utils.json_to_sheet(deleteData);
            ws4['!cols'] = [{ wch: 30 }, { wch: 15 }, { wch: 10 }, { wch: 50 }];
            XLSX.utils.book_append_sheet(wb, ws4, 'Löschvorschläge');
        }

        // Sheet 5: Statistik-Übersicht
        const stats = [
            ['YouTube Subscription Manager - Statistik'],
            [''],
            ['Exportiert am', new Date().toLocaleString('de-DE')],
            [''],
            ['Kategorie', 'Anzahl Kanäle'],
            ['Gesamt', channelsData.length],
            ['Aktiv', channelsData.filter(c => c.category === 'Aktiv').length],
            ['Unbekannt', channelsData.filter(c => c.category === 'Unbekannt').length],
            ['Inaktiv (>1 Jahr)', channelsData.filter(c => c.category === 'Inaktiv').length],
            ['Löschvorschläge', channelsData.filter(c => c.category === 'Löschvorschlag').length],
            [''],
            ['Durchschnittliche Abonnenten', Math.round(channelsData.reduce((sum, c) => {
                const subs = c.subscriberCount === 'N/A' ? 0 : parseInt(c.subscriberCount);
                return sum + subs;
            }, 0) / channelsData.length).toLocaleString('de-DE')],
            ['Gesamtanzahl Videos', channelsData.reduce((sum, c) => sum + parseInt(c.videoCount), 0).toLocaleString('de-DE')]
        ];

        const ws5 = XLSX.utils.aoa_to_sheet(stats);
        ws5['!cols'] = [{ wch: 30 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(wb, ws5, 'Statistik');

        // Datei speichern
        const fileName = `youtube_channels_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, fileName);

        console.log(`✅ Excel-Datei erstellt: ${fileName}`);
    } catch (error) {
        showError('Fehler beim Excel-Export: ' + error.message);
        console.error('Excel Export Error:', error);
    }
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
