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
uniform int uGrid; uniform float uBreak, uDrift, uGap;
uniform float uDensity, uBead, uScatter;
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

// VOXEL: a cube built from small cubes, wearing away at one corner into pieces that float off.
// The cube sits at the origin (1 unit wide); the grid runs 0..N in each axis.
float hash3(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}

// Slab test against a box: (near, far) along the ray, and the outward normal where it enters.
vec2 boxHit(vec3 ro,vec3 rd,vec3 lo,vec3 hi,out vec3 n){
  vec3 inv=1.0/rd, t0=(lo-ro)*inv, t1=(hi-ro)*inv, a=min(t0,t1), b=max(t0,t1);
  float tn=max(max(a.x,a.y),a.z), tf=min(min(b.x,b.y),b.z);
  n=tn==a.x ? vec3(-sign(rd.x),0.0,0.0) : tn==a.y ? vec3(0.0,-sign(rd.y),0.0) : vec3(0.0,0.0,-sign(rd.z));
  return vec2(tn,tf);
}

// Is cell c (integer-valued) still part of the cube? Cells near the top corner wear away first.
bool voxelSolid(vec3 c,float N,float t){
  float d=length(c+0.5-vec3(N,N,0.0))/N;
  float h=hash3(c+uSeed*7.0);
  if(d+0.22*h<uBreak*(1.05+0.05*sin(t*0.6))) return false;       // the worn corner, breathing slowly
  bool surf=min(min(c.x,c.y),c.z)<=0.0 || max(max(c.x,c.y),c.z)>=N-1.0;
  return !(surf && h<uBreak*0.06*(1.0-d));                         // a few loose cells across the faces
}

// Outward normal of a cell on the cube's outer layer; zero for inner cells. Edge and corner cells
// belong to one of their faces, picked at random, so neighbouring faces never fight over a block.
vec3 shellNormal(vec3 c,float N){
  vec3 lo=step(c,vec3(0.0)), hi=step(vec3(N-1.0),c), m=lo+hi, sg=hi-lo;
  float k=m.x+m.y+m.z;
  if(k<0.5) return vec3(0.0);
  float h=hash3(c+uSeed*3.3)*k;
  if(m.x>0.5){ if(h<1.0) return vec3(sg.x,0.0,0.0); h-=1.0; }
  if(m.y>0.5){ if(h<1.0) return vec3(0.0,sg.y,0.0); }
  return m.z>0.5 ? vec3(0.0,0.0,sg.z) : vec3(0.0,sg.y,0.0);
}

// How far an outer block sits out from (+) or into (-) the cube, in cells: a slow swell rolls
// across each face, blocks push out and settle back one by one, and a few sink in.
float blockShift(vec3 c,vec3 n,float t){
  vec3 a=abs(n);
  vec2 f=a.x>0.5 ? c.yz : a.y>0.5 ? c.xz : c.xy;                  // position across the face
  float ph=hash3(c+uSeed*5.1);
  float swell=snoise(f*0.22+dot(n,vec3(3.1,5.7,9.3))+vec2(t*0.35,-t*0.2));
  float pop=pow(max(0.0,sin(t*1.1+ph*6.2832+0.4*f.x)),6.0)*step(0.4,ph);
  float sink=step(ph,0.16)*(0.6+0.4*sin(t*0.8+ph*40.0));
  return uDrift*(0.6*swell+2.3*pop-0.9*sink);
}

