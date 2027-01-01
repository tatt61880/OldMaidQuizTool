# ババ抜きワードクイズ 支援ツール

同じ文字を前から2つずつ取り除き、残った文字を調べるツールです。入力内容はブラウザ内で処理します。

[ババ抜きワードクイズ 支援ツールを開く](https://tatt61880.github.io/OldMaidQuizTool/)

## 使い方

「例を入力」を押すと「ばばぬき」から2つの「ば」を取り除き、「ぬき」が残ります。
「結果をコピー」を押すと、次の2行をコピーできます。括弧内はペアを取り除く前の文字数です。

```text
#ババ抜きワードクイズ
ぬき(4)
```

- 奇数回出た文字は最後の1つが残ります。たとえば「あいああ」は、1文字目と3文字目の「あ」を取り除くので「いあ」になります。
- 絵文字や結合文字はひとまとまりで数えます。ひらがなとカタカナ、全角と半角、大文字と小文字は区別します。
- 「空白・改行を除く」をオンにすると、空白や改行は元の文字数にも含めません。「文字ごとの内訳」で出現数とペア数を確認できます。

## 作者欄のロゴ

[X](https://about.x.com/ja/who-we-are/brand-toolkit)、[Bluesky](https://bsky.social/about/support/icons)、[GitHub](https://brand.github.com/foundations/logo) のロゴの権利は各社に帰属します。

## 開発

[index.html](index.html) を `Intl.Segmenter` 対応のブラウザで開いて動作を確認できます。ビルドは不要です。

[文字の集計とコピー用テキストの生成](src/quiz.js) と [画面表示・コピー操作](src/main.js) を分けています。
`npm test` で [文字の数え方と出力形式](tests/quiz.test.cjs) を確認できます。

```
npm ci
npm test
npm run lint
```

`npm run lint` はHTMLを検証し、JavaScriptとCSSを自動修正・整形します。`npm run lint:fix` ではHTMLの検証を省きます。
`npm run lint:check` はファイルを書き換えずに検査します。GitHub Pages には、整形チェックを含む検査に合格したコミットだけを公開します。
[GitHub Actions](.github/workflows/pages-hash.yml) では、テストとチェックの後に `index.html`、`src/`、`css/`、`images/` を公開用にコピーします。公開するファイルをほかの場所に追加したときは、コピー対象も更新してください。

公開版のヘッダーには、配信用のHTMLを生成した日付を日本時間で表示します。日付にマウスを合わせるかタップすると、時刻も確認できます。ローカル版は `LOCAL` と表示します。
