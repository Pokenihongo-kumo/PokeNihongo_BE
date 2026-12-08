import { resSchema } from '@/shared/utils/res-schema'
import { checkIdSchema } from '@/common/utils/id.validation'
import { ENTITY_MESSAGE, DashboardMessage as M } from '@/i18n/message-keys'
import { PaginationQuerySchema } from '@/shared/models/request.model'
import { createZodDto } from 'nestjs-zod'
import { z } from 'zod'

// day / week / month, month when missing
const PeriodSchema = z
  .enum(['day', 'week', 'month'], { errorMap: () => ({ message: M.INVALID_PERIOD }) })
  .default('month')

const YearSchema = z.coerce
  .number({ invalid_type_error: M.INVALID_YEAR })
  .int(M.INVALID_YEAR)
  .min(2000, M.INVALID_YEAR)
  .max(3000, M.INVALID_YEAR)

export const DashboardPeriodQuerySchema = z.object({ period: PeriodSchema }).strict()

export type DashboardPeriodQuery = z.infer<typeof DashboardPeriodQuerySchema>

export class DashboardPeriodQueryDTO extends createZodDto(DashboardPeriodQuerySchema) {}

export const DashboardRevenueQuerySchema = z
  .object({
    month: z.coerce
      .number({ invalid_type_error: M.INVALID_MONTH })
      .int(M.INVALID_MONTH)
      .min(1, M.INVALID_MONTH)
      .max(12, M.INVALID_MONTH)
      .optional(),
    year: YearSchema.optional()
  })
  .strict()

export type DashboardRevenueQuery = z.infer<typeof DashboardRevenueQuerySchema>

export class DashboardRevenueQueryDTO extends createZodDto(DashboardRevenueQuerySchema) {}

export const DashboardYearQuerySchema = z.object({ year: YearSchema.optional() }).strict()

export type DashboardYearQuery = z.infer<typeof DashboardYearQuerySchema>

export class DashboardYearQueryDTO extends createZodDto(DashboardYearQuerySchema) {}

export const DashboardSeasonStatsQuerySchema = PaginationQuerySchema.extend({
  period: PeriodSchema
})

export type DashboardSeasonStatsQuery = z.infer<typeof DashboardSeasonStatsQuerySchema>

export class DashboardSeasonStatsQueryDTO extends createZodDto(
  DashboardSeasonStatsQuerySchema
) {}

export const DashboardSeasonParamsSchema = z
  .object({ seasonId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID) })
  .strict()

export type DashboardSeasonParams = z.infer<typeof DashboardSeasonParamsSchema>

export class DashboardSeasonParamsDTO extends createZodDto(DashboardSeasonParamsSchema) {}

export const DashboardGachaBannerParamsSchema = z
  .object({ gachaBannerId: checkIdSchema(ENTITY_MESSAGE.INVALID_ID) })
  .strict()

export type DashboardGachaBannerParams = z.infer<typeof DashboardGachaBannerParamsSchema>

export class DashboardGachaBannerParamsDTO extends createZodDto(
  DashboardGachaBannerParamsSchema
) {}

// ---- responses (output only)
// Built from the code and from what the routes return on a full database
// (scripts/inventory/dashboard-shapes.ts, read-only). The dashboard routes
// send no success message today: message is optional.

const dashboardRes = <T extends z.ZodTypeAny>(data: T) =>
  resSchema(data).partial({ message: true })

// An average over no rows is NaN (0 / 0), sent as null: kept as it is
const AverageSchema = z.union([z.number(), z.nan()])
const LangValueSchema = z.object({ key: z.string(), value: z.string() })
const CountPercentSchema = z.object({ count: z.number(), percent: z.number() })
const PaginationOutSchema = z.object({
  current: z.number(),
  pageSize: z.number(),
  totalItem: z.number(),
  totalPage: z.number()
})

export const DashboardSubStatsResSchema = dashboardRes(
  z.object({
    totalActivePlans: z.number(),
    plans: z.array(
      z.object({
        planId: z.number(),
        subscriptionId: z.number(),
        subscription: z.object({
          id: z.number(),
          nameKey: z.string(),
          descriptionKey: z.string().nullable(),
          tagName: z.string(),
          nameTranslation: z.string(),
          nameTranslations: z.array(LangValueSchema),
          descriptionTranslation: z.string(),
          descriptionTranslations: z.array(LangValueSchema),
          features: z.array(
            z.object({
              id: z.number(),
              value: z.string().nullable(),
              feature: z.object({
                id: z.number(),
                nameKey: z.string(),
                featureKey: z.string(),
                nameTranslation: z.string(),
                nameTranslations: z.array(LangValueSchema)
              })
            })
          )
        }),
        durationInDays: z.number().nullable(),
        price: z.number(),
        type: z.string(),
        stats: z.object({
          totalPurchases: z.number(),
          activeUsers: z.number(),
          inactiveUsers: z.number()
        })
      })
    )
  })
)

