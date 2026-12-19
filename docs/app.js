"use strict";

const $ = selector => document.querySelector(selector);
const icon = hex => `<i class="ico" aria-hidden="true">&#x${hex};</i>`;
const escapeText = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const percent = (number, digits = 2) => `${(number * 100).toFixed(digits)}%`;
const count = n => n.toLocaleString("en-US");
const models = {
  "VoxCPM2": {
    name: "VoxCPM2", org: "OpenBMB", color: "#11aac0",
    weights: "https://huggingface.co/openbmb/VoxCPM2/tree/7936080b41163874f38610f46f438e2c0757f9fd",
    code: "https://github.com/OpenBMB/VoxCPM/tree/300e4260b509066151d623dc9c0aa922cf82232b",
    note: "Denoising and optimization were off. The outer seed was 42. Internal seeds were sampled separately and were not logged."
  },
  "Fun-CosyVoice3-0.5B-2512": {
    name: "CosyVoice3", org: "FunAudioLLM", color: "#8159de",
    weights: "https://huggingface.co/FunAudioLLM/Fun-CosyVoice3-0.5B-2512/tree/29e01c4e8d000f4bcd70751be16fa94bf3d85a18",
    code: "https://github.com/FunAudioLLM/CosyVoice/tree/074ca6dc9e80a2f424f1f74b48bdd7d3fea531cc",
    note: "0.5B parameters. Zero-shot inference used FP16, non-streaming output and seed 42 per clip. The text frontend used its fallback path."
  },
  "IndexTTS2.5": {
    name: "IndexTTS2.5", org: "bilibili", color: "#ec639a",
    weights: "https://modelscope.cn/models/IndexTeam/IndexTTS-2.5/files?Revision=0b328234ba044f491e35f103f2d3b8ecfd90efe1",
    code: "https://github.com/index-tts/index-tts/tree/d9e41aac89fd00b3d71497fddb287b7f24613712",
    note: "BF16, custom CUDA kernel off. Each attempt used seed 42, the reference audio and the target text."
  },
  "Qwen3-TTS-12Hz-1.7B-Base": {
    name: "Qwen3-TTS", org: "QwenLM", color: "#325bdb",
    weights: "https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base/tree/fd4b254389122332181a7c3db7f27e918eec64e3",
    code: "https://github.com/QwenLM/Qwen3-TTS/tree/022e286b98fbec7e1e916cb940cdf532cd9f488e",
    note: "1.7B Base, 12 Hz. BF16 with PyTorch SDPA. Each clip used seed 42, a reference transcript and the target language."
  },
  "FireRedTTS3-Base": {
    name: "FireRedTTS3", org: "FireRedTeam", color: "#ef594e",
    weights: "https://huggingface.co/FireRedTeam/FireRedTTS3/tree/dcf1bdcd1b8b25b382fa84c3e34eb82e3054a610",
    code: "https://github.com/FireRedTeam/FireRedTTS3/tree/7a1f3a7282ff184cc1c7f070556baaf5f08b5216",
    note: "Base mode with WeText and seed 42. All 5,300 clips used PyTorch SDPA in the language model and RedAE. We did not run a matched Flash Attention 2 comparison."
  }
};

