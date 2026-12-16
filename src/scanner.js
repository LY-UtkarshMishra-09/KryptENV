const vscode = require('vscode');
const PATTERNS = require('./patterns');
const IGNORED = ['.env', 'node_modules', '.git', 'package-lock.json'];
const GEN_SECRET_REGEX = /(?:api[_-]?key|secret|token|auth|password|passwd|pwd|credential|private[_-]?key)\s*[:=]\s*["'`]([A-Za-z0-9+/=_\-.]{16,})["'`]/gi;
const PLACEHOLDER_REGEX = /^(https?:\/\/|your[_-]|example|placeholder|changeme|dummy|test)/i;
const ENTROPY_THRESHOLD = 3.8;
function Entropy(str){
    const freq = {};
    for(const ch of str)
        freq[ch] = (freq[ch] || 0) + 1;
    let entropy = 0;
    for(const count of Object.values(freq)){
        const p = count / str.length;
        entropy -= p*Math.log2(p);
    }
    return entropy;
}
function scanDocument(doc)
{
    if(IGNORED.some(item => doc.fileName.includes(item)))
        return[];
    const text = doc.getText();
    const diagnostics = [];
    const matchedSpans = [];
    for (const rule of PATTERNS) {
        rule.regex.lastIndex = 0;
        let match;
        while ((match = rule.regex.exec(text)) !== null)
        {
            const start = match.index;
            const end = start + match[0].length;
            if(doc.lineAt(doc.positionAt(match.index).line).text.toLowerCase().includes('kryptenv-ignore'))
                continue;
            if(matchedSpans.some(s => start < s.end && end > s.start))
                continue;
            matchedSpans.push({start, end});
            const range = new vscode.Range(
                doc.positionAt(match.index),
                doc.positionAt(match.index + match[0].length)
            );
            const diag = new vscode.Diagnostic(
                range,
                `Hardcoded ${rule.name} detected.`,
                vscode.DiagnosticSeverity.Error
            );
            diag.source = "KryptENV";
            diag.code = rule.envKey;
            diagnostics.push(diag);
        }
    }
    GEN_SECRET_REGEX.lastIndex = 0;
    let match;
    while((match = GEN_SECRET_REGEX.exec(text)) !== null) {
        const val = match[1];
        const valStart = match.index + match[0].length - 1 - val.length;
        const valEnd = valStart + val.length;
        if (doc.lineAt(doc.positionAt(valStart).line).text.toLowerCase().includes('kryptenv-ignore'))
            continue;
        if (matchedSpans.some(s => valStart < s.end && valEnd > s.start))
            continue;
        if (PLACEHOLDER_REGEX.test(val) || Entropy(val) < ENTROPY_THRESHOLD)
            continue;
        
        matchedSpans.push({ start: valStart, end: valEnd });
        const range = new vscode.Range(doc.positionAt(valStart), doc.positionAt(valEnd));
        const diag = new vscode.Diagnostic(range, 'High-entropy hardcoded secret detected.', vscode.DiagnosticSeverity.Warning);
        diag.source = 'KryptENV';
        diag.code = 'SECRET_KEY';
        diagnostics.push(diag);
    }
    return diagnostics;
}
module.exports = {scanDocument};