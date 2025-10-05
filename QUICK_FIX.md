# 🔴 WICHTIG: Google Cloud Console Check

## Das Problem
Die Redirect-URI ist in der JSON-Datei eingetragen, aber Google blockiert weiterhin den Zugriff.

Das bedeutet: **Die Redirect-URI ist in der Google Cloud Console NICHT korrekt gespeichert!**

---

## ✅ Exakte Schritte zum Beheben

### Schritt 1: Console öffnen
🔗 https://console.cloud.google.com/apis/credentials?project=fleet-tensor-474209-m3

### Schritt 2: Client öffnen
1. Suche in der Liste nach: **"Web client"** oder einem Client mit der ID `337188131511-...`
2. **KLICKE AUF DEN NAMEN** (nicht auf Icons!)
3. Du siehst jetzt die Bearbeitungsansicht

### Schritt 3: Überprüfe EXAKT diese Felder

#### A) Autorisierte JavaScript-Ursprünge:
```
✓ http://localhost:5000
```

Falls **NICHT vorhanden**:
- Klicke "+ URI HINZUFÜGEN"
- Trage ein: `http://localhost:5000`

#### B) Autorisierte Weiterleitungs-URIs:
```
✓ http://localhost:5000/oauth2callback
```

Falls **NICHT vorhanden** oder **FALSCH geschrieben**:
- Klicke "+ URI HINZUFÜGEN"
- Trage EXAKT ein: `http://localhost:5000/oauth2callback`

⚠️ **WICHTIG - Häufige Fehler:**
- ❌ `http://localhost:5000/oauth2callback/` (Trailing Slash)
- ❌ `http://localhost/oauth2callback` (Port fehlt)
- ❌ `https://localhost:5000/oauth2callback` (https statt http)
- ✅ `http://localhost:5000/oauth2callback` (KORREKT)

### Schritt 4: Speichern
- Klicke unten auf **"SPEICHERN"**
- Warte auf Bestätigung

### Schritt 5: Screenshot machen
Mache bitte einen Screenshot von der Bearbeitungsansicht, wo man beide Felder sieht:
- Autorisierte JavaScript-Ursprünge
- Autorisierte Weiterleitungs-URIs

---

## 🔍 Alternative Lösung: Neuen OAuth Client erstellen

Falls der alte Client Probleme macht, erstelle einen NEUEN:

### 1. Gehe zu Credentials
https://console.cloud.google.com/apis/credentials?project=fleet-tensor-474209-m3

### 2. Klicke: "CREATE CREDENTIALS" → "OAuth Client ID"

### 3. Wähle: "Web application"

### 4. Fülle aus:
- **Name:** `YouTube Manager Local`
- **Autorisierte JavaScript-Ursprünge:**
  - `http://localhost:5000`
- **Autorisierte Weiterleitungs-URIs:**
  - `http://localhost:5000/oauth2callback`

### 5. Klicke "CREATE"

### 6. DOWNLOAD die JSON-Datei
- Google zeigt dir die Client-ID und Secret
- Klicke auf "DOWNLOAD JSON"
- Die Datei wird heruntergeladen

### 7. Ersetze die alte Datei
```bash
# Benenne die alte Datei um (Backup)
mv client_secret_337188131511-v40quqi2ll1oks24epf4sf5f14apv8ba.apps.googleusercontent.com.json client_secret_OLD.json

# Kopiere die neue Datei ins Projekt-Verzeichnis
# (Die heruntergeladene Datei von Google)
```

### 8. Update app.py
Ändere die Zeile in `app.py`:
```python
CLIENT_SECRETS_FILE = "client_secret_NEUE_ID.apps.googleusercontent.com.json"
```
(Ersetze mit dem echten Dateinamen)

---

## 📸 Was ich brauche

Kannst du mir sagen:

1. **Steht in der Google Console bei "Autorisierte Weiterleitungs-URIs":**
   - `http://localhost:5000/oauth2callback` ? (JA/NEIN)

2. **Hast du die Änderung gespeichert?** (JA/NEIN)

3. **Welche EXAKTE Fehlermeldung zeigt Google?**
   - Screenshot oder kompletten Text kopieren

---

## 🆘 Schnelltest

Führe diesen Test aus:

1. Öffne: http://localhost:5000
2. Öffne Browser-Entwicklertools (F12)
3. Klicke auf "Mit Google anmelden"
4. Schau in die URL-Leiste - was steht da?
5. Kopiere die KOMPLETTE URL und schicke sie mir

Die URL sollte so aussehen:
```
https://accounts.google.com/o/oauth2/auth?
response_type=code&
client_id=337188131511-...&
redirect_uri=http%3A%2F%2Flocalhost%3A5000%2Foauth2callback&
scope=...
```

**Wichtig:** Schau ob `redirect_uri=http%3A%2F%2Flocalhost%3A5000%2Foauth2callback` in der URL steht!

Wenn ja → Problem ist in Google Console
Wenn nein → Problem ist in app.py
