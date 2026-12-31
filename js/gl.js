/* Motor 3D mínimo sobre WebGL2: mallas por código, instancias, sombras, niebla y partículas. */
(function (root) {
  'use strict';
  const EOA = root.EOA;

  /* ---------- álgebra ---------- */
  const V = (EOA.V = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp: (a, b, k) => a.map((x, i) => x + (b[i] - x) * k),
  });
  const M4 = {
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
    persp(f, asp, n, r) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]); },
    ortho(w, h, n, f) { return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
    look(e, t) { const z = V.norm(V.sub(e, t)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]); },
  };
  EOA.M4 = M4;
  const lin = {}, toLin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  const rgb = (EOA.rgb = (h) => (Array.isArray(h) ? h : lin[h] || (lin[h] = [1, 3, 5].map((i) => toLin(parseInt(h.slice(i, i + 2), 16) / 255)))));

  /* ---------- constructor de mallas ----------
     Vértice: pos3 nor3 col3 emis gloss piv3 eje3 fase amp canal = 20 floats
     Canales de animación: 0 paso, 1 ataque, 2 reposo, 3 viento, 4 aleteo rápido, 5 aleteo lento */
  const ICO = (() => {
    const t = (1 + Math.sqrt(5)) / 2;
    let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V.norm);
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const c = {}, mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (c[k] === undefined) { c[k] = v.length; v.push(V.norm(V.add(v[a], v[b]))); } return c[k]; };
    const g = []; for (const [a, b, d] of f) { const x = mid(a, b), y = mid(b, d), z = mid(d, a); g.push([a, x, z], [b, y, x], [d, z, y], [x, y, z]); }
    return { v, f: g };
  })();
  class Builder {
    constructor() { this.v = []; this.i = []; this.n = 0; this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.st = []; this.an = null; }
    push() { this.st.push(this.m.slice()); return this; }
    pop() { this.m = this.st.pop(); return this; }
    cat(a, t = [0, 0, 0]) { // m = m * (a columnas 3x3, t)
      const m = this.m, o = [];
      for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = m[r] * a[c * 3] + m[3 + r] * a[c * 3 + 1] + m[6 + r] * a[c * 3 + 2];
      for (let r = 0; r < 3; r++) o[9 + r] = m[r] * t[0] + m[3 + r] * t[1] + m[6 + r] * t[2] + m[9 + r];
      this.m = o; return this;
    }
    move(x, y, z) { return this.cat([1, 0, 0, 0, 1, 0, 0, 0, 1], [x, y, z]); }
    scale(x, y = x, z = x) { return this.cat([x, 0, 0, 0, y, 0, 0, 0, z]); }
    ry(a) { const c = Math.cos(a), s = Math.sin(a); return this.cat([c, 0, -s, 0, 1, 0, s, 0, c]); }
    rz(a) { const c = Math.cos(a), s = Math.sin(a); return this.cat([c, s, 0, -s, c, 0, 0, 0, 1]); }
    rx(a) { const c = Math.cos(a), s = Math.sin(a); return this.cat([1, 0, 0, 0, c, s, 0, -s, c]); }
    P(p) { const m = this.m; return [0, 1, 2].map((r) => m[r] * p[0] + m[3 + r] * p[1] + m[6 + r] * p[2] + m[9 + r]); }
    D(d) { const m = this.m; return V.norm([0, 1, 2].map((r) => m[r] * d[0] + m[3 + r] * d[1] + m[6 + r] * d[2])); }
    /* Todo lo que dibuje fn girará alrededor de pivot según el canal */
    anim(ch, axis, pivot, amp, phase, fn) { const o = this.an; this.an = { p: this.P(pivot), a: this.D(axis), ch, amp, ph: phase }; fn(this); this.an = o; return this; }
    vert(p, n, c, em = 0, gl = 0) {
      const a = this.an; p = this.P(p); n = this.D(n);
      this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], em, gl);
      if (a) this.v.push(a.p[0], a.p[1], a.p[2], a.a[0], a.a[1], a.a[2], a.ph, a.amp, a.ch); else this.v.push(0, 0, 0, 0, 1, 0, 0, 0, 2);
      return this.n++;
    }
    /* Elipsoide suave; col puede ser función(nx, ny, nz) */
    ell(x, y, z, rx, ry, rz, col, o = {}) {
      const s = Math.max(5, Math.round((o.s || 14) * 0.5)), h = Math.max(3, (s * 0.7) | 0), b = this.n;
      for (let i = 0; i <= h; i++) for (let j = 0; j <= s; j++) {
        const t = (i / h) * Math.PI, f = (j / s) * Math.PI * 2, nx = Math.sin(t) * Math.cos(f), ny = Math.cos(t), nz = Math.sin(t) * Math.sin(f);
        const c = rgb(typeof col === 'function' ? col(nx, ny, nz) : col), k = o.em ? 1 : 0.74 + 0.3 * (ny * 0.5 + 0.5);
        this.vert([x + nx * rx, y + ny * ry, z + nz * rz], [nx / rx, ny / ry, nz / rz], [c[0] * k, c[1] * k, c[2] * k], o.em || 0, o.gl === undefined ? 0.35 : o.gl);
      }
      for (let i = 0; i < h; i++) for (let j = 0; j < s; j++) { const a = b + i * (s + 1) + j, d = a + s + 1; this.i.push(a, d, a + 1, a + 1, d, d + 1); }
      return this;
    }
    tube(pts, rad, col, o = {}) {
      const s = Math.max(3, Math.round((o.s || 7) * 0.7)), b = this.n, c = rgb(col), c2 = rgb(o.col2 || col); let u = null;
      pts.forEach((p, i) => {
        const t = V.norm(V.sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
        let q = u || (Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); q = V.norm(V.sub(q, V.mul(t, V.dot(q, t)))); u = q;
        const w = V.cross(t, q), r = Array.isArray(rad) ? rad[i] : rad, k = i / (pts.length - 1), cc = V.lerp(c, c2, k);
        for (let j = 0; j <= s; j++) { const a = (j / s) * Math.PI * 2, n = V.add(V.mul(q, Math.cos(a)), V.mul(w, Math.sin(a))); this.vert(V.add(p, V.mul(n, r)), n, cc, o.em || 0, o.gl === undefined ? 0.1 : o.gl); }
      });
      for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < s; j++) { const a = b + i * (s + 1) + j, d = a + s + 1; this.i.push(a, d, a + 1, a + 1, d, d + 1); }
      const caps = [[0, 1], [pts.length - 1, pts.length - 2]], cap = rgb(o.cap || o.col2 || col);
      for (const [e, f] of caps) {
        const r = Array.isArray(rad) ? rad[e] : rad; if (r < 0.004) continue;
        const n = V.norm(V.sub(pts[e], pts[f])), m = this.vert(pts[e], n, cap, o.em || 0, 0), base = b + e * (s + 1);
        const ring = []; for (let j = 0; j <= s; j++) { const q = (base + j) * 20; ring.push(this.n); const d = this.v.slice(q, q + 20); const N = this.D(n); d[3] = N[0]; d[4] = N[1]; d[5] = N[2]; d[6] = cap[0]; d[7] = cap[1]; d[8] = cap[2]; this.v.push(...d); this.n++; }
        for (let j = 0; j < s; j++) this.i.push(m, ring[j], ring[j + 1]);
      }
      return this;
    }
    rock(x, y, z, sx, sy, sz, col, seed = 1, rough = 0.28, o = {}) {
      const r = EOA.rng(seed), p = ICO.v.map((q) => { const k = 1 - rough * r(); return [x + q[0] * sx * k, y + q[1] * sy * k, z + q[2] * sz * k]; }), c = rgb(col);
      for (const f of ICO.f) { const [a, b, d] = f.map((i) => p[i]), n = V.norm(V.cross(V.sub(b, a), V.sub(d, a))), k = 0.86 + r() * 0.26, cc = [c[0] * k, c[1] * k, c[2] * k]; this.i.push(this.vert(a, n, cc, o.em, o.gl), this.vert(b, n, cc, o.em, o.gl), this.vert(d, n, cc, o.em, o.gl)); }
      return this;
    }
    /* Superficie paramétrica f(u,v) → punto, con u,v en 0..1 */
    surf(f, nu, nv, col, o = {}) {
      if (!o.raw) { nu = Math.max(2, Math.round(nu * 0.5)); nv = Math.max(4, Math.round(nv * 0.42)); }
      const b = this.n, e = 0.004;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const u = i / nu, v = j / nv, uu = Math.min(Math.max(u, e), 1 - e), vv = Math.min(Math.max(v, e), 1 - e);
        const n = V.norm(V.cross(V.sub(f(uu, vv + e), f(uu, vv - e)), V.sub(f(uu + e, vv), f(uu - e, vv))));
        this.vert(f(u, v), n, rgb(typeof col === 'function' ? col(u, v) : col), o.em || 0, o.gl || 0);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, d = a + nv + 1; this.i.push(a, d, a + 1, a + 1, d, d + 1); }
      return this;
    }
    /* Hoja que nace en p, apunta a yaw, con elevación "up" y caída "drop" */
    leaf(p, yaw, len, wid, col, o = {}) {
      const up = o.up || 0, drop = o.drop || 0, c = Math.cos(yaw), s = Math.sin(yaw), fold = o.fold === undefined ? 0.25 : o.fold, pw = o.pw || 0.75;
      const c1 = rgb(col), c2 = rgb(o.vein || col);
      return this.surf((u, v) => { const w = (v - 0.5) * 2 * wid * Math.sin(Math.PI * Math.pow(Math.min(1, u * 0.97 + 0.03), pw)), a = u * len; return [p[0] + c * a - s * w, p[1] + up * u - drop * u * u + Math.abs(w) * fold, p[2] + s * a + c * w]; },
        Math.max(2, Math.round((o.n || 6) / 2)), 2, (u, v) => (Math.abs(v - 0.5) < 0.1 ? c2 : V.mul(c1, 0.8 + 0.3 * u)), { gl: o.gl || 0.08, em: o.em, raw: 1 });
    }
  }
  EOA.Builder = Builder;

  /* ---------- sombreadores ---------- */
  const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DShadow;\n';
  const VERT = HEAD + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec2 aM;
