import { engineGeometry, enginePose, enginePartCount, engineVertexStride } from './engine-geometry.js';

const shadowSize = 1024;
const attributes = [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'float32x3' }, { shaderLocation: 2, offset: 24, format: 'float32x4' }, { shaderLocation: 3, offset: 40, format: 'float32x2' }, { shaderLocation: 4, offset: 48, format: 'float32' }];
const shader = `
struct Scene { projection: mat4x4f, light: mat4x4f, model: mat4x4f, eye: vec4f, key: vec4f }
struct Vertex { @builtin(position) position: vec4f, @location(0) point: vec3f, @location(1) normal: vec3f, @location(2) material: vec4f, @location(3) surface: vec2f, @location(4) light: vec4f }
@group(0) @binding(0) var<uniform> scene: Scene;
@group(0) @binding(1) var<storage,read> poses: array<mat4x4f>;
@group(0) @binding(2) var shadow: texture_depth_2d;
@group(0) @binding(3) var comparison: sampler_comparison;
@vertex fn vertex(@location(0) position: vec3f, @location(1) normal: vec3f, @location(2) material: vec4f, @location(3) surface: vec2f, @location(4) part: f32) -> Vertex {
  let model=scene.model*poses[u32(part)];let point=model*vec4f(position,1.);
  return Vertex(scene.projection*point,point.xyz,normalize((model*vec4f(normal,0.)).xyz),material,surface,scene.light*point);
}
@vertex fn shadowVertex(@location(0) position: vec3f, @location(4) part: f32) -> @builtin(position) vec4f {
  return scene.light*scene.model*poses[u32(part)]*vec4f(position,1.);
}
fn studio(d: vec3f, roughness: f32) -> vec3f {
  let softbox=pow(max(0.,dot(d,normalize(vec3f(-.7,1.,1.2)))),mix(90.,5.,roughness));
  let strip=exp(-pow((d.x-.55)/mix(.06,.4,roughness),2.))*smoothstep(-.15,.4,d.y);
  let rim=pow(max(0.,dot(d,normalize(vec3f(.7,.5,-1.)))),mix(90.,8.,roughness));
  return vec3f(.055,.065,.08)+vec3f(1.,.94,.83)*softbox*4.+vec3f(.85,.92,1.)*strip*2.+vec3f(.65,.76,1.)*rim*3.;
}
fn visibility(light: vec4f, bias: f32) -> f32 {
  let p=light.xyz/light.w;let uv=p.xy*vec2f(.5,-.5)+vec2f(.5);var sum=0.;
  for(var x=-1;x<=1;x++){for(var y=-1;y<=1;y++){sum+=textureSampleCompareLevel(shadow,comparison,uv+vec2f(f32(x),f32(y))/1024.,p.z-bias);}}
  return sum/9.;
}
@fragment fn fragment(input: Vertex) -> @location(0) vec4f {
  let n=normalize(input.normal);let v=normalize(scene.eye.xyz-input.point);let l=normalize(scene.key.xyz-input.point);let h=normalize(l+v);
  let nv=max(.001,dot(n,v));let nl=max(0.,dot(n,l));let nh=max(0.,dot(n,h));let vh=max(0.,dot(v,h));
  let grain=sin(input.point.x*271.)*sin(input.point.y*239.)*sin(input.point.z*313.);
  let roughness=clamp(input.material.a+grain*.025,.12,.95);let metal=input.surface.x;let base=input.material.rgb;
  let a=roughness*roughness;let a2=a*a;let denominator=nh*nh*(a2-1.)+1.;let distribution=a2/(3.141593*denominator*denominator);
  let k=pow(roughness+1.,2.)/8.;let geometry=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
  let f0=mix(vec3f(.04),base,metal);let fresnel=f0+(vec3f(1.)-f0)*pow(1.-vh,5.);
  let specular=distribution*geometry*fresnel/(4.*nv*max(nl,.001));
  let diffuse=(vec3f(1.)-fresnel)*base*(1.-metal)/3.141593;
  let lit=visibility(input.light,max(.0004,.0014*(1.-nl)));
  var color=(diffuse+specular)*nl*vec3f(5.,4.6,4.1)*lit;
  let reflected=studio(reflect(-v,n),roughness);
  let envF=f0+(max(vec3f(1.-roughness),f0)-f0)*pow(1.-nv,5.);
  color+=(reflected*envF*(1.-roughness*.5)+base*(1.-metal)*.2)*input.surface.y;
  color=color*(2.51*color+vec3f(.03))/(color*(2.43*color+vec3f(.59))+vec3f(.14));
  color=pow(clamp(color,vec3f(0.),vec3f(1.)),vec3f(1./2.2));
  if(abs(metal-.1)<.001){color=mix(vec3f(.0353),color,1.-smoothstep(1.8,3.3,length(input.point.xz)));}
  return vec4f(color,1.);
}`;

const glVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;layout(location=1) in vec3 normal;layout(location=2) in vec4 material;layout(location=3) in vec2 surface;layout(location=4) in float part;
uniform mat4 projection,light,model,poses[28];
out vec3 vPoint,vNormal;out vec4 vMaterial,vLight;out vec2 vSurface;
void main(){mat4 m=model*poses[int(part)];vec4 p=m*vec4(position,1.);gl_Position=projection*p;gl_Position.z=gl_Position.z*2.-gl_Position.w;vPoint=p.xyz;vNormal=normalize(mat3(m)*normal);vMaterial=material;vSurface=surface;vLight=light*p;}
`;
const glFragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vPoint,vNormal;in vec4 vMaterial,vLight;in vec2 vSurface;
uniform vec3 eye,key;uniform sampler2DShadow shadow;out vec4 outputColor;
vec3 studio(vec3 d,float r){float box=pow(max(0.,dot(d,normalize(vec3(-.7,1.,1.2)))),mix(90.,5.,r));float strip=exp(-pow((d.x-.55)/mix(.06,.4,r),2.))*smoothstep(-.15,.4,d.y);float rim=pow(max(0.,dot(d,normalize(vec3(.7,.5,-1.)))),mix(90.,8.,r));return vec3(.055,.065,.08)+vec3(1.,.94,.83)*box*4.+vec3(.85,.92,1.)*strip*2.+vec3(.65,.76,1.)*rim*3.;}
void main(){
  vec3 n=normalize(vNormal),v=normalize(eye-vPoint),l=normalize(key-vPoint),h=normalize(l+v);float nv=max(.001,dot(n,v)),nl=max(0.,dot(n,l)),nh=max(0.,dot(n,h)),vh=max(0.,dot(v,h));
  float grain=sin(vPoint.x*271.)*sin(vPoint.y*239.)*sin(vPoint.z*313.);float r=clamp(vMaterial.a+grain*.025,.12,.95),metal=vSurface.x;vec3 base=vMaterial.rgb;
  float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.,distribution=a2/(3.141593*d*d),k=pow(r+1.,2.)/8.,geometry=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
  vec3 f0=mix(vec3(.04),base,metal),f=f0+(vec3(1.)-f0)*pow(1.-vh,5.);vec3 specular=distribution*geometry*f/(4.*nv*max(nl,.001)),diffuse=(vec3(1.)-f)*base*(1.-metal)/3.141593;
  vec3 p=vLight.xyz/vLight.w;float lit=0.,bias=max(.0004,.0014*(1.-nl));for(int x=0;x<=1;x++)for(int y=0;y<=1;y++)lit+=texture(shadow,vec3(p.xy*.5+.5+(vec2(x,y)-.5)/512.,p.z-bias));lit/=4.;
  vec3 color=(diffuse+specular)*nl*vec3(5.,4.6,4.1)*lit;vec3 envF=f0+(max(vec3(1.-r),f0)-f0)*pow(1.-nv,5.);color+=(studio(reflect(-v,n),r)*envF*(1.-r*.5)+base*(1.-metal)*.2)*vSurface.y;
  color=color*(2.51*color+.03)/(color*(2.43*color+.59)+.14);color=pow(clamp(color,0.,1.),vec3(1./2.2));if(abs(metal-.1)<.001)color=mix(vec3(.0353),color,1.-smoothstep(1.8,3.3,length(vPoint.xz)));outputColor=vec4(color,1.);
}`;

