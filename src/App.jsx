import { useState } from 'react';
import DashboardLayout from './components/DashboardLayout.jsx';
import AnalyticsChart from './components/AnalyticsChart.jsx';
import ChatAssistant from './components/ChatAssistant.jsx';
import PropertyRegistry from './components/PropertyRegistry.jsx';
import initialProperties from './data/properties.json';

export default function App() {
  const [properties, setProperties] = useState(initialProperties);
  const [selectedTenant, setSelectedTenant] = useState('All');

  return (
    <DashboardLayout 
      selectedTenant={selectedTenant} 
      setSelectedTenant={setSelectedTenant} 
      properties={properties} 
      setProperties={setProperties}
    >
      {/* Left side: Recharts breakdown chart view */}
      <AnalyticsChart 
        properties={properties} 
        selectedTenant={selectedTenant} 
      />
      
      {/* Right side: AI Data contextual assistant layer */}
      <ChatAssistant 
        properties={properties} 
        selectedTenant={selectedTenant} 
      />
      
      {/* Bottom section: Full width searchable property registry logs */}
      <PropertyRegistry 
        properties={properties} 
        setProperties={setProperties} 
        selectedTenant={selectedTenant} 
        setSelectedTenant={setSelectedTenant}
      />
    </DashboardLayout>
  );
}