layout(location=4) in vec3 aV; layout(location=5) in vec3 aX; layout(location=6) in vec3 aA;
layout(location=7) in vec4 iP; layout(location=8) in vec4 iR; layout(location=9) in vec4 iT; layout(location=10) in vec4 iS;
uniform mat4 uVP; uniform float uTime; out vec3 vP; flat out vec3 vC; flat out vec2 vM;
vec3 rot(vec3 v, vec3 k, float a){ float c=cos(a), s=sin(a); return v*c + cross(k,v)*s + k*dot(k,v)*(1.-c); }
void main(){
  vec3 p=aP; int ch=int(aA.z+.5);
  if(aA.y!=0. && ch!=3){
    float a = ch==0 ? sin(iR.z+aA.x) : ch==1 ? iR.w : ch==2 ? sin(uTime*2.6+aA.x+iP.x*3.) : ch==4 ? sin(uTime*48.+aA.x) : sin(uTime*7.+aA.x);
    a*=aA.y; p=aV+rot(p-aV,aX,a);
  }
  p*=iS.xyz*iP.w;
  p=rot(p,vec3(0,0,1),iR.y); p=rot(p,vec3(0,1,0),iR.x);
  if(ch==3) p.xz += aA.y*max(p.y,0.)*vec2(sin(uTime*1.3+iP.x*.7+iP.z*.4), cos(uTime*1.1+iP.x*.5));
  p+=iP.xyz; vP=p; vC=mix(aC, iT.rgb, iT.a); vM=vec2(aM.x+iS.w, aM.y); gl_Position=uVP*vec4(p,1.);
}`;
  const LIGHT = `
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
uniform sampler2D uNoise;
// Ruido suave leído de una textura: mucho más barato que calcularlo en cada píxel
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/256.,0.).r; }
uniform float uTime; uniform vec4 uMist;
uniform vec3 uEye, uSun, uSunC, uSky, uGnd, uFog; uniform vec2 uFogR; uniform mat4 uSVP; uniform sampler2DShadow uShadow; uniform float uShOn;
uniform vec4 uLP[6]; uniform vec3 uLC[6]; out vec4 o; uniform vec3 uFoc; uniform vec4 uObs; uniform float uObsK, uPcf, uDap;
// Claro donde se juega, con contorno redondeado (igual que rim() en world.js)
float rim(vec2 p){ return length(max(abs(p-vec2(10.,6.1))-vec2(5.,1.2),0.))-6.6; }
// Desenfoque según la distancia al plano enfocado; viaja en el canal alfa
float coc(vec3 P){ float d=abs(distance(P,uEye)-uFoc.x)/uFoc.x; return clamp((d-uFoc.y)*4.5+max(0.,rim(P.xz)-1.2)*.13,0.,1.)*uFoc.z; }
// Silueta de quien observa: cabeza y hombros
float obs(vec3 P){ float a=distance(P.xz,uObs.xy), b=distance(P.xz,uObs.zw); return 1.-uObsK*max(smoothstep(1.75,1.05,a),smoothstep(4.1,3.1,b)); }
// Luz que se cuela entre las hojas de un árbol, muy por encima de la escena
float dap(vec3 P){ if(uDap<.5){ // luna por una ventana de cuatro cristales
    vec2 q=abs(vec2(P.x-9.6+(P.z-6.)*.42+P.y*.5,P.z-5.6+P.y*.5)); vec2 a=smoothstep(vec2(.12,.12),vec2(.38,.38),q)*smoothstep(vec2(6.7,4.6),vec2(6.2,4.1),q); return mix(1.,mix(.34,1.25,a.x*a.y),-uDap); }
   vec2 q=P.xz+P.y*.4+vec2(sin(uTime*.31),cos(uTime*.23))*.22; float n=ns(q*.42)*.62+ns(q*1.15+4.)*.38; return mix(.6,1.16,smoothstep(.34,.56,n)); }
