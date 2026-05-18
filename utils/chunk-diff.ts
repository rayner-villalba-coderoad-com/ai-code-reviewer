export function chunkDiff(diffText: string, maxCharsPerChunk = 12000): string[] {
    const fileDiffs = diffText.split(/(?=^diff --git )/m).filter(Boolean);

    const chunks: string[] = [];
    let current = "";

    for (const fileDiff of fileDiffs) {
        if (current.length + fileDiff.length > maxCharsPerChunk && current.length > 0) {
            chunks.push(current);
            current = fileDiff;
        } else {
            current += fileDiff;
        }
    }
    if (current) chunks.push(current);

    return chunks.length > 0 ? chunks : [diffText];
}