const tasks = {
  overall: {label: "Overall"},
  zh_zh: {label: "Mandarin", metric: "CER", note: "Qwen3-TTS had the lowest character error rate. FireRedTTS3 preserved the reference voice most closely."},
  en_en: {label: "English", metric: "WER", note: "All five models had word error rates below 0.7%. Voice similarity varied more widely, from 0.6975 to 0.8347."},
  zh_zh_hard: {label: "Hard Mandarin", metric: "CER", note: "Classical Chinese produced the most errors for every model. The recognizer can also mistake a correctly spoken character for a homophone."},
  zh_en: {label: "ZH → EN", title: "Mandarin to English", metric: "WER", note: "With a Mandarin reference and an English target, VoxCPM2 and Qwen3-TTS both stayed below 0.42% word error."},
  en_zh: {label: "EN → ZH", title: "English to Mandarin", metric: "CER", note: "IndexTTS2.5 had the lowest error rate and FireRedTTS3 the highest similarity. Paraformer can transcribe accented Mandarin as English, inflating the error count."},
  zh_mix: {label: "Code-switching", metric: "MER", note: "Each Mandarin character and each English word count as one unit. Qwen3-TTS had the lowest mixed error rate."},
  zh_prosody: {label: "Pace matching", metric: "CER", note: "Each of 100 Mandarin sentences was tested at three reference speeds. A higher pace score means closer tracking, regardless of absolute speed."}
};
const categoryNames = {
  classical: "Classical Chinese", long_passage: "Long passages", repetition: "Repetition",
  tongue_twister: "Tongue twisters", acronym: "Acronyms", casual: "Conversation",
  domain_term: "Specialist terms", inter_sentential: "Sentence switches", named_entity: "Names", tech: "Tech terms"
};
const speeds = {s080: "0.8×", s100: "1.0×", s125: "1.25×"};
const translations = {
  zh_zh_000037: "Could we study in the morning? In the evening, just looking at those formulas makes me sleepy.",
  zh_zh_000014: "The note-taker should record different opinions without writing down every word everyone says.",
  zh_zh_000637: "Who’s greeting people at tomorrow’s live demo? If you haven’t arranged it yet, I can get there early and lay out the materials.",
  zh_zh_000438: "The road looked unremarkable on the map, but it was lovely to walk along. The garden walls were low enough to see everyone’s flowers. An older man even called through his gate to ask if the pear tree up ahead was in bloom yet.",
  zh_zh_000892: "This deck of cards comes with a blank score sheet.",
  en_zh_000526: "We made the bus! We sat down clutching our bags, too winded even to complain about the long flight of stairs.",
  en_zh_000116: "Base your answers on the past week. Mark any questions you’re unsure about for now.",
  en_zh_000091: "Does the screen stay black when you turn it on, or can you see the desktop but the mouse won’t move?",
  en_zh_000871: "As soon as I turned over my card, both people across from me laughed.",
  en_zh_000548: "Your original route involves walking across the square to change trains. Since you have a large suitcase, I found another route where you can change trains inside the station. You can compare the travel times.",
  zh_mix_000396: "Only when the reviewers asked about sampling did the student pull out the group assignment flowchart from the back.",
  zh_mix_000249: "I forgot to save the sensitivity analysis we did in class. I’ll have to start over with the original spreadsheet.",
  zh_mix_000094: "Did you hear that? Someone is knocking at the door. I’ll go check.",
  zh_mix_000368: "The photo was so blurry I could only make out two sets of letters on the box, USB and HDMI.",
  zh_mix_000174: "After the team building event, it turned out the one thing everyone wanted to do together was go home and sleep.",
  zh_zh_hard_000464: "One trip for a book, one for a pen. On the last trip I came back empty-handed, having forgotten what I wanted. I sat down, remembered, got up again, and made it to the door before realizing my glasses had been hanging from my collar all along.",
  zh_zh_hard_000133: "A thin monkey guards a hollow tree while a plump one holds peaches. In Taotao’s new puppet show, the thin monkey reaches out for a peach, but the rod holding it gets stuck before the other monkey can pass it over.",
  zh_zh_hard_000210: "The wind has stilled. Dust smells of flowers long gone. It’s late, and I’ve no heart to comb my hair. Everything is as it was, except the people. Tears come before words. They say spring still lingers at Twin Streams. I might take a little boat, but I fear it couldn’t carry all this sorrow.",
  zh_zh_hard_000263: "The soup was meant for the dumplings we were having for dinner, but we kept getting slower at folding them, so the soup was ready first. Uncle kept checking his watch and telling us to make smaller dumplings. Grandma said big or small, they’d cook just fine as long as we didn’t tear the wrappers. I’d patched mine twice and was too embarrassed to put it on the plate. My cousin pressed a dimple into each side and said I’d marked it on purpose so I could find it later. When the bowls came out, everyone said theirs was the easiest to spot. Only Uncle, after a good long while spent eating with his head down, still couldn’t tell which one was his.",
  zh_zh_hard_000039: "The early shift likes strong tea, the late shift likes weak tea. Only the old gatekeeper wants it weak on the early shift and strong on the late one. The first time I poured him a cup, I stood at the gate for ages before finally asking, “Sir, have you just arrived, or are you heading home?”",
  zh_prosody_000095: "Deal promptly with both longstanding heavy-metal pollution and sudden pollution incidents.",
  zh_prosody_000076: "Set the freezer to minus twenty-two degrees Celsius.",
  zh_prosody_000058: "Where can I find guidance on industry trends or advice on finding a job?",
  zh_prosody_000044: "Three more young players from the national team may join the Greek league.",
  zh_prosody_000068: "But an external power supply is still needed to start the process."
};
const ids = Object.keys(models);
const taskIds = Object.keys(tasks);
const taskName = key => tasks[key].title || tasks[key].label;
const logo = id => `<img class="provider" src="logos/${models[id].org}.png" alt="" width="32" height="32">`;
const groupId = row => row.id.replace(/_s\d{3}$/, "");
let scores, samples, breakdown;
let task = "overall";
let current, sortKey, ascending;
let raw = false;
let activeTrack = null;
let transcripts = false;

