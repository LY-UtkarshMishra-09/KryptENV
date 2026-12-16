const vscode = require('vscode');
const PATTERNS = require('./patterns');
const IGNORED = ['.env', 'node_modules', '.git', 'package-lock.json'];
function scanDocument(doc)
{
    if(IGNORED.some(item => doc.fileName.includes(item)))
        return[];
    const text = doc.getText();
    const diagnostics = [];
    for (const rule of PATTERNS){
        rule.regex.lastIndex = 0;
        let match;
        while ((match = rule.regex.exec(text)) !== null)
        {
            if(doc.lineAt(doc.positionAt(match.index).line).text.toLowerCase().includes('kryptenv-ignore'))
                continue;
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
    return diagnostics;
}
module.exports = {scanDocument};