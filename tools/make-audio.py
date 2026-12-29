"""Records every word and letter the lessons speak into web/audio/.

Needs: apt install libttspico-utils ffmpeg, and node. Run from the repository root.
"""
import json, os, re, subprocess
from concurrent.futures import ThreadPoolExecutor

LIST = """const fs=require('fs'),vm=require('vm'),c=vm.createContext({});
vm.runInContext(fs.readFileSync('web/curriculum.js','utf8')+';this.out=spoken()',c);console.log(JSON.stringify(c.out))"""
OUT = 'web/audio'
FILTER = ('silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.08,areverse,'
          'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.15,areverse,'
          'loudnorm=I=-16:TP=-1.5,aresample=24000')


def script(text):
    # A lone "A." is read as the letter's name; pico's phoneme tags get several letters wrong.
    if re.fullmatch(r'[A-Z](, [A-Z])+', text):
        text = ' <break time="300ms"/> '.join(c + '.' for c in text.split(', '))
    elif text[-1] not in '.?!':
        text += '.'
    return f'<speed level="78">{text}</speed>'


def record(clip):
    text, name = clip
    wav, mp3 = f'{OUT}/{name}.wav', f'{OUT}/{name}.mp3'
    subprocess.run(['pico2wave', '-l', 'en-GB', '-w', wav, script(text)], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', FILTER, '-ac', '1', '-c:a', 'libmp3lame',
                    '-b:a', '40k', '-map_metadata', '-1', mp3], check=True)
    os.remove(wav)


clips = json.loads(subprocess.check_output(['node', '-e', LIST]))
os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(8) as pool:
    list(pool.map(record, clips))
print(len(clips), 'clips')
