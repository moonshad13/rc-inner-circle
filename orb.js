/* The inner circle: soft, grainy discs of RideCentric green, one inside the other. Drawn on the graphics card.
   ring 1: a ring that starts at the bottom and closes there with p, darkest at the point "at" (loader, photo sign-in). The inner circles are born at that same point. ring 0: three discs, the light on each moves slowly and leans to the pointer. */
const VS=`#version 300 es
void main(){ gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1); }`;
const FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 C,look,at; uniform float R,t,p,ring,H,grain,b,c; uniform vec3 k[7];
float rnd(vec2 v){ v=fract(v*vec2(.1031,.1030)); v+=dot(v,v.yx+33.33); return fract((v.x+v.y)*v.x); }
void main(){ vec2 f=vec2(gl_FragCoord.x,H-gl_FragCoord.y), q=(f-C)/R; float r=length(q), px=1.2/R; if(r>1.+px){ o=vec4(0); return; }
  float g=(rnd(floor(f/grain))+rnd(floor(f/grain)+71.)-1.)*.5;
  vec2 w=q+.10*vec2(sin(q.y*3.1+t*.50)+.5*sin(q.x*4.3-t*.37),sin(q.x*2.7-t*.43)+.5*sin(q.y*3.9+t*.31));
  // the smaller circles touch the larger one at the point "at" and roll round it; the light comes from the other side
  vec2 qb=q-at*(1.-b)*.90, qc=q-at*(1.-c)*.86, wb=w-at*(1.-b)*.90, wc=w-at*(1.-c)*.86; float rb=length(qb), rc=length(qc);
  vec2 d=normalize(at+vec2(0,1e-4)+look*.35), d2=normalize(d+.5*vec2(sin(t*.31),cos(t*.23))), d3=normalize(d+.8*vec2(cos(t*.27),sin(t*.21)));
  vec4 acc=vec4(0);
  #define OVER(K,A) { float a_=clamp(A,0.,1.); acc=vec4((K)*a_+acc.rgb*(1.-a_),a_+acc.a*(1.-a_)); }
  float l1=dot(w,d)*.5+.5+g*.22; OVER(mix(k[0],k[1],smoothstep(.35,1.,l1)), smoothstep(1.+px,1.-px,r)*smoothstep(.12,.92,l1));
  if(b>.001){ float l2=dot(wb/b,d2)*.5+.5+g*.24; OVER(mix(k[1],k[2],smoothstep(.2,.85,l2)), smoothstep(b+px,b-px,rb)*smoothstep(0.,.35,b)*smoothstep(.10,.88,l2)); }
  if(c>.001){ float l3=dot(wc/c,d3)*.5+.5+g*.20+.06*sin(w.x*9.+t*.6)*sin(w.y*7.-t*.5); vec3 z=mix(k[5],k[1],smoothstep(.0,.36,l3)); z=mix(z,k[2],smoothstep(.28,.62,l3)); z=mix(z,k[3],smoothstep(.55,.90,l3)); z=mix(z,k[4],smoothstep(.88,1.12,l3)); OVER(z, smoothstep(c+px,c-px,rc)*smoothstep(0.,.25,c)); }
  if(ring>0.){ float a=fract(atan(-q.x,q.y)/6.28318), P=min(p,1.), shut=smoothstep(.5,1.,P), u=a/max(P,1e-3);
    float tail=mix(smoothstep(0.,.75,u+g*.5),1.,shut), head=mix(step(u,1.)*smoothstep(1.,.90,u+g*.06),1.,shut), band=smoothstep(.58,1.02,r+g*.17)*smoothstep(1.+px,1.-px,r);
    float h=mix(u>1.?(1.-a)/max(1.-P,1e-3):u,.5+.5*dot(q/max(r,1e-3),at),shut)+g*.2; vec3 z=mix(k[0],k[1],smoothstep(0.,.35,h)); z=mix(z,k[2],smoothstep(.25,.65,h)); z=mix(z,k[6],smoothstep(.6,1.,h)); float A=band*tail*head*step(.002,P), B=band*.55; vec4 base=vec4(k[0]*B,B); acc=mix(acc,vec4(z*A,A)+base*(1.-A),ring); }
  o=acc; }`;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export const LIGHT=['#C6F4D9','#64DB9F','#37A96E','#1E7A4C','#0F3D27','#9FF0C8','#1E7A4C'], DARK=['#14402B','#1E7A4C','#37A96E','#1E7A4C','#0B2E1D','#B6F7D6','#8BEFBC'];
export default function orb(cv){
  const g=cv.getContext('webgl2',{alpha:true,antialias:false}); if(!g){ cv.classList.add('flat'); return null; } // no graphics card: see .flat
  const p=g.createProgram(); for(const [k,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){ const o=g.createShader(k); g.shaderSource(o,s); g.compileShader(o); if(!g.getShaderParameter(o,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o)); g.attachShader(p,o); }
  g.linkProgram(p); g.useProgram(p); const at=n=>at[n]??=g.getUniformLocation(p,n);
  return ({R,cx,cy,t=0,p:P=1,ring=0,b=.74,c=.5,look=[0,0],at:T=[0,1],ink=LIGHT})=>{ const r=Math.min(2,devicePixelRatio||1), w=Math.round(cv.clientWidth*r), h=Math.round(cv.clientHeight*r); if(!w||!h) return; if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; } g.viewport(0,0,w,h);
    g.uniform2f(at('C'),(cx??cv.clientWidth/2)*r,(cy??cv.clientHeight/2)*r); g.uniform2f(at('look'),...look); g.uniform2f(at('at'),...T); for(const [n,v] of Object.entries({R:R*r,t,p:P,ring,H:h,grain:Math.max(1,r*.9),b,c})) g.uniform1f(at(n),v); g.uniform3fv(at('k'),ink.flatMap(rgb)); g.drawArrays(g.TRIANGLES,0,3); }; }
