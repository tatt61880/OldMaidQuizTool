(function () {
  'use strict';

  let segmenter;

  function analyze(input, { ignoreWhitespace = false } = {}) {
    segmenter ??= new Intl.Segmenter('ja', { granularity: 'grapheme' });
    let inputCount = 0;
    const remaining = new Map();
    const counts = new Map();
    let ignoredCount = 0;

    for (const { segment } of segmenter.segment(input)) {
      if (ignoreWhitespace && /^\s+$/u.test(segment)) {
        ignoredCount++;
        continue;
      }
      // 表示する文字は保ち、濁点などの等価な表現だけを照合時にそろえる。
      const key = segment.normalize('NFC');
      inputCount++;
      const entry = counts.get(key) ?? { character: segment, count: 0 };
      entry.count++;
      counts.set(key, entry);
      // 偶数回でペアにし、奇数回で末尾に追加すると、最後の出現順と表記を保てる。
      if (entry.count % 2 === 0) remaining.delete(key);
      else remaining.set(key, segment);
    }

    return {
      inputCount,
      ignoredCount,
      remainingCount: remaining.size,
      pairCount: (inputCount - remaining.size) / 2,
      resultText: Array.from(remaining.values()).join(''),
      entries: Array.from(counts.values(), ({ character, count }) => ({
        character,
        count,
        pairs: Math.floor(count / 2),
        remaining: count % 2,
      })),
    };
  }

  function formatShareText(result) {
    return `#ババ抜きワードクイズ\n${result.resultText}(${result.inputCount})`;
  }

  const api = { analyze, formatShareText };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    window.OldMaidQuiz = api;
  }
})();
