# 📺 YouTube Subscription Manager

Eine moderne Web-App zur Verwaltung und Analyse deiner YouTube-Abonnements mit Bootstrap 5 und Flask.

## 🎯 Features

- ✅ **Google OAuth 2.0** Login für sicheren Zugriff
- 📊 **Übersichtliches Dashboard** mit Statistiken
- 🔄 **Aktivitätsanalyse** - Identifiziere inaktive Kanäle (>1 Jahr)
- 🗑️ **Löschvorschläge** - Kanäle ohne Uploads
- 🌗 **Dark/Light Mode** mit persistenter Speicherung
- 📥 **CSV-Export** für weitere Analysen
- 📱 **Responsive Design** für Mobile & Desktop

## 🏗️ Projektstruktur

```
YouTube_Subscription_Manager/
├── app.py                          # Flask Backend (OAuth, API)
├── requirements.txt                # Python Dependencies
├── client_secret.example.json      # Beispiel-Konfiguration
├── client_secret_*.json            # DEINE OAuth-Credentials (nicht in Git!)
├── .gitignore                      # Git-Ausschluss für Secrets
├── CLAUDE.md                       # Entwicklungsplan
├── templates/
│   └── index.html                  # Bootstrap 5 Frontend
└── static/
    ├── css/
    │   └── style.css               # Custom Styling
    └── js/
        └── app.js                  # Frontend-Logik
```

## 🚀 Installation & Setup

### 1️⃣ Voraussetzungen

- Python 3.9+
- Google Cloud Account
- YouTube Data API v3 aktiviert

### 2️⃣ Google Cloud Setup

