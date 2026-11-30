#!/usr/bin/env python3
"""
generate_voices.py — Bước 9.1: kho giọng tiếng Nhật, mỗi nhân vật một CHẤT GIỌNG RIÊNG
-------------------------------------------------------------------------------------
Nguồn giọng gốc (ưu tiên → dự phòng):
  1. kokoro-onnx (miễn phí, offline): jf_alpha · jf_gongitsune · jf_nezumi · jf_tebukuro · jm_kumo
       pip install kokoro-onnx "misaki[ja]" soundfile
       Model (~350MB) tự tải về ~/.cache/tensura_kokoro/ ở lần chạy đầu (hoặc đặt KOKORO_DIR=<thư mục>).
  2. edge-tts (cần mạng): ja-JP-NanamiNeural (nữ) · ja-JP-KeitaNeural (nam)       pip install edge-tts
  Không có kokoro → các nhân vật dùng kokoro tự chuyển sang edge-tts cùng giới.

Hậu kỳ ffmpeg (riêng từng nhân vật) — "formant shift" kiểu thanh quản:
  asetrate=SR·k → aresample=SR → atempo=1/k   (giữ nguyên tốc độ nói, đổi âm sắc/độ "to" của thanh quản)
  rubberband=pitch=P/k:formant=preserved      (đặt cao độ đích P riêng, không kéo formant theo)
  + EQ (bass/treble/highpass/lowpass) + không gian (aecho) → cắt lặng đầu/cuối → chuẩn hoá -15 LUFS → fade-in 8ms

    python3 tools/generate_voices.py              # tạo file còn thiếu
    python3 tools/generate_voices.py --force      # tạo lại toàn bộ (ghi đè)
    python3 tools/generate_voices.py --only rimuru,milim --force
    python3 tools/generate_voices.py --engine edge   # ép dùng edge-tts

Kết quả: assets/audio/voices/<id>/<key>.mp3 + assets/audio/voices_manifest.json
Sau khi chạy: node tools/build_bundles.js
Muốn thay bằng file gốc: chép đè assets/audio/voices/<id>/<key>.(mp3|wav|ogg) rồi chạy build_bundles.js.
"""
import argparse
import asyncio
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT_DIR = os.path.join(ROOT, 'assets', 'audio', 'voices')
MANIFEST = os.path.join(ROOT, 'assets', 'audio', 'voices_manifest.json')
KOKORO_DIR = os.environ.get('KOKORO_DIR') or os.path.join(os.path.expanduser('~'), '.cache', 'tensura_kokoro')
KOKORO_FILES = {
    'kokoro-v1.0.onnx': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx',
    'voices-v1.0.bin': 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin',
}
EDGE_F, EDGE_M = 'ja-JP-NanamiNeural', 'ja-JP-KeitaNeural'

# Không gian dùng chung
ECHO_SYSTEM = 'aecho=0.8:0.7:28|52:0.25|0.15'          # Đại Hiền Giả: vang hệ thống AI trong đầu
ECHO_GIANT = 'aecho=0.8:0.6:35:0.2'                    # Rồng / Orc King
ECHO_DARK = 'aecho=0.8:0.55:60|110:0.16|0.08'          # reverb mỏng, tối, ma mị

