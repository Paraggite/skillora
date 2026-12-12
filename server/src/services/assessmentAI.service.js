import { ASSESSMENT_CATEGORIES } from '../models/Assessment.js';

const TARGET_QUESTION_COUNT = 20;
const MIN_VALID_QUESTIONS = 16;

const CATEGORY_LOOKUP = new Map(
  ASSESSMENT_CATEGORIES.map((c) => [c.toLowerCase(), c])
);

function normalizeCategory(raw) {
  if (!raw) return null;
  const cleaned = String(raw).trim().toLowerCase();

  if (CATEGORY_LOOKUP.has(cleaned)) {
    return CATEGORY_LOOKUP.get(cleaned);
  }

  for (const [key, canonical] of CATEGORY_LOOKUP.entries()) {
    if (cleaned.includes(key) || key.includes(cleaned)) {
      return canonical;
    }
  }

  return null;
}

function normalizeDifficulty(raw) {
  const cleaned = String(raw || '').trim().toLowerCase();

  if (['easy', 'medium', 'hard'].includes(cleaned)) return cleaned;
  if (cleaned === 'moderate') return 'medium';
  if (cleaned === 'challenging' || cleaned === 'difficult') return 'hard';

  return 'medium';
}

function parseJsonPayload(text) {
  const trimmed = String(text || '').trim();

  if (!trimmed) {
    throw new Error('Empty response from Groq');
  }

  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    const startObj = stripped.indexOf('{');
    const endObj = stripped.lastIndexOf('}');

    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(stripped.slice(startObj, endObj + 1));
    }

    const startArr = stripped.indexOf('[');
    const endArr = stripped.lastIndexOf(']');

    if (startArr !== -1 && endArr > startArr) {
      return JSON.parse(stripped.slice(startArr, endArr + 1));
    }

    throw new Error('Malformed JSON returned by Groq');
  }
}

export function validateGeneratedQuestions(payload) {
  const list = Array.isArray(payload) ? payload : payload?.questions;

  if (!Array.isArray(list)) {
    throw new Error('Groq response did not include a questions array');
  }

  const seenQuestions = new Set();
  const valid = [];

  for (const item of list) {
    if (!item || typeof item !== 'object') continue;

    const category = normalizeCategory(item.category);
    const question = String(item.question || '').trim();
    const rawOptions = Array.isArray(item.options) ? item.options : [];
    const options = rawOptions
      .map((o) => String(o ?? '').trim())
      .filter(Boolean);

    const uniqueOptions = new Set(options.map((o) => o.toLowerCase()));
    const correctAnswer = Number(item.correctAnswer);
    const difficulty = normalizeDifficulty(item.difficulty);
    const explanation = String(item.explanation || '').trim();

    if (!category || question.length < 15) continue;
    if (options.length !== 4 || uniqueOptions.size !== 4) continue;
    if (
      !Number.isInteger(correctAnswer) ||
      correctAnswer < 0 ||
      correctAnswer > 3
    ) continue;

    const qKey = question.toLowerCase();

    if (seenQuestions.has(qKey)) continue;
    seenQuestions.add(qKey);

    valid.push({
      category,
      question,
      options,
      correctAnswer,
      difficulty,
      explanation,
    });
  }

  return valid.slice(0, TARGET_QUESTION_COUNT);
}

