import * as T from 'three'

// Mobile-friendly depth-of-field pass, only for close-ups. Keep the clue camera
// completely independent of any cinematic processing or overlays.
export function lens(renderer: T.WebGLRenderer) {
  const size = new T.Vector2()
  const film = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  })
  film.texture.colorSpace = T.SRGBColorSpace
  const screen = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const material = new T.ShaderMaterial({
    uniforms: {
      colour: { value: film.texture },
      depth: { value: film.depthTexture },
      pixels: { value: size },
      focus: { value: 4.8 },
    },
    vertexShader: `varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D colour,depth;
 uniform vec2 pixels;
 uniform float focus;
 varying vec2 st;
 void main(){
   float z = texture2D(depth,st).x;
   float distance = 4.4/(55.0-z*54.92);
   float blur=smoothstep(focus+.6,focus+6.,distance);
   vec3 rgb=texture2D(colour,st).rgb;
   if(blur>.01){
     vec3 samples=rgb;
     float total=1.;
     vec2 r=vec2(.0,1.);
     for(int i=1;i<=18;i++){
       r=mat2(-.73737,.67549,-.67549,-.73737)*r;
       vec3 tap=texture2D(colour,st+r*blur*sqrt(float(i))*.00168*vec2(pixels.y/pixels.x,1.)).rgb;
       float weight=1.+6.*max(0.,tap.r-.23);
       samples+=tap*weight;total+=weight;
     }
     rgb=samples/total;
   }
   float edge=dot(st-.5,st-.5);
   rgb *= (1.12-edge*.99)*vec3(1.04,1.,.995);
   gl_FragColor=vec4(rgb,1.);
   #include <colorspace_fragment>
 }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  screen.add(quad)
  return {
    render(scene: T.Scene, cam: T.PerspectiveCamera) {
      renderer.getDrawingBufferSize(size)
      film.setSize(size.x, size.y)
      renderer.setRenderTarget(film)
      renderer.render(scene, cam)
      renderer.setRenderTarget(null)
      renderer.render(screen, camera)
    },
    dispose() {
      film.dispose()
      material.dispose()
      quad.geometry.dispose()
    },
  }
}
