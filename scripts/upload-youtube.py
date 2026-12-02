"""Least-privilege YouTube Shorts uploader (YouTube Data API v3) with a compliance gate.

- Prints a compliance summary (archetype, metaphor, principle, every check passed / failed) to the GitHub Actions log and
  run page FIRST, even when the YouTube secrets are missing.
- Uploads only videos that output/compliance.json (written by scripts/auto-generate-daily.py) marks as "passed";
  anything else is refused.
- status.selfDeclaredMadeForKids = False (psychology / self-improvement content for adults).
- status.containsSyntheticMedia = $YOUTUBE_SYNTHETIC_MEDIA (default false: the 2D stickman animation is clearly
  non-realistic; set the repo variable to "true" only if realistic AI-generated people, places or events are ever used).
- Reads YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET and YOUTUBE_REFRESH_TOKEN strictly from environment variables (GitHub
  Secrets) and skips cleanly if any is missing. OAuth scope is upload-only: https://www.googleapis.com/auth/youtube.upload
- privacyStatus = $YOUTUBE_PRIVACY (default "private" → review in YouTube Studio). Never prints or logs any secret.

Usage: python scripts/upload-youtube.py            # uploads output/<id>.mp4 for every video in scripts.json
Requires: pip install google-api-python-client google-auth
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]
REQUIRED = ("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN")
REPORT = os.path.join(ROOT, "output", "compliance.json")


def flag(name, default=False):
    return os.getenv(name, str(default)).strip().lower() in ("1", "true", "yes")


def load_report():
    try:
        with open(REPORT, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return None


def print_summary(rep, synthetic):
    lines = ["── YouTube compliance summary ──"]
    if not rep:
        lines.append("✗ no output/compliance.json — run scripts/auto-generate-daily.py first. Upload refused.")
    else:
        lines.append(f"video      {rep.get('video_id', '?')}")
        lines.append(f"archetype  {rep.get('archetype', '?')}   metaphor {rep.get('metaphor', '?')}   palette {rep.get('spotlight_palette', '?')}   intro {rep.get('intro', '?')}")
        lines.append(f"principle  {rep.get('principle', '?')}   hook style {rep.get('hook_style', '?')}")
        for k, v in (rep.get("checks") or {}).items():
            lines.append(f"  {'✓' if v == 'passed' else '✗'} {k.replace('_', ' ')}: {v}")
        lines.append(f"made for kids: False · contains synthetic media: {synthetic}")
        lines.append(f"COMPLIANCE: {str(rep.get('status', 'failed')).upper()}")
    print("\n".join(lines))
    path = os.getenv("GITHUB_STEP_SUMMARY")
    if path:
        with open(path, "a", encoding="utf-8") as fh:
            fh.write("## Upload compliance\n\n```\n" + "\n".join(lines) + "\n```\n\n")


def main():
    synthetic = flag("YOUTUBE_SYNTHETIC_MEDIA")
    rep = load_report()
    print_summary(rep, synthetic)
    approved = {rep["video_id"]} if rep and rep.get("status") == "passed" and rep.get("video_id") else set()
    missing = [k for k in REQUIRED if not os.environ.get(k)]
    if missing:
        print(f"YouTube upload skipped: {', '.join(missing)} not set (add them as GitHub Secrets to enable).")
        return 0
    if not approved:
        print("✗ Upload refused: the compliance gate did not pass.")
        return 1
    from google.auth.transport.requests import Request
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    from googleapiclient.errors import HttpError
    from googleapiclient.http import MediaFileUpload

    creds = Credentials(token=None, refresh_token=os.environ["YOUTUBE_REFRESH_TOKEN"], client_id=os.environ["YOUTUBE_CLIENT_ID"],
                        client_secret=os.environ["YOUTUBE_CLIENT_SECRET"], token_uri="https://oauth2.googleapis.com/token", scopes=SCOPES)
    try:
        creds.refresh(Request())
    except Exception as e:  # never echo the credentials themselves
        print(f"YouTube auth failed ({type(e).__name__}). Check that the refresh token was issued for the youtube.upload scope.")
        return 1
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)
    privacy = os.getenv("YOUTUBE_PRIVACY", "private")
    if privacy not in ("private", "unlisted", "public"):
        privacy = "private"
    with open(os.path.join(ROOT, "scripts.json"), encoding="utf-8") as fh:
        videos = json.load(fh)["videos"]
    failures = 0
    for v in videos:
        if v["id"] not in approved:
            print(f"✗ refused {v['id']}: not approved by the compliance gate")
            failures += 1
            continue
        path = os.path.join(ROOT, "output", f"{v['id']}.mp4")
        if not os.path.exists(path):
            print(f"skip {v['id']}: no rendered file")
            continue
        hashtags = list(dict.fromkeys(v.get("hashtags", []) + ["#shorts"]))[:5]  # 3–5 relevant tags, never stuffed
        tags = [h.lstrip("#") for h in hashtags]
        title = ((v.get("youtube_title") or v.get("title") or v["id"]).strip() + " #Shorts")[:100]
        description = f"{(v.get('description') or v.get('caption', '')).strip()}\n\n{' '.join(hashtags)}".strip()[:4900]
        body = {"snippet": {"title": title, "description": description, "tags": tags, "categoryId": "27"},  # 27 = Education
                "status": {"privacyStatus": privacy, "selfDeclaredMadeForKids": False, "containsSyntheticMedia": synthetic}}
        try:
            req = yt.videos().insert(part="snippet,status", body=body, media_body=MediaFileUpload(path, mimetype="video/mp4", chunksize=-1, resumable=True))
            resp = None
            while resp is None:
                _, resp = req.next_chunk()
            print(f"uploaded {v['id']} → https://youtu.be/{resp['id']} ({privacy}, made for kids: no, synthetic media: {synthetic})")
        except HttpError as e:
            failures += 1
            print(f"upload failed for {v['id']}: HTTP {e.resp.status} {getattr(e, 'reason', '')}".strip())
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
