module.exports = [
    {name: 'OPENAI Key', envKey: 'API_KEY', regex: /\b(sk-[a-zA-Z0-9]{20,})\b/g},
    {name: 'GitHub Token', envKey: 'GH_TOK', regex: /\b(ghp_[a-zA-Z0-9]{36})\b/g},
    {name: 'AWS Access Key', envKey: 'AWS_KEY', regex: /\b(AKIA[0-9A-Z]{16})\b/g},
    {name: 'Database URI', envKey: 'DB_URI', regex: /(mongodb\+srv|postgres):\/\/[^\s'"]+/g},
]