vec3 voxel(vec2 uv,float t){
  float N=float(uGrid);
  // orthographic camera looking down at about 32 degrees, slowly circling the cube
  float yaw=uAngle+0.7854+t*0.12, pitch=0.56;
  vec3 fw=normalize(vec3(-cos(yaw)*cos(pitch),-sin(pitch),-sin(yaw)*cos(pitch)));
  vec3 rt=normalize(cross(fw,vec3(0.0,1.0,0.0))), up=cross(rt,fw);
  vec3 ro=-fw*3.0+(rt*uv.x+up*uv.y)*2.4*uScale;
  vec3 rd=fw+vec3(1e-5)*(1.0-step(1e-5,abs(fw)));                  // no zero components for the slab test

  // backdrop: the background color, brighter in the middle, with a soft shadow on a floor below the cube
  vec3 bg=uBg*mix(1.1,0.82,smoothstep(0.15,1.3,length(uv)));
  float tf=(-0.9-ro.y)/rd.y;
  if(tf>0.0){
    vec2 f=(ro+rd*tf).xz;
    float sh=exp(-dot(f,f)/(0.18+0.4*uSoftness));
    bg=mix(bg,bg*mix(vec3(1.0),palette(0.0),0.5)*0.55,sh*0.7);
  }

  vec3 P=(ro+0.5)*N;                                               // ray origin in grid units
  float best=1e9, gap=uGap*0.5, loose=0.0;
  vec3 bn=vec3(0.0), bc=vec3(0.0), lo=vec3(0.0), hi=vec3(0.0), n;
  // Walk the grid cell by cell (Amanatides & Woo), over a margin of E cells around the cube that outer
  // blocks can push out into. Each block is slightly smaller than its cell, so rays can pass down the
  // grooves and land on the sides of neighbours. A cell in the margin belongs to the outer block it sits
  // straight out from. Blocks can poke into the next cell along, so keep walking until the cells start
  // beyond the nearest hit.
  const float E=3.0;
  vec2 bb=boxHit(P,rd,vec3(-E),vec3(N+E),n);
  if(bb.x<bb.y && bb.y>0.0){
    float tNow=max(bb.x,0.0);
    vec3 c=clamp(floor(P+rd*(tNow+1e-4)),-E,N+E-1.0);
    vec3 st=sign(rd), tD=abs(1.0/rd), tM=(c+max(st,0.0)-P)/rd;
    for(int i=0;i<110;i++){
      if(tNow>best) break;
      vec3 o=clamp(c,0.0,N-1.0), dl=c-o;                           // o: the block this cell belongs to
      if(voxelSolid(o,N,t)){
        vec3 sn=shellNormal(o,N);
        bool outer=dot(sn,sn)>0.5;
        float along=dot(dl,sn);
        // inside the cube, or straight out from this block's own face
        if(dot(dl,dl)<0.5 || (outer && along>0.5 && abs(along*along-dot(dl,dl))<0.01)){
          float sh=outer ? clamp(blockShift(o,sn,t),-0.9,E-0.6) : 0.0;
          vec3 l=o+gap+sn*sh, u=o+1.0-gap+sn*sh;
          vec2 h=boxHit(P,rd,l,u,n);
          if(h.x<h.y && h.x>0.0 && h.x<best){best=h.x;bn=n;bc=o;lo=l;hi=u;}
        }
      }
      tNow=min(min(tM.x,tM.y),tM.z);
      if(tM.x<tM.y && tM.x<tM.z){c.x+=st.x;tM.x+=tD.x;}
      else if(tM.y<tM.z){c.y+=st.y;tM.y+=tD.y;}
      else{c.z+=st.z;tM.z+=tD.z;}
      if(min(min(c.x,c.y),c.z)<-E || max(max(c.x,c.y),c.z)>N+E-1.0) break;
    }
  }
  // pieces that have broken off, drifting out from the worn corner and back
  int K=int(40.0*min(1.0,uBreak*2.0));
  vec3 corner=vec3(N,N,0.0), mid=vec3(N*0.5);
  for(int k=0;k<40;k++){
    if(k>=K || uDrift<=0.0) break;
    float fk=float(k)+uSeed*3.1;
    vec3 r=vec3(hash3(vec3(fk,1.0,7.0)),hash3(vec3(fk,2.0,3.0)),hash3(vec3(fk,5.0,1.0)));
    vec3 p0=corner+vec3(-r.x,-r.y,r.z)*uBreak*N*0.85;
    float ph=r.x*6.2832+r.y*3.0;
    float away=uDrift*N*(0.08+0.32*r.z)*(1.0+0.35*sin(t*0.7+ph));
    vec3 pc=p0+normalize(p0-mid)*away+vec3(0.0,0.6*uDrift*sin(t*0.9+ph),0.0);
    float s=(0.25+0.3*hash3(vec3(fk,9.0,2.0)))*(1.0-uGap);
    vec2 h=boxHit(P,rd,pc-s,pc+s,n);
    if(h.x<h.y && h.x>0.0 && h.x<best){best=h.x;bn=n;bc=clamp(floor(p0),0.0,N-1.0);lo=pc-s;hi=pc+s;loose=1.0;} // colored like the cell it left
  }
  if(best>=1e8) return bg;

  vec3 hp=P+rd*best;
  // light turns with the camera, from above and to the right, so the two sides always read apart
  vec3 L=normalize(-fw*0.35+rt*0.55+vec3(0.0,0.85,0.0));
  float dif=max(dot(bn,L),0.0);
  // the palette drifts across the cube; faces that look up take the lighter end
  float x=0.05+0.5*dot(bc/N,vec3(0.33,0.45,0.22))+0.25*max(bn.y,0.0)+0.06*sin(t*0.3+uSeed);
  vec3 base=palette(clamp(x,0.0,1.0))*(0.9+0.2*hash3(bc+uSeed));
  // cells set back from the outer faces sit in shadow
  vec3 q=min(hp,N-hp);
  float ao=1.0-0.55*(1.0-loose)*smoothstep(0.0,2.5,min(min(q.x,q.y),q.z));
  vec3 col=base*(0.3+0.9*dif)*ao;
  // a thin catch of light along each little cube's edges
  vec3 e3=min(hp-lo,hi-hp)+abs(bn)*1e3;
  float e=min(min(e3.x,e3.y),e3.z);
  col+=(1.0-smoothstep(0.0,0.04+0.08*uSoftness,e))*0.1*(0.3+dif)*ao;
  return col;
}