# id: { src: (engine, voice), speed, k (hệ số formant), pitch (cao độ đích so với giọng gốc), fx: [filter ffmpeg],
#       lines: { key: (chữ hiển thị, cách đọc kana — Kokoro đọc sai vài chữ Hán như 告 nên luôn đưa kana) } }
# Giọng gốc đo được (F0 trung vị): jf_tebukuro 381Hz · jf_alpha 281 · jf_gongitsune 276 · Nanami 258 · jf_nezumi 235
#                                  Keita 134 · jm_kumo 97  → chọn gốc + pitch để 15 giọng cách nhau rõ.
CAST = {
    'great_sage': {'src': ('kokoro', 'jf_alpha'), 'speed': 0.98, 'k': 1.0, 'pitch': 0.95,
                   # giọng hệ thống AI: lọc mỏng + tiếng kim loại (flanger nhẹ) + vang trong đầu Rimuru
                   'fx': ['highpass=f=250', 'flanger=delay=1.5:depth=1.2:regen=20:width=55:speed=0.35', ECHO_SYSTEM, 'treble=g=1.5'],
                   'lines': {'notice_skill': ('告。スキルを獲得しました。', 'こく。スキルを、かくとくしました。'),
                             'notice_evolve': ('告。進化を開始します。', 'こく。しんかを、かいしします。'),
                             'notice_magic_sense': ('告。魔力感知を発動します。', 'こく。まりょくかんちを、はつどうします。'),
                             'notice_craft': ('告。回復薬の生成に成功しました。', 'こく。かいふくやくの、せいせいに、せいこうしました。'),
                             'notice_analysis': ('告。解析が完了しました。', 'こく。かいせきが、かんりょうしました。')}},
    'rimuru': {'src': ('edge', EDGE_F), 'speed': 1.05, 'k': 1.06, 'pitch': 1.15, 'fx': ['highpass=f=110', 'treble=g=1.5'], 'tight': True,
               'lines': {'atk_1': ('はあっ！', 'はあっ！'), 'atk_2': ('くらえっ！', 'くらえっ！'), 'skill_1': ('水刃！', 'すいじん！'),
                         'ult': ('暴食之王、ベルゼビュート！', 'ぼうしょくのおう、ベルゼビュート！'),
                         'ult_megiddo': ('神之怒、メギド！', 'しんのいかり、メギド！'), 'hurt': ('うっ…！', 'うっ！')}},
    'milim': {'src': ('kokoro', 'jf_tebukuro'), 'speed': 1.08, 'k': 1.18, 'pitch': 1.18, 'fx': ['treble=g=3'],
              'lines': {'atk_1': ('うりゃっ！', 'うりゃっ！'), 'atk_2': ('とりゃー！', 'とりゃー！'), 'skill_1': ('いっくぞー！', 'いっくぞー！'),
                        'ult': ('竜星拡散爆、ドラゴ・ノヴァ！', 'りゅうせいかくさんばく、ドラゴ、ノヴァ！'), 'hurt': ('いたっ！', 'いたっ！')}},
    'shuna': {'src': ('kokoro', 'jf_gongitsune'), 'speed': 0.98, 'k': 1.08, 'pitch': 1.2, 'fx': ['lowpass=f=6500'],
              'lines': {'atk_1': ('えいっ！', 'えいっ！'), 'atk_2': ('やあっ！', 'やあっ！'), 'skill_1': ('清めます！', 'きよめます！'),
                        'ult': ('浄化の光よ！', 'じょうかの、ひかりよ！'), 'hurt': ('きゃっ！', 'きゃっ！')}},
    'shion': {'src': ('kokoro', 'jf_alpha'), 'speed': 1.0, 'k': 0.93, 'pitch': 0.88, 'fx': ['bass=g=2', 'acompressor=threshold=0.2:ratio=3:attack=5:release=80'],
              'lines': {'atk_1': ('せやっ！', 'せやっ！'), 'atk_2': ('はあっ！', 'はあっ！'), 'skill_1': ('斬り伏せます！', 'きりふせます！'),
                        'ult': ('断空斬！', 'だんくうざん！'), 'hurt': ('くっ！', 'くっ！')}},
    'shizue': {'src': ('kokoro', 'jf_nezumi'), 'speed': 0.96, 'k': 0.97, 'pitch': 0.97, 'fx': ['acompressor=threshold=0.25:ratio=2.5:attack=5:release=90', 'lowpass=f=8000'],
               'lines': {'atk_1': ('はあっ！', 'はあっ！'), 'atk_2': ('えいっ！', 'えいっ！'), 'skill_1': ('焼き尽くせ！', 'やきつくせ！'),
                         'ult': ('イフリート！', 'イフリート！'), 'hurt': ('あっ…！', 'あっ！')}},
    'veldora': {'src': ('kokoro', 'jm_kumo'), 'speed': 0.95, 'k': 0.82, 'pitch': 0.8, 'fx': ['bass=g=5', ECHO_GIANT],
                'lines': {'atk_1': ('クアハハハ！', 'クアハハハ！'), 'atk_2': ('ふんっ！', 'ふんっ！'), 'skill_1': ('暴風よ！', 'ぼうふうよ！'),
                          'ult': ('黒稲妻！', 'くろいなずま！'), 'hurt': ('ぐぬぬ！', 'ぐぬぬ！')}},
    'geld': {'src': ('kokoro', 'jm_kumo'), 'speed': 0.92, 'k': 0.78, 'pitch': 0.64, 'fx': ['bass=g=5', ECHO_GIANT],
             'lines': {'atk_1': ('ぬうんっ！', 'ぬうんっ！'), 'atk_2': ('喰らう！', 'くらう！'), 'skill_1': ('守り抜く！', 'まもりぬく！'),
                       'ult': ('混沌喰！', 'カオス、イーター！'), 'hurt': ('ぐおっ！', 'ぐおっ！')}},
    'hakurou': {'src': ('kokoro', 'jm_kumo'), 'speed': 0.9, 'k': 0.84, 'pitch': 0.98, 'fx': ['highpass=f=180', 'treble=g=1'],
                'lines': {'atk_1': ('ふむっ！', 'ふむっ！'), 'atk_2': ('甘い！', 'あまい！'), 'skill_1': ('朧流、陽炎！', 'おぼろりゅう、かげろう！'),
                          'ult': ('天地一閃！', 'てんち、いっせん！'), 'hurt': ('ぬうっ！', 'ぬうっ！')}},
    'diablo': {'src': ('kokoro', 'jm_kumo'), 'speed': 0.94, 'k': 0.9, 'pitch': 1.32, 'fx': ['lowpass=f=7000', ECHO_DARK],
               'lines': {'atk_1': ('クフフフ…', 'クフフフ'), 'atk_2': ('失礼。', 'しつれい。'), 'skill_1': ('消えなさい。', 'きえなさい。'),
                         'ult': ('終末の刻です。', 'しゅうまつの、ときです。'), 'hurt': ('おや…', 'おや。')}},
    'souei': {'src': ('edge', EDGE_M), 'speed': 0.95, 'k': 0.94, 'pitch': 0.76, 'fx': ['lowpass=f=7500', ECHO_DARK],
              'lines': {'atk_1': ('ふっ。', 'ふっ。'), 'atk_2': ('遅い。', 'おそい。'), 'skill_1': ('影移動。', 'かげいどう。'),
                        'ult': ('操糸妖縛陣！', 'そうし、ようばくじん！'), 'hurt': ('ちっ…', 'ちっ。')}},
    'benimaru': {'src': ('edge', EDGE_M), 'speed': 1.0, 'k': 0.96, 'pitch': 0.95, 'fx': ['treble=g=1'],
                 'lines': {'atk_1': ('はっ！', 'はっ！'), 'atk_2': ('せいっ！', 'せいっ！'), 'skill_1': ('黒炎！', 'こくえん！'),
                           'ult': ('黒炎獄！', 'こくえんごく！'), 'hurt': ('ぐっ！', 'ぐっ！')}},
    'ranga': {'src': ('edge', EDGE_M), 'speed': 1.0, 'k': 0.86, 'pitch': 0.70, 'fx': ['bass=g=3', 'tremolo=f=24:d=0.3', 'lowpass=f=6500'],  # rung gầm gừ của sói
              'lines': {'atk_1': ('ガルルッ！', 'ガルルッ！'), 'atk_2': ('ウォオン！', 'ウォオン！'), 'skill_1': ('黒雷！', 'こくらい！'),
                        'ult': ('死を呼ぶ嵐！', 'しをよぶ、あらし！'), 'hurt': ('キャウン！', 'キャウン！')}},
    'gabiru': {'src': ('edge', EDGE_M), 'speed': 1.06, 'k': 1.04, 'pitch': 1.28, 'fx': ['treble=g=2'],
               'lines': {'atk_1': ('とうっ！', 'とうっ！'), 'atk_2': ('我輩の槍を見よ！', 'わがはいの、やりをみよ！'), 'skill_1': ('水渦槍！', 'すいかそう！'),
                         'ult': ('渦槍水流撃！', 'ボルテックス、クラッシュ！'), 'hurt': ('ぬわーっ！', 'ぬわーっ！')}},
    'gobta': {'src': ('edge', EDGE_M), 'speed': 1.12, 'k': 1.12, 'pitch': 1.45, 'fx': ['highpass=f=140', 'treble=g=2'],
              'lines': {'atk_1': ('おりゃっす！', 'おりゃっす！'), 'atk_2': ('いくっすよ！', 'いくっすよ！'), 'skill_1': ('影移動っす！', 'かげいどうっす！'),
                        'ult': ('嵐牙閃っす！', 'らんがせんっす！'), 'hurt': ('痛いっす！', 'いたいっす！')}},
}
SYSTEM_VOICES = {'great_sage'}  # Bước 11: mặc định chỉ tạo giọng hệ thống
FEMALE_KOKORO = {'jf_alpha', 'jf_gongitsune', 'jf_nezumi', 'jf_tebukuro'}


