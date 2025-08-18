import { PrismaClient } from "@prisma/client"
import { calculateMargin, calculateProfit } from "@/lib/carrier-cost"

const prisma = new PrismaClient()

export interface AssignmentValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
}

export interface AssignmentData {
  carrierQuoteId: string
  priority: 'primary' | 'backup'
  notes?: string
  adminId: number
}

export class CarrierAssignmentService {
  
  /**
   * Update quote carrier cost data when primary carrier changes
   */
  private static async updateQuoteCarrierCost(
    tx: any,
    quoteId: number,
    primaryCarrierQuote?: any
  ): Promise<void> {
    if (primaryCarrierQuote) {
      // Get quote details including vehicles and pricing
      const quote = await tx.quote.findUnique({
        where: { id: quoteId },
        include: { vehicles: true }
      })

      if (!quote) return

      const carrierCost = parseFloat(primaryCarrierQuote.carrierAmount.toString())
      const vehicleCount = quote.vehicles.length || 1
      const carrierCostPerVehicle = Math.round(carrierCost / vehicleCount)

      // Calculate margin and profit if customer pricing exists
      let margin = null
      let marginPercentage = null
      let profit = null

      if (quote.totalPrice) {
        const customerPrice = parseFloat(quote.totalPrice.toString())
        profit = calculateProfit(customerPrice, carrierCost)
        margin = profit
        marginPercentage = calculateMargin(customerPrice, carrierCost)
      }

      // Update quote with carrier cost data
      await tx.quote.update({
        where: { id: quoteId },
        data: {
          carrierCost: carrierCost,
          carrierCostPerVehicle: carrierCostPerVehicle,
          selectedCarrierQuoteId: primaryCarrierQuote.id,
          margin: margin,
          marginPercentage: marginPercentage,
          profit: profit,
          updatedAt: new Date()
        }
      })
    } else {
      // No primary carrier - clear carrier cost data
      await tx.quote.update({
        where: { id: quoteId },
        data: {
          carrierCost: null,
          carrierCostPerVehicle: null,
          selectedCarrierQuoteId: null,
          margin: null,
          marginPercentage: null,
          profit: null,
          updatedAt: new Date()
        }
      })
    }
  }
  