export type DashboardSubStatsRes = z.infer<typeof DashboardSubStatsResSchema>

export class DashboardSubStatsResDTO extends createZodDto(DashboardSubStatsResSchema) {}

const RevenueCountSchema = z.object({ total: z.number(), count: z.number() })

export const DashboardSubStatsRevenueResSchema = dashboardRes(
  z.object({
    period: z.object({ month: z.number(), year: z.number() }),
    totalRevenue: z.object({ month: z.number(), year: z.number() }),
    plans: z.array(
      z.object({
        planId: z.number(),
        subscriptionId: z.number(),
        subscription: z.object({
          id: z.number(),
          nameKey: z.string(),
          descriptionKey: z.string().nullable(),
          tagName: z.string()
        }),
        durationInDays: z.number().nullable(),
        price: z.number(),
        type: z.string(),
        revenue: z.object({ month: RevenueCountSchema, year: RevenueCountSchema })
      })
    )
  })
)

export type DashboardSubStatsRevenueRes = z.infer<
  typeof DashboardSubStatsRevenueResSchema
>

export class DashboardSubStatsRevenueResDTO extends createZodDto(
  DashboardSubStatsRevenueResSchema
) {}

const GrowthSchema = z.object({
  amount: z.number(),
  percentage: z.number(),
  trend: z.enum(['up', 'down', 'stable'])
})

export const DashboardYearlyRevenueResSchema = dashboardRes(
  z.object({
    year: z.number(),
    yearTotal: z.object({
      revenue: z.number(),
      purchases: z.number(),
      newSubscribers: z.number()
    }),
    months: z.array(
      z.object({
        month: z.number(),
        year: z.number(),
        totalRevenue: z.number(),
        totalPurchases: z.number(),
        totalNewSubscribers: z.number(),
        plans: z.array(
          z.object({
            planId: z.number(),
            nameTranslation: z.string(),
            tagName: z.string(),
            revenue: z.number(),
            purchases: z.number(),
            newSubscribers: z.number()
          })
        ),
        growth: z.object({
          revenue: GrowthSchema,
          purchases: GrowthSchema,
          newSubscribers: GrowthSchema
        })
      })
    )
  })
)

export type DashboardYearlyRevenueRes = z.infer<typeof DashboardYearlyRevenueResSchema>

export class DashboardYearlyRevenueResDTO extends createZodDto(
  DashboardYearlyRevenueResSchema
) {}

// Recent registrations: user subscription rows with their plan, the plan's
// subscription (translated name/description added) and the user. The rows
// come whole from Prisma: their other columns pass through.
export const DashboardListUserRegisterResSchema = dashboardRes(
  z.object({
    results: z.array(
      z
        .object({
          id: z.number(),
          userId: z.number(),
          subscriptionPlanId: z.number(),
          status: z.string(),
          startDate: z.date().nullable(),
          expiresAt: z.date().nullable(),
          createdAt: z.date(),
          updatedAt: z.date(),
          subscriptionPlan: z
            .object({
              id: z.number(),
              price: z.number(),
              type: z.string(),
              durationInDays: z.number().nullable(),
              subscription: z
                .object({
                  id: z.number(),
                  nameKey: z.string(),
                  nameTranslation: z.string().optional(),
                  descriptionTranslation: z.string().nullable().optional()
                })
                .passthrough()
            })
            .passthrough()
            .nullable(),
          user: z.object({ id: z.number(), email: z.string(), name: z.string() })
        })
        .passthrough()
    ),
    pagination: PaginationOutSchema
  })
)

export type DashboardListUserRegisterRes = z.infer<
  typeof DashboardListUserRegisterResSchema
>

export class DashboardListUserRegisterResDTO extends createZodDto(
  DashboardListUserRegisterResSchema
) {}

export const DashboardTotalUsersResSchema = dashboardRes(z.object({ total: z.number() }))

export type DashboardTotalUsersRes = z.infer<typeof DashboardTotalUsersResSchema>

export class DashboardTotalUsersResDTO extends createZodDto(
  DashboardTotalUsersResSchema
) {}

export const DashboardNewUsersResSchema = dashboardRes(
  z.object({ count: z.number(), period: z.string() })
)

export type DashboardNewUsersRes = z.infer<typeof DashboardNewUsersResSchema>

export class DashboardNewUsersResDTO extends createZodDto(DashboardNewUsersResSchema) {}

export const DashboardActiveUsersResSchema = dashboardRes(
  z.object({ activeUsers: z.number(), period: z.string() })
)

export type DashboardActiveUsersRes = z.infer<typeof DashboardActiveUsersResSchema>

export class DashboardActiveUsersResDTO extends createZodDto(
  DashboardActiveUsersResSchema
) {}

