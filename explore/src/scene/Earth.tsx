import { useMemo } from "react";
import * as THREE from "three";

/** The planet these numbers describe, rising behind the platform. Drawn in a shader, so there is no image to download. */
export function Earth({ calm }: { calm: boolean }) {
  const [ground, air] = useMemo(() => {
    const sun = { value: new THREE.Vector3(-0.35, 0.72, 0.42).normalize() };
    const vertexShader = "varying vec3 vN;varying vec3 vP;varying vec3 vL;void main(){vL=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}";
    // On the map the planet stays quiet so the labels are easy to read. On the landing page it can glow.
    const a = new THREE.ShaderMaterial({ uniforms: { sun, lit: { value: calm ? 0.3 : 0.85 } }, vertexShader, fragmentShader: `
      varying vec3 vN;varying vec3 vP;varying vec3 vL;uniform vec3 sun;uniform float lit;
      float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float fb(vec3 p){return .55*n(p)+.28*n(p*2.1)+.17*n(p*4.3);}
      void main(){vec3 v=normalize(cameraPosition-vP);float day=smoothstep(-.1,.9,dot(vN,sun));float rim=pow(1.-max(dot(v,vN),0.),3.2);
      float land=smoothstep(.5,.56,fb(vL*7.));float dry=smoothstep(.4,.66,n(vL*19.));vec3 c=mix(vec3(.006,.03,.075),mix(vec3(.022,.115,.05),vec3(.17,.125,.04),dry),land);
      float cloud=smoothstep(.52,.78,fb(vL*vec3(16.,30.,16.)+4.));c=mix(c,vec3(.13,.19,.24),cloud*.42);
      gl_FragColor=vec4(c*lit*(.25+.75*day)+vec3(.13,.38,.56)*pow(rim,1.35)*(.2+.7*day),1.);
      #include <colorspace_fragment>
      }` });
    const b = new THREE.ShaderMaterial({ uniforms: { sun }, vertexShader, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fragmentShader: `
      varying vec3 vN;varying vec3 vP;uniform vec3 sun;void main(){vec3 v=normalize(cameraPosition-vP);float d=max(dot(-vN,v),0.);
      float g=pow(smoothstep(0.,.33,d),2.6);float day=smoothstep(-.3,.8,dot(vN,sun));gl_FragColor=vec4(vec3(.2,.52,.76)*g*(.1+.5*day),1.);
      #include <colorspace_fragment>
      }` });
    return [a, b];
  }, [calm]);
  return (
    <group position={[22, -120, -53]}>
      <mesh material={ground}><sphereGeometry args={[119.8, 128, 96]} /></mesh>
      <mesh material={air}><sphereGeometry args={[125, 96, 64]} /></mesh>
    </group>
  );
}
