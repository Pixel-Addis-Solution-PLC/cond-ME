import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { AttendanceRecord } from "../entities/AttendanceRecord";
import { ActivityDisaggregation } from "../entities/ActivityDisaggregation";
import { Project } from "../entities/Project";
import { SystemListItem } from "../entities/SystemListItem";
import { z } from "zod";

const optStr = z.preprocess((v) => {
  if (v === null || v === undefined) return undefined;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  if (typeof v === "string") {
    const t = v.trim();
    return t === "" ? undefined : t;
  }
  return String(v).trim() === "" ? undefined : String(v).trim();
}, z.string().nullable().optional());

const recordSchema = z.object({
  no: z.coerce.number().int(),
  name: z.preprocess((v) => String(v ?? "").trim(), z.string().min(1)),
  gender: optStr,
  age: z.preprocess((v) => {
    if (v === null || v === undefined || v === "") return undefined;
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? n : undefined;
  }, z.number().nullable().optional()),
  disabilityStatus: optStr,
  responsibility: optStr,
  email: optStr,
  phone: optStr,
  signature: optStr,
  remark: optStr,
  organization: optStr,
});

function normalizeGender(raw?: string | null): "Male" | "Female" | null {
  const u = (raw ?? "").trim().toUpperCase();
  if (u === "MALE" || u === "M" || u === "MAN") return "Male";
  if (u === "FEMALE" || u === "F" || u === "WOMAN") return "Female";
  return null;
}

function normalizeAgeCategory(raw?: string | null): "Under 30" | "30 and Above" | null {
  const c = (raw ?? "").trim();
  if (c === "Under 30" || c === "<30" || c.toLowerCase().includes("under")) return "Under 30";
  if (c === "30 and Above" || c === ">30" || c === "30+" || c.toLowerCase().includes("above")) return "30 and Above";
  return null;
}

function normalizeDisabilityCategory(raw?: string | null): string | null {
  const c = (raw ?? "").trim();
  if (!c) return null;
  if (c.toLowerCase().startsWith("none")) return "None";
  const known = ["Visual", "Mental", "Physical", "Hearing", "Speech/Other"];
  const match = known.find((k) => k.toLowerCase() === c.toLowerCase() || c.toLowerCase().startsWith(k.toLowerCase()));
  return match ?? c;
}

export class AttendanceController {
  private recordRepo = AppDataSource.getRepository(AttendanceRecord);

