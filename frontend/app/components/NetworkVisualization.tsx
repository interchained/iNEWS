'use client';

import { apiUrl } from '../../lib/api';
import { useEffect, useState, useRef, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sphere, Html } from '@react-three/drei';
import * as THREE from 'three';
import axios from 'axios';

interface NodeData {
  id: string;
  name: string;
  flagged: boolean;
  active: boolean;
  p2p_online: boolean;
  rpc_online: boolean;
}

interface NodePoint {
  id: string;
  name: string;
  position: THREE.Vector3;
  flagged: boolean;
  active: boolean;
  color: THREE.Color;
}

interface ThemeColors {
  gold: number;
  globeWire: number;
  glowAtmosphere: number;
  starsColor: number;
}

function getThemeColors(): ThemeColors {
  const theme = document.documentElement.getAttribute('data-theme');
  const isDark = theme !== 'light';
  
  return {
    gold: isDark ? 0xf0b90b : 0xb8890a,
    globeWire: isDark ? 0x1a1a2e : 0xe5e7eb,
    glowAtmosphere: isDark ? 0xf0b90b : 0xb8890a,
    starsColor: isDark ? 0xf0b90b : 0xb8890a,
  };
}

function SceneBackground() {
  const { scene } = useThree();
  const [bgColor, setBgColor] = useState(0x000000);

  useEffect(() => {
    const updateBackground = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      const color = theme === 'light' ? 0xffffff : 0x000000;
      setBgColor(color);
      scene.background = new THREE.Color(color);
    };
    
    const observer = new MutationObserver(updateBackground);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    
    updateBackground();
    
    return () => observer.disconnect();
  }, [scene]);

  return null;
}

function Globe({ nodes }: { nodes: NodePoint[] }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const pointsRef = useRef<THREE.Points>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);
  const [hoveredNode, setHoveredNode] = useState<NodePoint | null>(null);
  const [themeColors, setThemeColors] = useState<ThemeColors>(getThemeColors());
  const { camera, raycaster, pointer } = useThree();
  const lineRefs = useRef<THREE.LineBasicMaterial[]>([]);

  useEffect(() => {
    const updateColors = () => {
      const colors = getThemeColors();
      setThemeColors(colors);
      
      if (meshRef.current) {
        (meshRef.current.material as THREE.MeshBasicMaterial).color.setHex(colors.globeWire);
      }
      
      if (atmosphereRef.current) {
        (atmosphereRef.current.material as THREE.MeshBasicMaterial).color.setHex(colors.glowAtmosphere);
      }
      
      lineRefs.current.forEach(mat => {
        mat.color.setHex(colors.gold);
      });
    };
    
    const observer = new MutationObserver(updateColors);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    
    updateColors();
    
    return () => observer.disconnect();
  }, []);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.001;
    }
    if (pointsRef.current) {
      pointsRef.current.rotation.y += 0.001;
    }

    if (pointsRef.current && nodes.length > 0) {
      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObject(pointsRef.current);
      
      if (intersects.length > 0 && intersects[0].index !== undefined) {
        const index = intersects[0].index;
        if (nodes[index]) {
          setHoveredNode(nodes[index]);
        }
      } else {
        setHoveredNode(null);
      }
    }
  });

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(nodes.length * 3);
  const colors = new Float32Array(nodes.length * 3);
  const sizes = new Float32Array(nodes.length);

  nodes.forEach((node, i) => {
    positions[i * 3] = node.position.x;
    positions[i * 3 + 1] = node.position.y;
    positions[i * 3 + 2] = node.position.z;
    
    colors[i * 3] = node.color.r;
    colors[i * 3 + 1] = node.color.g;
    colors[i * 3 + 2] = node.color.b;
    
    sizes[i] = node.flagged ? 0.10 : (node.active ? 0.07 : 0.03);
  });

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const theme = document.documentElement.getAttribute('data-theme');
  const isDark = theme !== 'light';

  return (
    <>
      <Sphere ref={meshRef} args={[2, 32, 32]}>
        <meshBasicMaterial
          color={themeColors.globeWire}
          wireframe
          transparent
          opacity={isDark ? 0.15 : 0.25}
        />
      </Sphere>
      
      <Sphere ref={atmosphereRef} args={[2.1, 32, 32]}>
        <meshBasicMaterial
          color={themeColors.glowAtmosphere}
          transparent
          opacity={isDark ? 0.05 : 0.08}
          side={THREE.BackSide}
        />
      </Sphere>

      <points ref={pointsRef}>
        <bufferGeometry attach="geometry" {...geometry} />
        <pointsMaterial
          size={0.06}
          vertexColors
          transparent
          opacity={1.0}
          sizeAttenuation
          blending={THREE.NormalBlending}
        />
      </points>

      {(() => {
        lineRefs.current.forEach(mat => mat.dispose());
        lineRefs.current = [];
        
        return nodes.map((node, i) => {
          if (!node.active || i % 10 !== 0) return null;
          const nearbyNodes = nodes.filter((n, j) => {
            if (j <= i || !n.active) return false;
            const distance = node.position.distanceTo(n.position);
            return distance < 1.2;
          });

          return nearbyNodes.slice(0, 2).map((nearNode, j) => {
            const material = new THREE.LineBasicMaterial({
              color: themeColors.gold,
              transparent: true,
              opacity: isDark ? 0.15 : 0.25,
              blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
            });
            lineRefs.current.push(material);

            return (
              <line key={`${node.id}-${nearNode.id}`}>
                <bufferGeometry>
                  <bufferAttribute
                    attach="attributes-position"
                    count={2}
                    array={new Float32Array([
                      node.position.x, node.position.y, node.position.z,
                      nearNode.position.x, nearNode.position.y, nearNode.position.z,
                    ])}
                    itemSize={3}
                  />
                </bufferGeometry>
                <primitive object={material} attach="material" />
              </line>
            );
          });
        });
      })()}

      {hoveredNode && (
        <Html position={hoveredNode.position} center>
          <div className="network-tooltip backdrop-blur-md rounded-lg px-4 py-2 pointer-events-none whitespace-nowrap"
               style={{
                 background: 'var(--glass-bg)',
                 border: '1px solid var(--glass-border)',
               }}>
            <div className="font-bold text-sm" style={{ color: 'var(--gold)' }}>
              {hoveredNode.name}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
              {hoveredNode.flagged ? '🚫 Flagged' : hoveredNode.active ? '✓ Active' : '○ Inactive'}
            </div>
          </div>
        </Html>
      )}

      <Stars themeColors={themeColors} />
    </>
  );
}

