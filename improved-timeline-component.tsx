import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle, Clock, Info } from "lucide-react";
import { 
  getStepStyles, 
  getConnectorStyles, 
  getStepTextStyles, 
  formatMetricsText, 
  getWarningMessage, 
  calculateProgress,
  type Step,
  type Quote
} from './timeline-utilities';

interface ImprovedTimelineProps {
  quote: Quote;
  carrierCost: number;
  getProgressSteps: (status: string, carrierCost: number, quote: Quote) => Step[];
}

const ImprovedQuoteProgressTimeline: React.FC<ImprovedTimelineProps> = ({ 
  quote, 
  carrierCost, 
  getProgressSteps 
}) => {
  const steps = getProgressSteps(quote.status, carrierCost, quote);
  const progress = calculateProgress(steps);

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl font-semibold text-gray-900">
            Quote Progress
          </CardTitle>
          <div className="flex items-center space-x-3">
            <span className="text-sm text-gray-600 font-medium">
              {progress.completed} of {progress.total}
            </span>
            <div className="w-20 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <div 
          className="space-y-6"
          role="list"
          aria-label="Quote progress timeline"
        >
          {steps.map((step, index, array) => {
            const isLast = index === array.length - 1;
            const nextStep = array[index + 1];

            return (
              <div key={step.id} className="flex items-start group" role="listitem">
                {/* Step Icon and Connector */}
                <div className="flex flex-col items-center mr-5">
                  <button
                    className={getStepStyles(step)}
                    aria-label={`${step.label} - ${step.completed ? 'completed' : step.current ? 'current' : 'pending'}`}
                    tabIndex={0}
                  >
                    {step.warning ? (
                      <AlertCircle className="h-5 w-5" />
                    ) : step.completed ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : (
                      <Clock className="h-5 w-5" />
                    )}
                  </button>
                  
                  {!isLast && nextStep && (
                    <div 
                      className={getConnectorStyles(step, nextStep)}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Step Content */}
                <div className="flex-1 min-w-0 pb-2">
                  <div className="bg-white rounded-lg p-4 border border-gray-100 group-hover:border-gray-200 group-hover:shadow-sm transition-all duration-200">
                    {/* Step Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center">
                        <h3 className={`text-base ${getStepTextStyles(step)}`}>
                          {step.label}
                        </h3>
                        {step.warning && (
                          <span className="ml-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-orange-100 text-orange-800 font-medium">
                            <Info className="h-3 w-3 mr-1" />
                            Skipped
                          </span>
                        )}
                      </div>
                      {step.date && (
                        <time 
                          className="text-sm text-gray-500 font-medium"
                          dateTime={step.date}
                        >
                          {new Date(step.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </time>
                      )}
                    </div>

                    {/* Warning Alert */}
                    {step.warning && (
                      <div className="mb-4 p-3 bg-orange-50 border-l-4 border-orange-400 rounded-r-md">
                        <div className="flex items-start">
                          <AlertCircle className="h-4 w-4 text-orange-600 mr-2 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-orange-800">
                            {getWarningMessage(quote, carrierCost)}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Sourcing Metrics */}
                    {step.id === "sourcing_rates" && step.metrics && (
                      <div className="mt-3 p-4 bg-blue-50 border-l-4 border-blue-400 rounded-r-md">
                        <div className="flex items-start">
                          <Clock className="h-4 w-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-blue-900 mb-1">
                              Sourcing Progress
                            </p>
                            <p className="text-sm text-blue-700">
                              {formatMetricsText(step.metrics)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Progress Bar for Active Steps */}
                    {step.current && !step.completed && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-blue-600">In Progress</span>
                          <span className="text-xs text-gray-500">Estimated completion varies</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full animate-pulse transition-all duration-1000" 
                            style={{ width: '65%' }} 
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default ImprovedQuoteProgressTimeline;