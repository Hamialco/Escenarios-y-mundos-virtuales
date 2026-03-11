import * as THREE from "three";
import * as CANNON from "cannon-es";

// Mundo de física
const mundo = new CANNON.World();
mundo.gravity.set(0, -9.82, 0);

// Escena y Cámara
const scene = new THREE.Scene();
const aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.body.appendChild(renderer.domElement);


// Cielo
const skyGeometry = new THREE.SphereGeometry(50, 32, 32);
const skyMaterial = new THREE.MeshBasicMaterial({
  map: new THREE.TextureLoader().load('./imagenes/cielo.jpg'),
  side: THREE.BackSide,
});
const sky = new THREE.Mesh(skyGeometry, skyMaterial);
scene.add(sky);

// --- Funciones de creación ---
function crearCaja(tamaño, posicion, color, mass = 1, restitution = 0.3) {
  const geometry = new THREE.BoxGeometry(tamaño.x, tamaño.y, tamaño.z);
  const material = new THREE.MeshStandardMaterial({ color });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(posicion);
  scene.add(mesh);

  const shape = new CANNON.Box(new CANNON.Vec3(tamaño.x / 2, tamaño.y / 2, tamaño.z / 2));
  const body = new CANNON.Body({ mass, shape });
  body.position.copy(posicion);
  body.material = new CANNON.Material({ restitution });
  mundo.addBody(body);

  return { mesh, body };
}

function crearSuelo(tamaño, posicion) {
  const geometry = new THREE.PlaneGeometry(tamaño.x, tamaño.z);
  const planeMaterial = new THREE.MeshBasicMaterial();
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
  const body = new CANNON.Body({ mass: 0, shape });
  body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  body.position.copy(posicion);
  mundo.addBody(body);

  return { mesh, body };
}

// --- Objetos ---
crearSuelo({ x: 100, z: 100 }, { x: 0, y: 0, z: 0 });

const cajaRoja = crearCaja(
  { x: 1, y: 1, z: 1 },
  { x: 0, y: 0.5, z: 0 },
  0xff0000,
  0  // masa 0 = estático, no se mueve
);

// El cubo verde arranca oculto; se crea al disparar
let cuboVerde = null;
let disparado = false;

// Luz
const directionalLight = new THREE.DirectionalLight(0xffffff, 5);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);
scene.add(new THREE.AmbientLight(0xffffff, 0.3));

// --- Órbita de la cámara ---
let anguloOrbita = 0;
const radioOrbita = 6;   // distancia al cubo rojo
const alturaOrbita = 3;  // altura sobre el suelo
const velocidadOrbita = 0.5; // rad/s

// --- Disparo del cubo verde ---
function dispararCubo() {
  // Si ya existe un cubo, eliminarlo primero
  if (cuboVerde) {
    scene.remove(cuboVerde.mesh);
    mundo.removeBody(cuboVerde.body);
    cuboVerde = null;
  }

  // Posición de spawn = posición actual de la cámara
  const spawnPos = camera.position.clone();

  // Dirección = de la cámara hacia el cubo rojo
  const direccion = new THREE.Vector3();
  direccion.subVectors(cajaRoja.mesh.position, spawnPos).normalize();

  // Crear cubo verde en la posición de la cámara
  cuboVerde = crearCaja(
    { x: 0.6, y: 0.6, z: 0.6 },
    { x: spawnPos.x, y: spawnPos.y, z: spawnPos.z },
    0x00ff00,
    5,
    0.4
  );

  // Aplicar velocidad hacia el cubo rojo
  const velocidad = 20;
  cuboVerde.body.velocity.set(
    direccion.x * velocidad,
    direccion.y * velocidad,
    direccion.z * velocidad
  );

  disparado = true;
}

// Escuchar espacio
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    e.preventDefault();
    dispararCubo();
  }
});

// Redimensionar ventana
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Animación ---
const clock = new THREE.Clock();

function animar() {
  requestAnimationFrame(animar);
  const delta = clock.getDelta();

  mundo.step(1 / 60);
  sky.rotation.y += 0.002;

  // Órbita de la cámara alrededor del cubo rojo
  anguloOrbita += velocidadOrbita * delta;
  const objetivo = cajaRoja.mesh.position;
  camera.position.x = objetivo.x + Math.sin(anguloOrbita) * radioOrbita;
  camera.position.y = objetivo.y + alturaOrbita;
  camera.position.z = objetivo.z + Math.cos(anguloOrbita) * radioOrbita;
  camera.lookAt(objetivo);

  // Sincronizar cubo rojo (estático, pero por si acaso)
  cajaRoja.mesh.position.copy(cajaRoja.body.position);
  cajaRoja.mesh.quaternion.copy(cajaRoja.body.quaternion);

  // Sincronizar cubo verde si existe
  if (cuboVerde) {
    cuboVerde.mesh.position.copy(cuboVerde.body.position);
    cuboVerde.mesh.quaternion.copy(cuboVerde.body.quaternion);
  }

  renderer.render(scene, camera);
}

animar();