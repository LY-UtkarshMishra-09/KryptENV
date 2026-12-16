module.exports = [
  { name: 'Anthropic API', envKey: 'ANTHROPIC_API', regex: /sk-ant-api03-[A-Za-z0-9\-_]{80,}/g },
  { name: 'Stripe Secret Key', envKey: 'STRIPE_SECRET_KEY', regex: /sk_(?:live|test)_[0-9a-zA-Z]{24,}/g },
  { name: 'OpenAI API', envKey: 'OPENAI_API', regex: /sk-(?!ant-)(?:proj-)?[A-Za-z0-9\-_]{20,}/g },
  { name: 'Groq API', envKey: 'GROQ_API', regex: /gsk_[A-Za-z0-9]{48,}/g },
  { name: 'Google / Gemini API', envKey: 'GOOGLE_API', regex: /AIza[0-9A-Za-z\-_]{35}/g },
  { name: 'AWS Access Key', envKey: 'AWS_ACCESS_ID', regex: /AKIA[0-9A-Z]{16}/g },
  { name: 'GitHub Token', envKey: 'GITHUB_TOKEN', regex: /(?:gh[pousr]_[A-Za-z0-9_]{36,}|github_pat_[A-Za-z0-9_]{82})/g },
  { name: 'Slack Token', envKey: 'SLACK_TOKEN', regex: /xox[baprs]-[0-9a-zA-Z-]{10,}/g },
  { name: 'JWT / Supabase Key', envKey: 'JWT_KEY', regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  { name: 'Database URI', envKey: 'DATABASE_URL', regex: /(?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis):\/\/[^:\s"']+:[^@\s"']+@[^\s"']+/g },
  { name: 'Private Key', envKey: 'PRIVATE_KEY', regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g }
];