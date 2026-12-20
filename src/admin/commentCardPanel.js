import { esc, toast } from './adminUi.js';
import { drawCard, reelFrame } from './commentCard.js';
import ownIcon from '../../public/icon-192.png';

/**
 * コメントのカードの部品（コメントの依頼タブの詳細）：Instagram と同じ見た目で出し、リールに重ねる画像にする。
 * 画像は端末の中で作るだけで、どこにも送らない。選んだアイコンも保存しない（閉じると消える）。
 */
const SWITCHES = [['dark', '黒い地'], ['name', '名前を出す'], ['footer', '日時・いいねの行'], ['reply', '自分の返信も出す']];

const loadImage = (url) => new Promise((ok, ng) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => ng(new Error('画像を読み込めませんでした'));
  img.src = url;
});

export class CommentCard {
  constructor() {
    this.opt = { dark: true, name: true, footer: false, reply: false };
    this.icons = new Map(); // コメントの ID → 選んだアイコン
    this.own = null;
  }

  html(x, replies) {
    const mine = replies.some((r) => r.is_own);
    const said = `${this.opt.name ? `${x.username} ` : ''}${x.body}`;
    return `<div class="ad-cc"><canvas id="ad-cc" role="img" aria-label="${esc(said)}"></canvas></div>
      <p class="ad-warn" id="ad-cc-cut" hidden>長いので、終わりを省いて「…」にしています。</p>
      <div class="ad-cc-opts" id="ad-cc-opts">${SWITCHES.filter(([k]) => k !== 'reply' || mine).map(([k, t]) => `<label><input type="checkbox" data-cc="${k}" ${this.opt[k] ? 'checked' : ''}>${t}</label>`).join('')}</div>
      <div class="ad-acts"><button id="ad-cc-save" class="primary">画像を保存</button><button id="ad-cc-full">全画面で出す</button>
        <button id="ad-cc-pick">アイコンを選ぶ</button><input id="ad-cc-file" type="file" accept="image/*" hidden></div>
      <p class="ad-note">保存するのは、そのまま動画に重ねられる透明の画像（1080×1920）です。全画面はスクリーンショット用で、押すと閉じます。名前を出すときは、投稿した人に一言伝えてください。</p>`;
  }

  bind(root, x, replies) {
    const $ = (id) => root.querySelector(`#${id}`);
    const view = $('ad-cc');
    if (!view) return;
    const draw = () => {
      const rows = [x, ...(this.opt.reply ? replies.filter((r) => r.is_own) : [])].map((r) => ({ ...r, icon: r.is_own ? this.own : this.icons.get(x.id) }));
      const { canvas, cut } = drawCard(rows, this.opt);
      view.width = canvas.width;
      view.height = canvas.height;
      view.getContext('2d').drawImage(canvas, 0, 0);
      $('ad-cc-cut').hidden = !cut;
      return canvas;
    };
    draw();
    if (!this.own) {
      loadImage(ownIcon).then((img) => {
        this.own = img;
        if (view.isConnected) draw();
      }, () => {});
    }
    $('ad-cc-opts').addEventListener('change', (e) => {
      this.opt[e.target.dataset.cc] = e.target.checked;
      draw();
    });
    $('ad-cc-pick').addEventListener('click', () => $('ad-cc-file').click());
    $('ad-cc-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      try {
        this.icons.set(x.id, await loadImage(url));
        if (view.isConnected) draw();
      } catch (err) {
        toast(err.message, 'error');
      } finally {
        URL.revokeObjectURL(url);
        e.target.value = '';
      }
    });
    $('ad-cc-full').addEventListener('click', () => this._full(draw()));
    $('ad-cc-save').addEventListener('click', () => this._save(reelFrame(draw()), x.id));
  }

  /** スクリーンショット用：カードと同じ色の地だけの画面に、カードを大きく出す */
  _full(card) {
    const box = document.createElement('dialog');
    box.className = 'ad-cc-full';
    box.style.background = this.opt.dark ? '#212328' : '#ffffff';
    box.setAttribute('aria-label', 'コメントのカード（押すと閉じます）');
    box.append(card);
    box.addEventListener('click', () => box.close());
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
  }

  /** 名前の先頭 shot- は、リポジトリに入れない決まり（.gitignore）に合わせたもの */
  async _save(canvas, id) {
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
    if (!blob) return toast('画像を作れませんでした。', 'error');
    const file = new File([blob], `shot-comment-${id}.png`, { type: 'image/png' });
    // スマホは共有シートから「画像を保存」を選ぶと写真に入る
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        return await navigator.share({ files: [file] });
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    toast('画像を保存しました。');
  }
}
