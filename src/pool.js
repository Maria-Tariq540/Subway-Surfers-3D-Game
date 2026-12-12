/**
 * Generic object pool to recycle Three.js objects without runtime allocations.
 */
export class ObjectPool {
  constructor(factory, initialSize = 0) {
    this._factory = factory;
    this._inactive = [];
    this.active = [];

    for (let i = 0; i < initialSize; i++) {
      const item = this._factory();
      if (item.mesh) {
        item.mesh.visible = false;
      }
      this._inactive.push(item);
    }
  }

  acquire() {
    const item = this._inactive.length > 0 ? this._inactive.pop() : this._factory();
    if (item.mesh) {
      item.mesh.visible = true;
    }
    this.active.push(item);
    return item;
  }

  releaseAt(index) {
    const item = this.active[index];
    if (!item) return;

    if (item.mesh) {
      item.mesh.visible = false;
    }

    const lastIdx = this.active.length - 1;
    if (index !== lastIdx) {
      this.active[index] = this.active[lastIdx];
    }
    this.active.pop();
    this._inactive.push(item);
  }

  releaseAll() {
    while (this.active.length > 0) {
      this.releaseAt(this.active.length - 1);
    }
  }
}
