import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Project } from "../../shared/schema";
import type { RouteResult } from "../domain/solver";
import { buildSceneGraph } from "./sceneGraph";

const disposeObject = (object: THREE.Object3D): void => {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) {
      material.forEach((item) => item.dispose());
    } else if (material) {
      material.dispose();
    }
  });
};

export class CuboroScene {
  readonly available: boolean;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  private controls: OrbitControls | null = null;
  private graph: THREE.Group | null = null;
  private frame = 0;
  private observer: ResizeObserver | null = null;
  private project: Project;
  private route: RouteResult;

  constructor(
    private container: HTMLElement,
    project: Project,
    route: RouteResult,
  ) {
    this.project = project;
    this.route = route;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.available = true;
    } catch {
      this.renderer = null;
      this.available = false;
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || 800, container.clientHeight || 560);
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(0xeef3f8);
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(8, 14, 6);
    this.scene.add(sun);

    this.camera.position.set(
      this.project.grid.cols / 2 + 8,
      this.project.grid.rows / 2 + 8,
      this.project.grid.cols / 2 + 3,
    );
    this.camera.lookAt(this.project.grid.cols / 2, 0, this.project.grid.rows / 2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(this.project.grid.cols / 2, 0, this.project.grid.rows / 2);
    this.controls.update();

    this.rebuild(project, route);
    this.animate();

    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(container);
    }
  }

  rebuild(project: Project, route: RouteResult): void {
    this.project = project;
    this.route = route;
    if (!this.renderer) return;
    if (this.graph) {
      this.scene.remove(this.graph);
      disposeObject(this.graph);
    }
    this.graph = buildSceneGraph(project, route);
    this.scene.add(this.graph);
  }

  play(): void {
    // Ball animation is wired in the animation task.
  }

  pause(): void {
    // Ball animation is wired in the animation task.
  }

  restart(): void {
    // Ball animation is wired in the animation task.
  }

  setSpeed(_speed: number): void {
    // Ball animation is wired in the animation task.
  }

  private resize(): void {
    if (!this.renderer) return;
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 560;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private animate = (): void => {
    this.frame = requestAnimationFrame(this.animate);
    this.controls?.update();
    if (this.renderer) this.renderer.render(this.scene, this.camera);
  };

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.controls?.dispose();
    if (this.graph) disposeObject(this.graph);
    this.renderer?.dispose();
    if (this.renderer?.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
  }
}
