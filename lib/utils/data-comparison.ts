"use client";

/**
 * Deep equality comparison utility for detecting data changes
 * Handles nested objects, arrays, and primitive values
 */
export function deepEqual<T>(obj1: T, obj2: T): boolean {
  if (obj1 === obj2) {
    return true;
  }

  if (obj1 == null || obj2 == null) {
    return obj1 === obj2;
  }

  if (typeof obj1 !== typeof obj2) {
    return false;
  }

  if (typeof obj1 !== 'object') {
    return obj1 === obj2;
  }

  if (Array.isArray(obj1) !== Array.isArray(obj2)) {
    return false;
  }

  if (Array.isArray(obj1) && Array.isArray(obj2)) {
    if (obj1.length !== obj2.length) {
      return false;
    }
    for (let i = 0; i < obj1.length; i++) {
      if (!deepEqual(obj1[i], obj2[i])) {
        return false;
      }
    }
    return true;
  }

  const keys1 = Object.keys(obj1 as Record<string, any>);
  const keys2 = Object.keys(obj2 as Record<string, any>);

  if (keys1.length !== keys2.length) {
    return false;
  }

  for (const key of keys1) {
    if (!keys2.includes(key)) {
      return false;
    }
    if (!deepEqual((obj1 as any)[key], (obj2 as any)[key])) {
      return false;
    }
  }

  return true;
}

/**
 * Checks if the data has meaningful changes for the customer
 * Returns true if there are customer-visible changes
 */
export function hasCustomerRelevantChanges<T>(
  oldData: T | null,
  newData: T | null,
  customerFieldsExtractor: (data: T) => any
): boolean {
  if (!oldData && !newData) return false;
  if (!oldData || !newData) return true;

  const oldCustomerData = customerFieldsExtractor(oldData);
  const newCustomerData = customerFieldsExtractor(newData);

  return !deepEqual(oldCustomerData, newCustomerData);
}