function buildPrompt({ employeeProfile, avoidQuestions = [], attemptSeed }) {
  const designation = employeeProfile?.designation || 'Professional';
  const department = employeeProfile?.department || 'General Operations';

  const experience = Number.isFinite(Number(employeeProfile?.experience))
    ? `${employeeProfile.experience} years`
    : 'unspecified experience';

  const skills = employeeProfile?.skills?.length
    ? employeeProfile.skills.join(', ')
    : 'general workplace skills';

  const avoidBlock = avoidQuestions.length
    ? `\nDo NOT repeat or closely paraphrase any of these recent scenarios:\n- ${avoidQuestions.slice(0, 12).join('\n- ')}\n`
    : '';

  return `You are designing a workplace capability assessment for Skillora.

Generate exactly ${TARGET_QUESTION_COUNT} original, realistic workplace scenario multiple-choice questions tailored to this employee profile:

- Designation: ${designation}
- Department: ${department}
- Experience: ${experience}
- Skills: ${skills}
- Unique session seed: ${attemptSeed}

Requirements:

1. Evaluate ALL 8 core professional capabilities with balanced coverage (2 to 3 questions per category, totaling ${TARGET_QUESTION_COUNT}):
   ${ASSESSMENT_CATEGORIES.join(', ')}

2. Every question must describe a practical, realistic workplace situation relevant to the employee's role/domain when natural.

3. Vary difficulty levels across "easy", "medium", and "hard".

4. Each question must have:
   - "category": strictly one of the 8 capability names listed above
   - "difficulty": "easy", "medium", or "hard"
   - "question": clear scenario prompt (1-3 sentences)
   - "options": array of exactly 4 distinct, plausible action choices
   - "correctAnswer": integer 0, 1, 2, or 3 indicating the single best option
   - "explanation": 1 concise sentence explaining why that option is strongest

5. Avoid repetitive templates or duplicate scenarios.
${avoidBlock}

Return strictly valid JSON in this exact shape:

{
  "questions": [
    {
      "category": "Communication",
      "difficulty": "medium",
      "question": "...",
      "options": ["...", "...", "...", "..."],
      "correctAnswer": 1,
      "explanation": "..."
    }
  ]
}`;
}

async function callGroq({ apiKey, model, prompt }) {
  const url = 'https://api.groq.com/openai/v1/chat/completions';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        // Updated Groq model
        model: model || 'openai/gpt-oss-120b',

        temperature: 0.9,
        response_format: { type: 'json_object' },

        messages: [
          {
            role: 'system',
            content:
              'You are a workplace capability assessment designer. Always respond with strictly valid JSON matching the requested schema.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      const msg =
        body?.error?.message || `Groq API error (${response.status})`;

      const err = new Error(msg);
      err.status = response.status;
      throw err;
    }

    const text = body?.choices?.[0]?.message?.content;

    if (!text) {
      const err = new Error('Groq returned an empty completion response');
      err.status = 502;
      throw err;
    }

    return text;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateAIAssessment({
  employeeProfile,
  avoidQuestions = [],
}) {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();

  if (!apiKey) {
    const err = new Error(
      'Groq API key is not configured. Add GROQ_API_KEY to server/.env and restart the server.'
    );

    err.status = 503;
    throw err;
  }

  // Updated model configuration
  const candidateModels = [
    ...new Set(
      [
        process.env.GROQ_MODEL?.trim(),
        'openai/gpt-oss-120b',
      ].filter(Boolean)
    ),
  ];

  const attemptSeed = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  const prompt = buildPrompt({
    employeeProfile,
    avoidQuestions,
    attemptSeed,
  });

  let lastError = null;

  for (const model of candidateModels) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const rawText = await callGroq({
          apiKey,
          model: model || process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
          prompt:
            attempt === 1
              ? prompt
              : `${prompt}\n\nIMPORTANT: Ensure there are ${TARGET_QUESTION_COUNT} valid questions, each with exactly 4 distinct options and a valid category.`,
        });

        const parsed = parseJsonPayload(rawText);
        const questions = validateGeneratedQuestions(parsed);

        if (questions.length < MIN_VALID_QUESTIONS) {
          const err = new Error(
            `Groq returned only ${questions.length} valid questions (expected ${TARGET_QUESTION_COUNT}).`
          );

          err.status = 502;
          throw err;
        }

        const covered = new Set(questions.map((q) => q.category));

        if (covered.size < 6 && attempt === 1) {
          const err = new Error(
            'Generated questions did not cover enough capability areas.'
          );

          err.status = 502;
          throw err;
        }

        return {
          questions,
          modelUsed: model,
        };
      } catch (err) {
        lastError = err;

        if (err.status === 401 || err.status === 403) {
          const authErr = new Error(
            'Groq API authentication failed. Check GROQ_API_KEY in server/.env.'
          );

          authErr.status = 502;
          throw authErr;
        }

        if (err.status === 429) {
          const rateErr = new Error(
            'Groq API rate limit reached. Please wait a moment and try again.'
          );

          rateErr.status = 429;
          throw rateErr;
        }

        if (err.status === 404) {
          break;
        }
      }
    }
  }

  const finalErr = new Error(
    lastError?.message ||
    'Unable to generate AI assessment questions via Groq.'
  );

  finalErr.status =
    lastError?.status && lastError.status >= 400
      ? lastError.status
      : 502;

  throw finalErr;
}