function columns() {
  const total = {key: "total_score", label: "Overall score", max: 100};
  const sim = {key: "sim", label: "Voice similarity", digits: 4, max: 1};
  const accuracy = {key: "accuracy", label: "Text accuracy", type: "percent", max: 1};
  const pace = {key: "prosody", label: "Pace matching", max: 100};
  if (task === "overall") {
    if (raw) return [total, accuracy, sim, pace];
    return [total, {key: "text_score", label: "Text accuracy", kind: "text", max: 70},
      {key: "sim_score", label: "Voice similarity", kind: "voice", max: 20},
      {key: "prosody_score", label: "Pace matching", kind: "pace", max: 10}];
  }
  const error = {key: "primary", label: tasks[task].metric, type: "percent", lower: true};
  if (task === "zh_prosody") {
    if (raw) return [pace, error, accuracy, sim];
    return [pace, ...Object.entries(speeds).map(([key, label]) => ({key, label, max: 100}))];
  }
  return [error, accuracy, sim, {key: "errors", label: "Edits", type: "integer", lower: true}];
}

function valuesFor(id) {
  const global = scores.models[id];
  if (task === "overall") return {...global, accuracy: global.text_accuracy};
  const row = scores.subsets[id][task];
  const result = {...row, accuracy: 1 - row.primary};
  if (task === "zh_prosody") {
    result.prosody = global.prosody;
    for (const key in speeds) result[key] = breakdown.zh_prosody[key][id].score;
  }
  return result;
}

function format(value, column) {
  if (column.type === "percent") return percent(value, 3);
  if (column.type === "integer") return count(value);
  return value.toFixed(column.digits ?? 2);
}

function drawBar(id, row, column, max) {
  const score = row[column.key];
  let segments;
  if (column.key === "total_score") {
    segments = [["text", row.text_score], ["voice", row.sim_score], ["pace", row.prosody_score]]
      .map(([name, value]) => `<span class="${name}" style="width:${value}%"></span>`).join("");
  } else {
    segments = `<span style="width:${score / max * 100}%;background:${models[id].color}"></span>`;
  }
  const scale = column.lower ? `Bar scale: 0 to ${percent(max, 3)}` : `Out of ${max}`;
  return `<div class="plot" title="${scale}"><div class="rail" aria-hidden="true">${segments}</div><b>${format(score, column)}</b></div>`;
}

function categoryTable() {
  if (!["zh_mix", "zh_zh_hard"].includes(task)) return "";
  const groups = Object.entries(breakdown[task]);
  const heading = groups.map(([key, rows]) => `<th scope="col">${categoryNames[key]}<small>${rows[ids[0]].cases} clips</small></th>`).join("");
  const body = ids.map(id => {
    const cells = groups.map(([, rows]) => {
      const best = Math.min(...ids.map(key => rows[key].rate));
      return `<td class="${rows[id].rate === best ? "best" : ""}">${percent(rows[id].rate)}</td>`;
    }).join("");
    return `<tr><th scope="row">${models[id].name}</th>${cells}</tr>`;
  }).join("");
  return `<details class="breakdown"><summary>${tasks[task].metric} by category</summary><div class="scroll">
    <table><thead><tr><th>Model</th>${heading}</tr></thead><tbody>${body}</tbody></table></div></details>`;
}

