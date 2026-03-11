//import three y cannon
import * as THREE from "three";
import * as CANNON from "cannon-es";

//Mundo de caramelo
const mundo = new CANNON.World();
mundo.gravity.set(0, -9.82, 0);

// Escena y Cámara, ya te la sabes
const scene = new THREE.Scene();

let fov = 75;
const aspect = window.innerWidth / window.innerHeight;
const near = 0.1;
const far = 1000;
const camera = new THREE.PerspectiveCamera(fov, aspect, near, far);

// Crear el renderizador
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);

// Crear el cielo
//Esfera cielo
const skyGeometry = new THREE.SphereGeometry(50, 32, 32);
const skyMaterial = new THREE.MeshBasicMaterial({
  map: new THREE.TextureLoader().load('./imagenes/cielo.jpg'),
  side: THREE.BackSide, // renderizar solo el interior de la esfera
});

const sky = new THREE.Mesh(skyGeometry, skyMaterial);
scene.add(sky);

// Clonador de cajitas
function crearCaja(tamaño, posicion, color, mass = 1, restitution = 0.3) {
    const geometry = new THREE.BoxGeometry(tamaño.x, tamaño.y, tamaño.z);
    const material = new THREE.MeshStandardMaterial({ color: color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(posicion);
    scene.add(mesh);
   
    const shape = new CANNON.Box(new CANNON.Vec3(tamaño.x/2, tamaño.y/2, tamaño.z/2));
    const body = new CANNON.Body({
        mass: mass,
        shape: shape,
    });
    body.position.copy(posicion);
    body.material = new CANNON.Material({ restitution: restitution }); // Rebote
    mundo.addBody(body);
   
    return { mesh, body };
}

function crearSuelo(tamaño, posicion, color) {
    const geometry = new THREE.PlaneGeometry(tamaño.x, tamaño.z);
    const planeMaterial = new THREE.MeshBasicMaterial({  });
    const planeTexture = new THREE.TextureLoader().load('./imagenes/pasto.jpg');
    planeTexture.wrapS = THREE.RepeatWrapping;
    planeTexture.wrapT = THREE.RepeatWrapping;
    planeTexture.repeat.set(10, 10);
    planeMaterial.map = planeTexture;
    const mesh = new THREE.Mesh(geometry, planeMaterial);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(posicion);
    scene.add(mesh);
   
    const shape = new CANNON.Plane();
    const body = new CANNON.Body({ mass: 0, shape: shape });
    body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    body.position.copy(posicion);
    mundo.addBody(body);
   
    return { mesh, body };
}

const suelo = crearSuelo(
    { x: 10, z: 10 },        
    { x: 0, y: 0, z: 0 },    
    0x808080                  
);

const cajaRoja = crearCaja(
    { x: 1, y: 1, z: 1 },    
    { x: 0, y: 0.5, z: 0 },  
    0xff0000,                
    1,                        
    1                      
);

const cubo = crearCaja(
    { x: 1, y: 1, z: 1 },    
    { x: 999, y: 999, z: 999 }, // fuera de escena
    0x00ff00, 1, 1
);
cubo.body.sleep(); 

//Luz direccional
const directionalLight = new THREE.DirectionalLight(0xffffff, 5);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

let anguloOrbita = 0;
const radioOrbita = 6;
const alturaOrbita = 3;
let disparado = false;

// *** NUEVO: disparo al presionar espacio ***
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !disparado) {
        disparado = true;

        // Posición de la cámara → origen del disparo
        const posCamara = camera.position.clone();
        cubo.body.wakeUp();
        cubo.body.position.set(posCamara.x, posCamara.y, posCamara.z);
        cubo.mesh.position.copy(cubo.body.position);

        // Dirección hacia el cubo rojo
        const objetivo = new THREE.Vector3(
            cajaRoja.body.position.x,
            cajaRoja.body.position.y,
            cajaRoja.body.position.z
        );
        const direccion = objetivo.sub(posCamara).normalize();
        const velocidad = 20;

        cubo.body.velocity.set(
            direccion.x * velocidad,
            direccion.y * velocidad,
            direccion.z * velocidad
        );
 
    }
});

function animar() {
    requestAnimationFrame(animar);
    mundo.step(1 / 60);
    sky.rotation.y += 0.002;

    anguloOrbita += 0.005;
    const targetX = cajaRoja.mesh.position.x;
    const targetZ = cajaRoja.mesh.position.z;
    camera.position.x = targetX + Math.sin(anguloOrbita) * radioOrbita;
    camera.position.z = targetZ + Math.cos(anguloOrbita) * radioOrbita;
    camera.position.y = alturaOrbita;
    camera.lookAt(cajaRoja.mesh.position);

    cubo.mesh.position.copy(cubo.body.position);
    cubo.mesh.quaternion.copy(cubo.body.quaternion);

    cajaRoja.mesh.position.copy(cajaRoja.body.position);
    cajaRoja.mesh.quaternion.copy(cajaRoja.body.quaternion);

    renderer.render(scene, camera);
}

animar();