float shade1(vec3 P, vec3 N){ if(uShOn<.5) return 1.; vec4 q=uSVP*vec4(P+N*.035,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1)))) return 1.;
  if(uPcf<.5) return texture(uShadow, vec3(s.xy, s.z-.002));
  float a=0., t=.95/float(textureSize(uShadow,0).x); s.z-=.0014; for(int i=0;i<4;i++) a+=texture(uShadow, vec3(s.xy+vec2((i&1)*2-1,(i&2)-1)*t, s.z)); return a*.25; }
vec3 lit(vec3 alb, vec3 N, vec3 P, float gl, float em){
  vec3 E=normalize(uEye-P); float sh=shade1(P,N)*obs(P)*dap(P), d=max(dot(N,uSun),0.);
  vec3 c=alb*(mix(uGnd,uSky,N.y*.5+.5)+uSunC*d*sh);
  vec3 H=normalize(uSun+E); c+=uSunC*sh*gl*.32*pow(max(dot(N,H),0.),36.);
  c+=uSky*pow(1.-max(dot(N,E),0.),3.)*(.1+gl*.35);
  for(int i=0;i<6;i++){ if(uLP[i].w<.02) break; vec3 q=uLP[i].xyz-P; float l=length(q), a=max(0.,1.-l/uLP[i].w); c+=alb*uLC[i]*a*a*(max(dot(N,q/max(l,.01)),0.)*.8+.2); }
  return c+alb*em*2.2; }
/* color: contraste, sombras frías y luces cálidas (GL.grade repite la misma cuenta) */
vec3 grade(vec3 c){ float l=dot(c,vec3(.213,.715,.072)); c=(mix(vec3(l),c,.86)-.5)*1.1+.5; return clamp(c*mix(vec3(.9,.92,1.1),vec3(1.05,1.,.93),smoothstep(.05,.6,l)),0.,1.); }
// Bruma que rodea el territorio
vec3 mist(vec3 c, vec3 P){ if(uMist.a<=0.) return c; if(P.y<-.08) c=mix(c,uMist.rgb*vec3(.3,.42,.54),smoothstep(-.1,-1.15,P.y)*.88); float k=max(rim(P.xz),0.); if(k<.05) return c; c*=mix(1.,.5,smoothstep(.2,6.5,k));
  float n=ns(P.xz*.32+vec2(uTime*.06,uTime*.03))*.65+ns(P.xz*.9-uTime*.05)*.35; return mix(c,uMist.rgb*(.7+.6*n),smoothstep(1.5,9.,k+(n-.5)*5.-P.y*.9)*uMist.a*.62); }
vec3 fin(vec3 c, vec3 P){ float f=clamp((distance(P,uEye)-uFogR.x)/(uFogR.y-uFogR.x),0.,1.); c=mist(mix(c,uFog,f*f),P); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return grade(pow(clamp(c,0.,1.),vec3(1./2.2))); }`;
  const FRAG = HEAD + 'in vec3 vP; flat in vec3 vC; flat in vec2 vM;' + LIGHT + `
void main(){ vec3 N=normalize(cross(dFdx(vP),dFdy(vP))); o=vec4(fin(lit(vC,N,vP,vM.y,vM.x),vP),1.-coc(vP)); }`;
  const NS = `float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/256.,0.).r; }
`;
  // Color fijo del suelo: se pinta una vez por mapa en una textura. En alfa, cuánto se ve la meseta bajo el sendero y su orilla
  const TB = HEAD + 'in vec2 u; out vec4 o; uniform sampler2D uNoise;\n' + NS + `
