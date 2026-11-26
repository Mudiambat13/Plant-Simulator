import React from 'react';
import { SimulationProvider } from './context/SimulationContext';
import { MainLayout } from './components/MainLayout';

export default function App() {
  return (
    <SimulationProvider>
      <MainLayout />
    </SimulationProvider>
  );
}
