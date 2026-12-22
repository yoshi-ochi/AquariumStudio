/**
 * モデル再生成待ちの保存先（Supabase の model_redo 表。supabase/model_redo.sql）。
 * 表がまだ無い（SQL 未実行）ときはこのブラウザの localStorage に退避し、Claude からは読めないことを知らせる。
 */
const LS = 'aq-model-redo';
const readLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(LS) ?? '[]');
  } catch {
    return [];
  }
};

export class RedoStore {
  constructor(sb) {
    this.sb = sb;
    this.items = null; // [{ id, name, memo, requested_at }]
    this.local = !sb; // true：Supabase に保存できていない
    this.error = '';
  }

  async load() {
    this.local = !this.sb;
    if (this.sb) {
      const r = await this.sb.from('model_redo').select('id,name,memo,requested_at').order('requested_at');
      if (r.error) (this.local = true), (this.error = r.error.message);
      else (this.items = r.data), (this.error = '');
    }
    if (this.local) this.items = readLocal();
    return this.items;
  }

  _saveLocal() {
    localStorage.setItem(LS, JSON.stringify(this.items));
  }

  /** list: [{ id, name }]。すでにあるものは変えない */
  async add(list) {
    const have = new Set(this.items.map((x) => x.id));
    const rows = list.filter((x) => !have.has(x.id)).map((x) => ({ id: x.id, name: x.name, memo: '', requested_at: new Date().toISOString() }));
    if (!rows.length) return 0;
    if (!this.local) {
      const r = await this.sb.from('model_redo').upsert(rows.map(({ id, name }) => ({ id, name })));
      if (r.error) throw new Error(r.error.message);
    }
    this.items = [...this.items, ...rows];
    if (this.local) this._saveLocal();
    return rows.length;
  }

  async remove(id) {
    if (!this.local) {
      const r = await this.sb.from('model_redo').delete().eq('id', id);
      if (r.error) throw new Error(r.error.message);
    }
    this.items = this.items.filter((x) => x.id !== id);
    if (this.local) this._saveLocal();
  }

  async setMemo(id, memo) {
    if (!this.local) {
      const r = await this.sb.from('model_redo').update({ memo }).eq('id', id);
      if (r.error) throw new Error(r.error.message);
    }
    const it = this.items.find((x) => x.id === id);
    if (it) it.memo = memo;
    if (this.local) this._saveLocal();
  }
}
