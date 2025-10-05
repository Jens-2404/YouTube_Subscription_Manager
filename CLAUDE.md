# 📺 YouTube Subscription Manager - Entwicklungsplan

## 📋 Projektübersicht
Entwicklung einer App zur Verwaltung von YouTube-Abonnements mit Fokus auf Aktivitätsanalyse und Übersichtlichkeit.

---

## 🎯 Entwicklungsphasen

### Phase 1: Einrichtung (2 Tage)
**Ziel:** Google Cloud-Projekt und YouTube Data API v3 einrichten

#### Aufgaben:
1. **Google Cloud Console Setup**
   - Neues Projekt in [Google Cloud Console](https://console.cloud.google.com) erstellen
   - Projektnamen: `youtube-subscription-manager`

2. **YouTube Data API v3 aktivieren**
   - In der API-Bibliothek nach "YouTube Data API v3" suchen
   - API aktivieren

3. **OAuth 2.0 Credentials erstellen**
   - Zu "APIs & Services" → "Credentials" navigieren
   - OAuth 2.0 Client ID erstellen
   - Anwendungstyp auswählen (Web/Desktop/Mobile)
   - Autorisierte Redirect-URIs konfigurieren
   - Client ID und Client Secret sicher speichern

4. **API-Test durchführen**
   - Test mit Postman oder Python-Skript
   - Scope: `https://www.googleapis.com/auth/youtube.readonly`
   - OAuth-Flow testen

#### Erfolgskriterium:
✅ Erfolgreicher API-Aufruf mit OAuth-Token

---

### Phase 2: API-Integration (3 Tage)
**Ziel:** Datenabruf von YouTube-Abonnements implementieren

#### Aufgaben:
1. **Subscriptions abrufen**
   - Endpunkt: `subscriptions.list`
   - Parameter: `part=snippet,contentDetails`, `mine=true`, `maxResults=50`
   - Pagination implementieren (nextPageToken)

2. **Kanaldetails laden**
   - Für jeden Kanal: `channels.list`
   - Parameter: `part=snippet,statistics,contentDetails`
   - Batch-Requests für Effizienz (bis 50 IDs pro Request)

3. **Letztes Upload-Datum ermitteln**
   - Endpunkt: `search.list`
   - Parameter: `channelId={id}`, `order=date`, `part=snippet`, `maxResults=1`
   - Typ-Filter: `type=video`

#### Code-Beispiel (Python):
```python
from googleapiclient.discovery import build

youtube = build('youtube', 'v3', credentials=credentials)

# Subscriptions abrufen
subs = youtube.subscriptions().list(
    part="snippet,contentDetails",
    mine=True,
    maxResults=50
).execute()

# Letztes Video pro Kanal
for item in subs['items']:
    channel_id = item['snippet']['resourceId']['channelId']

    last_upload = youtube.search().list(
        channelId=channel_id,
        order="date",
        part="snippet",
        type="video",
        maxResults=1
    ).execute()
```

#### Erfolgskriterium:
✅ Alle Kanaldetails inkl. letztem Upload-Datum verfügbar

---

### Phase 3: Logik (2 Tage)
**Ziel:** Inaktivitätsanalyse und Kategorisierung implementieren

#### Aufgaben:
1. **Upload-Datum berechnen**
   ```python
   from datetime import datetime, timedelta

   def analyze_channel(last_upload_date):
       if not last_upload_date:
           return "Löschvorschlag"

       days_since_upload = (datetime.now() - last_upload_date).days

       if days_since_upload > 365:
           return "Inaktiv"
       else:
           return "Aktiv"
   ```

2. **Kategorien definieren**
   - **Aktiv:** Upload innerhalb 365 Tage
   - **Inaktiv:** Kein Upload seit > 365 Tage
   - **Löschvorschlag:** Keine Uploads oder Kanal gelöscht

3. **Sortierung implementieren**
   - Nach letztem Upload-Datum (neueste zuerst)
   - Nach Kanalname (alphabetisch)

#### Erfolgskriterium:
✅ Korrekte Kategorisierung aller Kanäle (Genauigkeit > 95%)

---

### Phase 4: GUI (3 Tage)
**Ziel:** Benutzeroberfläche mit 3 Hauptansichten

#### Aufgaben:
1. **Tab-Navigation erstellen**
   - Tab 1: 🔄 *Neueste Uploads*
   - Tab 2: 💤 *Inaktive Kanäle (> 1 Jahr)*
   - Tab 3: 🗑️ *Löschvorschläge*

2. **Kanal-Karten designen**
   - Kanal-Avatar
   - Kanalname
   - Letztes Upload-Datum
   - Abonnenten-Anzahl
   - Video-Anzahl
   - Link zum Kanal

3. **Responsive Design**
   - Mobile-First Ansatz
   - Grid/List-View umschalten

4. **Dark/Light Mode**
   - Theme-Switcher
   - Persistente Einstellung

#### Tech-Stack-Optionen:
- **Option A:** React + Tailwind CSS
- **Option B:** Flutter (Cross-Platform)

#### Erfolgskriterium:
✅ Alle Tabs funktionsfähig, responsive auf Mobile/Desktop

---

### Phase 5: Speicherung & Export (2 Tage)
**Ziel:** Daten speichern und exportieren

#### Aufgaben:
1. **Lokale Speicherung**
   - SQLite oder JSON-Datei
   - Cache für API-Responses (24h TTL)

2. **Export-Funktionen**
   - CSV-Export
   ```python
   import csv

   def export_to_csv(channels):
       with open('channels.csv', 'w', newline='') as f:
           writer = csv.DictWriter(f, fieldnames=['name', 'last_upload', 'category'])
           writer.writeheader()
           writer.writerows(channels)
   ```

   - JSON-Export
   - Excel (.xlsx) optional

3. **Export-Button in UI**
   - Download-Dialog
   - Dateinamen mit Timestamp

#### Erfolgskriterium:
✅ Export in allen Formaten funktioniert fehlerfrei

---

### Phase 6: Tests (2 Tage)
**Ziel:** Qualitätssicherung durch automatisierte Tests

#### Aufgaben:
1. **Unit Tests**
   - API-Helper-Funktionen testen
   - Datums-Berechnungen validieren
   - Kategorisierungs-Logik prüfen

2. **Integration Tests**
   - API-Mock für Subscriptions
   - UI-Rendering mit Test-Daten
   - Export-Funktionen

3. **End-to-End Tests**
   - OAuth-Flow (manuell)
   - Kompletter Durchlauf: Login → Daten laden → Export

#### Test-Framework-Optionen:
- Python: `pytest`
- JavaScript/React: `Jest` + `React Testing Library`

#### Erfolgskriterium:
✅ Test-Coverage > 80%, alle kritischen Pfade getestet

---

### Phase 7: Deployment (1-2 Tage)
**Ziel:** Produktivstellung der App

#### Aufgaben:
1. **Deployment-Plattform wählen**
   - **Option A:** Vercel (für React-Apps)
   - **Option B:** Firebase Hosting + Functions
   - **Option C:** Docker Container auf VPS

2. **Umgebungsvariablen konfigurieren**
   ```env
   GOOGLE_CLIENT_ID=xxx
   GOOGLE_CLIENT_SECRET=xxx
   REDIRECT_URI=https://yourdomain.com/callback
   ```

3. **CI/CD Pipeline (optional)**
   - GitHub Actions
   - Automatische Tests vor Deployment

4. **Monitoring einrichten**
   - Error Tracking (z.B. Sentry)
   - Analytics (optional)

#### Erfolgskriterium:
✅ App ist öffentlich erreichbar und stabil

---

## 📅 Zeitplan (MVP)

| Phase | Dauer | Ergebnis |
|-------|--------|-----------|
| Phase 1: Setup & Auth | 2 Tage | ✅ API & OAuth funktionieren |
| Phase 2: API-Integration | 3 Tage | ✅ Datenabruf + Analyse |
| Phase 3: Logik | 2 Tage | ✅ Kategorisierung implementiert |
| Phase 4: GUI | 3 Tage | ✅ Basis-Frontend fertig |
| Phase 5: Export & Speicherung | 2 Tage | ✅ CSV/Excel funktioniert |
| Phase 6: Tests | 2 Tage | ✅ Test-Coverage erreicht |
| Phase 7: Deployment | 1-2 Tage | ✅ Live-App |
| **Gesamt** | **15-16 Tage** | **MVP bereit** |

---

## 🔒 Wichtige Hinweise

### Datenschutz
- Minimale OAuth-Scopes verwenden: `youtube.readonly`
- Keine Speicherung personenbezogener Daten ohne Zustimmung
- Lokale Löschfunktion für alle Daten

### API-Limits
- YouTube Data API v3: 10.000 Quota-Einheiten/Tag (Standard)
- `subscriptions.list`: 1 Einheit
- `channels.list`: 1 Einheit
- `search.list`: 100 Einheiten
- **Optimierung:** Batch-Requests nutzen, Caching implementieren

### Fehlerbehandlung
- Rate Limiting abfangen (HTTP 429)
- Deleted/Private Channels behandeln
- Offline-Modus mit Cache

---

## 🚀 Nächste Schritte

1. ✅ CLAUDE.md erstellt
2. ⏭️ Phase 1 starten: Google Cloud-Projekt einrichten
3. ⏭️ Repository-Struktur anlegen:
   ```
   /backend     # API-Integration
   /frontend    # UI
   /tests       # Tests
   /docs        # Dokumentation
   ```

---

**Viel Erfolg bei der Entwicklung! 🎉**
