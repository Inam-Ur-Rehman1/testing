# Connect your YouTube channel (one time, ~10 minutes)

After this, every daily video is uploaded to your channel automatically by GitHub Actions.
Do it in a computer browser if you can. Sign in with the **Google account that owns the YouTube channel**.
Never paste the values from steps 6 and 11 into a chat — they go only into GitHub (step 12).

## A. Google Cloud (create your own private uploader app)
1. Open <https://console.cloud.google.com> and sign in with the channel's Google account. Accept the terms if asked.
2. Top bar → project picker → **New project** → name `coachflow-uploader` → **Create**, then make sure it is selected.
3. Open <https://console.cloud.google.com/apis/library/youtube.googleapis.com> → **Enable** (YouTube Data API v3).
4. Open <https://console.cloud.google.com/auth/overview> → **Get started**:
   app name `CoachFlow Uploader`, support email = your email → **Next** → Audience **External** → **Next** →
   contact email = your email → **Next** → agree → **Create**.
5. Open <https://console.cloud.google.com/auth/audience> → **Publish app** → **Confirm** (status "In production").
   This stops Google from expiring the permission after 7 days. "Unverified" is fine — the app is only for you.
6. Open <https://console.cloud.google.com/auth/clients> → **Create client** → type **Web application**, name `coachflow` →
   under **Authorized redirect URIs** → **Add URI** → `https://developers.google.com/oauthplayground` → **Create**.
   Copy the **Client ID** and **Client secret** (or download the JSON).

## B. Give the app permission to upload (OAuth Playground)
7. Open <https://developers.google.com/oauthplayground>.
8. Click the gear icon (top right) → tick **Use your own OAuth credentials** → paste the Client ID and Client secret → close.
9. Left side, in **Input your own scopes**, type `https://www.googleapis.com/auth/youtube.upload` → **Authorize APIs**.
10. Choose the channel's Google account (and the channel, if you have more than one). On "Google hasn't verified this
    app" → **Advanced** → **Go to CoachFlow Uploader (unsafe)** → **Continue** / **Allow**.
11. Back in the Playground → **Exchange authorization code for tokens** → copy the **Refresh token**.

## C. Store the three values in GitHub (encrypted)
12. Open <https://github.com/Inam-Ur-Rehman1/testing/settings/secrets/actions> → **New repository secret**, three times:
    | Name | Value |
    |---|---|
    | `YOUTUBE_CLIENT_ID` | the Client ID |
    | `YOUTUBE_CLIENT_SECRET` | the Client secret |
    | `YOUTUBE_REFRESH_TOKEN` | the Refresh token |
13. Public or private? Uploads arrive **private** by default (you publish them in YouTube Studio). To publish
    automatically: <https://github.com/Inam-Ur-Rehman1/testing/settings/variables/actions> → **New repository variable**
    → name `YOUTUBE_PRIVACY`, value `public`.

Then tell Claude "done": it runs a test upload and checks that the video appears on the channel.

## What the uploader does
- Only uploads videos that passed the compliance gate; prints a compliance summary in the GitHub Actions log.
- Title = the generated principle title + " #Shorts", short honest description + 3–5 hashtags, category Education.
- "Made for kids" = No; "Altered or synthetic content" = No (2D stickman animation; repository variable
  `YOUTUBE_SYNTHETIC_MEDIA` = `true` only if realistic AI people / places / events are ever used).
- Upload-only permission (`youtube.upload`): it cannot delete videos, read your inbox or change channel settings.
- To disconnect at any time: <https://myaccount.google.com/permissions> → CoachFlow Uploader → **Remove access**,
  or delete the three GitHub secrets.
