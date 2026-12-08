import { ZodSerializerDto } from 'nestjs-zod'
import { I18nLang } from '@/i18n/decorators/i18n-lang.decorator'
import { PaginationQueryDTO } from '@/shared/dtos/request.dto'
import { Controller, Get, Param, Query } from '@nestjs/common'
import { DashboardService } from './dashboard.service'
import {
  DashboardGachaBannerParamsDTO,
  DashboardPeriodQueryDTO,
  DashboardRevenueQueryDTO,
  DashboardSeasonParamsDTO,
  DashboardSeasonStatsQueryDTO,
  DashboardYearQueryDTO,
  DashboardSubStatsResDTO,
  DashboardSubStatsRevenueResDTO,
  DashboardYearlyRevenueResDTO,
  DashboardListUserRegisterResDTO,
  DashboardTotalUsersResDTO,
  DashboardNewUsersResDTO,
  DashboardActiveUsersResDTO,
  DashboardAccountActivationResDTO,
  DashboardJLPTDistributionResDTO,
  DashboardStreakRetentionResDTO,
  DashboardStarterPokemonDistributionResDTO,
  DashboardBattleActivityResDTO,
  DashboardSparklesAccumulationResDTO,
  DashboardPopularContentResDTO,
  DashboardLessonCompletionRateResDTO,
  DashboardLeaderboardSeasonOverviewResDTO,
  DashboardLeaderboardSeasonStatsResDTO,
  DashboardLeaderboardSeasonDetailResDTO,
  DashboardGachaStatsOverviewResDTO,
  DashboardGachaStatsDetailResDTO
} from './dto/dashboard.zod-dto'

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('subscription-stats')
  @ZodSerializerDto(DashboardSubStatsResDTO)
  getSubStats(@I18nLang() lang: string) {
    return this.dashboardService.getSubStats(lang)
  }

  @Get('subscription-stats/revennue')
  @ZodSerializerDto(DashboardSubStatsRevenueResDTO)
  getSubStatsRevenue(
    @I18nLang() lang: string,
    @Query() { month, year }: DashboardRevenueQueryDTO
  ) {
    return this.dashboardService.getSubStatsRevenue(lang, month, year)
  }

  @Get('subscription-stats/yearly-revenue')
  @ZodSerializerDto(DashboardYearlyRevenueResDTO)
  getYearlyRevenue(@I18nLang() lang: string, @Query() { year }: DashboardYearQueryDTO) {
    return this.dashboardService.getYearlyRevenue(lang, year)
  }

  @Get('subscription-stats/register-recently')
  @ZodSerializerDto(DashboardListUserRegisterResDTO)
  getListUserRegister(@I18nLang() lang: string, @Query() query: PaginationQueryDTO) {
    return this.dashboardService.getListUserRegister(query, lang)
  }

  //*Thống kê tăng trưởng người dùng------------ ----------------------------------------------
  @Get('user-growth/total-users')
  @ZodSerializerDto(DashboardTotalUsersResDTO)
  getTotalUsers() {
    return this.dashboardService.getTotalUsers()
  }

  @Get('user-growth/new-users')
  @ZodSerializerDto(DashboardNewUsersResDTO)
  getNewUsers(@Query() { period }: DashboardPeriodQueryDTO) {
    return this.dashboardService.getNewUsers(period)
  }

  @Get('user-growth/active-users')
  @ZodSerializerDto(DashboardActiveUsersResDTO)
  getActiveUsers(@Query() { period }: DashboardPeriodQueryDTO) {
    return this.dashboardService.getActiveUsers(period)
  }

  @Get('user-growth/account-activation')
  @ZodSerializerDto(DashboardAccountActivationResDTO)
  getAccountActivation() {
    return this.dashboardService.getAccountActivation()
  }

  @Get('user-growth/jlpt-distribution')
  @ZodSerializerDto(DashboardJLPTDistributionResDTO)
  getJLPTDistribution() {
    return this.dashboardService.getJLPTDistribution()
  }

  //*Tương tác và Game hóa------------ ----------------------------------------------
  @Get('engagement/streak-retention')
  @ZodSerializerDto(DashboardStreakRetentionResDTO)
  getStreakRetention() {
    return this.dashboardService.getStreakRetention()
  }

  @Get('engagement/starter-pokemon-distribution')
  @ZodSerializerDto(DashboardStarterPokemonDistributionResDTO)
  getStarterPokemonDistribution() {
    return this.dashboardService.getStarterPokemonDistribution()
  }

  @Get('engagement/battle-activity')
  @ZodSerializerDto(DashboardBattleActivityResDTO)
  getBattleActivity(@I18nLang() lang: string) {
    return this.dashboardService.getBattleActivity(lang)
  }

  @Get('engagement/sparkles-accumulation')
  @ZodSerializerDto(DashboardSparklesAccumulationResDTO)
  getSparklesAccumulation() {
    return this.dashboardService.getSparklesAccumulation()
  }

  @Get('engagement/popular-content')
  @ZodSerializerDto(DashboardPopularContentResDTO)
  getPopularContent(@I18nLang() lang: string) {
    return this.dashboardService.getPopularContent(lang)
  }
  // //! ----------------------------------------------------------------------------

  //*Hiệu suất Nội dung------------ ----------------------------------------------
  @Get('content-performance/completion-rate')
  @ZodSerializerDto(DashboardLessonCompletionRateResDTO)
  getLessonCompletionRate(@I18nLang() lang: string) {
    return this.dashboardService.getLessonCompletionRate(lang)
  }

  // //! ----------------------------------------------------------------------------

  //*Mùa giải------------ ----------------------------------------------
  @Get('leaderboard-season/overview')
  @ZodSerializerDto(DashboardLeaderboardSeasonOverviewResDTO)
  getLeaderboardSeasonOverview(@I18nLang() lang: string) {
    return this.dashboardService.getLeaderboardSeasonOverview(lang)
  }
  @Get('leaderboard-season/stats')
  @ZodSerializerDto(DashboardLeaderboardSeasonStatsResDTO)
  getLeaderboardSeasonStats(
    @I18nLang() lang: string,
    @Query() query: DashboardSeasonStatsQueryDTO
  ) {
    return this.dashboardService.getLeaderboardSeasonStats(
      lang,
      query.currentPage,
      query.pageSize,
      query.period
    )
  }

  @Get('leaderboard-season/:seasonId')
  @ZodSerializerDto(DashboardLeaderboardSeasonDetailResDTO)
  getLeaderboardSeasonDetail(
    @I18nLang() lang: string,
    @Param() { seasonId }: DashboardSeasonParamsDTO,
    @Query() { period }: DashboardPeriodQueryDTO
  ) {
    return this.dashboardService.getLeaderboardSeasonDetail(seasonId, lang, period)
  }

  // //! --------------------------------------------------------------------------

  //* Gacha------------ ----------------------------------------------
  @Get('gacha-stats/overview')
  @ZodSerializerDto(DashboardGachaStatsOverviewResDTO)
  getGachaStatsOverview(@I18nLang() lang: string, @Query() query: PaginationQueryDTO) {
    return this.dashboardService.getGachaStatsOverview(
      lang,
      query.currentPage,
      query.pageSize
    )
  }

  @Get('gacha-stats/:gachaBannerId')
  @ZodSerializerDto(DashboardGachaStatsDetailResDTO)
  getGachaStatsDetail(
    @I18nLang() lang: string,
    @Param() { gachaBannerId }: DashboardGachaBannerParamsDTO
  ) {
    return this.dashboardService.getGachaStatsDetail(gachaBannerId, lang)
  }

  // //! --------------------------------------------------------------------------
}
