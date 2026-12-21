# Voice attribution — Kokoro-82M (Apache-2.0)

The spoken voices of the dark-lamp dialogue videos (first: `cg-nobody-checks-claude`, *Why Nobody Ever Checks In on the
Strong One*, clips `public/voiceovers/nobody-checks-01..32.mp3`) are synthesized locally with **Kokoro-82M**:

- Model: Kokoro-82M by hexgrad — https://huggingface.co/hexgrad/Kokoro-82M (weights `kokoro-v1_0.pth`, snapshot
  `f3ff3571791e39611d31c381e3a41a3af07b4987`), inference library `kokoro` 0.9.4 (PyPI, https://github.com/hexgrad/kokoro).
- Voices: `am_michael` (Speaker A, speed 1.04) and `bm_george` (Speaker B, speed 1.0), shipped with the model.
- Licence: **Apache License, Version 2.0** for both the model weights and the library. The full licence text is in
  [`LICENSES/Kokoro-82M-Apache-2.0.txt`](../LICENSES/Kokoro-82M-Apache-2.0.txt) (copied from the `kokoro` 0.9.4 package).
  Apache-2.0 allows commercial use, modification and distribution; it requires keeping this licence text and notice with
  any redistribution of the model or library (we redistribute neither, only the audio it generated). No attribution is
  required in the videos themselves, and no NOTICE file ships with Kokoro-82M.
- Generator: `scripts/generate-kokoro-vo.py` (runs on a local machine; no API key, no credits). Every clip's manifest row
  in the fixture records `"model": "kokoro-82m"`, `"licence": "commercial:apache-2.0"`, its text hash and word timings;
  the delivery licence line is `<video-id> commercial:apache-2.0`.

Notice:

    Kokoro-82M — Copyright hexgrad. Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License. You may obtain a copy of the License at
    http://www.apache.org/licenses/LICENSE-2.0. Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND,
    either express or implied. See the License for the specific language governing permissions and limitations under
    the License.

Approved for production by the owner (Daily Brief, Dec 21 2026 9:34 AM PKT) and by Gemini (9:23 AM PKT sync).
