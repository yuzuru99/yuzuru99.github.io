/* One sky. Three volumetric cloud plates, rendered once and relit live, drawn as one view or as strips.
   In a plate: red = low sun, green = key light, blue = ambient, alpha = cover. */
(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const P = {
  dusk:  { top: [.003, .007, .038], mid: [.035, .045, .19], hor: [.92, .25, .12], sun: [3.0, .92, .34], key: [.045, .075, .23], amb: [.022, .034, .125], glow: 1, stars: .45, aur: 0, pw: 1.35 },
  day:   { top: [.010, .070, .34], mid: [.05, .23, .70], hor: [.50, .70, .95], sun: [1.6, 1.5, 1.35], key: [.62, .74, .94], amb: [.09, .18, .40], glow: .45, stars: 0, aur: 0, pw: 1.15 },
  night: { top: [.0012, .003, .014], mid: [.004, .013, .052], hor: [.018, .055, .15], sun: [.035, .08, .2], key: [.060, .112, .27], amb: [.005, .010, .034], glow: .05, stars: 1, aur: 0, pw: 1.3 },
  moon:  { top: [.0015, .004, .015], mid: [.006, .020, .058], hor: [.045, .095, .18], sun: [.20, .31, .48], key: [.115, .19, .34], amb: [.007, .015, .042], glow: .1, stars: .9, aur: 0, pw: 1.2, disc: [.80, .90, 1.12, .062] },
  red:   { top: [.006, .001, .006], mid: [.045, .003, .014], hor: [.52, .022, .028], sun: [2.1, .13, .09], key: [.045, .014, .045], amb: [.020, .004, .016], glow: .35, stars: .3, aur: 0, pw: 1.5, disc: [.80, .050, .030, .15] },
  storm: { top: [.0040, .0068, .0090], mid: [.017, .028, .034], hor: [.10, .125, .118], sun: [.16, .18, .165], key: [.062, .090, .098], amb: [.011, .018, .022], glow: .04, stars: 0, aur: 0, pw: 1.1, storm: 1 },
  sea:   { top: [.002, .014, .026], mid: [.010, .070, .098], hor: [1.0, .33, .11], sun: [2.7, .92, .30], key: [.022, .13, .165], amb: [.007, .042, .06], glow: .9, stars: .2, aur: 0, pw: 1.4 },
  aurora:{ top: [.001, .005, .010], mid: [.003, .020, .030], hor: [.008, .085, .058], sun: [.04, .33, .20], key: [.018, .10, .088], amb: [.004, .017, .023], glow: .08, stars: .9, aur: 1, pw: 1.2 },
  mist:  { top: [.004, .024, .038], mid: [.020, .092, .118], hor: [.30, .44, .42], sun: [.86, .94, .80], key: [.080, .175, .19], amb: [.018, .050, .062], glow: .45, stars: .1, aur: 0, pw: 1.3 },
  gold:  { top: [.002, .005, .020], mid: [.014, .024, .078], hor: [.72, .40, .10], sun: [2.5, 1.35, .33], key: [.035, .065, .17], amb: [.014, .024, .068], glow: .9, stars: .5, aur: 0, pw: 1.45 },
  rose:  { top: [.007, .009, .044], mid: [.066, .042, .15], hor: [.86, .26, .27], sun: [2.5, .80, .66], key: [.085, .072, .20], amb: [.036, .029, .105], glow: .8, stars: .3, aur: 0, pw: 1.35 },
  dawn:  { top: [.009, .032, .150], mid: [.105, .135, .40], hor: [1.30, .55, .32], sun: [3.5, 1.5, .74], key: [.17, .19, .41], amb: [.062, .078, .215], glow: 1.15, stars: .1, aur: 0, pw: 1.28 },
};
const KEYS = ['top', 'mid', 'hor', 'sun', 'key', 'amb'], NUM = ['glow', 'stars', 'aur', 'pw'];
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const COMMON = `precision highp float;
uniform vec2 R;uniform float T,S,HY,YAW,PW,DROP;uniform vec3 top,mid,hor,sun,key,amb,LC,M;uniform vec4 L;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec4 plate(sampler2D s,vec2 p,float row,float H,float k,float drift){
  vec2 q=vec2((p.x-R.x*.5)/S/2048.+.5+YAW*k+drift,((p.y-HY*R.y-DROP*k*R.y)/S+row)/H);
  if(q.y<-.01)return vec4(0.);
  q+=(vec2(vn(q*vec2(9.,5.)+T*.035),vn(q*vec2(8.,6.)+7.-T*.03))-.5)*.0065;
  q=vec2(clamp(q.x,.003,.997),clamp(q.y,.001,.994));
  // the plates hold 8 bits a channel: average the flat areas so gradients stay smooth, keep the edges sharp
  vec2 e=vec2(1./2048.,1./H);vec4 c=texture2D(s,q),b=c;
  b+=texture2D(s,q+e*vec2(3.6,1.5));b+=texture2D(s,q-e*vec2(3.6,1.5));b+=texture2D(s,q+e*vec2(-1.5,3.6));b+=texture2D(s,q-e*vec2(-1.5,3.6));
  b+=texture2D(s,q+e*vec2(5.2,-4.4));b+=texture2D(s,q-e*vec2(5.2,-4.4));b/=7.;vec4 d=abs(c-b);
  c=mix(b,c,smoothstep(.007,.030,max(max(d.r,d.g),max(d.b,d.a))));
  return vec4(c.rgb*c.rgb*vec3(2.3,.86,.96),c.a);
}
vec3 light(vec4 c,vec2 p){
  vec3 o=sun*pow(max(c.r/2.3,1e-5),PW)*2.3+key*c.g+amb*c.b;
  float d=length((p-L.xy)/R.y);o+=LC*L.z*(c.b*.75+c.g*.45)*exp(-d*d/(L.w*L.w));
  d=length((p-M.xy)/R.y);o+=(sun*.14+key*.65+.012)*M.z*(c.g*.6+c.b*.5)*exp(-d*d*15.);
  return o;
}`;
const BACK = COMMON + `
uniform sampler2D F,C,K;uniform float GL,ST,AU,NA,CE;uniform vec4 ME,NB,DC,QR;uniform vec3 DK;
float nm(vec2 p){vec2 q=(p-NB.xy)/NB.zw;return (q.x<0.||q.x>1.||q.y<0.||q.y>1.)?0.:texture2D(K,q).a;}
float stars(vec2 p,float n){vec2 g=p*n,i=floor(g),f=fract(g)-.5;float r=h1(i);vec2 o=(vec2(h1(i+3.1),h1(i+7.7))-.5)*.7;float d=length(f-o);return 1.35*step(.86,r)*smoothstep(.10*(.35+r*r*.65),0.,d)*(.56+.44*sin(T*(.6+r*2.4)+r*60.))*(.3+.9*h1(i+9.));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float y=p.y/R.y,hz=HY;
  vec3 c=mix(top,mid,pow(clamp(y/hz,1e-4,1.),1.55));
  vec2 sp=vec2(R.x*.5+(.14-YAW*.55)*2048.*S,(HY-.012)*R.y);
  float r=length((p-sp)/vec2(R.y*1.15,R.y)),e=(y-hz)/.115;
  c+=hor*exp(-e*e)*(.32+.68*exp(-r*2.1));
  c+=(sun*.34+hor*.2)*GL*(exp(-r*7.5)*.62+exp(-r*34.)*1.5);
  float up=smoothstep(hz,hz*.45,y),dsk=0.;
  vec2 qd=max(abs(p-QR.xy)-QR.zw,0.);float qt=QR.z>0.?smoothstep(0.,R.y*.07,length(qd)):1.;
  if(DC.w>.003){vec2 v=(p-DC.xy)/DC.z;float d=length(v);dsk=smoothstep(1.+1.5/DC.z,1.-1.5/DC.z,d);
    vec2 w=mat2(.83,-.55,.55,.83)*v+13.7;w+=(vec2(vn(w*1.7),vn(w*1.7+5.3))-.5)*.9;float ma=vn(w*1.55)*.5+vn(w*3.3+2.)*.28+vn(w*7.1)*.14+vn(w*15.)*.08;vec3 mo=DK*(.40+.74*smoothstep(.34,.60,ma))*(1.-.30*d*d)*(.62+.52*smoothstep(-.9,.9,dot(v,vec2(-.55,-.75))));
    c=mix(c+DK*DC.w*(exp(-max(d-1.,0.)*1.5)*.10+exp(-max(d-1.,0.)*.42)*.045),mo*1.1,dsk*DC.w);}
  if(ST>.01&&y<hz){vec2 q=p/R.y+vec2(YAW*.35,0.);vec2 mq=mat2(.82,-.57,.57,.82)*q;float my=(mq.y+.12)/.17,mw=exp(-my*my)*(.35+.65*vn(mq*vec2(3.,7.)+3.))*(.5+.8*vn(mq*13.));float s=(stars(q,46.)+stars(q+4.7,88.)*.62+stars(q+1.3,150.)*(.35+mw*1.5)*.5)*mix(.05,1.,qt);
    c+=(vec3(.82,.9,1.)*s*.85+vec3(.045,.065,.13)*mw*mw*.5)*ST*up*(1.-dsk);
    vec2 a=ME.xy,pa=p/R.y-a,ba=ME.zw-a;float l=dot(ba,ba);if(l>1e-5){float k=clamp(dot(pa,ba)/l,0.,1.),d=length(pa-ba*k);c+=(vec3(.9,.95,1.)*exp(-d*d*380000.)*2.2+vec3(.3,.45,.7)*exp(-d*170.)*.35)*k*k*ST;}}
  if(AU>.01&&y<hz+.05){vec2 q=p/R.y;float a=0.;for(int i=0;i<3;i++){float f=float(i),bx=q.x*1.25+f*1.9+YAW;float ln=.30+f*.055+.10*sin(bx*1.7+T*.09+f)+.05*sin(bx*4.1-T*.13);float dy=ln-q.y;float ray=.55+.45*vn(vec2(bx*16.+sin(T*.1)*2.,T*.22+f*9.));a+=smoothstep(-.035,.02,dy)*exp(-max(dy,0.)*8.5)*ray*(.8-f*.18);}
    c+=(vec3(.015,.36,.19)*a*a+vec3(.05,.05,.26)*a*a*.4)*AU*.42*smoothstep(hz+.05,hz-.25,y);}
  {float d=length((p-L.xy)/R.y)/.75;c+=LC*L.z*.10*exp(-d*d);}
  float dr=sin(T*.018)*.010;
  if(CE>.01){for(int i=0;i<2;i++){float f=float(i),yc=mix(-.02,-.17,f);vec2 pc=vec2(mix(R.x-p.x,p.x,f)+T*mix(2.,5.,f)-R.x*.1,(HY+DROP*.8)*R.y-(p.y-(yc-(1.-CE)*.4)*R.y)*mix(1.5,1.05,f));vec4 q=plate(C,pc,520.,1000.,.8,dr);vec3 l=light(q,p)*mix(.30,.62,f);float a=q.a*CE;c=c*(1.-a)+l*CE;}
    vec2 rp=vec2(p.x+p.y*.16,p.y)/R.y;float rn=0.;for(int i=0;i<2;i++){float f=float(i);vec2 g=vec2(rp.x*mix(190.,110.,f),rp.y*mix(5.,3.,f)-T*mix(9.,7.,f));float hh=h1(floor(vec2(g.x,g.y+h1(vec2(floor(g.x),f))*17.)));rn+=step(.955,hh)*smoothstep(.5,.0,abs(fract(g.x)-.5))*(1.-fract(g.y+h1(vec2(floor(g.x),f))*17.))*mix(.5,1.,f);}c+=vec3(.55,.68,.70)*rn*.085*CE*mix(.12,1.,qt);}
  vec4 f=plate(F,p,541.,820.,.55,dr*.5);vec3 fc=light(f,p);fc=mix(fc,(hor*.55+mid*.5)*f.a,.36);c=c*(1.-f.a)+fc;
  if(NA>.003){
    vec2 v=sp-p;float sh=0.,j=(h1(p)-.5)*.045;for(int i=1;i<=12;i++){float f=float(i)/12.;sh+=nm(p+v*(f*.55+j))*(1.-f*.75);}
    float fall=length(v/R.y);c*=1.-min(sh*.217,1.)*.62*exp(-fall*1.7)*NA;
    vec3 nc=mix(vec3(.62,.70,.94),vec3(1.5,1.12,.90),exp(-fall*1.5))*1.25;
    float lo=smoothstep(NB.y+NB.w*.30,NB.y+NB.w*.98,p.y);nc=mix(nc,hor*1.05+mid*.9+nc*.25,lo*.72);
    c=mix(c,nc,nm(p)*NA);}
  vec4 m=plate(C,p,520.,1000.,.8,dr);vec3 mc=light(m,p);mc=mix(mc,(hor*.45+mid*.6)*m.a,.10);c=c*(1.-m.a)+mc;
  c=pow(max(film(c*1.05),1e-5),vec3(1./2.2));c+=(h1(p+fract(T))-.5)/200.;gl_FragColor=vec4(c,1.);
}`;
const FRONT = COMMON + `
uniform sampler2D N;uniform float OY;
void main(){
  vec2 p=vec2(gl_FragCoord.x,OY-gl_FragCoord.y);vec4 n=plate(N,p,70.,700.,1.15,sin(T*.021+1.)*.014);vec3 c=light(n,p);
  float a=n.a;c=a>.002?c/a:c;c=pow(max(film(c*1.05),1e-5),vec3(1./2.2));c+=(h1(p+fract(T))-.5)/200.;gl_FragColor=vec4(c*a,a);
}`;

function prog(cv, fs, names, alpha) {
  const gl = cv.getContext('webgl', { alpha, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.SCISSOR_TEST);
  const u = {}; for (const k of names) u[k] = gl.getUniformLocation(p, k); return { gl, u, cv };
}
const clampTex = (gl) => { for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
const load = (o, src, unit, name) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const { gl, u } = o; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); clampTex(gl); gl.uniform1i(u[name], unit); ok(); }; i.onerror = no; i.src = src; });
const mix = (a, b, k) => a + (b - a) * k;

