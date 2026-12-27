'use strict';
/* 省力：碰撞名單每一格只整理一次。每隻企鵝、每次轉彎都會問，問幾十次答案都一樣 */
{ const P = Sim.prototype, o = P.cols; P.cols = function () { if (this._cT === this.time && this._cS === this.s && this._cL) return this._cL; this._cT = this.time; this._cS = this.s; return this._cL = o.call(this); }; }
