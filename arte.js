// Arte original do site, toda em SVG: 4 lutadores e os mundos deles. As capas ficam em capas.js.
(() => {
  const espelho = s => s + `<g transform="translate(400 0) scale(-1 1)">${s}</g>`;

  /* ---------- rosto comum aos quatro ---------- */
  function rosto({ pele, sombra, tinta, olho, sobr = 'M150 164L189 173L188 165L153 156Z', boca = 'M184 229Q202 236 217 223', fechado }) {
    const aberto = `<path d="M157 184Q172 173 189 184L186 197Q173 202 162 197Z" fill="#fff"/><ellipse cx="175" cy="188" rx="8" ry="10" fill="${olho}"/><ellipse cx="175" cy="190" rx="4" ry="6" fill="${tinta}"/><circle cx="172" cy="184" r="3" fill="#fff"/><path d="M152 185Q168 166 192 184L189 187Q171 175 156 189Z" fill="${tinta}"/><path d="M165 200Q174 204 184 199" fill="none" stroke="${tinta}" stroke-width="2" stroke-linecap="round"/>`;
    const feito = `<path d="M154 187Q172 201 190 187" fill="none" stroke="${tinta}" stroke-width="5" stroke-linecap="round"/><path d="M157 191l-6 5M165 196l-4 6" stroke="${tinta}" stroke-width="3" stroke-linecap="round"/>`;
    return `<g stroke="${tinta}" stroke-width="4" stroke-linejoin="round"><path d="M176 232L172 304H228L224 232Z" fill="${pele}"/><path d="M177 240Q200 268 223 240L225 268Q200 288 175 268Z" fill="${sombra}" stroke="none"/>
      ${espelho(`<path d="M148 176Q134 170 137 188T152 206Z" fill="${pele}"/>`)}
      <path d="M146 150C144 186 150 210 166 228L192 250Q200 255 208 250L234 228C250 210 256 186 254 150C252 104 148 104 146 150Z" fill="${pele}"/></g>
      <path d="M149 140Q200 122 251 140L252 160Q236 150 226 168Q212 150 200 166Q186 150 174 168Q162 150 148 164Z" fill="${sombra}"/>
      <path d="M252 168C252 196 246 212 232 226L210 246Q232 214 236 176Z" fill="${sombra}"/>
      ${espelho((fechado ? feito : aberto) + `<path d="${sobr}" fill="${tinta}"/>`)}
      <path d="M201 200L195 213L203 215" fill="none" stroke="${tinta}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${boca}" fill="none" stroke="${tinta}" stroke-width="3.6" stroke-linecap="round"/>`;
  }
  const traco = (t, s) => `<g stroke="${t}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;

  /* ---------- lutadores (400 x 480) ---------- */
  const T = { apostar: '#240714', jogar: '#0a1d38', estudar: '#10283c', musica: '#0d0626' };
  const FIG = {
    apostar: t => traco(t, `
      <path d="M142 104Q106 200 96 330L150 316H252L308 334Q298 200 262 104Z" fill="#a9a3bd"/>
      <path d="M150 288C96 300 58 330 44 400L30 480H370L356 400C342 330 304 300 250 288Z" fill="#5c1230"/>
      <path d="M356 400C342 330 304 300 250 288L262 480H370Z" fill="#430b23" stroke="none"/>
      <path d="M166 292L200 480L234 292Z" fill="#fff1dc"/><path d="M182 296H218L212 330L224 400L200 440L176 400L188 330Z" fill="#f3b833"/>`) +
      rosto({ pele: '#e9b08c', sombra: '#c98468', tinta: t, olho: '#e0a11d', sobr: 'M150 160L190 172L189 163L153 153Z', boca: 'M186 231Q206 235 220 222' }) + traco(t, `
      <path d="M170 300L108 216L92 330L150 392Z" fill="#8c1c45"/><path d="M230 300L292 216L308 330L250 392Z" fill="#6d1536"/>
      <path d="M118 236L104 324L146 370M282 236L296 324L254 370" fill="none" stroke="#f3b833"/>
      <path d="M132 206C108 116 140 44 212 46C282 48 298 122 274 224L262 172L252 200C250 156 236 126 216 108C212 160 186 206 144 236C156 204 158 184 156 166L140 204Z" fill="#e9e5f2"/>
      <path d="M216 108C236 126 250 156 252 200L262 172L274 224C288 160 286 110 262 76C262 110 246 116 216 108Z" fill="#bdb6d1" stroke="none"/>
      <path d="M156 92Q180 66 214 68M146 124Q156 104 172 94" fill="none" stroke="#fff" stroke-width="6"/>
      <g class="leque"><g transform="translate(96 372) rotate(-34)"><rect x="-32" y="-104" width="64" height="96" rx="7" fill="#fff1dc"/><path d="M0-78L15-56L0-34L-15-56Z" fill="#d42c4d" stroke="none"/></g>
      <g transform="translate(100 368) rotate(-8)"><rect x="-32" y="-110" width="64" height="96" rx="7" fill="#fff1dc"/><path d="M0-84L15-62L0-40L-15-62Z" fill="#240714" stroke="none"/></g>
      <g transform="translate(106 368) rotate(18)"><rect x="-32" y="-108" width="64" height="96" rx="7" fill="#f3b833"/><path d="M0-86L18-62L0-38L-18-62Z" fill="#7a1636" stroke="none"/></g></g>
      <path d="M58 392Q54 356 78 354Q84 340 98 346Q108 336 120 346Q136 342 140 360Q152 368 146 392L136 424H76Z" fill="#2f0a1b"/><path d="M80 356L84 380M100 348L102 376M121 348L120 378" fill="none" stroke="#6d1536" stroke-width="4"/>
      <path d="M70 420H146L166 480H50Z" fill="#8c1c45"/><path d="M68 434H150" stroke="#f3b833"/>`),

    jogar: t => traco(t, `
      <path d="M252 132Q300 118 336 146Q316 150 352 178Q300 176 256 154Z" fill="#e23c22"/>
      <path d="M150 288C94 298 60 326 46 392L34 480H366L354 392C340 326 306 298 250 288Q200 326 150 288Z" fill="#fff"/>
      <path d="M250 288C306 298 340 326 354 392L366 480H300L290 380Z" fill="#ff6b1a"/><path d="M150 288C94 298 60 326 46 392L34 480H100L110 380Z" fill="#ff6b1a"/>
      <path d="M264 300L290 380L300 480H262Z" fill="#c9dcec" stroke="none"/><path d="M158 288L200 352L242 288L226 280Q200 306 174 280Z" fill="#0f3f78"/>`) +
      rosto({ pele: '#c98a5e', sombra: '#a0623e', tinta: t, olho: '#1d78c4', sobr: 'M148 160L191 175L190 164L152 151Z', boca: 'M182 226Q200 240 218 222Q200 230 182 226' }) + traco(t, `
      <path d="M138 186L126 148L98 156L118 120L78 110L122 90L98 44L148 66L156 10L194 50L232 2L240 56L296 26L276 78L326 82L284 114L310 150L274 146L262 186L256 142Q200 118 144 142Z" fill="#1f5fae"/>
      <path d="M240 56L296 26L276 78L326 82L284 114L310 150L274 146L262 186L256 142L236 132Q262 100 240 56Z" fill="#143f7d" stroke="none"/>
      <path d="M156 34L160 74M110 62L144 86M206 44L208 76" stroke="#6cb4f2" stroke-width="7" fill="none"/>
      <path d="M144 134Q200 108 256 134L257 156Q200 130 143 156Z" fill="#ff4a2b"/>
      <path d="M160 128L158 168L178 148L186 176L202 144L214 172L226 126Z" fill="#1f5fae"/>
      <g class="bola"><path d="M318 330C258 326 262 262 292 236C290 206 326 196 336 150C350 178 366 176 382 138C396 188 398 214 386 262C384 312 352 334 318 330Z" fill="#ff6b1a"/><path d="M322 326C280 318 284 276 304 256C306 236 330 226 338 194C348 214 360 214 368 196C376 226 376 244 368 274C364 310 346 328 322 326Z" fill="#ffd23f" stroke="none"/>
      <circle cx="322" cy="290" r="40" fill="#fff"/><path d="M322 270L340 283L333 304H311L304 283Z" fill="${t}" stroke="none"/><path d="M322 270V251M340 283L359 277M333 304L345 321M311 304L299 321M304 283L285 277" fill="none" stroke-width="4"/></g>
      <path d="M76 388L60 480H146L136 388Z" fill="#c98a5e"/><path d="M112 388L122 480H146L136 388Z" fill="#a0623e" stroke="none"/>
      <path d="M68 372H142L146 404H64Z" fill="#ff4a2b"/>
      <path d="M58 330Q56 298 84 296Q92 286 106 292Q118 286 128 296Q150 296 150 322L146 352Q142 374 114 374H86Q60 370 58 346Z" fill="#c98a5e"/>
      <path d="M84 298V326M106 294V324M128 298V326" fill="none" stroke-width="4"/><path d="M64 340Q92 322 124 336Q134 350 118 356L82 358Z" fill="#dda377"/>`),

    estudar: t => traco(t, `
      <path d="M126 130Q106 236 134 282L160 268H240L266 282Q294 236 274 130Z" fill="#0f4f55"/>
      <path d="M154 290C102 302 74 328 62 390L50 480H350L338 390C326 328 298 302 246 290Z" fill="#1e4d78"/><path d="M246 290C298 302 326 328 338 390L350 480H290Z" fill="#163a5c" stroke="none"/>
      <path d="M166 288L200 400L234 288L222 280H178Z" fill="#fff"/><path d="M166 288L150 330L200 420L250 330L234 288L200 372Z" fill="#2c669b"/>
      <path d="M200 338L160 320V362ZM200 338L240 320V362Z" fill="#f2b134"/><circle cx="200" cy="340" r="9" fill="#f2b134"/>`) +
      rosto({ pele: '#8a5638', sombra: '#693c26', tinta: t, olho: '#38a89d', sobr: 'M154 160Q172 152 188 162L187 167Q172 159 156 165Z', boca: 'M186 228Q200 238 214 228' }) + traco(t, `
      <path d="M250 128L330 84L336 95L256 140Z" fill="#f2b134"/><path d="M330 84L350 78L336 95Z" fill="#fff"/>
      <path d="M128 214C106 112 146 52 200 52C254 52 294 112 272 214C270 238 262 252 252 262C264 216 262 176 246 142L236 170L218 134L204 168L184 134L172 170L156 142C138 176 136 216 148 262C138 252 130 238 128 214Z" fill="#1a7f80"/>
      <path d="M228 60C284 82 288 150 272 214C270 238 262 252 252 262C264 216 262 176 246 142Q250 96 228 60Z" fill="#115e63" stroke="none"/>
      <path d="M148 128Q154 84 192 76" fill="none" stroke="#7fd8cb" stroke-width="8"/>
      <g fill="#ffffff2e"><rect x="148" y="168" width="46" height="42" rx="18"/><rect x="206" y="168" width="46" height="42" rx="18"/></g><path d="M194 184Q200 179 206 184" fill="none"/><path d="M156 198L172 174M214 198L230 174" stroke="#fff" stroke-width="4" opacity=".7"/>
      <g class="folhas" fill="#fff"><path d="M44 178L92 162L104 208L56 222Z"/><path d="M312 214L356 226L344 272L300 258Z"/><path d="M40 270L76 280L66 316L30 304Z"/><path d="M58 184L90 174M62 198L94 188M318 228L348 236M314 242L344 250" stroke="#1a7f80" stroke-width="4"/></g>
      <path d="M74 376Q140 344 200 380Q260 344 326 376L334 480H66Z" fill="#e0533d"/><path d="M88 362Q146 334 200 372Q254 334 312 362L316 466Q256 440 200 474Q144 440 84 466Z" fill="#fff"/><path d="M200 372V474" fill="none"/>
      <path d="M108 378Q146 364 182 386M106 400Q146 386 182 408M292 378Q254 364 218 386M294 400Q254 386 218 408" fill="none" stroke="#9fc3c6"/>
      <path d="M62 404Q58 388 76 388L104 394Q112 404 100 410L112 414Q118 426 104 430L108 436Q108 448 94 448H62ZM338 404Q342 388 324 388L296 394Q288 404 300 410L288 414Q282 426 296 430L292 436Q292 448 306 448H338Z" fill="#8a5638"/>`),

    musica: t => traco(t, `
      <path d="M254 96C330 96 344 190 322 282C318 318 336 336 352 344C300 356 268 318 272 262Z" fill="#c92f86"/>
      <path d="M150 290C98 300 70 330 58 392L46 480H354L342 392C330 330 302 300 250 290Z" fill="#2a1766"/><path d="M250 290C302 300 330 330 342 392L354 480H276Z" fill="#1c0e49" stroke="none"/>
      <path d="M162 292L200 380L238 292Z" fill="#35e0e6"/><path d="M158 290L132 344L188 480H212L268 344L242 290L200 392Z" fill="#3b2289"/><path d="M200 398V480" fill="none"/>
      <path d="M294 330L322 480M276 326L306 480" fill="none" stroke="#35e0e6"/>`) +
      rosto({ pele: '#f0bd98', sombra: '#cf8d78', tinta: t, fechado: true, sobr: 'M152 166Q170 158 188 168L187 173Q170 165 154 172Z', boca: 'M184 224Q202 244 218 222Z' }) + traco(t, `
      <path d="M140 192C116 104 152 34 222 38C280 42 300 92 280 142Q276 178 260 192C262 168 256 154 248 146C216 154 184 138 170 108C168 142 158 160 148 168Z" fill="#ff4fa3"/>
      <path d="M248 44C290 62 296 104 280 142Q276 178 260 192C262 168 256 154 248 146Q276 96 248 44Z" fill="#c92f86" stroke="none"/>
      <path d="M176 78Q200 52 236 60M190 104Q214 118 240 116" fill="none" stroke="#ffb3d8" stroke-width="7"/>
      <path d="M136 176C120 14 280 14 264 176" fill="none" stroke-width="23"/><path d="M136 176C120 14 280 14 264 176" fill="none" stroke="#35e0e6" stroke-width="13"/>
      <rect x="252" y="156" width="32" height="66" rx="14" fill="#35e0e6"/><rect x="116" y="156" width="32" height="66" rx="14" fill="#35e0e6"/><path d="M276 172V206" stroke="#eafeff"/>
      <path d="M22 480L48 352L84 258L128 278L122 350L136 480Z" fill="#3b2289"/><path d="M50 372L88 274" fill="none" stroke="#35e0e6"/>
      <path d="M80 262L88 214Q92 184 106 176Q120 168 122 184L120 198Q134 188 138 200Q142 210 130 218Q142 214 142 226Q140 236 128 240L130 280Z" fill="#f0bd98"/><path d="M120 198L108 214M130 218L112 228M128 240L114 242" fill="none" stroke-width="4"/>`)
  };

  /* ---------- mundos (800 x 480, figura no centro) ---------- */
  function raios(cx, cy, n, cor) {
    let d = '';
    const p = a => `${(cx + 700 * Math.cos(a)).toFixed()} ${(cy + 700 * Math.sin(a)).toFixed()}`;
    for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; d += `M${cx} ${cy}L${p(a)}L${p(a + Math.PI / n * .8)}Z`; }
    return `<path d="${d}" fill="${cor}"/>`;
  }
  const PREDIOS = [120, 190, 150, 240, 180, 280, 210, 320, 250, 330, 260, 210, 290, 170, 230, 140];
  const luzes = PREDIOS.map((v, i) => Array.from({ length: Math.floor(v / 34) }, (_, k) => `M${i * 50 + ((i * 7 + k * 5) % 4 ? 13 : 29)} ${492 - v + k * 34}h9v12h-9z`).join('')).join('');
  const janelas = [[74, 290], [94, 290], [20, 330], [40, 356], [196, 262], [222, 262], [196, 290], [222, 318], [560, 282], [580, 282], [612, 252], [560, 316], [716, 268], [740, 268], [716, 296]].map(([x, y]) => `M${x} ${y}h9v13h-9z`).join('');
  const MUNDO = {
    apostar: () => `<rect width="800" height="480" fill="#4a1029"/><path d="M0 0H800V200L0 330Z" fill="#5f1736"/>
      <circle cx="400" cy="190" r="186" fill="#f3b833"/><circle cx="400" cy="190" r="160" fill="#ffd674"/><g fill="#eeb63f"><circle cx="318" cy="90" r="20"/><circle cx="500" cy="116" r="28"/><circle cx="296" cy="236" r="14"/><circle cx="524" cy="232" r="16"/></g>
      <path d="M0 480V310H60V270H120V330H180V240L215 205L250 240V350H320V480ZM480 480V350H545V262H600V230H640V300H700V252L730 220L760 252V320H800V480Z" fill="#2a0817"/><path d="${janelas}" fill="#f3b833"/>
      <g fill="#f3b833" stroke="#240714" stroke-width="5"><g class="moeda"><circle cx="590" cy="110" r="30"/><path d="M590 92L603 110L590 128L577 110Z" fill="#7a1636" stroke="none"/></g><g class="moeda"><circle cx="196" cy="140" r="22"/><path d="M196 127L206 140L196 153L186 140Z" fill="#7a1636" stroke="none"/></g><g class="moeda"><circle cx="678" cy="176" r="17"/></g><g class="moeda"><circle cx="110" cy="66" r="15"/></g></g>`,
    jogar: () => `<rect width="800" height="480" fill="#2ba6de"/><g class="raios">${raios(400, 210, 22, '#59c0ec')}</g>
      <path d="M-10 330Q-20 270 50 268Q60 208 126 224Q168 178 214 226Q270 216 268 270Q300 290 280 330ZM540 300Q530 250 584 246Q604 186 664 208Q722 172 752 230Q820 236 810 300Z" fill="#fff"/><path d="M-10 330Q40 300 90 312T200 306T280 330ZM540 300Q600 276 660 288T810 300Z" fill="#cdeaf8"/>
      <path d="M0 326Q400 280 800 326V400H0Z" fill="#0f3f78"/><path d="M0 344Q400 298 800 344" stroke="#ffd23f" stroke-width="7" stroke-dasharray="4 16" fill="none"/><path d="M0 362Q400 316 800 362" stroke="#fff" stroke-width="7" stroke-dasharray="4 20" fill="none"/>
      <path d="M0 386Q400 346 800 386V480H0Z" fill="#2fae5f"/><path d="M130 480L230 368H330L290 480ZM510 480L470 368H570L670 480Z" fill="#48c477"/>`,
    estudar: () => `<rect width="800" height="480" fill="#ffe0a6"/>
      <path d="M90 0H710V300H90Z" fill="#8fd6cc"/><circle cx="560" cy="110" r="52" fill="#fff6d6"/><path d="M90 230Q180 160 280 214T470 196T710 220V300H90Z" fill="#5fb7a8"/><path d="M90 262Q230 214 380 254T710 250V300H90Z" fill="#3a9488"/>
      <path d="M150 90Q156 66 182 72Q200 50 222 70Q248 68 246 90Z" fill="#fff"/>
      <g stroke="#10283c" stroke-width="10" fill="none"><path d="M90 0V300H710V0M300 0V300M500 0V300M90 130H300M500 130H710"/></g><path d="M0 300H800V322H0Z" fill="#b8743c"/>
      <g stroke="#10283c" stroke-width="4"><path d="M8 214H30V300H8Z" fill="#e0533d"/><path d="M32 228H50V300H32Z" fill="#f2b134"/><path d="M52 206H74V300H52Z" fill="#1a7f80"/><path d="M728 224H746V300H728Z" fill="#1e4d78"/><path d="M748 212H766V300H748Z" fill="#f2b134"/><path d="M768 230H788V300H768Z" fill="#e0533d"/></g>`,
    musica: () => `<rect width="800" height="480" fill="#1c0e49"/><circle cx="400" cy="200" r="190" fill="#ff4fa3"/><path d="M200 208H600V222H200ZM196 246H604V264H196ZM206 288H594V310H206Z" fill="#1c0e49"/><circle cx="400" cy="200" r="222" fill="none" stroke="#8a3ff0" stroke-width="6"/>
      <g class="eq">${PREDIOS.map((v, i) => `<rect x="${i * 50 + 4}" y="${480 - v}" width="42" height="${v}" fill="${i % 3 ? '#3b2289' : '#5a2fc2'}"/>`).join('')}</g><path d="${luzes}" fill="#35e0e6" opacity=".75"/>`
  };
  window.ARTE = { cena: id => `<svg class="cena" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${MUNDO[id]()}<g class="fig"><g transform="translate(200 0)">${FIG[id](T[id])}</g></g></svg>` };
  // Este arquivo vem logo depois do topo no HTML: os painéis aparecem antes de o resto carregar.
  document.querySelectorAll('.golpe').forEach(a => a.insertAdjacentHTML('afterbegin', window.ARTE.cena(a.dataset.humor)));
  document.querySelectorAll('[data-figuras]').forEach(d => { d.innerHTML = d.dataset.figuras.split(' ').map(f => `<div>${window.ARTE.cena(f)}</div>`).join(''); });
})();