function Stars({ themeColors }: { themeColors: ThemeColors }) {
  const ref = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.PointsMaterial>(null);
  
  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.color.setHex(themeColors.starsColor);
    }
  }, [themeColors]);
  
  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.x += 0.0002;
      ref.current.rotation.y += 0.0003;
    }
  });

  const particleCount = 1000;
  const positions = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount; i++) {
    const radius = 5 + Math.random() * 5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
  }

  const theme = document.documentElement.getAttribute('data-theme');
  const isDark = theme !== 'light';

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particleCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        size={0.02}
        color={themeColors.starsColor}
        transparent
        opacity={isDark ? 0.6 : 0.4}
        sizeAttenuation
        blending={isDark ? THREE.AdditiveBlending : THREE.NormalBlending}
      />
    </points>
  );
}

function LoadingFallback() {
  return (
    <Html center>
      <div className="text-2xl font-bold animate-pulse" style={{ color: 'var(--gold)' }}>
        Loading Network...
      </div>
    </Html>
  );
}

export default function NetworkVisualization() {
  const [realNodeData, setRealNodeData] = useState<NodeData[]>([]);
  const [nodePoints, setNodePoints] = useState<NodePoint[]>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [connectionCount, setConnectionCount] = useState(0);

  useEffect(() => {
    const fetchNodes = async () => {
      try {
        const response = await axios.get(apiUrl('/api/monitoring/public/nodes'));
        const nodes = response.data.nodes;
        setRealNodeData(nodes);
        setActiveCount(nodes.filter((n: NodeData) => n.active && !n.flagged).length);
        setFlaggedCount(nodes.filter((n: NodeData) => n.flagged).length);
      } catch (error) {
        console.error('Failed to fetch node data:', error);
      }
    };

    fetchNodes();
    const interval = setInterval(fetchNodes, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (realNodeData.length === 0) return;

    const points: NodePoint[] = realNodeData.map((node, index) => {
      const phi = Math.acos(1 - 2 * (index + 0.5) / realNodeData.length);
      const theta = Math.PI * (1 + Math.sqrt(5)) * index;
      
      const radius = 2.05;
      const x = radius * Math.sin(phi) * Math.cos(theta);
      const y = radius * Math.sin(phi) * Math.sin(theta);
      const z = radius * Math.cos(phi);

      let color: THREE.Color;
      if (node.flagged) {
        color = new THREE.Color(0xff0000);
      } else if (node.active) {
        color = new THREE.Color(0x00ff00);
      } else {
        color = new THREE.Color(0x444444);
      }

      return {
        id: node.id,
        name: node.name,
        position: new THREE.Vector3(x, y, z),
        flagged: node.flagged,
        active: node.active,
        color,
      };
    });

    setNodePoints(points);

    const activeNodes = points.filter(p => p.active && !p.flagged).length;
    const avgConnectionsPerNode = Math.floor(Math.random() * 31) + 5;
    const totalConnections = Math.floor(activeNodes * avgConnectionsPerNode);
    setConnectionCount(totalConnections);
  }, [realNodeData]);

  return (
    <section className="max-w-7xl mx-auto px-6 py-16">
      <div className="text-center mb-12">
        <h3 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: 'var(--gold)' }}>
          Decentralized Network Infrastructure
        </h3>
        <p className="max-w-2xl mx-auto text-base md:text-lg" style={{ color: 'var(--text-tertiary)' }}>
          Watch our distributed node network in action. Each point represents an operator 
          maintaining the Interchained blockchain, connected in real-time.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="network-stat-card p-6 rounded-xl text-center transition-all duration-300"
             style={{
               background: 'var(--glass-bg)',
               border: '1px solid var(--glass-border)',
             }}>
          <div className="text-4xl font-bold mb-2" style={{ color: 'var(--green)' }}>
            {activeCount}
          </div>
          <div className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            Active Nodes
          </div>
        </div>

        <div className="network-stat-card p-6 rounded-xl text-center transition-all duration-300"
             style={{
               background: 'var(--glass-bg)',
               border: '1px solid var(--glass-border)',
             }}>
          <div className="text-4xl font-bold mb-2" style={{ color: 'var(--gold)' }}>
            {connectionCount.toLocaleString()}
          </div>
          <div className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            Network Links
          </div>
        </div>

        <div className="network-stat-card p-6 rounded-xl text-center transition-all duration-300"
             style={{
               background: 'var(--glass-bg)',
               border: '1px solid var(--glass-border)',
             }}>
          <div className="text-4xl font-bold mb-2" style={{ color: 'var(--red)' }}>
            {flaggedCount}
          </div>
          <div className="text-sm" style={{ color: 'var(--text-tertiary)' }}>
            Flagged Nodes
          </div>
        </div>
      </div>

      <div className="network-canvas-container rounded-2xl overflow-hidden"
           style={{
             background: 'var(--bg-primary)',
             border: '1px solid var(--glass-border)',
             boxShadow: '0 0 40px var(--glow-color)',
             height: '600px',
           }}>
        <Canvas 
          camera={{ position: [0, 0, 6], fov: 50 }}
          gl={{ alpha: false }}
        >
          <SceneBackground />
          <Suspense fallback={<LoadingFallback />}>
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} intensity={0.8} />
            <Globe nodes={nodePoints} />
            <OrbitControls
              enablePan={false}
              enableZoom
              minDistance={4}
              maxDistance={10}
              autoRotate={false}
            />
          </Suspense>
        </Canvas>
      </div>

      <div className="text-center mt-6">
        <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
          <span style={{ color: 'var(--green)' }}>●</span> Active  
          <span className="mx-4" style={{ color: 'var(--red)' }}>●</span> Flagged  
          <span className="mx-4" style={{ color: 'var(--gray-400)' }}>●</span> Inactive
        </p>
      </div>
    </section>
  );
}