function multiply(a,b) { return Array.from({length:16},(_,i)=>{const r=i%4,c=Math.floor(i/4)*4;return a[r]*b[c]+a[r+4]*b[c+1]+a[r+8]*b[c+2]+a[r+12]*b[c+3];}); }
function lookAt(eye,target) {
  const normalize=v=>{const length=Math.hypot(...v);return v.map(x=>x/length);};
  const z=normalize(eye.map((v,i)=>v-target[i])),x=normalize([z[2],0,-z[0]]),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  const dot=a=>-a.reduce((sum,v,i)=>sum+v*eye[i],0);
  return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,dot(x),dot(y),dot(z),1];
}
function sceneData(width,height,yaw,pitch) {
  const eye=[0,Math.sin(pitch)*8,Math.cos(pitch)*8],key=[-3.5,5,4.5],f=1/Math.tan(.34),near=.1,far=30;
  const projection=[f/(width/height),0,0,0,0,f,0,0,0,0,far/(near-far),-1,0,0,near*far/(near-far),0];
  const light=[.25,0,0,0,0,.285714,0,0,0,0,1/(.1-16),0,0,0,.1/(.1-16),1];
  const c=Math.cos(yaw),s=Math.sin(yaw),model=[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1];
  return new Float32Array([...multiply(projection,lookAt(eye,[0,.08,0])),...multiply(light,lookAt(key,[0,0,0])),...model,...eye,0,...key,0]);
}

async function webgpu(canvas,signal,onLoss) {
  const adapter=await navigator.gpu?.requestAdapter({powerPreference:'low-power'});
  if(!adapter||signal.aborted)return null;
  const device=await adapter.requestDevice();
  if(signal.aborted){device.destroy();return null;}
  const vertices=engineGeometry(),context=canvas.getContext('webgpu');let color,depth;
  const resources=[];
  function dispose(){for(const item of resources)item.destroy();color?.destroy();depth?.destroy();context?.unconfigure();device.destroy();}
  try {
    if(!context)throw new Error('WebGPU canvas unavailable');
    const format=navigator.gpu.getPreferredCanvasFormat();context.configure({device,format,alphaMode:'opaque'});
    const module=device.createShaderModule({code:shader});
    const buffers=[{arrayStride:engineVertexStride*4,attributes}];
    const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vertex',buffers},fragment:{module,entryPoint:'fragment',targets:[{format}]},primitive:{topology:'triangle-list'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less'},multisample:{count:4}});
    const shadowPipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'shadowVertex',buffers},primitive:{topology:'triangle-list'},depthStencil:{format:'depth24plus',depthWriteEnabled:true,depthCompare:'less',depthBias:2,depthBiasSlopeScale:2}});
    const mesh=device.createBuffer({size:vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});resources.push(mesh);device.queue.writeBuffer(mesh,0,vertices);
    const uniforms=device.createBuffer({size:224,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});resources.push(uniforms);
    const poses=device.createBuffer({size:enginePartCount*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});resources.push(poses);
    const shadow=device.createTexture({size:[shadowSize,shadowSize],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});resources.push(shadow);
    const common=[{binding:0,resource:{buffer:uniforms}},{binding:1,resource:{buffer:poses}}];
    const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[...common,{binding:2,resource:shadow.createView()},{binding:3,resource:device.createSampler({compare:'less-equal',minFilter:'linear',magFilter:'linear'})}]});
    const shadowGroup=device.createBindGroup({layout:shadowPipeline.getBindGroupLayout(0),entries:common});
    device.lost.then(onLoss);device.addEventListener('uncapturederror',onLoss);
    return {name:'WebGPU',dispose,render(scene,pose,width,height){
      if(!depth||depth.width!==width||depth.height!==height){color?.destroy();depth?.destroy();color=device.createTexture({size:[width,height],format,sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT});depth=device.createTexture({size:[width,height],format:'depth24plus',sampleCount:4,usage:GPUTextureUsage.RENDER_ATTACHMENT});}
      device.queue.writeBuffer(uniforms,0,scene);device.queue.writeBuffer(poses,0,pose);
      const command=device.createCommandEncoder();const shadowPass=command.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:shadow.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});
      shadowPass.setPipeline(shadowPipeline);shadowPass.setBindGroup(0,shadowGroup);shadowPass.setVertexBuffer(0,mesh);shadowPass.draw(vertices.length/engineVertexStride);shadowPass.end();
      const pass=command.beginRenderPass({colorAttachments:[{view:color.createView(),resolveTarget:context.getCurrentTexture().createView(),clearValue:[.0353,.0353,.0353,1],loadOp:'clear',storeOp:'discard'}],depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}});
      pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.setVertexBuffer(0,mesh);pass.draw(vertices.length/engineVertexStride);pass.end();device.queue.submit([command.finish()]);
    }};
  }catch(error){dispose();throw error;}
}