function renderRanking() {
  const overall = task === "overall";
  const pace = task === "zh_prosody";
  const cols = columns();
  const rows = ids.map(id => ({id, values: valuesFor(id)}));
  const selected = cols.find(col => col.key === sortKey) || cols[0];
  const primary = cols[0];
  const highest = Math.max(...rows.map(item => item.values[primary.key]));
  const max = primary.max || [0.005, 0.01, 0.02, 0.03, 0.05, 0.10, 0.25, 0.50, 1].find(limit => limit >= highest) || highest;
  const sorted = [...rows].sort((a, b) => (a.values[selected.key] - b.values[selected.key]) * (ascending ? 1 : -1));
  const headers = cols.map(col => {
    const active = selected.key === col.key;
    const keyIcon = active ? (ascending ? "f145" : "f124") : "f127";
    const dot = col.kind ? `<i class="dot ${col.kind}"></i>` : "";
    return `<th scope="col" class="${active ? "sorted" : ""}" aria-sort="${active ? (ascending ? "ascending" : "descending") : "none"}">
      <button data-sort="${col.key}">${dot}${col.label}${icon(keyIcon)}</button></th>`;
  }).join("");
  const best = cols.map(col => (col.lower ? Math.min : Math.max)(...rows.map(r => r.values[col.key])));
  const body = sorted.map(({id, values}) => {
    const rank = 1 + rows.filter(r => primary.lower ? r.values[primary.key] < values[primary.key] : r.values[primary.key] > values[primary.key]).length;
    const model = models[id];
    const cells = cols.slice(1).map((col, index) => {
      const maxLabel = col.kind || col.key === "prosody" ? `<small class="max"> / ${col.max}</small>` : "";
      return `<td class="number ${values[col.key] === best[index+1] ? "best" : ""}">
        <span>${col.label}</span>${format(values[col.key], col)}${maxLabel}</td>`;
    }).join("");
    return `<tr><td class="rank">${rank}</td><th scope="row" class="model">
      <button data-model="${id}" aria-label="View ${id} results">${logo(id)}<span>${model.name}<small>${model.org}</small></span></button></th>
      <td class="chart">${drawBar(id, values, primary, max)}</td>${cells}
      <td class="demo"><button class="icon-btn" data-demo="${id}" title="Listen to ${model.name}" aria-label="Listen to ${model.name}">${icon("f413")}</button></td></tr>`;
  }).join("");
  const subset = scores.subsets[ids[0]][task];
  let label = "Overall score out of 100";
  if (pace) label = "Pace score out of 100";
  else if (!overall) label = {WER:"Word error rate", CER:"Character error rate", MER:"Mixed error rate"}[tasks[task].metric];
  const direction = primary.lower ? `Lower is better · 0–${Number((max * 100).toFixed(2))}% scale` : "Higher is better";
  const toggles = overall || pace ? `<div class="switch"><button data-raw="false" aria-pressed="${!raw}">${pace ? "Speed bands" : "Points"}</button><button data-raw="true" aria-pressed="${raw}">Raw metrics</button></div>` : "";
  const voiceNote = raw ? "A similarity closer to 1 indicates a closer voice match." : "A raw similarity of 0.75 earns 15 of 20 points.";
  const hint = overall ? `<a href="#voice-similarity">Voice similarity</a> measures how closely the clone matches the reference speaker. ${voiceNote}` : tasks[task].note;
  const sortOptions = cols.map(col => `<option value="${col.key}" ${selected.key === col.key ? "selected" : ""}>${col.label}</option>`).join("");
  $("#results").innerHTML = `<div class="table-tools">
    <div class="label">${label} <span>·</span> ${direction}${overall ? "" : ` <span>·</span> ${count(subset.cases)} clips per model`}</div>
    <div class="actions">${toggles}<a class="quiet csv" href="data/${overall ? "leaderboard" : "subsets"}.csv" download aria-label="Download ${overall ? "leaderboard" : "task results"} CSV">${icon("f30a")} CSV</a></div></div>
    <div class="mobile-sort"><label>Sort by <select id="sort-col">${sortOptions}</select></label><button data-reverse aria-label="Sort ${ascending ? "descending" : "ascending"}">${ascending ? "Ascending ↑" : "Descending ↓"}</button></div>
    <table id="scores" aria-label="${taskName(task)} results"><thead><tr><th scope="col" title="Rank by ${primary.label}">#</th><th scope="col">Model</th>${headers}<th scope="col">Listen</th></tr></thead><tbody>${body}</tbody></table>
    <div class="insight">${icon("f431")}<p>${hint}</p></div>${categoryTable()}`;
  $("#sort-col").onchange = event => {
    sortKey = event.target.value;
    ascending = Boolean(cols.find(col => col.key === sortKey).lower);
    renderRanking();
    $("#sort-col").focus({preventScroll:true});
  };
  for (const link of document.querySelectorAll("#tasks a")) {
    if (link.hash === "#" + task) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function openModel(id) {
  const info = models[id];
  const rows = taskIds.slice(1).map(key => {
    const row = scores.subsets[id][key];
    return `<tr><th scope="row"><a href="#${key}">${taskName(key)}</a></th>
      <td>${percent(row.primary, 3)} ${tasks[key].metric}</td><td>${row.sim.toFixed(4)}</td></tr>`;
  }).join("");
  $("#model-content").innerHTML = `<h2 id="model-title">${logo(id)} ${info.name}</h2>
    <p>${id} · ${info.org}</p><p>${info.note}</p>
    <p>Voice similarity compares the generated voice with the reference speaker. A value closer to 1 means a closer match.</p>
    <table><thead><tr><th>Task</th><th>Error rate</th><th>Voice similarity</th></tr></thead><tbody>${rows}</tbody></table>
    <p>Mean pace score <b>${scores.models[id].prosody.toFixed(2)} / 100</b></p>
    <div class="actions"><a href="${info.weights}">Weights</a><a href="${info.code}">Inference code</a></div>`;
  $("#model-dialog").showModal();
}

function playbackIcon(playing = false) {
  // Both shapes have their visual center at (10, 10) in the same viewBox.
  const shape = playing
    ? '<rect x="4.5" y="3.5" width="4" height="13" rx="1"/><rect x="11.5" y="3.5" width="4" height="13" rx="1"/>'
    : '<path d="M6 3.072 18 10 6 16.928Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>';
  return `<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true">${shape}</svg>`;
}

function waveBars(clip) {
  return clip.peaks.map(height => `<i style="height:${Math.max(7,height)}%"></i>`).join("");
}

function player(id, clip) {
  const isPrompt = id === "prompt";
  const name = isPrompt ? "Reference" : models[id].name;
  const bars = waveBars(clip);
  const detail = clip.rate ? `${clip.rate.toFixed(2)} char/s` : isPrompt ? current.source : `${percent(clip.errors / clip.units)} ${tasks[current.subset].metric}`;
  return `<div class="track ${isPrompt ? "reference" : ""}" data-track="${id}">
    <div class="track-label">${isPrompt ? icon("f57c") : logo(id)}<strong>${name}</strong></div>
    <button class="play" data-name="${name}" aria-label="Play ${name}">${playbackIcon()}</button>
    <div class="wave"><div class="peaks" aria-hidden="true">${bars}</div>
      <input type="range" min="0" max="${clip.duration}" value="0" step="0.01" aria-label="Seek ${name}"></div>
    <span class="duration">${clip.duration.toFixed(1)}s</span><span class="detail">${detail}</span>
    <a href="${clip.file}" download="${current.id}-${clip.file.split('/').pop()}" aria-label="Download ${name} WAV" class="download" title="Download WAV">${icon("f30a")}</a>
    <audio preload="none" src="${clip.file}"></audio>
    <p class="transcript" lang="${isPrompt ? current.subset.slice(0,2) : current.subset.endsWith('_en') ? "en" : "zh"}">${escapeText(isPrompt ? current.promptText : clip.asr)}${isPrompt ? "" : ` <small>${clip.errors} / ${clip.units} ${tasks[current.subset].metric} edits</small>`}</p>
  </div>`;
}

function bindTrack(track) {
  const audio = track.querySelector("audio");
  const play = track.querySelector(".play");
  const seek = track.querySelector("input");
  const duration = track.querySelector(".duration");
  const peaks = track.querySelectorAll(".peaks i");
  const cue = track.classList.contains("reference") ? $("#audition button") : null;
  const cueBars = cue?.querySelectorAll(".peaks i");
  if (cue) cue.onclick = () => play.click();
  function updatePlaying(playing) {
    track.classList.toggle("playing", playing);
    play.setAttribute("aria-label", `${playing ? "Pause" : "Play"} ${play.dataset.name}`);
    play.innerHTML = playbackIcon(playing);
    if (cue) {
      cue.classList.toggle("playing", playing);
      cue.setAttribute("aria-label", playing ? "Pause reference recording" : "Play reference recording");
      cue.querySelector(".cue-icon").innerHTML = playbackIcon(playing);
    }
  }
  function showProgress(time) {
    seek.value = time;
    const playhead = time / Number(seek.max) * peaks.length;
    peaks.forEach((bar, i) => bar.classList.toggle("heard", i < playhead));
    cueBars?.forEach((bar, i) => bar.classList.toggle("heard", i < playhead));
    duration.textContent = `${(time > 0 ? time : Number(seek.max)).toFixed(1)}s`;
    if (cue) cue.querySelector(".cue-time").textContent = duration.textContent;
  }
  play.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (activeTrack && activeTrack !== audio) activeTrack.pause();
    activeTrack = audio;
    $("#notice").textContent = "";
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== "AbortError") $("#notice").textContent = "Playback failed. Download the WAV to listen locally.";
    }
  });
  audio.addEventListener("play", () => updatePlaying(true));
  audio.addEventListener("pause", () => updatePlaying(false));
  audio.addEventListener("ended", () => showProgress(0));
  audio.addEventListener("timeupdate", () => showProgress(audio.ended ? 0 : audio.currentTime));
  seek.addEventListener("input", () => {
    audio.currentTime = Number(seek.value);
    showProgress(audio.currentTime);
  });
}

