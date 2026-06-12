'use client';

import { apiUrl } from '../../lib/api';
import { useEffect, useState, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import axios from 'axios';

interface TierData {
  id: string;
  name: string;
  subscriber_count: number;
  color: string;
  height: number;
}

function PyramidTier({ 
  position, 
  size, 
  color, 
  name, 
  count, 
  percentage 
}: { 
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  name: string;
  count: number;
  percentage: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (meshRef.current) {
      // Gentle pulsing glow effect
      const scale = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.02;
      meshRef.current.scale.setScalar(hovered ? 1.05 : scale);
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered ? 0.5 : 0.2}
          metalness={0.6}
          roughness={0.2}
        />
      </mesh>
      
      {/* Edge glow */}
      <mesh>
        <boxGeometry args={[size[0] + 0.05, size[1] + 0.05, size[2] + 0.05]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={hovered ? 0.3 : 0.1}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Hover tooltip */}
      {hovered && (
        <Html center>
          <div className="bg-black/95 backdrop-blur-md border border-yellow-500/50 rounded-lg px-6 py-3 pointer-events-none whitespace-nowrap">
            <div className="text-yellow-400 font-bold text-lg mb-1">
              {name}
            </div>
            <div className="text-white text-2xl font-black mb-1">
              {count} Subscribers
            </div>
            <div className="text-gray-400 text-sm">
              {percentage.toFixed(1)}% of network
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function Pyramid({ tiers }: { tiers: TierData[] }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.003;
    }
  });

  // Calculate total for percentages
  const total = tiers.reduce((sum, tier) => sum + tier.subscriber_count, 0);

  // Pyramid levels from bottom to top: BASIC (bottom) → VIP (middle) → ELITE (top)
  const sortedTiers = [...tiers].sort((a, b) => {
    const order: { [key: string]: number } = { 'BASIC': 0, 'VIP': 1, 'ELITE': 2 };
    return order[a.name] - order[b.name];
  });

  return (
    <group ref={groupRef}>
      {/* Particle glow around pyramid */}
      <pointLight position={[0, 2, 0]} intensity={1.5} color="#fbbf24" distance={8} />
      <pointLight position={[0, -1, 0]} intensity={0.8} color="#8b5cf6" distance={6} />

      {sortedTiers.map((tier, index) => {
        const percentage = total > 0 ? (tier.subscriber_count / total) * 100 : 0;
        
        // Size decreases as we go up (pyramid shape)
        const widthMultiplier = 1 - (index * 0.25);
        const width = 3 * widthMultiplier;
        const depth = 3 * widthMultiplier;
        const height = 0.6;
        
        // Stack vertically
        const yPosition = (index * height) - 1;

        return (
          <PyramidTier
            key={tier.id}
            position={[0, yPosition, 0]}
            size={[width, height, depth]}
            color={tier.color}
            name={tier.name}
            count={tier.subscriber_count}
            percentage={percentage}
          />
        );
      })}

      {/* Glowing base platform */}
      <mesh position={[0, -1.4, 0]}>
        <cylinderGeometry args={[2, 2, 0.1, 32]} />
        <meshStandardMaterial
          color="#1a1a2e"
          emissive="#f0b90b"
          emissiveIntensity={0.2}
          metalness={0.8}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

function LoadingFallback() {
  return (
    <Html center>
      <div className="text-yellow-400 text-xl font-bold animate-pulse">
        Loading Tiers...
      </div>
    </Html>
  );
}

export default function SubscriptionPyramid() {
  const [tiers, setTiers] = useState<TierData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTiers = async () => {
      try {
        const response = await axios.get(apiUrl('/api/subscriptions/tiers'));
        const tiersData = response.data;
        
        // Fetch subscriber stats
        const statsResponse = await axios.get(apiUrl('/api/subscriptions/public/stats'));
        const stats = statsResponse.data;

        // Map tiers with real subscriber counts and colors
        const tiersWithCounts: TierData[] = tiersData.map((tier: any) => {
          let color = '#6b7280';
          let subscriberCount = 0;

          if (tier.name === 'BASIC') {
            color = '#3b82f6'; // Blue
            subscriberCount = stats.subscribers_by_tier?.BASIC || 0;
          } else if (tier.name === 'VIP') {
            color = '#8b5cf6'; // Purple
            subscriberCount = stats.subscribers_by_tier?.VIP || 0;
          } else if (tier.name === 'ELITE') {
            color = '#fbbf24'; // Gold
            subscriberCount = stats.subscribers_by_tier?.ELITE || 0;
          }

          return {
            id: tier.id,
            name: tier.name,
            subscriber_count: subscriberCount,
            color,
            height: 0.6,
          };
        });

        setTiers(tiersWithCounts);
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch tier data:', error);
        setLoading(false);
      }
    };

    fetchTiers();
    const interval = setInterval(fetchTiers, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const totalSubscribers = tiers.reduce((sum, tier) => sum + tier.subscriber_count, 0);

  if (loading) {
    return (
      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="text-center">
          <div className="text-yellow-400 text-xl font-bold animate-pulse">
            Loading subscription data...
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-12">
      <div className="text-center mb-8">
        <h3 className="text-3xl md:text-4xl font-bold text-yellow-400 mb-4">
          Network Distribution
        </h3>
        <p className="text-gray-400 max-w-2xl mx-auto text-base md:text-lg">
          See how our community is distributed across subscription tiers. 
          Each level represents real operators powering the network.
        </p>
      </div>

      <div className="glass-container relative" style={{ padding: '2rem' }}>
        <div style={{ height: '500px', width: '100%' }}>
          <Canvas
            camera={{ position: [4, 2, 4], fov: 50 }}
            gl={{ antialias: true, alpha: true }}
            style={{ background: 'transparent' }}
          >
            <Suspense fallback={<LoadingFallback />}>
              <ambientLight intensity={0.4} />
              <pointLight position={[5, 5, 5]} intensity={1.2} color="#f0b90b" />
              <pointLight position={[-5, 2, -5]} intensity={0.6} color="#8b5cf6" />
              
              <Pyramid tiers={tiers} />
              
              <OrbitControls
                enableZoom={true}
                enablePan={false}
                minDistance={3}
                maxDistance={8}
                autoRotate={true}
                autoRotateSpeed={1}
                rotateSpeed={0.5}
              />
            </Suspense>
          </Canvas>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-yellow-500/10 to-transparent p-4 rounded-xl border border-yellow-500/20 text-center">
            <div className="text-3xl font-black text-yellow-400 mb-1" style={{ textShadow: '0 0 20px rgba(251, 191, 36, 0.5)' }}>
              {totalSubscribers}
            </div>
            <div className="text-sm text-gray-400 font-semibold">Total Subscribers</div>
          </div>
          
          {tiers.map((tier) => {
            const percentage = totalSubscribers > 0 ? (tier.subscriber_count / totalSubscribers) * 100 : 0;
            return (
              <div 
                key={tier.id}
                className="bg-gradient-to-br from-transparent to-transparent p-4 rounded-xl border text-center"
                style={{ 
                  borderColor: `${tier.color}33`,
                  background: `linear-gradient(to bottom right, ${tier.color}10, transparent)`
                }}
              >
                <div className="text-2xl font-black mb-1" style={{ color: tier.color, textShadow: `0 0 15px ${tier.color}80` }}>
                  {tier.subscriber_count}
                </div>
                <div className="text-sm font-bold mb-1" style={{ color: tier.color }}>
                  {tier.name}
                </div>
                <div className="text-xs text-gray-500">
                  {percentage.toFixed(1)}%
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 text-center">
          <p className="text-xs text-gray-500">
            🖱️ Drag to rotate • Scroll to zoom • Hover tiers for details
          </p>
        </div>
      </div>
    </section>
  );
}
