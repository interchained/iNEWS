'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function MyBlogPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to feed on dashboard
    router.push('/news/dashboard');
  }, [router]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #000 0%, #18181b 50%, #000 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#C9B896',
      fontSize: '18px',
      fontWeight: '600'
    }}>
      Redirecting to feed...
    </div>
  );
}
