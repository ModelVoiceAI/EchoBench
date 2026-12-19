# EchoBench · Voice Cloning Leaderboard

[Explore the leaderboard](https://modelvoiceai.github.io/EchoBench/) · [Compare voices](https://modelvoiceai.github.io/EchoBench/#listen) · [Download results](#data)

We tested five zero-shot voice cloning models on the same 5,300 reference and target pairs across seven tasks. **VoxCPM2** led overall with **87.77/100**. **Qwen3-TTS** had the lowest transcription error rate on four tasks, and **FireRedTTS3** had the highest average speaker similarity.

![EchoBench leaderboard](docs/leaderboard.png)

## Overall results

All 26,500 synthesized clips count toward the leaderboard. Each model name links to the checkpoint used in this round. Higher values are better in every score column. **Voice similarity** measures how closely the generated voice matches the reference speaker. A value closer to 1 means a closer match.

| Rank | Model | Total / 100 | Text accuracy | Voice similarity | Pace matching / 100 |
| ---: | :---- | ----------: | ------------: | ----------: | ---------: |
| 1 | [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2/tree/7936080b41163874f38610f46f438e2c0757f9fd) | **87.77** | **98.512%** | 0.7152 | **69.86** |
| 2 | [Fun-CosyVoice3-0.5B-2512](https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512/tree/29e01c4e8d000f4bcd70751be16fa94bf3d85a18) | 86.12 | 97.870% | 0.7075 | 69.47 |
| 3 | [IndexTTS2.5](https://modelscope.cn/models/IndexTeam/IndexTTS-2.5/files?Revision=0b328234ba044f491e35f103f2d3b8ecfd90efe1) | 84.35 | 97.866% | 0.6569 | 62.05 |
| 4 | [Qwen3-TTS-12Hz-1.7B-Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base/tree/fd4b254389122332181a7c3db7f27e918eec64e3) | 81.80 | 97.027% | 0.6761 | 51.36 |
| 5 | [FireRedTTS3-Base](https://huggingface.co/FireRedTeam/FireRedTTS3/tree/dcf1bdcd1b8b25b382fa84c3e34eb82e3054a610) | 78.68 | 94.217% | **0.7895** | 56.07 |

## Error rates by task

Arrows run from the reference language to the target language. **Bold** marks the lowest error rate in each row. Select a task to see speaker similarity and hear examples.

| Task | Clips per model | Metric | VoxCPM2 | CosyVoice3 | IndexTTS2.5 | Qwen3-TTS | FireRedTTS3 |
| :--- | --------------: | :----- | ------: | ---------: | ----------: | --------: | ----------: |
| [Mandarin](https://modelvoiceai.github.io/EchoBench/#zh_zh) | 1,000 | CER | 1.140% | 1.340% | 1.719% | **1.049%** | 1.069% |
| [English](https://modelvoiceai.github.io/EchoBench/#en_en) | 1,000 | WER | 0.266% | 0.427% | 0.668% | **0.228%** | 0.423% |
| [Challenging Mandarin](https://modelvoiceai.github.io/EchoBench/#zh_zh_hard) | 500 | CER | 2.835% | 3.016% | 4.658% | **2.576%** | 2.759% |
| [English → Mandarin](https://modelvoiceai.github.io/EchoBench/#en_zh) | 1,000 | CER | 1.816% | 4.141% | **1.536%** | 9.731% | 21.844% |
| [Mandarin → English](https://modelvoiceai.github.io/EchoBench/#zh_en) | 1,000 | WER | **0.402%** | 0.656% | 0.727% | 0.410% | 2.474% |
| [Mandarin–English code-switching](https://modelvoiceai.github.io/EchoBench/#zh_mix) | 500 | MER | 1.519% | 2.283% | 2.398% | **1.267%** | 1.854% |
| [Mandarin pace matching](https://modelvoiceai.github.io/EchoBench/#zh_prosody) | 300 | CER | 1.241% | **1.077%** | 1.290% | 1.159% | 1.110% |

The last row measures transcription accuracy on the pace task. CosyVoice3 had the lowest character error rate there, while VoxCPM2 matched the reference speed most closely.

## Listen side by side

Choose **Test 1** through **Test 5** in any of the seven tasks. **Reference text** below the first waveform shows what the original speaker said. **Target text** shows what we asked all five models to read. Select **Model transcripts** to see the automatic transcription of each model’s output. The pace tests let you switch between 0.8×, 1.0× and 1.25×. Each test links to the reference corpus and its license.

- **Cross-language cloning.** With an English reference and a Mandarin target, FireRedTTS3 had both the highest voice similarity (0.7154) and the highest character error rate (21.844%). Listen for how each model carries the speaker’s accent into Mandarin. [Compare five readings](https://modelvoiceai.github.io/EchoBench/#listen/en_zh_000526)
- **Code-switching.** Listen for the English word “sampling” in the middle of a Mandarin sentence. [Play the example](https://modelvoiceai.github.io/EchoBench/#listen/zh_mix_000396)
- **Pace matching.** Hear how each model responds when the same reference is slowed down or sped up. [0.8×](https://modelvoiceai.github.io/EchoBench/#listen/zh_prosody_000076_s080) · [1.0×](https://modelvoiceai.github.io/EchoBench/#listen/zh_prosody_000076_s100) · [1.25×](https://modelvoiceai.github.io/EchoBench/#listen/zh_prosody_000076_s125)

The public examples use Mandarin recordings from AISHELL-3 (Apache 2.0) and English recordings from LibriTTS (CC BY 4.0) via SDialog. The full evaluation uses a broader pool of recorded and synthetic reference voices. Source IDs, audio edits and model terms are documented in the [credits](docs/credits.html). [AISHELL-3](https://www.openslr.org/93/) · [LibriTTS](https://www.openslr.org/60/)

## Scoring

The overall score adds three components at full precision. The tables round each value independently.

| Component | Measurement | Points |
| :-------- | :---------- | :----- |
| Text accuracy | Pool substitutions, deletions and insertions over 175,145 target units per model. Divide by the unit count to get the error fraction `E`. Accuracy is `1 − E`. | `70 × 2^(−E / 0.20)` |
| Voice similarity | Average the cosine similarity of WavLM-large speaker embeddings for all 5,300 pairs. Each pair has equal weight. A mean of 0.75 earns 15 of 20 points. | `20 × max(0, mean similarity)` |
| Pace matching | Measure Chinese characters per second for 100 sentences at three reference speeds. For each pair, set `d = abs(ln(output rate / reference rate)) / ln(1.25)`. | `0.10 × mean(100 / (1 + 4d²))` |

We normalize punctuation, case, abbreviations and numbers in both the target and the transcript. Paraformer-zh measures Mandarin character error rate (CER). Whisper large-v3 transcribes English for word error rate (WER). Qwen3-ASR-1.7B transcribes mixed speech with the language set to Chinese to reduce unintended translation. Mixed error rate (MER) counts Mandarin characters and English words. For pace, Silero VAD trims leading and trailing silence while retaining pauses within the sentence.

**Limitations.** Automatic transcription can mishear accented speech and names. Speaker similarity measures how closely the embeddings match. Neither measure directly captures listener preference or naturalness. All FireRedTTS3 clips used PyTorch SDPA, and we did not run a matched Flash Attention 2 comparison. VoxCPM2 sampled internal seeds that were not logged, so exact audio regeneration is uncertain.

## Data

| File | Contents |
| :--- | :------- |
| [leaderboard.csv](docs/data/leaderboard.csv) | Five models, raw metrics, component scores and totals |
| [subsets.csv](docs/data/subsets.csv) | All 35 model–task pairs, with error counts, denominators and voice similarity |
| [scores.json](docs/data/scores.json) | Full-precision results and ranks |
| [breakdown.json](docs/data/breakdown.json) | Four Mandarin challenge categories, six code-switching categories and three speed settings |
| [samples.json](docs/data/samples.json) | Reference recording IDs, corpus links, licenses, text, audio paths, SHA-256 hashes, durations and transcripts for 35 tests (45 comparisons including pace variants) |

Error rates and accuracy are stored as fractions. For example, `0.015` means 1.5%.

## Run the site locally

From the repository root, start a static server with Python 3 and open [the local leaderboard](http://127.0.0.1:8000/).

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

<details>
<summary>Charts from the Chinese edition</summary>

[Overall](docs/figures/overall.png) · [Same-language cloning](docs/figures/same-language.png) · [Cross-language cloning](docs/figures/cross-language.png) · [Challenging Mandarin](docs/figures/hard.png) · [Code-switching](docs/figures/mixed.png) · [Pace matching](docs/figures/speed.png)

</details>