def proxy():
    return os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or None


# ---------------- Nguồn giọng ----------------
class KokoroEngine:
    def __init__(self):
        from kokoro_onnx import Kokoro
        from misaki import ja
        os.makedirs(KOKORO_DIR, exist_ok=True)
        for name, url in KOKORO_FILES.items():
            path = os.path.join(KOKORO_DIR, name)
            if not os.path.exists(path):
                print(f'  ↓ tải {name} → {KOKORO_DIR}')
                urllib.request.urlretrieve(url, path + '.part')
                os.replace(path + '.part', path)
        self.k = Kokoro(os.path.join(KOKORO_DIR, 'kokoro-v1.0.onnx'), os.path.join(KOKORO_DIR, 'voices-v1.0.bin'))
        self.g2p = ja.JAG2P()
        self.voices = set(self.k.get_voices())

    def synth(self, reading, voice, speed, path):
        import soundfile as sf
        r = self.g2p(reading)
        ph = r[0] if isinstance(r, (tuple, list)) else r
        audio, sr = self.k.create(ph, voice=voice, speed=speed, lang='ja', is_phonemes=True)
        sf.write(path, audio, sr)


async def edge_synth(text, voice, speed, path):
    import edge_tts
    rate = f'{round((speed - 1) * 100):+d}%'
    await edge_tts.Communicate(text, voice, rate=rate, proxy=proxy()).save(path)


