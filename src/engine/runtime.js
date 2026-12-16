/**
 * Brand Gradient runtime: a dependency-free WebGL2 animated gradient.
 *
 * The app renders with this file directly, and the code exporter embeds it
 * verbatim (with `export` keywords stripped), so the code people ship is the
 * same code the preview runs. Keep it plain, self-contained JavaScript.
 * Types live in runtime.d.ts.
 */

export const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.0-1.0,0.0,1.0);}`;

export const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uColors[5]; uniform int uCount;
uniform float uSoftness, uGrain, uAngle, uIntensity, uScale, uSeed;
uniform int uStyle; uniform vec3 uBg; uniform int uRibbons;
uniform vec3 uFrame; // composition frame: center x, center y, size (px). Defaults to the whole canvas.
uniform float uWidth, uTwist, uCurve, uFibers, uSpread, uGlow;
uniform float uRings, uRelief, uTilt, uSheen, uDetail; uniform int uDrops;
uniform float uSafe; // 1: keep every pixel light enough for dark text
out vec4 o;

// 2D simplex noise (Ashima Arts, MIT)
vec3 permute(vec3 x){return mod(((x*34.0)+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1,0):vec2(0,1);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod(i,289.0);
  vec3 p=permute(permute(i.y+vec3(0,i1.y,1))+i.x+vec3(0,i1.x,1));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 a0=x-floor(x+0.5);
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
// hash12 (Dave Hoskins, MIT): stable at large pixel coordinates, unlike sin-based hashes
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}

// Smoothly sample the palette as a gradient, 0..1
vec3 palette(float x){
  float f=clamp(x,0.0,1.0)*float(uCount-1);
  int i=min(int(f),uCount-2);
  return mix(uColors[i],uColors[i+1],smoothstep(0.0,1.0,f-float(i)));
}

// Geometry of ribbon k at p: centerline height y, perpendicular distance d,
// position along the band s, twist facing c, and width w.
void band(int k,vec2 p,float t,out float y,out float d,out float s,out float c,out float w,out float ph){
  float fk=float(k);
  ph=fk*2.39+fract(uSeed*0.1234)*6.2832;
  // centerline: two slow sine waves (and their derivative, for perpendicular distance)
  float a=t*0.35+ph, b=-t*0.27+ph*1.7;
  y=uCurve*(0.22*sin(1.3*p.x+a)+0.11*sin(2.9*p.x+b))+(fk-(float(uRibbons)-1.0)*0.5)*0.16;
  float dy=uCurve*(0.286*cos(1.3*p.x+a)+0.319*cos(2.9*p.x+b));
  d=(p.y-y)/sqrt(1.0+dy*dy);
  s=p.x;
  w=uWidth*max(0.03,1.0+uSpread*s);                      // spread > 0 widens it into a prism wedge
  c=cos(uTwist*(s*3.0+t*0.6+ph));                        // twist: |c| = how face-on the band is
}

// RIBBON: twisting bands of light. Color runs across each band's width like a spectrum.
vec3 ribbons(vec2 p,float t){
  vec3 col=uBg;
  float R=float(uRibbons);
  float y,d,s,c,w,ph;
  // Pass 1, glow: a soft wash off each band, long on the upper side and short below.
  // Its color bands follow the ribbon nearby and relax to straight lines farther away.
  if(uGlow>0.0){
    for(int k=0;k<3;k++){
      if(k>=uRibbons) break;
      band(k,p,t,y,d,s,c,w,ph);
      float dg=p.y-y/(1.0+abs(p.y-y)*3.0);
      float ext=0.15+uGlow*0.9;
      float g=dg>0.0 ? dg/ext : -dg/(ext*0.3);
      float ga=uGlow*0.55*(1.0-smoothstep(0.55,1.0,g));
      // above: sweep the whole palette close to the band so the last color fills the sky; below: stay warm
      vec3 gc=palette(dg>0.0 ? min(g*2.6,1.0) : g*0.4);
      col=mix(col,gc,ga);
    }
  }
  // Pass 2, the ribbons themselves.
  for(int k=0;k<3;k++){
    if(k>=uRibbons) break;
    float fk=float(k);
    band(k,p,t,y,d,s,c,w,ph);
    float hw=w*mix(0.06,1.0,abs(c));
    float u=d/hw;
    float au=abs(u);
    float alpha=1.0-smoothstep(1.0-uSoftness,1.0,au);
    if(alpha<=0.0) continue;
    float uf=c<0.0?-u:u;                                 // back face shows the colors reversed
    // first palette color on the upper edge, so it meets the glow's starting color
    vec3 rc=palette((fk+0.5-uf*0.5)/R+0.08*sin(s*2.0+ph+t*0.3));
    // silk fibers: noise stretched along the band
    float fib=0.6*snoise(vec2(uf*35.0,s*0.8+fk*7.0))+0.4*snoise(vec2(uf*110.0,s*2.0-fk*3.0));
    rc*=1.0+uFibers*0.25*fib;
    rc*=mix(0.72,1.0,abs(c));                            // bands turned edge-on are darker
    float edge=smoothstep(0.86,0.95,au)*(1.0-smoothstep(0.95,1.0,au));
    float fold=1.0-smoothstep(0.0,0.25,abs(c));
    rc+=vec3(edge*0.14+fold*0.18);                       // thin sheen on edges and folds
    // prism: where a spreading band narrows to its source it is still white light
    rc=mix(rc,vec3(1.0),(1.0-smoothstep(0.03,0.35,w/max(uWidth,1e-4)))*step(0.01,abs(uSpread)));
    col=mix(col,rc,alpha*0.92);
  }
  return col;
}

// MESH: soft, domain-warped color fields. The first color is the base.
vec3 mesh(vec2 p,float t){
  p+=vec2(fract(uSeed*0.1234),fract(uSeed*0.5678))*100.0;
  p.x-=t*0.4;
  p+=uIntensity*vec2(snoise(p+vec2(0.0,t*0.3)),snoise(p+vec2(5.2,-t*0.3)));
  vec3 col=uColors[0];
  for(int i=1;i<5;i++){
    if(i>=uCount) break;
    float fi=float(i);
    float n=snoise(p*(0.45+0.1*fi)+vec2(fi*3.7,fi*1.3)+t*0.15*vec2(cos(fi),sin(fi)));
    col=mix(col,uColors[i],smoothstep(-uSoftness,uSoftness,n-0.05-0.1*fi));
  }
  return col;
}

// SURFACES (flow, ripple): a height field, lit, with color running from troughs to crests.

// Perspective onto the surface. Tilt lowers the camera toward a horizon; fog is 1 at the horizon.
vec2 plane(vec2 uv,out float fog){
  float inv=uTilt*3.1;                                     // 1 / horizon height (frame units)
  float g=1.0-uv.y*inv;
  if(g<=0.03){fog=1.0;return vec2(0.0);}
  float f=1.0/g;
  fog=1.0-exp(-(f-1.0)*0.22);
  return vec2(uv.x*f,uv.y*f*(1.0+uTilt*1.8));
}

// RIPPLE: rings spreading from one to three drops.
float rippleH(vec2 q,float t){
  float h=0.0;
  for(int i=0;i<3;i++){
    if(i>=uDrops) break;
    float fi=float(i);
    vec2 c=i==0 ? vec2(0.0) : 0.45*vec2(cos(fi*2.4+uSeed),sin(fi*2.4+uSeed*1.3));
    float r=length(q-c)+0.02*snoise(q*1.3+fi*5.0+uSeed);  // slightly uneven, like real water
    h+=sin(r*uRings*6.2832-t*3.0-fi*1.7)/(1.0+r*2.2);
  }
  return h/sqrt(float(uDrops));
}

// FLOW: travelling swells with peaked crests, meandering, plus fine chop.
float flowH(vec2 q,float t){
  q=q*uScale*6.0+vec2(fract(uSeed*0.1234),fract(uSeed*0.5678))*50.0;
  q+=0.9*vec2(snoise(q*0.12+vec2(0.0,t*0.08)),snoise(q*0.12+vec2(4.1,-t*0.08)));
  float h=0.0, a=0.5, k=1.0;
  for(int i=0;i<5;i++){
    float an=sin(float(i)*2.3)*0.7;                         // directions fan around the travel direction
    float x=dot(q,vec2(cos(an),sin(an)))*k-sqrt(k)*t*1.4;  // longer waves travel faster
    h+=a*(2.0*pow(0.5+0.5*sin(x),1.6)-1.0)*(i<2 ? 1.0 : 0.25+0.75*uDetail); // detail: the small waves
    a*=0.48; k*=1.75;
  }
  h+=uDetail*(0.12*snoise(q*2.5+vec2(t*0.6,0.0))+0.06*snoise(q*5.0-vec2(0.0,t*0.9)));
  return h;
}

float surfH(vec2 q,float t){return uStyle==3 ? rippleH(q,t) : flowH(q,t);}

vec3 surface(vec2 uv,float t){
  vec3 haze=palette(1.0);
  float fog;
  vec2 q=plane(uv,fog);
  if(fog>=1.0) return haze;
  float ca=cos(uAngle), sa=sin(uAngle);
  q=mat2(ca,-sa,sa,ca)*q;                                   // direction: travel (flow) or light (ripple)
  float e=0.002;
  float h=surfH(q,t);
  vec2 g=vec2(surfH(q+vec2(e,0.0),t)-h,surfH(q+vec2(0.0,e),t)-h)/e;
  g*=uStyle==3 ? 1.0/(uRings*6.2832) : 0.08/uScale;         // same relief at any ring count or scale
  g*=1.0-fog;
  vec3 n=normalize(vec3(-g*uRelief,1.0));
  vec3 L=normalize(vec3(-0.5,0.6,0.62));
  float dif=dot(n,L)-L.z;                                   // 0 on flat water
  // troughs to crests, drifting slowly; sheen tilts the colors with the slope like a soap film
  float x=0.5+0.32*h*(1.0-fog)+(uStyle==3 ? 0.18 : 0.22)*snoise(q*0.45+uSeed+t*0.03)+uSheen*0.4*dot(n.xy,vec2(0.6,0.8));
  vec3 col=palette(x)*clamp(1.0+dif*mix(1.4,0.8,uSoftness),0.45,1.5);
  float sp=pow(max(dot(n,normalize(L+vec3(0.0,0.0,1.0))),0.0),mix(400.0,30.0,uSoftness));
  col+=uSheen*sp*mix(0.9,0.4,uSoftness);
  return mix(col,haze,fog);
}

void main(){
  vec2 uv=(gl_FragCoord.xy-uFrame.xy)/uFrame.z;             // aspect-correct, size-independent
  float c=cos(uAngle), s=sin(uAngle);
  vec2 p=mat2(c,-s,s,c)*uv;
  vec3 col=uStyle>=2 ? surface(uv,uTime) : uStyle==1 ? mesh(p*uScale,uTime) : ribbons(p,uTime);
  col=pow(max(col,0.0),vec3(1.0/2.2));                     // linear -> sRGB
  float px=max(1.0,uRes.y/1080.0);                          // same grain size at any export size
  col+=(hash(floor(gl_FragCoord.xy/px))-0.5)*uGrain;
  // Readable for black text: lift anything darker than a floor of 0.26 luminance, which gives #1B1E2B text
  // at least 4.5:1 (WCAG AA) with headroom for the gamma approximation. Brighten in the same hue first
  // (navy becomes blue, not gray), then mix in white for whatever is left; luminance is linear in linear
  // light, so the result lands exactly on the floor.
  if(uSafe>0.5){
    const vec3 W=vec3(0.2126,0.7152,0.0722);
    vec3 lin=pow(clamp(col,0.0,1.0),vec3(2.2));
    float L=dot(lin,W);
    if(L<0.26){
      float m=max(max(lin.r,lin.g),lin.b);
      if(m>1e-4) lin*=min(0.26/max(L,1e-5),1.0/m);
      float L2=dot(lin,W);
      lin=mix(lin,vec3(1.0),max(0.0,(0.26-L2)/(1.0-L2)));
    }
    col=pow(lin,vec3(1.0/2.2));
  }
  o=vec4(col,1.0);
}`;