  /** Prevent CDNs/proxies/browsers from caching GET attendance (stale [] after PUT is a common symptom). */
  private noStoreJson(res: Response) {
    res.setHeader("Cache-Control", "private, no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
  }

  async getRecordsByNode(req: Request, res: Response) {
    try {
      const nodeId = req.params.nodeId as string;
      const records = await this.recordRepo.find({
        where: { nodeId: nodeId as any },
        order: { no: "ASC" },
      });
      this.noStoreJson(res);
      return res.json(records);
    } catch (e) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async upsertRecordsByNode(req: Request, res: Response) {
    try {
      const nodeId = req.params.nodeId as string;
      const rows = z.array(recordSchema).parse(req.body);

      // One transaction: delete + insert commit together (no partial empty state if insert fails).
      const result = await AppDataSource.transaction(async (manager) => {
        const repo = manager.getRepository(AttendanceRecord);
        await repo.delete({ nodeId: nodeId as any });
        const records = rows.map((r) => repo.create({ ...r, nodeId } as any));
        return repo.save(records as any[]);
      });
      this.noStoreJson(res);
      return res.json(result);
    } catch (e) {
      if (e instanceof z.ZodError) return res.status(400).json({ message: "Validation error", errors: e.issues });
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getAggregateReports(req: Request, res: Response) {
    try {
      const { projectId, nodeId } = req.query;
      
      let query = this.recordRepo.createQueryBuilder("record")
        .leftJoinAndSelect("record.node", "node")
        .leftJoin("node.project", "project");

      if (nodeId) {
        query = query.where("record.nodeId = :nodeId", { nodeId });
      } else if (projectId) {
        query = query.where("node.projectId = :projectId", { projectId });
      }

      // Dynamic Attribute Filters
      const { filters } = req.query;
      if (filters) {
        try {
          const parsedFilters = JSON.parse(filters as string);
          parsedFilters.forEach((filter: any, index: number) => {
            const { field, operator, value } = filter;
            if (!field || !operator) return;

            // Map field names to database columns
            let dbField = "";
            if (field === "gender") dbField = "record.gender";
            else if (field === "disabilityStatus") dbField = "record.disabilityStatus";
            else if (field === "metadata.activityTypes") dbField = "node.metadata"; // We'll handle this with JSON functions if possible, or post-filtering
            else return;

            const paramName = `val${index}`;
            
            if (field === "metadata.activityTypes") {
                // SQLite/Postgres JSON check
                query = query.andWhere(`node.metadata LIKE :${paramName}`, { [paramName]: `%${value}%` });
            } else {
                switch (operator) {
                  case "equal": query = query.andWhere(`${dbField} = :${paramName}`, { [paramName]: value }); break;
                  case "not_equal": query = query.andWhere(`${dbField} != :${paramName}`, { [paramName]: value }); break;
                  case "contains": query = query.andWhere(`${dbField} LIKE :${paramName}`, { [paramName]: `%${value}%` }); break;
                }
            }
          });
        } catch (e) {
          console.error("Filter parse error", e);
        }
      }

      const records = await query.getMany();
      
      // Also fetch disaggregations for the same scope
      const disRepo = AppDataSource.getRepository(ActivityDisaggregation);
      let disQuery = disRepo.createQueryBuilder("d")
        .leftJoinAndSelect("d.node", "node")
        .leftJoin("node.project", "project");
      
      if (nodeId) {
        disQuery = disQuery.where("d.nodeId = :nodeId", { nodeId });
      } else if (projectId) {
        disQuery = disQuery.where("node.projectId = :projectId", { projectId });
      }
      const disaggregations = await disQuery.getMany();

      // Aggregate data
      const stats = {
        gender: { Male: 0, Female: 0 },
        age: { "Under 30": 0, "30 and Above": 0 },
        disability: { None: 0, Visual: 0, Mental: 0, Physical: 0, Hearing: 0, "Speech/Other": 0 },
        organization: {} as Record<string, number>,
        activityType: {} as Record<string, number>,
        total: 0,
        scope: nodeId ? "activity" : projectId ? "project" : "global"
      };

      // 1. Process Disaggregations (Primary for Gender, Age, Disability if present)
      disaggregations.forEach(d => {
        const val = Number(d.value) || 0;
        const type = d.type?.toUpperCase();
        const cat = d.category;

        if (type === "GENDER") {
          const g = normalizeGender(cat);
          if (g) stats.gender[g] += val;
        } else if (type === "AGE") {
          const ageCat = normalizeAgeCategory(cat);
          if (ageCat) stats.age[ageCat] += val;
        } else if (type === "DISABILITY") {
          const disCat = normalizeDisabilityCategory(cat);
          if (disCat && (stats.disability as any)[disCat] !== undefined) (stats.disability as any)[disCat] += val;
        } else if (type === "ORGANIZATION" && cat) {
          stats.organization[cat] = (stats.organization[cat] || 0) + val;
        }

        // Activity Type from Node
        let nodeMetadata = d.node?.metadata;
        if (typeof nodeMetadata === "string") {
           try { nodeMetadata = JSON.parse(nodeMetadata); } catch(e) {}
        }
        if (nodeMetadata) {
           const types = nodeMetadata.activityTypes || nodeMetadata.activityType;
           if (types) {
              (Array.isArray(types) ? types : [types]).forEach((t: string) => {
                 // We only count each activity once even if multiple disaggregations exist?
                 // No, usually disaggregations are per activity.
                 // Wait! If one activity has 2 disaggregations (Gender/Age), we shouldn't double count activity type.
                 // But stats.activityType is "Reach by activity category", so it should be the total reach.
                 // So we add 'val' to the activity type.
                 stats.activityType[t] = (stats.activityType[t] || 0) + (val / 3); // Divided by 3 because we have 3 types usually (Gender, Age, Disability)
                 // Actually, let's just use the sum of one type to avoid overcounting total reach.
              });
           }
        }
      });

      // Recalculate total reach from disaggregations
      const totalGender = stats.gender.Male + stats.gender.Female;
      const totalAge = stats.age["Under 30"] + stats.age["30 and Above"];
      const totalDisability = Object.values(stats.disability).reduce((a, b) => a + (b as number), 0);
      const totalOrg = Object.values(stats.organization).reduce((a, b) => a + (b as number), 0);
      stats.total = Math.max(totalGender, totalAge, totalDisability, totalOrg, records.length);

      // 2. Process Attendance Records (fallback when disaggregations are missing or zero)
      const useAttendanceForGender = totalGender === 0;
      const useAttendanceForAge = totalAge === 0;
      const useAttendanceForDisability = totalDisability === 0;

      records.forEach((r, idx) => {
        // Organization (not in disaggregations)
        if (r.organization) {
          stats.organization[r.organization] = (stats.organization[r.organization] || 0) + 1;
        }

        // Fallback for Activity Type if no disaggregations
        if (disaggregations.length === 0) {
           let nodeMetadata = (r as any).node?.metadata;
           if (typeof nodeMetadata === "string") {
              try { nodeMetadata = JSON.parse(nodeMetadata); } catch(e) {}
           }
           if (nodeMetadata) {
              const types = nodeMetadata.activityTypes || nodeMetadata.activityType;
              if (types) {
                 (Array.isArray(types) ? types : [types]).forEach((t: string) => {
                    stats.activityType[t] = (stats.activityType[t] || 0) + 1;
                 });
              }
           }
        }
        
        // Use attendance when saved breakdowns are empty or all zero for that dimension
        if (useAttendanceForGender) {
          const g = normalizeGender(r.gender);
          if (g) stats.gender[g]++;
        }
        if (useAttendanceForAge && r.age != null) {
          if (r.age < 30) stats.age["Under 30"]++;
          else stats.age["30 and Above"]++;
        }
        if (useAttendanceForDisability) {
          const disCat = normalizeDisabilityCategory(r.disabilityStatus);
          if (disCat && (stats.disability as any)[disCat] !== undefined) (stats.disability as any)[disCat]++;
        }
      });

      // Refresh totals after attendance fallback
      const finalGender = stats.gender.Male + stats.gender.Female;
      const finalAge = stats.age["Under 30"] + stats.age["30 and Above"];
      const finalDisability = Object.values(stats.disability).reduce((a, b) => a + (b as number), 0);
      const finalOrg = Object.values(stats.organization).reduce((a, b) => a + (b as number), 0);
      stats.total = Math.max(finalGender, finalAge, finalDisability, finalOrg, records.length);

      // Normalize activity type distribution if using disaggregations
      if (disaggregations.length > 0 || records.length > 0) {
         // Resolve activity type names from project metadata if they are UUIDs
         let activityTypeLookup: Record<string, string> = {};
         
         // Collect all unique project IDs from disaggregations and records
         const projectIds = new Set<string>();
         if (projectId) projectIds.add(projectId as string);
         disaggregations.forEach(d => { if (d.node?.projectId) projectIds.add(d.node.projectId); });
         records.forEach(r => { if ((r as any).node?.projectId) projectIds.add((r as any).node.projectId); });

         if (projectIds.size > 0) {
            const projectRepo = AppDataSource.getRepository(Project);
            const projects = await projectRepo.createQueryBuilder("p")
               .where("p.id IN (:...ids)", { ids: Array.from(projectIds) })
               .getMany();

            projects.forEach(p => {
               if (p.metadata?.projectLists) {
                  const activityTypesList = p.metadata.projectLists.find((l: any) => 
                     l.name === "Activity types" || l.name === "Activity type"
                  );
                  if (activityTypesList?.items) {
                     activityTypesList.items.forEach((item: any) => {
                        activityTypeLookup[item.id] = item.label || item.name || item.title;
                     });
                  }
               }
            });
         }

         // Also fetch all System List Items (Global Activity Types)
         const itemRepo = AppDataSource.getRepository(SystemListItem);
         const systemItems = await itemRepo.find();
         systemItems.forEach(item => {
            activityTypeLookup[item.id] = item.name;
         });

         const resolveName = (id: string) => activityTypeLookup[id] || id;

         if (disaggregations.length > 0) {
            // Sum up disaggregations per node per type
            const nodeTypeReach: Record<string, Record<string, number>> = {};
            disaggregations.forEach(d => {
               const type = d.type?.toUpperCase() || "UNKNOWN";
               if (!nodeTypeReach[d.nodeId]) nodeTypeReach[d.nodeId] = {};
               nodeTypeReach[d.nodeId][type] = (nodeTypeReach[d.nodeId][type] || 0) + (Number(d.value) || 0);
            });
            
            // Clear activity type and rebuild from max reach per node
            stats.activityType = {};
            const processedNodes = new Set();
            disaggregations.forEach(d => {
               if (processedNodes.has(d.nodeId)) return;
               processedNodes.add(d.nodeId);
               
               const reaches = nodeTypeReach[d.nodeId] || {};
               const reach = Math.max(...Object.values(reaches), 0);
               
               let nodeMetadata = d.node?.metadata;
               if (typeof nodeMetadata === "string") {
                  try { nodeMetadata = JSON.parse(nodeMetadata); } catch(e) {}
               }
               if (nodeMetadata) {
                  const types = nodeMetadata.activityTypes || nodeMetadata.activityType;
                  if (types) {
                     (Array.isArray(types) ? types : [types]).forEach((t: string) => {
                        const name = resolveName(t);
                        stats.activityType[name] = (stats.activityType[name] || 0) + reach;
                     });
                  }
               }
            });
         } else {
            // Re-map existing fallback activity types to names
            const original = { ...stats.activityType };
            stats.activityType = {};
            Object.entries(original).forEach(([key, val]) => {
               const name = resolveName(key);
               stats.activityType[name] = (stats.activityType[name] || 0) + val;
            });
         }
      }

      return res.json(stats);
    } catch (e) {
      console.error(e);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
