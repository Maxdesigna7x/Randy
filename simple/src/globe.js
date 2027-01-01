// Interactive 3D WebGL Earth with inertial spin, 360° right-drag sun terminator,
// analytic edge antialiasing, mipmapped anisotropic textures, and progressive 4K upgrade.
;(async()=>{
 const canvas=$('#C02 canvas'),poster=$('.planetPoster')
 if(!canvas)return
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'high-performance'})
 if(!gl)return
 const aniso=gl.getExtension('EXT_texture_filter_anisotropic')||gl.getExtension('MOZ_EXT_texture_filter_anisotropic')||gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic')
 const maxAniso=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1

 const gradients=gl.getExtension('OES_standard_derivatives')&&gl.getExtension('EXT_shader_texture_lod')
 const program=gl.createProgram()
 function attach(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 attach(gl.VERTEX_SHADER,`attribute vec2 xy;
 varying vec2 uv;
 void main(){uv=xy; gl_Position=vec4(xy,0.,1.);}`)

 attach(gl.FRAGMENT_SHADER,`${gradients?`
 #extension GL_OES_standard_derivatives : enable
 #extension GL_EXT_shader_texture_lod : enable
 #define WRAPPED_GRADIENTS
 `:''}
 precision highp float;
 varying vec2 uv;
 uniform float yaw, cloudShift, aa;
 uniform vec3 sunDir;
 uniform sampler2D land, city, cloud;

 void main(){
  vec2 p=uv*1.125;
  float r=length(p);
  vec3 sky=vec3(.13,.48,1.);
  // Outer atmospheric glow (always smooth, lit on sun-facing side)
  float outerHalo=exp(-52.*max(0.,r-1.));
  vec3 outerDir=normalize(vec3(p,0.18));
  float outerSun=clamp(dot(outerDir,sunDir)*.65+.55,.15,1.);
  vec3 haloCol=sky*.62*outerHalo*outerSun;

  // Analytic subpixel antialiasing at the sphere limb
  float mask=smoothstep(1.+aa,1.-aa,r);
  if(mask<=0.001){
   gl_FragColor=vec4(haloCol,1.);
   return;
  }

  float z=sqrt(max(0.,1.-min(1.,r*r)));
  vec3 n=vec3(p,z);

  // Only texture coordinates rotate. Lighting uses the original view-space normal n.
  const float pitch=0.348;
  float cp=cos(pitch), sp=sin(pitch);
  vec3 np=vec3(n.x, cp*n.y+sp*n.z, -sp*n.y+cp*n.z);

  // Keep longitude continuous. REPEAT wraps samples after mip selection.
  float u=.545+atan(np.x,np.z)/6.2831853-yaw;
  float v=.5-asin(clamp(np.y,-1.,1.))/3.14159265;
  vec2 coord=vec2(u,v);

  float sun=dot(n,sunDir);
  float day=smoothstep(-.14,.20,sun);
  float twilight=exp(-pow((sun+.02)*7.5,2.));

  vec2 cloudCoord=coord-vec2(cloudShift,0.);
  // atan itself jumps one full turn behind the visible pole. Use the
  // shortest longitude difference for all three layers at that cut.
  #ifdef WRAPPED_GRADIENTS
   vec2 dx=dFdx(coord), dy=dFdy(coord);
   dx.x-=floor(dx.x+.5);
   dy.x-=floor(dy.x+.5);
   vec3 albedo=texture2DGradEXT(land,coord,dx,dy).rgb;
   float clouds=texture2DGradEXT(cloud,cloudCoord,dx,dy).r;
   vec3 lights=texture2DGradEXT(city,coord,dx,dy).rgb;
  #else
   vec3 albedo=texture2D(land,coord).rgb;
   float clouds=texture2D(cloud,cloudCoord).r;
   vec3 lights=texture2D(city,coord).rgb;
  #endif

  // Subtle ocean specular glint derived from blue-dominant ocean pixels
  float ocean=smoothstep(.04,.18,albedo.b-max(albedo.r,albedo.g)*.92)*(1.-clouds*.85);
  vec3 halfVec=normalize(sunDir+vec3(0.,0.,1.));
  float spec=pow(max(0.,dot(n,halfVec)),28.)*ocean*.42*day;

  float diff=.26+.94*pow(max(0.,sun),.78);
  vec3 dayCol=mix(albedo,vec3(1.),clouds*.92)*diff+vec3(1.,.96,.88)*spec;
  vec3 nightCol=lights*vec3(1.38,1.06,.76)*(1.-clouds*.55)+dayCol*.06;

  // Warm sunset/sunrise scattering right along the terminator
  vec3 sunset=vec3(1.,.34,.12)*twilight*.18*(1.-clouds*.35);
  float rim=pow(1.-n.z,3.1);
  vec3 atmo=sky*(rim*.95+.06)*(.25+day*.85);

  vec3 surface=mix(nightCol,dayCol,day)+sunset+atmo;
  gl_FragColor=vec4(mix(haloCol,surface,mask),1.);
 }`)

 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)

 const loc=gl.getAttribLocation(program,'xy')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(loc)
 gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)

 if(location.protocol==='file:')await new Promise((ok,fail)=>{
  const s=document.createElement('script')
  s.src='offline-maps.js';s.onload=ok;s.onerror=fail;document.head.append(s)
 })

 const textures=[]
 function uploadTex(i,img){
  gl.activeTexture(gl.TEXTURE0+i)
  const tex=textures[i]||(textures[i]=gl.createTexture())
  gl.bindTexture(gl.TEXTURE_2D,tex)
  // WebGL 1 requires power-of-two dimensions for horizontal REPEAT.
  // Only the 1280x640 cloud layer needs a temporary upload surface.
  if((img.width&(img.width-1))||(img.height&(img.height-1))){
   const surface=document.createElement('canvas')
   surface.width=2**Math.ceil(Math.log2(img.width))
   surface.height=2**Math.ceil(Math.log2(img.height))
   surface.getContext('2d').drawImage(img,0,0,surface.width,surface.height)
   img=surface
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso)
  gl.uniform1i(gl.getUniformLocation(program,['land','city','cloud'][i]),i)
 }

 await Promise.all(['daymap','nightmap','clouds'].map(async(k,i)=>{
  const img=new Image()
  img.src=window.localEarth?.[i]||(window.earthTexture?await window.earthTexture('earth/'+k):'earth/'+k+'.webp')
  await img.decode()
  uploadTex(i,img)
 }))

 const uYaw=gl.getUniformLocation(program,'yaw')
 const uCloud=gl.getUniformLocation(program,'cloudShift')
 const uAA=gl.getUniformLocation(program,'aa')
 const uSun=gl.getUniformLocation(program,'sunDir')

 // Physics state for Earth rotation (left drag) & 360° Sun orbit (right drag)
 const baseSpin=1/95000
 let yaw=0, cloudShift=0
 let vYaw=0
 // Initial sun matching original direction normalize(-0.95, 0.45, 0.37)
 let sunAz=Math.atan2(-0.95,0.37)
 const sunEl=Math.asin(0.45/Math.hypot(-0.95,0.45,0.37))
 let dragMode=0, lastX=0
 let visible=false, lastT=0, frame=0, hqStarted=false

 function setSunUniform(){
  const ce=Math.cos(sunEl)
  const sx=Math.sin(sunAz)*ce
  const sy=Math.sin(sunEl)
  const sz=Math.cos(sunAz)*ce
  gl.uniform3f(uSun,sx,sy,sz)
 }

 function drawFrame(){
  gl.uniform1f(uYaw,((yaw%1)+1)%1)
  gl.uniform1f(uCloud,((cloudShift%1)+1)%1)
  gl.uniform1f(uAA,2.6/Math.max(1,canvas.width))
  gl.drawArrays(gl.TRIANGLES,0,3)
 }

 function render(t){
  const dt=lastT?Math.min(50,t-lastT):16.67
  lastT=t
  const dtScale=dt/16.67

  if(dragMode===0){
   // Apply inertial momentum with smooth exponential damping
   yaw+=vYaw*dtScale
   const decay=Math.pow(0.945,dtScale)
   vYaw*=decay
   if(Math.abs(vYaw)<1e-6)vYaw=0

   // Gentle ambient rotation when not reduced-motion
   if(!motion.matches){
    yaw+=dt*baseSpin
    cloudShift+=dt*baseSpin*1.12
   }
  }

  drawFrame()
  const activeMotion=!motion.matches||dragMode!==0||Math.abs(vYaw)>1e-5
  if(visible&&!document.hidden&&activeMotion)frame=requestAnimationFrame(render)
  else frame=0
 }

 function wake(){
  if(!visible||document.hidden)return
  if(!frame){lastT=0;frame=requestAnimationFrame(render)}
 }

 function resize(){
  const dpr=Math.min(devicePixelRatio||1,2)
  canvas.width=canvas.height=Math.min(1600,Math.max(320,Math.round(canvas.clientWidth*dpr)))
  gl.viewport(0,0,canvas.width,canvas.height)
  drawFrame()
  wake()
 }

 // Progressive upgrade to 4K HQ textures once page has loaded and user is in the Earth zone
 function maybeUpgradeHQ(){
  if(hqStarted||location.protocol==='file:')return
  const start=()=>{
   if(hqStarted)return
   hqStarted=true
   Promise.all(['daymap-hq','nightmap-hq','clouds-hq'].map(async(k,i)=>{
    const img=new Image()
    img.src='earth/'+k+'.webp'
    await img.decode()
    uploadTex(i,img)
    drawFrame()
   })).catch(()=>{})
  }
  if(document.readyState==='complete')setTimeout(start,250)
  else addEventListener('load',()=>setTimeout(start,250),{once:true})
 }

 // Pointer interactions: Left-drag rotates Earth, Right-drag moves the Sun 360°
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('pointerdown',e=>{
  if(dragMode||!e.isPrimary||(e.button!==0&&e.button!==2))return
  e.preventDefault()
  dragMode=e.button===2?2:1
  lastX=e.clientX
  if(dragMode===1)vYaw=0
  canvas.setPointerCapture(e.pointerId)
  wake()
 })
 canvas.addEventListener('pointermove',e=>{
  if(!dragMode||!canvas.hasPointerCapture(e.pointerId))return
  const dx=e.clientX-lastX
  lastX=e.clientX
  const scale=1/Math.max(240,canvas.clientWidth)
  if(dragMode===1){
   const dYaw=dx*scale*.78
   yaw+=dYaw
   vYaw=vYaw*.45+dYaw*.55
  }else if(dragMode===2){
   sunAz+=dx*scale*4.2
   setSunUniform()
  }
  wake()
 })
 const endPointer=e=>{
  if(!dragMode||!canvas.hasPointerCapture(e.pointerId))return
  dragMode=0
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)
  wake()
 }
 canvas.addEventListener('pointerup',endPointer)
 canvas.addEventListener('pointercancel',endPointer)

 setSunUniform()
 resize()
 if(gl.getError()!==gl.NO_ERROR)return
 poster.style.opacity=0
 canvas.onwebglcontextlost=()=>{visible=false;cancelAnimationFrame(frame);frame=0;poster.style.opacity=1}
 motion.addEventListener('change',wake)
 new IntersectionObserver(([e])=>{
  visible=e.isIntersecting
  if(visible){
   if(!document.documentElement.hasAttribute('data-webp-only'))maybeUpgradeHQ()
   wake()
  }else{
   cancelAnimationFrame(frame);frame=0
  }
 }).observe(canvas)
 addEventListener('resize',resize)
 document.addEventListener('visibilitychange',wake)
})().catch(console.warn)