# ---------------- Hậu kỳ ----------------
def build_filter(c):
    k = c['k']
    chain = ['silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01']
    if abs(k - 1) > 1e-3:  # formant / thanh quản: đổi tốc độ lấy mẫu rồi bù lại thời lượng (cao độ cũng ×k)
        chain += [f'asetrate=24000*{k}', 'aresample=24000', f'atempo={1 / k:.5f}']
    p = c.get('pitch', k)
    if abs(p / k - 1) > 1e-3:  # tách cao độ khỏi formant: rubberband giữ formant ×k, đưa cao độ về đúng ×pitch
        chain += [f'rubberband=pitch={p / k:.5f}:formant=preserved:transients=crisp']
    chain += c.get('fx', [])
    thr = '-40dB' if c.get('tight') else '-50dB'  # Rimuru: cắt đuôi gọn, dứt khoát
    chain += ['areverse', f'silenceremove=start_periods=1:start_threshold={thr}:start_silence=0.03', 'areverse',
              'loudnorm=I=-15:TP=-1.5:LRA=11', 'afade=t=in:d=0.008', 'apad=pad_dur=0.03']
    return ','.join(chain)


def max_db(path):
    r = subprocess.run(['ffmpeg', '-nostats', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True)
    for line in r.stderr.decode(errors='ignore').splitlines():
        if 'max_volume' in line:
            return float(line.split(':')[1].split()[0])
    return -99.0


def process(src, dst, c):
    tmp = dst + '.tmp.mp3'
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', build_filter(c), '-ar', '24000', '-ac', '1',
                        '-codec:a', 'libmp3lame', '-b:a', '64k', tmp], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode(errors='ignore')[:300])
    # Kiểm tra an toàn: bộ lọc làm mất tiếng (im lặng / quá ngắn) → báo lỗi, KHÔNG ghi đè file đang dùng
    if max_db(tmp) < -40 or (duration(tmp) or 0) < 0.15:
        os.remove(tmp)
        raise RuntimeError('kết quả gần như im lặng — kiểm tra lại chuỗi filter "fx"')
    os.replace(tmp, dst)


def duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True)
    try:
        return round(float(r.stdout.decode().strip()), 3)
    except ValueError:
        return None


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true', help='tạo lại cả file đã có (ghi đè)')
    ap.add_argument('--only', default='', help='danh sách id, cách nhau dấu phẩy')
    ap.add_argument('--engine', choices=['auto', 'kokoro', 'edge'], default='auto')
    ap.add_argument('--with-characters', action='store_true',
                    help='tạo cả giọng TTS 14 nhân vật (mặc định TẮT — chỉ tạo giọng Đại Hiền Giả)')
    args = ap.parse_args()
    if not shutil.which('ffmpeg'):
        sys.exit('Cần ffmpeg cho hậu kỳ formant / EQ / không gian.')
    only = {x.strip() for x in args.only.split(',') if x.strip()}

    kokoro = None
    if args.engine in ('auto', 'kokoro'):
        try:
            kokoro = KokoroEngine()
            print('kokoro-onnx: OK —', sorted(v for v in kokoro.voices if v[:2] in ('jf', 'jm')))
        except Exception as e:
            if args.engine == 'kokoro':
                sys.exit(f'Không dùng được kokoro-onnx: {e}')
            print(f'kokoro-onnx: không dùng được ({e.__class__.__name__}: {e}) → dùng edge-tts cho mọi nhân vật')

    manifest = {'version': 3, 'characterVoices': 'Giọng TTS của 14 nhân vật đã tắt (Bước 11). Chép file thật vào assets/audio/voices/<id>/<atk_1|atk_2|skill_1|ult|hurt>.(mp3|wav|ogg) rồi chạy build_bundles.js để bật.', 'generator': 'tools/generate_voices.py (kokoro-onnx / edge-tts + ffmpeg formant)', 'voices': {}}
    if os.path.exists(MANIFEST):
        try:
            old = json.load(open(MANIFEST, encoding='utf-8'))
            manifest['voices'] = old.get('voices', {})
        except Exception:
            pass
    tmp = tempfile.mkdtemp(prefix='voices_')
    ok = skip = fail = 0
    for cid, c in CAST.items():
        if only and cid not in only:
            continue
        if cid not in SYSTEM_VOICES and not args.with_characters and not only:
            continue  # Bước 11: chỉ giữ giọng Đại Hiền Giả; giọng nhân vật = chép file thật vào voices/<id>/
        engine, voice = c['src']
        if engine == 'kokoro' and (not kokoro or voice not in kokoro.voices):
            engine, voice = 'edge', EDGE_F if voice in FEMALE_KOKORO else EDGE_M
        d = os.path.join(OUT_DIR, cid)
        os.makedirs(d, exist_ok=True)
        print(f'[{cid}] {engine}:{voice} · formant ×{c["k"]} · cao độ ×{c.get("pitch", c["k"])} · {", ".join(c.get("fx", [])) or "—"}')
        entry = {'source': {'engine': engine, 'voice': voice, 'speed': c['speed']}, 'formant': c['k'], 'pitch': c.get('pitch', c['k']), 'fx': c.get('fx', []), 'lines': {}}
        for key, (text, reading) in c['lines'].items():
            dst = os.path.join(d, key + '.mp3')
            if os.path.exists(dst) and not args.force:
                skip += 1
            else:
                raw = os.path.join(tmp, f'{cid}_{key}.' + ('wav' if engine == 'kokoro' else 'mp3'))
                try:
                    if engine == 'kokoro':
                        kokoro.synth(reading, voice, c['speed'], raw)
                    else:
                        for attempt in range(3):
                            try:
                                await edge_synth(reading, voice, c['speed'], raw)
                                break
                            except Exception:
                                if attempt == 2:
                                    raise
                                await asyncio.sleep(1.5 * (attempt + 1))
                    process(raw, dst, c)
                    ok += 1
                    print(f'  ✓ {key:13s} {text}  [{duration(dst)}s]')
                except Exception as e:
                    fail += 1
                    print(f'  ✗ {key}: {e}')
                    continue
            entry['lines'][key] = {'text': text, 'reading': reading, 'file': f'voices/{cid}/{key}.mp3', 'dur': duration(dst)}
        manifest['voices'][cid] = entry
    shutil.rmtree(tmp, ignore_errors=True)
    with open(MANIFEST, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(f'\nXong: {ok} tạo mới · {skip} giữ nguyên · {fail} lỗi → {os.path.relpath(MANIFEST, ROOT)}')
    print('Nhớ chạy: node tools/build_bundles.js')
    if fail:
        sys.exit(1)


if __name__ == '__main__':
    asyncio.run(main())
