// The static study is also the texture. Reveal the canvas only after its first frame.
const shader = `
struct Vertex { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vertex(@builtin(vertex_index) i: u32) -> Vertex {
  let p = array<vec2f, 3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[i];
  return Vertex(vec4f(p,0,1), p * vec2f(.5,-.5) + .5);
}
@group(0) @binding(0) var glass: texture_2d<f32>;
@group(0) @binding(1) var linearSampler: sampler;
@group(0) @binding(2) var<uniform> light: vec4f;
@fragment fn fragment(input: Vertex) -> @location(0) vec4f {
  let delta = input.uv - light.xy;
  let lens = exp(-dot(delta,delta)*18.) * light.z;
  let uv = input.uv - delta * lens * .17;
  let split = delta * lens * .035;
  let base = textureSample(glass,linearSampler,uv);
  let red = textureSample(glass,linearSampler,uv+split).r;
  let blue = textureSample(glass,linearSampler,uv-split).b;
  let gleam = pow(max(0.,1.-abs(dot(delta,vec2f(.84,.48)))*7.),3.) * .46;
  let color = mix(vec3f(red,base.g,blue),vec3f(.92,.98,1.),lens*(gleam+.12));
  return vec4f(color*base.a,base.a);
}`;

export async function illuminate(root, signal) {
  if (signal.aborted) return;
  const image = root.querySelector('img');
  await image.decode();
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'low-power' });
  if (!adapter || signal.aborted) return;
  const device = await adapter.requestDevice();
  if (signal.aborted) { device.destroy(); return; }
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = canvas.height = Math.min(image.naturalWidth, Math.ceil(root.clientWidth * devicePixelRatio));
  let raf = 0;
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    root.removeEventListener('pointermove', move);
    root.removeEventListener('pointerleave', leave);
    canvas.remove();
    signal.removeEventListener('abort', dispose);
    device.destroy();
  }
  signal.addEventListener('abort', dispose, { once: true });
  device.lost.then(dispose);
  device.addEventListener('uncapturederror', dispose, { once: true });
  const context = canvas.getContext('webgpu');
  const format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'premultiplied' });
  const texture = device.createTexture({ size: [image.naturalWidth, image.naturalHeight], format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
  device.queue.copyExternalImageToTexture({ source: image }, { texture }, [image.naturalWidth, image.naturalHeight]);
  const module = device.createShaderModule({ code: shader });
  const pipeline = await device.createRenderPipelineAsync({ layout: 'auto', vertex: { module, entryPoint: 'vertex' },
    fragment: { module, entryPoint: 'fragment', targets: [{ format }] } });
  if (disposed || signal.aborted) return;
  const buffer = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
    { binding: 0, resource: texture.createView() },
    { binding: 1, resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }) },
    { binding: 2, resource: { buffer } },
  ] });
  const light = new Float32Array([.5,.5,0,0]);
  let target = 0;
  function draw() {
    raf = 0;
    if (disposed || signal.aborted) return;
    light[2] += (target - light[2]) * .18;
    device.queue.writeBuffer(buffer, 0, light);
    const commands = device.createCommandEncoder();
    const pass = commands.beginRenderPass({ colorAttachments: [{ view: context.getCurrentTexture().createView(),
      clearValue: [0,0,0,0], loadOp: 'clear', storeOp: 'store' }] });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    pass.draw(3);
    pass.end();
    device.queue.submit([commands.finish()]);
    if (Math.abs(target - light[2]) > .002) raf = requestAnimationFrame(draw);
  }
  function move(event) {
    const box = root.getBoundingClientRect();
    light[0] = (event.clientX - box.left) / box.width;
    light[1] = (event.clientY - box.top) / box.height;
    target = 1;
    if (!raf) raf = requestAnimationFrame(draw);
  }
  function leave() { target = 0; if (!raf) raf = requestAnimationFrame(draw); }
  draw();
  root.append(canvas);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerleave', leave);
}
