// Lightweight (~3KB) shared WebGL SDF raymarched 3D glossy YouTube icon
// with real surface normals, studio softbox reflections, Fresnel clearcoat,
// raised rounded play triangle, and smooth 3D look-at mouse tracking.
;(function initVideoIcon(){
 // Touch layouts use the static front view. Avoid creating a second WebGL context.
 const touch=matchMedia('(hover:none),(pointer:coarse)')
 if(touch.matches){
  touch.addEventListener('change',initVideoIcon,{once:true})
  return
 }
 const canvas=document.createElement('canvas')
 canvas.className='yt3d-canvas'
 canvas.width=canvas.height=320
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'high-performance'})
 if(!gl)return

 const prog=gl.createProgram()
 function sh(type,src){
  const s=gl.createShader(type)
  gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(prog,s)
 }
 sh(gl.VERTEX_SHADER,`attribute vec2 p;varying vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}`)
 sh(gl.FRAGMENT_SHADER,`precision highp float;
 varying vec2 uv;
 uniform vec2 rot;

 mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}

 // Smooth rounded equilateral play triangle pointing +X
 float sdTri(vec2 p, float r){
  const float k=1.7320508;
  p.x-=0.055;
  vec2 q=vec2(-p.y, p.x); // rotate so tip points +X
  q.x=abs(q.x)-r;
  q.y=q.y+r/k;
  if(q.x+k*q.y>0.) q=vec2(q.x-k*q.y,-k*q.x-q.y)*0.5;
  q.x-=clamp(q.x,-2.*r,0.);
  return -length(q)*sign(q.y);
 }

 // Returns vec2(dist, matId): matId 0 = glossy red pillow body, 1 = glossy white play triangle
 vec2 map(vec3 p){
  // Apply interactive 3D rotation
  p.yz*=r2(rot.x);
  p.xz*=r2(rot.y);

  // Sculpted puffy YouTube squircle cushion (like a 3D molded glossy icon)
  vec3 b=vec3(0.60, 0.36, 0.13);
  // Subtle pillow dome swell in center
  float dome=0.055*(1.-clamp(dot(p.xy/vec2(0.85,0.58),p.xy/vec2(0.85,0.58)),0.,1.));
  vec3 q=abs(p)-b;
  float body=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-0.24 - dome*0.5;

  // Raised 3D rounded white play triangle on the front face (+Z)
  float d2=sdTri(p.xy, 0.21)-0.036;
  float dz=abs(p.z-0.375)-0.032;
  vec2 w=vec2(d2, dz);
  float tri=min(max(w.x,w.y),0.)+length(max(w,0.))-0.022;

  return (tri<body)?vec2(tri,1.):vec2(body,0.);
 }

 vec3 calcNormal(vec3 p){
  vec2 e=vec2(0.0022,-0.0022);
  return normalize(
   e.xyy*map(p+e.xyy).x+
   e.yyx*map(p+e.yyx).x+
   e.yxy*map(p+e.yxy).x+
   e.xxx*map(p+e.xxx).x
  );
 }

 // Analytical studio softbox HDR environment reflection
 vec3 studioEnv(vec3 r){
  vec3 col=vec3(0.08,0.08,0.10);
  // Main overhead curved softbox reflection (creates that crisp glossy top band)
  float topBox=smoothstep(0.32,0.72,r.y)*smoothstep(-0.75,0.2,r.z)*smoothstep(0.95,0.35,abs(r.x));
  col+=vec3(1.18,1.16,1.14)*topBox;
  // Secondary side rim softbox
  float rimL=smoothstep(0.55,0.92,-r.x)*smoothstep(-0.4,0.6,r.y);
  float rimR=smoothstep(0.55,0.92,r.x)*smoothstep(-0.4,0.6,r.y);
  col+=vec3(0.55,0.52,0.54)*(rimL+rimR*0.65);
  // Subtle warm lower bounce
  float floorBounce=smoothstep(-0.15,-0.85,r.y)*0.22;
  col+=vec3(0.45,0.20,0.18)*floorBounce;
  return col;
 }

 float calcAO(vec3 p, vec3 n){
  float ao=0., sca=1.;
  for(int i=1;i<=4;i++){
   float h=0.022*float(i);
   float d=map(p+h*n).x;
   ao+=(h-d)*sca;
   sca*=0.65;
  }
  return clamp(1.-3.2*ao,0.,1.);
 }

 void main(){
  vec3 ro=vec3(0.,0.,2.55);
  vec3 rd=normalize(vec3(uv*0.92,-1.75));
  float t=0., matId=-1.;
  for(int i=0;i<56;i++){
   vec3 p=ro+rd*t;
   vec2 h=map(p);
   if(h.x<0.0012){matId=h.y;break;}
   t+=h.x*0.92;
   if(t>4.5)break;
  }
  if(matId<0.){gl_FragColor=vec4(0.);return;}

  vec3 p=ro+rd*t;
  vec3 n=calcNormal(p);
  vec3 v=-rd;
  vec3 ref=reflect(-v,n);
  float ao=calcAO(p,n);

  // Key + fill studio lights
  vec3 l1=normalize(vec3(0.35,0.78,0.85));
  vec3 l2=normalize(vec3(-0.65,-0.35,0.65));
  float diff1=max(dot(n,l1),0.);
  float diff2=max(dot(n,l2),0.);
  float fres=pow(1.-max(dot(n,v),0.),4.2);

  // Physically-based specular (Blinn-Phong clearcoat)
  vec3 h1=normalize(l1+v);
  float specTight=pow(max(dot(n,h1),0.),96.);
  float specBroad=pow(max(dot(n,h1),0.),18.);
  vec3 env=studioEnv(ref);

  vec3 col;
  if(matId<0.5){
   // Glossy sculpted candy-red lacquer material
   vec3 base=mix(vec3(0.76,0.03,0.02), vec3(0.98,0.16,0.11), 0.35+0.65*diff1);
   col=base*(0.36+0.64*diff1+0.22*diff2)*ao;
   col+=vec3(1.0,0.45,0.38)*specBroad*0.18;
   col+=env*(0.08+0.48*fres);
   col+=vec3(1.)*specTight*0.55;
  }else{
   // Glossy molded white play triangle
   vec3 base=vec3(0.97,0.97,0.98);
   col=base*(0.62+0.38*diff1+0.12*diff2)*mix(0.78,1.,ao);
   col+=env*(0.05+0.22*fres);
   col+=vec3(1.)*specTight*0.35;
  }

  // Subtle gamma & alpha AA at grazing silhouette
  col=pow(clamp(col,0.,1.),vec3(0.94));
  float edgeAA=smoothstep(0.0,0.16,max(dot(n,v),0.));
  gl_FragColor=vec4(col, mix(0.88,1.,edgeAA));
 }`)

 gl.linkProgram(prog)
 gl.useProgram(prog)
 const buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const loc=gl.getAttribLocation(prog,'p')
 gl.enableVertexAttribArray(loc)
 gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)
 const uRot=gl.getUniformLocation(prog,'rot')

 let curRx=0,curRy=0,tgtRx=0,tgtRy=0,raf=0,activeHost=null

 function render(){
  curRx+=(tgtRx-curRx)*0.16
  curRy+=(tgtRy-curRy)*0.16
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clearColor(0,0,0,0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(uRot,curRx,curRy)
  gl.drawArrays(gl.TRIANGLES,0,3)
  if(activeHost||Math.abs(tgtRx-curRx)>0.002||Math.abs(tgtRy-curRy)>0.002){
   raf=requestAnimationFrame(render)
  }else{
   raf=0
  }
 }

 function wake(){if(!raf)raf=requestAnimationFrame(render)}

 window.yt3d={
  attach(host){
   activeHost=host
   if(canvas.parentElement!==host){
    host.textContent=''
    host.appendChild(canvas)
   }
   wake()
  },
  aim(nx,ny){
   tgtRy=nx*0.52
   tgtRx=-ny*0.42
   wake()
  },
  detach(host){
   if(activeHost===host)activeHost=null
   tgtRx=0;tgtRy=0
   wake()
  }
 }
})()
