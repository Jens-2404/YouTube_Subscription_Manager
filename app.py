"""
YouTube Subscription Manager - Flask Backend
Basiert auf CLAUDE.md Phase 1 & 2
"""

from flask import Flask, render_template, redirect, url_for, session, request, jsonify, Response, stream_with_context
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from google.oauth2.credentials import Credentials
import json
import os
from datetime import datetime, timedelta
import pathlib
import time

app = Flask(__name__)
app.secret_key = 'your-secret-key-change-this-in-production-12345'  # Fixer Secret Key für Development

# OAuth 2.0 Setup
os.environ['OAUTHLIB_INSECURE_TRANSPORT'] = '1'  # Nur für Entwicklung (localhost)

CLIENT_SECRETS_FILE = "client_secret_337188131511-nn2gul3ghbilp9256anljah6qa1nab3e.apps.googleusercontent.com.json"
SCOPES = ['https://www.googleapis.com/auth/youtube.force-ssl']
REDIRECT_URI = 'http://localhost:5000/oauth2callback'

def credentials_to_dict(credentials):
    """Konvertiert Credentials zu Dictionary für Session-Speicherung"""
    return {
        'token': credentials.token,
        'refresh_token': credentials.refresh_token,
        'token_uri': credentials.token_uri,
        'client_id': credentials.client_id,
        'client_secret': credentials.client_secret,
        'scopes': credentials.scopes
    }

def get_youtube_service():
    """Erstellt YouTube API Service mit gespeicherten Credentials"""
    if 'credentials' not in session:
        return None

    credentials = Credentials(**session['credentials'])
    return build('youtube', 'v3', credentials=credentials)


@app.route('/')
def index():
    """Startseite - zeigt Login oder Kanalliste"""
    if 'credentials' not in session:
        return render_template('index.html', logged_in=False)
    return render_template('index.html', logged_in=True)


@app.route('/authorize')
def authorize():
    """Startet OAuth 2.0 Flow"""
    # Session komplett löschen vor neuem OAuth-Flow
    session.clear()

    flow = Flow.from_client_secrets_file(
        CLIENT_SECRETS_FILE,
        scopes=SCOPES,
        redirect_uri=REDIRECT_URI
    )

    authorization_url, state = flow.authorization_url(
        access_type='offline',
        include_granted_scopes='false',  # Nicht alte Scopes miteinbeziehen
        prompt='consent'  # Erzwinge neue Consent-Seite
    )

    session['state'] = state
    return redirect(authorization_url)


@app.route('/oauth2callback')
def oauth2callback():
    """OAuth 2.0 Callback Handler"""
    # State aus Session holen (mit Fehlerbehandlung)
    state = session.get('state')

    # Falls kein State vorhanden, Flow ohne State erstellen
    if state:
        flow = Flow.from_client_secrets_file(
            CLIENT_SECRETS_FILE,
            scopes=SCOPES,
            state=state,
            redirect_uri=REDIRECT_URI
        )
    else:
        # Fallback ohne State-Validierung
        flow = Flow.from_client_secrets_file(
            CLIENT_SECRETS_FILE,
            scopes=SCOPES,
            redirect_uri=REDIRECT_URI
        )

    flow.fetch_token(authorization_response=request.url)
    credentials = flow.credentials
    session['credentials'] = credentials_to_dict(credentials)

    return redirect(url_for('index'))


@app.route('/logout')
def logout():
    """Beendet Session und löscht Credentials"""
    session.clear()
    return redirect(url_for('index'))


