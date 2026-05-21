import propertiesData from '../data/properties.json';

// The 10 multi-tenant cities specified in the assessment guidelines
export const CITIES = [
  'Delhi', 'Mumbai', 'Pune', 'Bengaluru', 'Chennai', 
  'Hyderabad', 'Ahmedabad', 'Kolkata', 'Jaipur', 'Lucknow'
];

/**
 * Computes the real-time live KPI totals for the dashboard cards.
 * Updates dynamically based on the selected city filter drop-down.
 */
export const getDashboardKPIs = (properties = propertiesData, selectedTenant = 'All') => {
  // Filter records based on selection ('All' or a specific tenant city)
  const filtered = selectedTenant === 'All'
    ? properties
    : properties.filter(p => p.tenant.toLowerCase() === selectedTenant.toLowerCase());

  const totalProperties = filtered.length;
  const approvedProperties = filtered.filter(p => p.status === 'Approved').length;
  const rejectedProperties = filtered.filter(p => p.status === 'Rejected').length;
  
  // Requirement: Sum up collection revenue for the selected tenant
  const totalCollection = filtered.reduce((sum, p) => sum + (p.collection_inr || 0), 0);

  return {
    totalProperties,
    approvedProperties,
    rejectedProperties,
    totalCollection
  };
};

/**
 * Pre-computes side-by-side grouped metrics across all 10 cities for the comparison chart
 */
export const getCityComparisonData = (properties = propertiesData) => {
  return CITIES.map(city => {
    const cityRecords = properties.filter(p => p.tenant.toLowerCase() === city.toLowerCase());
    
    const totalCollection = cityRecords.reduce((sum, p) => sum + (p.collection_inr || 0), 0);

    return {
      name: city,
      'Collection (₹)': Math.round(totalCollection),
      'Approved': cityRecords.filter(p => p.status === 'Approved').length,
      'Rejected': cityRecords.filter(p => p.status === 'Rejected').length,
      'Pending': cityRecords.filter(p => p.status === 'Pending').length,
    };
  });
};