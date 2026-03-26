import React, { createContext, useContext, useState, useCallback } from "react";

const MAX_COMPARE = 3;

const CompareContext = createContext(null);

export const useCompare = () => {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within CompareProvider");
  return ctx;
};

export const CompareProvider = ({ children }) => {
  const [selectedVenues, setSelectedVenues] = useState([]);
  const [compareModeActive, setCompareModeActive] = useState(false);

  const isSelected = useCallback(
    (venueId) => selectedVenues.some((v) => v._id === venueId),
    [selectedVenues]
  );

  const toggleVenue = useCallback(
    (venue) => {
      if (!venue || !venue._id) return;
      setSelectedVenues((prev) => {
        const exists = prev.some((v) => v._id === venue._id);
        if (exists) return prev.filter((v) => v._id !== venue._id);
        if (prev.length >= MAX_COMPARE) return prev;
        return [...prev, venue];
      });
    },
    []
  );

  const removeVenue = useCallback((venueId) => {
    setSelectedVenues((prev) => prev.filter((v) => v._id !== venueId));
  }, []);

  const clearCompare = useCallback(() => {
    setSelectedVenues([]);
    setCompareModeActive(false);
  }, []);

  const toggleCompareMode = useCallback(() => setCompareModeActive((prev) => !prev), []);
  const setCompareMode = useCallback((on) => setCompareModeActive(!!on), []);

  const value = {
    selectedVenues,
    maxCompare: MAX_COMPARE,
    compareModeActive,
    setCompareModeActive: setCompareMode,
    toggleCompareMode,
    isSelected,
    toggleVenue,
    removeVenue,
    clearCompare,
  };

  return (
    <CompareContext.Provider value={value}>
      {children}
    </CompareContext.Provider>
  );
};

export default CompareContext;