@app.route('/api/subscriptions/stream')
def stream_subscriptions():
    """
    SSE-Endpunkt: Streamt YouTube-Abonnements progressiv zum Client
    Ermöglicht Live-Updates während des Ladens (für 800+ Kanäle)
    """
    youtube = get_youtube_service()
    if not youtube:
        return jsonify({'error': 'Nicht authentifiziert'}), 401

    lite_mode = request.args.get('lite', 'false').lower() == 'true'

    def generate():
        try:
            next_page_token = None
            total_processed = 0

            # Alle Subscriptions mit Pagination laden
            while True:
                request_obj = youtube.subscriptions().list(
                    part='snippet,contentDetails',
                    mine=True,
                    maxResults=50,
                    pageToken=next_page_token
                )
                response = request_obj.execute()

                for item in response.get('items', []):
                    channel_id = item['snippet']['resourceId']['channelId']
                    channel_title = item['snippet']['title']
                    channel_thumbnail = item['snippet']['thumbnails']['default']['url']

                    # Kanaldetails abrufen
                    channel_details = youtube.channels().list(
                        part='statistics,contentDetails',
                        id=channel_id
                    ).execute()

                    stats = channel_details['items'][0]['statistics'] if channel_details['items'] else {}
                    video_count = int(stats.get('videoCount', 0))

                    if lite_mode:
                        last_upload = None
                        days_since_upload = None
                        category = 'Unbekannt'

                        if video_count == 0:
                            category = 'Löschvorschlag'
                        else:
                            content_details = channel_details['items'][0].get('contentDetails', {})
                            uploads_playlist_id = content_details.get('relatedPlaylists', {}).get('uploads')

                            if uploads_playlist_id:
                                try:
                                    playlist_response = youtube.playlistItems().list(
                                        playlistId=uploads_playlist_id,
                                        part='contentDetails',
                                        maxResults=1
                                    ).execute()

                                    if playlist_response.get('items'):
                                        last_upload_str = playlist_response['items'][0]['contentDetails']['videoPublishedAt']
                                        last_upload = datetime.strptime(last_upload_str, '%Y-%m-%dT%H:%M:%SZ')
                                        days_since_upload = (datetime.now() - last_upload).days

                                        if days_since_upload <= 365:
                                            category = 'Aktiv'
                                        else:
                                            category = 'Inaktiv'
                                    else:
                                        category = 'Löschvorschlag'
                                except Exception as e:
                                    print(f"Fehler bei {channel_title}: {str(e)}")
                                    category = 'Unbekannt'

                        channel_data = {
                            'channelId': channel_id,
                            'title': channel_title,
                            'thumbnail': channel_thumbnail,
                            'subscriberCount': stats.get('subscriberCount', 'N/A'),
                            'videoCount': stats.get('videoCount', '0'),
                            'lastUpload': last_upload.isoformat() if last_upload else None,
                            'daysSinceUpload': days_since_upload,
                            'category': category,
                            'genre': None,
                            'description': None
                        }
                    else:
                        # Full Mode
                        search_response = youtube.search().list(
                            channelId=channel_id,
                            order='date',
                            part='snippet',
                            type='video',
                            maxResults=1
                        ).execute()

                        last_upload = None
                        days_since_upload = None
                        category = 'Unbekannt'

                        if search_response.get('items'):
                            last_upload_str = search_response['items'][0]['snippet']['publishedAt']
                            last_upload = datetime.strptime(last_upload_str, '%Y-%m-%dT%H:%M:%SZ')
                            days_since_upload = (datetime.now() - last_upload).days

                            if days_since_upload <= 365:
                                category = 'Aktiv'
                            else:
                                category = 'Inaktiv'
                        else:
                            category = 'Löschvorschlag'

                        channel_data = {
                            'channelId': channel_id,
                            'title': channel_title,
                            'thumbnail': channel_thumbnail,
                            'subscriberCount': stats.get('subscriberCount', 'N/A'),
                            'videoCount': stats.get('videoCount', '0'),
                            'lastUpload': last_upload.isoformat() if last_upload else None,
                            'daysSinceUpload': days_since_upload,
                            'category': category,
                            'genre': None,
                            'description': None
                        }

                    total_processed += 1

                    # Stream channel data as SSE
                    yield f"data: {json.dumps({'type': 'channel', 'data': channel_data, 'processed': total_processed})}\n\n"

                next_page_token = response.get('nextPageToken')
                if not next_page_token:
                    break

            # Send completion event
            yield f"data: {json.dumps({'type': 'complete', 'total': total_processed, 'lite_mode': lite_mode})}\n\n"

        except Exception as e:
            import traceback
            error_trace = traceback.format_exc()
            print(f"ERROR in stream_subscriptions: {str(e)}")
            print(error_trace)
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"

    return Response(stream_with_context(generate()), mimetype='text/event-stream')