const UNIFORMS = [
  'uRes', 'uTime', 'uColors', 'uCount', 'uSoftness', 'uGrain', 'uAngle', 'uIntensity', 'uScale', 'uSeed',
  'uStyle', 'uBg', 'uRibbons', 'uWidth', 'uTwist', 'uCurve', 'uFibers', 'uSpread', 'uGlow', 'uFrame',
  'uRings', 'uRelief', 'uTilt', 'uSheen', 'uDetail', 'uDrops', 'uSafe',
];

const STYLE_ID = { ribbon: 0, mesh: 1, flow: 2, ripple: 3 };

function hexToLinear(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2));
}

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'Shader compile failed');
  return s;
}

export class GradientRenderer {
  constructor(canvas, params, opts) {
    this.canvas = canvas;
    this.params = params;
    this.opts = Object.assign({ maxDpr: 1, fps: 30 }, opts);
    this.time = 0;
    this.raf = 0;
    this.last = 0;
    this.playing = false;
    this.visible = true;
    this.frame = null;
    this.reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 unavailable');
    this.gl = gl;
    this.lost = false;
    this.setup();

    // The GPU can drop the context (driver reset, memory pressure, too many contexts).
    // preventDefault() asks the browser to restore it; then the program is rebuilt and drawing resumes.
    this.onLost = (e) => {
      e.preventDefault();
      this.lost = true;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.last = 0;
    };
    this.onRestored = () => {
      this.lost = false;
      try {
        this.setup();
      } catch {
        this.lost = true; // still unusable: stay idle rather than throw from an event handler
        return;
      }
      if (this.playing) this.start();
      else { this.resize(); this.draw(); }
    };
    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);

