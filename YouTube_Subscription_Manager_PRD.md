# 📘 Product Requests Documentation (PRD)  
## 🎯 YouTube Subscription Manager App

---

### 🧩 1. Produktübersicht

**Produktname:**  
📺 *YouTube Subscription Manager*

**Ziel:**  
Eine App, die die YouTube-Abos eines Nutzers übersichtlich darstellt, Kanäle nach Aktivität sortiert und inaktive oder löschbare Kanäle identifiziert.

**Problemstellung:**  
Viele Nutzer abonnieren im Laufe der Zeit dutzende bis hunderte Kanäle. Es wird unübersichtlich, welche Kanäle aktiv sind oder seit langer Zeit nichts mehr gepostet haben.

**Lösung:**  
Eine App, die sich mit dem Google-Konto verbindet, die Liste der abonnierten Kanäle über die *YouTube Data API v3* abruft, den letzten Upload jedes Kanals analysiert und übersichtlich sortiert anzeigt.

---

### 🎯 2. Ziele und Erfolgskriterien

| Ziel | Beschreibung | Erfolgsindikator |
|------|---------------|------------------|
| 📋 Anzeige aller Abos | Alle abonnierten Kanäle abrufen und anzeigen | 100 % der Kanäle werden korrekt geladen |
| 🔄 Sortierung nach Aktualität | Letztes Video-Datum jedes Kanals ermitteln | Sortierung korrekt nach Upload-Datum |
| 💤 Liste inaktiver Kanäle | Kanäle ohne Upload > 365 Tage markieren | Genauigkeit > 95 % |
| 🗑️ Löschvorschläge | Kanäle mit 0 Uploads oder „nicht mehr vorhanden“ kennzeichnen | Vollständige Erkennung von inaktiven/gelöschten Kanälen |

---

### 🧠 3. Zielgruppe

- YouTube-Power-User  
- Content-Creators, die ihre Abos verwalten möchten  
- Minimalisten, die nur aktive Kanäle behalten wollen  

---

### ⚙️ 4. Funktionale Anforderungen

| Kategorie | Beschreibung |
|------------|--------------|
| 🔐 Authentifizierung | Google OAuth 2.0 Login für Zugriff auf YouTube Data API |
| 📡 API-Integration | Nutzung der *YouTube Data API v3* – Endpunkte `subscriptions.list`, `channels.list`, `search.list` |
| 📆 Datenanalyse | Letztes Upload-Datum je Kanal ermitteln |
| 🧾 Reporting | Drei Ansichten: “Aktuelle Uploads”, “Inaktiv > 1 Jahr”, “Löschvorschläge” |
| 💾 Export | Listen als CSV, JSON oder Excel-Datei exportieren |
| 🌗 UI | Dunkel-/Hellmodus, responsive Design |
| 🔔 Optionale Features | Benachrichtigung bei Inaktivität (via E-Mail oder Push) |

---

### 🧱 5. Technische Architektur

| Ebene | Technologie / Tool |
|-------|--------------------|
| Frontend | Flutter (Android, iOS, Web) oder React + Tailwind |
| Backend | Python (FastAPI) oder Node.js (Express) |
| Datenquelle | YouTube Data API v3 |
| Authentifizierung | Google OAuth 2.0 |
| Speicher | SQLite / Firestore / lokaler JSON Cache |
| Deployment | Vercel / Firebase / Docker Container |

---

### 🔍 6. Datenfluss

```mermaid
graph TD
A[User Login via Google OAuth] --> B[YouTube Data API]
B --> C[Fetch Subscriptions List]
C --> D[Fetch Channel Details + Last Upload]
D --> E[Analyze Inactivity > 365 days]
E --> F[Generate Reports: Active / Inactive / To Delete]
F --> G[Display in UI + Export Options]
```

---

### 🧮 7. Schritt-für-Schritt Entwicklung

#### **Phase 1: Einrichtung**
1. Google Cloud-Projekt erstellen  
2. YouTube Data API aktivieren  
3. OAuth 2.0 Credentials anlegen  
4. Test mit Postman oder Python-Skript  

#### **Phase 2: API-Integration**
- Endpunkt `subscriptions.list` → alle Kanäle abrufen  
- Für jeden Kanal → `channels.list` → `contentDetails` und `statistics`  
- Letztes Upload-Datum über `search.list` (order = date)  

#### **Phase 3: Logik**
- Berechne `days_since_last_upload`  
- Falls > 365 → Markierung als „Inaktiv“  
- Falls keine Uploads → Markierung als „Löschvorschlag“  

#### **Phase 4: GUI**
- Tab 1: 🔄 *Neueste Uploads*  
- Tab 2: 💤 *Inaktive Kanäle (> 1 Jahr)*  
- Tab 3: 🗑️ *Löschvorschläge*  
- Button: „Als CSV exportieren“  

#### **Phase 5: Speicherung & Export**
- Ergebnisse lokal oder in Cloud speichern  
- Export-Optionen: CSV, JSON, XLSX  

#### **Phase 6: Tests**
- Unit Tests für API-Aufrufe  
- Integrationstests für UI und Daten  

#### **Phase 7: Deployment**
- Optional: Docker Compose + CI/CD Pipeline  

---

### 🧰 8. Beispiel API-Request (Python)

```python
from googleapiclient.discovery import build

api_key = "YOUR_YOUTUBE_API_KEY"
youtube = build('youtube', 'v3', developerKey=api_key)

subs = youtube.subscriptions().list(
    part="snippet,contentDetails",
    mine=True,
    maxResults=50
).execute()

for item in subs['items']:
    channel_id = item['snippet']['resourceId']['channelId']
    channel_info = youtube.channels().list(
        part="snippet,statistics,contentDetails",
        id=channel_id
    ).execute()

    last_upload = youtube.search().list(
        channelId=channel_id,
        order="date",
        part="snippet",
        maxResults=1
    ).execute()

    print(f"{item['snippet']['title']}: letzter Upload am {last_upload['items'][0]['snippet']['publishedAt']}")
```

---

### 📅 9. Zeitplan (MVP)

| Phase | Dauer | Ergebnis |
|-------|--------|-----------|
| Setup & Auth | 2 Tage | API & OAuth funktionieren |
| API-Logik | 3 Tage | Datenabruf + Analyse |
| UI | 3 Tage | Basis-Frontend |
| Export & Tests | 2 Tage | CSV/Excel funktioniert |
| **Gesamt:** | **~10 Tage** | MVP bereit |

---

### 🔒 10. Datenschutz & Sicherheit

- Verwendung von OAuth 2.0 mit minimalen Scopes (`youtube.readonly`)  
- Keine Speicherung persönlicher Daten ohne Zustimmung  
- Löschoption für lokal gespeicherte Daten  

---

### 💡 11. Zukunftsideen

- 🔔 Push-Benachrichtigungen bei neuen Videos  
- 🧠 KI-gestützte Vorschläge für Kanalpflege  
- 📊 Statistiken über Upload-Häufigkeit  