@app.route('/api/subscriptions')
def get_subscriptions():
    """
    API-Endpunkt: Lädt YouTube-Abonnements
    QUOTA-OPTIMIERT: Lädt nur Basis-Infos ohne search.list
    """
    youtube = get_youtube_service()
    if not youtube:
        return jsonify({'error': 'Nicht authentifiziert'}), 401

    # Check if lite mode (quota-saving)
    lite_mode = request.args.get('lite', 'false').lower() == 'true'

    try:
        subscriptions = []
        next_page_token = None

        # Alle Subscriptions mit Pagination laden
        while True:
            request_obj = youtube.subscriptions().list(
                part='snippet,contentDetails',
                mine=True,
                maxResults=50,
                pageToken=next_page_token
            )
            response = request_obj.execute()

            for item in response.get('items', []):
                channel_id = item['snippet']['resourceId']['channelId']
                channel_title = item['snippet']['title']
                channel_thumbnail = item['snippet']['thumbnails']['default']['url']

                # Kanaldetails abrufen
                channel_details = youtube.channels().list(
                    part='statistics,contentDetails',
                    id=channel_id
                ).execute()

                stats = channel_details['items'][0]['statistics'] if channel_details['items'] else {}
                video_count = int(stats.get('videoCount', 0))

                # QUOTA-OPTIMIERUNG: Nur im Full-Mode search.list verwenden
                if lite_mode:
                    # Lite Mode: Verwende playlistItems.list statt search.list
                    # playlistItems.list = 1 Einheit vs search.list = 100 Einheiten

                    last_upload = None
                    days_since_upload = None
                    category = 'Unbekannt'

                    if video_count == 0:
                        category = 'Löschvorschlag'
                    else:
                        # Uploads-Playlist ID aus contentDetails holen
                        content_details = channel_details['items'][0].get('contentDetails', {})
                        uploads_playlist_id = content_details.get('relatedPlaylists', {}).get('uploads')

                        if uploads_playlist_id:
                            try:
                                # Neuestes Video aus Uploads-Playlist holen (nur 1 Quota-Einheit!)
                                playlist_response = youtube.playlistItems().list(
                                    playlistId=uploads_playlist_id,
                                    part='contentDetails',
                                    maxResults=1
                                ).execute()

                                if playlist_response.get('items'):
                                    last_upload_str = playlist_response['items'][0]['contentDetails']['videoPublishedAt']
                                    last_upload = datetime.strptime(last_upload_str, '%Y-%m-%dT%H:%M:%SZ')
                                    days_since_upload = (datetime.now() - last_upload).days

                                    if days_since_upload <= 365:
                                        category = 'Aktiv'
                                    else:
                                        category = 'Inaktiv'
                                else:
                                    category = 'Löschvorschlag'
                            except Exception as e:
                                print(f"Fehler beim Abrufen der Uploads-Playlist für {channel_title}: {str(e)}")
                                category = 'Unbekannt'

                    subscriptions.append({
                        'channelId': channel_id,
                        'title': channel_title,
                        'thumbnail': channel_thumbnail,
                        'subscriberCount': stats.get('subscriberCount', 'N/A'),
                        'videoCount': stats.get('videoCount', '0'),
                        'lastUpload': last_upload.isoformat() if last_upload else None,
                        'daysSinceUpload': days_since_upload,
                        'category': category,
                        'genre': None,
                        'description': None
                    })
                else:
                    # Full Mode: Mit search.list (hoher Quota-Verbrauch)
                    search_response = youtube.search().list(
                        channelId=channel_id,
                        order='date',
                        part='snippet',
                        type='video',
                        maxResults=1
                    ).execute()

                    last_upload = None
                    days_since_upload = None
                    category = 'Unbekannt'

                    if search_response.get('items'):
                        last_upload_str = search_response['items'][0]['snippet']['publishedAt']
                        last_upload = datetime.strptime(last_upload_str, '%Y-%m-%dT%H:%M:%SZ')
                        days_since_upload = (datetime.now() - last_upload).days

                        if days_since_upload <= 365:
                            category = 'Aktiv'
                        else:
                            category = 'Inaktiv'
                    else:
                        category = 'Löschvorschlag'

                    subscriptions.append({
                        'channelId': channel_id,
                        'title': channel_title,
                        'thumbnail': channel_thumbnail,
                        'subscriberCount': stats.get('subscriberCount', 'N/A'),
                        'videoCount': stats.get('videoCount', '0'),
                        'lastUpload': last_upload.isoformat() if last_upload else None,
                        'daysSinceUpload': days_since_upload,
                        'category': category,
                        'genre': None,
                        'description': None
                    })

            next_page_token = response.get('nextPageToken')
            if not next_page_token:
                break

        # Sortierung nach letztem Upload (neueste zuerst)
        subscriptions.sort(key=lambda x: x['lastUpload'] or '', reverse=True)

        return jsonify({
            'success': True,
            'total': len(subscriptions),
            'channels': subscriptions,
            'lite_mode': lite_mode,
            'quota_used_approx': len(subscriptions) * 3 if lite_mode else len(subscriptions) * 102
        })

    except Exception as e:
        import traceback
        error_trace = traceback.format_exc()
        print(f"ERROR in get_subscriptions: {str(e)}")
        print(error_trace)
        return jsonify({'error': str(e)}), 500