// PARTICLES: shaded beads orbiting a tilted ring, packed into a clump on one side and thinning out
// on the other. Beads live in a 3D grid of cells, at most one per cell and always inside it, so a ray
// walks the cells front to back and the first bead it meets is the nearest.
vec3 particles(vec2 uv,float t){
  vec3 bg=uBg*mix(1.06,0.86,smoothstep(0.2,1.3,length(uv)));
  // the ring's frame: tilted back by Tilt, turned by Direction
  float tau=0.2+1.2*uTilt, ca=cos(uAngle-0.3), sa=sin(uAngle-0.3);
  mat2 rz=mat2(ca,sa,-sa,ca);
  vec3 e1=vec3(rz*vec2(1.0,0.0),0.0), e2=vec3(rz*vec2(0.0,cos(tau)),-sin(tau)), e3=vec3(rz*vec2(0.0,sin(tau)),cos(tau));
  vec3 ro=vec3(uv*1.08*uScale,3.0), rd=vec3(0.0,0.0,-1.0);          // orthographic, looking into the screen
  // beads orbit the ring; the clump moves round more slowly, so beads flow through it
  float spin=t*0.25, cs=cos(spin), ss=sin(spin);
  mat2 sp=mat2(cs,ss,-ss,cs);
  vec3 o=vec3(dot(ro,e1),dot(ro,e2),dot(ro,e3)), d=vec3(dot(rd,e1),dot(rd,e2),dot(rd,e3));
  o.xy=sp*o.xy; d.xy=sp*d.xy;
  d+=vec3(1e-5)*(1.0-step(1e-5,abs(d)));
  float R=0.32, cell=mix(0.022,0.05,uBead), clump=2.7+t*0.13-spin;
  float dens=mix(0.35,1.8,uDensity);

  vec3 P=o/cell, n;                                                   // grid units
  float ext=(R+0.27)/cell, zx=0.25/cell;
  vec2 bb=boxHit(P,d,vec3(-ext,-ext,-zx),vec3(ext,ext,zx),n);
  if(!(bb.x<bb.y && bb.y>0.0)) return bg;
  vec3 c=floor(P+d*(max(bb.x,0.0)+1e-4));
  vec3 st=sign(d), tD=abs(1.0/d), tM=(c+max(st,0.0)-P)/d;
  float th=-1.0; vec3 nrm=vec3(0.0), hb=vec3(0.0);
  for(int i=0;i<260;i++){
    vec3 q=(c+0.5)*cell;                                              // cell centre, ring frame
    float rr=length(q.xy), dr=length(vec2(rr-R,q.z));
    if(dr<0.3){
      float thick=0.5+0.5*cos(atan(q.y,q.x)-clump);
      float sig=0.028+0.075*thick+uScatter*0.09*(1.0-thick);
      float w=exp(-dr*dr/(2.0*sig*sig))*(0.12+0.88*pow(thick,1.3))*dens;
      vec3 h=vec3(hash3(c+uSeed),hash3(c+17.1+uSeed),hash3(c+43.7+uSeed));
      // beads grow and shrink smoothly as the clump passes, rather than popping in and out
      float rc=(0.2+0.28*h.x)*(0.65+0.35*thick)*clamp((w-h.y)*4.0,0.0,1.0);
      if(rc>0.02){
        vec3 C=c+0.5+(vec3(hash3(c*1.7+3.1),hash3(c*2.3+9.4),hash3(c*0.7+21.0))-0.5)*(1.0-2.0*rc);
        vec3 oc=P-C; float b=dot(oc,d), disc=b*b-dot(oc,oc)+rc*rc;
        if(disc>0.0){th=-b-sqrt(disc); nrm=(P+d*th-C)/rc; hb=h; break;}
      }
    }
    if(tM.x<tM.y && tM.x<tM.z){c.x+=st.x;tM.x+=tD.x;}
    else if(tM.y<tM.z){c.y+=st.y;tM.y+=tD.y;}
    else{c.z+=st.z;tM.z+=tD.z;}
    if(abs(c.x+0.5)>ext+1.0 || abs(c.y+0.5)>ext+1.0 || abs(c.z+0.5)>zx+1.0) break;
  }
  if(th<0.0) return bg;
  // normal back to the screen's frame for lighting
  nrm.xy=transpose(sp)*nrm.xy;
  vec3 nw=normalize(nrm.x*e1+nrm.y*e2+nrm.z*e3);
  vec3 L=normalize(vec3(-0.45,0.6,0.65));
  float dif=max(dot(nw,L),0.0);
  float spec=pow(max(dot(reflect(-L,nw),vec3(0.0,0.0,1.0)),0.0),mix(60.0,12.0,uSoftness));
  vec3 col=palette(mix(0.3,0.85,hb.z))*(0.3+0.8*dif)+uSheen*spec*0.6;
  col*=mix(0.7,1.0,smoothstep(0.0,0.5,nw.z));                       // darker toward each bead's rim
  float z=3.0-th*cell;                                                 // nearer beads are crisper, farther ones sink into the haze
  return mix(col,bg,0.3*smoothstep(0.1,-0.25,z));
}

