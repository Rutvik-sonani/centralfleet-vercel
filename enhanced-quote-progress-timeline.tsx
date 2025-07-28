import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle, Clock, Info } from "lucide-react";
import { cn } from "@/lib/utils";

// Types for better type safety
interface Step {
  id: string;
  label: string;
  completed: boolean;
  current: boolean;
  date?: string;
  warning?: boolean;
  metrics?: {
    contacted: number;
    responded: number;
    pending: number;
    bestQuote: number;
  };
}

interface Quote {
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

// Utility functions for cleaner code
const getStepIcon = (step: Step) => {
  if (step.warning) return <AlertCircle className="h-4 w-4" />;
  if (step.completed) return <CheckCircle className="h-4 w-4" />;
  return <Clock className="h-4 w-4" />;
};

const getStepStyles = (step: Step) => {
  const baseClasses = "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-200 hover:scale-105";
  
  if (step.warning) {
    return cn(baseClasses, "bg-orange-50 border-orange-300 text-orange-600 hover:bg-orange-100");
  }
  
  if (step.completed) {
    if (step.current) {
      return cn(baseClasses, "bg-blue-600 border-blue-600 text-white shadow-lg hover:bg-blue-700");
    }
    return cn(baseClasses, "bg-green-600 border-green-600 text-white hover:bg-green-700");
  }
  
  return cn(baseClasses, "bg-gray-50 border-gray-300 text-gray-400 hover:bg-gray-100");
};

const getConnectorStyles = (currentStep: Step, nextStep: Step) => {
  const baseClasses = "w-0.5 h-12 mt-2 transition-all duration-300";
  
  if (nextStep.completed || nextStep.warning) {
    return cn(baseClasses, "bg-green-500");
  }
  
  return cn(baseClasses, "bg-gray-300");
};

const getStepTextStyles = (step: Step) => {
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

const formatMetricsText = (metrics: Step['metrics']) => {
  if (!metrics) return null;
  
  if (metrics.contacted === 0) {
    return "Rate sourcing in progress...";
  }
  
  if (metrics.responded === 0) {
    return `Contacted: ${metrics.contacted} carriers • Awaiting responses`;
  }
  
  if (metrics.pending === 0) {
    return `Contacted: ${metrics.contacted} carriers • All responded • Best quote: $${metrics.bestQuote.toLocaleString()}`;
  }
  
  return `Contacted: ${metrics.contacted} carriers • Responded: ${metrics.responded} • Pending: ${metrics.pending} • Best quote: $${metrics.bestQuote.toLocaleString()}`;
};

const getWarningMessage = (quote: Quote, carrierCost: number) => {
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

// Enhanced Timeline Step Component
interface TimelineStepProps {
  step: Step;
  isLast: boolean;
  nextStep?: Step;
  quote: Quote;
  carrierCost: number;
}

const TimelineStep: React.FC<TimelineStepProps> = ({ 
  step, 
  isLast, 
  nextStep, 
  quote, 
  carrierCost 
}) => {
  return (
    <div className="flex items-start group">
      {/* Step Icon and Connector */}
      <div className="flex flex-col items-center mr-4 min-w-0">
        <div className={getStepStyles(step)} role="img" aria-label={`Step ${step.label} status`}>
          {getStepIcon(step)}
        </div>
        {!isLast && nextStep && (
          <div className={getConnectorStyles(step, nextStep)} />
        )}
      </div>

      {/* Step Content */}
      <div className="flex-1 min-w-0 pb-8 last:pb-0">
        <div className="bg-white rounded-lg p-4 border border-gray-100 group-hover:border-gray-200 group-hover:shadow-sm transition-all duration-200">
          {/* Step Title */}
          <div className="flex items-center justify-between mb-2">
            <h3 className={cn("text-base font-medium", getStepTextStyles(step))}>
              {step.label}
              {step.warning && (
                <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs bg-orange-100 text-orange-700">
                  <Info className="h-3 w-3 mr-1" />
                  Skipped
                </span>
              )}
            </h3>
            {step.date && (
              <time className="text-sm text-gray-500 font-medium">
                {new Date(step.date).toLocaleDateString()}
              </time>
            )}
          </div>

          {/* Warning Message */}
          {step.warning && (
            <div className="mb-3 p-3 bg-orange-50 border border-orange-200 rounded-md">
              <p className="text-sm text-orange-800 flex items-start">
                <AlertCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                {getWarningMessage(quote, carrierCost)}
              </p>
            </div>
          )}

          {/* Sourcing Metrics */}
          {step.id === "sourcing_rates" && step.metrics && (
            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-start">
                <Clock className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-blue-900 mb-1">
                    Sourcing Progress
                  </p>
                  <p className="text-sm text-blue-700">
                    {formatMetricsText(step.metrics)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Progress Bar for Current Step */}
          {step.current && !step.completed && (
            <div className="mt-3">
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div className="bg-blue-600 h-1.5 rounded-full animate-pulse" style={{ width: '60%' }} />
              </div>
              <p className="text-xs text-gray-600 mt-1">In progress...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Main Enhanced Quote Progress Component
interface EnhancedQuoteProgressProps {
  quote: Quote;
  carrierCost: number;
  getProgressSteps: (status: string, carrierCost: number, quote: Quote) => Step[];
}

const EnhancedQuoteProgress: React.FC<EnhancedQuoteProgressProps> = ({ 
  quote, 
  carrierCost, 
  getProgressSteps 
}) => {
  const steps = getProgressSteps(quote.status, carrierCost, quote);
  const completedSteps = steps.filter(step => step.completed).length;
  const totalSteps = steps.length;
  
  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-semibold text-gray-900">
            Quote Progress
          </CardTitle>
          <div className="flex items-center space-x-2">
            <div className="text-sm text-gray-600">
              {completedSteps} of {totalSteps} completed
            </div>
            <div className="w-16 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(completedSteps / totalSteps) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div 
          className="space-y-0"
          role="list"
          aria-label="Quote progress timeline"
        >
          {steps.map((step, index) => (
            <div key={step.id} role="listitem">
              <TimelineStep
                step={step}
                isLast={index === steps.length - 1}
                nextStep={steps[index + 1]}
                quote={quote}
                carrierCost={carrierCost}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedQuoteProgress;