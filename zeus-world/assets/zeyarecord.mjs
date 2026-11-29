// Records Zeya's tour (ZW-072) from the script in review/zeyatour.js: node zeyarecord.mjs
// One file a line, in review/public/zeya/tour/. A line that already has its file is skipped, so to retake a line delete its file and
// run this again. PAID: every line recorded spends ElevenLabs credits (about half a credit a character); the cost is printed.
// Then writes review/zeyatimes.js, the length of every recording, which the tour uses when a browser will not play a file.
// Voice "Zeya - option a" (the one approved on record), model eleven_v3. The request goes through the session's own connection to
// ElevenLabs; outside such a session set XI_API_KEY.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { CLIPS } from './review/zeyatour.js';
const VOICE = 's7ugItAmclb7mUrC0kmu', dir = 'review/public/zeya/tour'; mkdirSync(dir, { recursive: true }); let spent = 0, made = 0;
const only = process.argv[2];   // node zeyarecord.mjs village   records that place only
for (const c of CLIPS) { const f = `${dir}/${c.file}.mp3`; if ((existsSync(f) && statSync(f).size > 2000) || (only && !c.file.startsWith(only + '-'))) continue;
  const head = execFileSync('curl', ['-s', '-D', '-', '-o', f, '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, '-H', `xi-api-key: ${process.env.XI_API_KEY || 'dummy'}`, '-H', 'Content-Type: application/json', '-d', JSON.stringify({ text: c.text, model_id: 'eleven_v3', voice_settings: { stability: 0.5 } })], { encoding: 'utf8' });
  const cost = Number((head.match(/character-cost: (\d+)/i) || [])[1] || 0), good = /\n(HTTP\/[\d.]+ 200)/.test('\n' + head.split(/\r?\n\r?\n/).filter(Boolean).pop()) && statSync(f).size > 2000; spent += cost; made++;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${c.file}  ${c.text.length} characters, ${cost} credits`); if (!good) { console.log(execFileSync('head', ['-c', '300', f], { encoding: 'utf8' })); execFileSync('rm', ['-f', f]); } }
const times = {}; for (const c of CLIPS) { const f = `${dir}/${c.file}.mp3`; if (existsSync(f)) times[c.file] = Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' })) * 10) / 10; }
writeFileSync('review/zeyatimes.js', `// The length in seconds of each of Zeya's recordings. Written by assets/zeyarecord.mjs; do not edit by hand.\nexport const TIMES = ${JSON.stringify(times)};\n`);
const all = Object.values(times).reduce((a, b) => a + b, 0); console.log(`${made} recorded now, ${spent} credits. ${Object.keys(times).length} of ${CLIPS.length} lines on disk, ${Math.round(all / 6) / 10} minutes of speech.`);
