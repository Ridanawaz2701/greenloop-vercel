/** Decorative drawings (hidden from screen readers): a street at dusk and the collection truck. */
function Block() {
  return (
    <g>
      <path className="s-far" d="M0 170V84h70V60h84v30h60V44h96v52h70V70h90v26h60V52h80v44h90v74z" />
      <g className="s-near">
        <path d="M18 170V98h118v72zM14 92h126v8H14z" />
        <path d="M176 170V74h104v96zM172 68h112v8H172z" />
        <path d="M330 170v-62h136v62zM326 102h144v8H326z" />
        <path d="M508 170V84h112v86zM504 78h120v8H504z" />
        {/* roof water tanks */}
        <path d="M34 92V74h26v18zM30 72h34v4H30zM198 68V48h28v20zM194 46h36v4h-36zM420 102V86h24v16zM574 78V60h26v18zM570 58h34v4h-34z" />
      </g>
      <g className="s-tree"><circle cx="156" cy="128" r="17" /><path d="M154 140h4v30h-4z" /><circle cx="304" cy="120" r="19" /><path d="M302 134h4v36h-4z" /><circle cx="486" cy="130" r="16" /><path d="M484 142h4v28h-4z" /></g>
      <g className="s-lit"><path d="M34 112h18v16H34zM100 112h18v16h-18zM194 90h18v16h-18zM244 122h18v16h-18zM352 122h20v14h-20zM526 100h18v16h-18zM582 132h18v16h-18z" /></g>
      <g className="s-dim"><path d="M67 112h18v16H67zM219 90h18v16h-18zM244 90h18v16h-18zM194 122h18v16h-18zM392 122h20v14h-20zM430 122h20v14h-20zM554 100h18v16h-18zM582 100h18v16h-18zM526 132h18v16h-18z" /></g>
    </g>
  );
}

export function Street() {
  return (
    <svg className="street" viewBox="0 0 2560 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      {[0, 640, 1280, 1920].map((x) => <g key={x} transform={`translate(${x} 0)`}><Block /></g>)}
    </svg>
  );
}

export function Truck() {
  return (
    <svg className="truck" viewBox="0 0 176 92" aria-hidden="true" focusable="false">
      <g>
        <path className="c-paper" d="M12 34h26v26H12z" /><path className="c-cardboard" d="M41 34h26v26H41z" /><path className="c-glass" d="M70 34h26v26H70z" />
        <path className="c-plastic" d="M26 6h26v25H26z" /><path className="c-ewaste" d="M55 6h26v25H55z" />
        <path className="t-slot" d="M19 41h12v4H19zM48 41h12v4H48zM77 41h12v4H77zM33 13h12v4H33zM62 13h12v4H62z" />
      </g>
      <path className="t-bed" d="M4 52h104v20H4z" /><path className="t-rail" d="M4 52h104v5H4z" />
      <path className="t-cab" d="M112 22h32c4 0 7 2 9 6l9 19 8 4c2 1 3 3 3 5v16h-61z" />
      <path className="t-glass" d="M120 30h21c2 0 4 1 5 3l7 15h-33z" />
      <path className="t-bed" d="M104 66h69v8h-69z" /><path className="t-lamp" d="M166 56h7v7h-7z" />
      <g className="t-wheel"><circle cx="32" cy="76" r="14" /><circle cx="142" cy="76" r="14" /></g>
      <g className="t-hub"><circle cx="32" cy="76" r="5.5" /><circle cx="142" cy="76" r="5.5" /></g>
    </svg>
  );
}
