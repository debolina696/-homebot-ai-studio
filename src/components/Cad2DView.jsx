import React, { useState } from 'react';
import { Grid, Plus, Trash2, RotateCw, Maximize2 } from 'lucide-react';

export default function Cad2DView({ products, onAddToCart }) {
  const [roomW, setRoomW] = useState(18);
  const [roomH, setRoomH] = useState(14);
  const [placed, setPlaced] = useState([
    { uid: 'p1', product: products[0], x: 3, y: 2, rotated: false },
    { uid: 'p2', product: products[1], x: 5, y: 6, rotated: false }
  ]);

  const scale = 32; // px per ft

  const addProductToCad = (product) => {
    setPlaced((prev) => [
      ...prev,
      {
        uid: `cad_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        product,
        x: 1,
        y: 1,
        rotated: false
      }
    ]);
  };

  const moveItem = (uid, dx, dy) => {
    setPlaced((prev) =>
      prev.map((item) =>
        item.uid === uid
          ? { ...item, x: Math.max(0, Math.min(roomW - 2, item.x + dx)), y: Math.max(0, Math.min(roomH - 2, item.y + dy)) }
          : item
      )
    );
  };

  const rotateItem = (uid) => {
    setPlaced((prev) => prev.map((item) => (item.uid === uid ? { ...item, rotated: !item.rotated } : item)));
  };

  const removeItem = (uid) => {
    setPlaced((prev) => prev.filter((item) => item.uid !== uid));
  };

  const totalCost = placed.reduce((s, p) => s + Number(p.product?.price || 0), 0);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="bg-[#070d17] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#BA7517]/20 flex items-center justify-center">
            <Grid className="w-5 h-5 text-[#BA7517]" />
          </div>
          <div>
            <h2 className="font-extrabold text-lg">2D CAD Room Blueprint Studio</h2>
            <p className="text-xs text-slate-300">Plan exact furniture dimensions (ft) before ordering</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5">
            Width (ft):
            <input
              type="number"
              min={8}
              max={40}
              value={roomW}
              onChange={(e) => setRoomW(Number(e.target.value) || 12)}
              className="w-14 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white"
            />
          </label>
          <label className="flex items-center gap-1.5">
            Length (ft):
            <input
              type="number"
              min={8}
              max={40}
              value={roomH}
              onChange={(e) => setRoomH(Number(e.target.value) || 12)}
              className="w-14 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white"
            />
          </label>
          <div className="bg-white/10 px-3 py-1.5 rounded-lg font-bold text-[#BA7517]">
            Est: ₹{totalCost.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Blueprint Canvas */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 overflow-auto shadow-sm">
          <div
            className="relative border-2 border-slate-800 bg-[#0b1526] mx-auto"
            style={{
              width: roomW * scale,
              height: roomH * scale,
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: `${scale}px ${scale}px`
            }}
          >
            {placed.map((item) => {
              if (!item.product) return null;
              const d = item.product.dimensions || { length: 4, width: 3 };
              const w = (item.rotated ? d.width : d.length) * scale;
              const h = (item.rotated ? d.length : d.width) * scale;
              return (
                <div
                  key={item.uid}
                  style={{
                    left: item.x * scale,
                    top: item.y * scale,
                    width: w,
                    height: h,
                    backgroundColor: `${item.product.cadColor || '#BA7517'}cc`
                  }}
                  className="absolute rounded-md border border-white/80 text-white p-1.5 flex flex-col justify-between shadow-lg select-none"
                >
                  <div className="text-[10px] font-bold leading-tight truncate">{item.product.title}</div>
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex gap-0.5">
                      <button onClick={() => moveItem(item.uid, -1, 0)} className="px-1 bg-black/30 rounded text-[10px]">←</button>
                      <button onClick={() => moveItem(item.uid, 1, 0)} className="px-1 bg-black/30 rounded text-[10px]">→</button>
                      <button onClick={() => moveItem(item.uid, 0, -1)} className="px-1 bg-black/30 rounded text-[10px]">↑</button>
                      <button onClick={() => moveItem(item.uid, 0, 1)} className="px-1 bg-black/30 rounded text-[10px]">↓</button>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => rotateItem(item.uid)} title="Rotate" className="p-0.5 bg-black/30 rounded">
                        <RotateCw className="w-3 h-3" />
                      </button>
                      <button onClick={() => removeItem(item.uid)} title="Remove" className="p-0.5 bg-red-600/80 rounded">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 mt-3 text-center flex items-center justify-center gap-1.5">
            <Maximize2 className="w-3.5 h-3.5" />
            Grid: 1 square = 1 ft × 1 ft • Total Room Area: {roomW * roomH} sq.ft
          </p>
        </div>

        {/* Add Items Panel */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col max-h-[540px]">
          <h3 className="font-extrabold text-sm text-slate-900 mb-3">Catalog Items for CAD</h3>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {products.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{p.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {p.dimensions?.length || 4}×{p.dimensions?.width || 3} ft • ₹{Number(p.price).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => addProductToCad(p)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#070d17] text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> CAD
                  </button>
                  <button
                    onClick={() => onAddToCart(p)}
                    className="px-2 py-1.5 rounded-lg bg-[#BA7517] text-white text-xs font-bold"
                  >
                    +Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