function webgl(canvas,vertices,onLoss) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
  if(!gl)return null;
  const programs=[],buffers=[],textures=[],frames=[],arrays=[];
  function lost(event){event.preventDefault();onLoss();}
  function dispose(){canvas.removeEventListener('webglcontextlost',lost);for(const p of programs)gl.deleteProgram(p);for(const b of buffers)gl.deleteBuffer(b);for(const t of textures)gl.deleteTexture(t);for(const f of frames)gl.deleteFramebuffer(f);for(const a of arrays)gl.deleteVertexArray(a);gl.getExtension('WEBGL_lose_context')?.loseContext();}
  function compile(source,type){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(message);}return s;}
  function program(fragment){const p=gl.createProgram(),v=compile(glVertex,gl.VERTEX_SHADER),f=compile(fragment,gl.FRAGMENT_SHADER);programs.push(p);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
  try{
    const main=program(glFragment),depth=program(`#version 300 es
precision highp float;void main(){}`);
    const vao=gl.createVertexArray();arrays.push(vao);gl.bindVertexArray(vao);
    const buffer=gl.createBuffer();buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,4,24],[3,2,40],[4,1,48]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,engineVertexStride*4,offset);}
    const texture=gl.createTexture();textures.push(texture);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,512,512,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,p,v);
    const framebuffer=gl.createFramebuffer();frames.push(framebuffer);gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texture,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Engine shadow framebuffer incomplete');
    const locations=new Map(programs.map(p=>[p,Object.fromEntries(['projection','light','model','poses[0]','eye','key','shadow'].map(name=>[name,gl.getUniformLocation(p,name)]))]));
    gl.enable(gl.DEPTH_TEST);canvas.addEventListener('webglcontextlost',lost);
    function uniforms(p,scene,pose,projection){const u=locations.get(p);gl.useProgram(p);gl.uniformMatrix4fv(u.projection,false,projection);gl.uniformMatrix4fv(u.light,false,scene.subarray(16,32));gl.uniformMatrix4fv(u.model,false,scene.subarray(32,48));gl.uniformMatrix4fv(u['poses[0]'],false,pose);gl.uniform3fv(u.eye,scene.subarray(48,51));gl.uniform3fv(u.key,scene.subarray(52,55));gl.uniform1i(u.shadow,0);}
    return {name:'WebGL2',dispose,render(scene,pose,width,height){
      gl.bindVertexArray(vao);gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.viewport(0,0,512,512);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,2);uniforms(depth,scene,pose,scene.subarray(16,32));gl.drawArrays(gl.TRIANGLES,0,vertices.length/engineVertexStride);gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);gl.clearColor(.0353,.0353,.0353,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);uniforms(main,scene,pose,scene.subarray(0,16));gl.drawArrays(gl.TRIANGLES,0,vertices.length/engineVertexStride);
    }};
  }catch(error){dispose();throw error;}
}

