// The answer as a person reads it: no link addresses, and no [1] source list at the end.
export const plain = s => s.replace(/^\s*\[\d+\]\s.*$/gm, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ').replace(/[*_`#>|]/g, ' ');
// GenRank.com lists the names an answer recommends; the text catches spellings that list leaves out.
export const names = (r, re) => r.entities.some(e => e.role === 'answer' && re.test(e.name)) || re.test(plain(r.response_text ?? ''));
