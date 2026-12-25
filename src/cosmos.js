import * as T from 'three'
import { profiles } from './quality.js'

// Sparse motes in the distance. Stay behind the deck at every point of the
// camera move, even during the flip. The fragment shader softens subpixel edges.
const vertexShader = `
 uniform float time,unit,pixel,breath;
 uniform vec2 tilt;
 varying float light,bright;
 void main() {
   float phase=position.x*6.2831853;
   float depth=position.y;
   float drift=fract(position.z+time*(.016+.013*depth));
   vec3 p=vec3(sin(phase)*(1.66+.18*cos(time*.21+phase)),
     (drift-.5)*3.04, -.72-.45*depth);
   p.x+=.075*sin(4.*drift+phase)+tilt.x*.11;
   p.y+=tilt.y*.07;
   float flicker=.5+.5*sin(time*(.8+depth)+phase+drift*7.);
   bright=step(.9,depth);
   light=(.18+.68*flicker*flicker)*sin(drift*3.14159)*(.84+.16*breath);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p*unit,1.);
   gl_PointSize=(3.5+depth*2.+bright*5.)*pixel;
 }`
const fragmentShader = `
 varying float light,bright;
 void main(){
   vec2 p=abs(gl_PointCoord-.5)*2.;
   float r=dot(p,p);
   float s=max(0.,1.-r);
   float ray=max(0.,1.-min(p.x,p.y)*16.);
   float glow=s*s*(.11+.32*ray*bright)+exp(-r*(17.+bright*46.));
   gl_FragColor=vec4(1.,.82,.51,glow*light);
 }`

export function cosmos(scene) {
  const field = new T.BufferGeometry()
  const pos = new Float32Array(profiles.at(-1).stars * 3)
  for (let i = 0; i < pos.length; i++) pos[i] = Math.random()
  field.setAttribute('position', new T.BufferAttribute(pos, 3))
  const uniforms = {
    time: { value: 0 },
    unit: { value: 1 },
    pixel: { value: 1 },
    breath: { value: 0 },
    tilt: { value: new T.Vector2() },
  }
  const stars = new T.Points(
    field,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  stars.frustumCulled = false
  scene.add(stars)
  return {
    dispose() {
      field.dispose()
      stars.material.dispose()
    },
    resize(profile, pixel, unit) {
      uniforms.pixel.value = pixel
      uniforms.unit.value = unit
      field.setDrawRange(0, profile.stars)
    },
    draw(time, pulse, x, y, reduce) {
      stars.visible = !reduce
      uniforms.time.value = time
      uniforms.tilt.value.set(x, y)
      uniforms.breath.value = pulse
    },
  }
}
