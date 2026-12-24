import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import coast from "./coast.webp";

/**
 * The planet these numbers describe, rising behind the platform.
 * Coastlines are real (Natural Earth, public domain), stored as distance to the shore so they stay sharp up close.
 * Land color, relief and clouds are painted by the shader. They are scenery, not data.
 */
const CENTER = new THREE.Vector3(22, -120, -53);
/** Turns the globe so this place sits under the camera, with north toward the horizon. */
function facing(lat: number, lon: number): THREE.Quaternion {
  const p = THREE.MathUtils.degToRad(90 - lat), t = THREE.MathUtils.degToRad(lon + 180);
  const out = new THREE.Vector3(-Math.cos(t) * Math.sin(p), Math.cos(p), Math.sin(t) * Math.sin(p)), basis = (up: THREE.Vector3, north: THREE.Vector3) => {
    const n = north.clone().addScaledVector(up, -north.dot(up)).normalize();
    return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, up).normalize(), up, n);
  };
  const here = basis(out, new THREE.Vector3(0, 1, 0)), there = basis(new THREE.Vector3(-3, 12, 9).sub(CENTER).normalize(), new THREE.Vector3(0.12, 0, -1));
  return new THREE.Quaternion().setFromRotationMatrix(there.multiply(here.invert()));
}

export function Earth({ calm }: { calm: boolean }) {
  const shore = useLoader(THREE.TextureLoader, coast), { gl, invalidate } = useThree(), turn = useMemo(() => facing(0, 66), []);
  useEffect(() => { shore.wrapS = THREE.RepeatWrapping; shore.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); shore.needsUpdate = true; invalidate(); }, [shore]);
  const [ground, air] = useMemo(() => {
    const sun = { value: new THREE.Vector3(-0.62, 0.66, 0.28).normalize() };
    const vertexShader = "varying vec3 vN;varying vec3 vP;varying vec3 vL;varying vec2 vU;void main(){vU=uv;vL=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}";
    // On the map the planet stays quiet so the labels are easy to read.
    const a = new THREE.ShaderMaterial({ uniforms: { sun, shore: { value: shore }, lit: { value: calm ? 0.42 : 1 } }, vertexShader, fragmentShader: `
      varying vec3 vN;varying vec3 vP;varying vec3 vL;varying vec2 vU;uniform vec3 sun;uniform float lit;uniform sampler2D shore;
      float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float fb(vec3 p){return .5*n(p)+.26*n(p*2.07+3.)+.14*n(p*4.3+7.)+.1*n(p*8.9+1.);}
      vec3 hex(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
      void main(){
        vec3 v=normalize(cameraPosition-vP);float sunlit=dot(vN,sun),day=smoothstep(-.12,.85,sunlit),lat=abs(asin(clamp(vL.y,-1.,1.)))*57.3;
        float rough=fb(vL*46.),d=texture2D(shore,vU).r+(rough-.5)*.035,land=smoothstep(.492,.512,d);
        vec3 sea=mix(hex(5.,20.,38.),hex(17.,62.,84.),smoothstep(.3,.5,d)*.5);
        float dry=smoothstep(9.,17.,lat)*(1.-smoothstep(31.,40.,lat));dry*=1.-smoothstep(70.,77.,vU.x*360.-180.);dry*=smoothstep(.28,.56,fb(vL*7.+2.)+.12);
        vec3 soil=mix(hex(33.,54.,42.),hex(58.,74.,50.),smoothstep(.35,.65,fb(vL*13.)));
        soil=mix(soil,mix(hex(124.,99.,64.),hex(158.,130.,88.),rough),dry);
        soil=mix(soil,hex(196.,208.,214.),smoothstep(62.,74.,lat+rough*9.));
        soil*=.66+.68*rough;
        vec3 c=mix(sea,soil,land);
        vec3 q=vL*vec3(9.,15.,9.);q+=1.5*vec3(n(q*.8),n(q*.8+9.),n(q*.8+17.));
        float cloud=smoothstep(.6,.86,fb(q));c=mix(c*(1.-.25*smoothstep(.45,.7,cloud)),hex(205.,218.,226.),cloud*.6);
        float rim=pow(1.-max(dot(v,vN),0.),3.4);
        gl_FragColor=vec4(c*lit*(.1+1.05*day)+hex(108.,172.,214.)*rim*(.12+.75*day),1.);
        #include <colorspace_fragment>
      }` });
    const b = new THREE.ShaderMaterial({ uniforms: { sun }, vertexShader, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fragmentShader: `
      varying vec3 vN;varying vec3 vP;uniform vec3 sun;void main(){vec3 v=normalize(cameraPosition-vP);float d=max(dot(-vN,v),0.);
      float g=pow(smoothstep(0.,.3,d),3.4);float day=smoothstep(-.3,.8,dot(vN,sun));gl_FragColor=vec4(vec3(.16,.42,.66)*g*(.08+.5*day),1.);
      #include <colorspace_fragment>
      }` });
    return [a, b];
  }, [calm, shore]);
  return (
    <group position={CENTER}>
      <mesh material={ground} quaternion={turn}><sphereGeometry args={[119.8, 256, 160]} /></mesh>
      <mesh material={air}><sphereGeometry args={[125, 128, 80]} /></mesh>
    </group>
  );
}
