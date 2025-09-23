// Timeline Utility Functions for Enhanced Quote Progress
import { cn } from "@/lib/utils";

export interface Step {
  id: string;
  label: string;
  completed: boolean;
  current: boolean;
  date?: string;
  warning?: boolean;
  cancelled?: boolean;
  metrics?: {
    contacted: number;
    responded: number;
    pending: number;
    bestQuote: number;
  };
}

export interface Quote {
  id: string;
  status: string;
  requestDate: string;
  responseDate?: string;
  acceptedDate?: string;
  rejectedDate?: string;
  isManualQuote?: boolean;
  pricing?: {
    totalPrice: number;
  };
}

/**
 * Get the appropriate styles for a timeline step
 */
export const getStepStyles = (step: Step): string => {
  const baseClasses = "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2";
  
  if (step.cancelled) {
    return cn(baseClasses, "bg-red-600 border-red-600 text-white shadow-lg hover:bg-red-700 focus:ring-red-500");
  }
  
  if (step.warning) {
    return cn(baseClasses, "bg-orange-50 border-orange-300 text-orange-600 hover:bg-orange-100 focus:ring-orange-500");
  }
  
  if (step.completed) {
    if (step.current) {
      return cn(baseClasses, "bg-blue-600 border-blue-600 text-white shadow-lg hover:bg-blue-700 focus:ring-blue-500");
    }
    return cn(baseClasses, "bg-green-600 border-green-600 text-white hover:bg-green-700 focus:ring-green-500");
  }
  
  return cn(baseClasses, "bg-gray-50 border-gray-300 text-gray-400 hover:bg-gray-100 focus:ring-gray-500");
};

/**
 * Get the appropriate styles for the connector line between steps
 */
export const getConnectorStyles = (currentStep: Step, nextStep: Step): string => {
  const baseClasses = "w-0.5 h-12 mt-2 transition-all duration-300";
  
  if (nextStep.completed || nextStep.warning) {
    return cn(baseClasses, "bg-green-500");
  }
  
  return cn(baseClasses, "bg-gray-300");
};

/**
 * Get the appropriate text styles for step labels
 */
export const getStepTextStyles = (step: Step): string => {
  if (step.cancelled) {
    return "text-red-700 font-semibold";
  }
  
  if (step.warning) {
    return "text-orange-700 font-medium";
  }
  
  if (step.completed) {
    if (step.current) {
      return "text-blue-700 font-semibold";
    }
    return "text-gray-900 font-medium";
  }
  
  return "text-gray-500";
};

/**
 * Format metrics text for the sourcing rates step
 */
export const formatMetricsText = (metrics: Step['metrics']): string | null => {
  if (!metrics) return null;
  
  if (metrics.contacted === 0) {
    return "Rate sourcing in progress...";
  }
  
  if (metrics.responded === 0) {
    return `Contacted: ${metrics.contacted} carriers • Awaiting responses`;
  }
  
  if (metrics.pending === 0 && metrics.bestQuote) {
    return `Contacted: ${metrics.contacted} carriers • All responded • Best quote: $${metrics.bestQuote.toLocaleString()}`;
  }
  
  if (metrics.bestQuote) {
    return `Contacted: ${metrics.contacted} carriers • Responded: ${metrics.responded} • Pending: ${metrics.pending} • Best quote: $${metrics.bestQuote.toLocaleString()}`;
  }
  
  return `Contacted: ${metrics.contacted} carriers • Responded: ${metrics.responded} • Pending: ${metrics.pending}`;
};

/**
 * Get the appropriate warning message based on quote status
 */
export const getWarningMessage = (quote: Quote, carrierCost: number): string => {
  const isManualQuote = quote.isManualQuote || (quote.pricing?.totalPrice && carrierCost === 0);
  
  if (!isManualQuote) return "Manual quote created - rates not yet sourced";
  
  switch (quote.status) {
    case "quote_accepted":
    case "quote_rejected":
      return "Manual quote accepted - rates were not sourced";
    case "sent_to_customer":
      return "Manual quote sent - rates not yet sourced";
    default:
      return "Manual quote created - rates not yet sourced";
  }
};

/**
 * Calculate progress percentage
 */
export const calculateProgress = (steps: Step[]): { completed: number; total: number; percentage: number } => {
  const completed = steps.filter(step => step.completed).length;
  const total = steps.length;
  const percentage = total > 0 ? (completed / total) * 100 : 0;
  
  return { completed, total, percentage };
};