export async function sculpt(root,signal,status) {
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
  const target=[Number(root.dataset.rotation)*Math.PI/180+.55,.4],current=[...target];
  let driver,disposed=false,frame=0,visible=true,phase=0,previous=0,observer,visibility;const listeners=new AbortController();
  function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();visibility?.disconnect();listeners.abort();signal.removeEventListener('abort',dispose);driver?.dispose();canvas.remove();}
  function fail(){if(disposed)return;dispose();if(!signal.aborted)status('Still engine / Retry graphics');}
  signal.addEventListener('abort',dispose,{once:true});
  try{
    driver=await webgpu(canvas,signal,fail);
    if(disposed||signal.aborted){driver?.dispose();return;}
    driver??=webgl(canvas,engineGeometry(.5),fail);
    if(!driver){status('Still engine / Graphics unavailable');dispose();return;}
    function draw(now){
      frame=0;if(disposed||!visible||document.hidden)return;
      const running=root.dataset.running==='true';
      if(running&&previous&&now-previous<(driver.name==='WebGL2'?1000/24:1000/30)){frame=requestAnimationFrame(draw);return;}
      if(running)phase+=Math.min(.06,(now-(previous||now))/1000)*9.4;
      previous=now;current[0]+=(target[0]-current[0])*.2;current[1]+=(target[1]-current[1])*.2;
      try{driver.render(sceneData(canvas.width,canvas.height,current[0],current[1]),enginePose(phase),canvas.width,canvas.height);}catch{fail();return;}
      root.dataset.draws=String(Number(root.dataset.draws??0)+1);
      if(running||Math.abs(target[0]-current[0])+Math.abs(target[1]-current[1])>.001)frame=requestAnimationFrame(draw);
    }
    function resize(){const scale=Math.min(devicePixelRatio,driver.name==='WebGL2'?1:1.5);canvas.width=Math.max(1,Math.min(1120,Math.round(root.clientWidth*scale)));canvas.height=Math.max(1,Math.min(1000,Math.round(root.clientHeight*scale)));wake();}
    function wake(){cancelAnimationFrame(frame);frame=0;previous=0;if(!disposed&&visible&&!document.hidden)frame=requestAnimationFrame(draw);}
    root.append(canvas);root.dataset.draws='0';status(driver.name+' / Interactive');
    observer=new ResizeObserver(resize);visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake();});observer.observe(root);visibility.observe(root);resize();
    root.addEventListener('pointermove',move,{signal:listeners.signal});root.addEventListener('pointerleave',leave,{signal:listeners.signal});root.addEventListener('sculpture-rotate',rotate,{signal:listeners.signal});root.addEventListener('engine-running',wake,{signal:listeners.signal});document.addEventListener('visibilitychange',wake,{signal:listeners.signal});
    function move(event){const b=root.getBoundingClientRect();target[0]=Number(root.dataset.rotation)*Math.PI/180+.55+((event.clientX-b.left)/b.width-.5)*.5;target[1]=.4+((event.clientY-b.top)/b.height-.5)*.3;wake();}
    function leave(){target[0]=Number(root.dataset.rotation)*Math.PI/180+.55;target[1]=.4;wake();}
    function rotate(event){target[0]=event.detail*Math.PI/180+.55;target[1]=.4;wake();}
  }catch(error){dispose();throw error;}
}