const referenceLicenses = {
  "Apache-2.0": {name: "Apache 2.0", href: "licenses/Apache-2.0.txt"},
  "CC-BY-4.0": {name: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/"}
};

function renderSamples() {
  if (activeTrack) activeTrack.pause();
  activeTrack = null;
  const key = current.subset;
  const license = referenceLicenses[current.sourceLicense];
  const translation = translations[groupId(current)];
  const list = samples.filter(row => row.subset === key);
  const groups = [...new Set(list.map(groupId))];
  const speed = key === "zh_prosody";
  const test = groups.indexOf(groupId(current)) + 1;
  const speedLabel = speed ? ` · ${speeds[current.id.slice(-4)]}` : "";
  const language = key.startsWith("zh_") ? "Mandarin" : "English";
  $("#audition").innerHTML = `<button aria-label="Play reference recording" title="${current.source} · ${current.sourceId}">
    <span class="cue-icon">${playbackIcon()}</span>
    <span class="peaks" aria-hidden="true">${waveBars(current.prompt)}</span>
    <span class="cue-caption">${language} reference · Test ${test}${speedLabel}</span>
    <span class="cue-time">${current.prompt.duration.toFixed(1)}s</span>
  </button>`;
  const groupButtons = groups.map((group, i) => `<button data-group="${group}" aria-pressed="${groupId(current) === group}">Test ${i + 1}</button>`).join("");
  const speedButtons = Object.entries(speeds).map(([code, name]) => `<button data-speed="${code}" aria-pressed="${current.id.endsWith(code)}">${name}</button>`).join("");
  $("#listen-task").value = key;
  $("#notice").textContent = "";
  $("#samples").innerHTML = `<div class="choices"><div class="examples" role="group" aria-label="Listening tests">${groupButtons}</div>
    ${speed ? `<div class="switch" role="group" aria-label="Reference speed">${speedButtons}</div>` : ""}</div>
    <div class="script"><div><small>Target text</small><p lang="${key.endsWith('_en') ? "en" : "zh"}">${escapeText(current.target)}</p>
    ${translation ? `<p class="translation" aria-label="English translation">${escapeText(translation)}</p>` : ""}</div>
    <button id="transcripts" aria-pressed="${transcripts}">${icon("f228")} Transcripts</button></div>
    <div id="tracks" class="${transcripts ? "expanded" : ""}">
      ${player("prompt", current.prompt)}${ids.map(id => player(id, current.outputs[id])).join("")}
    </div>
    <div class="source"><span>${current.id}</span>
      <span>Reference · <a href="${current.sourceUrl}">${current.source}</a> · ${current.sourceId} · <a href="${license.href}">${license.name}</a></span>
      <a href="credits.html">Credits &amp; licenses</a></div>`;
  document.querySelectorAll(".track").forEach(bindTrack);
  $("#transcripts").onclick = () => {
    transcripts = !transcripts;
    $("#transcripts").setAttribute("aria-pressed", transcripts);
    $("#tracks").classList.toggle("expanded", transcripts);
  };
}

function setTask(key, sample) {
  task = key;
  const group = key === "overall" ? "zh_zh" : key;
  current = sample || samples.find(row => row.subset === group);
  raw = false;
  sortKey = columns()[0].key;
  ascending = Boolean(columns()[0].lower);
  renderRanking();
  renderSamples();
}

function route() {
  const hash = location.hash.slice(1);
  if (taskIds.includes(hash)) {
    setTask(hash);
    const active = $("#tasks [aria-current]");
    $("#tasks").scrollLeft = active.offsetLeft - $("#tasks").offsetLeft - 16;
    if (window.scrollY > $("#tasks").offsetTop) $("#leaderboard").scrollIntoView();
  } else if (hash.startsWith("listen/")) {
    const sample = samples.find(row => row.id === hash.slice(7));
    if (sample) {
      setTask(sample.subset, sample);
      $("#listen").scrollIntoView();
    }
  } else if (["listen", "methodology", "leaderboard", "voice-similarity"].includes(hash)) {
    $("#" + hash).scrollIntoView();
  }
}

function bindPage() {
  $("#tasks").innerHTML = taskIds.map(key => `<a href="#${key}" title="${taskName(key)}">${tasks[key].label}</a>`).join("");
  $("#listen-task").innerHTML = taskIds.slice(1).map(key => `<option value="${key}">${taskName(key)}</option>`).join("");
  $("#versions").innerHTML = ids.map(id => `<p><b>${id}</b>  ·  <a href="${models[id].weights}">Weights</a>  ·  <a href="${models[id].code}">Code</a><br>${models[id].note}</p>`).join("");
  $("#results").onclick = event => {
    const button = event.target.closest("button");
    if (!button) return;
    const {sort, model, demo} = button.dataset;
    if (model) return openModel(model);
    if (button.hasAttribute("data-reverse")) {
      ascending = !ascending;
      renderRanking();
      $("[data-reverse]").focus({preventScroll:true});
      return;
    }
    if (demo) {
      $("#listen").scrollIntoView();
      const play = document.querySelector(`[data-track="${demo}"] .play`);
      play.focus({preventScroll:true});
      play.click();
      return;
    }
    if (sort) {
      ascending = sort === sortKey ? !ascending : Boolean(columns().find(col => col.key === sort).lower);
      sortKey = sort;
    } else {
      raw = button.dataset.raw === "true";
      sortKey = columns()[0].key;
      ascending = Boolean(columns()[0].lower);
    }
    renderRanking();
    const selector = sort ? `[data-sort="${sort}"]` : `[data-raw="${raw}"]`;
    $(selector).focus({preventScroll:true});
  };
  $("#listen-task").onchange = event => {
    setTask(event.target.value);
    history.replaceState(null, "", "#listen/" + current.id);
  };
  $("#samples").onclick = event => {
    const button = event.target.closest("[data-group], [data-speed]");
    if (!button) return;
    const group = button.dataset.group || groupId(current);
    const speed = button.dataset.speed || current.id.split("_").at(-1);
    const id = current.subset === "zh_prosody" ? `${group}_${speed}` : group;
    current = samples.find(row => row.id === id);
    history.replaceState(null, "", "#listen/" + current.id);
    renderSamples();
    const selector = button.dataset.speed ? "[data-speed][aria-pressed=true]" : "[data-group][aria-pressed=true]";
    $(selector).focus({preventScroll:true});
  };
  $("#copy").onclick = async () => {
    const url = new URL(location.href);
    url.hash = "listen/" + current.id;
    try {
      await navigator.clipboard.writeText(url.href);
      $("#notice").textContent = "Sample link copied.";
    } catch {
      $("#notice").textContent = url.href;
    }
  };
  $("#model-dialog").onclick = event => {
    if (event.target.closest(".close, a") || event.target === $("#model-dialog")) $("#model-dialog").close();
  };
  window.addEventListener("hashchange", route);
  const sections = [...document.querySelectorAll("main > section")];
  const updateNav = () => {
    const active = sections.filter(section => section.getBoundingClientRect().top < 118).at(-1) || sections[0];
    for (const a of document.querySelectorAll("nav a")) a.classList.toggle("selected", a.hash === "#" + active.id);
  };
  window.addEventListener("scroll", updateNav, {passive:true});
  setTask("overall");
  route();
  updateNav();
}

async function loadData() {
  const read = async key => {
    const response = await fetch(`data/${key}.json?v=2`);
    if (!response.ok) throw new Error(`Could not load ${key}`);
    return response.json();
  };
  [scores, samples, breakdown] = window.offlineResults || await Promise.all(["scores", "samples", "breakdown"].map(read));
  bindPage();
}
loadData().catch(error => {
  $("#results").innerHTML = '<p>Results could not load. Try the <a href="data/leaderboard.csv">CSV leaderboard</a> or serve the docs folder over HTTP.</p>';
  console.error(error);
});
