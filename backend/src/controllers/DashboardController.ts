import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Project } from "../entities/Project";
import { Indicator } from "../entities/Indicator";
import { IndicatorResult } from "../entities/IndicatorResult";
import { User } from "../entities/User";

export class DashboardController {
  private get projectRepo() { return AppDataSource.getRepository(Project); }
  private get indicatorRepo() { return AppDataSource.getRepository(Indicator); }
  private get userRepo() { return AppDataSource.getRepository(User); }

  async getStats(req: Request, res: Response) {
    try {
      const activeProjectsCount = await this.projectRepo.count({ where: { status: "Active" } as any });
      const totalIndicatorsCount = await this.indicatorRepo.count();
      const totalUsersCount = await this.userRepo.count({ where: { isActive: true } as any });

      // Calculate achievement across all indicators with results
      // (This is a simplified metric for the dashboard)
      const indicatorsWithResults = await this.indicatorRepo.find({
        relations: ["results"],
        where: { targetValue: AppDataSource.getRepository(Indicator).createQueryBuilder().select().where("targetValue > 0").getQuery() } as any
      });
      // Wait, TypeORM where clause for targetValue > 0 might be tricky with relations in find.
      // Let's use QueryBuilder for better control.

      const stats = await AppDataSource.getRepository(Indicator)
        .createQueryBuilder("indicator")
        .leftJoinAndSelect("indicator.results", "result")
        .where("indicator.targetValue IS NOT NULL AND indicator.targetValue > 0")
        .getMany();

      let totalAchievement = 0;
      let countWithResults = 0;

      stats.forEach(ind => {
        if (ind.results && ind.results.length > 0) {
          // Get the latest result
          const sorted = ind.results.sort((a, b) => new Date(b.periodEndDate).getTime() - new Date(a.periodEndDate).getTime());
          const latest = sorted[0];
          totalAchievement += (Number(latest.actualValue) / Number(ind.targetValue)) * 100;
          countWithResults++;
        }
      });

      const avgAchievement = countWithResults > 0 ? Math.round(totalAchievement / countWithResults) : 0;

      // Pending data: Indicators with no results in the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const indicatorsByRecentData = await AppDataSource.getRepository(Indicator)
        .createQueryBuilder("indicator")
        .leftJoin("indicator.results", "result")
        .select("indicator.id")
        .addSelect("MAX(result.periodEndDate)", "latestDate")
        .groupBy("indicator.id")
        .getRawMany();

      const pendingDataCount = indicatorsByRecentData.filter(row => 
        !row.latestDate || new Date(row.latestDate) < thirtyDaysAgo
      ).length;

      return res.json({
        activeProjects: activeProjectsCount,
        totalIndicators: totalIndicatorsCount,
        avgAchievement: avgAchievement,
        pendingData: pendingDataCount,
        totalUsers: totalUsersCount
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getRecentProjects(req: Request, res: Response) {
    try {
      const projects = await this.projectRepo.find({
        where: { status: "Active" } as any,
        order: { updatedAt: "DESC" },
        take: 6
      });
      return res.json(projects);
    } catch (error) {
      console.error("Error fetching recent projects:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
