"use strict";

const SECRET_PATTERNS = [
  {
    name: "Anthropic API Key",
    defaultKey: "ANTHROPIC_API",
    source: "\\bsk-ant-api03-[A-Za-z0-9_-]{20,}",
  },
  {
    name: "OpenRouter API Key",
    defaultKey: "OPENROUTER_API",
    source: "\\bsk-or-v1-[A-Za-z0-9]{20,}",
  },
  {
    name: "OpenAI API Key",
    defaultKey: "OPENAI_API",
    source: "\\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}",
  },
  {
    name: "Stripe Secret Key",
    defaultKey: "STRIPE_SECRET_KEY",
    source: "\\bsk_(?:live|test)_[A-Za-z0-9]{20,}",
  },
  {
    name: "Groq API Key",
    defaultKey: "GROQ_API",
    source: "\\bgsk_[A-Za-z0-9]{20,}",
  },
  {
    name: "Google / Gemini API Key",
    defaultKey: "GOOGLE_API",
    source: "\\bAIza[0-9A-Za-z_-]{35}\\b",
  },
  {
    name: "Supabase Secret Key",
    defaultKey: "SUPABASE_SECRET_KEY",
    source: "\\bsb_secret_[A-Za-z0-9_-]{20,}",
  },
  {
    name: "Hugging Face Token",
    defaultKey: "HUGGINGFACE_TOKEN",
    source: "\\bhf_[A-Za-z0-9]{20,}",
  },
  {
    name: "Resend API Key",
    defaultKey: "RESEND_API",
    source: "\\bre_[A-Za-z0-9_]{20,}",
  },
  {
    name: "Perplexity API Key",
    defaultKey: "PERPLEXITY_API",
    source: "\\bpplx-[A-Za-z0-9]{20,}",
  },
  {
    name: "Fireworks AI API Key",
    defaultKey: "FIREWORKS_API",
    source: "\\bfw_[A-Za-z0-9]{20,}",
  },
  {
    name: "LangSmith API Key",
    defaultKey: "LANGSMITH_API",
    source: "\\blsv2_[A-Za-z0-9_]{20,}",
  },
  {
    name: "AWS Access Key ID",
    defaultKey: "AWS_ACCESS_ID",
    source: "\\bAKIA[0-9A-Z]{16}\\b",
  },
  {
    name: "GitHub Token",
    defaultKey: "GITHUB_TOKEN",
    source: "\\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{22,})",
  },
  {
    name: "Slack Token",
    defaultKey: "SLACK_TOKEN",
    source: "\\bxox[baprs]-[0-9A-Za-z-]{10,}",
  },
  {
    name: "JWT / Legacy Token",
    defaultKey: "JWT_KEY",
    source: "\\beyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}",
  },
  {
    name: "Database URI",
    defaultKey: "DATABASE_URL",
    source: "\\b(?:mongodb(?:\\+srv)?|postgres(?:ql)?|mysql|redis):\\/\\/[^\\s\"'`/:@]+:[^\\s\"'`/@]+@[^\\s\"'`]+",  },
  {
    name: "Private Key Block",
    defaultKey: "PRIVATE_KEY",
    source: "-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----",
  },
];

const ENTROPY_ASSIGNMENT_SOURCE =
  "\\b([A-Za-z0-9_]*(?:api_key|apikey|secret|token|auth|password|credential|private_key)[A-Za-z0-9_]*)\\s*[:=]\\s*([\"'`])([^\"'`\\r\\n]{16,})\\2";

const PLACEHOLDER_TOKENS = [
  "http://",
  "https://",
  "your_",
  "example",
  "placeholder",
  "changeme",
  "dummy",
  "test",
];

module.exports = {
  SECRET_PATTERNS,
  ENTROPY_ASSIGNMENT_SOURCE,
  PLACEHOLDER_TOKENS,
};