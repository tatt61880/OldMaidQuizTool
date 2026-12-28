(function () {
  'use strict';

  const input = document.getElementById('input-text');
  const ignoreWhitespace = document.getElementById('ignore-whitespace');
  const copyButton = document.getElementById('clip-result');
  const clearButton = document.getElementById('clear-input');
  const exampleButton = document.getElementById('use-example');
  const shareText = document.getElementById('share-text');
  const status = document.getElementById('copy-status');
  const breakdown = document.getElementById('breakdown');
  const breakdownBody = document.getElementById('breakdown-body');
  const summary = document.getElementById('result-summary');
  let currentResult;
  let revision = 0;
  let copying = false;

  if (typeof Intl.Segmenter !== 'function') {
    document.getElementById('browser-error').hidden = false;
    input.disabled = true;
    ignoreWhitespace.disabled = true;
    exampleButton.disabled = true;
    return;
  }

  const undoButton = document.getElementById('undo-input');
  let previousInput = null;
  function clearUndo() {
    previousInput = null;
    undoButton.hidden = true;
  }
  input.addEventListener('input', (event) => {
    if (previousInput !== null && event.inputType === 'historyUndo') return undoReplacement();
    clearUndo();
    update();
  });
  ignoreWhitespace.addEventListener('change', update);
  function replaceInput(value) {
    if (input.value !== value) {
      previousInput = input.value;
      undoButton.hidden = false;
      input.value = value;
      update();
    }
    input.focus();
  }
  clearButton.addEventListener('click', () => replaceInput(''));
  exampleButton.addEventListener('click', () => replaceInput('ばばぬき'));
  function undoReplacement() {
    if (previousInput === null) return;
    input.value = previousInput;
    clearUndo();
    update();
    input.focus();
  }

  // ボタンで置き換えた直後の1回だけ、入力欄の取り消し操作でも元の文字列を復元する。
  undoButton.addEventListener('click', undoReplacement);
  input.addEventListener('keydown', (event) => {
    if (previousInput === null || event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return;
    event.preventDefault();
    undoReplacement();
  });
  input.addEventListener('beforeinput', (event) => {
    if (previousInput === null || event.inputType !== 'historyUndo' || !event.cancelable || event.defaultPrevented) return;
    event.preventDefault();
    undoReplacement();
  });
  copyButton.addEventListener('click', copyResult);
  breakdown.addEventListener('toggle', () => {
    if (breakdown.open) renderBreakdown();
  });
  // 履歴移動時には pageshow の直後にフォームが復元されることがある。
  window.addEventListener('pageshow', () => setTimeout(update, 0));
  function update() {
    revision++;
    currentResult = window.OldMaidQuiz.analyze(input.value, {
      ignoreWhitespace: ignoreWhitespace.checked,
    });
    const { inputCount, pairCount, remainingCount, resultText, joinedCount, ignoredCount } = currentResult;
    const hasInput = inputCount > 0;

    document.getElementById('input-count').textContent = inputCount;
    document.getElementById('pair-count').textContent = pairCount;
    document.getElementById('remaining-count').textContent = remainingCount;
    document.getElementById('ignored-count').textContent = ignoredCount > 0 ? `空白・改行 ${ignoredCount}文字を除いて計算しています。` : '';
    const output = document.getElementById('remaining-text');
    output.textContent = hasInput ? (remainingCount ? resultText : 'すべてペアになりました') : '文字を入力してください';
    output.classList.toggle('is-message', !remainingCount);
    const note = document.getElementById('whitespace-note');
    // 絵文字の一部（接合子など）を取り出さずに、元の文字の単位で調べる。
    note.hidden = !currentResult.entries.some((entry) => entry.remaining && invisibleCharacters.test(entry.character));
    if (!note.hidden)
      note.textContent = /^\s+$/u.test(resultText)
        ? '空白・改行だけが残っています。文字ごとの内訳で確認できます。'
        : '見えにくい文字が残っています。文字ごとの内訳で確認できます。';
    document.getElementById('joined-note').textContent =
      joinedCount === remainingCount
        ? ''
        : `残った${remainingCount}文字をつなげて数え直すと${joinedCount}文字になります。元の区切りは「文字ごとの内訳」で確認できます。`;
    summary.textContent = hasInput ? `${inputCount}文字から${pairCount}ペアを取り除き、${remainingCount}文字が残りました。` : '';
    shareText.value = hasInput ? window.OldMaidQuiz.formatShareText(currentResult) : '';
    copyButton.disabled = !hasInput || copying;
    clearButton.disabled = input.value.length === 0;
    status.textContent = '';
    status.classList.remove('is-error');
    if (breakdown.open) renderBreakdown();
  }

  const characterNames = new Map([
    [' ', '半角スペース'],
    ['\u3000', '全角スペース'],
    ['\n', '改行'],
    ['\r', '改行'],
    ['\r\n', '改行'],
    ['\t', 'タブ'],
    ['\u00a0', '改行しないスペース'],
    ['\u200b', 'ゼロ幅スペース'],
    ['\u200c', 'ゼロ幅非接合子'],
    ['\u200d', 'ゼロ幅接合子'],
    ['\u2060', '単語結合子'],
    ['\u2800', '点字の空白'],
    ['\ufeff', 'ゼロ幅改行なしスペース'],
  ]);

  const invisibleCharacters = /^[\u2800\p{White_Space}\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}\p{M}]+$/u;
  function describeCharacter(character, hasVariant) {
    const name = characterNames.get(character);
    const invisible = invisibleCharacters.test(character);
    // 1文字ずつでは独立していても、残った2文字が国旗などになることがある。
    const regional = /^\p{Regional_Indicator}$/u.test(character);
    if (!name && !invisible && !regional && !hasVariant) return character;
    const points = Array.from(character, (c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
    return (name ?? (invisible ? '不可視文字・結合文字' : character)) + ' (' + points.join(' ') + ')';
  }

  function renderBreakdown() {
    const fragment = document.createDocumentFragment();
    const variants = window.OldMaidQuiz.findVariants(currentResult.entries);
    for (const entry of currentResult.entries) {
      const row = document.createElement('tr');
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = describeCharacter(entry.character, variants.has(entry.character));
      row.append(heading);
      for (const value of [entry.count, entry.pairs, entry.remaining]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }
      if (entry.remaining) row.classList.add('has-remaining');
      fragment.append(row);
    }
    breakdownBody.replaceChildren(fragment);
    document.getElementById('breakdown-table').hidden = currentResult.inputCount === 0;
    document.getElementById('breakdown-empty').hidden = currentResult.inputCount > 0;
  }

  update();

  async function copyResult() {
    if (!shareText.value || copying) return;
    const text = shareText.value;
    const copiedRevision = revision;
    const previousFocus = document.activeElement;
    copying = true;
    copyButton.disabled = true;
    status.textContent = '';
    status.classList.remove('is-error');
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      // 非HTTPS環境やClipboard APIが使えない環境では、選択したテキストをコピーする。
      if (copiedRevision === revision) {
        shareText.focus();
        shareText.select();
        shareText.setSelectionRange(0, shareText.value.length);
        try {
          copied = document.execCommand('copy');
        } catch {
          // この方法も使えなければ、選択状態のまま手動コピーを案内する。
        }
      }
    } finally {
      copying = false;
      copyButton.disabled = currentResult.inputCount === 0;
    }
    if (copiedRevision !== revision) return;
    if (copied && document.activeElement === shareText) previousFocus?.focus({ preventScroll: true });
    status.textContent = copied ? 'コピーしました。' : '自動コピーができませんでした。選択された結果を手動でコピーしてください。';
    status.classList.toggle('is-error', !copied);
  }
})();
