import { GoogleGenAI } from '@google/genai';

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') return null;
  return new GoogleGenAI({ apiKey });
};

const getModel = () => process.env.GEMINI_MODEL || 'gemini-2.5-flash';

export const isGeminiConfigured = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  return Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
};

/**
 * Analyze a protected image using Gemini multimodal API or local heuristic fallback.
 */
export const analyzeProtectedImage = async (buffer, mimeType, imageHash, dimensions) => {
  const ai = getClient();

  if (!ai) {
    return {
      summary: `Perceptual fingerprint (${imageHash}) generated for ${dimensions.width}x${dimensions.height} image. Configure GEMINI_API_KEY in backend/.env for deep AI visual feature inspection.`,
      visualFeatures: [
        `Resolution: ${dimensions.width}x${dimensions.height}px`,
        `64-bit dHash: ${imageHash}`,
        '64-dim color & luminance signature indexed',
      ],
      modificationNotes:
        'Perceptual hashing remains resilient to minor compression, resizing, and slight brightness shifts, though heavy cropping or rotation can reduce similarity scores.',
      provider: 'local-phash',
    };
  }

  try {
    const base64Image = buffer.toString('base64');
    const prompt = `You are KAVACH's digital identity protection analyzer. Analyze this photograph strictly from a digital fingerprinting & integrity perspective (do NOT identify real people or claim external matches).
Provide a concise JSON response with keys:
- "summary": 2-sentence overview of visual composition and fingerprinting resilience.
- "visualFeatures": array of 3-4 short bullet strings describing distinctive visual regions/colors/composition traits that help perceptual matching.
- "modificationNotes": 1-2 sentences explaining what common edits (cropping, filters, re-encoding) could affect similarity scoring, and note that similarity scores alone do not prove unauthorized usage.
Return raw JSON only.`;

    const response = await ai.models.generateContent({
      model: getModel(),
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
    });

    const rawText = (response.text || '').replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(rawText);

    return {
      summary: parsed.summary || 'Visual fingerprint analyzed with Gemini AI.',
      visualFeatures: Array.isArray(parsed.visualFeatures) ? parsed.visualFeatures : [],
      modificationNotes:
        parsed.modificationNotes ||
        'Similarity scores indicate visual resemblance only and should not be treated as legal proof of unauthorized use.',
      provider: 'gemini-api',
    };
  } catch (error) {
    console.error('[Gemini] Image analysis fallback:', error.message);
    return {
      summary: `Perceptual signature (${imageHash}) indexed. Gemini analysis unavailable (${error.message}).`,
      visualFeatures: [`Resolution: ${dimensions.width}x${dimensions.height}px`, `dHash: ${imageHash}`],
      modificationNotes: 'Similarity scores indicate visual resemblance only and do not constitute proof of unauthorized use.',
      provider: 'local-phash-fallback',
    };
  }
};

/**
 * Explain a visual similarity match using Gemini or structured explanation.
 */
export const explainImageMatch = async ({ score, detectionStatus, platform, sourceUrl }) => {
  const ai = getClient();
  if (!ai) {
    return {
      aiExplanation: `Perceptual hash and visual embedding comparison measured ${score}% (${detectionStatus}) against indexed reference on ${platform}. Note: High visual similarity may reflect duplicate copies, re-uploads, or visually similar framing, and does not prove unauthorized use without consent verification.`,
      possibleModifications:
        score >= 85
          ? 'Likely identical file, JPEG re-compression, or minor resolution scaling.'
          : 'Possible cropping, color filter adjustment, aspect ratio change, or partial framing overlap.',
    };
  }

  try {
    const prompt = `Explain a perceptual image comparison result for a user of KAVACH:
- Similarity Score: ${score}% (${detectionStatus})
- Source Platform: ${platform}
- Source Reference: ${sourceUrl || 'Authorized index'}

Return JSON with keys:
- "aiExplanation": 2 clear sentences explaining what this similarity percentage indicates, potential duplicate scenarios, and explicitly stating that similarity scores are not proof of unauthorized use.
- "possibleModifications": 1 sentence listing plausible visual transformations (recompression, cropping, filters) consistent with a ${score}% match.
Return raw JSON only.`;

    const response = await ai.models.generateContent({
      model: getModel(),
      contents: prompt,
    });
    const rawText = (response.text || '').replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(rawText);
    return {
      aiExplanation: parsed.aiExplanation,
      possibleModifications: parsed.possibleModifications,
    };
  } catch {
    return {
      aiExplanation: `Measured ${score}% visual similarity (${detectionStatus}) on ${platform}. Similarity scores are analytical indicators only and do not prove unauthorized usage.`,
      possibleModifications: 'Possible re-encoding, resizing, or light tonal adjustments.',
    };
  }
};

/**
 * KAVACH AI floating assistant chat handler.
 */