uniform sampler2D uField; uniform vec4 uFR; uniform vec3 uG1,uG2,uG3,uD1,uD2,uRock,uAu,uBu; uniform float uCloth, uRW;
float fb(vec2 p){ return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15; }
vec2 vor(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y), q=g+vec2(h21(i+g),h21(i+g+17.))-f; float d=dot(q,q); if(d<a){b=a;a=d;} else if(d<b) b=d; } return sqrt(vec2(a,b)); }
void main(){
  vec2 w=uFR.xy+u*uFR.zw; vec4 fd=texture(uField,u); float d=fd.r*2., r=fd.g*2., K=1.; vec3 c;
  float n1=ns(w*.45)*.6+ns(w*1.1+7.)*.4, n2=ns(w*2.6)*.6+ns(w*7.3+2.)*.4, th=ns(w*17.)*.6+ns(w*33.+5.)*.4;
  float edge=min(d-.56, r-uRW-.1); if(edge<.3) edge+=(ns(w*3.4)-.5)*.14;
  if(uCloth>3.5){ // tierra apisonada: capas, terrones y guijarros, más oscura lejos de las galerías
    c=mix(uG1,uG2,smoothstep(.25,.7,n1)); c=mix(c,uG3,smoothstep(.55,.85,ns(vec2(w.x*.35,w.y*1.3)+n1))*.4); c*=.78+.4*th; c*=mix(.72,1.,smoothstep(.0,.35,abs(ns(w*1.7+30.)-.5)*2.+n2*.25)); vec2 v=vor(w*1.9); c=mix(c,uG3*(1.05+.3*h21(floor(w*1.9))),smoothstep(.17,.1,v.x)*step(.62,ns(w*.9+60.)));
    float o1=length(max(abs(w-vec2(10.,6.1))-vec2(5.,1.2),0.))-6.6; c*=mix(1.,.55,smoothstep(.0,5.,o1)); }
  else if(uCloth>2.5){ // madera podrida: vetas largas, rajas, musgo y zonas blandas; fuera del tronco, suelo de bosque
    float y=w.y+sin(w.x*.3+n1*2.)*.4+ns(w*.35)*1.1, gr=ns(vec2(w.x*.5,y*5.))*.6+ns(vec2(w.x*1.5,y*15.))*.4; c=mix(uG1,uG2,smoothstep(.2,.8,gr)); c=mix(c,uG2*vec3(1.25,1.,.72),smoothstep(.55,.8,ns(w*.5+50.))*.5);
    c*=1.-.5*smoothstep(.05,.0,abs(ns(vec2(w.x*.32+5.,y*2.1))-.5))*smoothstep(.35,.6,ns(w*.9+9.)); c*=.86+.26*th; float o1=length(max(abs(w-vec2(10.,6.1))-vec2(5.,1.2),0.))-6.6; c=mix(c,uG3*(.6+.7*th)*(.75+.5*n2),max(smoothstep(.56,.74,ns(w*.5+21.)*.72+n2*.28)*.85,smoothstep(.6,3.4,o1+n2*1.6))); }
  else if(uCloth>1.5){ // azulejos: junta hundida, brillo desigual y alguna pieza de color
    vec2 k=floor(w*.4), f=fract(w*.4), b=min(f,1.-f)*2.5; float t=h21(k+3.), j=smoothstep(.09,.045,min(b.x,b.y)); c=mix(uG1,uG2,t); if(h21(k+31.)>.86) c=mix(c,uG3,.62); c*=.93+.1*n1; c*=1.-.12*smoothstep(.6,.8,ns(w*5.+t*40.)); c=mix(c,uRock*(.5+.3*th),j*.85); }
  else if(uCloth>.5){ vec2 k=floor(w*.5); float m=mod(k.x,2.)+mod(k.y,2.); c=m<.5?uG1:m<1.5?mix(uG1,uG3,.52):uG3; float wv=sin(w.x*70.)*sin(w.y*70.); c*=.93+.07*wv; c*=.9+.16*n1; }
  else { c=mix(uG1,uG2,smoothstep(.3,.62,n1)); c=mix(c,uG3,smoothstep(.5,.9,n2)*.35); float mo=smoothstep(.45,.75,ns(w*.8+21.)); c=mix(c,uG1*vec3(.85,1.,.75),mo*.5); float so=smoothstep(.56,.74,ns(w*.62+3.)*.75+n2*.25); c=mix(c,uRock*(.75+.5*n2),so*.6); c*=.8+.38*th; }
  if(uCloth<.5){ float g=dot(c,vec3(.3,.6,.1)); c=mix(vec3(g),c,.84)*.94; }
  // Del nido al enemigo: hierba, otoño y tierra quemada con brasas
  float cz=fd.b+(n1-.5)*.14, au=smoothstep(.5,.66,cz), bu=smoothstep(.7,.8,cz);
  if(uCloth>1.5) bu*=.35; else if(uCloth>.5) bu*=.75; else c=mix(c,uAu*(.55+.45*n2)*(.8+.38*th),au*.8);
  c=mix(c,uBu*(.75+.5*n2)*(.8+.38*th),bu*.9);
  if(bu>.02 && edge>-.05){ vec2 e=vor(w*.9+n2*.25); c*=mix(1.,.72,(1.-smoothstep(.0,.06,e.y-e.x))*bu); } // tierra seca agrietada
  vec3 soil=mix(uRock*.55,uRock,n2);
  { float k=smoothstep(.16,.0,edge); c=mix(c,soil,k); K*=1.-k; }
  if(edge<.02 && d<.75){ vec2 v=vor(w*2.7+n1); float cr=smoothstep(.0,.09,v.y-v.x); vec3 p=mix(uD1,uD2,n1*.6+n2*.4); p*=mix(.84,1.,cr)*(.86+.28*th);  p*=mix(1.,.62,smoothstep(.22,.56,d)); p=mix(p,p*uBu*6.,bu*.6); float k=smoothstep(.02,-.04,edge); c=mix(c,p,k); K*=1.-k; }
  o=vec4(sqrt(clamp(c,0.,1.)),K);
}`;
  const DEPTH = HEAD + 'void main(){}';
  const TV = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP; out vec3 vP, vN; void main(){ vP=aP; vN=aN; gl_Position=uVP*vec4(aP,1.); }`;
  const TF = HEAD + 'in vec3 vP, vN;' + LIGHT + `
uniform sampler2D uField, uGrid, uBase; uniform vec4 uFR; uniform vec3 uG1,uG2,uG3,uD1,uD2,uRock; uniform float uGridOn, uCloth, uRW; uniform vec4 uRing[2]; uniform vec3 uRingC[2]; uniform vec4 uHov; uniform vec3 uAu, uBu, uStone;
void main(){
  vec2 w=vP.xz, uv=(w-uFR.xy)/uFR.zw; vec4 fd=texture(uField,uv), bk=texture(uBase,uv); float d=fd.r*2., r=fd.g*2.;
  // Suelo continuo, sin facetas: solo las paredes empinadas conservan sus caras planas
  vec3 G=normalize(vN), N=normalize(mix(normalize(cross(dFdx(vP),dFdy(vP))),G,smoothstep(.6,.88,G.y))); N=normalize(N+vec3(ns(w*11.)-.5,0.,ns(w*11.+40.)-.5)*.22); float gl=0., em=0.; vec3 c=bk.rgb*bk.rgb;
  if(uCloth>1.5&&uCloth<2.5) gl=1.5*bk.a;
  if(N.y<.89) c=mix(c,uStone*(.45+.6*h21(floor(vec2((w.x+w.y)*2.,vP.y*3.))))*mix(1.,.6,smoothstep(.7,.8,fd.b)*(uCloth>1.5?.35:uCloth>.5?.75:1.)),smoothstep(.88,.72,N.y)*step(r,90.)*bk.a);
  if(vP.y<-.04) c=mix(c,uRock*.35,smoothstep(-.04,-.3,vP.y)*step(uRW+.3,r)*bk.a);
  if(uRW>0. && r<uRW+.15 && vP.y<.2){ float n2=ns(w*2.6)*.6+ns(w*7.3+2.)*.4; if(r<uRW+.1+(n2-.5)*.1){ float dp=smoothstep(uRW+.1,uRW-.35,r); float a=ns(w*3.+vec2(uTime*.25,-uTime*1.1)), b=ns(w*6.-vec2(uTime*.4,uTime*1.6)); vec3 wc=mix(vec3(.10,.36,.40),vec3(.015,.14,.24),dp); float foam=smoothstep(.72,.95,a*.6+b*.5+(1.-dp)*.35); c=mix(wc,vec3(.75,.9,.92),foam*.8); N=normalize(vec3((a-.5)*.55,1.,(b-.5)*.55)); gl=2.2; } }
  if(uGridOn>.5 && w.x>0.&&w.y>0.&&w.x<20.&&w.y<12.){ float ok=texelFetch(uGrid,ivec2(w),0).r; vec2 q=abs(fract(w)-.5); float bx=max(q.x,q.y); float ln=smoothstep(.40,.42,bx)*(1.-smoothstep(.45,.47,bx)); if(ok>.5) c=mix(c,vec3(1.,.93,.6),ln*.5+.10*step(bx,.42)); }
  if(uHov.w>0.){ vec2 q=abs(w-uHov.xy); if(max(q.x,q.y)<.48){ vec3 hc=uHov.z>.5?vec3(.35,1.,.2):vec3(1.,.12,.05); c=mix(c,hc,.45); em=.15; } }
  float ao=fd.a; if(vP.y<-.02) ao=mix(ao,1.,.4); vec3 col=lit(c*mix(vec3(.62,.66,.86)*ao,vec3(1.),ao),N,vP,gl,em);
  for(int i=0;i<2;i++) if(uRing[i].w>0.){ float q=distance(w,uRing[i].xy), a=smoothstep(.09,.0,abs(q-uRing[i].z))+step(q,uRing[i].z)*(d<.6?.34:.1); col=mix(col,uRingC[i],a*uRing[i].w); }
  o=vec4(fin(col,vP),1.-coc(vP));
}`;
  const PV = HEAD + `layout(location=0) in vec2 aQ; layout(location=1) in vec4 iP; layout(location=2) in vec4 iC; layout(location=3) in vec3 iK;
uniform mat4 uVP; uniform vec3 uR, uU; out vec2 q; out vec4 c; flat out vec3 k;
void main(){ q=aQ; c=iC; k=iK; float s=sin(iK.z), z=cos(iK.z); vec2 a=vec2(aQ.x*z-aQ.y*s, aQ.x*s+aQ.y*z)*iP.w; vec3 p=iP.xyz+(iK.x>1.5?vec3(a.x,0.,a.y):uR*a.x+uU*a.y); gl_Position=uVP*vec4(p,1.); }`;
  const PF = HEAD + `in vec2 q; in vec4 c; flat in vec3 k; out vec4 o;
void main(){ float r=length(q), a; if(k.x<.5) a=pow(max(0.,1.-r),1.6); else if(k.x<1.5) a=smoothstep(1.,.86,r)*(.78+.22*step(q.x*.4+q.y,.15)); else if(k.x<2.5) a=smoothstep(.14,.0,abs(r-.84)); else a=smoothstep(1.,.2,r); a*=c.a; if(a<.004) discard; o=vec4(c.rgb*a, a*(1.-k.y)); }`;

  const QV = HEAD + 'out vec2 u; void main(){ u=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(u*2.-1.,0.,1.); }';
  const QF = HEAD + `in vec2 u; uniform sampler2D uT; uniform vec2 uPx; uniform float uR, uN; out vec4 o;
void main(){ vec4 c=texture(uT,u); float k=1.-c.a; vec3 s=c.rgb; float w=1.;
  // Zona nítida sin nada borroso alrededor: no hace falta recorrer las muestras
  float bl=k; for(int i=0;i<4;i++) bl=max(bl,1.-texture(uT,u+vec2((i&1)*2-1,(i&2)-1)*.6*uR*uPx).a); if(bl>.02)
  for(int i=1;i<=20;i++){ float f=float(i); if(f>uN) break; float r=sqrt(f/uN), a=f*2.39996; vec4 q=texture(uT,u+vec2(cos(a),sin(a))*r*uR*uPx); float z=1.-q.a, m=smoothstep(r-.12,r+.02,max(min(k,z+.25),z*.9)*1.02)*(z>.02||k>.3?1.:0.); s+=q.rgb*m; w+=m; }
  vec3 v=s/w; vec2 p=(u-.5)*vec2(1.05,1.15); v*=1.-smoothstep(.32,.95,dot(p,p)*1.9)*.62; o=vec4(v,1.); }`;

  class GL {
    /* Color final de un tono plano, igual que en el sombreador */
    static grade(c) { const a = [0, 1, 2].map((i) => Math.pow((c[i] * (2.51 * c[i] + 0.03)) / (c[i] * (2.43 * c[i] + 0.59) + 0.14), 1 / 2.2)), l = a[0] * 0.213 + a[1] * 0.715 + a[2] * 0.072, t = Math.max(0, Math.min(1, (l - 0.05) / 0.55)), k = t * t * (3 - 2 * t); return a.map((x, i) => Math.max(0, Math.min(1, ((l + (x - l) * 0.86 - 0.5) * 1.1 + 0.5) * ([0.9, 0.92, 1.1][i] * (1 - k) + [1.05, 1, 0.93][i] * k)))); }
    constructor(canvas) {
      const g = (this.g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }));
      if (!g) throw new Error('webgl2');
      this.c = canvas; this.models = {}; this.batches = []; this.time = 0;
      this.main = this.prog(VERT, FRAG); this.depth = this.prog(VERT, DEPTH); this.terr = this.prog(TV, TF); this.pp = this.prog(PV, PF); this.post = this.prog(QV, QF); this.baker = this.prog(QV, TB); this.empty = g.createVertexArray(); this.ms = 4; this.taps = 20; this.pcf = 1; this.every = 1;
      const nz = new Uint8Array(65536); let sd = 7; for (let i = 0; i < nz.length; i++) { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; nz[i] = sd >>> 24; }
      g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, g.R8, 256, 256, 0, g.RED, g.UNSIGNED_BYTE, nz); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.REPEAT], [g.TEXTURE_WRAP_T, g.REPEAT]]) g.texParameteri(g.TEXTURE_2D, k, v);
      this.shFb = g.createFramebuffer(); this.stFb = g.createFramebuffer(); this.shadow(2048);
      this.pv = g.createVertexArray(); g.bindVertexArray(this.pv);
      const qb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      this.pb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.pb); [[1, 4, 0], [2, 4, 16], [3, 3, 32]].forEach(([l, n, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 44, o); g.vertexAttribDivisor(l, 1); });
      g.bindVertexArray(null);
    }
    prog(v, f) {
      const g = this.g, p = g.createProgram();
      for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(q)); g.attachShader(p, q); }
      g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
      const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = g.getUniformLocation(p, a); }
      return { p, u };
    }
    /* name: clave en EOA.MODELS; se construye la primera vez que se usa */
    model(name) {
      if (this.models[name]) return this.models[name];
      const b = new Builder(), g = this.g; EOA.buildModel(name, b);
      const vb = g.createBuffer(), ib = g.createBuffer(); g.bindVertexArray(null);
      g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(b.v), g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(b.i), g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, null);
      let r = 0, h = 0; for (let i = 0; i < b.v.length; i += 20) { r = Math.max(r, Math.hypot(b.v[i], b.v[i + 2])); h = Math.max(h, b.v[i + 1]); }
      const m = (this.models[name] = { name, vb, ib, n: b.i.length, r, h }); m.dyn = this.batch(m); this.batches.push(m.dyn); return m;
    }
    batch(m) {
      const g = this.g, q = { m, a: new Float32Array(16 * 8), n: 0, buf: g.createBuffer(), vao: g.createVertexArray() };
      g.bindVertexArray(q.vao); g.bindBuffer(g.ARRAY_BUFFER, m.vb);
      [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9], [4, 3, 11], [5, 3, 14], [6, 3, 17]].forEach(([l, n, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, 80, o * 4); });
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.ib); g.bindBuffer(g.ARRAY_BUFFER, q.buf);
      for (let i = 0; i < 4; i++) { g.enableVertexAttribArray(7 + i); g.vertexAttribPointer(7 + i, 4, g.FLOAT, false, 64, i * 16); g.vertexAttribDivisor(7 + i, 1); }
      g.bindVertexArray(null); return q;
    }
    static put(q, x, y, z, s = 1, o = {}) {
      if ((q.n + 1) * 16 > q.a.length) { const a = new Float32Array(q.a.length * 2); a.set(q.a); q.a = a; }
      const t = o.tint, i = q.n++ * 16;
      q.a.set([x, y, z, s, o.yaw || 0, o.pitch || 0, o.walk || 0, o.atk || 0, t ? t[0] : 0, t ? t[1] : 0, t ? t[2] : 0, t ? t[3] : 0, o.sx || 1, o.sy || 1, o.sz || 1, o.em || 0], i);
    }
    add(name, x, y, z, s, o) { GL.put(this.model(name).dyn, x, y, z, s, o); }
    upload(q, usage) { const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, q.buf); g.bufferData(g.ARRAY_BUFFER, q.a.subarray(0, q.n * 16), usage); }
    /* Copia de un lote fijo solo con lo que entra en pantalla; se rehace al mover la cámara */
    seen(q) {
      if (q.n * q.m.n < 3000) return q;
      const v = q.vis || (q.vis = this.batch(q.m)), m = this.vp, A = q.a, k = 1 / Math.tan(this.fov / 2), kx = k / this.aspect; if (v.key === m.join() + q.n) return v;
      v.key = m.join() + q.n; v.n = 0; if (v.a.length < q.a.length) v.a = new Float32Array(q.a.length);
      for (let i = 0; i < q.n * 16; i += 16) {
        const s = A[i + 3] * Math.max(A[i + 12], A[i + 13], A[i + 14]), r = Math.hypot(q.m.r, q.m.h) * s * 1.1 + 0.05, x = A[i], y = A[i + 1], z = A[i + 2], w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w < -r || Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) > w + r * (kx + 1) || Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) > w + r * (k + 1)) continue;
        v.a.set(A.subarray(i, i + 16), v.n++ * 16);
      }
      if (v.n) this.upload(v, this.g.DYNAMIC_DRAW); return v;
    }
    freeBatch(q) { if (q.vis) this.freeBatch(q.vis); this.g.deleteBuffer(q.buf); this.g.deleteVertexArray(q.vao); }

    camera(eye, target, fov, aspect) {
      this.eye = eye; const v = M4.look(eye, target); this.vp = M4.mul(M4.persp(fov, aspect, 0.5, 120), v);
      this.right = [v[0], v[4], v[8]]; this.up = [v[1], v[5], v[9]]; this.fwd = [-v[2], -v[6], -v[10]]; this.fov = fov; this.aspect = aspect;
    }
    project(x, y, z) { const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, w]; }
    ray(nx, ny, py) { const t = Math.tan(this.fov / 2), d = V.add(this.fwd, V.add(V.mul(this.right, nx * t * this.aspect), V.mul(this.up, ny * t))), k = (py - this.eye[1]) / d[1]; return V.add(this.eye, V.mul(d, k)); }

    shadow(n) {
      if (this.shN === n) return; const g = this.g; this.shN = n; this.stKey = null; g.deleteTexture(this.shTex || null); g.deleteTexture(this.stTex || null); g.activeTexture(g.TEXTURE0);
      const make = (fb) => {
        const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, n, n);
        for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b);
        g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return t;
      };
      this.stTex = make(this.stFb); this.shTex = make(this.shFb); // st: solo lo que no se mueve de sitio
      g.bindFramebuffer(g.FRAMEBUFFER, null);
    }
    /* Calidad: suavizado, muestras de enfoque, tamaño y frecuencia de la sombra */
    quality(p) { this.ms = Math.min(p.ms, this.g.getParameter(this.g.MAX_SAMPLES)); this.taps = p.taps; this.pcf = p.pcf; this.every = p.every; this.tick = 0; this.shadow(p.shadow); }
    /* Escena con suavizado de bordes → textura → pase de enfoque */
    target() {
      const g = this.g, w = this.c.width, h = this.c.height, q = this.rt; if (q && q.w === w && q.h === h && q.ms === this.ms) return q;
      if (q) { g.deleteFramebuffer(q.a); g.deleteFramebuffer(q.b); g.deleteRenderbuffer(q.c); g.deleteRenderbuffer(q.d); g.deleteTexture(q.t); }
      const n = (this.rt = { w, h, ms: this.ms, a: g.createFramebuffer(), b: g.createFramebuffer(), c: g.createRenderbuffer(), d: g.createRenderbuffer(), t: g.createTexture() });
      g.bindRenderbuffer(g.RENDERBUFFER, n.c); g.renderbufferStorageMultisample(g.RENDERBUFFER, this.ms, g.RGBA8, w, h); g.bindRenderbuffer(g.RENDERBUFFER, n.d); g.renderbufferStorageMultisample(g.RENDERBUFFER, this.ms, g.DEPTH_COMPONENT24, w, h);
      g.bindFramebuffer(g.FRAMEBUFFER, n.a); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, n.c); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, n.d);
      g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, n.t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
      g.bindFramebuffer(g.FRAMEBUFFER, n.b); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, n.t, 0); g.bindFramebuffer(g.FRAMEBUFFER, null); return n;
    }
    finish(R) {
      const g = this.g, q = this.rt; g.bindFramebuffer(g.READ_FRAMEBUFFER, q.a); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, q.b); g.blitFramebuffer(0, 0, q.w, q.h, 0, 0, q.w, q.h, g.COLOR_BUFFER_BIT, g.NEAREST);
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.DEPTH_TEST); g.useProgram(this.post.p); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, q.t); g.uniform1i(this.post.u.uT, 3); g.uniform2f(this.post.u.uPx, 1 / q.w, 1 / q.h); g.uniform1f(this.post.u.uR, R * q.h); g.uniform1f(this.post.u.uN, this.taps); g.bindVertexArray(this.empty); g.drawArrays(g.TRIANGLES, 0, 3);
    }

    /* env: luz, colores y niebla; statics: lotes fijos; terrain: opcional; parts: Float32Array */
    render(o) {
      const g = this.g, e = o.env, all = this.batches.concat(o.statics || []).filter((q) => q.n), U = (P) => {
        g.useProgram(P.p); const u = P.u; g.uniformMatrix4fv(u.uVP, false, this.vp); g.uniform1f(u.uTime, this.time); g.uniform3fv(u.uEye, this.eye); g.uniform3fv(u.uSun, e.sun); g.uniform3fv(u.uSunC, e.sunC); g.uniform3fv(u.uSky, e.sky); g.uniform3fv(u.uGnd, e.gnd);
        g.uniform3fv(u.uFog, e.fog); g.uniform4fv(u.uMist, o.terrain && e.mist ? e.mist : [0, 0, 0, 0]); g.uniform2fv(u.uFogR, o.fogR || [900, 1000]); g.uniformMatrix4fv(u.uSVP, false, svp); g.uniform1f(u.uShOn, o.noShadow ? 0 : 1); g.uniform1f(u.uPcf, this.pcf); g.uniform3fv(u.uFoc, o.focus || [1, 9, 0]); g.uniform4fv(u.uObs, o.observer || [0, 0, 0, 0]); g.uniform1f(u.uObsK, o.observer ? 0.62 : 0); g.uniform1i(u.uShadow, 0); g.uniform1f(u.uDap, e.dap === undefined ? 1 : e.dap); g.uniform1i(u.uNoise, 4);
        const lp = new Float32Array(24).fill(0), lc = new Float32Array(18); for (let i = 0; i < 6; i++) lp[i * 4 + 3] = 0.01; (o.lights || []).slice(0, 6).forEach((l, i) => { lp.set(l.p, i * 4); lp[i * 4 + 3] = l.r; lc.set(l.c, i * 3); }); g.uniform4fv(u.uLP, lp); g.uniform3fv(u.uLC, lc);
      };
      const c = [10, 0, 6], svp = M4.mul(M4.ortho(15, 13, 1, 60), M4.look(V.add(c, V.mul(e.sun, 30)), c));
      for (const q of this.batches) if (q.n) this.upload(q, g.DYNAMIC_DRAW);
      const fixed = o.statics || [], draw = (list, sh) => { for (const q of list) { if (!q.n || (sh && q.noCast)) continue; g.bindVertexArray(q.vao); g.drawElementsInstanced(g.TRIANGLES, q.m.n, g.UNSIGNED_INT, 0, q.n); } };
      g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.depthMask(true);
      // Con menos calidad la sombra se recalcula cada pocos cuadros
      if (!o.noShadow && (o.fb || (this.tick = (this.tick || 0) + 1) % this.every === 1 % this.every)) {
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, null);
        const N = this.shN; g.viewport(0, 0, N, N); g.useProgram(this.depth.p); g.uniformMatrix4fv(this.depth.u.uVP, false, svp); g.uniform1f(this.depth.u.uTime, this.time);
        g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 3);
        // Plantas y rocas se guardan aparte y se repasan cada 4 veces: su vaivén es lento
        if (o.fb || this.stKey !== o.statics || ++this.stN >= 4) { this.stN = 0; this.stKey = o.fb ? null : o.statics; g.bindFramebuffer(g.FRAMEBUFFER, this.stFb); g.clear(g.DEPTH_BUFFER_BIT); draw(fixed, true); }
        g.bindFramebuffer(g.READ_FRAMEBUFFER, this.stFb); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.shFb); g.blitFramebuffer(0, 0, N, N, 0, 0, N, N, g.DEPTH_BUFFER_BIT, g.NEAREST);
        g.bindFramebuffer(g.FRAMEBUFFER, this.shFb); draw(this.batches, true); g.disable(g.POLYGON_OFFSET_FILL);
      }
      g.bindFramebuffer(g.FRAMEBUFFER, o.fb || this.target().a); g.viewport(0, 0, o.w || this.c.width, o.h || this.c.height);
      const F = GL.grade(o.terrain && e.mist ? e.mist : e.fog); g.clearColor(F[0], F[1], F[2], o.fb ? 1 : 0); if (o.clear) g.clearColor(...o.clear); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.shTex);
      const shown = o.fb ? all : this.batches.concat(fixed.map((q) => (q.n ? this.seen(q) : q))); U(this.main); draw(shown);
      if (o.terrain) { U(this.terr); o.terrain(g, this.terr.u); }
      if (o.parts && o.parts.n) {
        const P = this.pp; g.useProgram(P.p); g.uniformMatrix4fv(P.u.uVP, false, this.vp); g.uniform3fv(P.u.uR, this.right); g.uniform3fv(P.u.uU, this.up);
        g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); g.depthMask(false); g.bindVertexArray(this.pv); g.bindBuffer(g.ARRAY_BUFFER, this.pb); g.bufferData(g.ARRAY_BUFFER, o.parts.a.subarray(0, o.parts.n * 11), g.DYNAMIC_DRAW); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, o.parts.n); g.depthMask(true); g.disable(g.BLEND);
      }
      if (!o.fb) this.finish(o.blur || 0.014);
      g.bindVertexArray(null); for (const q of this.batches) q.n = 0;
    }
    /* Pinta con el programa del suelo una textura de w×h con reducciones para verla de lejos */
    bake(w, h, set) {
      const g = this.g, t = g.createTexture(), fb = g.createFramebuffer(), P = this.baker, x = g.getExtension('EXT_texture_filter_anisotropic'); g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(w, h))), g.RGBA8, w, h);
      for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.viewport(0, 0, w, h); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.useProgram(P.p); g.uniform1i(P.u.uNoise, 4); set(g, P.u); g.bindVertexArray(this.empty); g.drawArrays(g.TRIANGLES, 0, 3);
      g.bindVertexArray(null); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(fb); g.activeTexture(g.TEXTURE5); g.generateMipmap(g.TEXTURE_2D); return t;
    }
    /* Dibuja en una textura aparte y devuelve un canvas 2D (iconos y miniaturas) */
    snapshot(w, h, opts, out = 0.5) {
      const g = this.g, fb = g.createFramebuffer(), rb = g.createRenderbuffer(), db = g.createRenderbuffer();
      g.bindRenderbuffer(g.RENDERBUFFER, rb); g.renderbufferStorage(g.RENDERBUFFER, g.RGBA8, w, h); g.bindRenderbuffer(g.RENDERBUFFER, db); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, w, h);
      g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, rb); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, db);
      this.render(Object.assign({ fb, w, h }, opts)); g.bindFramebuffer(g.FRAMEBUFFER, fb);
      const d = new Uint8ClampedArray(w * h * 4), f = new Uint8ClampedArray(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(d.buffer));
      for (let y = 0; y < h; y++) f.set(d.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(fb); g.deleteRenderbuffer(rb); g.deleteRenderbuffer(db);
      const a = document.createElement('canvas'); a.width = w; a.height = h; a.getContext('2d').putImageData(new ImageData(f, w, h), 0, 0);
      const c = document.createElement('canvas'); c.width = w * out; c.height = h * out; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, c.width, c.height); return c;
    }
  }
  EOA.GL = GL;
})(window);