1. **Google Cloud Console öffnen:**
   - Gehe zu [console.cloud.google.com](https://console.cloud.google.com)

2. **Neues Projekt erstellen:**
   - Projektname: `youtube-subscription-manager`

3. **YouTube Data API v3 aktivieren:**
   - Navigation: "APIs & Services" → "Library"
   - Suche: "YouTube Data API v3"
   - Klicke auf "Aktivieren"

4. **OAuth 2.0 Credentials erstellen:**
   - Navigation: "APIs & Services" → "Credentials"
   - Klicke "Create Credentials" → "OAuth 2.0 Client ID"
   - Application Type: **Web Application**
   - Authorized redirect URIs: `http://localhost:5000/oauth2callback`
   - Authorized JavaScript origins: `http://localhost:5000`
   - **Lade die JSON-Datei herunter!**

5. **JSON-Datei umbenennen:**
   - Benenne die heruntergeladene Datei z.B. in `client_secret_337188131511-v40quqi2ll1oks24epf4sf5f14apv8ba.apps.googleusercontent.com.json` um
   - **Wichtig:** Diese Datei gehört ins Projekt-Root-Verzeichnis

### 3️⃣ Projekt klonen & Dependencies installieren

```bash
# Repository klonen (falls vorhanden) oder Ordner erstellen
cd YouTube_Subscription_Manager

# Virtuelle Umgebung erstellen (empfohlen)
python -m venv venv

# Virtuelle Umgebung aktivieren
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Dependencies installieren
pip install -r requirements.txt
```

### 4️⃣ Client Secret Datei vorbereiten

Die `client_secret_*.json` Datei sollte bereits in deinem Projekt-Root liegen. Falls nicht:

```bash
# Beispiel-Datei ansehen
cat client_secret.example.json

# Eigene Datei mit echten Credentials erstellen
# WICHTIG: Diese Datei ist bereits in .gitignore ausgeschlossen!
```

### 5️⃣ App starten

```bash
python app.py
```

Die App läuft jetzt auf: **http://localhost:5000**

## 📖 Verwendung

1. **Starte die App** mit `python app.py`
2. **Öffne Browser:** http://localhost:5000
3. **Klicke "Mit Google anmelden"**
4. **Erlaube Zugriff** auf deine YouTube-Daten (Scope: `youtube.readonly`)
5. **Klicke "Kanäle laden"** - Die App analysiert alle deine Abonnements
6. **Navigiere durch Tabs:**
   - **Alle** - Komplette Liste
   - **Aktiv** - Uploads innerhalb 365 Tage
   - **Inaktiv** - Keine Uploads >1 Jahr
   - **Löschvorschläge** - Kanäle ohne Videos
7. **Export:** Klicke "CSV Export" für eine Datei-Download

## 🔒 Sicherheit

- ✅ OAuth 2.0 mit minimalem Scope (`youtube.readonly`)
- ✅ `client_secret_*.json` ist in `.gitignore` ausgeschlossen
- ✅ Session-basierte Credential-Speicherung
- ⚠️ **Niemals** `client_secret_*.json` committen oder teilen!

## 🛠️ Technologie-Stack

| Komponente | Technologie |
|-----------|-------------|
| **Backend** | Flask 3.0 |
| **Frontend** | Bootstrap 5.3, Vanilla JavaScript |
| **API** | YouTube Data API v3 |
| **Authentifizierung** | Google OAuth 2.0 |
| **Styling** | Bootstrap 5 + Custom CSS |

## 📝 Basierend auf CLAUDE.md

Diese App wurde nach dem Entwicklungsplan in `CLAUDE.md` erstellt:

- **Phase 1:** ✅ Google Cloud Setup & OAuth
- **Phase 2:** ✅ API-Integration (subscriptions, channels, search)
- **Phase 3:** ✅ Inaktivitätsanalyse & Kategorisierung
- **Phase 4:** ✅ Bootstrap 5 GUI mit 3 Tabs
- **Phase 5:** ✅ CSV-Export

## 🐛 Troubleshooting

### Problem: "Redirect URI mismatch"
**Lösung:** In der Google Cloud Console die Redirect URI auf `http://localhost:5000/oauth2callback` setzen

### Problem: "API quota exceeded"
**Lösung:** YouTube Data API hat ein Limit von 10.000 Einheiten/Tag. Warte 24h oder aktiviere Billing für höheres Limit.

### Problem: "Invalid client secret"
**Lösung:** Stelle sicher, dass die `client_secret_*.json` Datei korrekt ist und im Root-Verzeichnis liegt.

## 📊 API-Quota Verbrauch

| Aktion | Kosten (Einheiten) |
|--------|-------------------|
| Subscriptions abrufen | 1 |
| Channel Details | 1 |
| Search (letztes Video) | 100 |

**Beispiel:** 50 Abonnements = 50×102 = **5.100 Einheiten**

## 🎨 Screenshots

### Light Mode
- Login-Screen mit YouTube-Branding
- Dashboard mit Statistik-Karten
- Kanal-Übersicht mit Bootstrap Cards

### Dark Mode
- Automatisches Theme-Switching
- Persistente Speicherung in localStorage

## 📄 Lizenz

Dieses Projekt dient zu Lernzwecken. Bitte beachte die [YouTube API Terms of Service](https://developers.google.com/youtube/terms/api-services-terms-of-service).

## 🤝 Entwickelt mit

- [CLAUDE.md](CLAUDE.md) - Entwicklungsplan
- [Bootstrap 5](https://getbootstrap.com/)
- [Flask](https://flask.palletsprojects.com/)
- [Google YouTube Data API v3](https://developers.google.com/youtube/v3)

---

## 🚧 Zukünftige Verbesserungen (TODO)

### 1️⃣ Filterfunktionen
- [ ] 🔍 **Suchfeld** zum Filtern nach Kanalnamen
- [ ] 🏷️ **Genre-Filter** (Gaming, Musik, Tech, Bildung, etc.)
- [ ] 📊 **Erweiterte Sortierung**:
  - Alphabetisch (A-Z / Z-A)
  - Nach Abonnenten-Anzahl
  - Nach Video-Anzahl
  - Nach letztem Upload-Datum

### 2️⃣ Batch-Operationen
- [ ] ☑️ **Mehrfachauswahl** - Checkbox pro Kanal
- [ ] 🗑️ **Bulk-Deabonnieren** - Alle markierten auf einmal
- [ ] 📥 **Selektiver Export** - Nur ausgewählte Kanäle exportieren
- [ ] 🏷️ **Bulk-Genre-Zuweisung** - Genre für mehrere Kanäle setzen

### 3️⃣ Benachrichtigungen & Überwachung
- [ ] 🔔 **E-Mail-Benachrichtigung** wenn inaktiver Kanal wieder uploaded
- [ ] 📅 **Wöchentlicher Report** über neue Uploads
- [ ] ⏰ **Inaktivitäts-Erinnerung** (z.B. "5 Kanäle seit 2 Jahren inaktiv")
- [ ] 📬 **Browser-Notifications** für neue Videos (PWA)

### 4️⃣ Statistiken & Visualisierung
- [ ] 📈 **Aktivitäts-Timeline** - Diagramm über Upload-Frequenz
- [ ] 🥧 **Genre-Verteilung** - Pie-Chart der abonnierten Genres
- [ ] 📊 **Upload-Muster-Analyse** - Erkennung von Upload-Rhythmen
- [ ] 🎯 **Channel-Vergleich** - Side-by-Side Statistiken
- [ ] 📉 **Abonnenten-Wachstum** - Tracking über Zeit

### 5️⃣ UX-Verbesserungen
- [ ] 🌙 **Auto Dark Mode** - Basierend auf Systemeinstellung
- [ ] 💾 **Cache-System** - Letzte Ladung speichern (schnellerer Start)
- [ ] 🔄 **Auto-Refresh** - Automatisches Update alle 24h
- [ ] 📱 **PWA-Support** - Als App installierbar (Offline-Modus)
- [ ] ⌨️ **Keyboard-Shortcuts** - Schnellzugriff auf Funktionen
- [ ] 🎨 **Anpassbare Themes** - Eigene Farbschemata

### 6️⃣ Erweiterte Kanal-Informationen
- [ ] 📺 **Video-Preview** - Thumbnail + Titel des letzten Videos
- [ ] 🎬 **Video-Player** - Letztes Video direkt in der App abspielen
- [ ] 💬 **Engagement-Metriken** - Durchschnittliche Views/Likes
- [ ] 📅 **Upload-Kalender** - Wann uploaded der Kanal normalerweise?
- [ ] 🔗 **Social Links** - Twitter, Instagram, etc. des Kanals
- [ ] 📝 **Notizen** - Eigene Notizen pro Kanal speichern

### 7️⃣ Datenbank & Persistenz
- [ ] 🗄️ **SQLite-Datenbank** - Lokale Speicherung statt Session
- [ ] 📊 **Historische Daten** - Tracking von Abonnenten-/Video-Änderungen
- [ ] 🔄 **Sync-Feature** - Automatisches Update der Daten
- [ ] 💾 **Backup/Restore** - Export/Import der gesamten Datenbank

### 8️⃣ Erweiterte Features
- [ ] 🎯 **Empfehlungen** - "Ähnliche Kanäle basierend auf Genre"
- [ ] 📌 **Favoriten/Pins** - Wichtige Kanäle hervorheben
- [ ] 🔖 **Custom Tags** - Eigene Tags für Organisation
- [ ] 📊 **Watch-Time-Schätzung** - "Du hast X Stunden ungesehenen Content"
- [ ] 🌍 **Multi-Account** - Mehrere YouTube-Accounts verwalten

### 9️⃣ Performance & Optimierung
- [ ] ⚡ **Lazy Loading** - Bilder erst beim Scrollen laden
- [ ] 🔄 **Background Sync** - Updates im Hintergrund
- [ ] 📦 **Pagination** - Große Listen aufteilen
- [ ] 🚀 **Service Worker** - Offline-Funktionalität

### 🔟 Export & Integration
- [ ] 📊 **Excel-Export** (.xlsx mit Formatierung)
- [ ] 📄 **PDF-Report** - Druckbare Zusammenfassung
- [ ] 🔗 **OPML-Export** - Für RSS-Reader
- [ ] 🔌 **API-Endpoints** - Eigene API für externe Tools

---

**Viel Spaß beim Verwalten deiner YouTube-Abos! 🎉**
