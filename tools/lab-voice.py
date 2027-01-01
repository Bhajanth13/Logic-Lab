"""Records the spoken lines of the guided Lab into voice/lab/. Only new or changed lines are recorded.

    pip install kokoro-onnx lameenc
    python tools/lab-voice.py FOLDER

FOLDER holds kokoro-v1.0.int8.onnx and voices-v1.0.bin from the model-files-v1.0 release of thewh1teagle/kokoro-onnx.
"""
import json
import os
import pathlib
import re
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor

import lameenc
import numpy as np
import onnxruntime
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parent.parent
JOBS = 3  # One line at a time does not keep the processor busy, so several are read side by side.
# The voice reads a lone capital A as the word "a", and "eh" gives the sound of the letter. The two exceptions are sentences that do mean the word.
LETTER_A = re.compile(r'(?<![A-Za-z0-9])A(?![A-Za-z0-9])(?! (?:fifth|switch)\b)')


def load(folder):
    global kokoro
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = max(1, os.cpu_count() // JOBS)
    session = onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.int8.onnx'), options, providers=['CPUExecutionProvider'])
    kokoro = Kokoro.from_session(session, str(folder / 'voices-v1.0.bin'))


def record(line):
    name, text = line
    audio, rate = kokoro.create(LETTER_A.sub('eh', text), voice='af_heart', speed=0.95, lang='en-us')
    encoder = lameenc.Encoder()
    encoder.set_bit_rate(48)
    encoder.set_in_sample_rate(rate)
    encoder.set_channels(1)
    encoder.set_quality(2)
    samples = (np.clip(audio, -1, 1) * 32767).astype(np.int16)
    # Written under another name first, so that a stopped run leaves no half recording.
    part = ROOT / (name + '.part')
    part.write_bytes(encoder.encode(samples.tobytes()) + encoder.flush())
    part.replace(ROOT / name)


def main():
    listing = subprocess.run(['node', str(ROOT / 'tools' / 'lab-lines.js')], capture_output=True, check=True, encoding='utf-8')
    lines = json.loads(listing.stdout)
    out = ROOT / 'voice' / 'lab'
    out.mkdir(parents=True, exist_ok=True)
    for old in out.iterdir():
        if f'voice/lab/{old.name}' not in lines:
            old.unlink()
    todo = [(name, text) for name, text in lines.items() if not (ROOT / name).exists()]
    print(f'{len(todo)} of {len(lines)} lines to record', flush=True)
    with ProcessPoolExecutor(JOBS, initializer=load, initargs=(pathlib.Path(sys.argv[1]),)) as pool:
        for n, _ in enumerate(pool.map(record, todo), 1):
            if n % 50 == 0 or n == len(todo):
                print(f'{n} / {len(todo)}', flush=True)


if __name__ == '__main__':
    main()
