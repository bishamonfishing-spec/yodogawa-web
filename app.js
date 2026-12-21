// ===== 追加項目（琵琶湖水位・天ケ瀬ダム貯水量・流入量）の自動反映 =====
(function syncExtraDamFields() {
  async function updateDamExtra() {
    try {
      const res = await fetch('./data.json?t=' + Date.now());
      if (!res.ok) return;
      const d = await res.json();
      const elBiwako = document.getElementById('biwako-level');
      const elStorage = document.getElementById('amagase-storage');
      const elInflow = document.getElementById('amagase-inflow');
      if (elBiwako && d.biwakoLevel !== undefined) elBiwako.textContent = d.biwakoLevel;
      if (elStorage && d.amagaseStorage !== undefined) elStorage.textContent = d.amagaseStorage;
      if (elInflow && d.amagaseInflow !== undefined) elInflow.textContent = d.amagaseInflow;
    } catch (e) {}
  }
  updateDamExtra();
  const btn = document.getElementById('btn-refresh');
  if (btn) btn.addEventListener('click', updateDamExtra);
})();
