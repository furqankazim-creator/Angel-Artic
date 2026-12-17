# Google Play Store Release Kit — Angel Artic
**Publisher:** Hope Bridge Digital ([hopebirdgedigital.site](https://hopebirdgedigital.site/))  
**Support Email:** hello@hopebridgedigital.com  
**Privacy Policy:** https://hopebirdgedigital.site/privacy  
> ⚠ Confirm this domain is correct (the support email uses hopebridgedigital.com) and that the page is live before submitting.  

---

## 1. Store Listing Metadata

| Field | Content | Character Limit |
|---|---|---|
| **App Title** | `Angel Artic: Speech Sounds` | 27 / 30 |
| **Short Description** | `Gentle speech sound practice & AAC articulation games for children.` | 68 / 80 |
| **Category** | Education / Special Needs | — |
| **Content Rating** | Everyone (Families Policy: Ages 5 & under, 6–8) | — |

---

## 2. Full Description (Google Play Store)

```markdown
Say it. Hear it. Shine! 🌟

Angel Artic by Hope Bridge Digital makes speech therapy practice joyful, gentle, and empowering. Designed especially for children with speech delays, articulation challenges, apraxia, or autism, Angel Artic turns speech sound repetition into an interactive adventure.

Whether working with a Speech-Language Pathologist (SLP) or practicing at home with family, Angel Artic provides evidence-based articulation ladders from single sounds up to conversational sentences.

---

### 🎯 EVIDENCE-BASED ARTICULATION LADDERS
Master 25+ target speech sounds across systematic difficulty steps:
• Isolation: Hear the pure phoneme and discover tongue & lip placement.
• Syllables: Combine sounds with vowels (CV, VC, VCV).
• Words: Practice sounds in Initial, Medial, and Final positions.
• Phrases & Sentences: Build fluency with fun, contextual phrases.
• Carryover Stories: Real mini-stories to practice natural conversational speech.

### 🎮 ENGAGING FOR KIDS, INSIGHTFUL FOR PARENTS & SLPs
• World Quest Adventure: Journey across 5 vibrant worlds with friendly animal companions.
• Instant Feedback: Gentle on-device checks celebrate every try.
• Daily Challenge: Gentle 5-word daily routines to build confidence and streaks.
• Reward Stickers & Badges: Celebrate effort and milestones without stressful timers.
• AAC Talk Board: Over 100 visual picture communication tiles with text-to-speech.

### 🔒 PRIVATE BY DEFAULT, BUILT FOR FAMILIES
• Stays on your device: practice progress and recordings are stored on the phone, not on our servers.
• No ads and no tracking: no advertising, analytics or social features.
• No child accounts: no sign-up, no chat, no sharing with other users.
• Parent gate: Settings, backups and links that leave the app are protected by a grown-up check.
• Not medical advice: a practice tool that supports, and does not replace, a speech-language pathologist.

### 🤝 BUILT BY HOPE BRIDGE DIGITAL
Angel Artic is part of the Hope Bridge Digital ecosystem of accessible, neuro-affirming technologies for communication and learning:
• Angel Artic (Speech Sound Practice)
• Angel Talk (AAC Picture Communication)
• BloomLearn (AI Visual & Video Learning Platform)
• Bloom Focus (Attention & Cognitive Development)
• Nexia Bridge (Care Team Collaboration)

Visit us at: https://hopebirdgedigital.site/
Support & Feedback: hello@hopebridgedigital.com
```

---

## 3. Google Play Console Policy & Safety Declarations

### A. Target Audience & Content (Families Policy)
- **Target Age Groups:** Check **`5 and under`** and **`6–8`**.
- **Appeal to Children:** Yes.
- **Ads:** Select **`No, my app does not contain ads`**.
- **Apps for Children:** Complies with Google Play Families Policy (no behavioral ads, no unauthorized SDKs).

### B. Data Safety Questionnaire

**Basis (verified in the code and privacy policy):** by default nothing leaves the device. Online scoring is OFF by default and a parent must turn it on in Settings, using either their own Microsoft Azure key or a scoring server. There are no accounts, ads, analytics or purchases.

**Option 1: USE THIS. Online scoring is disabled in the Android build (`src/lib/features.ts`)**
- Does your app collect or share any of the required user data types? **No.**
- Data is not collected because it is processed and stored only on the device.
- Security: "Data is encrypted in transit" is not applicable (no data is transmitted). Users can delete data in Settings, or by uninstalling.

**Rules**
- The privacy policy, this form and the app's behaviour must say the same thing. Mismatches are a common reason for rejection.
- Families Policy: only the child's first name and age band are stored, on the device, so no personal data is sent to us.
- If online scoring is ever enabled on Android, redo this form and declare voice recordings as collected.

### C. App Permissions Declaration
- `android.permission.RECORD_AUDIO`:
  - **Purpose:** Microphone input to listen to the child's pronunciation and score speech sound attempts.
  - **Prominent Disclosure:** App presents an in-app permission primer before requesting mic access: *"Angel Artic listens to your child say practice words. Recordings stay on this device."*

---

## 4. Android App Configuration (`app.json`)

```json
{
  "expo": {
    "name": "Angel Artic",
    "slug": "angel-artic",
    "version": "1.0.0",
    "android": {
      "package": "com.angelartic.app",
      "versionCode": 1,
      "permissions": ["RECORD_AUDIO"],
      "adaptiveIcon": {
        "foregroundImage": "./assets/android-icon-foreground.png",
        "backgroundColor": "#B655D0"
      }
    }
  }
}
```

---

## 5. Building the Android App Bundle (`.aab`) for Google Play

Google Play requires an `.aab` (Android App Bundle).

### Step 1: Install EAS CLI (if not installed)
```bash
npm install -g eas-cli
```

### Step 2: Log in to Expo
```bash
eas login
```

### Step 3: Run Production Build
```bash
cd angel-artic
eas build --platform android --profile production
```
*(EAS automatically signs the bundle and provides the downloadable `.aab` file ready to drag-and-drop into Google Play Console Internal/Closed testing or Production).*

### For Local APK Testing (to test directly on an Android device or emulator):
```bash
eas build --platform android --profile preview
```
*(Generates a direct installable `.apk` file).*
