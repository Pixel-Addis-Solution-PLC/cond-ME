import { 
  Entity, 
  PrimaryGeneratedColumn, 
  Column, 
  ManyToOne, 
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn
} from "typeorm";
import { SystemList } from "./SystemList";

@Entity("system_list_items")
export class SystemListItem {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  icon: string;

  @Column({ nullable: true })
  color: string;

  @Column({ type: "decimal", precision: 15, scale: 2, nullable: true })
  numericValue: number;

  @Column({ nullable: true })
  abbreviation: string;

  @Column()
  systemListId: string;

  @ManyToOne(() => SystemList, (list) => list.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "systemListId" })
  systemList: SystemList;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
