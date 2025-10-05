# 🔧 Google Cloud Console - Redirect URI Konfiguration

## Problem
Der Fehler `redirect_uri_mismatch` tritt auf, weil die Redirect-URI in der Google Cloud Console noch nicht konfiguriert ist.

## ✅ Schritt-für-Schritt Anleitung

### 1. Google Cloud Console öffnen
- Gehe zu: https://console.cloud.google.com
- Stelle sicher, dass du im richtigen Projekt bist: **fleet-tensor-474209-m3**

### 2. Zu Credentials navigieren
1. Klicke im linken Menü auf **"APIs & Services"**
2. Klicke auf **"Credentials"** (Anmeldedaten)

### 3. OAuth 2.0 Client bearbeiten
1. In der Liste der OAuth 2.0 Client IDs findest du deinen Client:
   - **Client ID:** `337188131511-v40quqi2ll1oks24epf4sf5f14apv8ba.apps.googleusercontent.com`

2. **Klicke auf den Namen** oder das **Stift-Symbol (Edit/Bearbeiten)**

### 4. Redirect URIs hinzufügen

Im Bearbeitungsmodus siehst du:

```
┌─────────────────────────────────────────────┐
│ OAuth 2.0 Client ID bearbeiten              │
├─────────────────────────────────────────────┤
│ Name: [Dein Client Name]                    │
│                                              │
│ Authorized JavaScript origins:               │
│ ✓ http://localhost                          │
│                                              │
│ Authorized redirect URIs:                    │
│ [+ ADD URI] ← HIER KLICKEN                  │
│                                              │
└─────────────────────────────────────────────┘
```

1. **Klicke auf "+ ADD URI"** unter "Authorized redirect URIs"

2. **Trage folgende URI ein:**
   ```
   http://localhost:5000/oauth2callback
   ```

3. **Optional:** Füge auch Port 8080 als Alternative hinzu:
   ```
   http://localhost:8080/oauth2callback
   ```

### 5. JavaScript Origins prüfen

Stelle sicher, dass unter **"Authorized JavaScript origins"** folgendes eingetragen ist:
```
http://localhost:5000
```

Falls nicht, füge es hinzu mit **"+ ADD URI"**

### 6. Speichern
- Klicke unten auf **"SAVE"** (Speichern)
- ⚠️ **WICHTIG:** Änderungen können bis zu 5 Minuten dauern!

### 7. Neue JSON-Datei herunterladen (OPTIONAL)

**Du musst die JSON-Datei NICHT neu herunterladen!** Die Änderungen werden automatisch übernommen.

Falls du sie trotzdem neu herunterladen möchtest:

1. Gehe zurück zur **Credentials-Seite**
2. Klicke auf das **Download-Symbol** (↓) rechts neben deinem Client
3. Die Datei wird heruntergeladen
4. Ersetze die alte Datei im Projekt

---

## 🚀 Nach der Konfiguration

### Warte 2-5 Minuten
Google benötigt etwas Zeit, um die Änderungen zu übernehmen.

### Starte die App neu

```bash
# Stoppe die laufende App (STRG+C)
# Dann starte sie neu:
venv\Scripts\python.exe app.py
```

### Teste die Anmeldung
1. Öffne: http://localhost:5000
2. Klicke auf "Mit Google anmelden"
3. Der Fehler sollte jetzt verschwunden sein! ✅

---

## 📸 Screenshot-Hilfe

Die Credentials-Seite sieht so aus:

```
OAuth 2.0 Client IDs
┌────────────────────────────────────────────────────────────┐
│ Name                    | Client ID              | Actions  │
├────────────────────────────────────────────────────────────┤
│ Web client 1           | 337188131511-...       | ✏️ 🗑️ ⬇️  │
│                        |                        |  ↑       │
│                        |                        |  Download│
└────────────────────────────────────────────────────────────┘
```

Das **⬇️ Download-Symbol** ist ganz rechts.

---

## ❓ Häufige Probleme

### "Ich sehe keinen Download-Button"
- Der Download-Button ist ein kleines Icon ganz rechts in der Zeile deines Clients
- Alternativ: Klicke auf den Namen → Oben rechts ist ein Download-Button

### "Die Änderung funktioniert nicht"
- Warte 5 Minuten
- Lösche Browser-Cache/Cookies
- Verwende Inkognito-Modus
- Starte die Flask-App neu

### "Ich finde meinen Client nicht"
- Stelle sicher, dass du das richtige Projekt ausgewählt hast (oben links)
- Projekt: **fleet-tensor-474209-m3**

---

**Du bist fertig!** Die App sollte jetzt funktionieren. 🎉
