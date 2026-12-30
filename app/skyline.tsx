import { memo } from "react";

// A layered Mumbai skyline. The search controls sit across the waterfront.
function Tower({ x, y, width, style = 0 }: { x: number; y: number; width: number; style?: number }) {
  const height = 196 - y;
  return <g transform={`translate(${x} ${y})`}>
    {style === 1 && <>
      <path d={`M4 1v-6h${width - 9}v6M8 -5v-5h${width - 17}v5M12 -10v-10`} fill="#dfedff" />
      <path d={`M${width - 11} -5v-10`} />
    </>}
    <rect width={width} height={height} fill="#e9f3ff"/>
    <rect x={width * .68} width={width * .32} height={height} fill="#b7d5ff"/>
    {style === 2 ? <path d={`M0 0l${width} -13v13Z`} fill="#cee3ff"/> : null}
    {Array.from({length: Math.floor((width - 3) / 4)}, (_, i) =>
      <path key={i} d={`M${4 + i*4} 3v${height - 3}`} opacity={style === 1 ? .35 : .8}/>)}
    {Array.from({length: Math.floor(height / (style === 1 ? 6 : 9))}, (_, i) =>
      <path key={i} d={`M0 ${3 + i * (style === 1 ? 6 : 9)}h${width}`}
        strokeWidth={style === 1 ? 2 : .8} opacity={style === 1 ? .75 : .6} />)}
  </g>;
}

function Bridge({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    {[1,-1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      {Array.from({length: 12}, (_, i) =>
        <path key={i} d={`M2 ${4 + i*2.6}L${121 - i*9} ${158-y}`} strokeWidth=".9"/>)}
      <path d={`M1 0h3l10 ${158-y}h-5L1 26z`} fill="#d1e6ff" />
    </g>)}
  </g>;
}

function Gateway() {
  return <g transform="translate(466 78)" stroke="#74a7f0" strokeWidth="1.25" fill="#d7eaff">
    <defs>
      <g id="turret">
        <path d="M0 1v-6q0-5 6-8 6 3 6 8v6M6 -13v-6M-2 -3h16v3H-2z"/>
        <path d="M0 0v14h12V0M3 2v9m3-9v9m3-9v9M-3 13h18v3H-3zM-1 16v97h14V16"/>
        <path d="M1 16v96m9 0V16M-2 23h16v3H-2zM-2 50h16v4H-2zM-2 87h16v3H-2z"/>
        <path d="M4 43V32l2-2 2 2v11zM4 77V62l2-2 2 2v15z" fill="#96bef6"/>
      </g>
      <g id="hall">
        <path d="M0 40h34v69H0zM0 38h34v6H0zM0 49h34v5H0z"/>
        {[5,14,23].map(x => <path key={x} d={`M${x} 78V62q3-7 6 0v16z`} fill="#aacdfb"/>)}
        <path d="M0 81h34v4H0zM6 109V96q0-6 11-10 11 4 11 10v13" fill="#aed3ff"/>
        {Array.from({length: 7}, (_, i) => <path key={i} d={`M${i*5} 38v-5h3v5`}/>)}
      </g>
    </defs>
    <use href="#hall" x="12"/><use href="#hall" x="116"/>
    <path d="M49 112V6h64v106h-9V71Q104 52 81 42 58 52 58 71v41Z"/>
    <path d="M53 112V68Q53 48 81 36 109 48 109 68V112M50 30h62M49 18h64M48 14h66v-4H48Z" fill="none"/>
    <path d="M58 108V71Q58 52 81 42 104 52 104 71v37H97V71Q97 54 78 44 58 55 58 71Z" fill="#a5cafa"/>
    {Array.from({length: 10}, (_, i) => <path key={i} d={`M${53+i*6} 5v-6l2-2 2 2v6M${53+i*6} 21v5h3v-5z`}/>)}
    <path d="M45 5h72v4H45zM47 31h68v3H47z"/>
    {[0,37,113,150].map(x => <use key={x} href="#turret" x={x} y={x === 0 || x === 150 ? 21 : 0}/>)}
  </g>;
}

function Skyline() {
  return <svg aria-hidden="true" className="skyline" viewBox="0 0 850 206" fill="none" stroke="#84b2f3" strokeLinejoin="round">
    <defs>
      <linearGradient id="mist" x2="0" y2="1">
        <stop offset=".62" stopColor="white"/>
        <stop offset="1" stopColor="white" stopOpacity="0"/>
      </linearGradient>
      <mask id="fade"><rect width="850" height="206" fill="url(#mist)"/></mask>
      <path id="cloud" d="M0 0h17a10 10 0 0113-9 19 19 0 0136-4 13 13 0 0118 7q10-5 15 6h19"/>
      <path id="bird" d="M0 0q6 0 9 5 2-6 9-8" strokeWidth="1.6" strokeLinecap="round"/>
    </defs>
    <g mask="url(#fade)">
      <g opacity=".55">
        <use href="#cloud" x="32" y="99"/><use href="#cloud" x="208" y="63"/>
        <use href="#cloud" x="700" y="42"/><use href="#cloud" x="440" y="88"/>
        <path d="M164 74h74m39 0h20M702 51h52M45 108h60m10 0h20"/>
      </g>
      <g stroke="none" fill="#c6defc">
        {Array.from({length: 38}, (_, i) => {
          const y = 95 + (i * 43) % 53;
          return <path key={i} d={`M${i * 23} 185V${y}h5v-6h13v6h7V185Z`}/>;
        })}
      </g>
      <g opacity=".66">
        <Tower x={200} y={116} width={28}/><Tower x={241} y={98} width={35} style={2}/>
        <Tower x={310} y={78} width={34} style={1}/><Tower x={409} y={89} width={36} />
        <Tower x={620} y={102} width={46}/><Tower x={701} y={72} width={38} style={2}/>
        <Tower x={790} y={86} width={64}/>
      </g>
      <g stroke="#76a9ef">
        <Tower x={276} y={102} width={51} style={1}/>
        <Tower x={352} y={38} width={48} style={1}/>
        <Tower x={330} y={91} width={32}/>
        <Tower x={395} y={110} width={52} style={2}/>
        <Tower x={657} y={57} width={38} style={2}/>
        <Tower x={698} y={104} width={58} style={1}/>
        <Tower x={765} y={70} width={41} style={1}/>
      </g>
      <Gateway/>
      <g stroke="#6fa4ed">
        <Bridge x={112} y={73}/><Bridge x={259} y={52}/>
        <path d="M0 158h441v5H0m20 7h391" fill="#dbeaff" strokeWidth="2"/>
        <use href="#bird" x="464" y="41"/><use href="#bird" x="491" y="28"/>
        <use href="#bird" x="176" y="98" transform="scale(.8)"/>
        <use href="#bird" x="602" y="48" transform="scale(.9)"/>
      </g>
    </g>
  </svg>;
}

export default memo(Skyline);