export const DashboardAccountActivationResSchema = dashboardRes(
  z.object({
    summary: z.object({ total: z.number() }),
    pending_test: CountPercentSchema,
    test_again: CountPercentSchema,
    pending_choose_level_jlpt: CountPercentSchema,
    pending_choose_pokemon: CountPercentSchema
  })
)

export type DashboardAccountActivationRes = z.infer<
  typeof DashboardAccountActivationResSchema
>

export class DashboardAccountActivationResDTO extends createZodDto(
  DashboardAccountActivationResSchema
) {}

// percent is a "12.34" string when the level has users, 0 when it has none
const LevelTotalSchema = z.object({
  total: z.number(),
  percent: z.union([z.number(), z.string()])
})

export const DashboardJLPTDistributionResSchema = dashboardRes(
  z.object({
    totalUsers: z.number(),
    summary: z.object({
      N3: LevelTotalSchema,
      N4: LevelTotalSchema,
      N5: LevelTotalSchema
    })
  })
)

export type DashboardJLPTDistributionRes = z.infer<
  typeof DashboardJLPTDistributionResSchema
>

export class DashboardJLPTDistributionResDTO extends createZodDto(
  DashboardJLPTDistributionResSchema
) {}

export const DashboardStreakRetentionResSchema = dashboardRes(
  z.object({
    totalUsers: z.number(),
    daily_streak: CountPercentSchema,
    monthly_streak: CountPercentSchema
  })
)

export type DashboardStreakRetentionRes = z.infer<
  typeof DashboardStreakRetentionResSchema
>

export class DashboardStreakRetentionResDTO extends createZodDto(
  DashboardStreakRetentionResSchema
) {}

export const DashboardStarterPokemonDistributionResSchema = dashboardRes(
  z.object({
    totalCount: z.number(),
    starters: z.array(
      z.object({
        pokemonId: z.number(),
        nameJp: z.string(),
        nameTranslations: z.unknown(),
        imageUrl: z.string().nullable(),
        count: z.number(),
        percent: z.number()
      })
    )
  })
)

export type DashboardStarterPokemonDistributionRes = z.infer<
  typeof DashboardStarterPokemonDistributionResSchema
>

export class DashboardStarterPokemonDistributionResDTO extends createZodDto(
  DashboardStarterPokemonDistributionResSchema
) {}

const LevelPercentSchema = z.object({ total: z.number(), percent: z.number() })

export const DashboardBattleActivityResSchema = dashboardRes(
  z.object({
    seasons: z.array(
      z.object({
        seasonId: z.number(),
        nameKey: z.string(),
        nameTranslation: z.string(),
        status: z.string(),
        startDate: z.date(),
        endDate: z.date(),
        totalUsersInSystem: z.number(),
        totalUsersJoined: z.number(),
        totalUsersNotJoined: z.number(),
        levelDistribution: z.object({
          N3: LevelPercentSchema,
          N4: LevelPercentSchema,
          N5: LevelPercentSchema
        })
      })
    )
  })
)

export type DashboardBattleActivityRes = z.infer<typeof DashboardBattleActivityResSchema>

export class DashboardBattleActivityResDTO extends createZodDto(
  DashboardBattleActivityResSchema
) {}

export const DashboardSparklesAccumulationResSchema = dashboardRes(
  z.object({
    totalUsers: z.number(),
    averageSparkles: AverageSchema,
    // bucket ("0-100", "101-500", ..., "5000+") -> users in it
    distribution: z.record(z.string(), CountPercentSchema)
  })
)

export type DashboardSparklesAccumulationRes = z.infer<
  typeof DashboardSparklesAccumulationResSchema
>

export class DashboardSparklesAccumulationResDTO extends createZodDto(
  DashboardSparklesAccumulationResSchema
) {}

const LessonTitleSchema = z.object({
  lessonId: z.number(),
  titleJp: z.string(),
  titleKey: z.string(),
  titleTranslation: z.string()
})

export const DashboardPopularContentResSchema = dashboardRes(
  z.object({
    topContent: z.array(LessonTitleSchema.extend({ completedCount: z.number() })),
    stats: z.object({
      totalLessons: z.number(),
      totalCompletions: z.number(),
      averageCompletionPerLesson: z.number()
    })
  })
)

export type DashboardPopularContentRes = z.infer<typeof DashboardPopularContentResSchema>

export class DashboardPopularContentResDTO extends createZodDto(
  DashboardPopularContentResSchema
) {}

export const DashboardLessonCompletionRateResSchema = dashboardRes(
  z.object({
    lessonCompletionRates: z.array(
      LessonTitleSchema.extend({
        completedCount: z.number(),
        totalAttempts: z.number(),
        completionRate: z.number()
      })
    ),
    stats: z.object({
      totalLessons: z.number(),
      totalAttempts: z.number(),
      totalCompleted: z.number(),
      overallCompletionRate: z.number(),
      averageCompletionRatePerLesson: AverageSchema
    })
  })
)

