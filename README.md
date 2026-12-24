# Gĩkũyũ Translator

Type English or Kiswahili and get Gĩkũyũ (Kikuyu) back as you type, then press **Listen** to hear it spoken. The tool is the home page: no landing page and no sign-up wall. It's built for Gĩkũyũ speakers and learners, families, and anyone who needs a phrase quickly, mostly on a phone.

**Live:** [new-translator.vercel.app](https://new-translator.vercel.app)

## How it works

### Translation: `app/api/translate/route.ts`
Each request goes through these steps in order:
1. **Local phrase library** (`lib/localLibrary.ts`): curated phrases, some with recorded audio, returned instantly.
2. **Cache** (`lib/translationCache.ts`): repeated requests skip the models.
3. **Gemma**: the primary model, served from `GEMMA_TRANSLATE_URL` (deployed with `modal-translate/` or `gemma-translate-server/`).
4. **GPT-4o**: used only if Gemma can't be reached (needs `OPENAI_API_KEY`). It also handles the reverse direction, Gĩkũyũ to English, guided by a detailed Kikuyu linguist prompt.

### Speech: `app/api/speak/route.ts`
- **MMS** (Meta's `mms-tts-kik`, on a Modal GPU at `MMS_TTS_URL`) is the default voice.
- **OpenVoice** (`openvoice-server/`) and **RVC** (`rvc-server/`) convert the MMS audio to a more natural target voice.
- If the chosen engine fails, it falls back to MMS, then to OpenAI's speech.

The other folders ending in `-server` (Coqui, Piper, Chatterbox, Helsinki) are earlier speech and translation experiments, kept for reference. Each has its own `SETUP.md` or `main.py`.

### Pages
| Route | What it is |
|---|---|
| `/` and `/translate` | The translator |
| `/speak` | Text to speech, with a switch between voice engines to compare them |
| `/record` | Record audio from the microphone and upload it |
| `/saved-phrases`, `/history` | Saved and recent phrases (kept in the browser) |
| `/dub` | Video dubbing: currently locked |
| `/settings/...` | Profile, language and appearance |
| `/about`, `/support`, `/privacy`, `/terms` | |

`/login`, `/signup`, `/forgot-password` and `/verify-email` are screens only: sign-in isn't connected to a backend yet.

## Environment variables

Set these in `.env.local` (never commit it) and in Vercel:

| Variable | Used for |
|---|---|
| `GEMMA_TRANSLATE_URL` | Primary translation model endpoint |
| `OPENAI_API_KEY` | Fallback translation, Gĩkũyũ to English, fallback speech |
| `MMS_TTS_URL` | Default Gĩkũyũ voice |
| `OPENVOICE_URL`, `RVC_URL` | Voice conversion servers |
| `PIPER_TTS_URL`, `COQUI_TTS_URL` | Experimental voices |
| `HUGGINGFACE_API_KEY`, `GOOEY_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | Alternative providers used by some routes |
| `FFMPEG_PATH`, `YT_DLP_PATH` | Video transcription and dubbing tools on a local machine |

## Run it

```bash
npm install
npm run dev              # http://localhost:3000
npm run build
npm run seed-cache       # pre-fill the phrase cache
```

The Python servers each run on their own; see the `SETUP.md` in each folder. `deploy/` has a DigitalOcean guide (`setup.sh`, `nginx.sh`, an Ollama `Modelfile`). `dataset/` has the pipeline for fine-tuning the Kikuyu voice (download, slice, prepare, Colab notebooks). `scripts/backup.ps1` and `restore.ps1` back up and restore the project on Windows.

## Housekeeping

`ngrok-v3-stable-windows-amd64/` holds the 31 MB ngrok executable. It doesn't belong in Git: install ngrok separately and remove the folder from the repository.

## Design

`DESIGN.md` covers the palette (petrol, lagoon, bougainvillea), the type (Hanken Grotesk and Literata, both with full ĩ and ũ support), the wireframe and the behaviour. The signature is the pink diacritics in the wordmark and the "ĩ" favicon.

## Built with

Next.js 16 (App Router), React 18, TypeScript and Tailwind CSS on the front end; small Python web servers on Modal and local GPUs for the speech models; OpenAI and Gemma for translation.
