import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { SystemList } from "../entities/SystemList";
import { SystemListItem } from "../entities/SystemListItem";
import { z } from "zod";

const listItemSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, "Name is required"),
  icon: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
  numericValue: z.number().optional().nullable(),
  abbreviation: z.string().optional().nullable(),
});

const systemListSchema = z.object({
  name: z.string().min(1, "Name is required"),
  isDisaggregation: z.boolean().default(false),
  hasIcon: z.boolean().default(false),
  hasColor: z.boolean().default(true),
  hasNumericValue: z.boolean().default(false),
  hasAbbreviation: z.boolean().default(false),
  items: z.array(listItemSchema).optional(),
});

export class SystemListController {
  private listRepository = AppDataSource.getRepository(SystemList);
  private itemRepository = AppDataSource.getRepository(SystemListItem);

  async getAll(req: Request, res: Response) {
    try {
      const lists = await this.listRepository.find({
        relations: ["items"],
        order: { name: "ASC" },
      });
      return res.json(lists);
    } catch (error) {
      console.error("Error fetching system lists:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getOne(req: Request, res: Response) {
    try {
      const list = await this.listRepository.findOne({
        where: { id: req.params.id as string },
        relations: ["items"],
      });
      if (!list) {
        return res.status(404).json({ message: "System list not found" });
      }
      return res.json(list);
    } catch (error) {
      console.error("Error fetching system list:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const validatedData = systemListSchema.parse(req.body);
      const { items, ...listData } = validatedData;

      const list = this.listRepository.create(listData);
      const savedList = await this.listRepository.save(list);

      if (items && items.length > 0) {
        const listItems = this.itemRepository.create(
          items.map((item) => ({ ...item, systemListId: savedList.id } as any))
        );
        await this.itemRepository.save(listItems);
      }

      const result = await this.listRepository.findOne({
        where: { id: savedList.id },
        relations: ["items"],
      });

      return res.status(201).json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error creating system list:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const list = await this.listRepository.findOne({
        where: { id },
        relations: ["items"]
      });

      if (!list) {
        return res.status(404).json({ message: "System list not found" });
      }

      const validatedData = systemListSchema.partial().parse(req.body);
      const { items, ...listData } = validatedData;

      this.listRepository.merge(list, listData);
      await this.listRepository.save(list);

      if (items) {
        // Handle items: update existing, create new, delete missing
        const existingItemIds = list.items.map(i => i.id);
        const incomingItemIds = items.filter(i => i.id).map(i => i.id!);
        
        // 1. Delete items not in incoming list
        const toDelete = existingItemIds.filter(id => !incomingItemIds.includes(id));
        if (toDelete.length > 0) {
          await this.itemRepository.delete(toDelete);
        }

        // 2. Update or Create items
        for (const itemData of items) {
          if (itemData.id) {
            const existingItem = list.items.find(i => i.id === itemData.id);
            if (existingItem) {
              this.itemRepository.merge(existingItem, itemData as any);
              await this.itemRepository.save(existingItem);
            }
          } else {
            const newItem = this.itemRepository.create({ ...itemData, systemListId: id } as any);
            await this.itemRepository.save(newItem);
          }
        }
      }

      const result = await this.listRepository.findOne({
        where: { id: id as string },
        relations: ["items"],
      });

      return res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: error.issues });
      }
      console.error("Error updating system list:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const result = await this.listRepository.delete(req.params.id);
      if (result.affected === 0) {
        return res.status(404).json({ message: "System list not found" });
      }
      return res.status(204).send();
    } catch (error) {
      console.error("Error deleting system list:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
