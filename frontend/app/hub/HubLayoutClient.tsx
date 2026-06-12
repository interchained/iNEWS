'use client';

import RegisterSWHub from "../components/iHub/RegisterSW";

export default function HubLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  
  return (
    <>
      <RegisterSWHub />
      {children}
    </>
  );
}