export type DashboardLessonCompletionRateRes = z.infer<
  typeof DashboardLessonCompletionRateResSchema
>

export class DashboardLessonCompletionRateResDTO extends createZodDto(
  DashboardLessonCompletionRateResSchema
) {}

export const DashboardLeaderboardSeasonOverviewResSchema = dashboardRes(
  z.object({
    totalSeasons: z.number(),
    activeSeasons: z.number(),
    currentParticipants: z.number(),
    previousParticipants: z.number(),
    participationChange: z.number(),
    participationChangeRate: z.number()
  })
)

export type DashboardLeaderboardSeasonOverviewRes = z.infer<
  typeof DashboardLeaderboardSeasonOverviewResSchema
>

export class DashboardLeaderboardSeasonOverviewResDTO extends createZodDto(
  DashboardLeaderboardSeasonOverviewResSchema
) {}

// One season with its rank split and, per period key (day, week range or
// month), its match stats
const SeasonStatsSchema = z.object({
  id: z.number(),
  nameKey: z.string(),
  nameTranslation: z.string(),
  nameTranslations: z.array(LangValueSchema.nullable()),
  status: z.string(),
  startDate: z.date(),
  endDate: z.date(),
  totalParticipants: z.number(),
  totalNonParticipants: z.number(),
  totalMatches: z.number(),
  totalMatchesSuccess: z.number(),
  participantsWithNoMatches: z.number(),
  learnersNotInSeasonWithStreak: z.number(),
  rankDistribution: z.array(
    z.object({ rankName: z.string(), count: z.number(), percentage: z.number() })
  ),
  periodStats: z.record(
    z.string(),
    z.object({
      participantsInPeriod: z.number(),
      newParticipantsInPeriod: z.number(),
      activeParticipantsInPeriod: z.number(),
      matchesInPeriod: z.number(),
      totalWins: z.number(),
      totalLosses: z.number(),
      totalDraws: z.number(),
      winRate: z.number(),
      lossRate: z.number(),
      drawRate: z.number()
    })
  )
})

export const DashboardLeaderboardSeasonStatsResSchema = dashboardRes(
  z.object({ data: z.array(SeasonStatsSchema), pagination: PaginationOutSchema })
)

export type DashboardLeaderboardSeasonStatsRes = z.infer<
  typeof DashboardLeaderboardSeasonStatsResSchema
>

export class DashboardLeaderboardSeasonStatsResDTO extends createZodDto(
  DashboardLeaderboardSeasonStatsResSchema
) {}

export const DashboardLeaderboardSeasonDetailResSchema = dashboardRes(SeasonStatsSchema)

export type DashboardLeaderboardSeasonDetailRes = z.infer<
  typeof DashboardLeaderboardSeasonDetailResSchema
>

export class DashboardLeaderboardSeasonDetailResDTO extends createZodDto(
  DashboardLeaderboardSeasonDetailResSchema
) {}

const StarCountSchema = z.object({
  star: z.string(),
  count: z.number(),
  percentage: z.number()
})

export const DashboardGachaStatsOverviewResSchema = dashboardRes(
  z.object({
    summary: z.object({
      totalBanners: z.number(),
      totalActive: z.number(),
      totalExpired: z.number(),
      totalPreview: z.number(),
      totalRolls: z.number(),
      totalFiveStar: z.number(),
      fiveStarRate: z.number(),
      starDistribution: z.array(StarCountSchema)
    })
  })
)

export type DashboardGachaStatsOverviewRes = z.infer<
  typeof DashboardGachaStatsOverviewResSchema
>

export class DashboardGachaStatsOverviewResDTO extends createZodDto(
  DashboardGachaStatsOverviewResSchema
) {}

export const DashboardGachaStatsDetailResSchema = dashboardRes(
  z.object({
    id: z.number(),
    nameKey: z.string(),
    nameTranslation: z.string(),
    nameTranslations: z.array(LangValueSchema.nullable()),
    status: z.string(),
    startDate: z.date().nullable(),
    endDate: z.date().nullable(),
    hardPity5Star: z.number(),
    costRoll: z.number(),
    totalPurchases: z.number(),
    totalRolls: z.number(),
    starDistribution: z.array(StarCountSchema),
    items: z.array(
      z.object({
        pokemonId: z.number(),
        pokemonName: z.string(),
        rarity: z.string(),
        starType: z.string(),
        rate: z.number()
      })
    )
  })
)

export type DashboardGachaStatsDetailRes = z.infer<
  typeof DashboardGachaStatsDetailResSchema
>

export class DashboardGachaStatsDetailResDTO extends createZodDto(
  DashboardGachaStatsDetailResSchema
) {}
