"use client";

import { motion } from "framer-motion";
import { LocationCard, type LocationData } from "./location-card";

interface LocationsGridProps {
  locations: LocationData[];
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
    },
  },
};

export function LocationsGrid({ locations }: LocationsGridProps) {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {locations.map((location, index) => (
        <LocationCard key={location.id} location={location} index={index} />
      ))}
    </motion.div>
  );
}
