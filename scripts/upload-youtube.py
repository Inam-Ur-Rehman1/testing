"""Least-privilege YouTube Shorts uploader (YouTube Data API v3).

Reads YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET and YOUTUBE_REFRESH_TOKEN strictly from environment variables
(GitHub Secrets) and exits cleanly — skipping the upload — if any of them is missing.
OAuth scope is upload-only: https://www.googleapis.com/auth/youtube.upload
Every video is uploaded with privacyStatus = $YOUTUBE_PRIVACY (default "private"), so it lands in YouTube Studio for
review — and unverified OAuth apps (which can only post private videos) never fail.
Never prints or logs any secret.

Usage: python scripts/upload-youtube.py            # uploads output/<id>.mp4 for every video in scripts.json
Requires: pip install google-api-python-client google-auth
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
REQUIRED = ("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN")

def main():
    missing = [k for k in REQUIRED if not os.environ.get(k)]
    if missing:
        print(f"YouTube upload skipped: {', '.join(missing)} not set (add them as GitHub Secrets to enable).")
        return 0
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    from googleapiclient.errors import HttpError

    creds = Credentials(token=None, refresh_token=os.environ["YOUTUBE_REFRESH_TOKEN"], client_id=os.environ["YOUTUBE_CLIENT_ID"],
                        client_secret=os.environ["YOUTUBE_CLIENT_SECRET"], token_uri="https://oauth2.googleapis.com/token", scopes=SCOPES)
    try:
        creds.refresh(Request())
    except Exception as e:  # never echo the credentials themselves
        print(f"YouTube auth failed ({type(e).__name__}). Check that the refresh token was issued for the youtube.upload scope.")
        return 1
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    privacy = os.getenv("YOUTUBE_PRIVACY", "private")
    if privacy not in ("private", "unlisted", "public"): privacy = "private"
    videos = json.load(open(os.path.join(ROOT, "scripts.json"), encoding="utf-8"))["videos"]
    failures = 0
    for v in videos:
        path = os.path.join(ROOT, "output", f"{v['id']}.mp4")
        if not os.path.exists(path):
            print(f"skip {v['id']}: no rendered file"); continue
        tags = [h.lstrip("#") for h in v.get("hashtags", [])]
        if "Shorts" not in tags and "shorts" not in tags: tags.append("Shorts")
        title = (v.get("youtube_title") or v.get("title") or v["id"]).strip()
        title = (title + " #Shorts")[:100]
        hashtags = " ".join(dict.fromkeys(v.get("hashtags", []) + ["#Shorts"]))
        description = f"{v.get('caption', '').strip()}\n\n{hashtags}".strip()[:4900]
        body = {"snippet": {"title": title, "description": description, "tags": tags[:30], "categoryId": "27"},
                "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False}}
        try:
            req = yt.videos().insert(part="snippet,status", body=body, media_body=MediaFileUpload(path, mimetype="video/mp4", chunksize=-1, resumable=True))
            resp = None
            while resp is None:
                _, resp = req.next_chunk()
            print(f"uploaded {v['id']} → https://youtu.be/{resp['id']} ({privacy})")
        except HttpError as e:
            failures += 1
            print(f"upload failed for {v['id']}: HTTP {e.resp.status} {getattr(e, 'reason', '')}".strip())
    return 1 if failures else 0

if __name__ == "__main__":
    sys.exit(main())
