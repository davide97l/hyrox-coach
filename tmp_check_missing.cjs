const fs = require('fs');
const dv = fs.readFileSync('src/components/WorkoutDetailView.tsx','utf8');
const lm = fs.readFileSync('src/contexts/LanguageContext.tsx','utf8');
const mapMatch = dv.match(/export const descriptionTextMap[\s\S]*?\n\};/);
if(!mapMatch){ console.error('descriptionTextMap not found'); process.exit(1);} 
const map = mapMatch[0];
const vals = [...map.matchAll(/'[^']+':\s*'([^']+)'/g)].map(m=>m[1]);
const uniq = [...new Set(vals)];
const zhMatch = lm.match(/\n\s*zh:\s*\{([\s\S]*?)\},\n\s*\};/);
let zhKeys = [];
if (zhMatch) {
  zhKeys = [...zhMatch[1].matchAll(/'([^']+)':\s*'([^']+)'/g)].map(m=>m[1]);
} else {
  zhKeys = [...lm.matchAll(/'([^']+)':\s*'([^']+)'/g)].map(m=>m[1]);
}
const missing = uniq.filter(k => !zhKeys.includes(k));
if (missing.length === 0) console.log('✓ no missing zh translations for descriptionTextMap');
else console.log(missing.join('\n'));