window.Sky = async function (backEl, frontEl, name) {
  const U = ['R', 'T', 'S', 'HY', 'YAW', 'PW', 'DROP', 'L', 'LC', 'M', ...KEYS];
  let B, N; try { B = prog(backEl, BACK, [...U, 'F', 'C', 'K', 'GL', 'ST', 'AU', 'ME', 'NA', 'NB', 'DC', 'DK', 'CE', 'QR'], false); N = prog(frontEl, FRONT, [...U, 'N', 'OY'], true); } catch (e) { console.warn(e); }
  if (!B || !N) return null;
  await Promise.all([load(B, 'img/far.webp', 0, 'F'), load(B, 'img/mid.webp', 1, 'C'), load(N, 'img/near.webp', 0, 'N')]);
  // a strip: x0, x1 in px, its mixed palette, horizon hy, yaw, drop (clouds sink), lift (near clouds rise), disc at dx, dy
  const st = { strips: [], name: 0, ny: 0 };
  let q = 1, dpr = 1, w = 1, h = 1, NW = 1, NH = 1, tex, last = 0, mx = -1, my = -1, mi = 0, mt = 0, tx = -1, ty = -1, met = null, nextMet = 3, nextL = 1, L = { x: 0, y: 0, p: 0, q: [], i: -1 };
  const t0 = performance.now();
  let was = '';
  function size() {
    const key = [backEl.clientWidth, backEl.clientHeight, frontEl.clientHeight, devicePixelRatio, q].join(); if (key === was) return; was = key;
    w = backEl.clientWidth; h = backEl.clientHeight; dpr = Math.min(devicePixelRatio || 1, w < 800 ? 1.5 : 1.25) * q;
    for (const o of [B, N]) { o.cv.width = Math.round(w * dpr); o.cv.height = Math.round(o.cv.clientHeight * dpr); o.gl.viewport(0, 0, o.cv.width, o.cv.height); } write();
  }
  function write() { // the name is drawn once per size, then lit by the shader
    if (!name) return; const lines = w / h < .8 ? name.tall : name.wide, c = document.createElement('canvas'), x = c.getContext('2d'), font = (s) => `${name.weight} ${s}px "${name.font}"`, tr = -.04, wide = (s, t) => x.measureText(t).width + tr * s * (t.length - 1);
    x.font = font(100); const W1 = Math.max(...lines.map((t) => wide(100, t))) / 100, cap = .70, gap = .15, tall = lines.length * cap + (lines.length - 1) * gap;
    const fs = Math.min(w * (lines.length > 1 ? .86 : .90) / W1, h * (lines.length > 1 ? .45 : .46) / tall), D = Math.min(dpr, 4000 / (W1 * fs));
    NW = W1 * fs + 8; NH = tall * fs + 8; c.width = Math.ceil(NW * D); c.height = Math.ceil(NH * D); x.font = font(fs * D); x.fillStyle = '#fff';
    lines.forEach((t, i) => { let at = (4 + (W1 * fs - wide(fs * D, t) / D) / 2) * D; for (const ch of t) { x.fillText(ch, at, (4 + (cap + i * (cap + gap)) * fs) * D); at += x.measureText(ch).width + tr * fs * D; } });
    const { gl, u } = B; gl.activeTexture(gl.TEXTURE2); tex = tex || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); clampTex(gl); gl.uniform1i(u.K, 2);
  }
  function flash(x, y, power = 1) { const t = performance.now(); L.x = x; L.y = y; L.i = st.whole ? -1 : st.strips.findIndex((s) => x >= s.x0 && x < s.x1); L.q = [[t, .55], [t + 60, .12], [t + 105, 1], [t + 190, .3], [t + 240, .7], [t + 620, 0]].map(([a, b]) => [a, b * power]); }
  function draw(now) {
    const t = calm ? 40 : (now - t0) / 1000, dt = Math.min(.05, Math.max(0, t - last)); last = t;
    if (tx >= 0) { if (mx < 0) { mx = tx; my = ty; } mx += (tx - mx) * .09; my += (ty - my) * .09; mi += (mt - mi) * .05; }
    L.p = 0; for (let i = 0; i < L.q.length - 1; i++) if (now >= L.q[i][0] && now < L.q[i + 1][0]) L.p = mix(L.q[i][1], L.q[i + 1][1], (now - L.q[i][0]) / (L.q[i + 1][0] - L.q[i][0]));
    const stormy = st.strips.find((s) => s.pal.storm > .5);
    if (!calm && stormy) { nextL -= dt; if (nextL < 0) { nextL = 2 + Math.random() * 3.6; flash(mix(stormy.x0, stormy.x1, .1 + Math.random() * .8), h * (stormy.hy + .03 + Math.random() * .1), .5 + Math.random() * .5); } }
    if (!calm) { nextMet -= dt; if (nextMet < 0) { nextMet = 4 + Math.random() * 8; met = { x: Math.random() * w / h, y: .03 + Math.random() * .2, a: .35 + Math.random() * .35, t: 0, d: Math.random() < .5 ? -1 : 1 }; } }
    let ME = [0, 0, 0, 0]; if (met) { met.t += dt / .75; if (met.t > 1.35) met = null; else { const p = (k) => { k = Math.min(1, Math.max(0, k)); return [met.x + met.d * Math.cos(met.a) * k * .5, met.y + Math.sin(met.a) * k * .5]; }; ME = [...p(met.t - .35), ...p(met.t)]; } }
    const s = Math.max(w / 2048 * 1.2, h / 1180 * .98) * dpr, par = mx < 0 ? 0 : (mx / w - .5) * mi;
    for (const o of [B, N]) { const { gl, u, cv } = o; gl.uniform2f(u.R, cv.width, h * dpr); gl.uniform1f(u.T, t); gl.uniform1f(u.S, s); gl.uniform3f(u.LC, 1.5, 1.75, 2.3); gl.uniform3f(u.M, mx * dpr, my * dpr, mi); }
    B.gl.uniform4f(B.u.ME, ...ME); N.gl.uniform1f(N.u.OY, h * dpr);
    st.strips.forEach((z, i) => {
      const a = Math.round(Math.max(0, z.x0) * dpr), b = Math.round(Math.min(w, z.x1) * dpr); if (b - a < 1) return;
      const cur = z.pal;
      for (const o of [B, N]) { const { gl, u, cv } = o; gl.scissor(a, 0, b - a, cv.height); gl.uniform1f(u.HY, z.hy); gl.uniform1f(u.YAW, z.yaw + par * -.012); gl.uniform1f(u.DROP, (z.drop || 0) - (o === N ? z.lift || 0 : 0)); gl.uniform1f(u.PW, cur.pw); for (const n of KEYS) gl.uniform3fv(u[n], cur[n]); gl.uniform4f(u.L, L.x * dpr, L.y * dpr, L.i === i || L.i < 0 ? L.p : 0, .34); }
      const { gl, u } = B, d = cur.disc, di = cur.di;
      gl.uniform1f(u.CE, Math.min(1, cur.storm)); const qr = z.quiet; if (qr) gl.uniform4f(u.QR, qr[0] * dpr, qr[1] * dpr, qr[2] * dpr, qr[3] * dpr); else gl.uniform4f(u.QR, 0, 0, 0, 0); gl.uniform1f(u.GL, cur.glow); gl.uniform1f(u.ST, cur.stars); gl.uniform1f(u.AU, cur.aur); gl.uniform1f(u.NA, name ? st.name : 0); gl.uniform4f(u.NB, (w / 2 - NW / 2 - par * 10) * dpr, (h * (z.hy + st.ny) - NH) * dpr, NW * dpr, NH * dpr);
      if (d) { gl.uniform4f(u.DC, ((z.x0 + z.x1) / 2 + (z.dx || 0) * h) * dpr, (z.dy || .3) * h * dpr, d[3] * h * dpr * (z.dr || 1), di); gl.uniform3f(u.DK, d[0], d[1], d[2]); } else gl.uniform4f(u.DC, 0, 0, 1, 0);
      B.gl.drawArrays(B.gl.TRIANGLES, 0, 3); N.gl.drawArrays(N.gl.TRIANGLES, 0, 3);
    });
  }
  size();
  if (!calm) { addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX; ty = e.clientY; mt = 1; }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { mt = 0; }); }
  return { st, draw, flash, size, P, calm, slower() { if (q > .7) { q *= .8; size(); return true; } } };
};
// weighted mix of palettes: [[name, weight], ...]
window.Sky.mix = (list) => { const o = { disc: null, di: 0, storm: 0 }; for (const n of KEYS) o[n] = [0, 0, 0]; for (const n of NUM) o[n] = 0; let best = 0; for (const [name, k] of list) { if (k < .001) continue; const c = P[name]; for (const n of KEYS) for (let i = 0; i < 3; i++) o[n][i] += c[n][i] * k; for (const n of NUM) o[n] += c[n] * k; o.storm += (c.storm || 0) * k; if (c.disc) { o.di += k; if (k > best) { best = k; o.disc = c.disc; } } } return o; };
window.Sky.P = P; window.Sky.css = (c) => 'rgb(' + c.map((x) => { x *= 1.05; x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); return Math.round(Math.pow(Math.min(1, Math.max(0, x)), 1 / 2.2) * 255); }).join(',') + ')';
})();