@app.route('/api/stats')
def get_stats():
    """API-Endpunkt: Statistiken über Kanäle"""
    youtube = get_youtube_service()
    if not youtube:
        return jsonify({'error': 'Nicht authentifiziert'}), 401

    try:
        # Schnelle Statistik ohne volle Kanalanalyse
        request = youtube.subscriptions().list(
            part='snippet',
            mine=True,
            maxResults=1
        )
        response = request.execute()
        total_subscriptions = response.get('pageInfo', {}).get('totalResults', 0)

        return jsonify({
            'totalSubscriptions': total_subscriptions
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/demo')
def get_demo_data():
    """
    Demo-Modus: Lädt Test-Daten aus demo_data.json
    Nutze dies, wenn API-Quota überschritten ist
    """
    try:
        with open('demo_data.json', 'r', encoding='utf-8') as f:
            demo_data = json.load(f)

        return jsonify({
            'success': True,
            'total': len(demo_data['channels']),
            'channels': demo_data['channels'],
            'demo_mode': True
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/unsubscribe', methods=['POST'])
def unsubscribe_channel():
    """
    Deabonniert einen YouTube-Kanal
    """
    youtube = get_youtube_service()
    if not youtube:
        return jsonify({'error': 'Nicht authentifiziert'}), 401

    try:
        data = request.get_json()
        channel_id = data.get('channelId')

        if not channel_id:
            return jsonify({'error': 'Keine Channel-ID angegeben'}), 400

        # Finde die Subscription ID für diesen Kanal
        subs_response = youtube.subscriptions().list(
            part='id,snippet',
            mine=True,
            forChannelId=channel_id,
            maxResults=1
        ).execute()

        if not subs_response.get('items'):
            return jsonify({'error': 'Abonnement nicht gefunden'}), 404

        subscription_id = subs_response['items'][0]['id']

        # Deabonniere den Kanal
        youtube.subscriptions().delete(id=subscription_id).execute()

        return jsonify({
            'success': True,
            'message': f'Erfolgreich deabonniert'
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(debug=True, port=5000)