  /**
   * Validate carrier assignment before execution
   */
  static async validateAssignment(
    quoteId: number, 
    assignmentData: AssignmentData
  ): Promise<AssignmentValidationResult> {
    const errors: string[] = []
    const warnings: string[] = []

    try {
      // Check if carrier quote exists and belongs to the quote
      const carrierQuote = await prisma.carrierQuote.findFirst({
        where: {
          id: assignmentData.carrierQuoteId,
          quoteId: quoteId
        },
        include: {
          carrier: true,
          quote: true
        }
      })

      if (!carrierQuote) {
        errors.push('Carrier quote not found or does not belong to this quote')
        return { isValid: false, errors, warnings }
      }

      // Check carrier quote status - allow SELECTED status for reassignment
      if (!['RECEIVED', 'UNDER_REVIEW', 'APPROVED', 'SELECTED'].includes(carrierQuote.status)) {
        errors.push(`Carrier quote must be in RECEIVED, UNDER_REVIEW, APPROVED, or SELECTED status. Current status: ${carrierQuote.status}`)
      }

      // Check for duplicate assignments - allow reassignment for primary replacement
      const existingAssignment = await prisma.carrierQuote.findFirst({
        where: {
          quoteId: quoteId,
          carrierId: carrierQuote.carrierId,
          assignedToQuote: true,
          NOT: {
            id: assignmentData.carrierQuoteId
          }
        }
      })

      if (existingAssignment) {
        // Allow reassignment if we're replacing the primary carrier
        if (assignmentData.priority === 'primary') {
          warnings.push('This carrier has another quote assigned. The previous assignment will be replaced.')
        } else {
          errors.push('This carrier is already assigned to this quote with a different quote')
        }
      }

      // Primary carrier validation
      if (assignmentData.priority === 'primary') {
        const existingPrimary = await prisma.carrierQuote.findFirst({
          where: {
            quoteId: quoteId,
            assignedToQuote: true,
            assignmentPriority: 1,
            NOT: {
              id: assignmentData.carrierQuoteId
            }
          }
        })

        if (existingPrimary) {
          warnings.push('A primary carrier is already assigned. This will replace the current primary carrier.')
        }
      }

      // Backup carrier validation
      if (assignmentData.priority === 'backup') {
        const backupCount = await prisma.carrierQuote.count({
          where: {
            quoteId: quoteId,
            assignedToQuote: true,
            assignmentPriority: { gt: 1 }
          }
        })

        if (backupCount >= 5) {
          errors.push('Maximum of 5 backup carriers allowed per quote')
        }
      }

      // Quote status validation
      if (carrierQuote.quote.status === 'COMPLETED' || carrierQuote.quote.status === 'CANCELLED') {
        errors.push(`Cannot assign carriers to ${carrierQuote.quote.status.toLowerCase()} quotes`)
      }

      // Carrier status validation
      if (carrierQuote.carrier.status !== 'ACTIVE') {
        warnings.push(`Warning: Carrier ${carrierQuote.carrier.name} is not in active status`)
      }

      // Performance score warning
      if (carrierQuote.carrier.performanceScore && carrierQuote.carrier.performanceScore < 70) {
        warnings.push(`Warning: Carrier has a low performance score (${carrierQuote.carrier.performanceScore}%)`)
      }

    } catch (error) {
      errors.push(`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }

  /**
   * Execute carrier assignment with business logic
   */
  static async assignCarrier(
    quoteId: number,
    assignmentData: AssignmentData
  ): Promise<any> {
    // Validate first
    const validation = await this.validateAssignment(quoteId, assignmentData)
    
    if (!validation.isValid) {
      throw new Error(validation.errors.join('; '))
    }

    return await prisma.$transaction(async (tx) => {
      const carrierQuote = await tx.carrierQuote.findFirst({
        where: {
          id: assignmentData.carrierQuoteId,
          quoteId: quoteId
        },
        include: {
          carrier: true
        }
      })

      if (!carrierQuote) {
        throw new Error('Carrier quote not found')
      }

      let assignmentPriority: number
      
      if (assignmentData.priority === 'primary') {
        assignmentPriority = 1
        
        // Unassign existing primary
        await tx.carrierQuote.updateMany({
          where: {
            quoteId: quoteId,
            assignedToQuote: true,
            assignmentPriority: 1,
            NOT: {
              id: assignmentData.carrierQuoteId
            }
          },
          data: {
            assignedToQuote: false,
            assignedAt: null,
            assignedByAdminId: null,
            assignmentPriority: null,
            assignmentNotes: null
          }
        })

        // Also unassign any other quotes from the same carrier for this quote
        await tx.carrierQuote.updateMany({
          where: {
            quoteId: quoteId,
            carrierId: carrierQuote.carrierId,
            assignedToQuote: true,
            NOT: {
              id: assignmentData.carrierQuoteId
            }
          },
          data: {
            assignedToQuote: false,
            assignedAt: null,
            assignedByAdminId: null,
            assignmentPriority: null,
            assignmentNotes: null
          }
        })
      } else {
        // Find next backup priority
        const highestBackup = await tx.carrierQuote.findFirst({
          where: {
            quoteId: quoteId,
            assignedToQuote: true,
            assignmentPriority: { gt: 1 }
          },
          orderBy: { assignmentPriority: 'desc' }
        })
        
        assignmentPriority = highestBackup ? highestBackup.assignmentPriority! + 1 : 2
      }

      // Assign the carrier
      const assignedCarrier = await tx.carrierQuote.update({
        where: { id: assignmentData.carrierQuoteId },
        data: {
          assignedToQuote: true,
          assignedAt: new Date(),
          assignedByAdminId: assignmentData.adminId,
          assignmentPriority: assignmentPriority,
          assignmentNotes: assignmentData.notes || null,
          status: 'APPROVED' // Auto-approve assigned carriers
        },
        include: {
          carrier: true,
          assignedByAdmin: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      })

      // Update quote carrier cost if this is a primary assignment
      if (assignmentData.priority === 'primary') {
        await this.updateQuoteCarrierCost(tx, quoteId, assignedCarrier)
      }

      // Update quote status when carriers are assigned
      const totalAssigned = await tx.carrierQuote.count({
        where: {
          quoteId: quoteId,
          assignedToQuote: true
        }
      })

      // Update quote status based on assignment
      if (totalAssigned === 1) {
        await tx.quote.update({
          where: { id: quoteId },
          data: { status: 'CARRIER_ASSIGNED' }
        })
      }

      return {
        assignment: assignedCarrier,
        validation,
        totalAssigned
      }
    }, {
      timeout: 15000 // 15 seconds timeout instead of default 5 seconds
    })
  }

  /**
   * Unassign carrier with business logic
   */
  static async unassignCarrier(
    quoteId: number,
    carrierQuoteId: string,
    adminId: number
  ): Promise<any> {
    return await prisma.$transaction(async (tx) => {
      const carrierQuote = await tx.carrierQuote.findFirst({
        where: {
          id: carrierQuoteId,
          quoteId: quoteId,
          assignedToQuote: true
        }
      })

      if (!carrierQuote) {
        throw new Error('Assigned carrier quote not found')
      }

      const wasPrimary = carrierQuote.assignmentPriority === 1

      // Unassign the carrier
      const unassignedCarrier = await tx.carrierQuote.update({
        where: { id: carrierQuoteId },
        data: {
          assignedToQuote: false,
          assignedAt: null,
          assignedByAdminId: null,
          assignmentPriority: null,
          assignmentNotes: null
        },
        include: { carrier: true }
      })

      // If it was primary, promote first backup to primary
      if (wasPrimary) {
        const firstBackup = await tx.carrierQuote.findFirst({
          where: {
            quoteId: quoteId,
            assignedToQuote: true,
            assignmentPriority: 2
          }
        })

        if (firstBackup) {
          // Promote backup to primary
          const newPrimary = await tx.carrierQuote.update({
            where: { id: firstBackup.id },
            data: { assignmentPriority: 1 }
          })

          // Update quote carrier cost with new primary
          await this.updateQuoteCarrierCost(tx, quoteId, newPrimary)

          // Reorder other backups
          await tx.carrierQuote.updateMany({
            where: {
              quoteId: quoteId,
              assignedToQuote: true,
              assignmentPriority: { gt: 2 }
            },
            data: {
              assignmentPriority: { decrement: 1 }
            }
          })
        } else {
          // No carriers left - clear carrier cost data
          await this.updateQuoteCarrierCost(tx, quoteId, null)
        }
      } else if (carrierQuote.assignmentPriority && carrierQuote.assignmentPriority > 1) {
        // Reorder backups
        await tx.carrierQuote.updateMany({
          where: {
            quoteId: quoteId,
            assignedToQuote: true,
            assignmentPriority: { gt: carrierQuote.assignmentPriority }
          },
          data: {
            assignmentPriority: { decrement: 1 }
          }
        })
      }

      return unassignedCarrier
    }, {
      timeout: 15000 // 15 seconds timeout
    })
  }

  /**
   * Get assigned carriers for a quote
   */
  static async getAssignedCarriers(quoteId: number) {
    const assignedCarriers = await prisma.carrierQuote.findMany({
      where: {
        quoteId: quoteId,
        assignedToQuote: true
      },
      include: {
        carrier: true,
        assignedByAdmin: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: { assignmentPriority: 'asc' }
    })

    const primary = assignedCarriers.find(c => c.assignmentPriority === 1)
    const backups = assignedCarriers.filter(c => c.assignmentPriority! > 1)

    return {
      primary,
      backups,
      total: assignedCarriers.length,
      all: assignedCarriers
    }
  }

  /**
   * Reorder carrier priorities
   */
  static async reorderCarriers(
    quoteId: number,
    carrierOrder: { carrierQuoteId: string; priority: number }[]
  ) {
    return await prisma.$transaction(async (tx) => {
      for (const order of carrierOrder) {
        await tx.carrierQuote.update({
          where: { id: order.carrierQuoteId },
          data: { assignmentPriority: order.priority }
        })
      }
    })
  }
}

export default CarrierAssignmentService