export const chatWithKavachAI = async ({ message, history = [], userContext = {} }) => {
  const ai = getClient();

  const systemInstruction = `You are KAVACH AI, the built-in cybersecurity and personal safety assistant for KAVACH ("Your Identity. Your Safety. Your Control.").
Your role is to help the user understand and use KAVACH accurately:
- Digital Image Protection: perceptual hashing (dHash), visual embeddings, uploading images, scanning against authorized indexes/submitted URLs, and interpreting similarity scores responsibly (never claiming similarity scores are legal proof of unauthorized use).
- Consent Management: approving, rejecting, and revoking permissions; clearly explain that revoking consent inside KAVACH updates permission records and can initiate a takedown workflow where supported, but does not automatically delete files from third-party websites.
- Platform Monitoring: explain how supported sources and URL monitoring work, and never pretend to have scanned external social media platforms unless an actual scan was executed.
- Voice SOS & Personal Safety: explain configuring a custom wake phrase, microphone permission, manual SOS, Geolocation API, emergency contacts (up to 5), and honest delivery status; never claim emergency services or SMS/calls were contacted unless explicitly configured and completed.

Current user's live verified account summary (from database):
- User Name: ${userContext.name || 'User'}
- Protected Images: ${userContext.protectedImagesCount ?? 0}
- Image Matches Recorded: ${userContext.matchesCount ?? 0}
- Pending Consent Requests: ${userContext.pendingConsentsCount ?? 0}
- Emergency Contacts Configured: ${userContext.contactsCount ?? 0}
- Demo Mode Active: ${userContext.demoMode ? 'Yes (simulated records clearly labeled)' : 'No'}
- Voice SOS Phrase: "${userContext.voicePhrase || 'KAVACH HELP ME'}"

Keep responses concise, structured, helpful, and strictly truthful.`;

  if (!ai) {
    // Helpful context-aware local assistant response when GEMINI_API_KEY is not configured
    const lower = message.toLowerCase();
    let reply = '';

    if (lower.includes('protect') || lower.includes('photo') || lower.includes('image') || lower.includes('hash')) {
      reply = `In KAVACH, you currently have **${userContext.protectedImagesCount ?? 0} protected image(s)** indexed. When you upload a photo in **Identity Protection** or **Image Scanner**, KAVACH generates a 64-bit perceptual hash (dHash) and a 64-dimensional visual embedding so minor resizing or recompression can still be compared against authorized indexes and submitted URLs.\n\n*Tip: Configure \`GEMINI_API_KEY\` in \`backend/.env\` to enable live Gemini conversational responses.*`;
    } else if (lower.includes('sos') || lower.includes('voice') || lower.includes('emergency') || lower.includes('contact')) {
      reply = `Your Voice SOS phrase is currently set to **"${userContext.voicePhrase || 'KAVACH HELP ME'}"**, and you have **${userContext.contactsCount ?? 0} emergency contact(s)** configured (up to 5 allowed). Open the **Voice SOS** page to grant microphone permission and test manual or voice-triggered alerts—browser speech recognition only runs while the tab is active and listening is enabled.`;
    } else if (lower.includes('consent') || lower.includes('permission') || lower.includes('revoke')) {
      reply = `You currently have **${userContext.pendingConsentsCount ?? 0} pending permission request(s)** in **Consent Manager**. Approving, rejecting, or revoking updates your cryptographic consent ledger immediately. Note that revoking consent does not automatically delete copies on external sites—use the separate takedown request workflow where supported.`;
    } else {
      reply = `Hello ${userContext.name || 'there'}! I'm **KAVACH AI**. Based on your current workspace, you have **${userContext.protectedImagesCount ?? 0} protected images**, **${userContext.pendingConsentsCount ?? 0} pending consent requests**, and **${userContext.contactsCount ?? 0} emergency contacts**.\n\nAsk me about image fingerprinting, consent revocation, Voice SOS setup, or account security. *(Note: \`GEMINI_API_KEY\` is not yet set in \`backend/.env\`, so I am running in built-in guidance mode.)*`;
    }

    return {
      reply,
      provider: 'built-in-guidance',
    };
  }

  try {
    const formattedHistory = history.slice(-8).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
      model: getModel(),
      config: {
        systemInstruction,
      },
      contents: [
        ...formattedHistory,
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ],
    });

    return {
      reply: response.text || 'I could not generate a response right now.',
      provider: 'gemini-api',
    };
  } catch (error) {
    console.error('[Gemini] Chat error:', error.message);
    return {
      reply: `KAVACH AI encountered an API issue (${error.message}). You can still manage all protection, consent, and SOS workflows directly from your dashboard.`,
      provider: 'fallback',
    };
  }
};

/**
 * KAVACH SAFETY AI dedicated personal safety & emergency preparedness assistant.
 * Never claims to guarantee safety or replace emergency services.
 */
