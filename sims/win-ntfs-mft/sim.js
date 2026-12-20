/* SPDX-License-Identifier: AGPL-3.0-or-later
   Model for win-ntfs-mft: NTFS MFT records, resident vs non-resident data (runs of clusters), alternate data streams.
   An explorer: the state is a pure function of the params (SPEC.md). The params describe a fixed story told in order:
   1. create the file with `size` bytes in its unnamed $DATA stream, 2. add the named stream `ads`, 3. append 4 KiB
   `grows` times. Each event decides, for the stream it writes, resident (inside the record) or not (runs of clusters).
   Pure: no DOM, no Math.random, no Date, no timers. State is plain JSON, no strings meant for people (names of files,
   streams and metafiles are data).
   The page loads this as a classic script (window.SimLogic); node tests require() it. */
(function (root) {
  'use strict';

  // ── fixed numbers ──

  var CLUSTER = 4096;           // default NTFS cluster (Microsoft Learn, NTFS overview: "4 KB (default size)")
  var GROW = 4096;              // one press of "+4 KiB"
  var MAX_GROWS = 8;
  var USER_RECORD = 64;         // the file's record number: an example (records 0–15 are reserved, SPEC rule 2)

  // Bytes a record spends before the $DATA attributes: record header, $STANDARD_INFORMATION, $FILE_NAME and the end
  // marker. A MODEL APPROXIMATION (SPEC rule 4): the real figure depends on the name length and on other attributes.
  // Chosen so that the unnamed stream fits up to 700 B in a 1 KiB record (1024 − 300 − 24 = 700).
  var OTHER_ATTRS = 300;
  var RES_HEADER = 24;          // a resident attribute's header (model)
  var NONRES_HEADER = 64;       // a non-resident attribute's header (model)
  var RUN_BYTES = 8;            // one run (mapping pair) in the record (model; real pairs are variable length)

  // Rule 1–2: the reserved metafile records (Microsoft, Windows 2000 Resource Kit, Table 17.7).
  var METAFILES = [
    { rec: 0, name: '$MFT' }, { rec: 1, name: '$MFTMirr' }, { rec: 2, name: '$LogFile' }, { rec: 3, name: '$Volume' },
    { rec: 4, name: '$AttrDef' }, { rec: 5, name: '.' }, { rec: 6, name: '$Bitmap' }, { rec: 7, name: '$Boot' },
    { rec: 8, name: '$BadClus' }, { rec: 9, name: '$Secure' }, { rec: 10, name: '$UpCase' }, { rec: 11, name: '$Extend' }
  ];
  var RESERVED = { from: 12, to: 15 };

  // The named streams the page offers. Zone.Identifier's content is the MS-FSCC form; its size counts CR LF line ends.
  var ZONE_TEXT = '[ZoneTransfer]\r\nZoneId=3\r\n';
  var STREAMS = {
    none: null,
    zone: { name: 'Zone.Identifier', size: ZONE_TEXT.length, text: ZONE_TEXT },
    big: { name: 'blob', size: 5 * 1024 * 1024 }
  };

  // The volume's free space: the clusters other files and the metafiles hold (model). `contiguous`: everything from
  // cluster 100 on is free. `fragmented`: only 100–101, 340 and 512 on are free.
  var VOLUME_CLUSTERS = 262144;   // a 1 GiB volume of 4 KiB clusters
  var LAYOUTS = {
    contiguous: [{ lcn: 0, len: 100 }],
    fragmented: [{ lcn: 0, len: 100 }, { lcn: 102, len: 238 }, { lcn: 341, len: 171 }]
  };

  var defaults = { size: 100, grows: 0, ads: 'none', recordSize: 1024, free: 'contiguous' };

  // ── helpers ──

  /** Rule 5: clusters a non-resident stream of `size` bytes needs, ⌈size / cluster⌉. */
  function clustersFor(size, cluster) { return Math.ceil(size / (cluster || CLUSTER)); }

  /** Bytes of a stream's name in the record: UTF-16, two bytes a character (model: no padding). */
  function nameBytes(name) { return 2 * name.length; }

  /** Rule 4: bytes a stream takes in the record when its content lives there. */
  function residentCost(st) { return RES_HEADER + nameBytes(st.name) + st.size; }

  /** Bytes a non-resident stream takes in the record: its header and its runs. */
  function nonResidentCost(st) { return NONRES_HEADER + nameBytes(st.name) + RUN_BYTES * st.runs.length; }

  function cost(st) { return st.resident ? residentCost(st) : nonResidentCost(st); }

  function usedBytes(streams, except) {
    var u = OTHER_ATTRS;
    streams.forEach(function (s) { if (s !== except) u += cost(s); });
    return u;
  }

  function isUsedByOthers(layout, lcn) {
    for (var i = 0; i < layout.length; i++) if (lcn >= layout[i].lcn && lcn < layout[i].lcn + layout[i].len) return true;
    return false;
  }

  /** Who holds cluster `lcn`: { stream index } for this file's streams, 'other', or 'free'. */
  function ownerAt(state, lcn) {
    for (var k = 0; k < state.streams.length; k++) {
      var runs = state.streams[k].runs;
      for (var r = 0; r < runs.length; r++) if (lcn >= runs[r].lcn && lcn < runs[r].lcn + runs[r].len) return k;
    }
    return isUsedByOthers(LAYOUTS[state.free], lcn) ? 'other' : 'free';
  }

  /** Rule 7: take `n` clusters, the lowest free ones in order, for stream `st`. A cluster right after the stream's last
      run extends that run; any other starts a new run. Mutates the stream and the taken set. */
  function allocate(st, n, taken, layout) {
    var lcn = 0;
    while (n > 0) {
      if (lcn >= VOLUME_CLUSTERS) throw new Error('volume full');
      if (!isUsedByOthers(layout, lcn) && !taken[lcn]) {
        taken[lcn] = true;
        var last = st.runs[st.runs.length - 1];
        if (last && last.lcn + last.len === lcn) last.len++;
        else st.runs.push({ lcn: lcn, len: 1 });
        st.allocated.push(lcn);
        n--;
      }
      lcn++;
    }
  }

  /** Rule 4–5: write stream `st` at its new size. Stays resident when its content fits the record's free space after
      every other attribute; else it moves out to runs of clusters. A non-resident stream that grows takes more
      clusters. (Shrinking is not modelled: see SPEC, open question.) */
  function write(state, st, taken, layout) {
    st.changed = true;
    if (st.resident) {
      if (usedBytes(state.streams, st) + residentCost(st) <= state.recordSize) return;
      st.resident = false;
      st.movedOut = true;
    }
    var need = clustersFor(st.size, state.clusterSize) - st.allocated.length;
    if (need > 0) allocate(st, need, taken, layout);
  }

  function newStream(name, size, text) {
    return { name: name, size: size, text: text || null, resident: true, runs: [], allocated: [], movedOut: false, changed: false };
  }

  // ── the model ──

  function normalise(p) {
    var q = Object.assign({}, defaults, p);
    q.size = Number(q.size);
    q.grows = Math.max(0, Math.min(MAX_GROWS, Math.round(Number(q.grows) || 0)));
    q.recordSize = Number(q.recordSize) === 4096 ? 4096 : 1024;
    if (!(q.ads in STREAMS)) q.ads = 'none';
    if (!(q.free in LAYOUTS)) q.free = 'contiguous';
    return q;
  }

  /** The file's name, from the story the params tell (data, not words). */
  function fileName(p) {
    if (p.ads === 'zone') return 'setup.exe';
    if (p.size >= 1048576) return 'video.mp4';
    if (p.size >= 10000) return 'slika.png';
    return 'bilj.txt';
  }

  /** The whole state for params p (rules 1–7). */
  function compute(params) {
    var p = normalise(params);
    var layout = LAYOUTS[p.free];
    var state = {
      recordSize: p.recordSize, clusterSize: CLUSTER, record: USER_RECORD, name: fileName(p), free: p.free,
      size0: p.size, grows: p.grows, ads: p.ads,
      streams: [], events: []
    };
    var taken = {};

    // 1. create: the unnamed $DATA stream
    var data = newStream('', p.size);
    state.streams.push(data);
    write(state, data, taken, layout);
    state.events.push({ kind: 'create', resident: data.resident });

    // 2. the named stream
    var ads = STREAMS[p.ads];
    if (ads) {
      var named = newStream(ads.name, ads.size, ads.text);
      state.streams.push(named);
      write(state, named, taken, layout);
      state.events.push({ kind: 'ads', resident: named.resident });
    }

    // 3. append 4 KiB, grows times
    for (var g = 0; g < p.grows; g++) {
      var wasResident = data.resident;
      data.size += GROW;
      write(state, data, taken, layout);
      state.events.push({ kind: 'grow', resident: data.resident, movedOut: wasResident && !data.resident });
    }

    // derived numbers
    state.streams.forEach(function (s) {
      s.bytesInRecord = cost(s);
      s.clusters = s.resident ? 0 : s.allocated.length;
      delete s.changed;
    });
    state.recordUsed = usedBytes(state.streams, null);
    state.recordFree = state.recordSize - state.recordUsed;
    state.otherAttrs = OTHER_ATTRS;
    state.explorerSize = data.size;               // rule 6: Explorer and dir show the unnamed stream only
    state.dirR = state.streams.map(function (s) { return { name: s.name, size: s.size }; });   // rule 6: dir /r, all
    state.clustersUsed = state.streams.reduce(function (n, s) { return n + s.clusters; }, 0);
    state.bytesOnDisk = state.clustersUsed * CLUSTER;
    state.allBytes = state.streams.reduce(function (n, s) { return n + s.size; }, 0);
    return state;
  }

  function initial(p) { return compute(p); }

  // ── for the page: the cluster strip, compressed (pure) ──

  /** The clusters worth drawing: around each run of the file, with long stretches folded into one "…" cell.
      Returns [{ lcn, owner }] for real clusters and [{ gap: [from, to], owner }] for a fold; owner is a stream index,
      'other', 'free' or 'mixed'. A run of up to `whole` clusters is drawn in full; a longer one as its first two
      clusters, a fold and its last. `pad` clusters (default 2) either side of each run are kept, so a run's neighbours
      show. */
  function strip(state, whole, pad) {
    whole = whole || 12;
    pad = pad == null ? 2 : pad;
    var keep = {};
    var runs = [];
    state.streams.forEach(function (s) { s.runs.forEach(function (r) { runs.push(r); }); });
    if (!runs.length) { for (var a = 97; a <= 103; a++) keep[a] = true; }
    runs.forEach(function (r) {
      var end = r.lcn + r.len - 1;
      for (var b = 1; b <= pad; b++) if (r.lcn - b >= 0) keep[r.lcn - b] = true;
      if (r.len <= whole) for (var i = r.lcn; i <= end; i++) keep[i] = true;
      else { keep[r.lcn] = true; keep[r.lcn + 1] = true; keep[end] = true; }
      for (var e = 1; e <= pad; e++) keep[end + e] = true;
    });
    var lcns = Object.keys(keep).map(Number).sort(function (x, y) { return x - y; });
    var out = [];
    for (var j = 0; j < lcns.length; j++) {
      if (j > 0 && lcns[j] - lcns[j - 1] > 1) {
        var from = lcns[j - 1] + 1, to = lcns[j] - 1;
        if (from === to) out.push({ lcn: from, owner: ownerAt(state, from) });
        else out.push({ gap: [from, to], owner: foldOwner(state, from, to) });
      }
      out.push({ lcn: lcns[j], owner: ownerAt(state, lcns[j]) });
    }
    return out;
  }

  function foldOwner(state, from, to) {
    var first = ownerAt(state, from);
    // runs and layout blocks are intervals: checking each boundary inside the fold is enough
    var points = [to];
    state.streams.forEach(function (s) { s.runs.forEach(function (r) { points.push(r.lcn, r.lcn + r.len - 1, r.lcn + r.len); }); });
    LAYOUTS[state.free].forEach(function (b) { points.push(b.lcn, b.lcn + b.len - 1, b.lcn + b.len); });
    for (var i = 0; i < points.length; i++) {
      var x = points[i];
      if (x >= from && x <= to && ownerAt(state, x) !== first) return 'mixed';
    }
    return first;
  }

  // ── for the page: what changed between two states (pure) ──

  /** Stream indexes whose residency, size or runs differ, and clusters this file holds now and did not before. */
  function changes(prev, next) {
    if (!prev) return { streams: [], clusters: [], record: false };
    var streams = [];
    next.streams.forEach(function (s, k) {
      var o = prev.streams[k];
      if (!o || o.name !== s.name || o.resident !== s.resident || o.size !== s.size || JSON.stringify(o.runs) !== JSON.stringify(s.runs)) streams.push(k);
    });
    var had = {};
    prev.streams.forEach(function (s) { s.allocated.forEach(function (l) { had[l] = true; }); });
    var clusters = [];
    next.streams.forEach(function (s) { s.allocated.forEach(function (l) { if (!had[l]) clusters.push(l); }); });
    clusters.sort(function (x, y) { return x - y; });
    var record = streams.length > 0 || prev.streams.length !== next.streams.length || prev.recordSize !== next.recordSize;
    return { streams: streams, clusters: clusters, record: record };
  }

  // ── for the page: which caption (pure; the words are in strings.js) ──

  function captionKey(state) {
    var d = state.streams[0];
    var main;
    if (d.resident) main = 'cRes';
    else if (d.movedOut && state.grows > 0 && state.events[0].resident) main = 'cGrew';
    else if (d.runs.length > 1) main = 'cRuns';
    else main = 'cRun';
    var note = null;
    if (state.ads === 'zone') note = state.streams[1].resident ? 'nZone' : 'nZoneOut';
    else if (state.ads === 'big') note = state.streams[1].resident ? 'nBigIn' : 'nBig';
    return { main: main, note: note };
  }

  var presets = [
    { id: 'small', params: { size: 100, grows: 0, ads: 'none', recordSize: 1024, free: 'contiguous' } },
    { id: 'large', params: { size: 10000, grows: 0, ads: 'none', recordSize: 1024, free: 'contiguous' } },
    { id: 'grow', params: { size: 600, grows: 1, ads: 'none', recordSize: 1024, free: 'contiguous' } },
    { id: 'mark-of-web', params: { size: 1048576, grows: 0, ads: 'zone', recordSize: 1024, free: 'contiguous' } },
    { id: 'hidden-size', params: { size: 1024, grows: 0, ads: 'big', recordSize: 1024, free: 'contiguous' } },
    { id: 'fragmented', params: { size: 10000, grows: 4, ads: 'none', recordSize: 1024, free: 'fragmented' } },
    { id: 'big-record', params: { size: 2048, grows: 0, ads: 'none', recordSize: 4096, free: 'contiguous' } }
  ];

  var logic = {
    defaults: defaults,
    initial: initial,
    compute: compute,
    presets: presets,
    strip: strip,
    changes: changes,
    captionKey: captionKey,
    clustersFor: clustersFor,
    residentCost: residentCost,
    ownerAt: ownerAt,
    METAFILES: METAFILES,
    RESERVED: RESERVED,
    LAYOUTS: LAYOUTS,
    STREAMS: STREAMS,
    SIZES: [100, 600, 1024, 2048, 10000, 1048576],
    CLUSTER: CLUSTER,
    GROW: GROW,
    MAX_GROWS: MAX_GROWS,
    OTHER_ATTRS: OTHER_ATTRS,
    RES_HEADER: RES_HEADER,
    USER_RECORD: USER_RECORD
  };

  if (typeof module === 'object' && module.exports) module.exports = logic;
  else root.SimLogic = logic;
})(typeof window !== 'undefined' ? window : globalThis);