    // Redraw on resize while paused; skip frames while scrolled off-screen.
    if (typeof ResizeObserver === 'function') {
      this.ro = new ResizeObserver(() => { if (!this.raf) { this.resize(); this.draw(); } });
      this.ro.observe(canvas);
    }
    if (typeof IntersectionObserver === 'function') {
      this.io = new IntersectionObserver((entries) => { this.visible = entries[entries.length - 1].isIntersecting; });
      this.io.observe(canvas);
    }
  }

  /** Compile and link the shader program; runs again after a lost context is restored. */
  setup() {
    const gl = this.gl;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
    gl.useProgram(prog);
    this.loc = {};
    for (const n of UNIFORMS) this.loc[n] = gl.getUniformLocation(prog, n);
  }

  /**
   * Compose the art around a frame inside a larger canvas, in CSS pixels from the canvas's top-left:
   * { x, y, w, h }. Inside the frame the image matches an export at that aspect ratio exactly;
   * outside it, the art simply continues. Pass null to frame the whole canvas.
   */
  setFrame(frame) {
    this.frame = frame;
    if (!this.raf) { this.resize(); this.draw(); }
  }

  setParams(p) {
    this.params = Object.assign({}, this.params, p);
    if (!this.raf) { this.resize(); this.draw(); }
  }

  setPlaying(on) {
    this.playing = on;
    if (on) this.start();
    else { this.stop(); this.resize(); this.draw(); }
  }

  resize() {
    // Soft gradients look identical at 1x; capping DPR saves up to 4x fragment work on retina.
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.maxDpr);
    const w = Math.round(this.canvas.clientWidth * dpr);
    const h = Math.round(this.canvas.clientHeight * dpr);
    if (w && h && (this.canvas.width !== w || this.canvas.height !== h)) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  draw() {
    if (this.lost) return;
    const { gl, loc, params: P, canvas } = this;
    const cols = new Float32Array(15);
    P.colors.slice(0, 5).forEach((hex, i) => cols.set(hexToLinear(hex), i * 3));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(loc.uRes, canvas.width, canvas.height);
    const f = this.frame;
    if (f && f.w > 0 && f.h > 0) {
      const k = canvas.width / (canvas.clientWidth || canvas.width); // CSS px -> canvas px
      gl.uniform3f(loc.uFrame, (f.x + f.w / 2) * k, canvas.height - (f.y + f.h / 2) * k, Math.min(f.w, f.h) * k);
    } else {
      gl.uniform3f(loc.uFrame, canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height));
    }
    gl.uniform1f(loc.uTime, this.time);
    gl.uniform3fv(loc.uColors, cols);
    gl.uniform1i(loc.uCount, Math.min(P.colors.length, 5));
    gl.uniform1f(loc.uSoftness, P.softness);
    gl.uniform1f(loc.uGrain, P.grain);
    gl.uniform1f(loc.uAngle, (P.angle * Math.PI) / 180);
    gl.uniform1f(loc.uIntensity, P.intensity);
    gl.uniform1f(loc.uScale, P.scale);
    gl.uniform1f(loc.uSeed, P.seed);
    gl.uniform1i(loc.uStyle, STYLE_ID[P.style] || 0);
    gl.uniform3fv(loc.uBg, hexToLinear(P.background));
    gl.uniform1i(loc.uRibbons, Math.max(1, Math.min(3, Math.round(P.ribbons))));
    gl.uniform1f(loc.uWidth, P.width);
    gl.uniform1f(loc.uTwist, P.twist);
    gl.uniform1f(loc.uCurve, P.curve);
    gl.uniform1f(loc.uFibers, P.fibers);
    gl.uniform1f(loc.uSpread, P.spread);
    gl.uniform1f(loc.uGlow, P.glow);
    gl.uniform1f(loc.uRings, P.rings);
    gl.uniform1i(loc.uDrops, Math.max(1, Math.min(3, Math.round(P.drops))));
    gl.uniform1f(loc.uRelief, P.relief);
    gl.uniform1f(loc.uTilt, P.tilt);
    gl.uniform1f(loc.uSheen, P.sheen);
    gl.uniform1f(loc.uDetail, P.detail);
    gl.uniform1f(loc.uSafe, P.textSafe === false ? 0 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  start() {
    this.resize();
    this.draw();
    if (!this.playing || this.reducedMotion || this.raf || this.lost) return; // reduced motion: static frame only
    const frameMs = 1000 / this.opts.fps;
    const loop = (now) => {
      this.raf = requestAnimationFrame(loop);
      if (now - this.last < frameMs - 2) return; // frame-rate cap (2ms jitter tolerance)
      const dt = this.last ? Math.min(now - this.last, 100) : 0;
      this.last = now;
      if (document.hidden || !this.visible) return;
      this.time += (dt / 1000) * this.params.speed;
      this.resize();
      this.draw();
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.last = 0;
  }

  destroy() {
    this.stop();
    if (this.ro) this.ro.disconnect();
    if (this.io) this.io.disconnect();
    // Release the context on purpose: without the listeners, nothing tries to restore it.
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
    const ext = this.gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
  }

  /** Render the current frame at an exact pixel size, e.g. 1920x1080 or 1200x630. */
  exportPNG(width, height) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const r = new GradientRenderer(c, this.params);
    r.time = this.time;
    r.draw();
    return new Promise((resolve, reject) =>
      c.toBlob((b) => {
        r.destroy();
        if (b) resolve(b);
        else reject(new Error('PNG export failed'));
      }, 'image/png'),
    );
  }
}