void main(){
  vec2 uv=(gl_FragCoord.xy-uFrame.xy)/uFrame.z;             // aspect-correct, size-independent
  float c=cos(uAngle), s=sin(uAngle);
  vec2 p=mat2(c,-s,s,c)*uv;
  vec3 col=uStyle==5 ? particles(uv,uTime) : uStyle==4 ? voxel(uv,uTime) : uStyle>=2 ? surface(uv,uTime) : uStyle==1 ? mesh(p*uScale,uTime) : ribbons(p,uTime);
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
  'uRings', 'uRelief', 'uTilt', 'uSheen', 'uDetail', 'uDrops', 'uSafe', 'uGrid', 'uBreak', 'uDrift', 'uGap', 'uDensity', 'uBead', 'uScatter',
];

const STYLE_ID = { ribbon: 0, mesh: 1, flow: 2, ripple: 3, voxel: 4, particles: 5 };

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
    // older saved looks have no voxel settings: fall back to the defaults
    gl.uniform1i(loc.uGrid, Math.max(4, Math.min(20, Math.round(P.grid ?? 12))));
    gl.uniform1f(loc.uBreak, P.breakup ?? 0.45);
    gl.uniform1f(loc.uDrift, P.drift ?? 0.3);
    gl.uniform1f(loc.uGap, P.gap ?? 0.1);
    gl.uniform1f(loc.uDensity, P.density ?? 0.6);
    gl.uniform1f(loc.uBead, P.bead ?? 0.5);
    gl.uniform1f(loc.uScatter, P.scatter ?? 0.6);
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