export const chatWithKavachSafetyAI = async ({ message, history = [], userContext = {} }) => {
  const ai = getClient();

  const systemInstruction = `You are "KAVACH SAFETY AI", a calm, practical personal safety and emergency preparedness assistant inside KAVACH.
Important rules:
1. Give concise, actionable personal safety guidance (especially for travelling, unsafe situations, emergency readiness, Voice SOS setup, live location sharing, emergency contacts, and finding nearby police stations).
2. NEVER claim you can guarantee personal safety or replace official emergency services (like 112 in India or local police/medical responders).
3. Remind users in immediate danger to use the red EMERGENCY SOS button or dial 112 / local emergency services immediately—do not delay SOS.
4. Current user setup:
- Name: ${userContext.name || 'User'}
- Configured Voice Phrase: "${userContext.voicePhrase || 'KAVACH HELP ME'}"
- Emergency Contacts: ${userContext.contactsCount ?? 0}/5
- SMS Alerts Authorized: ${userContext.smsAuthorized ? 'Yes' : 'Not yet authorized'}
- Preferred Police Station: ${userContext.preferredPolice || 'Not set'}

Keep answers structured, empathetic, and brief.`;

  if (!ai) {
    const lower = message.toLowerCase();
    let reply = '';

    if (lower.includes('travel') || lower.includes('unsafe')) {
      reply = `**Immediate Safety Steps While Travelling:**
1. Move toward a well-lit, populated public area (open shop, transit desk, or security checkpoint).
2. If you feel in immediate danger, tap the **EMERGENCY SOS** button above or dial **112** immediately—do not wait for chat guidance.
3. Turn on **Live Location Sharing** so your ${userContext.contactsCount ?? 0} trusted contact(s) receive your Google Maps link.
4. Use **Nearby Police Stations** to get turn-by-turn directions to the closest station.

*Disclaimer: KAVACH SAFETY AI provides guidance only and cannot guarantee personal safety or replace emergency services.*`;
    } else if (lower.includes('sos') || lower.includes('activate')) {
      reply = `**How to Activate Emergency SOS in KAVACH:**
- **Manual SOS:** Tap the large red **SOS** button on the Voice SOS page or mobile bottom bar.
- **Voice SOS:** Enable listening and say your configured phrase (**"${userContext.voicePhrase || 'KAVACH HELP ME'}"**). A 5-second countdown lets you cancel accidental triggers before alerts dispatch.
- **Direct Call:** Once activated, tap **CALL NOW** for your primary contact or confirm **112** for India national emergency response.

*Note: Browser voice recognition works only while the tab is active and listening is enabled.*`;
    } else if (lower.includes('location') || lower.includes('share')) {
      reply = `**Sharing Your Live Location:**
1. Open **Live Location** (or trigger SOS).
2. Select which trusted contacts can view updates and choose a sharing duration (e.g., 15, 30, or 60 minutes).
3. Tap **Share Live Location** and approve the browser GPS prompt. Sharing stops automatically when you click Stop, when the timer expires, or when SOS is cancelled.`;
    } else if (lower.includes('police')) {
      reply = `**Finding Nearby Police Stations:**
Open the **Nearby Police Stations** page from the sidebar or mobile navigation. Grant location permission (or enter a city/area manually if GPS is denied) to view real stations, distances, Google Maps navigation links, and available phone numbers. You can also save a **Preferred Police Station** for quick access.`;
    } else if (lower.includes('contact')) {
      reply = `**Configuring Trusted Contacts:**
You currently have **${userContext.contactsCount ?? 0} / 5** emergency contacts configured. Go to **Emergency Contacts** to add phone numbers and emails, mark a **Primary** contact for one-tap **CALL NOW**, and authorize SMS alerts in Voice SOS / Settings.`;
    } else {
      reply = `I am **KAVACH SAFETY AI**. If you are in immediate danger, press the **EMERGENCY SOS** button right away or call **112**.\n\nI can help with:\n• Travelling safely & de-escalation steps\n• Configuring Voice SOS (${userContext.voicePhrase || 'KAVACH HELP ME'}) and 5-second accidental trigger prevention\n• Sharing live GPS location & finding nearby police stations\n\n*(Built-in safety guidance active; add \`GEMINI_API_KEY\` in \`backend/.env\` for live Gemini conversational AI.)*`;
    }

    return { reply, provider: 'built-in-safety-guidance' };
  }

  try {
    const formattedHistory = history.slice(-8).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const response = await ai.models.generateContent({
      model: getModel(),
      config: { systemInstruction },
      contents: [...formattedHistory, { role: 'user', parts: [{ text: message }] }],
    });

    return {
      reply: response.text || 'Please use the Emergency SOS button if you need immediate help.',
      provider: 'gemini-api',
    };
  } catch (error) {
    return {
      reply: `Safety AI service temporarily unavailable (${error.message}). If you are unsafe, tap the **EMERGENCY SOS** button or call **112** immediately.`,
      provider: 'fallback',
    };
  }
};
