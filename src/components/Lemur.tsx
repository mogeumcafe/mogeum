import type { Costume } from '../domain/contexts';
import type { MaintMood } from '../domain/types';
import type { CustomAccessory } from '../domain/wardrobe';

const CUSTOM_BOX = { head: { x: 18, y: -16, w: 76, h: 50 }, neck: { x: 24, y: 88, w: 64, h: 38 }, hand: { x: 90, y: 84, w: 44, h: 44 } } as const;

interface Props { costume?: Costume[]; size?: number; class?: string; label?: string; flag?: [string, string, string]; custom?: CustomAccessory | null }

/** Lemur-nim complet, avec garde-robe (CLAUDE.md §2.6). Sert à l'accueil et aux grandes scènes. */
export function Lemur({ costume = ['gat'], size = 160, class: cls, label = 'Lemur-nim', flag = ['#E8456B', '#FFFFFF', '#3D9BFF'], custom }: Props) {
  const has = (k: Costume) => costume.includes(k);
  return (
    <svg class={cls} viewBox="0 -12 150 142" width={size} height={(size * 142) / 150} role="img" aria-label={label}>
      <g class="lm-tail"><path d="M84 112C128 112 126 52 98 44" fill="none" stroke="#F6EEE2" stroke-width="17" stroke-linecap="round" />
      <path d="M84 112C128 112 126 52 98 44" fill="none" stroke="#3B3247" stroke-width="17" stroke-dasharray="7 9" stroke-dashoffset="-3" /></g>
      <ellipse cx="56" cy="106" rx="32" ry="22" fill="#C9C3D8" /><ellipse cx="56" cy="110" rx="20" ry="15" fill="#FFF6EA" />
      <ellipse cx="38" cy="126" rx="10" ry="4.5" fill="#3B3247" /><ellipse cx="74" cy="126" rx="10" ry="4.5" fill="#3B3247" />
      <circle cx="28" cy="36" r="12" fill="#C9C3D8" /><circle cx="28" cy="36" r="6" fill="#FFB4A2" />
      <circle cx="84" cy="36" r="12" fill="#C9C3D8" /><circle cx="84" cy="36" r="6" fill="#FFB4A2" />
      <ellipse cx="56" cy="64" rx="37" ry="32" fill="#FFF6EA" />
      <rect x="32" y="50" width="20" height="26" rx="9" fill="#3B3247" transform="rotate(14 42 63)" />
      <rect x="60" y="50" width="20" height="26" rx="9" fill="#3B3247" transform="rotate(-14 70 63)" />
      <g class="lm-blink"><circle cx="43" cy="63" r="6.2" fill="#FFB020" /><circle cx="43" cy="63" r="3.4" fill="#1C1A24" /><circle cx="44.8" cy="61" r="1.7" fill="#fff" /></g>
      <g class="lm-blink"><circle cx="69" cy="63" r="6.2" fill="#FFB020" /><circle cx="69" cy="63" r="3.4" fill="#1C1A24" /><circle cx="70.8" cy="61" r="1.7" fill="#fff" /></g>
      <circle cx="28" cy="78" r="5.5" fill="#FF8FA3" opacity=".85" /><circle cx="84" cy="78" r="5.5" fill="#FF8FA3" opacity=".85" />
      <ellipse cx="56" cy="77" rx="5" ry="3.6" fill="#3B3247" />
      <path d="M50 83q3 4 6 0q3 4 6 0" fill="none" stroke="#3B3247" stroke-width="2" stroke-linecap="round" />
      {has('gat') && <g transform="rotate(-8 56 28)"><ellipse cx="56" cy="30" rx="27" ry="6.5" fill="#2A2438" /><rect x="45" y="8" width="22" height="23" rx="8" fill="#2A2438" /><rect x="45" y="23" width="22" height="3.4" fill="#FF8A5C" /></g>}
      {has('umbrella') && <g><path d="M58 26Q100 -14 142 26Q130 18 120 26Q110 18 100 26Q90 18 80 26Q70 18 58 26z" fill="#3D9BFF" /><path d="M100 26V88q0 8-7 8" fill="none" stroke="#1C1A24" stroke-width="3" stroke-linecap="round" /><circle cx="100" cy="86" r="6" fill="#C9C3D8" /></g>}
      {has('strawhat') && <g><ellipse cx="56" cy="38" rx="42" ry="8" fill="#F6D48A" /><path d="M34 38Q34 12 56 12Q78 12 78 38z" fill="#F6D48A" /><rect x="34" y="29" width="44" height="6" fill="#FF6A3D" /></g>}
      {has('glasses') && <g><rect x="31" y="54" width="22" height="17" rx="7" fill="#1C1A24" /><rect x="59" y="54" width="22" height="17" rx="7" fill="#1C1A24" /><path d="M53 61h6" stroke="#1C1A24" stroke-width="3" /><path d="M36 59h6M64 59h6" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round" /></g>}
      {has('santa') && <g><path d="M24 40C28 6 66 -8 98 30L88 42Z" fill="#E8456B" /><rect x="22" y="34" width="68" height="11" rx="5.5" fill="#fff" /><circle cx="99" cy="30" r="7.5" fill="#fff" /></g>}
      {has('scarfR') && <g><path d="M24 92q32 16 64 0v12q-32 16-64 0z" fill="#E8456B" /><rect x="66" y="98" width="13" height="28" rx="5" fill="#E8456B" /></g>}
      {has('scarfB') && <g><path d="M24 92q32 16 64 0v12q-32 16-64 0z" fill="#3D9BFF" /><rect x="66" y="98" width="13" height="28" rx="5" fill="#3D9BFF" /></g>}
      {has('witch') && <g><path d="M26 40L64 -12L90 40Z" fill="#6B3FD6" /><ellipse cx="57" cy="40" rx="39" ry="8" fill="#5A32B8" /><rect x="38" y="28" width="38" height="7" fill="#FF8A1F" transform="rotate(-6 57 32)" /></g>}
      {has('pumpkin') && <g><ellipse cx="104" cy="110" rx="17" ry="14" fill="#FF8A1F" /><path d="M104 96v-6" stroke="#2F9E5B" stroke-width="3.5" stroke-linecap="round" /><path d="M96 105l4 4h-8zM108 105l4 4h-8z" fill="#1C1A24" /><path d="M96 115q8 6 16 0" fill="none" stroke="#1C1A24" stroke-width="2.4" stroke-linecap="round" /></g>}
      {has('bunny') && <g><ellipse cx="38" cy="8" rx="8" ry="23" fill="#FFF6EA" transform="rotate(-10 38 8)" /><ellipse cx="38" cy="10" rx="4" ry="15" fill="#FFB4A2" transform="rotate(-10 38 10)" /><ellipse cx="76" cy="8" rx="8" ry="23" fill="#FFF6EA" transform="rotate(10 76 8)" /><ellipse cx="76" cy="10" rx="4" ry="15" fill="#FFB4A2" transform="rotate(10 76 10)" /></g>}
      {has('egg') && <g><ellipse cx="104" cy="110" rx="12" ry="15" fill="#FFB4D1" /><path d="M93 108q11-7 22 0" stroke="#fff" stroke-width="3" fill="none" /><circle cx="99" cy="117" r="2.6" fill="#3D9BFF" /><circle cx="108" cy="116" r="2.6" fill="#FFC857" /></g>}
      {has('crescent') && <path d="M120 14a15 15 0 1 0 9 26a12 12 0 1 1-9-26z" fill="#FFC857" />}
      {has('lantern') && <g><path d="M103 76v8" stroke="#C9C3D8" stroke-width="3" stroke-linecap="round" /><path d="M96 86h14l3 7v14l-3 7H96l-3-7V93z" fill="#FFC857" stroke="#E08A1F" stroke-width="2" /><rect x="99" y="94" width="8" height="12" rx="4" fill="#FF6A3D" opacity=".75" /></g>}
      {has('beanie') && <g><path d="M26 42Q26 8 56 8Q86 8 86 42Z" fill="#1FBF9B" /><rect x="24" y="36" width="64" height="10" rx="5" fill="#16947A" /><circle cx="56" cy="6" r="7" fill="#fff" /></g>}
      {has('flowers') && <g><circle cx="30" cy="36" r="6.5" fill="#FFB4D1" /><circle cx="43" cy="28" r="6.5" fill="#FFC857" /><circle cx="56" cy="25" r="6.5" fill="#FF8FA3" /><circle cx="69" cy="28" r="6.5" fill="#B9A6FF" /><circle cx="82" cy="36" r="6.5" fill="#FFB4D1" /></g>}
      {has('hearts') && <g><path d="M112 30c-5-8-14-2-9 5l9 8l9-8c5-7-4-13-9-5z" fill="#E8456B" /><path d="M20 12c-4-6-11-2-7 4l7 6l7-6c4-6-3-10-7-4z" fill="#FF8FA3" /></g>}
      {has('sign') && <g><path d="M108 58v52" stroke="#1C1A24" stroke-width="3" stroke-linecap="round" /><rect x="90" y="32" width="36" height="28" rx="6" fill="#1C1A24" /><text x="108" y="51" text-anchor="middle" font-family="Inter" font-weight="700" font-size="12" fill="#FFC857">-50%</text></g>}
      {has('cap') && <g><path d="M30 40Q56 6 84 40z" fill="#3D9BFF" /><rect x="26" y="37" width="64" height="7" rx="3.5" fill="#2B7FD9" /></g>}
      {has('party') && <g><path d="M34 38L56 -8L78 38z" fill="#FF6A3D" /><path d="M41 26h30M37 33h38" stroke="#fff" stroke-width="3" opacity=".85" /><circle cx="56" cy="-9" r="6" fill="#FFC857" /></g>}
      {has('beret') && <g><ellipse cx="52" cy="26" rx="34" ry="12" fill="#2A2438" transform="rotate(-8 52 26)" /><circle cx="48" cy="14" r="3.5" fill="#2A2438" /></g>}
      {has('hachimaki') && <g><rect x="22" y="30" width="68" height="9" rx="4" fill="#fff" stroke="#E8456B" stroke-width="1.5" /><circle cx="56" cy="34.5" r="3.6" fill="#E8456B" /><path d="M90 36l14 6M90 38l12 12" stroke="#fff" stroke-width="4" stroke-linecap="round" /></g>}
      {has('sombrero') && <g><ellipse cx="56" cy="36" rx="48" ry="9" fill="#E8C88A" /><path d="M36 36Q36 10 56 10Q76 10 76 36z" fill="#E8C88A" /><rect x="36" y="27" width="40" height="6" fill="#E8456B" /></g>}
      {has('headphones') && <g><path d="M22 60Q22 8 56 8Q90 8 90 60" fill="none" stroke="#2A2438" stroke-width="6" stroke-linecap="round" /><rect x="14" y="52" width="14" height="24" rx="7" fill="#FF6A3D" /><rect x="84" y="52" width="14" height="24" rx="7" fill="#FF6A3D" /></g>}
      {has('toque') && <g><rect x="36" y="22" width="40" height="12" rx="3" fill="#fff" /><path d="M34 24Q30 4 46 6Q50 -6 62 4Q80 -2 78 24z" fill="#fff" stroke="#E4E0EE" stroke-width="2" /></g>}
      {has('roundglasses') && <g><circle cx="43" cy="63" r="11" fill="none" stroke="#1C1A24" stroke-width="3" /><circle cx="69" cy="63" r="11" fill="none" stroke="#1C1A24" stroke-width="3" /><path d="M54 63h4" stroke="#1C1A24" stroke-width="3" /></g>}
      {has('mustache') && <path d="M56 79q-10-6-18 0q8 6 18 0q10 6 18 0q-8-6-18 0z" fill="#3B3247" />}
      {has('bowtie') && <g><path d="M56 92l-16-8v16z" fill="#E8456B" /><path d="M56 92l16-8v16z" fill="#E8456B" /><circle cx="56" cy="92" r="4" fill="#B02F52" /></g>}
      {has('flagscarf') && <g><path d="M24 92q32 16 64 0v12q-32 16-64 0z" fill={flag[1]} /><path d="M24 92q32 16 64 0v4q-32 16-64 0z" fill={flag[0]} /><path d="M24 100q32 16 64 0v4q-32 16-64 0z" fill={flag[2]} /><rect x="66" y="98" width="13" height="28" rx="5" fill={flag[1]} /></g>}
      {has('cup') && <g><path d="M92 96h22l-3 18a5 5 0 0 1-5 4H100a5 5 0 0 1-5-4z" fill="#fff" stroke="#C9C3D8" stroke-width="2" /><path d="M114 100h4a4 4 0 0 1 0 8h-5" fill="none" stroke="#C9C3D8" stroke-width="2.4" /><path d="M99 90c0-3 3-3 3-6M106 90c0-3 3-3 3-6" fill="none" stroke="#C9C3D8" stroke-width="2" stroke-linecap="round" /></g>}
      {has('croissant') && <g><path d="M88 112q4-18 20-18q16 0 20 18q-8-6-20-6q-12 0-20 6z" fill="#F0A44A" /><path d="M100 98l4 10M108 96v10M116 98l-4 10" stroke="#C9772A" stroke-width="2" stroke-linecap="round" /></g>}
      {has('jebena') && <g><path d="M96 118l-4-26q0-8 10-8h6q10 0 10 8l-4 26z" fill="#4A3A2E" /><path d="M96 86q0-6 8-6q8 0 8 6" fill="#4A3A2E" /><path d="M112 94q12 0 8 10" fill="none" stroke="#4A3A2E" stroke-width="4" stroke-linecap="round" /><path d="M100 80c0-3 3-3 3-6" fill="none" stroke="#C9C3D8" stroke-width="2" stroke-linecap="round" /></g>}
      {has('eiffel') && <g><path d="M112 78v6" stroke="#6B5B73" stroke-width="3" stroke-linecap="round" /><path d="M112 84l-9 44h18z" fill="#6B5B73" /><path d="M106 110h12M108 98h8M110 90h4" stroke="#C9C3D8" stroke-width="2" stroke-linecap="round" /><path d="M105 128q7-14 14 0z" fill="#fff" /></g>}
      {has('bobby') && <g><path d="M28 40Q28 -2 56 -8Q84 -2 84 40z" fill="#2A2438" /><rect x="22" y="36" width="68" height="9" rx="4.5" fill="#1C1A24" /><circle cx="56" cy="-9" r="4.5" fill="#C9C3D8" /><path d="M56 16l4 7h-8z" fill="#FFC857" /><circle cx="56" cy="27" r="4" fill="#FFC857" /></g>}
      {has('sailor') && <g><path d="M26 40Q26 12 56 12Q86 12 86 40z" fill="#fff" stroke="#E4E0EE" stroke-width="2" /><rect x="24" y="34" width="64" height="9" rx="4.5" fill="#3D6BFF" /><circle cx="56" cy="9" r="6.5" fill="#E8456B" /></g>}
      {has('newsboy') && <g><path d="M26 41Q34 14 62 18Q86 20 88 41z" fill="#6B5B73" /><path d="M62 39q28-3 34 6H58z" fill="#4A3A2E" /><circle cx="58" cy="19" r="3" fill="#4A3A2E" /></g>}
      {has('mariniere') && <g stroke="#3D6BFF" stroke-width="4.5" stroke-linecap="round" fill="none"><path d="M31 96q25 9 50 0M26 105q30 10 60 0M26 114q30 10 60 0M31 122q25 8 50 0" /></g>}
      {has('cake') && <g><rect x="82" y="94" width="40" height="22" rx="7" fill="#FFB4D1" /><rect x="82" y="88" width="40" height="9" rx="4.5" fill="#fff" /><path d="M102 88V76" stroke="#3D9BFF" stroke-width="3" stroke-linecap="round" /><path d="M102 72c-3-3 0-6 0-9c3 3 0 6 0 9z" fill="#FF8A1F" /></g>}
      {custom && CUSTOM_BOX[custom.slot] && <svg x={CUSTOM_BOX[custom.slot].x} y={CUSTOM_BOX[custom.slot].y} width={CUSTOM_BOX[custom.slot].w} height={CUSTOM_BOX[custom.slot].h} viewBox={custom.viewBox} preserveAspectRatio="xMidYMid meet" dangerouslySetInnerHTML={{ __html: custom.markup }} />}
    </svg>
  );
}

/** Tête de Lemur-nim avec humeur d'entretien : joyeux, tranquille, inquiet, en colère. */
export function LemurFace({ mood, size = 44, class: cls }: { mood: MaintMood; size?: number; class?: string }) {
  return (
    <svg class={cls} viewBox="0 0 70 64" width={size} height={(size * 64) / 70} role="img" aria-label={`Lemur-nim ${{ happy: 'content', ok: 'tranquille', worry: 'inquiet', angry: 'en colère' }[mood]}`}>
      <circle cx="14" cy="14" r="9" fill="#C9C3D8" /><circle cx="56" cy="14" r="9" fill="#C9C3D8" />
      <ellipse cx="35" cy="36" rx="27" ry="24" fill="#FFF6EA" />
      <rect x="15" y="25" width="15" height="19" rx="7" fill="#3B3247" transform="rotate(14 22 34)" />
      <rect x="40" y="25" width="15" height="19" rx="7" fill="#3B3247" transform="rotate(-14 48 34)" />
      <circle cx="23" cy="34" r="4.4" fill="#FFB020" /><circle cx="47" cy="34" r="4.4" fill="#FFB020" />
      <circle cx="23" cy="34" r="2.4" fill="#1C1A24" /><circle cx="47" cy="34" r="2.4" fill="#1C1A24" />
      <ellipse cx="35" cy="44" rx="3.6" ry="2.6" fill="#3B3247" />
      {mood === 'happy' && <path d="M27 49q8 9 16 0" fill="#FF8FA3" stroke="#3B3247" stroke-width="2" stroke-linecap="round" />}
      {(mood === 'ok' || mood === 'worry') && <path d="M29 51h12" stroke="#3B3247" stroke-width="2.4" stroke-linecap="round" />}
      {mood === 'angry' && <g><path d="M28 53q7-7 14 0" fill="none" stroke="#3B3247" stroke-width="2.4" stroke-linecap="round" /><path d="M15 22l16 6M55 22l-16 6" stroke="#3B3247" stroke-width="3.4" stroke-linecap="round" /><circle cx="12" cy="46" r="5" fill="#FF5C5C" opacity=".6" /><circle cx="58" cy="46" r="5" fill="#FF5C5C" opacity=".6" /></g>}
      {mood === 'happy' && <path d="M54 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFC857" />}
      {mood === 'worry' && <g><path d="M17 24l14-4M53 24l-14-4" stroke="#3B3247" stroke-width="2.6" stroke-linecap="round" /><path d="M62 22c3 5 3 8 0 9c-3-1-3-4 0-9z" fill="#3D9BFF" /></g>}
      <g transform="rotate(-8 35 14)"><ellipse cx="35" cy="14" rx="17" ry="4" fill="#2A2438" /><rect x="28" y="2" width="14" height="13" rx="5" fill="#2A2438" /></g>
    </svg>
  );
}
