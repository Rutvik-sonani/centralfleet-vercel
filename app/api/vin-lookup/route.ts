import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { vin } = await request.json()

    // Validate VIN format (17 characters, alphanumeric except I, O, Q)
    if (!vin || typeof vin !== 'string') {
      return NextResponse.json(
        { error: 'VIN is required' },
        { status: 400 }
      )
    }

    const cleanVin = vin.trim().toUpperCase()
    
    // Basic VIN validation: 17 characters, alphanumeric, no I/O/Q
    const vinRegex = /^[A-HJ-NPR-Z0-9]{17}$/
    if (!vinRegex.test(cleanVin)) {
      return NextResponse.json(
        { error: 'Invalid VIN format. VIN must be 17 characters long and contain only letters (except I, O, Q) and numbers.' },
        { status: 400 }
      )
    }

    // Call NHTSA VIN API
    const nhtsaUrl = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVin/${cleanVin}?format=json`
    const response = await fetch(nhtsaUrl)
    
    if (!response.ok) {
      throw new Error(`NHTSA API responded with status: ${response.status}`)
    }
    
    const data = await response.json()
    
    if (!data.Results || !Array.isArray(data.Results)) {
      return NextResponse.json(
        { error: 'Invalid response from VIN lookup service' },
        { status: 500 }
      )
    }

    // Extract Year, Make, Model, Type (Body Class) from the results
    const results = data.Results
    const vehicleData = {
      year: '',
      make: '',
      model: '',
      type: '',
      errors: [] as string[]
    }

    // Find specific fields (NHTSA uses "Body Class" or "Vehicle Type" for vehicle type)
    results.forEach((result: any) => {
      if (result.Variable === 'Model Year' && result.Value) {
        vehicleData.year = result.Value
      } else if (result.Variable === 'Make' && result.Value) {
        vehicleData.make = result.Value
      } else if (result.Variable === 'Model' && result.Value) {
        vehicleData.model = result.Value
      } else if (result.Variable === 'Body Class' && result.Value) {
        vehicleData.type = vehicleData.type || result.Value
      } else if (result.Variable === 'Vehicle Type' && result.Value) {
        vehicleData.type = vehicleData.type || result.Value
      }
    })

    // Check for errors in the NHTSA response
    const errorCodes = results.filter((result: any) => 
      result.Variable === 'Error Code' && result.Value && result.Value !== '0'
    )
    
    if (errorCodes.length > 0) {
      const errorTexts = results.filter((result: any) => 
        result.Variable === 'Error Text' && result.Value
      )
      
      errorTexts.forEach((error: any) => {
        if (error.Value && error.Value.trim()) {
          vehicleData.errors.push(error.Value)
        }
      })
    }

    // Validate that we got essential data
    if (!vehicleData.year && !vehicleData.make) {
      return NextResponse.json(
        { 
          error: 'Unable to decode VIN. The VIN may be invalid or not found in the database.',
          details: vehicleData.errors.length > 0 ? vehicleData.errors : undefined
        },
        { status: 404 }
      )
    }

    // Return successful response
    return NextResponse.json({
      success: true,
      vin: cleanVin,
      vehicle: {
        year: vehicleData.year || '',
        make: vehicleData.make || '',
        model: vehicleData.model || 'Not Available',
        type: vehicleData.type || ''
      },
      warnings: vehicleData.errors.length > 0 ? vehicleData.errors : undefined
    })

  } catch (error) {
    console.error('VIN lookup error:', error)
    return NextResponse.json(
      { error: 'Failed to lookup VIN. Please try again later.' },
      { status: 500 }
    )
  }
}