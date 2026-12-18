# Daily English

[Open Daily English](https://hungstaydeeptry.github.io/dailyRoutine/)

Daily English helps Vietnamese speakers practice English on a phone or computer. Choose a level, a topic, and how much time you have today. Each session starts with flashcards and continues with listening, speaking, reading, and writing.

The library covers **36 topics across 9 categories**. Each topic has Beginner, Intermediate, and Advanced lessons. You can practice asking for directions, reporting a software bug, or negotiating a job offer. The interface is in Vietnamese. This guide uses English translations of the controls.

## Start a session

1. Open the app as a guest or sign in with Google to sync progress across devices.
2. On **Today**, choose **Change topic** to search by keyword or filter by category. You can also browse **Practice** to preview the phrases in a lesson.
3. Select **Start learning** to follow the daily plan, or open a specific activity. Built-in listening passages and dictation clips use prerecorded audio that loads as needed.
4. For a conversation, open **Chat**, select **Turn on mic**, and allow microphone access. Try saying “Can we practice ordering coffee?” Pause for a reply. The app speaks, then listens for your next turn.

Say or type “Correct my last sentence” for feedback. Select **Interrupt** to speak before the reply ends. **Keyboard** turns off the microphone and lets you read the conversation, type a message, or attach a document.

### Light and dark themes

The app follows your device theme on the first visit. Use the moon or sun icon beside **Settings** to switch themes. Your browser remembers the choice and updates other open tabs. Each browser keeps its own preference, even when you sign in with Google.

## AI and voice on GitHub Pages

The [public app](https://hungstaydeeptry.github.io/dailyRoutine/) runs the conversation model on your device. It starts loading when you open Chat, start a speaking lesson, or request AI help in a lesson or weekly review. You can send your first message while the model loads, cancel the download, or retry it later. If the download fails, you can still practice with a sample dialogue.

The first conversation with the default US English voice requires an internet connection and about **485 MB** of downloads. The browser reuses cached files when available. Other models load as needed.

| Feature | Model | Approximate first download |
| --- | --- | ---: |
| Conversation and exercises | [SmolLM2-360M-Instruct Q8](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/tree/main/onnx) and its runtime | 390 MB |
| US English speech | [Kokoro](https://github.com/hexgrad/kokoro/tree/main/kokoro.js) with the Heart voice | 95 MB |
| Speech recognition fallback | Voice activity detection and on-device Whisper | 60 MB |
| Text extraction and image descriptions | [Florence-2](https://huggingface.co/onnx-community/Florence-2-base-ft) | 280 MB |
| Pronunciation practice | [Eigo Phoneme Lite](https://huggingface.co/kita0811/eigo-phoneme-lite) | 175 MB |

- The local **conversation model** works best with short English messages. It uses the last 450 characters of each of the five most recent messages and the first 900 characters of the selected document excerpt.
- For **images and scanned PDFs**, choose **Read text** or **Describe image**, then review and edit the result before attaching it. The local conversation model uses that text as context.
- For extra **listening and reading practice**, the model writes a passage and the app selects an answer from it. The weekly review calculates your stats from local history and asks the model for a practice question.
- Use HTTPS or localhost to access the **microphone**. Browser speech recognition may send audio to the browser vendor. If recognition is unavailable, the app can transcribe speech locally with Whisper. Both options require microphone permission.
- For **speech playback**, the app tries the device voice if Heart fails. You can also choose the device voice in Settings. Pronunciation feedback is most useful for comparing short phrases. Response time depends on your hardware and connection.

## Google sign-in and sync

Choose **Sign in with Google** in the header or Settings and select an account in the pop-up. Use the same account on each device. Open your profile to check the account email, see the sync status, or sign out.

Guest progress stays in the browser where you created it. To copy it to your account, open **Settings → Import guest data from this device** and confirm the email address. This option appears only when there is data to import. The import preserves existing account entries and keeps deleted items deleted.

When you sign in, the app syncs your profile, progress, saved phrases, drafts, notes, and text conversations through Cloud Firestore in Singapore. Sync excludes audio recordings and original attachments. If you go offline, the browser keeps pending changes. Wait for **Synced** before switching devices. If you sign out first, sign back in on the same device to finish syncing.

## Run locally

Use Node.js 24 and pnpm 11. From the repository root, run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the localhost URL printed by Vite. The default development build stores progress in your browser. You can use the built-in lessons without setting up Firebase or Cloudflare.

| Command | Purpose |
| --- | --- |
| `pnpm check` | Check TypeScript types. |
| `pnpm build` | Check types and create a production build in `dist/`. |
| `pnpm exec vite build --mode pages --base /dailyRoutine/` | Build the GitHub Pages version locally. |

### GitHub Pages and Firebase

Each push to `main` triggers the [Pages workflow](.github/workflows/pages.yml). It checks TypeScript, builds the site, and publishes `dist/`. Deploy Firestore rules separately through Firebase.

The Pages build uses [Firebase Authentication with Google](https://firebase.google.com/docs/auth/web/google-signin). The values in [src/google.ts](src/google.ts) are [public web SDK configuration](https://firebase.google.com/docs/projects/api-keys). Each account has one document at `notebooks/{uid}`. The app limits its JSON payload to 950,000 bytes. The [Firestore rules](firestore.rules) require a matching Google user ID, prevent listing notebooks, and check the version on every write.

To host your own copy, replace the web configuration with your Firebase project's settings. Enable Google sign-in, add your host under **Authentication → Settings → Authorized domains**, and publish `firestore.rules` to the default Firestore database before enabling sign-in for users.

### Test sign-in with Firebase emulators

Install the Firebase CLI and Java 21. Run these commands in separate terminals from the repository root. The emulator configuration uses a demo project and is available only in development.

```bash
firebase emulators:start --only auth,firestore --project demo-daily-english
```

```bash
VITE_FIREBASE_EMULATORS=1 pnpm exec vite --mode pages --base /dailyRoutine/
```

## Optional Cloudflare deployment

For a private, single-user deployment, you can use a Cloudflare Worker with Workers AI and D1. In this setup, the browser detects speech turns and sends each audio segment to Whisper through the Worker. Gemma generates replies. The app stores progress and text history locally and syncs them to D1 after you sign in through Cloudflare Access. Recordings and original files are used only during the session.

### Set up D1

Use a Cloudflare account with Workers AI and D1 enabled. Create the database once.

```sh
pnpm exec wrangler login
pnpm exec wrangler d1 create daily-routine --update-config=false
```

Replace the all-zero `database_id` in [wrangler.jsonc](wrangler.jsonc) with the UUID returned by Wrangler. Keep the binding names `DB` and `AI`. See the [D1 migration guide](https://developers.cloudflare.com/d1/reference/migrations/) for details.

### Try Workers AI locally

Create a local `.dev.vars` file containing `LOCAL_DEV=1`. This setting only works on loopback addresses. Keep the development server local and reserve the three Access secrets below for the deployed Worker.

```sh
pnpm build
pnpm exec wrangler d1 migrations apply daily-routine --local
pnpm worker
```

Open the URL printed by Wrangler, usually `http://127.0.0.1:8787`. Local D1 keeps test data separate. Workers AI calls count toward your actual account usage.

### Deploy for one user

1. Run `pnpm exec wrangler d1 migrations apply daily-routine --remote`, then `pnpm run deploy`. The static site may initially be public. The Worker blocks the learning and sync APIs until it can verify the owner's identity.
2. Open the `daily-routine` Worker in Cloudflare. Enable [Cloudflare Access for workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) on the main and preview URLs. Create an [Allow policy](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/) for the owner's email only and enable the corresponding sign-in method.
3. Set the secrets below. Enter each value when Wrangler prompts you.

```sh
pnpm exec wrangler secret put ACCESS_TEAM_DOMAIN
pnpm exec wrangler secret put ACCESS_AUD
pnpm exec wrangler secret put OWNER_EMAIL
```

| Secret | Value |
| --- | --- |
| `ACCESS_TEAM_DOMAIN` | Your team domain, such as `https://<team-name>.cloudflareaccess.com`. |
| `ACCESS_AUD` | The Application Audience (AUD) Tag of the Access application that protects the main deployment. See [Access JWT validation](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/). |
| `OWNER_EMAIL` | The email address allowed by the Access policy. |

Sign in to the deployed site and open `/api/status` on the same domain. Check that `ready` and `sync` are both `true`. Send a chat message to verify that the model responds. Open a private browser window to confirm that visitors must sign in.

### Usage and latency

The Worker estimates usage against a daily budget of 10,000 Neurons. Its counter resets at midnight UTC (07:00 in Vietnam). Check the Cloudflare dashboard for actual usage and [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) for current allowances. Measure latency and usage on your target device before planning a 60-minute conversation.
